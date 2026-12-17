import type { FlashcardReviewEvent } from '@/types';
export function dayKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}
export function dateOf(key: string) {
  return new Date(key + 'T12:00:00');
}
export type Activity = 'all' | 'reviews' | 'reading' | 'quizzes' | 'episodes';
export type Day = {
  reviews: number;
  seconds: number;
  reading: number;
  sentences?: number;
  readingMs?: number;
  quizzes: number;
  episodes: number;
};
export const emptyDay = (): Day => ({ reviews: 0, seconds: 0, reading: 0, quizzes: 0, episodes: 0 });
export function buildDays(
  events: Pick<FlashcardReviewEvent, 'reviewedAt' | 'elapsedSeconds'>[],
  annotations: string[],
  quizzes: string[],
  episodes: string[] = [],
) {
  const days = new Map<string, Day>();
  function entry(time: string) {
    const k = dayKey(new Date(time));
    let d = days.get(k);
    if (!d) {
      d = emptyDay();
      days.set(k, d);
    }
    return d;
  }
  for (const e of events) {
    const d = entry(e.reviewedAt);
    d.reviews++;
    d.seconds += Math.max(0, Math.min(60, e.elapsedSeconds || 0));
  }
  for (const a of annotations) entry(a).reading++;
  for (const q of quizzes) entry(q).quizzes++;
  for (const e of episodes) entry(e).episodes++;
  return days;
}
export function activity(d: Day, filter: Activity) {
  const reading=d.reading+(d.sentences||0);
  return filter === 'all' ? d.reviews + reading + d.quizzes + d.episodes : filter==='reading'?reading:d[filter];
}
export function dateRange(range: string, now = new Date()) {
  const start = new Date(now),
    end = new Date(now);
  start.setHours(12, 0, 0, 0);
  end.setHours(12, 0, 0, 0);
  if (range === 'month') start.setDate(1);
  else if (range === 'weeks') start.setDate(start.getDate() - 83);
  else {
    start.setFullYear(start.getFullYear() - (range === 'previous' ? 1 : 0), 0, 1);
    if (range === 'previous') end.setFullYear(start.getFullYear(), 11, 31);
  }
  const keys: string[] = [];
  for (; start <= end; start.setDate(start.getDate() + 1)) keys.push(dayKey(start));
  return keys;
}
export type SchedulePoint = { day: string; mask: number };
export function consistency(
  days: Map<string, Day>,
  history: SchedulePoint[],
  keys: string[],
  today: string,
) {
  let due = 0,
    done = 0,
    index = -1;
  for (const day of keys) {
    while (index + 1 < history.length && history[index + 1].day <= day) index++;
    if (index < 0 || !(history[index].mask & (1 << dateOf(day).getDay()))) continue;
    const active = activity(days.get(day) || emptyDay(), 'all') > 0;
    if (day === today && !active) continue;
    due++;
    if (active) done++;
  }
  return { due, done };
}
// Keep the most recent rating for each local day, while retaining that day's recall failures.
export function challengeHistory(events: FlashcardReviewEvent[]) {
  const groups = new Map<string, FlashcardReviewEvent[]>();
  for (const e of events) {
    const g = groups.get(e.cardId);
    if (g) g.push(e);
    else groups.set(e.cardId, [e]);
  }
  const result = new Map<string, FlashcardReviewEvent[]>();
  for (const [card, group] of groups) {
    if (group.length < 2) continue;
    group.sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt));
    const byDay = new Map<string, { again: boolean; last: string }>();
    for (const e of group) {
      const day = dayKey(new Date(e.reviewedAt));
      if (!byDay.has(day) && byDay.size === 6) break;
      const d = byDay.get(day) || { again: false, last: e.rating };
      d.again ||= e.rating === 'again';
      byDay.set(day, d);
    }
    const recent = [...byDay.values()];
    if (
      recent.filter((d) => d.again).length >= 2 &&
      !recent.slice(0, 2).every((d) => !d.again && ['good', 'easy'].includes(d.last))
    )
      result.set(card, group.slice(0, 8));
  }
  return result;
}
