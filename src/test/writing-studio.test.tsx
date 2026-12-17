import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { WritingStudio } from '@/components/writing/WritingStudio';
import { apply, difference, DraftQueue, resume, type Edit, type Assignment } from '@/components/writing/studio';
import { timeline } from '@/components/writing/DraftReplay';
import { wordFile, pdfFile } from '@/components/writing/studio-export';

const mocks = vi.hoisted(() => ({ request: vi.fn(), get: vi.fn(), put: vi.fn(), teacher: false }));
vi.mock('@/services/learning-content.service', () => ({ executeLearningContent: mocks.request }));
vi.mock('@/db/schema', () => ({ db: { app_metadata: { get: mocks.get, put: mocks.put } } }));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { $id: mocks.teacher ? 'teacher' : 'me', name: 'Student' }, isTeacher: mocks.teacher }),
}));
const task: Assignment = {
  title: 'Library hours',
  classId: 'group',
  instructions: 'Argue for a change.',
  due: '',
  words: '',
  version: 1,
  id: 'essay',
  translate: true,
  paste: true,
};
const empty = { shared: true, original: '', english: '', translation: '', source: '', seq: 0, updated: '' };
const fixture = () => ({ book: { task, draft: { ...empty } }, pending: [] as Edit[] });
function show() {
  render(
    <MemoryRouter>
      <WritingStudio />
    </MemoryRouter>,
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.teacher = false;
  mocks.get.mockResolvedValue(undefined);
  mocks.put.mockResolvedValue(undefined);
  let draft = { ...empty };
  const changes: Edit[] = [];
  mocks.request.mockImplementation(async (b) => {
    if (b.action === 'studioLibrary')
      return { classes: [{ id: 'group', name: 'Class' }], assignments: [task], teacher: mocks.teacher };
    if (b.action === 'studioOpen') return { task, draft: { ...draft } };
    if (b.action === 'studioShare') draft.shared = b.shared;
    if (b.action === 'studioHistory') return { changes, before: 0 };
    if (b.action === 'studioSave') {
      expect(b.seq).toBe(draft.seq);
      expect(b.shared).toBe(draft.shared);
      for (const e of b.changes as Edit[]) {
        draft[e.field] = apply(draft[e.field], e);
        draft.seq++;
        changes.push(e);
      }
    }
    if (b.action === 'studioTranslate') {
      draft = { ...draft, seq: draft.seq + 1, english: 'Hello', translation: 'Hello', source: draft.original };
    }
    return { ...draft };
  });
});
afterEach(cleanup);

it('lets a student opt out before typing, replay a pasted edit and translate privately', async () => {
  show();
  fireEvent.click(await screen.findByText('Library hours'));
  await screen.findByText('Shared with your teacher');
  fireEvent.click(screen.getByText('Turn off sharing'));
  expect(screen.getByRole('dialog')).toHaveTextContent('AI use');
  fireEvent.click(screen.getByText('Make private'));
  await screen.findByText('Private draft');
  const input = screen.getByLabelText('Original draft text') as HTMLTextAreaElement;
  fireEvent.paste(input);
  fireEvent.input(input, { target: { value: '你好' }, inputType: 'insertFromPaste' });
  fireEvent.click(screen.getByText('My history'));
  await screen.findByText(/Largest paste/);
  expect(mocks.request).toHaveBeenCalledWith(
    expect.objectContaining({
      action: 'studioSave',
      student: 'me',
      shared: false,
      changes: [expect.objectContaining({ add: '你好', kind: 'paste' })],
    }),
  );
  fireEvent.click(screen.getByLabelText('Previous edit'));
  expect(screen.getByLabelText('Edit position')).toHaveValue('0');
  fireEvent.click(screen.getByText('Original draft'));
  fireEvent.click(screen.getByText('Translate to English'));
  fireEvent.click(screen.getByText('Translate now'));
  expect(await screen.findByLabelText('Revised English text')).toHaveValue('Hello');
  expect(mocks.request).toHaveBeenCalledWith(
    expect.objectContaining({ action: 'studioTranslate', seq: 1, shared: false }),
  );
  fireEvent.click(screen.getByText('Faithful translation'));
  expect(screen.getByLabelText('Faithful translation text')).toHaveAttribute('readonly');
  fireEvent.click(screen.getByText('Share with teacher'));
  fireEvent.click(screen.getByText('Share draft and history'));
  await screen.findByText('Shared with your teacher');
  expect(screen.getByText('Export as PDF')).toBeEnabled();
  expect(screen.getByText('Export as Word Doc')).toBeEnabled();
  expect(screen.getByText('Copy Text')).toBeEnabled();
});

it('creates a class assignment with translation enabled by default and lets the teacher disable it', async () => {
  mocks.teacher = true;
  mocks.request.mockImplementation(async (b) => {
    if (b.action === 'studioLibrary')
      return { teacher: true, classes: [{ id: 'group', name: 'Class' }], assignments: [] };
    if (b.action === 'studioAssign') return { ...b, id: 'new' };
    if (b.action === 'studioReport') return { roster: [{ name: 'Student', id: 's' }] };
  });
  show();
  fireEvent.click(await screen.findByText('+ New assignment'));
  fireEvent.change(screen.getByLabelText('Class'), { target: { value: 'group' } });
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Test' } });
  fireEvent.change(screen.getByLabelText('Instructions'), { target: { value: 'Instructions here' } });
  const toggle = screen.getByLabelText('Allow Faithful Translation to English');
  expect(toggle).toBeChecked();
  fireEvent.click(toggle);
  fireEvent.click(screen.getByText('Assign to class'));
  await screen.findByText('No shared draft');
  expect(mocks.request).toHaveBeenCalledWith(
    expect.objectContaining({
      action: 'studioAssign',
      classId: 'group',
      title: 'Test',
      translate: false,
      paste: true,
    }),
  );
});

it('retries the original batch after network failure and includes new edits without duplication', async () => {
  const q = new DraftQueue('me', fixture());
  q.edit(difference('', 'a', 'original', 'type'));
  mocks.request.mockRejectedValueOnce(Error('Offline'));
  await q.flush();
  expect(q.error).toBe('Offline');
  const batch = mocks.request.mock.calls[0][0].batch;
  q.edit(difference('a', 'ab', 'original', 'type'));
  await q.flush();
  expect(mocks.request.mock.calls[1][0].batch).toBe(batch);
  expect(q.draft.original).toBe('ab');
  expect(q.draft.seq).toBe(2);
  expect(q.state.pending).toHaveLength(0);
  expect(mocks.put).toHaveBeenCalledWith(expect.objectContaining({ key: 'studio:v1:me:group:essay' }));
});

it('recovers acknowledged batches and protects offline writing on divergent copies or privacy changes', () => {
  const local = { ...fixture(), batch: 'a', count: 1, pending: [difference('', 'x', 'original', 'type')] };
  local.book.draft.original = 'x';
  const remote = { task, draft: { ...empty, lastBatch: 'a', seq: 1, original: 'x' } };
  expect(resume(remote, local).state.pending).toHaveLength(0);
  const edited = { ...fixture(), pending: [difference('', 'x', 'original', 'paste')] };
  expect(resume(remote, edited).conflict).toBe(remote);
  expect(resume({ task, draft: { ...empty, shared: false } }, edited).conflict).toBeDefined();
});
it('round trips multilingual insertions, undo and replacements and tracks surviving pasted characters', () => {
  const edits: Edit[] = [];
  let text = '';
  for (const [next, kind] of [
    ['我', 'composition'],
    ['我我', 'paste'],
    ['我我!', 'type'],
    ['我!', 'delete'],
    ['我!🌳', 'undo'],
  ] as const) {
    const e = difference(text, next, 'original', kind, kind === 'paste' ? 1 : next.length);
    expect(apply(text, e)).toBe(next);
    expect(apply(next, e, true)).toBe(text);
    edits.push(e);
    text = next;
  }
  const t = timeline(text, edits, true);
  expect(t.at(0).text).toBe('');
  expect(t.at(2).marks).toBe('10');
  expect(t.at(5).text).toBe(text);
});
it('builds a multi-page PDF and an escaped Unicode Word document with only the chosen text', async () => {
  const doc = await JSZip.loadAsync(await wordFile('Title', 'Writer', 'A < B & C\n我觉得'));
  const xml = await doc.file('word/document.xml')!.async('string');
  expect(xml).toContain('A &lt; B &amp; C');
  expect(xml).toContain('我觉得');
  const pdf = await PDFDocument.load(await pdfFile('Assignment', 'Writer', 'An English paragraph.\n'.repeat(80)));
  expect(pdf.getPageCount()).toBeGreaterThan(1);
  expect(pdf.getTitle()).toBe('Assignment');
});
