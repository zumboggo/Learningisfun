import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { canUseNotes } from './model';
import { NotesStore, notesRequest } from './store';
export function useNotes() {
 const { user } = useAuth(); const [store, setStore] = useState<NotesStore | null>(null); const [error, setError] = useState(''); const [, tick] = useState(0);
 useEffect(() => {
  setStore(null); setError(''); if (!canUseNotes(user)) return;
  const next = new NotesStore(user!.$id); let active = true;
  const unsubscribe = next.subscribe(() => { if (active) tick(x => x + 1); });
  void (async () => { try {
   // Local access is still gated by the authenticated account ID when offline.
   if (navigator.onLine) await notesRequest('access');
   await next.init(); if (active) setStore(next);
  } catch (err) { if (active) setError(err instanceof Error ? err.message : 'Could not open Notes'); } })();
  const sync = () => { if (!document.hidden) void next.sync(); }; const timer = setInterval(sync, 10000);
  window.addEventListener('online', sync); window.addEventListener('focus', sync); document.addEventListener('visibilitychange', sync);
  return () => { active = false; clearInterval(timer); unsubscribe(); window.removeEventListener('online',sync); window.removeEventListener('focus',sync); document.removeEventListener('visibilitychange',sync); next.close(); };
 }, [user?.$id]);
 return { store: store?.userId === user?.$id ? store : null, error, allowed: canUseNotes(user) };
}
