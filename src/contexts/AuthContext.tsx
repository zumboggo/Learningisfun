import {routeContentScope} from '@/services/route-content-scope';
import {refreshDueDeckCards} from '@/services/flashcard-cache';
import {useLocation} from 'react-router-dom';
import {executeLearningContent} from '@/services/learning-content.service';
import {isWorkshopPath,workshopLocation,WORKSHOP_CLASS_ID,type WorkshopAccess} from '@/services/workshop-context';
import {clearPrivateEpisodeMemory} from '@/services/private-episode-content';
import {invalidateDeckCards} from '@/services/flashcard-cache';
import { createContext, useContext, useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
import { canUseNotes } from '@/features/notes/model';
import { checkNotesAccess } from '@/features/notes/request';
import { landingPage } from '@/utils/last-page';
import type { User, UserRole } from '@/types';
import * as authService from '@/services/auth.service';
import * as syncService from '@/services/sync.service';
import * as classService from '@/services/class.service';

import { client, DATABASE_ID, COLLECTIONS } from '@/lib/appwrite';
import { db, SIGN_OUT_LOCK } from '@/db/schema';
import { runCachedSync, SYNC_WINDOWS } from '@/services/sync-policy';

type SyncDomain = 'account' | 'sessions' | 'flashcards' | 'quizzes' | 'writing' | 'texts' | 'presentations';
const ALL_SYNC_DOMAINS: SyncDomain[] = ['account', 'sessions', 'flashcards', 'quizzes', 'writing', 'texts', 'presentations'];

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, name: string, role?: UserRole) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  takeLaunchAccess: (userId: string) => Promise<void> | undefined;
  notesOpened: (userId: string) => void;
  viewAsStudent: boolean;
  setViewAsStudent: (value: boolean) => void;
  effectiveRole: 'student' | 'teacher' | 'parent' | 'substitute' | 'admin' | null;
  isTeacher: boolean;
  isAdmin: boolean;
  isParent: boolean;
  workshopMode: boolean;
  workshopAccess: WorkshopAccess | null;
  workshopError: string;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children, preload }: { children: ReactNode; preload?: (path: string) => void }) {
  const launch = useRef<{ userId: string; path: string; check: Promise<void> } | null>(null);
  const takeLaunchAccess = useCallback((userId: string) => {
    const attempt = launch.current;
    launch.current = null;
    if (attempt?.userId === userId && attempt.path === window.location.hash.slice(1).split('?')[0]) return attempt.check;
  }, []);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewAsStudent, setViewAsStudent] = useState(false);
  const location=useLocation();
  const inPollRoom = /^\/classes\/[^/]+\/poll\/?$/.test(location.pathname);
  const [workshopState, setWorkshopState] = useState<{userId: string; access: WorkshopAccess | null; error: string} | null>(null);
  const workshopAccess = workshopState?.userId === user?.$id ? workshopState?.access || null : null;
  const workshopError = workshopState?.userId === user?.$id ? workshopState?.error || '' : '';
  const actualTeacher = user?.role === 'teacher' || user?.role === 'admin';
  const accountId = user?.$id;
  const workshopRequested = isWorkshopPath(location.pathname, location.search);
  // Include the redirect so opening / doesn't start classroom work one render
  // before /notes. Explicit classroom and workshop links always proceed.
  const [openedFor, setOpenedFor] = useState('');
  const notesOpened = useCallback((id: string) => setOpenedFor(id), []);
  const redirectedToNotes = ['/', '/login', '/register'].includes(location.pathname)
    && user && landingPage(user) === '/notes';
  const waitForNotes = canUseNotes(user) && accountId !== openedFor && !workshopRequested &&
    (location.pathname === '/notes' || !!redirectedToNotes);
  const workshopMode = Boolean(actualTeacher && workshopRequested && workshopAccess?.enrolled && !workshopAccess.owner);
  useEffect(() => {
    if (waitForNotes) return;
    let active = true, sequence = 0;
    const load = () => {
      if (!actualTeacher || !accountId) return;
      const request = ++sequence;
      void executeLearningContent<WorkshopAccess>({action: 'readWorkshopAccess'})
        .then(access => { if (active && request === sequence) setWorkshopState({userId: accountId, access, error: ''}); })
        .catch(cause => { if (active && request === sequence) setWorkshopState({userId: accountId, access: null, error: cause.message}); });
    };
    load();
    window.addEventListener('workshop-enrollment-changed', load);
    return () => { active = false; window.removeEventListener('workshop-enrollment-changed', load); };
  }, [accountId, actualTeacher, waitForNotes]);

  useEffect(() => {
    const switched = (event: StorageEvent) => {
      if (event.oldValue === event.newValue) return;
      if (event.key === SIGN_OUT_LOCK ||
          (event.key === 'learning-account-scope' && !localStorage.getItem(SIGN_OUT_LOCK))) {
        window.location.reload();
      }
    };
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener('storage', switched);
    window.addEventListener('pageshow', restored);
    return () => {
      window.removeEventListener('storage', switched);
      window.removeEventListener('pageshow', restored);
    };
  }, []);


  const effectiveRole = user ? (viewAsStudent||workshopMode ? 'student' : user.role) : null;
  const isTeacher = effectiveRole === 'teacher' || effectiveRole === 'admin';
  const isAdmin = effectiveRole === 'admin';
  const isParent = effectiveRole === 'parent';

  const syncUserData = useCallback(async (userId: string, force = false, requestedDomains: SyncDomain[] = ['account']) => {
    if (!navigator.onLine) return;
    const sourceKeys=await db.app_metadata.where('key').startsWith('pending-author:').primaryKeys();
    if(sourceKeys.length){const {flushSources}=await import('@/services/generated-sources');for(const key of sourceKeys)await flushSources(userId,String(key).slice('pending-author:'.length));}
    const domains = new Set(requestedDomains);
    if (domains.has('account')) {
      await runCachedSync(`account:${userId}`, SYNC_WINDOWS.account, () => classService.syncClassesFromServer(userId), force);
    }
    // Private routes have no course materials to select.
    const path = window.location.hash.slice(1).split('?')[0];
    if (!routeContentScope(path, []).domains.some(domain => domains.has(domain))) return;
    const memberships = await db.class_members.where('userId').equals(userId).toArray();
    const taught = await db.classes.where('teacherId').equals(userId).toArray();
    const classIds = workshopLocation()?[WORKSHOP_CLASS_ID]:[...new Set([...memberships.map(m => m.classId), ...taught.map(c => c.$id)])];
    const cachedUser = await authService.getCachedUser();
    const isTeacher = !workshopLocation()&&(cachedUser?.role === 'teacher' || cachedUser?.role === 'admin');
    const scope=routeContentScope(path,classIds);
    const selected=scope.domains.filter(domain=>domains.has(domain));
    if (selected.length) {
      const { syncClassMaterials } = await import('@/services/class-material-refresh.service');
      await syncClassMaterials(scope.classIds, userId, isTeacher, force, selected);
    }

    if (selected.includes('flashcards')) await refreshDueDeckCards(userId);
  }, []);

  useEffect(() => {
    if (workshopMode && user?.$id) void syncUserData(user.$id, true, ALL_SYNC_DOMAINS);
  }, [workshopMode, user?.$id, syncUserData]);

  // Content is fetched on navigation or explicit refresh, never on idle account polls.
  useEffect(() => {
    if (accountId && !inPollRoom && !waitForNotes) void syncUserData(accountId, false, ALL_SYNC_DOMAINS);
  }, [location.pathname, inPollRoom, accountId, waitForNotes, syncUserData]);

  const refreshUser = useCallback(async () => {
    launch.current = null;
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      if (currentUser) {
        syncService.setupSyncListeners();
        void syncUserData(currentUser.$id);
      }
    } catch {
      setUser(null);
    }
  }, [syncUserData]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const cached = await authService.getCachedUser();
        if (!active) return;
        const initial = window.location.hash.slice(1).split('?')[0] || '/';
        const destination = cached && initial === '/' ? landingPage(cached) : initial;
        if (initial === '/' && cached) preload?.(destination);

        // A hint can start a permission-only request. Never expose the cached
        // account to views or start background work while verification runs.
        const session = authService.getCurrentUser(cached);
        if (cached && canUseNotes(cached) && navigator.onLine && !localStorage.getItem(SIGN_OUT_LOCK)
            && (destination === '/notes' || destination === '/brainstorming')) {
          const check = checkNotesAccess();
          // The route may never mount, e.g. if the session was revoked.
          void check.catch(() => {});
          launch.current = { userId: cached.$id, path: destination, check };
        }
        const currentUser = await session;
        if (!active) return;
        if (!currentUser || currentUser.$id !== cached?.$id) launch.current = null;
        setUser(currentUser);
        if (currentUser) syncService.setupSyncListeners();
      } catch {
        if (active) {
          launch.current = null;
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();
    return () => { active = false; launch.current = null; };
  }, [preload]);

  useEffect(() => {
    if (location.pathname !== '/' && location.pathname !== launch.current?.path) launch.current = null;
  }, [location.pathname]);

  useEffect(() => {
    if (!user || !DATABASE_ID || waitForNotes) return;
    let timer: number | undefined;
    let disposed = false;
    const pendingDomains = new Set<SyncDomain>();
    const runSync = async (force = false) => {
      if (disposed || document.visibilityState !== 'visible' || (inPollRoom && !pendingDomains.size)) return;
      // The catalog cache permits a weekly refresh on Cards/class pages, not idle full-content scans.
      const domains: SyncDomain[] = pendingDomains.size ? [...pendingDomains] : ['account','flashcards'];
      pendingDomains.clear();
      await syncUserData(user.$id, force, domains);
    };
    const scheduleSync = (delay = 5000, force = false) => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => void runSync(force), delay);
    };
    const refresh = () => { if (document.visibilityState === 'visible') scheduleSync(500, false); };
    document.addEventListener('visibilitychange', refresh);
    const poll=inPollRoom ? undefined : window.setInterval(refresh,60000);
    const domainCollections: Array<[SyncDomain, string[]]> = [
      ['account', [COLLECTIONS.classes, COLLECTIONS.class_members]],
      ['sessions', [COLLECTIONS.class_sessions]],
      ['flashcards', [COLLECTIONS.deck_assignments, COLLECTIONS.flashcard_decks, COLLECTIONS.flashcard_cards]],
      ['quizzes', [COLLECTIONS.quiz_assignments, COLLECTIONS.quizzes, COLLECTIONS.quiz_questions]],
      ['writing', [COLLECTIONS.writing_prompt_assignments, COLLECTIONS.writing_prompts]],
      ['texts', [COLLECTIONS.text_assignments, COLLECTIONS.texts]],
      ['presentations', [COLLECTIONS.presentation_links]],
    ];
    const collections = [...new Set(domainCollections.flatMap(([, ids]) => ids))];
    const unsubscribe = client.subscribe(collections.map(id => `databases.${DATABASE_ID}.collections.${id}.documents`), event => {
      const channels = event.channels.join(' ');
      const payload=event.payload as {$id?:string;deckId?:string;updatedAt?:string};
      if(channels.includes(`collections.${COLLECTIONS.flashcard_cards}.documents`)){
        if(payload.deckId)void invalidateDeckCards(user.$id,payload.deckId);
        return; // Card bodies refresh only when their deck is opened.
      }
      if(channels.includes(`collections.${COLLECTIONS.flashcard_decks}.documents`)){
        if(payload.$id){
          if(event.events.some(name=>name.endsWith('.delete'))){void db.flashcard_decks.delete(payload.$id);void db.deck_assignments.where('deckId').equals(payload.$id).delete();return;}
          void db.flashcard_decks.get(payload.$id).then(deck=>{
            if(deck&&payload.updatedAt)return db.flashcard_decks.put({...deck,...payload});
          });
          void invalidateDeckCards(user.$id,payload.$id);
        }
        return;
      }

      for (const [domain, ids] of domainCollections) {
        if (ids.some(id => channels.includes(`collections.${id}.documents`))) pendingDomains.add(domain);
      }
      scheduleSync(5000, true);
    });
    return () => {
      disposed = true;
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.clearInterval(poll);
      unsubscribe();
    };
  }, [user, syncUserData, inPollRoom, waitForNotes]);

  const loginHandler = useCallback(async (email: string, password: string) => {
    launch.current = null;
    const u = await authService.login(email, password);
    setUser(u);
    syncService.setupSyncListeners();
    // The navigation effect refreshes the owner's classes after Notes opens.
    if (!canUseNotes(u)) void syncUserData(u.$id);
    return u;
  }, [syncUserData]);

  const registerHandler = useCallback(async (email: string, password: string, name: string, role?: UserRole) => {
    launch.current = null;
    const u = await authService.register(email, password, name, role || 'student');
    setUser(u);
    syncService.setupSyncListeners();
    void syncUserData(u.$id);
    return u;
  }, [syncUserData]);

  const logoutHandler = useCallback(async () => {
    launch.current = null;
    setOpenedFor('');
    clearPrivateEpisodeMemory();
    setUser(null);
    setLoading(true);
    setViewAsStudent(false);setWorkshopState(null);
    try {
      await authService.logout();
    } finally {
      setLoading(false);
      if (import.meta.env.MODE !== 'test') {
        window.history.replaceState(null, '', import.meta.env.BASE_URL + '#/login');
        window.location.reload();
      }
    }
  }, []);

  return (
    <AuthContext.Provider value={{
      user:workshopMode&&user?{...user,role:'student'}:user,
      loading:loading||(actualTeacher&&workshopRequested&&!workshopAccess&&!workshopError),
      workshopMode,workshopAccess,workshopError,
      login: loginHandler,
      register: registerHandler,
      logout: logoutHandler,
      refreshUser,
      takeLaunchAccess,
      notesOpened,
      viewAsStudent,
      setViewAsStudent,
      effectiveRole,
      isTeacher,
      isAdmin,
      isParent,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
