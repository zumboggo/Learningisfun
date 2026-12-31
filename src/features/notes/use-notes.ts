import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { SIGN_OUT_LOCK } from '@/db/schema';
import { canUseNotes } from './model';
import { checkNotesAccess } from './request';
import { NotesStore } from './store';

export function useNotes() {
  const { user, loading, takeLaunchAccess, notesOpened } = useAuth();
  const userId = !loading && canUseNotes(user) ? user?.$id : undefined;
  const [result, setResult] = useState<{ userId: string; store: NotesStore | null; error: string }>();
  const [, tick] = useState(0);

  useEffect(() => {
    if (!userId || localStorage.getItem(SIGN_OUT_LOCK)) return;
    let active = true;
    const scope = localStorage.getItem('learning-account-scope');
    const valid = () => active && !localStorage.getItem(SIGN_OUT_LOCK) &&
      localStorage.getItem('learning-account-scope') === scope;
    let next: NotesStore | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    const sync = () => {
      if (!document.hidden && valid()) void next?.sync();
    };
    const open = async () => {
      try {
        // A launch check is single-use. Later visits always recheck online.
        const check = takeLaunchAccess(userId) ?? (navigator.onLine ? checkNotesAccess() : undefined);
        if (check) await check;
        if (!valid()) return;
        next = new NotesStore(userId);
        await next.init();
        if (!valid()) {
          if (active) next.close();
          return;
        }
        next.subscribe(() => { if (active) tick(value => value + 1); });
        setResult({ userId, store: next, error: '' });
        // Focus, reconnect and timer events cannot race the access check.
        timer = setInterval(sync, 10000);
        window.addEventListener('online', sync);
        window.addEventListener('focus', sync);
        document.addEventListener('visibilitychange', sync);
      } catch (err) {
        if (active) {
          next?.close();
          setResult({ userId, store: null, error: err instanceof Error ? err.message : 'Could not open Notes' });
        }
      }
    };
    void open();
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('online', sync);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
      next?.close();
    };
  }, [userId, takeLaunchAccess]);
  const current = result?.userId === userId ? result : undefined;
  const store = current?.store?.active ? current.store : null;
  const error = current?.error || '';
  // The view has committed its editor (or the access error). Give the first
  // paint and keystrokes a head start, and cancel on navigation or sign-out.
  useEffect(() => {
    if (!userId || (!store && !error)) return;
    const timer = setTimeout(() => {
      if (!localStorage.getItem(SIGN_OUT_LOCK)) notesOpened(userId);
    }, 350);
    return () => clearTimeout(timer);
  }, [store, error, userId, notesOpened]);
  return { store, error, allowed: canUseNotes(user) };
}
