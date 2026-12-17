// Publish only these original optional texts into the verified Chinese workspace.
import { Client, Databases, Functions, Users, Query } from 'node-appwrite';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
process.loadEnvFile(join(homedir(), '.config/learningisfun/appwrite.env'));
const mode = process.argv[2];
if (!['check', 'publish', 'verify'].includes(mode))
  throw Error('Select check, publish or verify.');
const client = new Client()
  .setEndpoint(process.env.APPWRITE_ENDPOINT)
  .setProject(process.env.APPWRITE_PROJECT_ID);
const db = new Databases(client.setKey(process.env.APPWRITE_API_KEY)),
  databaseId = process.env.APPWRITE_DATABASE_ID || 'main',
  userId = '6a7bc5ea003e7aecc810';
const classes = await db.listDocuments({
  databaseId,
  collectionId: 'classes',
  queries: [
    Query.equal('teacherId', userId),
    Query.equal('courseName', "Mr. Hepting's Chinese"),
    Query.equal('status', 'active'),
    Query.limit(2),
  ],
});
if (classes.total !== 1)
  throw Error(
    'Expected one active Chinese class owned by the workspace teacher.',
  );
const classId = classes.documents[0].$id;
const vocab = await db.listDocuments({
  databaseId,
  collectionId: 'flashcard_cards',
  queries: [
    Query.equal('deckId', 'zh-super-supportive-vocabulary'),
    Query.select(['$id']),
    Query.limit(1),
  ],
});
console.log(
  'Confirmed Chinese class',
  classId,
  'and Super Supportive Vocabulary cards',
  vocab.total,
);
const friend=await db.listDocuments({databaseId,collectionId:'flashcard_cards',queries:[Query.equal('deckId','zh-super-supportive-vocabulary'),Query.equal('front','朋友'),Query.select(['$id','front']),Query.limit(2)]});
console.log('Verified existing 朋友 entries in the target deck:',friend.total);
if (mode === 'check') process.exit(0);
const { jwt } = await new Users(client).createJWT({ userId, duration: 600 });
const functions = new Functions(
  new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setJWT(jwt),
);
async function call(body) {
  const r = await functions.createExecution({
    functionId: 'learning-content',
    body: JSON.stringify(body),
    async: false,
  });
  const result = JSON.parse(r.responseBody || '{}');
  if (r.responseStatusCode !== 200 || result.error)
    throw Error(result.error || 'Class operation failed');
  return result;
}
async function get(collectionId, documentId) {
  try {
    return await db.getDocument({ databaseId, collectionId, documentId });
  } catch (e) {
    if (e.code !== 404) throw e;
  }
}
async function ensure(collection, id, data) {
  const old = await get(collection, id);
  if (old) {
    for (const key of Object.keys(data)) {
      if (['status', 'updatedAt', 'createdAt', 'assignedAt'].includes(key))
        continue;
      if ((old[key] ?? null) !== (data[key] ?? null))
        throw Error(
          'Existing ' +
            collection +
            ' record differs at ' +
            key +
            '. Preserving teacher edits.',
        );
    }
    return old;
  }
  if (mode !== 'publish') throw Error('Missing ' + collection + ' record.');
  await call({ action: 'mutate', collection, operation: 'create', id, data });
  return get(collection, id);
}
for (const slug of ['lost-in-chengdu', 'wrong-train', 'tomorrow-shop']) {
  const book = JSON.parse(
      await readFile(
        new URL('../../public/reader/' + slug + '.json', import.meta.url),
        'utf8',
      ),
    ),
    textId = 'reader-' + slug,
    now = new Date().toISOString();
  const paras = new Map();
  for (const c of book.chapters)
    for (const s of c.sentences)
      paras.set(s.paragraph, (paras.get(s.paragraph) || '') + s.text);
  const title = book.title + ' · ' + book.subtitle;
  const text = await ensure('texts', textId, {
    teacherId: userId,
    title,
    author: 'Original Mandarin reading',
    source: 'Learning is Fun · Sentence Reader',
    contentMode: 'full',
    externalUrl: '',
    status: 'draft',
    publicReadEnabled: false,
    annotationMode: 'tqe',
    createdAt: now,
    updatedAt: now,
  });
  let sortOrder = 0;
  for (const [key, content] of paras) {
    const id =
      'rp_' +
      createHash('sha256')
        .update(textId + '|' + key)
        .digest('hex')
        .slice(0, 30);
    await ensure('text_paragraphs', id, {
      textId,
      sortOrder: sortOrder++,
      content,
    });
  }
  if (text.status === 'draft' && mode === 'publish')
    await call({
      action: 'mutate',
      collection: 'texts',
      operation: 'update',
      id: textId,
      data: { status: 'published', updatedAt: now },
    });
  const assigned = await db.listDocuments({
    databaseId,
    collectionId: 'text_assignments',
    queries: [Query.equal('textId', textId), Query.limit(3)],
  });
  if (
    assigned.total > 1 ||
    assigned.documents.some((a) => a.classId !== classId)
  )
    throw Error('Unexpected existing class association.');
  await ensure(
    'text_assignments',
    assigned.documents[0]?.$id || textId + '-opt',
    {
      textId,
      classId,
      assignedAt: now,
      dueDate: null,
      isAssignedReading: false,
      isCopywork: false,
    },
  );
  const visible = await call({
    action: 'readTexts',
    classIds: [classId],
    textId,
    includeContent: true,
  });
  const rows = visible.paragraphs
    .filter((p) => p.textId === textId)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  if (
    !visible.texts.some((t) => t.$id === textId && t.status === 'published') ||
    rows.length !== paras.size ||
    [...paras.values()].some((v, i) => rows[i].content !== v)
  )
    throw Error('Class reading verification failed.');
  console.log(
    title,
    rows.length,
    'paragraphs · optional reading · https://zumboggo.github.io/Learningisfun/#/texts/' +
      textId +
      '?classId=' +
      classId +
      '&view=sentence',
  );
}
