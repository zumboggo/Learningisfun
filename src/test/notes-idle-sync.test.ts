import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NotesStore } from '@/features/notes/store';
import { packet, partsFor } from '@/features/notes/attachments';
import type { Block, Operation } from '@/features/notes/model';

const server = vi.hoisted(() => ({ rows: [] as Operation[], cursor: '', polls: 0 }));
vi.mock('@/lib/appwrite', () => ({ functions: {
  createExecution: async (_id: string, body: string) => {
    const request = JSON.parse(body);
    if (request.action === 'list') server.polls++;
    const reply = request.action === 'append'
      ? { accepted: request.operations.map((op: Operation) => op.id) }
      : { operations: server.rows, cursor: server.cursor, more: false };
    return { responseStatusCode: 200, responseBody: JSON.stringify(reply) };
  },
} }));

const block: Block = { id: 'paragraph', date: '2026-12-01', text: 'Draft', order: 1,
  style: 'paragraph', createdAt: '2026-12-01' };
function record(i: number, text = 'Entry ' + i): Operation {
  return { id: 'op-' + i, entity: 'block-' + i, kind: 'block', stamp: String(i).padStart(16, '0') + ':test',
    patch: { date: block.date, text, order: i, style: block.style, createdAt: block.createdAt } };
}
const stores: NotesStore[] = [];
function create(id: string = crypto.randomUUID()) {
  const store = new NotesStore(id);
  stores.push(store);
  return store;
}
async function open(store: NotesStore) {
  await store.init();
  while (store.busy) await new Promise(resolve => setTimeout(resolve, 1));
  expect(store.status).toMatch(/^Saved/);
  return store;
}
beforeEach(() => { server.rows = []; server.cursor = ''; server.polls = 0; });
afterEach(() => {
  for (const store of stores.splice(0)) store.close();
  vi.restoreAllMocks();
});

it('reads and builds once at startup, then polls without replay, task scans, renders or broadcasts', async () => {
  const store = create();
  await store.db.operations.bulkAdd(Array.from({ length: 1000 }, (_, i) => ({ ...record(i), pending: 0 })));
  const replay = vi.spyOn(store, 'rebuild');
  const read = vi.spyOn(store.db.operations, 'toArray');
  await open(store);
  expect(store.notebook.blocks).toHaveLength(1000);
  const initial = store.notebook;
  const reconcile = vi.spyOn(store, 'reconcileTask');
  const notify = vi.fn(), broadcast = vi.fn();
  store.subscribe(notify);
  if (store.channel) vi.spyOn(store.channel, 'postMessage').mockImplementation(broadcast);
  for (let i = 0; i < 3; i++) await store.sync();
  expect(server.polls).toBe(4);
  expect(read).toHaveBeenCalledTimes(1);
  expect(replay).toHaveBeenCalledTimes(1);
  expect(store.notebook).toBe(initial);
  expect(reconcile).not.toHaveBeenCalled();
  expect(notify).not.toHaveBeenCalled();
  expect(broadcast).not.toHaveBeenCalled();
});
it('replays a new remote record once and ignores cursor-only updates, echoes and upload acknowledgments', async () => {
  const store = await open(create());
  const replay = vi.spyOn(store, 'rebuild');
  server.rows = [record(1)];
  server.cursor = 'first';
  await store.sync();
  expect(store.notebook.blocks[0].text).toBe('Entry 1');
  server.cursor = 'second';
  await store.sync();
  expect(store.cursor).toBe('second');
  expect(replay).toHaveBeenCalledTimes(1);
  await store.change('settings', 'preferences', { defaultBoardId: 'board' });
  server.rows = [...store.operations];
  replay.mockClear();
  await store.sync();
  expect(store.status).toBe('Saved');
  expect(replay).not.toHaveBeenCalled();
});
it('sees same-size draft edits and promotions even when other-tab notifications are lost', async () => {
  const writer = await open(create());
  const reader = await open(create(writer.userId));
  writer.channel?.close();
  writer.channel = undefined;
  const page = await writer.newPage();
  await writer.setPageTitle(page, 'First title');
  await writer.saveBlock(block);
  await reader.reload();
  expect(reader.notebook.pages[0].title).toBe('First title');
  const read = vi.spyOn(reader.db.operations, 'toArray');
  await writer.setPageTitle(page, 'Second title');
  await writer.saveBlock({ ...block, text: 'Second draft' }, block.text);
  await reader.reload();
  expect(reader.notebook.pages[0].title).toBe('Second title');
  expect(reader.notebook.blocks[0].text).toBe('Second draft');
  expect(read).not.toHaveBeenCalled();
  await writer.sync();
  await reader.sync();
  expect(read).toHaveBeenCalledTimes(1);
  expect(reader.drafts).toHaveLength(0);
  expect(reader.notebook.pages[0].title).toBe('Second title');
  expect(reader.notebook.blocks[0].text).toBe('Second draft');
  await writer.setPageTitle(page, 'Only the title changed');
  await reader.sync();
  expect(reader.notebook.pages[0].title).toBe('Only the title changed');
  expect(await reader.db.metadata.where('key').startsWith('page-draft:').count()).toBe(0);
});
it('refreshes incoming files without rebuilding the notebook', async () => {
  const store = await open(create());
  const initial = store.notebook;
  const revision = store.fileRevision;
  server.rows = [packet(partsFor('a'.repeat(64), new Uint8Array([1]))[0])];
  await store.sync();
  expect(await store.db.fileParts.count()).toBe(1);
  expect(store.fileRevision).toBeGreaterThan(revision);
  expect(store.notebook).toBe(initial);
});
it('still repairs an interrupted task link on first sync', async () => {
  const store = create();
  await store.db.operations.add({ ...record(1, 'Call home #Todo'), pending: 0 });
  await open(store);
  expect(store.notebook.tasks).toMatchObject([{ text: 'Call home', blockId: 'block-1' }]);
  await store.sync();
  expect(store.notebook.tasks).toHaveLength(1);
});
