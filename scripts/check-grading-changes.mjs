// Read-only remote access; all checkpoints and evidence stay in a private folder.
import {Client, Databases} from 'node-appwrite';
import {mkdir, readFile, writeFile, rename, open, unlink, realpath} from 'node:fs/promises';
import {resolve, join, isAbsolute, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadEnvFile} from 'node:process';
import {homedir} from 'node:os';
import {gradingChanges} from '../functions/learning-content/src/grading-changes.js';
import {scopeKey, requestSince, mergeCheck, markGraded, fingerprint} from './grading-checkpoint.mjs';

const [command, scopeFile, folder, receiptFile] = process.argv.slice(2);
if (!['check','full','graded'].includes(command) || !scopeFile || !folder || !isAbsolute(folder)) throw Error('Usage: node scripts/check-grading-changes.mjs check|full|graded SCOPE.json /private/session-folder [RECEIPT.json]');
const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
await mkdir(folder, {recursive:true, mode:0o700});
const destination = await realpath(folder);
if (destination === repo || destination.startsWith(repo + '/')) throw Error('Keep student evidence outside the repository');
const scope = JSON.parse(await readFile(scopeFile, 'utf8'));
for (const field of ['teacherId','courseId','assignmentId','classId','source','targetId']) if (typeof scope[field] !== 'string' || !scope[field]) throw Error('Scope requires '+field);
// The skill must resolve Canvas overrides before constructing this manifest.
if (scope.eligibilityVerified !== true || !scope.eligibilityEvidence || !Array.isArray(scope.eligibleUserIds) || !scope.eligibleUserIds.length) throw Error('Verify Canvas eligibility and supply eligibleUserIds before reading student work');
const base = join(destination, scopeKey(scope));
const lock = await open(base + '.lock', 'wx', 0o600);
try {
  let previous;
  try { previous = JSON.parse(await readFile(base + '.json', 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  let state;
  if (command === 'graded') {
    if (!previous || !receiptFile) throw Error('Existing checkpoint and posting receipt required');
    state = markGraded(previous, JSON.parse(await readFile(receiptFile, 'utf8')));
  } else {
    loadEnvFile(join(homedir(), '.config/learningisfun/appwrite.env'));
    const db = new Databases(new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY));
    const databaseId = process.env.APPWRITE_DATABASE_ID || 'main';
    const profile = await db.getDocument(databaseId, 'users', scope.teacherId);
    // Use Appwrite's HTTP Date, not the workstation clock, for the watermark.
    // This reads class metadata only; it cannot mutate records or run functions.
    const clockResponse = await fetch(`${process.env.APPWRITE_ENDPOINT}/databases/${encodeURIComponent(databaseId)}/collections/classes/documents/${encodeURIComponent(scope.classId)}`, {
      headers:{'X-Appwrite-Project':process.env.APPWRITE_PROJECT_ID, 'X-Appwrite-Key':process.env.APPWRITE_API_KEY}, signal:AbortSignal.timeout(30000)
    });
    const serverDate = clockResponse.headers.get('date');
    if (!clockResponse.ok || !serverDate || !Number.isFinite(Date.parse(serverDate))) throw Error('Cannot verify Appwrite server time; checkpoint unchanged');
    await clockResponse.arrayBuffer();
    const now = new Date(serverDate).toISOString();
    const since = requestSince(previous, Date.parse(now), command === 'full');
    const result = await gradingChanges({body:{...scope, since}, profile, userId:scope.teacherId, db, databaseId, now});
    const merged = mergeCheck(previous, scope, result);
    // Save exact response and actionable pending versions before advancing checkpoint.
    const batch = {...result, changed:merged.changed, metadataChanged:merged.metadataChanged, pending:merged.pending.map(id => {
      const row = merged.state.records[id];
      return {id, version:fingerprint([row.hash,row.removed,merged.state.metadataHash]), ...row};
    })};
    await writeFile(base + '.' + Date.now() + '.batch.json', JSON.stringify(batch, null, 2), {mode:0o600, flag:'wx'});
    state = merged.state;
    console.log(JSON.stringify({changed:merged.changed.length, pending:merged.pending.length, metadataChanged:merged.metadataChanged, lastChecked:state.lastChecked, lastGraded:state.lastGraded, full:result.full}));
  }
  await writeFile(base + '.tmp', JSON.stringify(state, null, 2), {mode:0o600});
  await rename(base + '.tmp', base + '.json');
} finally {
  await lock.close(); await unlink(base + '.lock');
}
