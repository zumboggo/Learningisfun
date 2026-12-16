import { Query } from 'node-appwrite';
import { stableKey, validateSource, projectSource } from './generated-cards.js';
import { listAll } from './planning.js';
const table = 'flashcard_sources';
const conflict = () =>
  Object.assign(
    Error('This source changed on another device. Export your draft or reload the saved version.'),
    { code: 409 },
  );
export async function generatedSourceAction({ db, databaseId, body, userId, profile }) {
  const deck = await db.getDocument(databaseId, 'flashcard_decks', body.deckId);
  if (
    deck.creatorId !== userId ||
    !(
      ['teacher', 'admin'].includes(profile.role) ||
      (profile.role === 'student' && deck.type === 'personal')
    )
  )
    throw Object.assign(Error('Only the deck owner can author sources.'), { code: 403 });
  if (body.action === 'listCardSources') {
    const rows = await listAll(db, databaseId, table, [Query.equal('deckId', deck.$id)]);
    return {
      sources: rows.map((r) => ({
        source: JSON.parse(r.payload),
        revision: r.revision,
        retired: JSON.parse(r.retired),
      })),
    };
  }
  const source = validateSource(body.source),
    id = await stableKey(deck.$id, source.id);
  if (typeof body.revision !== 'string' || !/^[-\w]{1,64}$/.test(body.revision))
    throw Error('Missing edit revision.');
  async function current() {
    try {
      return await db.getDocument(databaseId, table, id);
    } catch (e) {
      if (e.code === 404) return null;
      throw e;
    }
  }
  const prev = await current();
  if (prev?.revision === body.revision && prev.payload === JSON.stringify(source))
    return { revision: prev.revision };
  if ((prev?.revision || '') !== body.base) throw conflict();
  const before = prev ? JSON.parse(prev.payload) : null,
    active = new Set(source.targets.map((t) => t.id)),
    retired = new Set(prev ? JSON.parse(prev.retired) : []);
  for (const target of before?.targets || []) if (!active.has(target.id)) retired.add(target.id);
  if (source.targets.some((t) => retired.has(t.id)))
    throw Error('A retired target requires a new identity.');
  const now = new Date().toISOString(),
    rows = await projectSource(deck.$id, source, prev?.$createdAt || now);
  const ops = [],
    op = (action, collectionId, documentId, data) =>
      ops.push({ action, databaseId, collectionId, documentId, ...(data ? { data } : {}) });
  op(prev ? 'update' : 'create', table, id, {
    deckId: deck.$id,
    payload: JSON.stringify(source),
    revision: body.revision,
    retired: JSON.stringify([...retired]),
  });
  for (const row of rows) {
    const { $id, ...data } = row;
    op('upsert', 'flashcard_cards', $id, data);
  }
  for (const target of before?.targets || [])
    if (!active.has(target.id))
      op('delete', 'flashcard_cards', await stableKey(deck.$id, source.id, target.id));
  op('update', 'flashcard_decks', deck.$id, { updatedAt: now });
  if (ops.length > 100) throw Error('Save smaller batches when replacing many targets.');
  if (rows.some((c) => c.languageMedia.length > 16000))
    throw Error('Split the image into smaller groups to fit the card media limit.');
  const tx = await db.createTransaction({ ttl: 60 });
  try {
    await db.createOperations({ transactionId: tx.$id, operations: ops });
    if (((await current())?.revision || '') !== body.base) throw conflict();
    await db.updateTransaction({ transactionId: tx.$id, commit: true });
  } catch (e) {
    await db.updateTransaction({ transactionId: tx.$id, rollback: true }).catch(() => {});
    if (e.code === 409) throw conflict();
    throw e;
  }
  return { revision: body.revision };
}
