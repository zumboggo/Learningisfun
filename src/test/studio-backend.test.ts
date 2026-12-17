import { it, expect, vi } from 'vitest';
// @ts-expect-error Independently deployed server module.
import { studioAction, expireStudioHistory } from '../../functions/learning-content/src/writing-studio.js';
// @ts-expect-error Independently deployed server module.
import { FAITHFUL_PROMPT } from '../../functions/learning-content/src/faithful-translation.js';

function setup() {
  const rows = new Map<string, any>();
  function create(collection: string, id: string, data: any) {
    rows.set(collection + ':' + id, { ...data, $id: id });
  }
  create('classes', 'class', { name: 'Writing', teacherId: 'teacher', status: 'active' });
  create('class_members', 'member', { role: 'student', userId: 'writer', classId: 'class' });
  create('users', 'writer', { name: 'Writer' });
  const db = {
    createTransaction: async () => ({ $id: 'tx' }),
    updateTransaction: async () => {},
    getDocument: async (_: string, c: string, id: string) => {
      const row = rows.get(c + ':' + id);
      if (!row) throw Object.assign(Error('missing'), { code: 404 });
      return row;
    },
    createDocument: async (_: string, c: string, id: string, data: any) => create(c, id, data),
    updateDocument: async (_: string, c: string, id: string, data: any) => create(c, id, data),
    deleteDocument: async (_: string, c: string, id: string) => rows.delete(c + ':' + id),
    listDocuments: async (_: string, c: string, queries: string[]) => {
      let docs = [...rows.entries()].filter(([k]) => k.startsWith(c + ':')).map(([, v]) => v);
      for (const query of queries.map((q) => JSON.parse(q))) {
        const { method, attribute, values } = query;
        if (method === 'equal') docs = docs.filter((d) => values.includes(d[attribute]));
        if (method === 'startsWith') docs = docs.filter((d) => d[attribute].startsWith(values[0]));
        if (method === 'orderDesc') docs.sort((a, b) => b[attribute].localeCompare(a[attribute]));
        if (method === 'lessThan') docs = docs.filter((d) => d[attribute] < values[0]);
        if (method === 'greaterThanEqual') docs = docs.filter((d) => d[attribute] >= values[0]);
      }
      return { documents: docs };
    },
  };
  const ai = vi.fn(async () => 'A tree.');
  const run = (userId: string, body: any) =>
    studioAction(
      {
        db,
        userId,
        databaseId: 'db',
        body: { classId: 'class', ...body },
        profile: { role: ['writer', 'peer', 'outsider'].includes(userId) ? 'student' : 'teacher' },
        memberClassIds: new Set(userId === 'outsider' ? [] : ['class']),
      },
      ai,
    );
  const assign = {
    action: 'studioAssign',
    title: 'Trees',
    instructions: 'Describe one.',
    words: '',
    translate: true,
    paste: true,
    due: '',
    request: 'create1',
  };
  return { run, db, assign, rows, create, ai };
}
const change = { field: 'original', pos: 0, add: '一棵树。', cut: '', kind: 'paste', at: 100000 };
it('authorizes assignment writes, protects private drafts and hides history and metadata on opt-out', async () => {
  const { run, assign, rows } = setup();
  await expect(run('other', assign)).rejects.toMatchObject({ code: 403 });
  await expect(run('writer', assign)).rejects.toMatchObject({ code: 403 });
  const { id } = await run('teacher', assign);
  expect((await run('teacher', assign)).id).toBe(id);
  expect((await run('writer', { action: 'studioLibrary' })).assignments).toHaveLength(1);
  const open = { action: 'studioOpen', student: 'writer', id };
  const save = { action: 'studioSave', id, seq: 0, batch: 'one', shared: true, changes: [change] };
  await expect(run('outsider', open)).rejects.toMatchObject({ code: 403 });
  await expect(run('peer', open)).rejects.toMatchObject({ code: 403 });
  await expect(run('other', open)).rejects.toMatchObject({ code: 403 });
  expect((await run('writer', open)).draft.shared).toBe(true);
  expect((await run('writer', save)).seq).toBe(1);
  expect((await run('writer', save)).seq).toBe(1);
  await expect(run('writer', { ...save, batch: 'two' })).rejects.toMatchObject({ code: 409 });
  expect((await run('teacher', open)).draft.original).toBe(change.add);
  const log = { ...open, action: 'studioHistory' };
  expect((await run('teacher', log)).changes).toEqual([change]);
  const report = { action: 'studioReport', id };
  expect((await run('teacher', report)).roster[0].pasted).toBe(1);
  const share = { action: 'studioShare', id, shared: false };
  await run('writer', share);
  await expect(run('teacher', open)).rejects.toMatchObject({ code: 403 });
  await expect(run('teacher', log)).rejects.toMatchObject({ code: 403 });
  await expect(run('teacher', { ...share, student: 'writer', shared: true })).rejects.toMatchObject({ code: 403 });
  await expect(run('writer', { ...save, seq: 1, batch: 'three' })).rejects.toMatchObject({ code: 409 });
  expect((await run('teacher', report)).roster).toEqual([{ id: 'writer', name: 'Writer' }]);
  expect((await run('writer', log)).changes).toHaveLength(1);
  await run('writer', { ...share, shared: true });
  rows.get('class_members:member').expiresAt = '2000-01-01';
  await expect(run('teacher', open)).rejects.toMatchObject({ code: 403 });
});
it('enforces settings on the server and keeps source, returned translation and subsequent revisions separate', async () => {
  const { run, assign, ai } = setup();
  const { id } = await run('teacher', { ...assign, translate: false, paste: false });
  const save = { action: 'studioSave', id, seq: 0, batch: 'one', shared: true, changes: [change] };
  await expect(run('writer', save)).rejects.toThrow(/Pasting/);
  await run('writer', { ...save, changes: [{ ...change, kind: 'composition' }] });
  const translate = { id, seq: 1, shared: true, action: 'studioTranslate' };
  await expect(run('writer', translate)).rejects.toMatchObject({ code: 403 });
  expect(ai).not.toHaveBeenCalled();
  await run('teacher', { ...assign, id, request: 'update1', version: 1 });
  await expect(
    run('writer', {
      ...save,
      seq: 1,
      batch: 'fake',
      changes: [{ ...change, kind: 'translate', field: 'english' }],
    }),
  ).rejects.toMatchObject({ code: 403 });
  const d = await run('writer', translate);
  expect(ai).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({
      ownerId: 'teacher',
      learnerId: 'writer',
      purpose: 'translation',
      messages: [
        { role: 'system', content: FAITHFUL_PROMPT },
        { role: 'user', content: JSON.stringify({ sourceLanguage: 'Auto-detect', original: change.add }) },
      ],
    }),
  );
  expect(d.english).toBe('A tree.');
  const edited = await run('writer', {
    ...save,
    batch: 'edit',
    seq: 2,
    changes: [{ ...change, field: 'english', kind: 'type', pos: 2, add: 'green ' }],
  });
  expect(edited).toMatchObject({
    english: 'A green tree.',
    translation: 'A tree.',
    source: change.add,
    original: change.add,
  });
  await run('writer', { ...translate, seq: 3 });
  expect(ai).toHaveBeenCalledTimes(1);
});
it('expires only old history chunks and leaves saved writing untouched', async () => {
  const { create, rows, db } = setup();
  create('teacher_workspace', 'old', { kind: 'studio-edits:2000-01-01:000000000000' });
  create('teacher_workspace', 'live', { kind: 'studio-edits:2099-01-01:000000000000' });
  create('teacher_workspace', 'draft', { kind: 'studio-draft:abc' });
  await expireStudioHistory(db, 'db');
  expect(rows.has('teacher_workspace:old')).toBe(false);
  expect(rows.has('teacher_workspace:live')).toBe(true);
  expect(rows.has('teacher_workspace:draft')).toBe(true);
});
