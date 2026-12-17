import 'fake-indexeddb/auto';
import { beforeEach, it, expect, vi } from 'vitest';
import { db } from '@/db/schema';
import { validateBook } from '@/services/sentence-book';
import {
  saveReadingWord,
  localVocabulary,
  matches,
} from '@/services/reader-words';
import { readFileSync } from 'node:fs';
vi.mock('@/services/sync.service', () => ({
  addToQueue: vi.fn(async () => {}),
}));
const book = validateBook(
    JSON.parse(readFileSync('public/reader/lost-in-chengdu.json', 'utf8')),
  ),
  sentence = book.chapters[0].sentences[0],
  phrase = sentence.groups[0],
  owner = 'fixture',
  args = { owner, book, sentence, phrase };
beforeEach(async () => {
  await Promise.all([
    db.app_metadata.clear(),
    db.flashcard_cards.clear(),
    db.flashcard_decks.clear(),
  ]);
  await db.app_metadata.put({ key: 'currentUserId', value: owner });
});
it('serializes simultaneous saves and appends distinct sentence contexts without changing the source card', async () => {
  await Promise.all([saveReadingWord(args), saveReadingWord(args)]);
  const v = await localVocabulary(owner),
    m = matches(v.index, book.language, phrase);
  expect(m.length).toBe(1);
  expect(v.contexts.get(m[0].card.$id)).toHaveLength(1);
  await saveReadingWord({
    ...args,
    choice: m[0],
    sentence: { ...sentence, id: 'another' },
  });
  expect(
    (await localVocabulary(owner)).contexts.get(m[0].card.$id),
  ).toHaveLength(2);
  expect(await db.flashcard_cards.toArray()).toEqual([m[0].card]);
  expect(await db.student_card_state.count()).toBe(0);
});
it('separates pronunciation and meaning for a polyphonic surface and checks ownership before mutation', async () => {
  await saveReadingWord({
    ...args,
    phrase: { text: '行', pinyin: 'háng', gloss: 'a row' },
  });
  await saveReadingWord({
    ...args,
    phrase: { text: '行', pinyin: 'xíng', gloss: 'okay' },
  });
  expect(
    matches((await localVocabulary(owner)).index, 'zh', { text: '行' }),
  ).toHaveLength(2);
  await expect(
    saveReadingWord({ ...args, owner: 'someone-else' }),
  ).rejects.toThrow('Sign in again');
  expect(await db.flashcard_cards.count()).toBe(2);
});
it('keeps generated geographic and cloze matches visible as distinct learning objectives', async () => {
  await saveReadingWord(args);
  const card = (await db.flashcard_cards.toArray())[0];
  for (const kind of ['image', 'cloze'])
    await db.flashcard_cards.put({
      ...card,
      $id: kind,
      front: 'A generated prompt',
      languageMedia: JSON.stringify({
        language: 'zh-CN',
        generated: {
          kind,
          sourceId: 'source',
          targetId: 't',
          answer: phrase.text,
          meaning: 'a different task',
        },
      }),
    });
  expect(
    matches((await localVocabulary(owner)).index, 'zh', phrase)
      .map((m) => m.kind)
      .sort(),
  ).toEqual(['cloze', 'image', 'word']);
});
