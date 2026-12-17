import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useStudyPreferences } from '@/services/study-preferences';
import { gap, prepareSound } from '@/services/pronunciation';
import {
  type Book,
  type Phrase,
  type Sentence,
  type Position,
  resumeIndex,
} from '@/services/sentence-book';
import {
  voice,
  readiness,
  prepareBook,
  removeBook,
} from '@/services/reader-library';
import {
  readerKeys,
  readerDefaults,
  stored,
  remember,
  normalizedKey,
  type ReaderPreferences,
  type ReaderAction,
} from '@/services/reader-preferences';
import {
  localVocabulary,
  prepareVocabulary,
  matches,
  saveReadingWord,
  type Match,
} from '@/services/reader-words';
import { useReadingActivity } from '@/services/reader-activity';
import { Markdown } from '@/components/common/Markdown';
import { ReaderSettings } from './ReaderSettings';
import './sentence-reader.css';

type Destination = 'question' | 'observation' | 'reply';
export interface Academic {
  paragraph: (id: string) => number;
  quote?: (s: Sentence, d: Destination) => void;
  translate?: (s: Sentence, request: boolean) => Promise<string | undefined>;
  report?: (s: Sentence) => Promise<void>;
  original: boolean;
}
function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      className="sr-sheet"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <button autoFocus onClick={close} aria-label="Close dialog">
            ×
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
export default function SentenceReader({
  book,
  owner = '',
  classId,
  canSave = false,
  initialParagraph,
  onExit,
  academic,
}: {
  book: Book;
  owner?: string;
  classId?: string;
  canSave?: boolean;
  initialParagraph?: string;
  onExit: (paragraph: string) => void;
  academic?: Academic;
}) {
  const rows = useMemo(
      () => book.chapters.flatMap((ch) => ch.sentences),
      [book],
    ),
    chapterOf = useMemo(
      () =>
        new Map(
          book.chapters.flatMap((ch) =>
            ch.sentences.map((s) => [s.id, ch] as const),
          ),
        ),
      [book],
    );
  const prefKey = 'lif:reader:' + owner,
    bookKey = prefKey + ':' + book.id,
    posKey = bookKey + ':position';
  const study = useStudyPreferences(owner),
    [scoped, scope] = useState(() => stored(bookKey + ':override', false));
  const defaults = () => ({
    ...readerDefaults,
    theme: study.theme,
    ...stored(prefKey + ':prefs', {}),
    ...(scoped ? stored(bookKey + ':prefs', {}) : {}),
  });
  const [p, prefs] = useState<ReaderPreferences>(defaults),
    [keys, bindKeys] = useState(() => readerKeys(owner, study.keys));
  const [index, move] = useState(() => {
      const pos = stored<Position | undefined>(posKey, undefined);
      if (initialParagraph && pos?.paragraph !== initialParagraph) {
        const at = rows.findIndex((s) => s.paragraph === initialParagraph);
        if (at >= 0) return at;
      }
      return resumeIndex(rows, pos);
    }),
    s = rows[index],
    ch = chapterOf.get(s?.id);
  const [temporary, reveal] = useState<Partial<ReaderPreferences>>({}),
    [panel, open] = useState<'' | 'prefs' | 'index' | 'more'>(''),
    [phrase, select] = useState<Phrase | null>(null);
  const [status, tell] = useState(''),
    [playing, playingNow] = useState(false),
    [busy, saving] = useState(false),
    [down, downloading] = useState(false),
    [progress, downloadStatus] = useState('');
  const [vocab, setVocab] = useState<Awaited<
      ReturnType<typeof localVocabulary>
    > | null>(null),
    [translation, setTranslation] = useState(''),
    [translating, setTranslating] = useState(false);
  const [bookmark, mark] = useState<Position | null>(() =>
      stored(bookKey + ':bookmark', null),
    ),
    [selected, wordIndex] = useState(-1);
  const session = useRef(new Set<string>()),
    [count, setCount] = useState(0);
  const audio = useRef<AbortController | null>(null),
    pack = useRef<AbortController | null>(null),
    touch = useRef<[number, number] | null>(null),
    suppress = useRef(0),
    manualPause = useRef(false),
    active = useRef(true),
    runId = useRef(0);
  const visible = { ...p, ...temporary },
    available =
      phrase && vocab ? matches(vocab.index, book.language, phrase) : [],
    guest = owner || 'public-reader';
  useReadingActivity(
    owner,
    book.id,
    s?.id,
    canSave && !p.continuous && !panel && !phrase,
  );
  const groups = useMemo(() => {
    if (!s || s.groups.length !== 1 || s.groups[0].gloss || !academic)
      return s?.groups || [];
    return Array.from(
      new Intl.Segmenter(book.language, { granularity: 'word' }).segment(
        s.text,
      ),
      (v) => ({ text: v.segment, selectable: v.isWordLike }) as Phrase,
    );
  }, [s, book.language, !!academic]);
  const [ownMeaning, define] = useState('');
  const close = () => {
    audio.current?.abort();
    open('');
    select(null);
    tell('');
  };
  const stop = useCallback(() => {
    audio.current?.abort();
    audio.current = null;
    playingNow(false);
  }, []);
  function setPref(change: Partial<ReaderPreferences>) {
    stop();
    manualPause.current = false;
    prefs((prev) => {
      const next = { ...prev, ...change };
      remember((scoped ? bookKey : prefKey) + ':prefs', next);
      return next;
    });
  }
  function setScope() {
    const next = !scoped;
    scope(next);
    remember(bookKey + ':override', next);
    if (next) remember(bookKey + ':prefs', p);
    else
      prefs({
        ...readerDefaults,
        theme: study.theme,
        ...stored(prefKey + ':prefs', {}),
      });
  }
  function keysChanged(next: typeof keys) {
    bindKeys(next);
    remember('reader:keys:' + owner, next);
  }
  const cursor = useRef(index);
  function go(i: number) {
    stop();
    runId.current++;
    manualPause.current = false;
    cursor.current = Math.max(0, Math.min(rows.length - 1, i));
    move(cursor.current);
    reveal({});
    wordIndex(-1);
    close();
  }
  function toggle(k: 'text' | 'pinyin' | 'gloss' | 'translation') {
    reveal((prev) => ({ ...prev, [k]: !(prev[k] ?? p[k]) }));
  }
  function show(which: typeof panel) {
    stop();
    manualPause.current = true;
    open(which);
    select(null);
    tell('');
    if (which === 'prefs')
      void readiness(guest, book)
        .then((r) =>
          downloadStatus(
            r.downloaded +
              ' of ' +
              r.available +
              ' recordings stored · ' +
              Math.ceil(r.bytes / 1024) +
              ' KB',
          ),
        )
        .catch(() => downloadStatus('Storage unavailable.'));
  }
  function word(g: Phrase) {
    if (performance.now() < suppress.current) return;
    stop();
    manualPause.current = true;
    define('');
    select(g);
    open('');
    tell('');
  }
  async function speak(
    item: Pick<Phrase, 'text' | 'audio'> = s,
    advance = p.continuous,
  ) {
    stop();
    const token = new AbortController();
    audio.current = token;
    playingNow(true);
    tell('');
    try {
      await voice(
        guest,
        book,
        item,
        p.speed,
        item === s ? p.repeats : 1,
        token.signal,
      );
      if (advance && item === s && !document.hidden && !token.signal.aborted) {
        await gap(p.pause, token.signal);
        if (index < rows.length - 1) go(index + 1);
        else tell('End of ' + book.title + '.');
      }
    } catch (e) {
      if (!token.signal.aborted) {
        tell((e as Error).message);
        if (!p.text) reveal((v) => ({ ...v, text: true }));
      }
    } finally {
      if (audio.current === token) {
        audio.current = null;
        playingNow(false);
      }
    }
  }
  function play() {
    prepareSound();
    manualPause.current = false;
    void speak();
  }
  function pause() {
    if (playing) {
      manualPause.current = true;
      stop();
    } else play();
  }
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      runId.current++;
      audio.current?.abort();
      pack.current?.abort();
    };
  }, []);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        manualPause.current = true;
        stop();
      }
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [stop]);
  useEffect(() => {
    if (!s) return;
    remember(posKey, {
      id: s.id,
      paragraph: s.paragraph,
      chapter: ch?.id,
      index,
    });
    remember(prefKey + ':last', book.id);
    if (!p.continuous) {
      session.current.add(s.id);
      setCount(session.current.size);
    }
  }, [s?.id, posKey]);
  useEffect(() => {
    if (
      !s ||
      manualPause.current ||
      panel ||
      phrase ||
      document.hidden ||
      (!p.auto && !p.continuous)
    )
      return;
    const t = setTimeout(() => void speak(s, p.continuous), 120);
    return () => {
      clearTimeout(t);
      audio.current?.abort();
    };
  }, [s?.id, p.auto, p.continuous, p.repeats, p.speed, p.pause, panel, phrase]);
  useEffect(() => {
    if (!canSave) return;
    let live = true;
    void localVocabulary(owner)
      .then((v) => {
        if (live) setVocab(v);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [canSave, owner]);
  useEffect(() => {
    let live = true;
    setTranslation(s?.translation || '');
    setTranslating(false);
    if (s && !s.translation && academic?.translate)
      void academic
        .translate(s, false)
        .then((t) => {
          if (live) setTranslation(t || '');
        })
        .catch(() => {});
    return () => {
      live = false;
    };
  }, [s?.id, book.translationLanguage, academic?.translate]);
  async function loadTranslation() {
    if (!s || !academic?.translate) return;
    const token = runId.current;
    setTranslating(true);
    try {
      const t = await academic.translate(s, true);
      if (token === runId.current) setTranslation(t || '');
    } catch (e) {
      if (token === runId.current) tell((e as Error).message);
    } finally {
      if (token === runId.current) setTranslating(false);
    }
  }
  async function save(choice?: Match, distinct = false) {
    if (!canSave || !phrase || busy) return;
    saving(true);
    const chosen = {
      ...phrase,
      gloss: phrase.gloss || choice?.meaning || ownMeaning.trim(),
    };
    try {
      await prepareVocabulary(owner, classId);
      const v = await localVocabulary(owner);
      if (!active.current) return;
      setVocab(v);
      const list = matches(v.index, book.language, chosen);
      if (!choice && !distinct && list.length) {
        tell('Choose the matching entry to add this example.');
        return;
      }
      const result = await saveReadingWord({
        owner,
        book,
        sentence: { ...s, translation: translation || s.translation },
        phrase: chosen,
        choice,
        destination: p.destination,
      });
      if (active.current) {
        setVocab(await localVocabulary(owner));
        tell(result);
      }
    } catch (e) {
      tell((e as Error).message);
    } finally {
      saving(false);
    }
  }
  async function download(withAudio: boolean, chapterId?: string) {
    const token = new AbortController();
    pack.current = token;
    downloading(true);
    downloadStatus('Preparing reader…');
    try {
      await prepareBook(
        guest,
        book,
        withAudio,
        token.signal,
        (n, errors) =>
          downloadStatus(n + ' recordings checked · ' + errors + ' failed'),
        chapterId,
      );
      if (canSave) {
        downloadStatus('Preparing vocabulary matches…');
        await prepareVocabulary(owner, classId);
        setVocab(await localVocabulary(owner));
      }
      const r = await readiness(guest, book);
      downloadStatus(
        'Text ready · ' +
          r.downloaded +
          ' of ' +
          r.available +
          ' recordings stored.',
      );
    } catch (e) {
      downloadStatus(
        token.signal.aborted
          ? 'Download paused. Retry to resume.'
          : (e as Error).message,
      );
    } finally {
      downloading(false);
    }
  }
  const actions: Record<ReaderAction, () => void> = {
    next: () => go(cursor.current + 1),
    previous: () => go(cursor.current - 1),
    play: pause,
    replay: play,
    pinyin: () => toggle('pinyin'),
    gloss: () => toggle('gloss'),
    translation: () => toggle('translation'),
    flow: () => setPref({ flow: !p.flow }),
    continuous: () => {
      prepareSound();
      setPref({ continuous: !p.continuous });
    },
    auto: () => setPref({ auto: !p.auto }),
    preferences: () => show('prefs'),
    close,
    exit: () => {
      stop();
      onExit(s?.paragraph || '');
    },
    words: () => {
      const next = groups.findIndex(
        (g, i) => i > selected && (g.gloss || g.selectable),
      );
      wordIndex(next);
      if (next >= 0) word(groups[next]);
    },
  };
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (
        (panel || phrase) &&
        normalizedKey(e.key) === keys.close &&
        e.key !== 'Escape' &&
        !e.repeat &&
        !target?.closest('input,select,textarea,[contenteditable=true]') &&
        !target?.closest('kbd') &&
        !document.querySelector('.sr-sheet button:focus kbd')
      ) {
        e.preventDefault();
        close();
        return;
      }
      if (
        e.repeat ||
        e.isComposing ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        panel ||
        phrase ||
        document.querySelector('dialog[open]') ||
        target?.closest('input,textarea,select,[contenteditable=true]')
      )
        return;
      const k = normalizedKey(e.key),
        action = (Object.keys(keys) as ReaderAction[]).find(
          (a) => keys[a] === k,
        );
      if (!action) return;
      if ((k === 'Enter' || k === 'Space') && target?.closest('button,a'))
        return;
      e.preventDefault();
      actions[action]();
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  });
  if (!s)
    return (
      <p>
        No readable sentences.{' '}
        <button onClick={() => onExit('')}>Return to article</button>
      </p>
    );
  const hasGloss = s.groups.some((g) => g.gloss),
    hasPinyin = s.groups.some((g) => g.pinyin),
    pos = { id: s.id, paragraph: s.paragraph, chapter: ch?.id || '', index };
  const note = async (d: Destination) => {
    academic?.quote?.(s, d);
  };
  return (
    <section
      aria-label="Sentence reader"
      data-theme={p.theme}
      data-flow={p.flow}
      data-reduce={p.reduce}
      className="sentence-reader"
      style={
        {
          '--sr-size': p.size + 'px',
          '--sr-line': p.line,
          '--sr-ruby': p.ruby + 'px',
          '--sr-space': p.spacing + 'px',
          '--sr-tr': p.translationSize + 'px',
          '--sr-font':
            p.font === 'modern'
              ? 'system-ui, sans-serif'
              : 'Georgia, "Songti SC", "Noto Serif CJK SC", serif',
        } as CSSProperties
      }
    >
      <header className="sr-top">
        <button onClick={actions.exit} aria-label="Exit sentence reader">
          ← <span>Back</span>
        </button>
        {!p.flow && (
          <button className="sr-book-title" onClick={() => show('index')}>
            {book.title}
          </button>
        )}
        <button
          onClick={() => (p.flow ? setPref({ flow: false }) : show('prefs'))}
          aria-label={p.flow ? 'Exit Flow Mode' : 'Reading preferences'}
        >
          {p.flow ? 'Exit flow' : 'Aa'}
        </button>
      </header>
      <main
        className="sr-page"
        onTouchStart={(e) => {
          if (e.touches.length === 1)
            touch.current = [e.touches[0].clientX, e.touches[0].clientY];
        }}
        onTouchCancel={() => (touch.current = null)}
        onTouchEnd={(e) => {
          if (!p.swipe || !touch.current) return;
          const [x, y] = touch.current;
          touch.current = null;
          const dx = e.changedTouches[0].clientX - x,
            dy = e.changedTouches[0].clientY - y;
          if (
            Math.abs(dx) > 58 &&
            Math.abs(dx) > Math.abs(dy) * 1.8 &&
            !window.getSelection()?.toString()
          ) {
            suppress.current = performance.now() + 350;
            go(cursor.current + (dx < 0 ? 1 : -1));
          }
        }}
      >
        {!p.flow && p.progress && (
          <div className="sr-position">
            <button onClick={() => show('index')}>
              {ch?.title || book.subtitle || 'Reading'}{' '}
              <span>
                {index + 1} / {rows.length}
              </span>
            </button>
            <progress
              aria-label="Reading position"
              max={rows.length}
              value={index + 1}
            />
          </div>
        )}
        <div key={s.id} className="sr-passage" lang={book.language} dir="auto">
          {!visible.text &&
          (!hasPinyin || !visible.pinyin) &&
          (!hasGloss || !visible.gloss) ? (
            <button onClick={() => toggle('text')}>Reveal sentence</button>
          ) : academic &&
            visible.text &&
            !hasGloss &&
            /(?:^\s*(?:#{1,6} |>|[-*] |\d+\. )|\*\*|\[[^\]]+\]\(|`)/.test(
              s.text,
            ) ? (
            <div className="sr-line">
              <Markdown content={s.text} preserveLineBreaks />
            </div>
          ) : (
            <div className={'sr-line' + (hasGloss ? ' interlinear' : '')}>
              {groups.map((g, i) =>
                g.gloss ? (
                  <button
                    key={i}
                    className={
                      'sr-word' +
                      (visible.familiar &&
                      vocab &&
                      matches(vocab.index, book.language, g).length
                        ? ' familiar'
                        : '')
                    }
                    onClick={() => word(g)}
                  >
                    {visible.pinyin && g.pinyin && (
                      <span className="sr-ruby">{g.pinyin}</span>
                    )}
                    {visible.text && <span>{g.text}</span>}
                    {visible.gloss && (
                      <span
                        className="sr-gloss"
                        lang={book.translationLanguage}
                      >
                        {g.gloss}
                      </span>
                    )}
                  </button>
                ) : g.selectable && visible.text ? (
                  <button key={i} className="sr-token" onClick={() => word(g)}>
                    {g.text}
                  </button>
                ) : (
                  <span
                    className={
                      'sr-literal' +
                      (visible.pinyin && hasPinyin ? ' with-ruby' : '')
                    }
                    key={i}
                  >
                    {visible.text ? g.text : ''}
                  </span>
                ),
              )}
            </div>
          )}
          {visible.translation &&
            (translation ? (
              <p
                dir="auto"
                lang={book.translationLanguage}
                className="sr-translation"
              >
                {translation}
              </p>
            ) : academic?.translate ? (
              <button
                disabled={translating}
                onClick={() => void loadTranslation()}
              >
                {translating
                  ? 'Preparing…'
                  : 'Load translation for this paragraph'}
              </button>
            ) : (
              <small>Translation unavailable.</small>
            ))}
        </div>
        {!p.flow && (
          <div className="sr-help" aria-label="Support for this sentence">
            {hasPinyin && (
              <button
                aria-pressed={visible.pinyin}
                onClick={() => toggle('pinyin')}
              >
                Pinyin
              </button>
            )}
            {hasGloss && (
              <button
                aria-pressed={visible.gloss}
                onClick={() => toggle('gloss')}
              >
                Meanings
              </button>
            )}
            {(s.translation || academic?.translate) && (
              <button
                aria-pressed={visible.translation}
                onClick={() => toggle('translation')}
              >
                Translation
              </button>
            )}
            <button aria-label="Sentence actions" onClick={() => show('more')}>
              ···
            </button>
          </div>
        )}
      </main>
      <footer className="sr-bottom">
        <button
          aria-label="Previous sentence"
          disabled={index === 0}
          onClick={actions.previous}
        >
          ←
        </button>
        <button className="sr-listen" onClick={pause}>
          {playing ? 'Stop' : 'Listen'}
        </button>
        <button
          aria-label="Next sentence"
          disabled={index === rows.length - 1}
          onClick={actions.next}
        >
          →
        </button>
      </footer>
      {!panel && !phrase && (
        <output className="sr-status" role="status">
          {status ||
            (!p.flow && p.goal > 0 && count === p.goal
              ? 'Reading goal reached · continue at your pace.'
              : '')}
        </output>
      )}
      {panel === 'prefs' && (
        <Sheet title="Reading preferences" close={close}>
          <ReaderSettings
            book={book}
            p={p}
            set={setPref}
            keys={keys}
            bind={keysChanged}
            reset={() => {
              remember('reader:keys:' + owner, {});
              bindKeys(readerKeys(owner, study.keys));
            }}
            destinations={vocab?.destinations || []}
            download={download}
            remove={() =>
              void removeBook(guest, book).then(() =>
                downloadStatus('Download removed.'),
              )
            }
            stop={() => pack.current?.abort()}
            progress={progress}
            busy={down}
            scoped={scoped}
            scope={setScope}
            canSave={canSave}
          />
        </Sheet>
      )}
      {panel === 'index' && (
        <Sheet title={book.title} close={close}>
          <label>
            Chapter{' '}
            <select
              value={ch?.id}
              onChange={(e) =>
                go(
                  rows.indexOf(
                    book.chapters.find((c) => c.id === e.target.value)!
                      .sentences[0],
                  ),
                )
              }
            >
              {book.chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title || book.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sentence{' '}
            <input
              type="range"
              min={1}
              max={rows.length}
              value={index + 1}
              onChange={(e) => go(+e.target.value - 1)}
            />
          </label>
          {bookmark && (
            <button onClick={() => go(resumeIndex(rows, bookmark))}>
              Go to bookmark
            </button>
          )}
        </Sheet>
      )}
      {panel === 'more' && (
        <Sheet title="Sentence actions" close={close}>
          <button
            onClick={() => {
              mark(pos);
              remember(bookKey + ':bookmark', pos);
              close();
            }}
          >
            Bookmark this sentence
          </button>
          <button
            onClick={() => {
              close();
              setPref({ flow: true });
            }}
          >
            Enter Flow Mode
          </button>
          <button
            onClick={() => {
              close();
              prepareSound();
              setPref({ continuous: !p.continuous });
            }}
          >
            {p.continuous ? 'Stop continuous listening' : 'Listen continuously'}
          </button>
          {academic && (
            <>
              <button onClick={actions.exit}>
                View paragraph {academic.paragraph(s.paragraph)}
              </button>
              <button
                onClick={() =>
                  void navigator.clipboard
                    .writeText(
                      s.text +
                        ' (¶' +
                        academic.paragraph(s.paragraph) +
                        (academic.original ? '' : ', support version') +
                        ')',
                    )
                    .then(() => tell('Quotation copied.'))
                    .catch(() => tell('Clipboard unavailable.'))
                }
              >
                Copy quotation with reference
              </button>
              {academic.original &&
                academic.quote &&
                (['question', 'observation', 'reply'] as const).map((d) => (
                  <button key={d} onClick={() => void note(d)}>
                    Use in {d}
                  </button>
                ))}
              {academic.report && translation && (
                <button
                  onClick={() =>
                    void academic.report!(s)
                      .then(() => tell('Translation flagged for review.'))
                      .catch(() => tell('Report unavailable.'))
                  }
                >
                  Report translation
                </button>
              )}
            </>
          )}
          <output>{status}</output>
        </Sheet>
      )}
      {phrase && (
        <Sheet title={phrase.text} close={close}>
          <div className="sr-definition">
            <p className="sr-ruby">{phrase.pinyin}</p>
            <p>{phrase.gloss}</p>
            <button
              onClick={() => {
                prepareSound();
                void speak(phrase, false);
              }}
            >
              Hear phrase
            </button>
            <blockquote lang={book.language}>{s.text}</blockquote>
            {!phrase.gloss && (
              <>
                <p>
                  {available.length
                    ? 'Matches in your vocabulary'
                    : 'No prepared definition for this word.'}
                </p>
                {canSave && (
                  <label>
                    My meaning{' '}
                    <input
                      maxLength={500}
                      value={ownMeaning}
                      onChange={(e) => define(e.target.value)}
                    />
                  </label>
                )}
              </>
            )}
            {canSave &&
              (available.length ? (
                <>
                  <p>Link this example to an existing card</p>
                  {available.map((m) => (
                    <button
                      key={m.card.$id}
                      disabled={busy}
                      onClick={() => void save(m)}
                    >
                      {m.deck} ·{' '}
                      {m.kind === 'word' ? m.pron : m.kind + ' prompt'} ·{' '}
                      {m.meaning}
                    </button>
                  ))}
                  <button
                    disabled={busy || (!phrase.gloss && !ownMeaning.trim())}
                    onClick={() => void save(undefined, true)}
                  >
                    Save as a distinct sense
                  </button>
                </>
              ) : (
                <button
                  disabled={busy || (!phrase.gloss && !ownMeaning.trim())}
                  onClick={() => void save()}
                >
                  {busy ? 'Saving…' : 'Save to my vocabulary'}
                </button>
              ))}
            {available.some((m) => vocab?.contexts.get(m.card.$id)?.length) && (
              <details>
                <summary>Saved examples</summary>
                {available.flatMap((m) =>
                  (vocab?.contexts.get(m.card.$id) || []).map((c) => (
                    <blockquote key={m.card.$id + c.book + c.sentence}>
                      {c.text}
                      <cite> {c.title}</cite>
                    </blockquote>
                  )),
                )}
              </details>
            )}
            <output role="status">{status}</output>
          </div>
        </Sheet>
      )}
    </section>
  );
}
