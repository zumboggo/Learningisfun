import { useEffect, useState } from 'react';
import { db } from '@/db/schema';
import { dayKey } from '@/services/study-history';

export function Milestone({
  owner,
  cleared,
  level,
}: {
  owner: string;
  cleared: boolean;
  level: string;
}) {
  const [message, setMessage] = useState('');
  useEffect(() => {
    let live = true;
    async function check() {
      const known = await db.student_card_state
        .where('userId')
        .equals(owner)
        .and((s) => s.intervalDays >= 14)
        .count();
      if (!live) return;
      const options = [100, 50, 10]
        .filter((n) => known >= n)
        .map((n) => ({ id: 'known-' + n, text: n + ' cards in long-term memory' }));
      if (cleared)
        options.push({
          id: 'clear-' + dayKey(new Date()),
          text: 'Your scheduled set is clear for today.',
        });
      await db.transaction('rw', db.app_metadata, async () => {
        let earned = '';
        for (const m of options) {
          const key = 'study-milestone:' + owner + ':' + m.id;
          if (await db.app_metadata.get(key)) continue;
          if (!live) return;
          await db.app_metadata.put({ key, value: new Date().toISOString() });
          earned ||= m.text;
        }
        if (live && earned) setMessage(earned);
      });
    }
    void check().catch(() => {});
    return () => {
      live = false;
    };
  }, [owner, cleared]);
  return message ? (
    <div className="milestone" data-level={level} role="status">
      <span aria-hidden="true">❧</span> {message}{' '}
      <button aria-label="Dismiss milestone" onClick={() => setMessage('')}>
        ×
      </button>
    </div>
  ) : null;
}
