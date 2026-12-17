import { describe, it, expect } from 'vitest';
import { createHash, randomUUID } from 'node:crypto';
import { readingWordContext } from './reading-word-context.js';
const hash = (prefix, parts) =>
  prefix +
  createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 30);
function fixture() {
  const cards = ['h', 'x'].map((id, i) => ({
    $id: id,
    deckId: 'words',
    front: '行',
    back: i ? 'acceptable' : 'a profession',
    languageMedia: JSON.stringify({
      language: 'zh-CN',
      pronunciation: i ? 'xíng' : 'háng',
    }),
  }));
  const tables = {
    flashcard_cards: cards,
    flashcard_decks: [
      { $id: 'words', creatorId: 'author', status: 'published' },
    ],
    deck_assignments: [{ deckId: 'words', classId: 'class' }],
    reading_word_contexts: [],
  };
  const db = {
    getDocument: async (_, table, id) => {
      const row = tables[table].find((r) => r.$id === id);
      if (!row) throw Object.assign(Error('missing'), { code: 404 });
      return row;
    },
    listDocuments: async (_, table, q) => {
      let documents = tables[table];
      for (const raw of q) {
        const f = JSON.parse(raw);
        if (f.method === 'equal')
          documents = documents.filter((r) =>
            f.values.includes(r[f.attribute]),
          );
      }
      return { documents };
    },
    createDocument: async (_, table, id, data, permissions) => {
      expect(permissions).toEqual([]);
      if (tables[table].some((r) => r.$id === id))
        throw Object.assign(Error('duplicate'), { code: 409 });
      tables[table].push({ $id: id, ...data });
    },
  };
  const run = (
    body,
    owner = 'learner',
    role = 'student',
    classes = ['class'],
  ) =>
    readingWordContext({
      db,
      userId: owner,
      profile: { role },
      memberClassIds: new Set(classes),
      databaseId: 'fixture',
      body,
    });
  const example = (sentence, cardId = 'h') => {
    const key = hash('rc_', ['learner', cardId, 'book', sentence]);
    return {
      key,
      action: 'saveReadingContext',
      cardId,
      deckId: 'words',
      value: JSON.stringify({
        cardId,
        book: 'book',
        sentence,
        word: '行',
        text: '这样也行。',
        language: 'zh-CN',
      }),
    };
  };
  const edit = (field, target, value, cardId, owner = 'learner') => {
    const nonce = randomUUID();
    return {
      key: hash('ve_', [owner, nonce]),
      action: 'saveVocabularyEdit',
      cardId,
      deckId: 'words',
      edit: { field, target, value, nonce, version: 1 },
    };
  };
  return { run, tables, edit, example };
}
describe('private vocabulary revisions', () => {
  it('keeps ambiguous word senses and original cards intact after a lost acknowledgement', async () => {
    const { run, tables, edit, example } = fixture(),
      a = example('first'),
      b = example('second');
    const before = structuredClone(tables.flashcard_cards);
    await Promise.all([run(a), run(b)]);
    const change = edit('sense', a.key, 'x', 'x');
    await run(change);
    await run(change);
    expect(tables.reading_word_contexts).toHaveLength(3);
    expect(tables.flashcard_cards).toEqual(before);
    expect(
      JSON.parse(
        tables.reading_word_contexts.find((r) => r.$id === a.key).payload,
      ).cardId,
    ).toBe('h');
  });
  it('enforces ownership for reads, corrections, notes and teacher access independently of client filters', async () => {
    const { run, edit, example } = fixture(),
      a = example('one');
    await run(a);
    await run(edit('note', 'x', 'private', 'x'));
    for (const role of ['student', 'teacher']) {
      expect(
        (
          await run(
            { action: 'readingWordContexts', userId: 'learner' },
            'other',
            role,
          )
        ).rows,
      ).toEqual([]);
      await expect(
        run(edit('sense', a.key, 'x', 'x', 'other'), 'other', role),
      ).rejects.toThrow();
    }
    await expect(
      run({ action: 'readingWordContexts' }, 'learner', 'parent'),
    ).rejects.toThrow();
    await expect(
      run(edit('note', 'x', 'test', 'x'), 'learner', 'student', []),
    ).rejects.toThrow();
  });
});
