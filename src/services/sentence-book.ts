export interface Phrase {
  text: string;
  selectable?: boolean;
  pinyin?: string;
  gloss?: string;
  audio?: string;
  sense?: string;
}
export interface Sentence {
  id: string;
  paragraph: string;
  text: string;
  translation?: string;
  groups: Phrase[];
  audio?: string;
}
export interface Chapter {
  id: string;
  title: string;
  sentences: Sentence[];
}
export interface Book {
  id: string;
  revision: string;
  title: string;
  subtitle?: string;
  language: string;
  translationLanguage: string;
  chapters: Chapter[];
}
export interface Position {
  id: string;
  paragraph: string;
  chapter: string;
  index: number;
}
export const stories = [
  { id: 'lost-in-chengdu', title: '在成都迷路了', subtitle: 'Lost in Chengdu' },
  { id: 'wrong-train', title: '坐错车了', subtitle: 'The Wrong Train' },
  {
    id: 'tomorrow-shop',
    title: '卖明天的小店',
    subtitle: 'The Shop That Sells Tomorrow',
  },
];
export const storyTextId = (slug: string) => 'reader-' + slug;
export function isStory(slug: string) {
  return stories.some((s) => s.id === slug);
}
export function validateBook(raw: unknown): Book {
  const b = raw as Book;
  if (
    !b?.id ||
    !b.revision ||
    !b.title ||
    !b.language ||
    !Array.isArray(b.chapters) ||
    !b.chapters.length
  )
    throw Error('Missing book identity or chapters.');
  const ids = new Set<string>();
  for (const chapter of b.chapters) {
    if (
      !chapter.id ||
      !Array.isArray(chapter.sentences) ||
      !chapter.sentences.length
    )
      throw Error('Empty chapter.');
    for (const s of chapter.sentences) {
      if (
        !s.id ||
        ids.has(s.id) ||
        !s.text ||
        !s.paragraph ||
        !Array.isArray(s.groups) ||
        s.groups.map((g) => g.text).join('') !== s.text
      )
        throw Error('Sentence identity or phrase alignment is invalid.');
      ids.add(s.id);
    }
  }
  return b;
}
export function fingerprint(text: string) {
  let a = 2166136261,
    b = 5381;
  for (let i = 0; i < text.length; i++) {
    const n = text.charCodeAt(i);
    a = Math.imul(a ^ n, 16777619);
    b = Math.imul(b, 33) ^ n;
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
const segmenters = new Map<string, Intl.Segmenter>();
export function splitSentences(text: string, language: string): string[] {
  let split = segmenters.get(language);
  if (!split) {
    split = new Intl.Segmenter(language, { granularity: 'sentence' });
    segmenters.set(language, split);
  }
  const out: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || /^\s*!\[[^\]]*\]\([^)]*\)\s*$/.test(line)) continue;
    let held = '';
    for (const { segment } of split.segment(line)) {
      held += segment;
      if (
        /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|St|vs|e\.g|i\.e)|\b[A-Z])\.\s*$/u.test(held)
      )
        continue;
      if (held.trim()) out.push(held.trim());
      held = '';
    }
    if (held.trim()) out.push(held.trim());
  }
  return out;
}
export function articleBook(
  id: string,
  revision: string,
  title: string,
  language: string,
  paragraphs: { id: string; text: string }[],
  target: string,
): Book {
  const sentences: Sentence[] = [];
  for (const p of paragraphs) {
    const seen = new Map<string, number>();
    for (const text of splitSentences(p.text, language)) {
      const hash = fingerprint(text),
        n = seen.get(hash) || 0;
      seen.set(hash, n + 1);
      sentences.push({
        id: p.id + '.' + hash + '.' + n,
        paragraph: p.id,
        text,
        groups: [{ text }],
      });
    }
  }
  return {
    id,
    revision,
    title,
    language,
    translationLanguage: target,
    chapters: [{ id: 'article', title: '', sentences }],
  };
}
export function resumeIndex(rows: Sentence[], p?: Position) {
  if (!p) return 0;
  const exact = rows.findIndex((r) => r.id === p.id);
  if (exact >= 0) return exact;
  const para = rows.findIndex((r) => r.paragraph === p.paragraph);
  return para >= 0
    ? para
    : Math.min(Math.max(0, p.index || 0), Math.max(0, rows.length - 1));
}
