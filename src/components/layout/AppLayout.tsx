import { LivingBook } from '@/components/common/LivingBook';
import './teacher-workspace.css';
import { TeacherWorkspace } from './TeacherWorkspace';
import './student-workspace.css';
import {WORKSHOP_CLASS_ID,isWorkshopPath} from '@/services/workshop-context';
import {GameDisplay} from '@/components/GameDisplay';
import {isGamePlayerRoute} from '@/services/game-display';
import { useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useSyncStatus } from '@/hooks/useSyncStatus';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { SyncIndicator } from './SyncIndicator';
import { ForceRefreshButton } from './ForceRefreshButton';
import { isRememberablePage, lastPageKey } from '@/utils/last-page';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { user, logout, isTeacher, isParent, viewAsStudent, setViewAsStudent,workshopMode,workshopAccess,workshopError } = useAuth();
  const location = useLocation();
  const syncState = useSyncStatus(user?.$id);
  const online = useOnlineStatus();
  const isArticleRoute = /^\/texts\/[^/]+(?:\/present)?$/.test(location.pathname) || location.pathname.startsWith('/discussions/texts/');
  const isStudyRoute = /\/decks\/[^/]+\/review$/.test(location.pathname);

  const isGameRoute=isGamePlayerRoute(location.pathname);
  const content=isGameRoute&&user?<GameDisplay key={user.$id+location.pathname} userId={user.$id}>{children}</GameDisplay>:children;
  const navActive=(to:string)=>{
    return to==='/game'?(location.pathname==='/game'||isGameRoute||/\/classes\/[^/]+\/game$/.test(location.pathname)):to==='/classes'?location.pathname.startsWith(to)&&!isGameRoute&&!/\/game$/.test(location.pathname):location.pathname.startsWith(to);
  };
  const isActualTeacher = user?.role === 'teacher' || user?.role === 'admin';

  useEffect(() => {
    if (!user || !isRememberablePage(location.pathname)) return;
    localStorage.setItem(lastPageKey(user.$id), `${location.pathname}${location.search}`);
  }, [location.pathname, location.search, user]);

  const navItems = isParent ? [
        { to: '/dashboard', label: 'Home', icon: 'home' },
        { to: '/classes', label: 'Classes', icon: 'classes' },
        { to: '/decks', label: 'Knowledge', icon: 'cards' },
        { to: '/texts', label: 'Texts', icon: 'read' },
      ] : [
        { to: '/dashboard', label: 'Home', icon: 'home' },
        { to: '/classes', label: 'Classes', icon: 'classes' },
        { to: '/decks', label: 'Knowledge', icon: 'cards' },
        { to: '/texts', label: 'Texts', icon: 'read' },
        { to: '/knowledge-gym', label: 'Knowledge Gym', icon: 'quiz' },
        { to: '/lessons', label: 'Lessons', icon: 'quiz' },
        { to: '/game', label: 'Episodes', icon: 'game' },
        { to: '/writing', label: 'Writing', icon: 'write' },
        { to: '/brainstorming', label: 'Planner', icon: 'write' },
      ];

  if(workshopMode)return <div className="min-h-screen bg-white"><header className="flex flex-wrap items-center justify-between gap-3 border-b bg-teal-50 px-4 py-3"><div><strong>Lifeplus Workshop</strong><p className="text-sm">Participating as a learner · your teacher account stays active</p></div><nav className="flex gap-4"><Link to={`/classes/${WORKSHOP_CLASS_ID}`}>Workshop materials</Link><Link to="/classes">Return to teaching</Link></nav></header><main>{content}</main></div>;
  if(isActualTeacher&&isWorkshopPath(location.pathname,location.search)&&!workshopAccess?.owner&&!workshopAccess?.enrolled&&location.pathname!=='/workshop')return <main className="mx-auto max-w-lg space-y-4 p-6"><p>{workshopError||'Join Lifeplus Workshop before opening its materials.'}</p><Link to="/workshop">Join workshop</Link><Link className="ml-4" to="/classes">Return to teaching</Link></main>;
  if (!isTeacher) {
    return (
      <div className={`student-shell min-h-screen ${!isParent ? 'student-studio' : ''}`}>
        {/* Account controls sit in the page flow rather than floating over the
            hero, so nothing overlaps on narrow screens. */}
        <div data-app-chrome className={`${isStudyRoute ? 'hidden' : 'flex'} mx-auto w-full max-w-[46rem] flex-wrap items-center justify-end gap-3 px-[clamp(1rem,4vw,1.5rem)] pt-3`}>
          {!isParent && <Link to="/dashboard" aria-label="Learning is Fun home" className="mr-auto min-[900px]:hidden"><LivingBook size={28} /></Link>}
          {isActualTeacher && (
            <button
              onClick={() => setViewAsStudent(!viewAsStudent)}
              className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                viewAsStudent
                  ? 'border-blue-200 bg-blue-100 text-blue-700'
                  : 'border-gray-200 bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title={viewAsStudent ? 'Viewing as student' : 'Viewing as teacher'}
            >
              {viewAsStudent ? 'Student' : 'Teacher'}
            </button>
          )}
          <SyncIndicator {...syncState} online={online} friendly />
          <ForceRefreshButton />
          <button
            onClick={() => void logout()}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            Sign out
          </button>
        </div>

        <main className={`student-main ${!isParent && !isGameRoute ? 'student-workspace' : ''} ${isArticleRoute ? 'student-main-article' : ''} ${isStudyRoute ? 'student-main-study' : ''}`}>
          {content}
        </main>

        <nav data-app-chrome className="student-floating-nav safe-area-bottom">
          {!isParent && <Link to="/dashboard" className="student-nav-brand book-wordmark"><LivingBook size={28} /><span>Learning is Fun</span></Link>}
          {navItems.map(item => (
            <Link
              key={item.to}
              to={item.to}
              aria-current={navActive(item.to)?'page':undefined}
              className={`student-floating-nav-item ${
                navActive(item.to)
                  ? 'student-floating-nav-item-active'
                  : ''
              }`}
            >
              <NavIcon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    );
  }

  return <TeacherWorkspace quiet={isGameRoute || isStudyRoute || isArticleRoute}
    accountStatus={<><SyncIndicator {...syncState} online={online} friendly /><ForceRefreshButton /></>}>
    {content}
  </TeacherWorkspace>;
}

function NavIcon({ name }: { name: string }) {
  if (name === 'game') return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10c3 0 5 10 3 11-2 1-4-3-5-3H9c-1 0-3 4-5 3-2-1 0-11 3-11Z"/><path d="M7 9v5M4.5 11.5h5M16 10h.01M18 13h.01"/></svg>;
  if (name === 'home') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 11.5 12 4l9 7.5" />
        <path d="M5.5 10.5V20h4.8v-5.4h3.4V20h4.8v-9.5" />
      </svg>
    );
  }
  if (name === 'cards') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="5" width="11" height="14" rx="2" />
        <path d="M9 3h8a2 2 0 0 1 2 2v11" />
        <path d="M7.5 10h4" />
        <path d="M7.5 14h3" />
      </svg>
    );
  }
  if (name === 'classes') {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V6l8-3 8 3v14"/><path d="M8 9h2M14 9h2M8 13h2M14 13h2M10 20v-3h4v3"/></svg>;
  }
  if (name === 'write') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 20h14" />
        <path d="M15.5 4.5a2.12 2.12 0 0 1 3 3L9 17l-4 1 1-4Z" />
        <path d="M13.5 6.5l3 3" />
      </svg>
    );
  }
  if (name === 'quiz') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 7h6" />
        <path d="M9 11h6" />
        <path d="M9 15h3" />
        <circle cx="15" cy="16" r="2.5" />
        <path d="M15 14.5v1.5l1 1" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 6.5h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-7l-4.5 3v-3H5a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Z" />
      <path d="M8 11h.01" />
      <path d="M12 11h.01" />
      <path d="M16 11h.01" />
    </svg>
  );
}
