// Prepare only these named collections. Reruns refuse to overwrite teacher edits.
import { Client, Databases, Query } from 'node-appwrite';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { generatedSourceAction } from '../../functions/learning-content/src/generated-source-action.js';
import { stableKey, validateSource } from '../../functions/learning-content/src/generated-cards.js';
process.loadEnvFile(join(homedir(), '.config/learningisfun/appwrite.env'));
const db = new Databases(
  new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY),
);
const databaseId = process.env.APPWRITE_DATABASE_ID || 'main',
  userId = '6a7bc5ea003e7aecc810';
const mode = process.argv[2];
if (!['prepare', 'publish', 'verify'].includes(mode))
  throw Error('Choose prepare, publish or verify.');
const profile = await db.getDocument(databaseId, 'users', userId);
const classes=await db.listDocuments(databaseId,'classes',[Query.equal('teacherId',userId),Query.equal('courseName',"Mr. Hepting's Chinese"),Query.equal('status','active'),Query.limit(2)]);
if(classes.total!==1)throw Error('Expected one active Chinese class owned by the personal workspace teacher.');
const cls=classes.documents[0],classId=cls.$id;
if (
  !['teacher', 'admin'].includes(profile.role) ||
  cls.teacherId !== userId ||
  cls.status !== 'active' ||
  cls.courseName !== "Mr. Hepting's Chinese"
)
  throw Error('Class ownership or destination changed.');
async function get(table, id) {
  try {
    return await db.getDocument(databaseId, table, id);
  } catch (e) {
    if (e.code === 404) return null;
    throw e;
  }
}
const now = new Date().toISOString();
for (const slug of ['chengdu', 'china', 'context']) {
  const deckId = 'atlas45-' + slug,
    pkg = JSON.parse(
      await readFile(new URL('../../public/atlas/v1/' + slug + '.json', import.meta.url), 'utf8'),
    );
  const count = pkg.sources.reduce((n, s) => n + validateSource(s).targets.length, 0);
  let deck = await get('flashcard_decks', deckId);
  if (!deck && mode === 'prepare')
    deck = await db.createDocument(
      databaseId,
      'flashcard_decks',
      deckId,
      {
        creatorId: userId,
        title: pkg.title,
        description: 'Optional Mandarin study collection',
        type: 'teacher',
        status: 'draft',
        createdAt: now,
        updatedAt: now,
      },
      [],
    );
  if (!deck || deck.creatorId !== userId || deck.title !== pkg.title || deck.type !== 'teacher')
    throw Error('Collection identity changed.');
  for (const source of pkg.sources) {
    const revision = createHash('sha256').update(JSON.stringify(source)).digest('hex'),
      prior = await get('flashcard_sources', await stableKey(deckId, source.id));
    if (prior) {
      if (prior.revision === revision && prior.payload === JSON.stringify(source)) continue;
      const file = process.argv[3];
      if (!file || mode !== 'prepare' || deck.status !== 'draft')
        throw Error('Preserving an edited source in ' + slug);
      const baseline = JSON.parse(await readFile(file, 'utf8')).sources.find(
        (s) => s.id === source.id,
      );
      if (!baseline || JSON.stringify(baseline) !== prior.payload)
        throw Error('Source changed since the specified draft.');
      await generatedSourceAction({
        db,
        databaseId,
        userId,
        profile,
        body: { action: 'saveCardSource', source, deckId, base: prior.revision, revision },
      });
      continue;
    }
    if (mode !== 'prepare' || deck.status !== 'draft')
      throw Error('Collection missing source ' + source.id);
    await generatedSourceAction({
      db,
      databaseId,
      userId,
      profile,
      body: { action: 'saveCardSource', source, deckId, base: '', revision },
    });
  }
  const list = await db.listDocuments(databaseId, 'flashcard_cards', [
    Query.equal('deckId', deckId),
    Query.limit(100),
  ]);
  const expected = await Promise.all(
    pkg.sources.flatMap((s) => s.targets.map((t) => stableKey(deckId, s.id, t.id))),
  );
  if (list.total !== count || expected.some((id) => !list.documents.some((c) => c.$id === id)))
    throw Error('Projection count or stable identities differ for ' + slug);
  const memberships = await db.listDocuments(databaseId, 'deck_assignments', [
    Query.equal('deckId', deckId),
    Query.limit(100),
  ]);
  if (
    memberships.documents.some(
      (a) => a.classId !== classId || a.isRequired || a.dailyTarget != null,
    )
  )
    throw Error('Unexpected collection association.');
  if (mode === 'publish') {
    if (deck.status !== 'published')
      await db.updateDocument(databaseId, 'flashcard_decks', deckId, {
        status: 'published',
        updatedAt: now,
      });
    if (!memberships.total)
      await db.createDocument(
        databaseId,
        'deck_assignments',
        'opt-' + deckId,
        { deckId, classId, isRequired: false, dailyTarget: null, assignedAt: now },
        [],
      );
  }
  if (mode === 'verify' && (deck.status !== 'published' || memberships.total !== 1))
    throw Error('Optional publication incomplete.');
  console.log(slug, count, 'stable prompts', mode);
}
