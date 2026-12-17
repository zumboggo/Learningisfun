import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  articleBook,
  splitSentences,
  resumeIndex,
  validateBook,
} from '@/services/sentence-book';
import { matches, vocabularyIndex } from '@/services/reader-words';
import type { FlashcardCard, FlashcardDeck } from '@/types';
const sample = () =>
  validateBook(
    JSON.parse(readFileSync('public/reader/lost-in-chengdu.json', 'utf8')),
  );
it('preserves paragraph and sentence identity through insertions and repeated lines', () => {
  const book = (p: string) =>
    articleBook(
      'example',
      'r',
      'Example',
      'en',
      [
        { id: 'one', text: p },
        { id: 'two', text: 'Again.' },
      ],
      'ar',
    );
  const before = book('Dr. Sun has $3.50. Again. Again.').chapters[0].sentences,
    after = book('New! Dr. Sun has $3.50. Again. Again.').chapters[0].sentences;
  expect(before.map((s) => s.text)).toEqual([
    'Dr. Sun has $3.50.',
    'Again.',
    'Again.',
    'Again.',
  ]);
  expect(new Set(before.map((s) => s.id)).size).toBe(4);
  const p = {
    chapter: 'article',
    id: before[2].id,
    index: 2,
    paragraph: 'one',
  };
  expect(resumeIndex(after, p)).toBe(3);
  expect(resumeIndex(after, { ...p, id: 'removed' })).toBe(0);
  expect(
    resumeIndex(after, {
      ...p,
      paragraph: 'removed',
      id: 'removed',
      index: 99,
    }),
  ).toBe(4);
  expect(splitSentences('她说：“好！”\n然后呢？', 'zh-CN')).toEqual([
    '她说：“好！”',
    '然后呢？',
  ]);
});
it('validates alignment, duplicate IDs and authored audio for each sentence and word group', () => {
  const b = sample(),
    rows = b.chapters.flatMap((c) => c.sentences);
  expect(rows).toHaveLength(24);
  for (const s of rows) {
    expect(s.translation).toBeTruthy();
    for (const g of [s, ...s.groups.filter((g) => g.gloss)])
      expect(readFileSync('public/' + g.audio).length).toBeGreaterThan(400);
  }
  rows[2].id = rows[1].id;
  expect(() => validateBook(b)).toThrow();
  rows[2].id = 'unique';
  rows[2].text = 'altered';
  expect(() => validateBook(b)).toThrow();
});
it('keeps alternative pronunciations, meanings, generated prompts and languages distinguishable in a 5,000-word index', () => {
  const decks = [{ $id: 'd', title: 'My deck' }] as FlashcardDeck[];
  const cards = Array.from({ length: 5000 }, (_, i) => ({
    $id: 'c' + i,
    deckId: 'd',
    front: i < 3 ? '行' : '词' + i,
    back: ['okay', 'row', 'to walk'][i] || 'term',
    languageMedia: JSON.stringify({
      language: 'zh',
      pronunciation: i === 1 ? 'háng' : 'xíng',
    }),
  })) as FlashcardCard[];
  const start = performance.now(),
    index = vocabularyIndex(cards, decks);
  expect(matches(index, 'zh-CN', { text: '行' })).toHaveLength(3);
  expect(matches(index, 'ja', { text: '行' })).toHaveLength(0);
  console.log(
    '5,000-card lookup index, ms',
    Math.round(performance.now() - start),
  );
});
it.each([25, 100, 1000, 10000])(
  'segments and restores a %i sentence book',
  (n) => {
    const start = performance.now(),
      rows = articleBook(
        'book',
        'r',
        'Book',
        'en',
        Array.from({ length: n }, (_, i) => ({
          id: 'p' + i,
          text: 'He waited.',
        })),
        'es',
      ).chapters[0].sentences;
    expect(rows).toHaveLength(n);
    expect(
      resumeIndex(rows, {
        id: rows[n - 1].id,
        paragraph: '',
        index: 0,
        chapter: 'article',
      }),
    ).toBe(n - 1);
    console.log(n, 'sentences, ms', Math.round(performance.now() - start));
  },
);
