import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import { addPersonalNote, reportFlashcard } from '@/services/flashcard.service';
import { challengeHistory } from '@/services/study-history';
import { loadReviewCalendar, reviewForecast, reviewTime } from '@/services/review-calendar';
import { useReviewClock } from '@/hooks/useReviewClock';
import type { FlashcardCard, FlashcardDeck, FlashcardReviewEvent } from '@/types';
import './history.css';

function Forecast({ owner, ids }: { owner: string; ids: string[] }) {
  const clock = useReviewClock();
  const [day, setDay] = useState(0);
  const data = useLiveQuery(() => reviewForecast(owner, ids), [owner, ids.join(','), clock]);
  if (!data) return <p>Opening forecast…</p>;
  return (
    <>
      <p>
        {data.overdue} overdue from earlier days. Forecasts use the selected decks and change as you
        review.
      </p>
      <div className="forecast-days">
        {data.week.map((d, i) => (
          <button key={d.time} aria-pressed={i === day} onClick={() => setDay(i)}>
            {i === 0 ? 'Today' : new Date(d.time).toLocaleDateString(undefined, { weekday: 'short' })}
            <strong>{d.count}</strong>
          </button>
        ))}
      </div>
      <p>
        {new Date(data.week[day].time).toLocaleDateString()} ·{' '}
        {data.week[day].planned ? 'Study day' : 'Scheduled rest'} · {data.week[day].count} scheduled
      </p>
    </>
  );
}
function ChallengeItem({
  owner,
  card,
  events,
  next,
  personal,
  pinned,
}: {
  owner: string;
  card: FlashcardCard;
  events: FlashcardReviewEvent[];
  next: number | null;
  personal: boolean;
  pinned: boolean;
}) {
  const [note, setNote] = useState<string | null>(null),
    [report, setReport] = useState<string | null>(null),
    [message, setMessage] = useState('');
  const personalField=useLiveQuery(()=>db.app_metadata.get('vocabulary-field:'+card.$id+':note'),[owner,card.$id]);
  const syncedNote=personalField?JSON.parse(personalField.value).choices[0]?.value:undefined;
  const saved = useLiveQuery(() => db.student_deck_notes.get(owner + '_' + card.$id), [owner, card.$id]);
  async function act(fn: () => Promise<unknown>, ok: string) {
    try {
      await fn();
      setMessage(ok);
    } catch {
      setMessage('Could not save that change. Please try again.');
    }
  }
  return (
    <details className="challenge-item">
      <summary>{card.front}</summary>
      <p>{card.back}</p><a className="underline" href={'#/vocabulary/'+encodeURIComponent(card.$id)}>Open word and saved examples</a>
      <p>Next review · {next === null ? 'New card' : new Date(next).toLocaleString()}</p>
      {events.length > 0 && (
        <p>
          Recent ratings ·{' '}
          {events
            .map(
              (e) =>
                new Date(e.reviewedAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                }) +
                ' ' +
                e.rating,
            )
            .join(' · ')}
        </p>
      )}
      <label>
        Private memory aid
        <textarea
          maxLength={2000}
          value={note ?? syncedNote ?? saved?.personalNote ?? ''}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <button
        disabled={note === null}
        onClick={() =>
          void act(
            async () => {const {editVocabulary}=await import('@/services/vocabulary-private');await editVocabulary(owner,card,'note',note||'');setNote(null);},
            'Private memory aid saved.',
          )
        }
      >
        Save memory aid
      </button>
      {pinned && (
        <button onClick={() => void db.app_metadata.delete('challenge-pin:' + owner + ':' + card.$id)}>
          Remove my pin
        </button>
      )}
      {!personal && <button onClick={() => setReport('')}>Report card</button>}
      {report !== null && (
        <label>
          What needs correcting?
          <textarea value={report} onChange={(e) => setReport(e.target.value)} />
          <button
            disabled={report.trim().length < 3}
            onClick={() =>
              void act(async () => {
                await reportFlashcard(card.$id, report);
                setReport(null);
              }, 'Report sent to your teacher.')
            }
          >
            Send report
          </button>
        </label>
      )}
      {message && <p role="status">{message}</p>}
    </details>
  );
}
function Challenges({ owner, decks }: { owner: string; decks: FlashcardDeck[] }) {
  const navigate = useNavigate();
  const [limit, setLimit] = useState(25);
  const data = useLiveQuery(async () => {
    const ids = new Set(decks.map((d) => d.$id)),
      prefix = 'challenge-pin:' + owner + ':';
    const [events, pins, states, calendar, notes] = await Promise.all([
      db.flashcard_review_events.where('userId').equals(owner).toArray(),
      db.app_metadata.where('key').startsWith(prefix).primaryKeys(),
      db.student_card_state.where('userId').equals(owner).toArray(),
      loadReviewCalendar(owner),
      db.student_deck_notes.where('userId').equals(owner).toArray(),
    ]);
    const blocked = new Set(
      notes
        .filter((n) => n.suspended || Date.parse(n.buriedUntil || '') > Date.now())
        .map((n) => n.cardId),
    );
    const scoped = events.filter((e) => ids.has(e.deckId)),
      history = challengeHistory(scoped),
      pinned = new Set(pins.map((k) => k.slice(prefix.length)));
    for (const id of pinned) if (!history.has(id)) history.set(id, []);
    const state = new Map(states.map((s) => [s.cardId, s]));
    const cards = (await db.flashcard_cards.bulkGet([...history.keys()])).filter(
      (c): c is FlashcardCard => !!c && ids.has(c.deckId) && !blocked.has(c.$id),
    );
    const pinnedEvents = pinned.size ? scoped.filter(e=>pinned.has(e.cardId)).sort((a,b)=>b.reviewedAt.localeCompare(a.reviewedAt)) : [];
    for (const e of pinnedEvents) {
      const h = history.get(e.cardId);
      if (h && h.length < 8 && !h.includes(e)) h.push(e);
    }
    return cards.map((card) => {
      const s = state.get(card.$id);
      return {
        card,
        events: history.get(card.$id)!,
        next: s ? reviewTime(s, calendar(s.deckId)) : null,
        pinned: pinned.has(card.$id),
      };
    });
  }, [owner, decks.map((d) => d.$id).join(',')]);
  if (!data) return <p>Opening collection…</p>;
  function start(practice: boolean) {
    if (!data?.length) return;
    const deckIds = [...new Set(data.map((d) => d.card.deckId))],
      cardIds = data.map((d) => d.card.$id);
    sessionStorage.setItem(
      'challenge-session:' + owner,
      JSON.stringify({ userId: owner, cardIds, deckIds }),
    );
    navigate(
      '/decks/combined/review?' +
        new URLSearchParams({
          decks: deckIds.join(','),
          selection: 'challenges',
          autostart: '1',
          mode: practice ? 'unlimited' : 'due',
        }),
    );
  }
  return (
    <>
      <p>
        {data.length} challenge cards. Cards appear after missed recalls on two different days. Two
        successful study days help them graduate.
      </p>
      {data.length > 0 && (
        <>
          <button onClick={() => start(true)}>Unlimited practice</button>
          <button onClick={() => start(false)}>Review due challenges</button>
        </>
      )}
      {data.slice(0, limit).map((d) => (
        <ChallengeItem
          key={d.card.$id}
          {...d}
          owner={owner}
          personal={decks.find((deck) => deck.$id === d.card.deckId)?.type === 'personal'}
        />
      ))}
      {data.length > limit && <button onClick={() => setLimit((n) => n + 25)}>Show more cards</button>}
    </>
  );
}
export default function StudyInsights({
  owner,
  decks,
  selected,
}: {
  owner: string;
  decks: FlashcardDeck[];
  selected: string[];
}) {
  const [forecast, setForecast] = useState(false),
    [challenges, setChallenges] = useState(false);
  const [scope, setScope] = useState('selected');
  return (
    <div className="study-insights">
      <details onToggle={(e) => setForecast(e.currentTarget.open)}>
        <summary>Seven-day forecast</summary>
        {forecast && (
          <>
            <select aria-label="Forecast decks" value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value="selected">Assigned and selected personal decks</option>
              <option value="personal">Selected personal decks only</option>
              <option value="assigned">Assigned decks only</option>
            </select>
            <Forecast
              owner={owner}
              ids={decks
                .filter((d) =>
                  d.type === 'personal'
                    ? scope !== 'assigned' && selected.includes(d.$id)
                    : scope !== 'personal',
                )
                .map((d) => d.$id)}
            />
          </>
        )}
      </details>
      <details onToggle={(e) => setChallenges(e.currentTarget.open)}>
        <summary>My challenge cards</summary>
        {challenges && <Challenges owner={owner} decks={decks} />}
      </details>
    </div>
  );
}
