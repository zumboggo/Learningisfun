import { useEffect } from 'react';
import { db } from '@/db/schema';
import { dayKey } from './study-history';

export type ReaderDay = { ids: string[]; ms: number; day: string };
// Only foreground reading with recent interaction contributes. No review or assignment writes.
export function useReadingActivity(
  owner: string,
  book: string,
  sentence: string | undefined,
  enabled: boolean,
) {
  useEffect(() => {
    if (!owner || !sentence || !enabled) return;
    const account = db;
    let last = performance.now(),
      interaction = last,
      elapsed = 0,
      closed = false;
    const tick = () => {
      const now = performance.now();
      if (!document.hidden && now - last < 16000)
        elapsed += Math.max(0, Math.min(now, interaction + 30000) - last);
      last = now;
    };
    const engage = () => {
      tick();
      interaction = performance.now();
    };
    const flush = () => {
      tick();
      if (elapsed < 1500 || closed) return;
      const ms = Math.round(elapsed);
      elapsed = 0;
      const day = dayKey(new Date()),
        key = 'reader-day:' + owner + ':' + day + ':' + book;
      void account
        .transaction('rw', account.app_metadata, async () => {
          if (
            (await account.app_metadata.get('currentUserId'))?.value !== owner
          )
            return;
          const row = await account.app_metadata.get(key),
            d: ReaderDay = row
              ? JSON.parse(row.value)
              : { ids: [], ms: 0, day };
          if (!d.ids.includes(sentence)) d.ids.push(sentence);
          d.ms += ms;
          await account.app_metadata.put({ key, value: JSON.stringify(d) });
        })
        .catch(() => {});
    };
    const visibility = () => {
      if (document.hidden) flush();
      else {
        last = performance.now();
        interaction = last;
      }
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pointerdown', engage);
    window.addEventListener('keydown', engage);
    const timer = setInterval(flush, 10000);
    return () => {
      flush();
      closed = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pointerdown', engage);
      window.removeEventListener('keydown', engage);
    };
  }, [owner, book, sentence, enabled]);
}
