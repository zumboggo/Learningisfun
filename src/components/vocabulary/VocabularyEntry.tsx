import { useEffect, useState, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { db } from '@/db/schema';
import {
  editVocabulary,
  identity,
  fieldValue,
  type Field,
  type Context,
} from '@/services/vocabulary-private';
import {
  library,
  makeEntry,
  sourcePath,
  type Entry,
} from '@/services/my-vocabulary';
import {
  matches,
  saveReadingWord,
  type Match,
  type localVocabulary,
} from '@/services/reader-words';
import { canPlay, playTrack, prepareSound } from '@/services/pronunciation';
import { defaultAudio } from '@/services/card-media';
import { challengeHistory } from '@/services/study-history';
import type { Book } from '@/services/sentence-book';
import './vocabulary.css';

type Library = Awaited<ReturnType<typeof library>>;
type EntryData = Pick<Library, 'index' | 'fields'>;
export function VocabularyEntry({
  owner,
  entry: e,
  data,
  onClose,
  revisit,
}: {
  owner: string;
  entry: Entry;
  data: EntryData;
  onClose?: () => void;
  revisit?: (context: Context) => boolean;
}) {
  const id = e.card.$id,
    [draft, setDraft] = useState<string | null>(null),
    [sample, setSample] = useState(''),
    [status, tell] = useState(''),
    [target, correct] = useState(''),
    [busy, setBusy] = useState(false);
  const [report, reportText] = useState<string | null>(null);
  const [editing, editExample] = useState<{ id: string; text: string } | null>(
    null,
  );
  const player = useRef<AbortController | null>(null);
  useEffect(() => {
    return () => player.current?.abort();
  }, [id, owner]);
  const history =
    useLiveQuery(
      () =>
        db.flashcard_review_events
          .where('cardId')
          .equals(id)
          .and((r) => r.userId === owner)
          .sortBy('reviewedAt'),
      [id, owner],
    ) || [];
  const playable = useLiveQuery(
    () => canPlay(owner, e.card, 'word', { ...e.media, language: e.lang }),
    [owner, id, e.media.audio],
  );
  const candidates = matches(data.index, e.lang, { text: e.word }).filter(
    (x) => x.kind === 'word' && x.card.$id !== id,
  );
  const fav = fieldValue(data.fields, id, 'favourite');
  async function act(action: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try {
      await action();
      tell(ok);
    } catch (err) {
      tell((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function edit(field: Field, value: string) {
    return editVocabulary(owner, e.card, field, value);
  }
  async function speak(c?: Context) {
    player.current?.abort();
    const token = new AbortController();
    player.current = token;
    prepareSound();
    try {
      await playTrack(
        owner,
        e.card,
        c
          ? {
              ...e.media,
              language: e.lang,
              example: c.text,
              exampleAudio: c.audio,
            }
          : { ...e.media, language: e.lang },
        c ? 'example' : 'word',
        { ...defaultAudio, deviceFirst: false },
        1,
        token.signal,
      );
      tell('');
    } catch (err) {
      if (!token.signal.aborted) tell((err as Error).message);
    }
  }
  async function addExample() {
    const text = sample.trim();
    if (!text) return;
    const book: Book = {
      id: 'personal',
      title: 'My example',
      revision: '1',
      language: e.lang,
      translationLanguage: e.media.translationLanguage || '',
      chapters: [],
    };
    if (
      e.examples.some((c) => c.sourceType === 'personal' && c.text === text)
    ) {
      setSample('');
      return;
    }
    let sid = await identity('ex_', [owner, id, text]);
    const contextId = await identity('rc_', [owner, id, book.id, sid]);
    const edited = fieldValue(data.fields, contextId, 'exampleText');
    if (edited === '') {
      await editVocabulary(owner, e.card, 'exampleText', text, contextId);
      setSample('');
      return;
    }
    if (edited !== undefined && edited !== text)
      sid = await identity('ex_', [owner, id, text, crypto.randomUUID()]);
    await saveReadingWord({
      owner,
      book,
      sentence: { text, id: sid, paragraph: sid, groups: [] },
      phrase: { text: e.word, pinyin: e.pron, gloss: e.meaning },
      choice: e,
      sourceType: 'personal',
    });
    setSample('');
  }
  return (
    <article className="vocab-entry" aria-busy={busy}>
      {onClose && (
        <button className="vocab-back" onClick={onClose}>
          ← Back
        </button>
      )}
      <h2 lang={e.lang}>{e.word}</h2>
      <p className="vocab-phonetic">{e.pron}</p>
      <p className="vocab-meaning">{e.meaning}</p>
      {e.media.meanings && <p>{e.media.meanings}</p>}
      <p className="vocab-meta">
        {[
          e.media.partOfSpeech,
          e.deck,
          e.kind === 'word' ? '' : e.kind + ' prompt',
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <div className="vocab-actions">
        {playable && <button onClick={() => void speak()}>◖ Listen</button>}
        <span>
          {e.mastery} ·{' '}
          {e.state?.dueDate
            ? 'Review ' + new Date(e.state.dueDate).toLocaleDateString()
            : 'No scheduled date'}
        </span>
      </div>
      {challengeHistory(history).has(id) && (
        <p>
          This card has brought several difficult review days. Try a saved
          sentence or write a memory aid.
        </p>
      )}
      {candidates.length > 0 && (
        <details>
          <summary>Other meanings in my decks</summary>
          {candidates.map((m) => (
            <p key={m.card.$id}>
              <Link to={'/vocabulary/' + encodeURIComponent(m.card.$id)}>
                {m.pron} · {m.meaning}
              </Link>{' '}
              <small>{m.deck}</small>
            </p>
          ))}
        </details>
      )}
      <h3>My examples</h3>
      {!e.examples.length && (
        <p className="vocab-meta">
          Save a sentence while reading or add one below.
        </p>
      )}
      {e.examples.map((c) => (
        <section className="vocab-example" key={c.id}>
          <small>
            {c.title}
            {fav === c.id ? ' · Favourite' : ''}
          </small>
          <p lang={e.lang}>{c.text}</p>
          {c.translation && <p className="vocab-meta">{c.translation}</p>}
          <details>
            <summary>Example actions</summary>
            <div className="vocab-actions">
              {sourcePath(c) && (
                <Link
                  to={sourcePath(c)}
                  onClick={(ev) => {
                    if (revisit?.(c)) ev.preventDefault();
                  }}
                >
                  {c.sourceType === 'episode'
                    ? 'Revisit conversation'
                    : 'Revisit sentence'}
                </Link>
              )}
              <button onClick={() => void speak(c)}>Hear example</button>
              <button
                disabled={busy}
                onClick={() =>
                  void act(
                    () => edit('favourite', fav === c.id ? '' : c.id),
                    'Favourite updated.',
                  )
                }
              >
                {fav === c.id ? 'Clear favourite' : 'Make favourite'}
              </button>
              {c.sourceType === 'personal' && (
                <button onClick={() => editExample({ id: c.id, text: c.text })}>
                  Edit my example
                </button>
              )}
              {!!candidates.length && (
                <button onClick={() => correct(target === c.id ? '' : c.id)}>
                  Correct sense
                </button>
              )}
            </div>
            {(data.fields.get(c.id + ':sense')?.choices.length || 0) > 1 && (
              <p>
                Two devices chose a sense for this example. Choose a meaning
                below to confirm it.{' '}
                <button
                  onClick={() =>
                    void act(
                      () => editVocabulary(owner, e.card, 'sense', id, c.id),
                      'Sense confirmed.',
                    )
                  }
                >
                  Keep this meaning
                </button>
              </p>
            )}
            {editing?.id === c.id && (
              <div>
                <textarea
                  aria-label="Edit example text"
                  disabled={busy}
                  maxLength={1500}
                  value={editing.text}
                  onChange={(event) =>
                    editExample({ ...editing, text: event.target.value })
                  }
                />
                <button
                  disabled={busy}
                  onClick={() =>
                    void act(async () => {
                      await editVocabulary(
                        owner,
                        e.card,
                        'exampleText',
                        editing.text.trim(),
                        c.id,
                      );
                      editExample(null);
                    }, 'Example updated.')
                  }
                >
                  {editing.text.trim() ? 'Save changes' : 'Remove my example'}
                </button>
              </div>
            )}
            {target === c.id && (
              <div>
                <p>Which entry should hold this example?</p>
                {candidates.map((m) => (
                  <button
                    key={m.card.$id}
                    disabled={busy}
                    onClick={() =>
                      void act(
                        () =>
                          editVocabulary(
                            owner,
                            m.card,
                            'sense',
                            m.card.$id,
                            c.id,
                          ),
                        'Example moved. Both review histories are preserved.',
                      )
                    }
                  >
                    {m.pron} · {m.meaning} · {m.deck}
                  </button>
                ))}
              </div>
            )}
          </details>
        </section>
      ))}
      <details>
        <summary>Add a personal example</summary>
        <textarea
          aria-label="Personal example"
          disabled={busy}
          maxLength={1500}
          value={sample}
          onChange={(ev) => setSample(ev.target.value)}
        />
        <button
          disabled={busy || !sample.trim()}
          onClick={() => void act(addExample, 'Example saved.')}
        >
          Save example
        </button>
      </details>
      <details>
        <summary>My memory aid</summary>
        <textarea
          aria-label="My memory aid"
          disabled={busy}
          maxLength={2000}
          value={draft ?? e.note}
          onChange={(ev) => setDraft(ev.target.value)}
        />
        <button
          disabled={busy || draft === null}
          onClick={() =>
            void act(async () => {
              await edit('note', draft || '');
              setDraft(null);
            }, 'Private memory aid saved.')
          }
        >
          Save memory aid
        </button>
      </details>
      {(data.fields.get(id + ':note')?.choices.length || 0) > 1 && (
        <details>
          <summary>Concurrent memory aids</summary>
          {data.fields.get(id + ':note')?.choices.map((v) => (
            <button key={v.nonce} onClick={() => setDraft(v.value)}>
              {v.value || '(empty)'}
            </button>
          ))}
        </details>
      )}
      <details>
        <summary>Review history and options</summary>
        {history.length ? (
          <ol>
            {history
              .slice(-12)
              .reverse()
              .map((h) => (
                <li key={h.$id}>
                  {new Date(h.reviewedAt).toLocaleDateString()} · {h.rating}
                </li>
              ))}
          </ol>
        ) : (
          <p>No review events on this device.</p>
        )}
        <Link
          to={
            '/decks/' +
            encodeURIComponent(e.card.deckId) +
            '/review?autostart=1&mode=unlimited&practiceWord=' +
            encodeURIComponent(id)
          }
        >
          Practise this word
        </Link>
        <button onClick={() => reportText(report === null ? '' : null)}>
          Report a card problem
        </button>
        {report !== null && (
          <label>
            What needs correcting?
            <textarea
              value={report}
              maxLength={1000}
              onChange={(ev) => reportText(ev.target.value)}
            />
            <button
              disabled={busy || report.trim().length < 3}
              onClick={() =>
                void act(async () => {
                  const { reportFlashcard } = await import(
                    '@/services/flashcard.service'
                  );
                  await reportFlashcard(id, report);
                  reportText(null);
                }, 'Card problem reported.')
              }
            >
              Send report
            </button>
          </label>
        )}
        <button
          onClick={() =>
            void act(
              () => edit('archived', e.archived ? '' : 'yes'),
              e.archived
                ? 'Restored to My Vocabulary.'
                : 'Hidden from My Vocabulary. Your review schedule is preserved.',
            )
          }
        >
          {e.archived ? 'Restore in My Vocabulary' : 'Archive in My Vocabulary'}
        </button>
      </details>
      <output role="status">{status}</output>
    </article>
  );
}
export function WordPanel({
  owner,
  id,
  revisit,
  onClose,
}: {
  owner: string;
  id: string;
  revisit?: (context: Context) => boolean;
  onClose: () => void;
}) {
  const data = useLiveQuery(() => library(owner), [owner]);
  const entry = data?.byId.get(id);
  return (
    <div className="vocab-panel">
      {entry && data ? (
        <VocabularyEntry
          key={id}
          owner={owner}
          entry={entry}
          data={data}
          revisit={revisit}
          onClose={onClose}
        />
      ) : (
        <>
          <button onClick={onClose}>Back</button>
          <p>
            {data ? 'This vocabulary entry is unavailable.' : 'Opening entry…'}
          </p>
        </>
      )}
    </div>
  );
}

export function PreparedWordPanel({
  owner,
  match,
  inventory,
  onClose,
  revisit,
}: {
  owner: string;
  match: Match;
  inventory: Awaited<ReturnType<typeof localVocabulary>>;
  onClose: () => void;
  revisit?: (context: Context) => boolean;
}) {
  const id = match.card.$id;
  const saved = useLiveQuery(
    () => db.student_deck_notes.get(owner + '_' + id),
    [owner, id],
  );
  const note =
    fieldValue(inventory.fields, id, 'note') ?? saved?.personalNote ?? '';
  const entry = makeEntry(
    match,
    inventory.states.get(id),
    inventory.contexts.get(id) || [],
    note,
    fieldValue(inventory.fields, id, 'archived') === 'yes',
  );
  return (
    <div className="vocab-panel">
      <VocabularyEntry
        owner={owner}
        entry={entry}
        data={inventory}
        onClose={onClose}
        revisit={revisit}
      />
    </div>
  );
}
