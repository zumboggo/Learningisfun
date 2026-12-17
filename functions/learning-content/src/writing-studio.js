import { randomUUID } from 'node:crypto';
import { Query } from 'node-appwrite';
import { atomic, readRecord, writeRecord, recordId, fail, allRows, WORKSPACE } from './teacher-workspace.js';
import { FAITHFUL_PROMPT, validateInput } from './faithful-translation.js';
import { paidCompletion } from './teacher-ai.js';

export const STUDIO_ACTIONS = [
  'studioLibrary',
  'studioAssign',
  'studioOpen',
  'studioSave',
  'studioShare',
  'studioReport',
  'studioHistory',
  'studioTranslate',
];
const LOG = 'studio-edits:';
const cutoff = () => new Date(Date.now() - 180 * 86400000).toISOString().slice(0, 10);
const deny = () => fail('This writing assignment is unavailable.', 403);
const validId = (id) => typeof id === 'string' && /^[a-zA-Z0-9_.-]{1,64}$/.test(id);
const assignmentKey = (id) => 'studio-task:' + id;
const draftKey = (id) => 'studio-draft:' + id;
const logOwner = (student, id) => recordId(student, draftKey(id));
const staff = (role) => ['teacher', 'admin'].includes(role);
const words = (text) => text.match(/\S+/gu)?.length || 0;
const active = (m) => m.role === 'student' && (!m.expiresAt || Date.parse(m.expiresAt) > Date.now());
const blank = () => ({
  original: '',
  english: '',
  translation: '',
  source: '',
  shared: true,
  seq: 0,
  activeMs: 0,
  revisions: 0,
  pasted: 0,
  lastEdit: 0,
  updated: '',
});
const publicDraft = ({ original, english, translation, source, seq, updated, shared, lastBatch }) => ({
  original,
  english,
  translation,
  source,
  seq,
  updated,
  shared,
  lastBatch,
});

async function library({ db, databaseId, memberClassIds, profile, userId }) {
  const teacher = staff(profile.role);
  const classes = teacher
    ? await allRows(db, databaseId, 'classes', [Query.equal('teacherId', userId)])
    : await Promise.all(
        [...memberClassIds].map((id) =>
          db.getDocument(databaseId, 'classes', id).catch((e) => {
            if (e.code !== 404) throw e;
          }),
        ),
      );
  const available = classes.filter((c) => c?.status === 'active');
  const tasks = await Promise.all(
    available.map(async (c) => {
      const rows = await allRows(db, databaseId, WORKSPACE, [
        Query.equal('ownerId', c.$id),
        Query.startsWith('kind', 'studio-task:'),
      ]);
      return rows
        .map((row) => JSON.parse(row.dataJson))
        .filter((a) => a.teacherId === c.teacherId && a.classId === c.$id);
    }),
  );
  const assignments = tasks.flat().sort((a, b) => b.created.localeCompare(a.created));
  if (!teacher && assignments.length) {
    const rows = await allRows(db, databaseId, WORKSPACE, [
      Query.equal('ownerId', userId),
      Query.startsWith('kind', 'studio-draft:'),
    ]);
    const mine = new Map(rows.map((row) => [row.kind, JSON.parse(row.dataJson)]));
    for (const a of assignments) {
      const d = mine.get(draftKey(a.id));
      if (d) {
        a.updated = d.updated;
        a.shared = d.shared;
      }
    }
  }
  return { teacher, classes: available.map((c) => ({ id: c.$id, name: c.name })), assignments };
}

async function assign(args, cls) {
  const { body, userId } = args;
  const { title, instructions, due, words: target, translate, paste } = body;
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    title.length > 160 ||
    typeof instructions !== 'string' ||
    !instructions.trim() ||
    instructions.length > 12000
  )
    fail('Add a title and instructions.');
  if (
    due &&
    (typeof due !== 'string' ||
      !/^\d{4}-\d\d-\d\d$/.test(due) ||
      !Number.isFinite(Date.parse(due)) ||
      new Date(due).toISOString().slice(0, 10) !== due)
  )
    fail('Check the due date.');
  if (
    typeof target !== 'string' ||
    target.length > 60 ||
    typeof translate !== 'boolean' ||
    typeof paste !== 'boolean'
  )
    fail('Check the assignment settings.');
  if (!validId(body.id)) fail('Missing assignment ID.');
  const id = body.id;
  return atomic({ ...args, transactionOwner: cls.$id }, async ({ db, databaseId }) => {
    const key = assignmentKey(id),
      old = await readRecord(db, databaseId, cls.$id, key);
    if (old.value?.teacherId && old.value.teacherId !== userId) deny();
    if ((body.version || 0) !== old.revision) {
      if (old.value?.request === body.request && validId(body.request)) return old.value;
      fail('Assignment changed. Refresh the list and edit again.', 409);
    }
    if (!validId(body.request)) fail('Missing save ID.');
    const task = {
      id,
      teacherId: userId,
      classId: cls.$id,
      title: title.trim(),
      instructions: instructions.trim(),
      due: due || '',
      words: target.trim(),
      translate,
      paste,
      created: old.value?.created || new Date().toISOString(),
      version: old.revision + 1,
      request: body.request,
    };
    await writeRecord(db, databaseId, cls.$id, key, task, old.revision);
    return task;
  });
}

async function report({ db, databaseId }, task) {
  const members = await allRows(db, databaseId, 'class_members', [Query.equal('classId', task.classId)]);
  const ids = [...new Set(members.filter(active).map((m) => m.userId))];
  const rows = await allRows(db, databaseId, WORKSPACE, [Query.equal('kind', draftKey(task.id))]);
  const saved = new Map(rows.map((row) => [row.ownerId, JSON.parse(row.dataJson)]));
  const roster = [];
  for (let i = 0; i < ids.length; i += 60) {
    const group = await allRows(db, databaseId, 'users', [Query.equal('$id', ids.slice(i, i + 60))]);
    for (const person of group) {
      const d = saved.get(person.$id);
      const student = { id: person.$id, name: person.name || 'Student' };
      if (d?.shared && d.seq)
        Object.assign(student, {
          updated: d.updated,
          words: words(d.original),
          englishWords: d.translation ? words(d.english) : null,
          pasted: d.pasted,
          revisions: d.revisions,
          activeMs: d.activeMs,
        });
      roster.push(student);
    }
  }
  return { roster: roster.sort((a, b) => a.name.localeCompare(b.name)) };
}

// Each event is reversible. No keystrokes outside an assignment or raw clipboard are read.
function applyEdit(d, edit, task, translation) {
  if (!edit || typeof edit !== 'object') fail('Invalid edit.');
  const { field, at, pos, cut, add, kind } = edit;
  if (
    !['original', 'english'].includes(field) ||
    !Number.isSafeInteger(at) ||
    at < 0 ||
    at > 8640000000000000 ||
    !Number.isInteger(pos) ||
    pos < 0 ||
    typeof cut !== 'string' ||
    typeof add !== 'string' ||
    ![
      'type',
      'paste',
      'drop',
      'undo',
      'redo',
      'composition',
      'replace',
      'delete',
      'recover',
      'translate',
    ].includes(kind)
  )
    fail('Invalid change.');
  if ((kind === 'paste' || kind === 'drop') && !task.paste) fail('Pasting is turned off for this assignment.');
  if (kind === 'translate') {
    if (!translation || !task.translate || field !== 'english' || add !== translation) deny();
    d.translation = add;
    d.source = d.original;
  }
  if (field === 'english' && !d.translation) fail('Translate your draft first.');
  const before = d[field];
  if (pos + cut.length > before.length || before.slice(pos, pos + cut.length) !== cut)
    fail('The saved draft differs. Reopen it to reconcile your edits.', 409);
  const after = before.slice(0, pos) + add + before.slice(pos + cut.length);
  if (after.length > 40000) fail('This draft exceeds 40,000 characters.');
  d[field] = after;
  if (kind === 'paste' || kind === 'drop') d.pasted += words(add);
  if (kind !== 'translate') {
    if (cut) d.revisions++;
    const delta = at - d.lastEdit;
    if (delta > 0 && delta <= 60000) d.activeMs += delta;
    d.lastEdit = at;
  }
  d.seq++;
  return { field, at, pos, cut, add, kind };
}

// Store small ordered batches in daily chunks separate from the current text.
// Ownership and private status are checked on every read, including history pages.
async function append(db, databaseId, student, task, d, changes) {
  const owner = logOwner(student, task.id);
  const prefix = LOG + new Date().toISOString().slice(0, 10) + ':';
  let key = d.chunk;
  let chunk = key?.startsWith(prefix) ? await readRecord(db, databaseId, owner, key) : null;
  if (!chunk?.value || JSON.stringify(chunk.value).length + JSON.stringify(changes).length > 120000) {
    key = prefix + String(d.seq - changes.length).padStart(12, '0');
    chunk = { revision: 0, value: { start: d.seq - changes.length, changes: [] } };
  }
  chunk.value.changes.push(...changes);
  await writeRecord(db, databaseId, owner, key, chunk.value, chunk.revision);
  d.chunk = key;
}

async function history({ db, databaseId, body }, student, task, d) {
  const before = body.before ?? d.seq;
  if (!Number.isInteger(before) || before <= 0 || before > d.seq) fail('Invalid history position.');
  const owner = logOwner(student, task.id);
  const rows = await db.listDocuments(databaseId, WORKSPACE, [
    Query.equal('ownerId', owner),
    Query.startsWith('kind', LOG),
    Query.orderDesc('kind'),
    Query.limit(1),
    ...(body.cursor && validId(body.cursor) ? [Query.cursorAfter(body.cursor)] : []),
  ]);
  const row = rows.documents[0];
  if (!row || row.kind.slice(LOG.length, LOG.length + 10) < cutoff()) return { changes: [], incomplete: true };
  const page = JSON.parse(row.dataJson);
  if (page.start >= before || page.start + page.changes.length < before) return { changes: [], incomplete: true };
  return { changes: page.changes.slice(0, before - page.start), before: page.start, cursor: row.$id };
}

export async function expireStudioHistory(db, databaseId) {
  // Bound the scheduled sweep. A read also hides expired pages immediately.
  const rows = await db.listDocuments(databaseId, WORKSPACE, [
    Query.greaterThanEqual('kind', LOG),
    Query.lessThan('kind', LOG + cutoff()),
    Query.limit(25),
  ]);
  await Promise.all(
    rows.documents
      .filter((r) => /^studio-edits:\d{4}-\d{2}-\d{2}:\d+$/.test(r.kind))
      .map((r) => db.deleteDocument(databaseId, WORKSPACE, r.$id)),
  );
}

export async function studioAction(args, complete = paidCompletion) {
  const { db, databaseId, profile, userId, memberClassIds, body } = args;
  const teacher = staff(profile.role);
  if (!teacher && profile.role !== 'student') deny();
  if (body.action === 'studioLibrary') return library(args);
  if (!validId(body.classId)) deny();
  const cls = await db.getDocument(databaseId, 'classes', body.classId);
  if (cls.status !== 'active' || (teacher ? cls.teacherId !== userId : !memberClassIds.has(cls.$id))) deny();
  if (body.action === 'studioAssign') {
    if (!teacher) deny();
    // Globally unique task keys prevent two classes sharing a student's draft.
    if (!body.version) {
      if (!validId(body.request)) fail('Missing assignment request.');
      body.id = recordId(cls.$id, body.request);
    }
    return assign(args, cls);
  }
  if (!validId(body.id)) deny();
  const getTask = async (database) => {
    const { value } = await readRecord(database, databaseId, cls.$id, assignmentKey(body.id));
    if (!value || value.teacherId !== cls.teacherId || value.classId !== cls.$id) deny();
    return value;
  };
  const task = await getTask(db);
  const student = teacher ? body.student : userId;
  if (teacher) {
    if (body.action === 'studioReport') return report(args, task);
    if (!['studioOpen', 'studioHistory'].includes(body.action) || !validId(student)) deny();
    const members = await allRows(db, databaseId, 'class_members', [
      Query.equal('classId', cls.$id),
      Query.equal('userId', student),
    ]);
    if (!members.some(active)) deny();
  } else if (body.student && body.student !== userId) deny();
  const key = draftKey(task.id);
  const current = async (database) => {
    const state = await readRecord(database, databaseId, student, key);
    if (teacher && (!state.value?.shared || !state.value.seq)) deny();
    return { draft: state.value || blank(), revision: state.revision };
  };
  const { draft } = await current(db);
  if (body.action === 'studioOpen') return { task, draft: publicDraft(draft) };
  if (body.action === 'studioHistory') {
    const page = await history(args, student, task, draft);
    if (teacher) await current(db);
    return page;
  }
  if (!['studioSave', 'studioShare', 'studioTranslate'].includes(body.action)) deny();

  let translation;
  if (body.action === 'studioTranslate') {
    if (!task.translate) fail('Translation is disabled for this assignment.', 403);
    if (draft.seq !== body.seq || draft.shared !== body.shared)
      fail('Refresh your draft before translating.', 409);
    if (draft.source === draft.original && draft.translation) return publicDraft(draft);
    const { original, sourceLanguage } = validateInput({
      original: draft.original,
      sourceLanguage: 'Auto-detect',
      title: task.title,
    });
    const requestId = recordId(logOwner(student, task.id), 'translate-' + draft.seq);
    translation = await complete(args, {
      ownerId: cls.teacherId,
      learnerId: student,
      purpose: 'translation',
      requestId,
      messages: [
        { role: 'system', content: FAITHFUL_PROMPT },
        { role: 'user', content: JSON.stringify({ sourceLanguage, original }) },
      ],
    });
    if (!translation?.trim() || translation.length > 30000)
      fail('No complete translation returned. Your draft is safe.');
  }
  if (
    body.action === 'studioSave' &&
    (!Array.isArray(body.changes) ||
      !body.changes.length ||
      body.changes.length > 500 ||
      !validId(body.batch) ||
      JSON.stringify(body.changes).length > 260000)
  )
    fail('Invalid batch of edits.');
  return atomic({ ...args, transactionOwner: logOwner(student, task.id) }, async (tx) => {
    const { draft: d, revision } = await current(tx.db);
    if (body.action === 'studioShare') {
      if (typeof body.shared !== 'boolean') fail('Choose whether to share this draft.');
      d.shared = body.shared;
    } else {
      if (body.action === 'studioSave' && d.lastBatch === body.batch) return publicDraft(d);
      if (d.seq !== body.seq || d.shared !== body.shared)
        fail('The draft or sharing setting changed on another device.', 409);
      const settings = await getTask(tx.db);
      const edits = translation
        ? [{ at: Date.now(), field: 'english', kind: 'translate', pos: 0, cut: d.english, add: translation }]
        : body.changes;
      const changes = edits.map((edit) => applyEdit(d, edit, settings, translation));
      await append(tx.db, databaseId, student, task, d, changes);
      d.lastBatch = translation ? randomUUID() : body.batch;
      d.updated = new Date().toISOString();
    }
    await writeRecord(tx.db, databaseId, student, key, d, revision);
    return publicDraft(d);
  });
}
