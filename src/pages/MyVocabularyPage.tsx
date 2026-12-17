import { cachedAudioRefs, permitted } from '@/services/pronunciation-pack';
import { localVoice } from '@/services/pronunciation';
import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  library,
  filterEntries,
  defaultFilters,
} from '@/services/my-vocabulary';
import { prepareVocabulary } from '@/services/reader-words';
import { stored, remember } from '@/services/reader-preferences';
import { VocabularyEntry } from '@/components/vocabulary/VocabularyEntry';
import '@/components/vocabulary/vocabulary.css';

export default function MyVocabularyPage() {
  const { user, workshopMode } = useAuth();
  return user &&
    !workshopMode &&
    ['student', 'teacher', 'admin'].includes(user.role) ? (
    <Browser key={user.$id} owner={user.$id} />
  ) : (
    <p>Sign in with your learning account to open My Vocabulary.</p>
  );
}
function Browser({ owner }: { owner: string }) {
  const { cardId } = useParams(),
    [params] = useSearchParams(),
    classId = params.get('classId') || undefined;
  const data = useLiveQuery(() => library(owner), [owner]);
  const pref = 'vocabulary-filters:' + owner;
  const [f, set] = useState(() => ({
      ...defaultFilters,
      ...stored(pref, {}),
      query: '',
    })),
    [limit, more] = useState(50),
    [message, tell] = useState('');
  const update = (delta: Partial<typeof f>) => {
    const next = { ...f, ...delta };
    set(next);
    remember(pref, { ...next, query: '' });
    more(50);
  };
  useEffect(() => {
    let active = true;
    async function load() {
      if (!navigator.onLine) return;
      try {
        await prepareVocabulary(owner, classId, true);
      } catch (err) {
        if (active) tell((err as Error).message);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [owner, classId]);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  const playable = useLiveQuery(async () => {
    if (f.only !== 'playable' || !data) return;
    const voices = new Set(
      [...new Set(data.entries.map((e) => e.lang))].filter(
        (lang) => !!localVoice(lang),
      ),
    );
    const refs = [
      ...new Set(
        data.entries
          .map((e) => e.media.audio)
          .filter((ref): ref is string => !!ref && permitted(ref)),
      ),
    ];
    const available = online
      ? new Set(refs)
      : await cachedAudioRefs(owner, refs);
    return new Set(
      data.entries
        .filter(
          (e) =>
            voices.has(e.lang) ||
            (e.media.audio && available.has(e.media.audio)),
        )
        .map((e) => e.card.$id),
    );
  }, [owner, f.only, data, online]);
  const rows = useMemo(
    () =>
      filterEntries(data?.entries || [], f).filter(
        (e) => f.only !== 'playable' || playable?.has(e.card.$id),
      ),
    [data, f, playable],
  );
  const options = useMemo(() => {
    const entries = data?.entries || [];
    return {
      langs: [...new Set(entries.map((e) => e.lang))].sort(),
      decks: [
        ...new Map(entries.map((e) => [e.card.deckId, e.deck])).entries(),
      ].sort((a, b) => a[1].localeCompare(b[1])),
      sources: [
        ...new Map(
          entries.flatMap((e) =>
            e.examples.map((c) => [c.book, c.title] as const),
          ),
        ).entries(),
      ],
    };
  }, [data]);
  const linksuffix = classId ? '?classId=' + encodeURIComponent(classId) : '';
  const entry = cardId && data?.byId.get(cardId);
  const select = (
    title: string,
    k: keyof typeof defaultFilters,
    opts: [string, string][],
  ) => (
    <label>
      {title}
      <select value={f[k]} onChange={(e) => update({ [k]: e.target.value })}>
        {opts.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <main className="vocabulary">
      <Link
        className="vocab-back"
        to={cardId ? '/vocabulary' + linksuffix : '/decks'}
      >
        ← {cardId ? 'My Vocabulary' : 'Knowledge'}
      </Link>
      {cardId ? (
        entry && data ? (
          <VocabularyEntry
            key={cardId}
            owner={owner}
            entry={entry}
            data={data}
          />
        ) : (
          <p>
            {data
              ? 'This entry is unavailable in your collection.'
              : 'Opening entry…'}
          </p>
        )
      ) : (
        <>
          <h1>My Vocabulary</h1>
          <div className="vocab-search">
            <input
              type="search"
              value={f.query}
              aria-label="Search vocabulary"
              placeholder="Word, pinyin, meaning or sentence"
              onChange={(e) => update({ query: e.target.value })}
            />
          </div>
          <details className="vocab-filters">
            <summary>Filter and sort</summary>
            <div>
              {select('Language', 'lang', [
                ['', 'All languages'],
                ...options.langs.map((l) => [l, l] as [string, string]),
              ])}
              {select('Deck', 'deck', [['', 'All decks'], ...options.decks])}
              {select('Source', 'source', [
                ['', 'All sources'],
                ...options.sources,
              ])}
              {select('Mastery', 'mastery', [
                ['', 'All stages'],
                ...['new', 'learning', 'familiar', 'known'].map(
                  (x) => [x, x] as [string, string],
                ),
              ])}
              {select('Show', 'only', [
                ['', 'All active entries'],
                ['recent', 'Saved this week'],
                ['difficult', 'Recently relearning or multiple lapses'],
                ['notes', 'With a memory aid'],
                ['recordings', 'With a recording'],
                ['playable', 'Playable pronunciation'],
                ['archived', 'Archived'],
              ])}
              {select('Sort by', 'order', [
                ['alphabetical', 'Alphabetical'],
                ['recent', 'Latest encounter'],
                ['readiness', 'Next review'],
                ['difficulty', 'Review difficulty'],
              ])}
              <button onClick={() => update(defaultFilters)}>Reset view</button>
            </div>
          </details>
          <p className="vocab-count">
            {data
              ? rows.length.toLocaleString() +
                (rows.length === 1 ? ' entry' : ' entries')
              : 'Opening your collection…'}
          </p>
          {data && !rows.length && (
            <p>
              {data.entries.length
                ? 'No entries match these filters.'
                : 'Open a deck or save a word in Sentence Mode to begin.'}
            </p>
          )}
          <ul className="vocab-list">
            {rows.slice(0, limit).map((e) => (
              <li key={e.card.$id}>
                <Link
                  to={
                    '/vocabulary/' + encodeURIComponent(e.card.$id) + linksuffix
                  }
                >
                  <div>
                    <strong lang={e.lang}>{e.word}</strong>{' '}
                    <small>{e.pron}</small>
                    <p>{e.meaning}</p>
                  </div>
                  <span>
                    {e.mastery}
                    {e.examples.length > 0 && (
                      <small>
                        {e.examples.length}{' '}
                        {e.examples.length === 1 ? 'example' : 'examples'}
                      </small>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {data &&
            Array.from(data.contexts).some(([id]) => !data.byId.has(id)) && (
              <details>
                <summary>Saved examples from unavailable decks</summary>
                {Array.from(data.contexts)
                  .filter(([id]) => !data.byId.has(id))
                  .flatMap(([, examples]) =>
                    examples.map((c) => (
                      <blockquote key={c.id}>
                        <strong>{c.word}</strong> · {c.gloss}
                        <p>{c.text}</p>
                        <small>{c.title}</small>
                      </blockquote>
                    )),
                  )}
              </details>
            )}
          {rows.length > limit && (
            <button onClick={() => more(limit + 50)}>Show more words</button>
          )}
          {!!data?.entries.length && (
            <details>
              <summary>My vocabulary connections</summary>
              <p>
                {data.entries.filter((e) => e.examples.length).length} entries
                with saved examples ·{' '}
                {
                  data.entries.filter(
                    (e) => new Set(e.examples.map((c) => c.book)).size > 1,
                  ).length
                }{' '}
                with examples from several sources.
              </p>
            </details>
          )}
        </>
      )}
      <output role="status">{message}</output>
    </main>
  );
}
