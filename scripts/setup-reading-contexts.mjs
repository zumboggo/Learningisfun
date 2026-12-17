import { Client, Databases } from 'node-appwrite';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
process.loadEnvFile(join(homedir(), '.config/learningisfun/appwrite.env'));
const db = new Databases(
  new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY),
);
const params = {
  databaseId: process.env.APPWRITE_DATABASE_ID || 'main',
  collectionId: 'reading_word_contexts',
};
try {
  const c = await db.getCollection(params);
  if (c.$permissions.length || c.documentSecurity)
    throw Error('Expected a function-only source collection.');
} catch (e) {
  if (e.code !== 404) throw e;
  await db.createCollection({
    ...params,
    name: 'Reading word contexts',
    permissions: [],
    documentSecurity: false,
  });
}
for (const [key, size] of [
  ['userId', 64],
  ['cardId', 64],
  ['payload', 50000],
]) {
  let attr;
  try {
    attr = await db.getAttribute({ ...params, key });
  } catch (e) {
    if (e.code !== 404) throw e;
    attr = await db.createStringAttribute({
      ...params,
      key,
      size,
      required: true,
    });
  }
  for (let i = 0; i < 60 && attr.status === 'processing'; i++) {
    await wait(1000);
    attr = await db.getAttribute({ ...params, key });
  }
  if (attr.status !== 'available' || attr.size < size)
    throw Error('Source attribute unavailable: ' + key);
}
try {
  await db.getIndex({ ...params, key: 'byUser' });
} catch (e) {
  if (e.code !== 404) throw e;
  await db.createIndex({
    ...params,
    key: 'byUser',
    type: 'key',
    attributes: ['userId'],
  });
}
console.log('Private reading context schema ready.');
