import {loadEnvFile} from 'node:process';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {mkdir, open, readFile, rename, unlink, writeFile} from 'node:fs/promises';
import {Client, Databases, Query} from 'node-appwrite';
import {allRows, readRecord} from '../functions/learning-content/src/teacher-workspace.js';

loadEnvFile(join(homedir(), '.config/learningisfun/appwrite.env'));
const classId = '88421c66-9cda-4002-8e15-086312b7805e';
const client = new Client().setEndpoint(process.env.APPWRITE_ENDPOINT)
  .setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY);
const db = new Databases(client);
const database = process.env.APPWRITE_DATABASE_ID || 'main';
const directory = join(homedir(), '.local/share/learningisfun/grading-checkpoints', classId);
const checkpoint = join(directory, 'gym-bonus.json');
await mkdir(directory, {recursive:true, mode:0o700});
const lock = await open(checkpoint + '.lock', 'wx', 0o600);
try {
  const previous = await readFile(checkpoint, 'utf8').then(JSON.parse).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  const members = await allRows(db, database, 'class_members', [Query.equal('classId', classId), Query.equal('role', 'student')]);
  const students = [];
  for (const userId of new Set(members.map(member => member.userId))) {
    const profile = await db.getDocument(database, 'users', userId);
    const {value} = await readRecord(db, database, userId, 'gym-training:v1:' + classId);
    const items = new Set((value?.attempts || []).map(attempt => attempt.itemId));
    const records = await allRows(db, database, 'teacher_workspace', [Query.equal('ownerId', userId), Query.startsWith('kind', 'gym-train-response:')]);
    for (const record of records) {
      const response = JSON.parse(record.dataJson);
      if (response.classId === classId && response.recorded) items.add(response.itemId);
    }
    if ([...items].some(id => typeof id !== 'string' || !id)) throw Error('Incomplete prompt identity');
    const old = new Set(previous?.students.find(row => row.userId === userId)?.promptIds || []);
    const promptIds = [...items].sort();
    students.push({userId, name:profile.name, completed:items.size, bonusPoints:Math.min(items.size, 30)/10,
      added:promptIds.filter(id => !old.has(id)), removed:[...old].filter(id => !items.has(id)), promptIds});
  }
  students.sort((a,b) => a.name.localeCompare(b.name));
  const report = {classId, previousCheck:previous?.checkedAt || null, checkedAt:new Date().toISOString(), students};
  await writeFile(checkpoint + '.tmp', JSON.stringify(report, null, 2), {mode:0o600});
  await rename(checkpoint + '.tmp', checkpoint);
  console.log(JSON.stringify({checkpoint, previousCheck:report.previousCheck, students:students.length,
    completions:students.reduce((sum,row) => sum + row.completed, 0)}));
} finally {
  await lock.close();
  await unlink(checkpoint + '.lock');
}
