import { useCallback, useMemo, useRef, useEffect } from 'react';
import { db } from '@/db/schema';
import {
  articleBook,
  fingerprint,
  type Book,
  type Sentence,
} from '@/services/sentence-book';
import {
  getTranslation,
  reportTranslation,
  translationKey,
  type TranslationPair,
} from '@/services/text-translation.service';
import SentenceReader from './SentenceReader';
export interface ArticleInput {
  canSave: boolean;
  title?: string;
  classId?: string;
  userId: string;
  textId: string;
  level: string;
  language: string;
  context: string;
  initialParagraph?: string;
  edition?: Book;
  aligned?: Map<string, string>;
  rows?: Record<string, TranslationPair[]>;
  onExit: (paragraph: number) => void;
  onUseQuote?: (
    q: { quotation: string; paragraph: number },
    d: 'question' | 'observation' | 'reply',
  ) => void;
}
export default function ArticleSentenceReader({
  title,
  canSave,
  classId,
  userId,
  textId,
  level,
  language,
  context,
  initialParagraph,
  edition,
  aligned,
  rows,
  onExit,
  onUseQuote,
}: ArticleInput) {
  const paragraphs = useMemo(
    () => JSON.parse(context) as [string, string][],
    [context],
  );
  const sample = textId.startsWith('reader-');
  const source = useMemo(
    () =>
      aligned && edition
        ? edition
        : articleBook(
            textId + ':' + level,
            fingerprint(context),
            title || 'Reading',
            sample ? 'zh-CN' : 'en',
            paragraphs.map(([id, text]) => ({ id, text })),
            sample ? 'en' : language,
          ),
    [
      aligned,
      edition,
      textId,
      level,
      context,
      title,
      sample,
      paragraphs,
      language,
    ],
  );
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const number = (id: string) =>
    paragraphs.findIndex(([p]) => p === (aligned?.get(id) || id)) + 1;
  const lookup = useCallback(
    async (s: Sentence, request: boolean) => {
      const content = paragraphs.find(([id]) => id === s.paragraph)?.[1];
      if (!content || !language) return;
      const r = { textId, level, language, paragraphId: s.paragraph, content };
      const cached =
        rows?.[s.paragraph] ||
        (
          await db.text_translations
            .get(await translationKey(r, context))
            .catch(() => undefined)
        )?.pairs;
      const pairs =
        cached ||
        (request
          ? await getTranslation(r, context, () => alive.current)
          : undefined);
      if (!pairs) return;
      const exact = pairs.find((p) => p.english.trim() === s.text);
      if (exact) return exact.translation;
      if (request)
        throw Error(
          'Open Parallel Mode for this paragraph. Its translation uses a different sentence grouping.',
        );
    },
    [paragraphs, language, level, textId, rows, context],
  );
  return (
    <SentenceReader
      key={source.id}
      book={source}
      owner={userId}
      classId={classId}
      canSave={canSave}
      initialParagraph={
        aligned
          ? [...aligned].find(([, id]) => id === initialParagraph)?.[0]
          : initialParagraph
      }
      onExit={(id) => onExit(number(id))}
      academic={{
        paragraph: number,
        original: level === 'original',
        quote: onUseQuote
          ? (s, d) =>
              onUseQuote(
                { quotation: s.text, paragraph: number(s.paragraph) },
                d,
              )
          : undefined,
        translate: language && !sample ? lookup : undefined,
        report:
          language && !sample
            ? async (s) =>
                reportTranslation({
                  textId,
                  level,
                  language,
                  paragraphId: s.paragraph,
                  content: paragraphs[number(s.paragraph) - 1][1],
                })
            : undefined,
      }}
    />
  );
}
