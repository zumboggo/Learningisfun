import { test, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readingWordContext } from './reading-word-context.js';
const userId = 'reader',
  cardId = 'word',
  deckId = 'class-deck';
const value = JSON.stringify({
  book: 'story',
  word: '发现',
  text: '她发现了。',
  sentence: 's',
  cardId,
});
const key =
  'rc_' +
  createHash('sha256')
    .update(JSON.stringify([userId, cardId, 'story', 's']))
    .digest('hex')
    .slice(0, 30);
function fixture() {
  const saved = new Map();
  return {
    saved,
    db: {
      getDocument: async (_, table) =>
        table === 'flashcard_decks'
          ? { $id: deckId, status: 'published', creatorId: 'teacher' }
          : { deckId },
      listDocuments: async (_, table) => ({
        documents: table === 'deck_assignments' ? [{}] : [...saved.values()],
      }),
      createDocument: async (_, table, id, data, permissions) => {
        expect(table).toBe('reading_word_contexts');
        expect(permissions).toEqual([]);
        if (saved.has(id))
          throw Object.assign(Error('duplicate'), { code: 409 });
        saved.set(id, { $id: id, ...data });
      },
    },
  };
}
test('uses authenticated ownership, verifies deck access, keeps retries private and idempotent', async () => {
  const { db, saved } = fixture(),
    args = {
      db,
      userId,
      profile: { role: 'student' },
      databaseId: 'test',
      memberClassIds: new Set(['class']),
      body: { action: 'saveReadingContext', cardId, deckId, key, value },
    };
  await readingWordContext(args);
  await readingWordContext(args);
  expect(saved.size).toBe(1);
  await expect(
    readingWordContext({ ...args, profile: { role: 'parent' } }),
  ).rejects.toThrow();
  await expect(
    readingWordContext({ ...args, memberClassIds: new Set() }),
  ).rejects.toThrow();
  await expect(
    readingWordContext({ ...args, body: { ...args.body, key: 'another' } }),
  ).rejects.toThrow();
  await expect(
    readingWordContext({
      ...args,
      body: { ...args.body, deckId: 'different' },
    }),
  ).rejects.toThrow();
});
