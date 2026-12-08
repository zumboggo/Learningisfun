import { ID, Permission, Query, Role } from 'node-appwrite';
import { createHash } from 'node:crypto';
import { allRows } from './teacher-workspace.js';
export const POLL_ACTIONS = ['readClassPoll', 'startClassPoll', 'closeClassPoll', 'voteClassPoll'];
const fail = (message, code = 400) => { throw Object.assign(new Error(message), { code }); };
const voteId = (roundId, userId) => createHash('sha256').update(`${roundId}:${userId}`).digest('hex').slice(0, 36);
const optional = async (db, databaseId, collection, id) => { try { return await db.getDocument(databaseId, collection, id); } catch (e) { if (e.code !== 404) throw e; return null; } };

export async function classPollAction({ body, profile, userId, memberClassIds, db, databaseId }) {
  const cls = await db.getDocument(databaseId, 'classes', body.classId);
  const owner = profile.role === 'teacher' && cls.teacherId === userId;
  if (!owner && !(profile.role === 'student' && memberClassIds.has(cls.$id))) fail('Class access required', 403);
  const poll = await optional(db, databaseId, 'class_polls', cls.$id);
  if (body.action === 'readClassPoll') {
    const votes = !poll ? [] : owner
      ? await allRows(db, databaseId, 'class_poll_votes', [Query.equal('roundId', poll.roundId)])
      : [await optional(db, databaseId, 'class_poll_votes', voteId(poll.roundId, userId))].filter(Boolean);
    return { poll, votes, owner, className: cls.courseName + ' · ' + cls.name };
  }
  if (body.action === 'startClassPoll') {
    if (!owner) fail('Only the class teacher can create polls', 403);
    if (!Array.isArray(body.options) || body.options.length < 2 || body.options.length > 4 || body.options.some(o => typeof o !== 'string' || !o.trim() || o.length > 120)) fail('Enter two to four choices (up to 120 characters each)');
    if (typeof body.question !== 'string' || body.question.length > 500) fail('Keep the question within 500 characters');
    const members = await allRows(db, databaseId, 'class_members', [Query.equal('classId', cls.$id)]);
    const readers = new Set([userId, ...members.filter(m => m.role === 'student' && (!m.expiresAt || Date.parse(m.expiresAt) > Date.now())).map(m => m.userId)]);
    const permissions = [...readers].map(id => Permission.read(Role.user(id)));
    const data = { roundId: ID.unique(), question: body.question.trim(), optionsJson: JSON.stringify(body.options.map(o => o.trim())), status: 'open' };
    const next = poll ? await db.updateDocument(databaseId, 'class_polls', cls.$id, data, permissions) : await db.createDocument(databaseId, 'class_polls', cls.$id, data, permissions);
    return { poll: next };
  }
  if (!poll || poll.roundId !== body.roundId) fail('The question has changed. Check the current question.', 409);
  if (body.action === 'closeClassPoll') {
    if (!owner) fail('Only the class teacher can close polls', 403);
    return { poll: await db.updateDocument(databaseId, 'class_polls', cls.$id, { status: 'closed' }) };
  }
  if (body.action === 'voteClassPoll') {
    if (owner) fail('Students vote from their class accounts', 403);
    if (poll.status !== 'open') fail('Voting has closed', 409);
    const options = JSON.parse(poll.optionsJson);
    if (!Number.isInteger(body.choice) || body.choice < 0 || body.choice >= options.length) fail('Choose one of the available answers');
    const id = voteId(poll.roundId, userId);
    // Immutable, deterministic vote IDs make double clicks and retries idempotent.
    // Only the teacher receives vote events; students do not receive classmates' votes.
    let vote;
    try { vote = await db.createDocument(databaseId, 'class_poll_votes', id, { classId: cls.$id, roundId: poll.roundId, userId, choice: body.choice }, [Permission.read(Role.user(cls.teacherId))]); }
    catch (e) { if (e.code !== 409) throw e; vote = await db.getDocument(databaseId, 'class_poll_votes', id); }
    return { vote };
  }
  fail('Unknown poll action');
}
