import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/db/schema';
import { stories } from '@/services/sentence-book';
import { personalEpisodes } from '@/services/episode-catalog';
import { currentRoute } from '@/services/episode-edition';
import { storedEpisode } from '@/services/episode-download';
import {
  openStory,
  storedBook,
  prepareBook,
  readiness,
} from '@/services/reader-library';
import { prepareVocabulary } from '@/services/reader-words';
import { ensureDeckCards, deckCacheKey } from '@/services/flashcard-cache';
import {
  packClips,
  inspectPack,
  downloadPack,
} from '@/services/pronunciation-pack';
import {
  studyScreensReady,
  prepareStudyScreens,
} from '@/services/offline-study-screens';
import { SUPER_SUPPORTIVE_DECK_ID as deck } from '@/services/personal-workspace';
import { retryFailedOperations, scheduleSync } from '@/services/sync.service';
import { privateScheduleInventory } from '@/services/private-schedule-inventory';
import { downloadBlob } from '@/lib/download-blob';
import './independent-episodes.css';
const changes = [
  'card_review',
  'flashcard_review_event',
  'flashcard_study_session',
  'student_card_state',
  'reading_word_context',
  'vocabulary_edit',
  'student_deck_note',
  'card',
  'deck',
];
const size = (n: number) => (n / 1e6).toFixed(1) + ' MB';
interface Row {
  id: string;
  title: string;
  detail: string;
  link: string;
  prepare?: boolean;
  stored: boolean;
}
async function inventory(owner: string): Promise<Row[]> {
  const account = db;
  const [review, reader, episodes] = await Promise.all(
    (['account', 'reader', 'episodes'] as const).map((f) =>
      studyScreensReady(f),
    ),
  );
  const cards = await account.flashcard_cards
    .where('deckId')
    .equals(deck)
    .toArray();
  const expected = await account.app_metadata.get(
      deckCacheKey(owner, deck) + ':count',
    ),
    verified =
      !!expected && Number(expected.value) === cards.length && cards.length > 0;
  const audio = await inspectPack(owner, packClips(cards, false));
  const rows: Row[] = [
    {
      id: deck,
      stored: cards.length > 0,
      title: 'Super Supportive Vocabulary',
      link: '/decks/' + deck + '/review',
      prepare: true,
      detail: !cards.length
        ? 'Requires download'
        : (verified && review
            ? 'Cards ready offline'
            : cards.length
              ? 'Partially available'
              : 'Requires download') +
          ' · ' +
          cards.length +
          ' cards on this device · ' +
          audio.downloaded +
          '/' +
          audio.available +
          ' media files · ' +
          size(audio.bytes),
    },
  ];
  for (const s of stories) {
    const b = await storedBook(s.id),
      a = b && (await readiness(owner, b));
    rows.push({
      id: s.id,
      stored: !!b,
      title: s.subtitle,
      link: '/read/' + s.id,
      prepare: true,
      detail:
        b && a
          ? (reader
              ? 'Text and translation ready offline'
              : 'Text stored · prepare viewing screens') +
            ' · ' +
            a.downloaded +
            '/' +
            a.available +
            ' recordings · ' +
            size(a.bytes)
          : 'Requires download',
    });
  }
  for (const item of personalEpisodes) {
    const ed = currentRoute(owner, item.slug)?.edition || item.edition,
      status = await storedEpisode(owner, item.slug, ed, episodes);
    rows.push({
      id: item.slug,
      stored: !!status,
      title: item.title,
      link: '/chinese/episodes/' + item.slug + '?prepare=1',
      detail: status
        ? (status.ready ? 'Ready offline' : 'Partially available') +
          ' · ' +
          status.downloaded +
          '/' +
          status.available +
          ' recordings · ' +
          size(status.bytes) +
          (status.hasFilm
            ? ' · opening film ' + (status.filmReady ? 'stored' : 'not stored')
            : '')
        : 'Requires download',
    });
  }
  return rows;
}
export default function OfflineStudy() {
  const owner = useAuth().user?.$id || '',
    [rows, setRows] = useState<Row[]>([]),
    [epoch, refresh] = useState(0),
    [busy, setBusy] = useState(''),
    [status, tell] = useState(''),
    [error, fail] = useState('');
  const job = useRef<AbortController | null>(null);
  useEffect(() => {
    let live = true;
    fail('');
    void inventory(owner)
      .then((r) => {
        if (live) setRows(r);
      })
      .catch(() => {
        if (live)
          fail('Could not inspect this device’s storage. Recheck to retry.');
      });
    return () => {
      live = false;
    };
  }, [owner, epoch]);
  useEffect(() => () => job.current?.abort(), [owner]);
  const queue = useLiveQuery(async () => {
    const ops = await db.sync_queue
      .where('entityType')
      .anyOf(changes)
      .filter((o) => o.userId === owner && o.syncStatus !== 'synced')
      .toArray();
    return {
      pending: ops.length,
      failed: ops.filter((o) => o.syncStatus === 'failed').length,
    };
  }, [owner]);
  async function prepare(id: string) {
    if (job.current) return;
    const token = new AbortController();
    job.current = token;
    setBusy(id);
    tell('Preparing on this device…');
    const note = (n: number, f: number) =>
      tell(n + ' media files checked' + (f ? ' · ' + f + ' need retry' : ''));
    try {
      if (id === deck) {
        await ensureDeckCards(owner, deck, true);
        token.signal.throwIfAborted();
        await prepareStudyScreens(false, token.signal);
        const clips = packClips(
          await db.flashcard_cards.where('deckId').equals(deck).toArray(),
          false,
        );
        const result = await downloadPack(owner, clips, token.signal, note);
        if (result.failed)
          throw Error('Some recordings are missing. Prepare again to retry.');
      } else {
        const b = await openStory(id);
        token.signal.throwIfAborted();
        await prepareVocabulary(owner);
        token.signal.throwIfAborted();
        await prepareBook(owner, b, true, token.signal, note);
      }
      token.signal.throwIfAborted();
      tell('Preparation finished. Local availability is listed below.');
    } catch (e) {
      tell(
        token.signal.aborted
          ? 'Paused. Completed files can be reused.'
          : String((e as Error).message),
      );
    } finally {
      job.current = null;
      setBusy('');
      refresh((n) => n + 1);
    }
  }
  async function exportSchedule() {
    try {
      const snapshot = await privateScheduleInventory(owner);
      downloadBlob(
        new Blob([JSON.stringify(snapshot, null, 2)], {
          type: 'application/json',
        }),
        'my-vocabulary-schedule.json',
      );
      tell(snapshot.records.length + ' personal card states included.');
    } catch {
      tell('Could not read your schedule on this device.');
    }
  }
  async function retry() {
    try {
      await retryFailedOperations(owner, changes);
      scheduleSync();
      tell('Retry requested. Check the pending count.');
    } catch {
      tell('Retry unavailable. Your changes remain on this device.');
    }
  }
  const listed = (entries: Row[]) =>
    entries.map((r) => (
      <article key={r.id}>
        <h2>
          <Link to={r.link}>{r.title}</Link>
        </h2>
        <p>{r.detail}</p>
        {r.prepare ? (
          <button disabled={!!busy} onClick={() => void prepare(r.id)}>
            {busy === r.id ? 'Preparing…' : 'Prepare on this device'}
          </button>
        ) : (
          <Link to={r.link}>Manage download</Link>
        )}
      </article>
    ));
  return (
    <main className="independent-home offline-study">
      <h1>Offline study</h1>
      <p>
        {queue
          ? queue.pending
            ? queue.pending +
              ' learning changes waiting to sync' +
              (queue.failed ? ' · ' + queue.failed + ' need retry' : '')
            : 'No pending learning changes on this device.'
          : 'Checking pending learning changes…'}{' '}
        {Boolean(queue?.failed) && (
          <button onClick={() => void retry()}>Retry sync</button>
        )}
      </p>
      <button disabled={!!busy} onClick={() => refresh((n) => n + 1)}>
        Recheck device
      </button>{' '}
      {busy && (
        <button onClick={() => job.current?.abort()}>Pause preparation</button>
      )}
      <p role="status">{error || status}</p>
      {!rows.length && !error && <p>Checking stored learning material…</p>}
      {listed(rows.filter((r) => r.stored))}
      {rows.some((r) => !r.stored) && (
        <details open={!rows.some((r) => r.stored) || undefined}>
          <summary>
            Available to prepare ({rows.filter((r) => !r.stored).length})
          </summary>
          {listed(rows.filter((r) => !r.stored))}
        </details>
      )}
      <details>
        <summary>My schedule inventory</summary>
        <p>
          Save a private copy of the Super Supportive card IDs, due dates and
          scheduling fields held on this device. This diagnostic file supports
          manual comparison. LIF has no restore command for it.
        </p>
        <button onClick={() => void exportSchedule()}>
          Download my schedule inventory
        </button>
      </details>
      <p>
        <a href={import.meta.env.BASE_URL + 'mandarin-field-guide.html'}>
          Phone checklist and seven-day trial
        </a>
      </p>
    </main>
  );
}
