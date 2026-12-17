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
      ...(body.since && Number.isFinite(Date.parse(body.since))
        ? [
            Query.greaterThanEqual(
              '$createdAt',
              new Date(body.since).toISOString(),
            ),
          ]
        : []),
    ]);
    return {
      rows: rows.map((r) => ({
        key: r.$id,
        value: r.payload,
        createdAt: r.$createdAt,
      })),
    };
  }
  if (body.action === 'saveVocabularyEdit') return saveEdit(args);
  if (typeof body.value !== 'string' || body.value.length > 50000)
    throw Error('Invalid reading context.');
  const info = JSON.parse(body.value);
  if (
    info.cardId !== body.cardId ||
    !info.book ||
    !info.sentence ||
    !info.word ||
    !info.text
  )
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

// Immutable, owner-scoped field revisions make retrying a lost acknowledgement safe.
async function saveEdit(args) {
  const { db, databaseId, body, userId } = args;
  const { edit, deckId, cardId } = body;
  const validId = (id) =>
    typeof id === 'string' && /^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,35}$/.test(id);
  if (
    !edit ||
    !validId(edit.target) ||
    !validId(cardId) ||
    !validId(deckId) ||
    ![
      'sense',
      'note',
      'favourite',
      'archived',
      'support',
      'exampleText',
    ].includes(edit.field) ||
    !Number.isSafeInteger(edit.version) ||
    edit.version < 1 ||
    edit.version > 1e9 ||
    typeof edit.value !== 'string' ||
    edit.value.length > 2000 ||
    !/^[0-9a-f-]{36}$/.test(edit.nonce)
  )
    throw Error('Invalid vocabulary change.');
  const id =
    've_' +
    createHash('sha256')
      .update(JSON.stringify([userId, edit.nonce]))
      .digest('hex')
      .slice(0, 30);
  if (body.key !== id) throw Error('Invalid change identity.');
  const payload = JSON.stringify({
    target: edit.target,
    field: edit.field,
    version: edit.version,
    value: edit.value,
    nonce: edit.nonce,
  });
  try {
    const prior = await db.getDocument(databaseId, 'reading_word_contexts', id);
    if (prior.userId !== userId || prior.payload !== payload)
      throw Error('Change identity already used.');
    return { key: id };
  } catch (e) {
    if (e.code !== 404) throw e;
  }
  await readFlashcardDeck({ ...args, body: { deckId, accessOnly: true } });
  const card = await db.getDocument(databaseId, 'flashcard_cards', cardId);
  if (card.deckId !== deckId) throw Error('Invalid vocabulary reference.');
  if (
    edit.field === 'sense' ||
    edit.field === 'exampleText' ||
    (edit.field === 'favourite' && edit.value)
  ) {
    const context = await db.getDocument(
      databaseId,
      'reading_word_contexts',
      edit.field === 'favourite' ? edit.value : edit.target,
    );
    if (context.userId !== userId || !context.$id.startsWith('rc_'))
      throw Error('Personal example unavailable.');
    if (
      edit.field === 'exampleText' &&
      (JSON.parse(context.payload).sourceType !== 'personal' ||
        edit.value.length > 1500)
    )
      throw Error('Edit only a personal example.');
    if (edit.field === 'sense') {
      const source = JSON.parse(context.payload),
        media = JSON.parse(card.languageMedia || '{}');
      const norm = (s) =>
        String(s || '')
          .trim()
          .normalize('NFC')
          .toLowerCase();
      if (
        edit.value !== cardId ||
        norm(source.word) !== norm(media.generated?.answer || card.front) ||
        (source.language &&
          media.language &&
          norm(source.language).split('-')[0] !==
            norm(media.language).split('-')[0])
      )
        throw Error('Choose another sense of the same expression.');
    }
  }
  if (!['sense', 'exampleText'].includes(edit.field) && edit.target !== cardId)
    throw Error('Invalid vocabulary entry.');
  if (
    (edit.field === 'archived' && !['yes', ''].includes(edit.value)) ||
    (edit.field === 'support' && !['show', 'hide', ''].includes(edit.value))
  )
    throw Error('Invalid preference.');
  try {
    await db.createDocument(
      databaseId,
      'reading_word_contexts',
      id,
      { userId, cardId, payload },
      [],
    );
  } catch (e) {
    if (e.code !== 409) throw e;
    const prior = await db.getDocument(databaseId, 'reading_word_contexts', id);
    if (prior.userId !== userId || prior.payload !== payload)
      throw Error('Change identity already used.');
  }
  return { key: id };
}
