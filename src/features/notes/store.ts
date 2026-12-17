import { continues, linkInBackup, genericType, normalize, ownerPage, pageId, pageMarkdown, pageRecord, partId, type Page, type PageLabel, type PagePatch } from './pages';
import { pageRef, planningTodo, splitText } from './writing';
import Dexie, { type Table } from 'dexie';
import { functions } from '@/lib/appwrite';
import { materialize, noteDay, taskText, validateBackup, type Block, type Notebook, type NoteKind, type NoteTask, type Operation } from './model';
interface Stored extends Operation { pending: number }
interface Draft { id:string; block:Block; baseText:string; stamp:string }
class NotesDatabase extends Dexie {
 operations!: Table<Stored, string>;
 drafts!: Table<Draft,string>;
 metadata!: Table<{ key: string; value: string }, string>;
 constructor(userId: string) { super('lif-private-notes-' + userId); this.version(1).stores({ operations: 'id,pending', metadata: 'key', drafts:'id' }); }
}
export async function notesRequest(action: string, extra = {}) {
 const result = await functions.createExecution('private-notes', JSON.stringify({ action, ...extra }));
 const data = JSON.parse(result.responseBody || '{}');
 if (result.responseStatusCode >= 400 || result.status === 'failed' || data.error) throw Object.assign(Error(data.error || 'Notes request failed'), { code: result.responseStatusCode });
 return data;
}
export class NotesStore {
 db: NotesDatabase; drafts:Draft[]=[]; operations: Operation[] = []; notebook: Notebook = materialize([]);
 status = 'Loading…'; listeners = new Set<() => void>(); active = true; busy = false; timer?: ReturnType<typeof setTimeout>; clock = Date.now(); cursor = '';
 device = crypto.randomUUID(); channel?: BroadcastChannel; private queue = Promise.resolve();
 userId: string;
 constructor(userId: string) { this.userId=userId; this.db = new NotesDatabase(userId); }
 emit() { if (this.active) this.listeners.forEach(fn => fn()); }
 subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; };
 private pageDrafts = new Map<string, Operation>();
 private async loadPageDrafts() {
  const rows = await this.db.metadata.where('key').startsWith('page-draft:').toArray();
  this.pageDrafts = new Map(rows.map(row => [row.key, JSON.parse(row.value) as Operation]));
 }
 private nextStamp() {
  this.clock = Math.max(Date.now(), this.clock + 1);
  return String(this.clock).padStart(16, '0') + ':' + this.device;
 }
 private pageWrite(action: () => Promise<void>) {
  if (!this.active) return Promise.reject(Error('Notes account changed.'));
  const pending = this.queue.then(async () => {
   try {
    await action();
   } catch (error) {
    if (error instanceof RangeError) throw error;
    this.status = 'Could not save Page. Keep this tab open and copy your writing.';
    this.emit();
    throw error;
   }
   this.rebuild();
   this.status = navigator.onLine ? 'Saved on this device · syncing…' : 'Offline—saved on this device';
   this.emit();
   this.channel?.postMessage('changed');
   clearTimeout(this.timer);
   if (this.active) this.timer = setTimeout(() => void this.sync(), 900);
  });
  this.queue = pending.catch(() => {});
  return pending;
 }
 private async appendRecords(records: Operation[]) {
  await this.db.transaction('rw',this.db.operations,async () => {
   await this.db.operations.bulkAdd(records.map(op => ({ ...op, pending: 1 })));
  });
  this.operations.push(...records);
 }
 // A single durable draft per field or paragraph keeps keystrokes out of history.
 // Titles are independent of pin and type changes made on another device.
 private draftPage(id: string, delta: PagePatch, baseText?: string) {
  return this.pageWrite(async () => {
   const key = 'page-draft:' + this.device + ':' + id;
   const op = await this.db.transaction('rw', this.db.metadata, async () => {
    const previous = await this.db.metadata.get(key);
    const before = previous ? JSON.parse(previous.value) as Operation : undefined;
    const next = pageRecord(id, delta, this.nextStamp(), before?.baseText ?? baseText);
    await this.db.metadata.put({ key, value: JSON.stringify(next) });
    return next;
   });
   this.pageDrafts.set(key, op);
  });
 }
 private async promoteDrafts() {
  return this.db.transaction('rw', this.db.metadata, this.db.operations, this.db.drafts, async () => {
   const pending = this.db.metadata.where('key').startsWith('page-draft:');
   const [pages, daily] = await Promise.all([pending.toArray(), this.db.drafts.toArray()]);
   const records: Operation[] = pages.map(d => JSON.parse(d.value));
   for (const draft of daily) records.push(this.blockRecord(draft.block, draft.baseText, draft.stamp));
   if (records.length) {
    await this.db.operations.bulkAdd(records.map(op => ({ ...op, pending:1 })));
    await pending.delete();
    await this.db.drafts.bulkDelete(daily.map(d => d.id));
   }
   return daily;
  });
 }
 async newPage(source?: Page, initialType = genericType, collection = '') {
  const id = pageId();
  await this.pageWrite(async () => {
   const createdAt = new Date().toISOString();
   const header: PagePatch = { title: source ? (source.title || 'Untitled page') + ' (copy)' : '',
    typeId: source?.typeId ?? initialType, collections: source?.collections ?? (collection ? [collection] : []),
    tags: source?.tags ?? [], createdAt };
   if (header.title) header.title = header.title.slice(0, 300);
   const records = [pageRecord(id, header, this.nextStamp())];
   if (source) {
    for (const block of this.notebook.pageBlocks) {
     if (block.deleted || ownerPage(block.id) !== source.id) continue;
     const { id: _id, ...delta } = block;
     records.push(pageRecord(partId(id,continues(block.id)), { ...delta, createdAt }, this.nextStamp()));
    }
   }
   await this.appendRecords(records);
  });
  return id;
 }
 setPageTitle(id: string, title: string) { return this.draftPage(id, { title }); }
 setPage(id: string, delta: PagePatch) {
  return this.pageWrite(() => this.appendRecords([pageRecord(id, delta, this.nextStamp())]));
 }
 savePageLabel(label: PageLabel) {
  const { id, name, icon } = label;
  return this.pageWrite(async () => {
   if (this.notebook.labels.some(l => l.id !== id && l.id.split('-')[0] === id.split('-')[0] && normalize(l.name) === normalize(name))) {
    throw new RangeError('That name is already in use.');
   }
   await this.appendRecords([pageRecord(id, { name: name.trim(), icon: icon.trim() }, this.nextStamp())]);
  });
 }
 async reorderBlocks(a: Block, b: Block) {
  if (ownerPage(a.id)) {
   await this.pageWrite(async () => {
    if (ownerPage(a.id) !== ownerPage(b.id)) throw Error('Choose paragraphs on the same page.');
    await this.appendRecords([pageRecord(a.id, { order: b.order }, this.nextStamp()),
      pageRecord(b.id, { order: a.order }, this.nextStamp())]);
   });
  } else {
   await this.change('block', a.id, { order: b.order });
   await this.change('block', b.id, { order: a.order });
  }
 }
 async init() {
  this.operations = (await this.db.operations.toArray()).map(({pending: _pending, ...op}) => op); this.cursor = (await this.db.metadata.get('cursor'))?.value || '';
  this.drafts=await this.db.drafts.toArray(); await this.loadPageDrafts(); this.rebuild(); this.status = navigator.onLine ? 'Saved on this device · syncing…' : 'Offline—saved on this device'; this.emit();
  if (typeof BroadcastChannel !== 'undefined') { this.channel = new BroadcastChannel('lif-notes-' + this.userId); this.channel.onmessage = () => { void this.reload(); }; }
  void this.sync(); return this;
 }
 async reload() { if (!this.active) return; this.operations = (await this.db.operations.toArray()).map(({pending: _pending,...op}) => op); this.drafts=await this.db.drafts.toArray(); await this.loadPageDrafts(); this.rebuild(); this.emit(); }
 rebuild() { this.notebook = materialize([...this.operations,...this.pageDrafts.values(),...this.drafts.map(d=>{const {id,...patch}=d.block;return {id:d.id,entity:id,kind:'block' as const,patch,baseText:d.baseText,stamp:'9999999999999999:'+d.stamp};})]); this.notebook.conflicts=this.notebook.conflicts.filter(c=>this.operations.some(op=>op.id===c.id)); for (const op of [...this.operations,...this.pageDrafts.values()]) this.clock = Math.max(this.clock, Number(op.stamp.split(':')[0])); }
 async change(kind: NoteKind, entity: string, patch: Operation['patch'], baseText?: string) {
  const op: Operation = { id: crypto.randomUUID(), entity, kind, patch, stamp: String(this.clock = Math.max(Date.now(), this.clock + 1)).padStart(16,'0') + ':' + this.device, ...(baseText !== undefined ? { baseText } : {}) };
  if(new TextEncoder().encode(JSON.stringify(op)).length>120000)throw Error('This block is too long to sync. Split it into smaller blocks.');
  const run = this.queue.then(async () => {
   if (!this.active) throw Error('Notes account changed.');
   this.status = 'Saving…'; this.emit();
   try { await this.db.operations.add({ ...op, pending: 1 }); } catch { this.status = 'Could not save on this device. Keep this page open and copy your writing.'; this.emit(); throw Error(this.status); }
   this.operations.push(op); this.rebuild(); this.status = navigator.onLine ? 'Saved on this device · syncing…' : 'Offline—saved on this device'; this.emit(); this.channel?.postMessage('changed');
   clearTimeout(this.timer); this.timer = setTimeout(() => void this.sync(), 900);
  });
  this.queue = run.catch(() => {}); await run;
 }
 async saveBlock(block: Block, baseText?: string) {
  if (ownerPage(block.id)) {
   const { id, ...delta } = block;
   return this.draftPage(id, delta, baseText);
  }
  const draftId=this.device+'-'+block.id;
  const run=this.queue.then(async()=>{
   if(!this.active)throw Error('Notes account changed.');
   const previous=await this.db.drafts.get(draftId);
   const draft:Draft={id:draftId,block,baseText:previous?.baseText??baseText??'',stamp:String(this.clock=Math.max(Date.now(),this.clock+1)).padStart(16,'0')+':'+this.device};
   if(new TextEncoder().encode(JSON.stringify(draft)).length>115000)throw Error('This block is too long. Split it into smaller blocks before saving.');
   await this.db.drafts.put(draft);this.drafts=this.drafts.filter(d=>d.id!==draftId);this.drafts.push(draft);this.rebuild();this.status=navigator.onLine?'Saved on this device · syncing…':'Offline—saved on this device';this.emit();this.channel?.postMessage('changed');
  });
  this.queue=run.catch(()=>{});await run;clearTimeout(this.timer);this.timer=setTimeout(()=>void this.sync(),900);
 }
 async flushDrafts() {
  let daily: Draft[] = [];
  const run = this.queue.then(async () => {
   daily = await this.promoteDrafts();
   await this.reload();
  });
  this.queue = run.catch(() => {});
  await run;
  for (const d of daily) await this.reconcileTask(d.block);
 }
 private blockRecord(block: Block, baseText?: string, stamp=this.nextStamp()): Operation {
  const { id, ...patch } = block;
  if (ownerPage(id)) return pageRecord(id,patch,stamp,baseText);
  const op: Operation = { id:crypto.randomUUID(), entity:id, kind:'block', stamp, patch,
   ...(baseText !== undefined ? {baseText} : {}) };
  if (new TextEncoder().encode(JSON.stringify(op)).length > 120000) throw new RangeError('Split the paragraph before saving.');
  return op;
 }
 private checkSource(source: Block) {
  const list = ownerPage(source.id) ? this.notebook.pageBlocks : this.notebook.blocks;
  const current = list.find(b => b.id === source.id);
  if (current && (current.deleted || current.text !== source.text || current.order !== source.order)) {
   throw new RangeError('This paragraph changed. Check it before trying again.');
  }
 }
 // Paste, slash expansion and conversion each commit in one local transaction.
 // A failed write cannot leave a half-replaced source paragraph.
 async writeParagraphs(blocks: Block[], source?: Block) {
  if (!blocks.length) return;
  if (source) await this.flushDrafts();
  await this.pageWrite(async () => {
   if (source) this.checkSource(source);
   await this.appendRecords(blocks.map(b => this.blockRecord(b,b.id===source?.id ? source.text : undefined)));
  });
  for (const b of blocks) if (!ownerPage(b.id) && planningTodo(b.text)) await this.reconcileTask(b);
 }
 async turnIntoPage(source: Block, title: string, keepOriginal: boolean) {
  const name = title.trim().replace(/[\r\n]+/g,' ');
  if (!name || name.length>300 || !source.text.trim() || pageRef.test(source.text)) throw new RangeError('Choose a title and paragraph.');
  await this.flushDrafts();
  const id = pageId();
  await this.pageWrite(async () => {
   this.checkSource(source);
   const records = [pageRecord(id, { title:name, createdAt:new Date().toISOString() }, this.nextStamp())];
   splitText(source.text).forEach((text, order) => records.push(this.blockRecord({
    id:partId(id,order>0), text, date:source.date, createdAt:source.createdAt, order, style:source.style==='heading'?'heading':'paragraph',
   })));
   const protectedSource = source.style==='writing' || planningTodo(source.text) ||
     this.notebook.tasks.some(t=>t.blockId===source.id && !t.detached && !t.removed);
   if (!keepOriginal && !protectedSource) {
    const ref = '[' + name.replaceAll('#','＃') + '](lif-page:' + id + ')';
    records.push(this.blockRecord({...source,text:ref,style:'paragraph'},source.text));
   }
   await this.appendRecords(records);
  });
  return id;
 }
 async reconcileTask(block: Block) {
  const task = this.notebook.tasks.find(t => t.blockId === block.id);
  const isTodo = !block.deleted && !pageRef.test(block.text) && planningTodo(block.text) && !!taskText(block.text);
  if (task?.detached || task?.removed) return;
  if (!isTodo) { if (task) await this.change('task', task.id, { detached: true }); return; }
  if (!task) await this.change('task', block.id, { blockId: block.id, boardId: this.notebook.settings.defaultBoardId || '', text: taskText(block.text), date: block.date, done: false, order: Date.now(), slot: null });
  else if (task.text !== taskText(block.text) || task.date !== block.date) await this.change('task', task.id, { text: taskText(block.text), date: block.date });
 }
 async setTask(id: string, patch: Partial<NoteTask>) { await this.change('task', id, patch as Operation['patch']); }
 async complete(id: string, done: boolean) { await this.setTask(id, { done, ...(!done ? { archived: false, removed: false } : {}) }); }
 async saveWriting(sessionId: string, text: string, duration: number) {
  const existing = this.notebook.blocks.find(b => b.sessionId === sessionId); if (existing) return existing;
  const date = noteDay(new Date(), this.notebook.settings.timezone);
  const block: Block = { id: sessionId, sessionId, date, text, duration, title: 'Dangerous Writing · ' + new Date().toLocaleTimeString('en-GB', { timeZone: this.notebook.settings.timezone, hour:'2-digit', minute:'2-digit' }), style: 'writing', order: Date.now(), createdAt: new Date().toISOString() };
  await this.saveBlock(block); return block;
 }
 async sync() {
  if (!this.active || this.busy) return;
  this.busy = true;
  try {
   await this.flushDrafts();
   if(!navigator.onLine){this.status='Offline—saved on this device';return;}
   let pending = await this.db.operations.where('pending').equals(1).limit(20).toArray();
   while (pending.length && this.active) {
    const batch: Stored[] = [];
    let bytes = 0;
    for (const item of pending) {
     bytes += new TextEncoder().encode(JSON.stringify(item)).length;
     if (bytes > 800000) break;
     batch.push(item);
    } const { accepted } = await notesRequest('append', { operations: batch.map(({pending: _pending,...op}) => op) });
    if (!Array.isArray(accepted) || !batch.every(op => accepted.includes(op.id))) throw Error('Sync incomplete. Will retry.');
    await this.db.transaction('rw', this.db.operations, async () => { for (const id of accepted) await this.db.operations.update(id, { pending: 0 }); });
    pending = await this.db.operations.where('pending').equals(1).limit(20).toArray();
   }
   let more = true;
   // Re-read cursor because another tab may have advanced it.
   this.cursor = (await this.db.metadata.get('cursor'))?.value || '';
   while (more && this.active) {
    const result = await notesRequest('list', this.cursor ? { cursor: this.cursor } : {});
    await this.db.transaction('rw', this.db.operations, this.db.metadata, async () => {
     for (const op of result.operations as Operation[]) if (!await this.db.operations.get(op.id)) await this.db.operations.put({ ...op, pending: 0 });
     await this.db.metadata.put({ key: 'cursor', value: result.cursor });
    }); this.cursor = result.cursor; more = result.more;
   }
   await this.reload();
   // Complete a task link if the browser closed between saving a block and linking it.
   for (const block of this.notebook.blocks) await this.reconcileTask(block);
   this.status = this.pageDrafts.size || this.drafts.length || await this.db.operations.where('pending').equals(1).count() ? 'Saved on this device · syncing…' : 'Saved';
   this.channel?.postMessage('changed');
  } catch (error) { this.status = 'Saved on this device · ' + (error instanceof Error ? error.message : 'Sync will retry'); }
  finally { this.busy = false; this.emit(); }
 }
 async restore(input: unknown) {
  const operations = validateBackup(input);
  await this.db.transaction('rw', this.db.operations, async () => {
   for (const op of operations) { const existing = await this.db.operations.get(op.id); if (!existing) await this.db.operations.add({ ...op, pending: 1 }); else { const { pending: _pending, ...original } = existing; if (JSON.stringify(original) !== JSON.stringify(op)) throw Error('A backup operation conflicts with existing history. Nothing imported.'); } }
  });
  await this.reload(); this.channel?.postMessage('changed'); void this.sync();
 }
 async export() {
  await this.flushDrafts();
  const { default: JSZip } = await import('jszip'); const zip = new JSZip();
  zip.file('notes-backup.json', JSON.stringify({ version: 1, operations: this.operations }, null, 2));
  const pageFiles = pageMarkdown(this.notebook);
  const targets = new Map(pageFiles.map(file=>[file.id,file]));
  for (const page of pageFiles) zip.file(page.path, page.text);
  const days = new Set(this.notebook.blocks.filter(b => !b.deleted && b.text.trim()).map(b => b.date));
  for (const date of days) zip.file(date + '.md', '# ' + date + '\n\n' + this.notebook.blocks.filter(b => b.date === date && !b.deleted).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id)).map((b,i) => {
   const separator = i && !continues(b.id) ? '\n\n' : '';
   const task = this.notebook.tasks.find(t => t.blockId === b.id && !t.detached && !t.removed);
   if (pageRef.test(b.text)) return separator+linkInBackup(b.text,targets);
   return separator + (b.style === 'heading' ? '## ' : b.style === 'writing' ? '## ' + (b.title || 'Dangerous Writing') + '\n\n' : task ? `- [${task.done ? 'x' : ' '}] ` : '') + b.text;
  }).join(''));
  const blob = await zip.generateAsync({ type:'blob' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'private-notes-' + noteDay() + '.zip'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
 }
 close() { this.active = false; clearTimeout(this.timer); this.channel?.close(); this.listeners.clear(); void this.queue.finally(() => this.db.close()); }
}
