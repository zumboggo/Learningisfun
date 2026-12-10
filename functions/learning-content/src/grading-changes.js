import { Query } from 'node-appwrite';
import { discussionKey } from './reading-discussion.js';

const fail = (message, code = 400) => { throw Object.assign(new Error(message), {code}); };
export async function gradingRows(db, databaseId, collection, queries) {
  const rows = []; let cursor;
  do {
    const page = await db.listDocuments(databaseId, collection, [...queries, Query.orderAsc('$id'), Query.limit(100), ...(cursor ? [Query.cursorAfter(cursor)] : [])]);
    rows.push(...page.documents);
    cursor = page.documents.length === 100 ? page.documents.at(-1).$id : null;
  } while (cursor);
  return rows;
}

// Read-only, assignment-scoped evidence. Never provisions storage or marks work graded.
export async function gradingChanges({body, profile, userId, db, databaseId, now = new Date().toISOString()}) {
  if (!['teacher', 'admin'].includes(profile.role)) fail('Class teacher required', 403);
  if (!body.classId || !body.targetId) fail('classId and targetId required');
  const cls = await db.getDocument(databaseId, 'classes', body.classId);
  if (cls.teacherId !== userId) fail('Class teacher required', 403);
  const since = body.since ?? null;
  if (since !== null && (typeof since !== 'string' || !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(since) || !Number.isFinite(Date.parse(since)) || Date.parse(since) > Date.parse(now))) fail('since must be a past ISO timestamp with timezone');
  // Replay one minute to tolerate boundaries; consumers deduplicate exact versions.
  const after = since === null ? null : new Date(Date.parse(since) - 60000).toISOString();
  const window = field => [...(after ? [Query.greaterThanEqual(field, after)] : []), Query.lessThanEqual(field, now)];
  let collection, queries, metadata;
  const source = body.source;
  if (source === 'text-annotations' || source === 'reading-posts') {
    const assignments = await gradingRows(db, databaseId, 'text_assignments', [Query.equal('classId', body.classId), Query.equal('textId', body.targetId)]);
    if (!assignments.length) fail('Text is not assigned to this class', 403);
    const text = await db.getDocument(databaseId, 'texts', body.targetId);
    metadata = {text, assignments};
    collection = source === 'text-annotations' ? 'text_annotations' : 'reading_posts';
    queries = source === 'text-annotations'
      ? [Query.equal('classId', body.classId), Query.equal('textId', body.targetId)]
      : [Query.equal('workspaceId', discussionKey(body.targetId, body.classId))];
  } else if (source === 'episode-answers' || source === 'animated-writing') {
    const assignment = await db.getDocument(databaseId, 'episode_records', body.targetId);
    const data = JSON.parse(assignment.dataJson);
    if (assignment.kind !== 'animated-assignment' || data.classId !== body.classId) fail('Episode is not assigned to this class', 403);
    metadata = {assignment: data, assignmentId: assignment.$id};
    collection = source === 'episode-answers' ? 'ethics_portfolio' : 'episode_records';
    queries = [Query.equal('classId', body.classId), source === 'episode-answers' ? Query.equal('kind', 'entry') : Query.startsWith('kind', 'aa-')];
  } else fail('Unsupported grading evidence source');
  if (body.eligibleUserIds !== undefined) {
    if (!Array.isArray(body.eligibleUserIds) || !body.eligibleUserIds.length || body.eligibleUserIds.length > 100 || body.eligibleUserIds.some(id => typeof id !== 'string' || !id)) fail('Supply 1–100 eligible student IDs');
    queries.push(Query.equal(source === 'episode-answers' || source === 'animated-writing' ? 'userId' : 'authorId', body.eligibleUserIds));
  }
  const immutable = source === 'episode-answers' || source === 'animated-writing';
  const rows = await gradingRows(db, databaseId, collection, [...queries, ...window(immutable ? '$createdAt' : '$updatedAt')]);
  const records = [];
  for (const row of rows) {
    let data = row.dataJson ? JSON.parse(row.dataJson) : {...row};
    if (source === 'episode-answers' && (data.source?.assignmentId !== body.targetId || data.source?.kind !== 'episode-notes' || data.preview)) continue;
    if (source === 'animated-writing' && (data.assignmentId !== body.targetId || data.type !== 'animated-attempt' || data.preview || !data.writing)) continue;
    // A private annotation is never exposed as teacher grading evidence. Include
    // only its ID/status so an earlier public cached copy can be invalidated.
    const unavailable = source === 'text-annotations' && (data.visibility || 'class') === 'private';
    if (unavailable) data = {unavailable: true};
    records.push({id:row.$id, userId: unavailable ? null : row.userId || row.authorId, createdAt:row.$createdAt, changedAt:immutable ? row.$createdAt : row.$updatedAt, data});
  }
  return {schemaVersion:1, source, classId:body.classId, targetId:body.targetId, since, checkedThrough:now, full:since === null, complete:true, metadata, records};
}
