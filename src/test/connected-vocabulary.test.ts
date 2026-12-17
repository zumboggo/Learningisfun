import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';
import { db, selectAccountDatabase } from '@/db/schema';
import {
  saveReadingWord,
  localVocabulary,
  matches,
} from '@/services/reader-words';
import {
  library,
  filterEntries,
  defaultFilters,
  reliableMatch,
  sourcePath,
} from '@/services/my-vocabulary';
import {
  editVocabulary,
  pullPrivateVocabulary,
  collectContexts,
  fieldValue,
} from '@/services/vocabulary-private';
import {
  wordEvidence,
  assistance,
  previewVocabulary,
  recordLookup,
} from '@/services/reading-familiarity';
import type { Book } from '@/services/sentence-book';
import type { StudentCardState } from '@/types';
const remote = vi.hoisted(() => vi.fn());
vi.mock('@/services/learning-content.service', () => ({
  executeLearningContent: remote,
}));
const book: Book = {
  id: 'wrong-train',
  title: 'The Wrong Train',
  language: 'zh-CN',
  translationLanguage: 'en',
  revision: '1',
  chapters: [],
};
const phrase = { text: '行', pinyin: 'háng', gloss: 'a trade' },
  sentence = {
    id: 'one',
    paragraph: 'p1',
    text: '他干这行很久了。',
    groups: [phrase],
  };
let owner = '';
beforeEach(async () => {
  owner = 'u' + crypto.randomUUID().slice(0, 8);
  await selectAccountDatabase(owner);
  await db.app_metadata.put({ key: 'currentUserId', value: owner });
  remote.mockReset();
});
async function setup() {
  await saveReadingWord({ owner, book, phrase, sentence });
  await saveReadingWord({
    owner,
    book,
    phrase: { ...phrase, pinyin: 'xíng', gloss: 'acceptable' },
    sentence: { ...sentence, id: 'two' },
  });
  const v = await localVocabulary(owner),
    [a, b] = matches(v.index, book.language, phrase).sort((a, b) =>
      a.pron.localeCompare(b.pron),
    );
  return { a, b, v };
}
it('corrects only the chosen context of a polyphonic word without merging entries, states or events', async () => {
  const { a, b, v } = await setup(),
    context = v.contexts.get(a.card.$id)![0];
  const state = {
    $id: 'state',
    userId: owner,
    cardId: a.card.$id,
    deckId: a.card.deckId,
    status: 'review',
    stability: 37,
    difficulty: 4.1,
    dueDate: '2027-01-12',
    reviewCount: 8,
    repetitions: 6,
    intervalDays: 32,
  } as StudentCardState;
  await db.student_card_state.put(state);
  await editVocabulary(owner, b.card, 'sense', b.card.$id, context.id);
  const after = await library(owner);
  expect(after.byId.get(a.card.$id)?.examples).toHaveLength(0);
  expect(after.byId.get(b.card.$id)?.examples).toHaveLength(2);
  expect(after.byId.get(a.card.$id)?.state).toEqual(state);
  expect(after.byId.get(b.card.$id)?.state).toBeUndefined();
  expect(await db.flashcard_review_events.count()).toBe(0);
  expect(after.entries).toHaveLength(2);
  expect(
    await saveReadingWord({ owner, book, sentence, phrase, choice: b }),
  ).toMatch(/Already saved/);
  expect(sourcePath(context)).toContain('sentenceId=');
});
it('searches tone-insensitively and filters notes, sources, language, stage and archived items', async () => {
  const { a } = await setup();
  await editVocabulary(owner, a.card, 'note', 'Think of a trade.');
  const data = await library(owner);
  for (const query of ['行', 'háng', 'hang', 'trade', '这行'])
    expect(
      filterEntries(data.entries, { ...defaultFilters, query }).length,
    ).toBeGreaterThan(0);
  expect(
    filterEntries(data.entries, {
      ...defaultFilters,
      only: 'notes',
      deck: a.card.deckId,
      lang: 'zh-CN',
      source: book.id,
      mastery: 'new',
    }),
  ).toHaveLength(1);
  await editVocabulary(owner, a.card, 'archived', 'yes');
  expect(
    filterEntries((await library(owner)).entries, defaultFilters),
  ).toHaveLength(1);
  await editVocabulary(owner, a.card, 'archived', '');
  expect(
    filterEntries((await library(owner)).entries, defaultFilters),
  ).toHaveLength(2);
});
it('isolates pending changes and private examples across account switching', async () => {
  const { a } = await setup();
  await editVocabulary(owner, a.card, 'note', 'Private to A.');
  const pending = await db.sync_queue.count(),
    first = owner;
  await selectAccountDatabase('different');
  await db.app_metadata.put({ key: 'currentUserId', value: 'different' });
  expect((await library('different')).entries).toHaveLength(0);
  await expect(
    editVocabulary(first, a.card, 'note', 'stale'),
  ).rejects.toThrow();
  expect(await db.sync_queue.count()).toBe(0);
  await selectAccountDatabase(first);
  expect(
    (await library(first)).entries.find((e) => e.card.$id === a.card.$id)?.note,
  ).toBe('Private to A.');
  expect(await db.sync_queue.count()).toBe(pending);
});
it('merges independent changes and preserves concurrent edits when remote revisions arrive out of order', async () => {
  const { a } = await setup();
  await editVocabulary(owner, a.card, 'note', 'first');
  await editVocabulary(owner, a.card, 'note', 'newer');
  const peer = {
    target: a.card.$id,
    field: 'note',
    version: 2,
    value: 'parallel edit',
    nonce: crypto.randomUUID(),
  };
  const response = (versions: (typeof peer)[]) => ({
    rows: versions.map((v) => ({
      key: 've_' + v.nonce,
      value: JSON.stringify(v),
      createdAt: '2026-12-17T00:00:00Z',
    })),
  });
  remote.mockResolvedValue(
    response([
      peer,
      { ...peer, version: 1, nonce: crypto.randomUUID(), value: 'older' },
    ]),
  );
  await pullPrivateVocabulary(owner);
  await pullPrivateVocabulary(owner);
  const f = (await collectContexts(db)).fields;
  expect(f.get(a.card.$id + ':note')?.choices).toHaveLength(2);
  await editVocabulary(owner, a.card, 'note', 'resolved');
  remote.mockResolvedValue(response([peer]));
  await pullPrivateVocabulary(owner);
  expect(
    fieldValue((await collectContexts(db)).fields, a.card.$id, 'note'),
  ).toBe('resolved');
});
it('bases assistance on sense-specific recall evidence and keeps exposure separate', async () => {
  const { a, v } = await setup();
  const list = matches(v.index, 'zh', phrase);
  expect(reliableMatch(list, '行', 'xíng', 'a trade')).toBeUndefined();
  expect(matches(v.index, 'en', phrase)).toHaveLength(0);
  expect(wordEvidence(v, 'zh', phrase).level).toBe('learning');
  v.states.set(a.card.$id, {
    reviewCount: 7,
    repetitions: 5,
    intervalDays: 30,
    status: 'review',
    dueDate: '2000-01-01',
  } as StudentCardState);
  expect(wordEvidence(v, 'zh', phrase).level).toBe('established');
  expect(assistance('adaptive', 'established')).toEqual({
    pinyin: false,
    gloss: false,
  });
  expect(assistance('adaptive', 'unclassified').gloss).toBe(true);
  expect(assistance('gentle', 'unclassified').pinyin).toBe(true);
  expect(assistance('independent', 'difficult').pinyin).toBe(false);
  expect(assistance('adaptive', 'established', 'show').pinyin).toBe(true);
  v.states.get(a.card.$id)!.status = 'relearning';
  expect(wordEvidence(v, 'zh', phrase).level).toBe('difficult');
  const b = {
    ...book,
    chapters: [
      {
        id: 'c',
        title: 'test',
        sentences: [sentence, { ...sentence, id: 'again' }],
      },
    ],
  };
  const preview = previewVocabulary(b, v);
  expect(preview.occurrences).toBe(2);
  expect(preview.entries).toHaveLength(1);
  await recordLookup(owner, a.card.$id, book.id, sentence.id);
  const row = await db.app_metadata.get('word-lookup:' + a.card.$id);
  await recordLookup(owner, a.card.$id, book.id, sentence.id);
  expect(await db.app_metadata.get('word-lookup:' + a.card.$id)).toEqual(row);
  expect(await db.flashcard_review_events.count()).toBe(0);
  expect(await db.student_card_state.count()).toBe(0);
});

it('keeps two book sources and an episode on one scheduled identity and edits only a private example', async () => {
  const { a } = await setup();
  for (const [id, type] of [
    ['lost-in-chengdu', 'reading'],
    ['assignment:fixture', 'episode'],
    ['personal', 'personal'],
  ] as const) {
    await saveReadingWord({
      owner,
      book: { ...book, id },
      sentence,
      phrase,
      choice: a,
      sourceType: type,
    });
  }
  const data = await library(owner),
    entry = data.byId.get(a.card.$id)!;
  expect(new Set(entry.examples.map((c) => c.book)).size).toBe(4);
  const mine = entry.examples.find((c) => c.sourceType === 'personal')!;
  await editVocabulary(
    owner,
    a.card,
    'exampleText',
    'A revised personal example',
    mine.id,
  );
  expect(
    (await library(owner)).byId
      .get(a.card.$id)
      ?.examples.find((c) => c.id === mine.id)?.text,
  ).toBe('A revised personal example');
  await editVocabulary(owner, a.card, 'exampleText', '', mine.id);
  expect((await library(owner)).byId.get(a.card.$id)?.examples).toHaveLength(3);
  expect(await db.flashcard_cards.count()).toBe(2);
  expect(await db.flashcard_review_events.count()).toBe(0);
});
