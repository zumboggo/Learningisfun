import { db } from '@/db/schema';
import { dayKey, type SchedulePoint } from './study-history';
// Only record changes when observed. Unknown periods before the first observation stay unknown.
export async function observeSchedule(owner: string, mask: number, now = new Date()) {
  const key = 'study-calendar-history:' + owner,
    day = dayKey(now);
  await db.transaction('rw', db.app_metadata, async () => {
    const row = await db.app_metadata.get(key);
    let points: SchedulePoint[] = [];
    try {
      points = JSON.parse(row?.value || '[]');
    } catch {
      /* Replace an unreadable snapshot. */
    }
    const last = points.at(-1);
    if (last?.mask === mask || (last && last.day > day)) return;
    if (last?.day === day) last.mask = mask;
    else points.push({ day, mask });
    await db.app_metadata.put({ key, value: JSON.stringify(points) });
  });
}
