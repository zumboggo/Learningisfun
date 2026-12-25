import { expect, it, vi } from 'vitest';
import { landingPage, lastPageKey } from '@/utils/last-page';
import { materialize, noteDay, NOTES_OWNER_ID, type Block } from '@/features/notes/model';
import { notebookIndex } from '@/features/notes/notebook-index';
import { pageId, pageRecord, partId } from '@/features/notes/pages';

it('opens the current Day for the private owner even after a visit to an older date', () => {
  const key = lastPageKey(NOTES_OWNER_ID);
  localStorage.setItem(key, '/notes?date=2025-11-01&view=pages');
  try {
    for (const role of ['teacher', 'admin']) {
      expect(landingPage({ $id: NOTES_OWNER_ID, role })).toBe('/notes');
      expect(landingPage({ $id: 'other', role })).toBe('/brainstorming');
    }
    expect(noteDay(new Date('2026-12-31T15:59:59Z'))).toBe('2026-12-31');
    expect(noteDay(new Date('2026-12-31T16:00:00Z'))).toBe('2027-01-01');
  } finally {
    localStorage.removeItem(key);
  }
});

it('keeps a learner’s last page and the dashboard fallback', () => {
  const learner = { $id: 'student', role: 'student' };
  const key = lastPageKey(learner.$id);
  expect(landingPage(learner)).toBe('/dashboard');
  localStorage.setItem(key, '/texts/example?section=2');
  try {
    expect(landingPage(learner)).toBe('/texts/example?section=2');
  } finally {
    localStorage.removeItem(key);
  }
});

it('builds the daily calendar without scanning Page bodies and still finds their tags on demand', () => {
  const id = pageId();
  const date = '2026-12-25';
  const paragraph = { text: 'An entry #Family', style: 'paragraph' as const, order: 1, date, createdAt: date };
  const book = materialize([
    pageRecord(id, { title: 'Recipe', createdAt: date }, '0001798100000000:test'),
    pageRecord(partId(id), paragraph, '0001798100000001:test'),
    pageRecord(pageId(), { title: 'Old', tags: ['hidden'], archived: true, createdAt: date }, '0001798100000002:test'),
  ]);
  const daily: Block = { ...paragraph, id: 'today', text: '#Today' };
  book.blocks = [daily, { ...daily, id: 'removed', date: '2026-12-24', deleted: true, text: '#Deleted' }];
  const readPages = vi.fn(() => book.pageBlocks);
  const index = notebookIndex({ ...book, get pageBlocks() { return readPages(); } });
  expect([...index.dates]).toEqual([date]);
  expect(readPages).not.toHaveBeenCalled();
  expect(index.tags()).toEqual(['family', 'today']);
  expect(index.activePages()).toHaveLength(1);
  expect(index.pages()).toHaveLength(2);
  expect(readPages).toHaveBeenCalledTimes(1);

  const changed = notebookIndex({ ...book, blocks: [{ ...daily, text: '#Updated' }] });
  expect(changed.tags()).toEqual(['family', 'updated']);
});
