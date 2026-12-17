import { db } from '@/db/schema';
import { matches, type localVocabulary, type Match } from './reader-words';
import { reliableMatch } from './my-vocabulary';
import { fieldValue } from './vocabulary-private';
import { masteryBucketForState } from './flashcard.service';
import type { Book, Phrase } from './sentence-book';
type Inventory = Awaited<ReturnType<typeof localVocabulary>>;
export type Evidence =
  | 'unclassified'
  | 'learning'
  | 'familiar'
  | 'established'
  | 'difficult';
export function wordEvidence(
  v: Inventory | null,
  lang: string,
  g: Phrase,
  source?: { book: string; sentence: string },
) {
  const list = v ? matches(v.index, lang, g) : [];
  const confirmed =
    v && source
      ? list.filter(
          (m) =>
            m.kind === 'word' &&
            v.contexts
              .get(m.card.$id)
              ?.some(
                (c) =>
                  c.book === source.book &&
                  c.sentence === source.sentence &&
                  c.word === g.text,
              ),
        )
      : [];
  const match =
    confirmed.length === 1
      ? confirmed[0]
      : confirmed.length
        ? undefined
        : v && reliableMatch(list, g.text, g.pinyin, g.gloss, v.contexts);
  const state = match && v?.states.get(match.card.$id);
  let level: Evidence = 'unclassified';
  if (state && state.reviewCount > 0) {
    const mastery = masteryBucketForState(state);
    if (state.status === 'relearning') level = 'difficult';
    else if (state.status === 'learning' || state.reviewCount < 2)
      level = 'learning';
    else
      level =
        mastery === 'known'
          ? 'established'
          : mastery === 'familiar'
            ? 'familiar'
            : 'learning';
  } else if (match && v?.contexts.get(match.card.$id)?.length)
    level = 'learning';
  return {
    level,
    match,
    override:
      match && v ? fieldValue(v.fields, match.card.$id, 'support') : undefined,
  };
}
export function assistance(mode: string, level: Evidence, override?: string) {
  if (override === 'show') return { pinyin: true, gloss: false };
  if (mode === 'independent' || override === 'hide')
    return { pinyin: false, gloss: false };
  const needs = ['unclassified', 'difficult'].includes(level);
  return {
    pinyin: needs || (mode === 'adaptive' && level === 'learning'),
    gloss: mode === 'adaptive' && needs,
  };
}
export function previewVocabulary(book: Book, v: Inventory | null) {
  const words = new Map<
    string,
    {
      phrase: Phrase;
      frequency: number;
      level: Evidence;
      match: Match | null | undefined;
      sentence: string;
      override?: string | null;
    }
  >();
  let unannotated = 0,
    occurrences = 0;
  for (const ch of book.chapters)
    for (const s of ch.sentences)
      for (const g of s.groups) {
        if (!g.gloss) {
          if (/[\p{L}]/u.test(g.text)) unannotated++;
          continue;
        }
        occurrences++;
        const id = JSON.stringify([g.text, g.pinyin, g.sense || g.gloss]),
          existing = words.get(id);
        if (existing) {
          existing.frequency++;
          continue;
        }
        words.set(id, {
          phrase: g,
          frequency: 1,
          ...wordEvidence(v, book.language, g),
          sentence: s.id,
        });
      }
  const entries = [...words.values()];
  const rank = (l: Evidence) =>
    l === 'difficult' ? 0 : l === 'established' || l === 'familiar' ? 2 : 1;
  return {
    entries,
    unannotated,
    occurrences,
    suggestions: [...entries]
      .sort(
        (a, b) => rank(a.level) - rank(b.level) || b.frequency - a.frequency,
      )
      .slice(0, 5),
  };
}
export async function recordLookup(
  owner: string,
  cardId: string,
  book: string,
  sentence: string,
) {
  const account = db;
  await account.transaction('rw', account.app_metadata, async () => {
    if ((await account.app_metadata.get('currentUserId'))?.value !== owner)
      return;
    const key = 'last-lookup-source:' + cardId,
      source = JSON.stringify([book, sentence]);
    if ((await account.app_metadata.get(key))?.value === source) return;
    await account.app_metadata.bulkPut([
      { key, value: source },
      { key: 'word-lookup:' + cardId, value: new Date().toISOString() },
    ]);
  });
}
