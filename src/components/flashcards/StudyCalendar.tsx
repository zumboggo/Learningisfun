import { episodeDb } from '@/db/episode-attempts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import {
  activity,
  buildDays,
  consistency,
  dateOf,
  dateRange,
  dayKey,
  emptyDay,
  type Activity,
  type SchedulePoint,
} from '@/services/study-history';
import { useStudyPreferences } from '@/services/study-preferences';
import './history.css';
export default function StudyCalendar({ owner }: { owner: string }) {
  const prefs = useStudyPreferences(owner);
  const [range, setRange] = useState('weeks'),
    [filter, setFilter] = useState<Activity>('all'),
    [selected, setSelected] = useState('');
  const today = dayKey(new Date());
  const keys = useMemo(() => dateRange(range, dateOf(today)), [today, range]);
  const days = useLiveQuery(async () => {
    const [events, annotations, attempts, episodes] = await Promise.all([
      db.flashcard_review_events.where('userId').equals(owner).toArray(),
      db.text_annotations.where('authorId').equals(owner).toArray(),
      db.quiz_attempts.where('userId').equals(owner).toArray(),
      episodeDb.attempts
        .where('userId')
        .equals(owner)
        .filter((a) => a.status === 'complete' && !a.preview)
        .toArray(),
    ]);
    const days=buildDays(
      events,
      annotations.map((a) => a.createdAt),
      attempts.flatMap((a) => (a.completedAt ? [a.completedAt] : [])),
      episodes.map((a) => a.updatedAt),
    );
    for(const row of await db.app_metadata.where('key').startsWith('reader-day:'+owner+':').toArray()){
      const saved=JSON.parse(row.value) as import('@/services/reader-activity').ReaderDay;
      const d=days.get(saved.day)||emptyDay();d.sentences=(d.sentences||0)+saved.ids.length;d.readingMs=(d.readingMs||0)+saved.ms;days.set(saved.day,d);
    }
    return days;
  }, [owner]);
  const history = useLiveQuery(async () => {
    const row = await db.app_metadata.get('study-calendar-history:' + owner);
    return JSON.parse(row?.value || '[]') as SchedulePoint[];
  }, [owner]);
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scroll.current) scroll.current.scrollLeft = scroll.current.scrollWidth;
  }, [range, Boolean(days)]);
  if (!days) return <p>Opening study history…</p>;
  const key = keys.includes(selected) ? selected : keys.at(-1)!;
  const d = days.get(key) || emptyDay(),
    rhythm = consistency(days, history || [], keys, today);
  const hasPrevious = [...days.keys()].some((k) =>
    k.startsWith(String(dateOf(today).getFullYear() - 1)),
  );
  let current = 0,
    longest = 0,
    active = 0;
  for (const k of keys) {
    if (activity(days.get(k) || emptyDay(), filter)) {
      current++;
      active++;
      longest = Math.max(current, longest);
    } else if (k !== today) current = 0;
  }
  return (
    <div className="study-calendar">
      <h2 className="student-title">Study days</h2>
      <div className="history-controls">
        <select aria-label="Calendar range" value={range} onChange={(e) => setRange(e.target.value)}>
          <option value="month">This month</option>
          <option value="weeks">Last 12 weeks</option>
          <option value="year">This year</option>
          {hasPrevious && <option value="previous">Previous year</option>}
        </select>
        <select
          aria-label="Activity filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value as Activity)}
        >
          <option value="all">All recorded activity</option>
          <option value="reviews">Flashcards</option>
          <option value="reading">Reading annotations</option>
          <option value="episodes">Completed episodes</option>
          <option value="quizzes">Completed quizzes</option>
        </select>
      </div>
      <div
        ref={scroll}
        className="calendar-scroll"
        tabIndex={0}
        aria-label="Study calendar, scroll for more dates"
      >
        {range==='month'&&<><h3 className="calendar-month">{dateOf(key).toLocaleDateString(undefined,{month:'long',year:'numeric'})}</h3><div className="calendar-weekdays" aria-hidden="true">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(n=><span key={n}>{n}</span>)}</div></>}
        <div className="calendar-grid" data-month={range==='month'}>
          {keys.map((k, i) => {
            const n = activity(days.get(k) || emptyDay(), filter);
            return (
              <button
                key={k}
                style={i === 0 ? { [range==='month'?'gridColumnStart':'gridRowStart']: dateOf(k).getDay() + 1 } : undefined}
                aria-label={k + ', ' + n + ' activities'}
                aria-pressed={k === key}
                title={k}
                data-level={n === 0 ? 0 : n < 3 ? 1 : n < 8 ? 2 : n < 20 ? 3 : 4}
                onClick={() => setSelected(k)}
              >
                {dateOf(k).getDate()}
              </button>
            );
          })}
        </div>
      </div>
      <p className="calendar-day-detail" aria-live="polite">
        <strong>
          {dateOf(key).toLocaleDateString(undefined, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </strong>{' '}
        ·{' '}
        {activity(d, filter) === 0
          ? 'No recorded activity'
          : [
              (filter === 'all' || filter === 'reviews') && d.reviews > 0 && d.reviews + ' card reviews',
              (filter === 'all' || filter === 'reviews') &&
                d.seconds > 0 &&
                Math.round(d.seconds / 6) / 10 + ' active minutes',
              (filter === 'all' || filter === 'reading') &&
                d.reading > 0 &&
                d.reading + ' reading annotations',
              (filter==='all'||filter==='reading')&&!!d.sentences&&d.sentences+' distinct sentences · '+Math.round((d.readingMs||0)/6000)/10+' active reading minutes on this device',
              (filter === 'all' || filter === 'episodes') &&
                d.episodes > 0 &&
                d.episodes + ' completed episodes',
              (filter === 'all' || filter === 'quizzes') &&
                d.quizzes > 0 &&
                d.quizzes + ' completed quizzes',
            ]
              .filter(Boolean)
              .join(' · ')}
      </p>
      <p>
        {active} active days{prefs.streaks ? ' · Best streak in view ' + longest + ' days' : ''}
      </p>
      {prefs.consistency && (
        <p>
          {rhythm.due
            ? Math.round((100 * rhythm.done) / rhythm.due) +
              '% scheduled consistency · ' +
              rhythm.done +
              ' of ' +
              rhythm.due +
              ' planned days'
            : 'Your next planned day will count toward consistency.'}{' '}
          {history?.length
            ? 'Estimated from schedules observed on this device since ' + history[0].day + '.'
            : ''}
        </p>
      )}
    </div>
  );
}
