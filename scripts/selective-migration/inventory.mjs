// Read only the configured Chinese class and the owner's selected learning aggregates.
import { Client, Databases, Functions, Users, Query } from 'node-appwrite';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
if (!process.argv.includes('--live-class'))
  throw Error(
    'Choose --live-class for this authenticated read-only inventory.',
  );
process.loadEnvFile(join(homedir(), '.config/learningisfun/appwrite.env'));
const id = '4c220cf5-914a-4267-a2bf-495239497ba7',
  owner = '6a7bc5ea003e7aecc810',
  dbid = process.env.APPWRITE_DATABASE_ID || 'main';
const client = () =>
  new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID);
const admin = client().setKey(process.env.APPWRITE_API_KEY),
  db = new Databases(admin),
  c = await db.getDocument({
    databaseId: dbid,
    collectionId: 'classes',
    documentId: id,
  });
if (c.teacherId !== owner || c.courseName !== "Mr. Hepting's Chinese")
  throw Error('Class scope differs');
const { jwt } = await new Users(admin).createJWT({
  userId: owner,
  duration: 900,
});
const reader = new Functions(client().setJWT(jwt));
async function read(body) {
  if (
    ![
      'readFlashcardCatalog',
      'readFlashcardDeck',
      'animatedRead',
      'animatedLibrary',
    ].includes(body.action)
  )
    throw Error('Read-only inventory');
  const r = await reader.createExecution({
    functionId: 'learning-content',
    body: JSON.stringify(body),
    async: false,
  });
  if (r.responseStatusCode !== 200)
    throw Error(body.action + ' ' + r.responseStatusCode);
  return JSON.parse(r.responseBody);
}
const catalog = await read({ action: 'readFlashcardCatalog', classIds: [id] });
const decks = [
  'zh-super-supportive-vocabulary',
  'atlas45-chengdu',
  'atlas45-china',
  'atlas45-context',
];
for (const deckId of decks) {
  if (!catalog.decks.some((d) => d.$id === deckId))
    throw Error('Missing authorized deck');
  const data = await read({ action: 'readFlashcardDeck', deckId });
  console.log(
    deckId,
    new Set(data.cards.map((c) => c.$id)).size,
    'unique cards',
    data.cards.length,
    'rows',
  );
}
const personal = catalog.decks.filter(
  (d) => d.creatorId === owner && d.type === 'personal',
);
const count = async (collectionId, queries) =>
  (
    await db.listDocuments({
      databaseId: dbid,
      collectionId,
      queries: [...queries, Query.limit(1), Query.select(['$id'])],
    })
  ).total;
let own = 0;
for (const deck of personal)
  own += await count('flashcard_cards', [Query.equal('deckId', deck.$id)]);
console.log(
  'Own personal decks/cards in authorized catalog',
  personal.length,
  own,
);
for (const table of [
  'student_card_state',
  'flashcard_review_events',
  'reading_word_contexts',
]) {
  const queries = [Query.equal('userId', owner)];
  if (table !== 'reading_word_contexts')
    queries.push(Query.equal('deckId', decks[0]));
  console.log(table, await count(table, queries));
}
const releases = JSON.parse(
  await readFile(
    new URL('../../src/data/supportive-class-releases.json', import.meta.url),
  ),
);
const lib = await read({ action: 'animatedLibrary' });
for (const e of releases) {
  const match = lib.assignments.filter(
    (a) => a.id === e.slug && a.classId === id,
  );
  if (match.length !== 1 || match[0].assignmentId !== e.assignment)
    throw Error('Duplicate or missing class edition');
  const { pack } = await read({
    action: 'animatedRead',
    assignmentId: e.assignment,
  });
  const raw = JSON.stringify(pack);
  if (createHash('sha256').update(raw).digest('hex') !== e.sha256)
    throw Error('Class package changed; inspect revision');
  console.log(
    e.slug,
    Buffer.byteLength(raw),
    'package bytes',
    Object.keys(pack.chinese.audio).length,
    'recordings',
    pack.chinese.intro ? 'opening film' : 'no opening film',
  );
}
console.log(
  'Chunky personal history export unavailable. Additional personal source counts unknown.',
);
