import { describe, expect, it } from 'vitest';
import { generatedSourceAction } from '../../functions/learning-content/src/generated-source-action.js';
import { exampleSource } from '@/data/source-examples';
const missing = () => Object.assign(Error('Missing'), { code: 404 });
function transport() {
  const tables = {
      flashcard_decks: new Map([
        ['owned', { $id: 'owned', creatorId: 'author', type: 'personal' }],
      ]),
      flashcard_sources: new Map(),
      flashcard_cards: new Map(),
    },
    transactions = new Map();
  const db = {
    async getDocument(_db, table, id) {
      const row = tables[table].get(id);
      if (!row) throw missing();
      return row;
    },
    async createTransaction() {
      const id = crypto.randomUUID();
      transactions.set(id, []);
      return { $id: id };
    },
    async createOperations({ transactionId, operations }) {
      transactions.set(transactionId, operations);
    },
    async updateTransaction({ transactionId, commit }) {
      if (commit)
        for (const op of transactions.get(transactionId)) {
          const t = tables[op.collectionId];
          if (op.action === 'delete') t.delete(op.documentId);
          else t.set(op.documentId, { $id: op.documentId, ...t.get(op.documentId), ...op.data });
        }
      transactions.delete(transactionId);
    },
  };
  async function save(source, base, revision, role = 'student', userId = 'author') {
    return generatedSourceAction({
      db,
      databaseId: 'test',
      body: { action: 'saveCardSource', deckId: 'owned', source, base, revision },
      profile: { role },
      userId,
    });
  }
  return { save, db, tables, transactions };
}
describe('Source authoring transactions', () => {
  it('upserts stable card IDs, rejects stale bases and makes a repeated delivery idempotent', async () => {
    const { save, tables } = transport(),
      a = exampleSource('cloze');
    await save(a, '', 'one');
    await save(a, '', 'one');
    const ids = [...tables.flashcard_cards.keys()];
    await save({ ...a, title: 'Corrected' }, 'one', 'two');
    expect([...tables.flashcard_cards.keys()]).toEqual(ids);
    await expect(save(a, 'one', 'three')).rejects.toMatchObject({ code: 409 });
  });
  it('archives deleted targets and rejects revival while retaining siblings', async () => {
    const { save, tables } = transport(),
      a = exampleSource('image');
    a.targets.push({ ...a.targets[0], id: 'another' });
    await save(a, '', 'one');
    const first = [...tables.flashcard_cards.keys()][0];
    await save({ ...a, targets: a.targets.slice(1) }, 'one', 'two');
    expect(tables.flashcard_cards.size).toBe(1);
    expect(tables.flashcard_cards.has(first)).toBe(false);
    expect([...tables.flashcard_sources.values()][0].retired).toContain(a.targets[0].id);
    await expect(save(a, 'two', 'three')).rejects.toThrow('retired');
  });
  it('rolls back staged source, card and deck changes on failure', async () => {
    const { save, db, tables, transactions } = transport();
    db.createOperations = async () => {
      throw Error('Quota');
    };
    await expect(save(exampleSource('cloze'), '', 'v')).rejects.toThrow('Quota');
    expect(tables.flashcard_sources.size + tables.flashcard_cards.size + transactions.size).toBe(0);
  });
  it.each([
    ['student', 'other', 'personal'],
    ['teacher', 'other', 'teacher'],
    ['parent', 'author', 'personal'],
    ['student', 'author', 'teacher'],
  ])('checks role %s, account %s and deck %s', async (role, user, type) => {
    const { save, tables } = transport();
    tables.flashcard_decks.get('owned').type = type;
    await expect(save(exampleSource('cloze'), '', 'one', role, user)).rejects.toMatchObject({
      code: 403,
    });
  });
});
