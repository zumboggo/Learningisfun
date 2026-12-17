import { randomUUID } from 'node:crypto';
import { loadEnvFile } from 'node:process';
import { homedir } from 'node:os';
import assert from 'node:assert/strict';
import { Client, Databases, Functions, Users, ID, Query } from 'node-appwrite';
import { recordId, WORKSPACE, allRows } from '../functions/learning-content/src/teacher-workspace.js';

if (!process.argv.includes('--run')) throw Error('Use --run for temporary test accounts and a temporary class.');
loadEnvFile(homedir() + '/.config/learningisfun/appwrite.env');
const connect = () =>
  new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID);
const admin = connect().setKey(process.env.APPWRITE_API_KEY),
  db = new Databases(admin),
  users = new Users(admin);
const databaseId = process.env.APPWRITE_DATABASE_ID || 'main',
  classId = ID.unique(),
  now = new Date().toISOString();
const created = [],
  accounts = [],
  request = randomUUID(),
  id = recordId(classId, request);
const create = async (c, key, data) => {
  await db.createDocument(databaseId, c, key, data, []);
  created.push([c, key]);
};
async function actor(role) {
  const userId = ID.unique(),
    name = 'Studio verification ' + role,
    email = 'studio-' + userId + '@example.invalid';
  await users.create({ userId, name, email, password: randomUUID() });
  accounts.push(userId);
  await create('users', userId, { email, name, role, deviceId: 'studio-smoke', createdAt: now, lastSyncAt: now });
  const token = await users.createJWT({ userId, duration: 900 });
  const fn = new Functions(connect().setJWT(token.jwt));
  const invoke = async (action, extra = {}, status = 200) => {
    const response = await fn.createExecution({
      functionId: 'learning-content',
      body: JSON.stringify({ action, classId, id, ...extra }),
    });
    const data = JSON.parse(response.responseBody || '{}');
    assert.equal(
      response.responseStatusCode,
      status,
      action + ': ' + (data.error || String(response.responseStatusCode)),
    );
    return data;
  };
  return { userId, invoke };
}
try {
  const collection = await db.getCollection(databaseId, WORKSPACE);
  assert.deepEqual(collection.$permissions, []);
  assert.equal(collection.documentSecurity, false);
  const teacher = await actor('teacher'),
    writer = await actor('student'),
    other = await actor('student');
  await create('classes', classId, {
    name: 'Studio verification',
    courseName: 'Test',
    schoolYear: '2026-2027',
    teacherId: teacher.userId,
    joinCode: ID.unique().slice(0, 16),
    joinCodeActive: false,
    status: 'active',
    createdAt: now,
  });
  await create('class_members', ID.unique(), { classId, userId: writer.userId, role: 'student', joinedAt: now });
  const task = {
    request,
    title: 'Temporary draft',
    instructions: 'Sample instructions',
    due: '',
    words: '',
    translate: false,
    paste: true,
  };
  assert.equal((await teacher.invoke('studioAssign', task)).id, id);
  assert.equal((await writer.invoke('studioLibrary')).assignments[0].id, id);
  await other.invoke('studioOpen', {}, 403);
  const open = await writer.invoke('studioOpen');
  assert.equal(open.draft.shared, true);
  const change = {
    at: Date.now(),
    field: 'original',
    pos: 0,
    add: 'First draft. 第一稿。',
    cut: '',
    kind: 'paste',
  };
  const batch = { seq: 0, batch: randomUUID(), shared: true, changes: [change] };
  assert.equal((await writer.invoke('studioSave', batch)).seq, 1);
  assert.equal((await writer.invoke('studioSave', batch)).seq, 1);
  await writer.invoke('studioSave', {
    ...batch,
    seq: 1,
    batch: randomUUID(),
    changes: [{ ...change, kind: 'type', pos: 5, add: ' class' }],
  });
  const view = { student: writer.userId };
  assert.equal((await teacher.invoke('studioOpen', view)).draft.original, 'First class draft. 第一稿。');
  assert.equal((await teacher.invoke('studioHistory', view)).changes.length, 2);
  assert.equal((await teacher.invoke('studioReport')).roster[0].pasted, 3);
  await writer.invoke('studioShare', { shared: false });
  await teacher.invoke('studioOpen', view, 403);
  await teacher.invoke('studioHistory', view, 403);
  assert.equal((await teacher.invoke('studioReport')).roster[0].pasted, undefined);
  assert.equal((await writer.invoke('studioHistory')).changes.length, 2);
  await writer.invoke('studioShare', { shared: true });
  assert.equal((await teacher.invoke('studioOpen', view)).draft.seq, 2);
  console.log(
    'Passed class assignment, membership, private storage, autosave retry, replay, dashboard, opt-out and re-sharing. No AI call.',
  );
} finally {
  const owners = [classId, ...accounts, ...accounts.map((student) => recordId(student, 'studio-draft:' + id))];
  const rows = await allRows(db, databaseId, WORKSPACE, [Query.equal('ownerId', owners)]);
  for (const row of rows)
    if (/^studio-(draft|task|edits):/.test(row.kind)) await db.deleteDocument(databaseId, WORKSPACE, row.$id);
  for (const owner of owners)
    await db.deleteDocument(databaseId, 'reading_question_state', recordId('teacher-lock', owner)).catch((e) => {
      if (e.code !== 404) throw e;
    });
  for (const [collection, key] of created.reverse()) await db.deleteDocument(databaseId, collection, key);
  for (const userId of accounts) await users.delete({ userId });
  console.log('Removed temporary verification fixtures.');
}
