import 'fake-indexeddb/auto';
import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NotesStore } from '@/features/notes/store';
import { encodeSnapshot, snapshotKey, snapshotMinimum } from '@/features/notes/snapshot';
import { materialize, type Block, type Operation } from '@/features/notes/model';
import { layoutRecord } from '@/features/notes/outline';
import { pageId, pageRecord, partId } from '@/features/notes/pages';

vi.mock('@/lib/appwrite', () => ({ functions: {} }));
const stores: NotesStore[] = [];
const day = '2026-12-31';
const stamp = (n: number) => String(1800000000000 + n).padStart(16, '0') + ':example';
function record(i: number): Operation {
  return { id: 'op-' + i, entity: 'block-' + i, kind: 'block', stamp: stamp(i),
    patch: { text: 'Text ' + i, date: day, order: i, style: 'paragraph', createdAt: day } };
}
function create(userId: string = crypto.randomUUID()) {
  const store = new NotesStore(userId);
  stores.push(store);
  return store;
}
async function open(store: NotesStore) {
  await store.init();
  while (store.busy) await new Promise(resolve => setTimeout(resolve, 1));
  expect(store.status).toBe('Offline—saved on this device');
}
async function seed(store: NotesStore, count = snapshotMinimum) {
  const page = pageId();
  const records = Array.from({ length: count - 3 }, (_, i) => record(i));
  records.push(pageRecord(page, { title: 'Recipe', createdAt: day }, stamp(count - 3)),
    pageRecord(partId(page), { ...record(4).patch, text: 'Ingredients' }, stamp(count - 2)),
    layoutRecord('block-1', { folded: true, toggle: true }, stamp(count - 1)));
  await store.db.operations.bulkAdd(records.map(op => ({ ...op, pending: 0 })));
  return { records, page };
}
async function cached(store: NotesStore, owner = store.userId) {
  const { records, page } = await seed(store);
  const book = materialize(records);
  const value = await encodeSnapshot(owner, records.length, 1800000001000, book);
  if (!value) throw Error('Could not create test snapshot');
  await store.db.metadata.put({ key: snapshotKey, value });
  return { book, page, records, value };
}
beforeEach(() => {
  if (!crypto.subtle) Object.defineProperty(crypto, 'subtle', { value: webcrypto.subtle, configurable: true });
  vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
});
afterEach(() => {
  for (const store of stores.splice(0)) if (store.active) store.close();
  vi.restoreAllMocks();
});

it('writes a disposable snapshot after a quiet interval and opens it without a journal read or rebuild', async () => {
  const first = create();
  await seed(first);
  await open(first);
  await vi.waitFor(async () => {
    expect(await first.db.metadata.get(snapshotKey)).toBeDefined();
  }, { timeout: 5000 });
  first.close();
  const next = create(first.userId);
  const read = vi.spyOn(next.db.operations, 'toArray');
  const replay = vi.spyOn(next, 'rebuild');
  await open(next);
  await next.reload();
  await next.sync();
  expect(next.notebook).toEqual(first.notebook);
  expect(next.notebook.layout.get('block-1')?.folded).toBe(true);
  expect(read).not.toHaveBeenCalled();
  expect(replay).not.toHaveBeenCalled();
  await next.prepareHistory();
  expect(next.operations).toHaveLength(snapshotMinimum);
  expect(read).toHaveBeenCalledTimes(1);
  expect(replay).not.toHaveBeenCalled();
}, 10000);

it('loads the full journal once before editing and preserves both daily writing and Pages', async () => {
  const store = create();
  const { page } = await cached(store);
  const read = vi.spyOn(store.db.operations, 'toArray');
  await open(store);
  const first = store.notebook.blocks[0];
  await store.saveBlock({ ...first, text: 'New first line' }, first.text);
  await store.setPageTitle(page, 'New title');
  expect(read).toHaveBeenCalledTimes(1);
  await store.sync();
  expect(store.operations).toHaveLength(snapshotMinimum + 2);
  const next = create(store.userId);
  await open(next);
  expect(next.notebook.blocks.find(b => b.id === first.id)?.text).toBe('New first line');
  expect(next.notebook.pages[0].title).toBe('New title');
  expect(next.notebook.pageBlocks[0].text).toBe('Ingredients');
});

it.each(['corrupt', 'wrong account', 'newer journal', 'daily draft', 'page draft'])(
  'replays the original journal when a snapshot cannot be used (%s)', async reason => {
    const store = create();
    const { page, value } = await cached(store, reason === 'wrong account' ? 'another-owner' : store.userId);
    const read = vi.spyOn(store.db.operations, 'toArray');
    if (reason === 'corrupt') await store.db.metadata.put({ key: snapshotKey, value: value.replace('Recipe', 'Damage') });
    if (reason === 'newer journal') await store.db.operations.add({ ...record(900), pending: 1 });
    if (reason === 'daily draft') {
      const block: Block = { id: 'new', date: day, style: 'paragraph', order: 0, text: 'Recovered', createdAt: day };
      await store.db.drafts.put({ id: 'draft', block, stamp: stamp(900), baseText: '' });
    }
    if (reason === 'page draft') {
      const title = pageRecord(page, { title: 'Recovered page' }, stamp(900));
      await store.db.metadata.put({ key: 'page-draft:test', value: JSON.stringify(title) });
    }
    await open(store);
    expect(read).toHaveBeenCalled();
    expect(store.notebook.pages[0].title).toBe(reason === 'page draft' ? 'Recovered page' : 'Recipe');
    if (reason === 'newer journal') expect(store.notebook.blocks.some(b => b.id === 'block-900')).toBe(true);
    if (reason === 'daily draft') expect(store.notebook.blocks.some(b => b.text === 'Recovered')).toBe(true);
  });

it('sees another tab append to the journal after a cache hit, even if a broadcast was missed', async () => {
  const store = create();
  await cached(store);
  await open(store);
  const read = vi.spyOn(store.db.operations, 'toArray');
  const other = create(store.userId);
  await other.db.operations.add({ ...record(999), pending: 1 });
  await store.sync();
  expect(store.notebook.blocks.some(b => b.id === 'block-999')).toBe(true);
  expect(read).toHaveBeenCalledTimes(1);
  expect(store.operations).toHaveLength(snapshotMinimum + 1);
});

// Time the same open path in both modes. Only deterministic work counts are
// pass/fail criteria, since shared CI runner speed varies considerably.
it('compares repeated openings of a 10,000-operation notebook', async () => {
  const source = create();
  const { records } = await seed(source, 10000);
  const value = await encodeSnapshot(source.userId, records.length, 1800000010000, materialize(records));
  if (!value) throw Error('Missing benchmark snapshot');
  const cold: number[] = [], warm: number[] = [];
  for (let i = 0; i < 6; i++) {
    for (const cached of i % 2 ? [true, false] : [false, true]) {
      if (cached) await source.db.metadata.put({ key: snapshotKey, value });
      else await source.db.metadata.delete(snapshotKey);
      const store = create(source.userId);
      const read = vi.spyOn(store.db.operations, 'toArray');
      const start = performance.now();
      await store.init();
      const duration = performance.now() - start;
      while (store.busy) await new Promise(resolve => setTimeout(resolve, 1));
      expect(store.notebook.blocks).toHaveLength(9997);
      expect(read).toHaveBeenCalledTimes(cached ? 0 : 1);
      if (i) (cached ? warm : cold).push(duration);
      store.close();
    }
  }
  const median = (values: number[]) => values.sort((a, b) => a - b)[2].toFixed(1);
  console.info('Notes open, 10000 operations, synthetic medians (ms): journal=' + median(cold) + ', snapshot=' + median(warm));
}, 60000);
