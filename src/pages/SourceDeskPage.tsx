import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/db/schema';
import {
  localSources,
  projectSource,
  refreshSources,
  saveSource,
  flushSources,
  type Source,
  type Target,
  type SourceRecord,
} from '@/services/generated-sources';
import { exampleSource } from '@/data/source-examples';
import { SourceTransfer } from '@/components/flashcards/SourceTransfer';
import { MaskEditor } from '@/components/flashcards/MaskEditor';
import { clozeTargets, hideSelection } from '@/services/cloze-author';
import { ReviewFace, type FaceActions } from '@/components/flashcards/ReviewFace';
import { recommended } from '@/services/study-preferences';
import type { FlashcardCard } from '@/types';
import '@/components/flashcards/sources.css';

export default function SourceDeskPage() {
  const { deckId = '' } = useParams(),
    { user } = useAuth(),
    owner = user?.$id || '';
  const deck = useLiveQuery(() => db.flashcard_decks.get(deckId), [deckId]);
  const records = useLiveQuery(() => localSources(deckId), [deckId]);
  const [source, setSource] = useState<Source>(() => exampleSource('cloze')),
    [base, setBase] = useState(''),
    [index, select] = useState(0);
  const [preview, setPreview] = useState<FlashcardCard>(),
    [revealed, reveal] = useState(false),
    [error, fail] = useState(''),
    [busy, setBusy] = useState(false);
  const sentence = useRef<HTMLTextAreaElement>(null),
    undo = useRef<Source[]>([]),
    redo = useRef<Source[]>([]);
  const actions = useRef<FaceActions | null>(null);
  useEffect(() => {
    if (!owner || owner !== deck?.creatorId) return;
    const sync = () =>
      void flushSources(owner, deckId)
        .then(() => refreshSources(owner, deckId))
        .catch((e) => fail(e.message));
    sync();
    window.addEventListener('online', sync);
    return () => window.removeEventListener('online', sync);
  }, [deck?.creatorId, owner, deckId]);
  useEffect(() => {
    let live = true;
    reveal(false);
    projectSource(deckId, source, '')
      .then((cards) => {
        if (live) setPreview(cards[index]);
      })
      .catch(() => {
        if (live) setPreview(undefined);
      });
    return () => {
      live = false;
    };
  }, [source, deckId, index]);
  function open(s: Source, revision = '') {
    undo.current = [];
    redo.current = [];
    setSource(s);
    setBase(revision);
    select(0);
    fail('');
  }
  function change(fields: Partial<Source>) {
    undo.current = [...undo.current.slice(-59), source];
    redo.current = [];
    setSource({ ...source, ...fields });
    fail('');
  }
  function history(back: boolean) {
    const from = back ? undo : redo,
      to = back ? redo : undo,
      next = from.current.pop();
    if (next) {
      to.current.push(source);
      setSource(next);
      select(Math.min(index, Math.max(0, next.targets.length - 1)));
    }
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'z' &&
        !(e.target as HTMLElement).closest('textarea,input')
      ) {
        e.preventDefault();
        history(!e.shiftKey);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  function updateSentence(text: string) {
    try {
      const targets = clozeTargets(text, source.targets);
      change({ text, targets });
      select(Math.min(index, Math.max(0, targets.length - 1)));
    } catch {
      change({ text });
    }
  }
  function hide(group = false) {
    try {
      const el = sentence.current!;
      const fields = hideSelection(
        source,
        el.selectionStart,
        el.selectionEnd,
        group ? target?.key : undefined,
      );
      change(fields);
      if (!group)
        select(fields.targets.findIndex((t) => !source.targets.some((old) => old.id === t.id)));
    } catch (e) {
      fail((e as Error).message);
    }
  }
  const target = source.targets[index];
  function editTarget(fields: Partial<Target>) {
    change({ targets: source.targets.map((t, i) => (i === index ? { ...t, ...fields } : t)) });
  }
  async function save() {
    const changed =
      saved?.source.targets.flatMap((old) => {
        const next = source.targets.find((t) => t.id === old.id);
        return next && next.answer !== old.answer ? [old.answer + ' → ' + next.answer] : [];
      }) || [];
    if (
      changed.length &&
      !window.confirm(
        'Keep existing reviews for these corrected answers? ' +
          changed.join(', ') +
          '. Cancel to replace the target and start a new history.',
      )
    )
      return;
    setBusy(true);
    fail('');
    try {
      setBase(await saveSource(owner, deckId, source, base));
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const saved = records?.find((r) => r.source.id === source.id);
  if (!deck) return <p role="status">Opening deck…</p>;
  if (deck.creatorId !== owner) return <p>Only the owner can edit this deck.</p>;
  return (
    <main className="source-desk">
      <Link to="/decks">← Knowledge</Link>
      <h1>{deck.title}</h1>
      <div className="source-tools">
        <button onClick={() => open(exampleSource('cloze'))}>New cloze</button>
        <button onClick={() => open(exampleSource('image'))}>New image occlusion</button>
        {!!records?.length && (
          <label>
            Saved sources
            <select
              value={base ? source.id : ''}
              onChange={(e) => {
                const row = records.find((r: SourceRecord) => r.source.id === e.target.value);
                if (row) open(row.source, row.revision);
              }}
            >
              <option value="" disabled>
                Select source
              </option>
              {records.map((r) => (
                <option key={r.source.id} value={r.source.id}>
                  {r.source.title}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="source-columns">
        <section>
          <h2>{source.kind === 'cloze' ? 'Cloze deletion' : 'Image occlusion'}</h2>
          <label>
            Source title
            <input value={source.title} onChange={(e) => change({ title: e.target.value })} />
          </label>
          {source.kind === 'cloze' ? (
            <>
              <label>
                Sentence
                <textarea
                  ref={sentence}
                  aria-label="Sentence"
                  value={source.text || ''}
                  onChange={(e) => updateSentence(e.target.value)}
                />
              </label>
              <div className="source-tools">
                <button onMouseDown={(e) => e.preventDefault()} onClick={() => hide()}>
                  Hide selection
                </button>
                {target && (
                  <button onMouseDown={(e) => e.preventDefault()} onClick={() => hide(true)}>
                    Group with selected blank
                  </button>
                )}
              </div>
            </>
          ) : (
            <MaskEditor
              source={source}
              owner={owner}
              deck={deckId}
              card={preview?.$id || ''}
              index={index}
              select={select}
              change={change}
              error={fail}
            />
          )}
          <div className="source-tools">
            <button disabled={!undo.current.length} onClick={() => history(true)}>
              Undo edit
            </button>
            <button disabled={!redo.current.length} onClick={() => history(false)}>
              Redo edit
            </button>
          </div>
          {!!source.targets.length && (
            <label>
              Preview target
              <select
                aria-label="Preview target"
                value={index}
                onChange={(e) => select(+e.target.value)}
              >
                {source.targets.map((t, i) => (
                  <option key={t.id} value={i}>
                    {i + 1}. {t.answer}
                  </option>
                ))}
              </select>
            </label>
          )}
          {target && (
            <>
              <label>
                Answer
                <input
                  readOnly={source.kind==='cloze'} title={source.kind==='cloze'?'Edit the marked phrase in the sentence.':undefined}
                  value={target.answer}
                  onChange={(e) => editTarget({ answer: e.target.value })}
                />
              </label>
              <label>
                Meaning
                <input
                  value={target.meaning || ''}
                  onChange={(e) => editTarget({ meaning: e.target.value })}
                />
              </label>
              {source.kind === 'image' && target.shapes?.[0] && (
                <div className="source-tools">
                  {(['x', 'y', 'w', 'h'] as const).map((k) => (
                    <label key={k}>
                      {{ x: 'Left', y: 'Top', w: 'Width', h: 'Height' }[k]}
                      <input
                        type="number"
                        min="0"
                        max="1"
                        step=".005"
                        value={target.shapes![0][k]}
                        onChange={(e) =>
                          editTarget({
                            shapes: target.shapes!.map((r, i) =>
                              i === 0 ? { ...r, [k]: Number(e.target.value) } : r,
                            ),
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
              )}
            </>
          )}
          <details>
            <summary>Language, source and recall</summary>
            <label>
              Language
              <input
                value={source.language || ''}
                onChange={(e) => change({ language: e.target.value })}
              />
            </label>
            <label>
              Sentence translation
              <input
                value={source.translation || ''}
                onChange={(e) => change({ translation: e.target.value })}
              />
            </label>
            <label>
              Source attribution
              <input
                value={source.attribution || ''}
                onChange={(e) => change({ attribution: e.target.value })}
              />
            </label>
            <label>
              Instructions
              <input
                value={source.instructions || ''}
                onChange={(e) => change({ instructions: e.target.value })}
              />
            </label>
            <label>
              Recall timer in seconds (0 disables)
              <input
                type="number"
                min="0"
                max="120"
                placeholder="Study preference"
                value={source.seconds ?? ''}
                onChange={(e) =>
                  change({
                    seconds:
                      e.target.value === ''
                        ? undefined
                        : Math.min(120, Math.max(0, +e.target.value)),
                  })
                }
              />
            </label>
            <label>
              <span>
                <input
                  type="checkbox"
                  checked={!!source.hideAll}
                  onChange={(e) => change({ hideAll: e.target.checked })}
                />{' '}
                Hide all targets, recall one
              </span>
            </label>
            {target && (
              <>
                {(
                  [
                    'pronunciation',
                    'hint',
                    'detail',
                    'example',
                    'exampleTranslation',
                    'audio',
                    'exampleAudio',
                  ] as const
                ).map((k, i) => (
                  <label key={k}>
                    {
                      [
                        'Pronunciation',
                        'Hint',
                        'Explanation',
                        'Example',
                        'Example translation',
                        'Word recording reference',
                        'Sentence recording reference',
                      ][i]
                    }
                    <input
                      value={target[k] || ''}
                      onChange={(e) => editTarget({ [k]: e.target.value })}
                    />
                  </label>
                ))}
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        'Give this target a fresh review history? Its previous reviews will stay archived.',
                      )
                    )
                      editTarget({ id: crypto.randomUUID() });
                  }}
                >
                  Replace target with new learning material
                </button>
              </>
            )}
          </details>
          <button className="primary" disabled={busy} onClick={() => void save()}>
            Save source
          </button>
          <output aria-live="polite">
            {error ||
              saved?.error ||
              (busy
                ? 'Saving…'
                : saved && JSON.stringify(saved.source) !== JSON.stringify(source)
                  ? 'Unsaved changes'
                  : base
                    ? saved?.pending.length
                      ? 'Saved on this device · waiting to sync'
                      : 'Saved and synced'
                    : 'Draft')}
          </output>
        </section>
        <section className="pref-preview" data-theme="book">
          <h2>Author preview</h2>
          {preview ? (
            <ReviewFace
              key={preview.$id}
              owner={owner}
              seed="author"
              prefs={recommended}
              audio={recommended.audio}
              actions={actions}
              card={preview}
              title="Preview"
              position=""
              mastery=""
              revealed={revealed}
              onReveal={() => reveal(true)}
              leaving={null}
              disabled={false}
              browse
              onBrowse={() => reveal(false)}
              onRate={() => {}}
              focus={false}
              paused={false}
              arrival={0}
            />
          ) : (
            <p>Finish the source to preview this target.</p>
          )}
        </section>
      </div>
      <SourceTransfer owner={owner} deck={deckId} records={records || []} draft={source} />
      {saved?.error && (
        <button
          onClick={() => {
            if (window.confirm('Discard this pending edit and load the server copy?'))
              void refreshSources(owner, deckId, source.id)
                .then(() => localSources(deckId))
                .then((rs) => {
                  const r = rs.find((v) => v.source.id === source.id);
                  if (r) open(r.source, r.revision);
                })
                .catch((e) => fail(e.message));
          }}
        >
          Reload saved source
        </button>
      )}
      <Link className="desk-link" to={`/decks/${deckId}/review`}>
        Study this deck
      </Link>
    </main>
  );
}
