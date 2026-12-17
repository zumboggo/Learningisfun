import { Query } from 'node-appwrite';
import { listAll } from './planning.js';
import { readFlashcardDeck } from './flashcard-read.js';
import { createHash } from 'node:crypto';
export async function readingWordContext(args) {
  const { db, databaseId, body, userId, profile } = args;
  if (!['student', 'teacher', 'admin'].includes(profile.role))
    throw Object.assign(Error('Learner access required.'), { code: 403 });
  const collection = 'reading_word_contexts';
  if (body.action === 'readingWordContexts') {
    const rows = await listAll(db, databaseId, collection, [
      Query.equal('userId', userId),
    ]);
    return { rows: rows.map((r) => ({ key: r.$id, value: r.payload })) };
  }
  if (typeof body.value !== 'string' || body.value.length > 50000)
    throw Error('Invalid reading context.');
  const info = JSON.parse(body.value);
  if (!info.book || !info.sentence || !info.word || !info.text)
    throw Error('Missing source reference.');
  await readFlashcardDeck({
    ...args,
    body: { deckId: body.deckId, accessOnly: true },
  });
  const card = await db.getDocument(databaseId, 'flashcard_cards', body.cardId);
  if (card.deckId !== body.deckId) throw Error('Invalid vocabulary reference.');
  const id =
    'rc_' +
    createHash('sha256')
      .update(JSON.stringify([userId, body.cardId, info.book, info.sentence]))
      .digest('hex')
      .slice(0, 30);
  if (id !== body.key) throw Error('Invalid context identity.');
  try {
    await db.createDocument(
      databaseId,
      collection,
      id,
      { userId, cardId: body.cardId, payload: body.value },
      [],
    );
  } catch (e) {
    if (e.code !== 409) throw e;
  }
  return { key: id };
}
