import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { isStory, type Book } from '@/services/sentence-book';
const ArticleSentenceReader = lazy(() => import('./ArticleSentenceReader'));
import { ParagraphCard } from '@/pages/TextReaderPage';
import {
  getTranslation,
  reportTranslation,
  translationLanguages,
  type TranslationMode,
  type TranslationPair,
} from '@/services/text-translation.service';
import type { TextParagraph } from '@/types';
interface Props {
  canSave?: boolean;
  title?: string;
  classId?: string;
  startInSentence?: boolean;
  initialParagraph?: string;
  onUseQuote?: (
    quote: { quotation: string; paragraph: number },
    destination: 'question' | 'observation' | 'reply',
  ) => void;
  userId: string;
  textId: string;
  level: string;
  paragraphs: TextParagraph[];
  contents: string[];
  ready: boolean;
  available: boolean;
  compare: boolean;
  label?: string;
  fontSize: number;
  article: boolean;
}
function preferences(userId: string): {
  mode: TranslationMode;
  language: string;
} {
  try {
    const p = JSON.parse(localStorage.getItem(`bilingual:${userId}`) || '{}');
    return {
      mode: ['sentence', 'paragraph'].includes(p.mode) ? p.mode : 'off',
      language: translationLanguages.some(([code]) => code === p.language)
        ? p.language
        : '',
    };
  } catch {
    return { mode: 'off', language: '' };
  }
}
export function BilingualReading(props: Props) {
  return <Reading key={props.userId + props.textId + props.level} {...props} />;
}
function Reading({
  userId,
  textId,
  canSave = false,
  title,
  classId,
  startInSentence,
  initialParagraph,
  level,
  paragraphs,
  contents,
  ready,
  available,
  compare,
  label,
  fontSize,
  article,
  onUseQuote,
}: Props) {
  const [settings, setSettings] = useState(() => {
      const p = preferences(userId);
      return startInSentence ? { ...p, mode: 'sentence' as const } : p;
    }),
    [query, setQuery] = useState(''),
    [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    rows: Record<string, TranslationPair[]>;
    error: string;
    busy: boolean;
  }>({ key: '', rows: {}, error: '', busy: false });
  const [report, setReport] = useState(''),
    [limit, setLimit] = useState(4);
  const { mode, language } = settings;
  const context = JSON.stringify(
    paragraphs.map((p, i) => [p.$id, contents[i]]),
  );
  const requestKey = JSON.stringify([textId, level, language, context]);
  const slug = textId.replace(/^reader-/, '');
  const sample =
    level === 'original' && isStory(slug) && textId === 'reader-' + slug;
  const [edition, setEdition] = useState<Book>(),
    [editionChecked, setEditionChecked] = useState(false);
  useEffect(() => {
    let live = true;
    if (sample)
      void import('@/services/reader-library')
        .then((m) => m.openStory(slug))
        .then((b) => {
          if (live) setEdition(b);
        })
        .catch(() => {})
        .finally(() => {
          if (live) setEditionChecked(true);
        });
    return () => {
      live = false;
    };
  }, [slug, sample]);
  const aligned = useMemo(() => {
    if (!edition) return;
    const native = new Map<string, string>();
    for (const c of edition.chapters)
      for (const s of c.sentences)
        native.set(s.paragraph, (native.get(s.paragraph) || '') + s.text);
    const source = JSON.parse(context) as [string, string][],
      values = [...native.values()];
    if (
      source.length === native.size &&
      source.every((p, i) => p[1] === values[i])
    )
      return new Map([...native.keys()].map((key, i) => [key, source[i][0]]));
  }, [edition, context]);
  const enabled =
    mode === 'paragraph' &&
    !sample &&
    Boolean(language) &&
    ready &&
    available &&
    article;
  useEffect(() => {
    try {
      localStorage.setItem(`bilingual:${userId}`, JSON.stringify(settings));
    } catch {
      /* Reading remains usable without storage. */
    }
  }, [settings, userId]);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setResult({ key: requestKey, rows: {}, error: '', busy: true });
    void (async () => {
      const source = JSON.parse(context) as [string, string][];
      try {
        for (const [paragraphId, content] of source.slice(0, limit)) {
          if (!active) return;
          const pairs = await getTranslation(
            { textId, level, language, paragraphId, content },
            context,
            () => active,
          );
          if (!active) return;
          setResult((previous) => ({
            ...previous,
            rows: { ...previous.rows, [paragraphId]: pairs },
          }));
        }
        if (active) setResult((previous) => ({ ...previous, busy: false }));
      } catch (cause) {
        if (active)
          setResult((previous) => ({
            ...previous,
            busy: false,
            error:
              cause instanceof Error
                ? cause.message
                : 'Translation unavailable',
          }));
      }
    })();
    return () => {
      active = false;
    };
  }, [enabled, requestKey, context, textId, level, language, retry, limit]);
  const current = result.key === requestKey ? result : undefined;
  if (
    mode === 'sentence' &&
    sample &&
    !editionChecked &&
    ready &&
    available &&
    article
  )
    return <p>Opening story…</p>;
  if (mode === 'sentence' && ready && available && article && paragraphs.length)
    return (
      <Suspense fallback={<p>Opening sentence reader…</p>}>
        <ArticleSentenceReader
          {...{
            canSave,
            title,
            classId,
            userId,
            textId,
            level,
            language,
            context,
            initialParagraph,
            edition,
            aligned,
            onUseQuote,
          }}
          rows={current?.rows}
          onExit={(n) => {
            setSettings((s) => ({ ...s, mode: 'off' }));
            requestAnimationFrame(() =>
              document
                .getElementById('paragraph-' + n)
                ?.scrollIntoView?.({ block: 'center' }),
            );
          }}
        />
      </Suspense>
    );
  return (
    <>
      <section
        aria-label="Bilingual reading"
        className="space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-4"
      >
        <p className="font-semibold">Read with your language</p>
        <div className="flex flex-wrap gap-2">
          {(['off', 'paragraph', 'sentence'] as const).map((value) => (
            <button
              key={value}
              aria-pressed={mode === value}
              className={`min-h-11 rounded-lg border px-4 py-2 ${mode === value ? 'bg-blue-700 text-white' : 'bg-white text-slate-900'}`}
              onClick={() => setSettings((s) => ({ ...s, mode: value }))}
            >
              {value === 'off'
                ? 'Source only'
                : value === 'paragraph'
                  ? 'Parallel Mode'
                  : 'Sentence Mode'}
            </button>
          ))}
        </div>
        {!sample && (
          <div className="flex flex-wrap items-center gap-3">
            <label>
              Find language{' '}
              <input
                className="ml-2 max-w-48 rounded border bg-white p-2"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search languages"
              />
            </label>
            <label>
              Your language{' '}
              <select
                className="ml-2 max-w-full rounded border bg-white p-2"
                value={language}
                onChange={(e) => {
                  setSettings((s) => ({
                    ...s,
                    language: e.target.value,
                    mode: s.mode === 'off' ? 'paragraph' : s.mode,
                  }));
                  setReport('');
                }}
              >
                <option value="">Choose language</option>
                {translationLanguages
                  .filter(
                    ([code, name]) =>
                      code === language ||
                      `${code} ${name}`
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                  )
                  .map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
              </select>
            </label>
          </div>
        )}
        {!available || !article ? (
          <p>
            Bilingual modes need saved article text. Choose Article Mode when
            available.
          </p>
        ) : !sample && mode === 'paragraph' && !language ? (
          <p>Choose your language to show translations.</p>
        ) : mode !== 'off' && !ready ? (
          <p>Create the selected English support version below first.</p>
        ) : null}
        {!sample && mode !== 'off' && (
          <p className="text-sm text-slate-700">
            English first, your language below. Translations are AI-generated.
            Write your questions and observations in English.
          </p>
        )}
        {enabled && current?.busy && (
          <p role="status">Preparing translation… English remains available.</p>
        )}
        {enabled && current?.error && (
          <div role="alert">
            {current.error}{' '}
            <button
              className="min-h-11 rounded border bg-white px-3"
              onClick={() => setRetry((n) => n + 1)}
            >
              Retry translation
            </button>
          </div>
        )}
        {enabled && paragraphs.length > limit && !current?.busy && (
          <button onClick={() => setLimit((v) => v + 4)}>
            Translate the next paragraphs
          </button>
        )}
        {report && <p role="status">{report}</p>}
      </section>
      {article && available && ready && (
        <main
          aria-label="Reading text"
          className="reader-paper mx-auto max-w-[76ch] space-y-8 rounded-2xl bg-white px-7 py-6 text-slate-900 sm:px-12 sm:py-8"
          style={{ fontSize }}
        >
          {paragraphs.map((paragraph, index) => (
            <div
              id={`paragraph-${index + 1}`}
              key={paragraph.$id}
              className="reader-prose scroll-mt-8"
            >
              {level !== 'original' && compare && (
                <ParagraphCard
                  onUseQuote={onUseQuote}
                  paragraph={paragraph}
                  index={index}
                  label="Original"
                />
              )}
              <ParagraphCard
                onUseQuote={onUseQuote}
                paragraph={{ ...paragraph, content: contents[index] }}
                index={index}
                label={label}
                pairs={
                  sample && mode === 'paragraph' && aligned
                    ? edition?.chapters
                        .flatMap((c) => c.sentences)
                        .filter(
                          (s) => aligned.get(s.paragraph) === paragraph.$id,
                        )
                        .map((s) => ({
                          english: s.text,
                          translation: s.translation || '',
                        }))
                    : enabled
                      ? current?.rows[paragraph.$id]
                      : undefined
                }
                translationMode={mode}
                language={sample ? 'en' : language}
              />
              {enabled && current?.rows[paragraph.$id] && (
                <button
                  className="min-h-11 text-sm text-slate-600 underline"
                  onClick={() => {
                    setReport('Sending report…');
                    void reportTranslation({
                      textId,
                      level,
                      language,
                      paragraphId: paragraph.$id,
                      content: contents[index],
                    })
                      .then(() =>
                        setReport('Translation flagged for review. Thank you.'),
                      )
                      .catch(() =>
                        setReport(
                          'Could not send the report. Please try again when connected.',
                        ),
                      );
                  }}
                >
                  Translation seems wrong · paragraph {index + 1}
                </button>
              )}
            </div>
          ))}
        </main>
      )}
    </>
  );
}
