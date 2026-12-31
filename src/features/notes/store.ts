import { layoutRecord } from './outline';
import { planEdit, type OutlineAction } from './outline-edits';
import { downloadBlob } from '@/lib/download-blob';
import { assetPath, attachment, attachmentMarkdown, attachmentText, filePacket, joinFile, packet, prepareFile, unpack, type Attachment, type FilePart } from './attachments';
import { fileInventory, readArchive } from './attachment-backup';
import { continues, linkInBackup, genericType, normalize, ownerPage, pageId, pageMarkdown, pageRecord, partId, type Page, type PageLabel, type PagePatch } from './pages';
import { canSchedule, documentPieces, pageRef, planningTodo, placedBlocks, splitText } from './writing';
import Dexie, { type Table } from 'dexie';
import { notesRequest } from './request';
import { decodeSnapshot, encodeSnapshot, snapshotKey, snapshotMinimum } from './snapshot';
import { materialize, noteDay, taskText, validateBackup, type Block, type Notebook, type NoteKind, type NoteTask, type Operation } from './model';
interface Stored extends Operation { pending: number }
// Delivery state belongs to IndexedDB, never to a backup or a wire operation.
function journalEntry({ id, entity, kind, stamp, patch, baseText }: Stored): Operation {
 const op: Operation = { id, entity, kind, stamp, patch };
 if (baseText !== undefined) op.baseText = baseText;
 return op;
}
interface Draft { id:string; block:Block; baseText:string; stamp:string }
// The server canonicalizes top-level keys. Replaying a local backup over a
// second device must compare the actual operation, independent of key order.
function sameOperation(a:Operation,b:Operation) {
 return a.kind===b.kind && a.entity===b.entity && a.stamp===b.stamp && a.baseText===b.baseText &&
  Object.keys(a.patch).length===Object.keys(b.patch).length &&
  Object.entries(a.patch).every(([key,value])=>b.patch[key]===value);
}
class NotesDatabase extends Dexie {
 operations!: Table<Stored, string>;
 drafts!: Table<Draft,string>;
 metadata!: Table<{ key: string; value: string }, string>;
 fileParts!: Table<FilePart,string>;
 constructor(userId: string) {
  super('lif-private-notes-' + userId);
  this.version(1).stores({ operations:'id,pending', metadata:'key', drafts:'id' });
  this.version(2).stores({ fileParts:'id,pending,hash' }).upgrade(async tx=>{
   // An older app may already have pulled hidden transport records.
   const journal=tx.table<Stored,string>('operations');
   const existing=await journal.filter(filePacket).toArray();
   if(existing.length) {
    await tx.table('fileParts').bulkPut(existing.map(op=>({...unpack(op),pending:op.pending})));
    await journal.bulkDelete(existing.map(op=>op.id));
   }
  });
 }
}
export class NotesStore {
 db: NotesDatabase; drafts:Draft[]=[]; operations: Operation[] = []; notebook: Notebook = materialize([]);
 status = 'Loading…'; listeners = new Set<() => void>(); active = true; busy = false; timer?: ReturnType<typeof setTimeout>; clock = Date.now(); cursor = '';
 device = crypto.randomUUID(); channel?: BroadcastChannel; private queue = Promise.resolve();
 userId: string;
 constructor(userId: string) { this.userId=userId; this.db = new NotesDatabase(userId); }
 emit() { if (this.active) this.listeners.forEach(fn => fn()); }
 subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; };
 fileRevision = 0;
 fileStatus = '';
 async readFile(ref:Attachment) {
  if (!this.active) throw Error('Notes account changed.');
  const parts=await this.db.fileParts.where('hash').equals(ref.hash).toArray();
  const bytes=await joinFile(ref,parts);
  if (!this.active) throw Error('Notes account changed.');
  return bytes;
 }
 private async addMissing(parts:FilePart[]) {
  if(!parts.length)return;
  const unique=[...new Map(parts.map(part=>[part.id,part])).values()];
  // Only verified originals enter this path. Repair damaged pieces without
  // re-queuing intact copies or holding a second full backup in memory.
  for(let start=0;start<unique.length;start+=128){
   const batch=unique.slice(start,start+128);
   const existing=await this.db.fileParts.bulkGet(batch.map(p=>p.id));
   const missing=batch.filter((part,i)=>{
    const prior=existing[i];
    return !prior || prior.hash!==part.hash || prior.index!==part.index ||
     prior.bytes.length!==part.bytes.length || prior.bytes.some((value,n)=>value!==part.bytes[n]);
   });
   if(missing.length)await this.db.fileParts.bulkPut(missing);
  }
 }
 async attachFiles(files:File[], date:string, page='', afterId='') {
  if(!files.length)return [];
  if(files.length>12 || files.reduce((n,f)=>n+f.size,0)>40*1024*1024)throw new RangeError('Choose up to 12 files and 40 MB at a time.');
  const prepared=[];
  for(const file of files)prepared.push(await prepareFile(file));
  const pieces=prepared.map(f=>({style:'paragraph' as const,text:attachmentText(f.ref)}));
  const parts=prepared.flatMap(f=>f.parts);
  let added:Block[]=[];
  await this.pageWrite(async()=>{
   if(page&&!this.notebook.pages.some(p=>p.id===page&&!p.trashed))throw new RangeError('This Page is no longer available.');
   const ordered=(page?this.notebook.pageBlocks:this.notebook.blocks)
    .filter(b=>!b.deleted && (page?ownerPage(b.id)===page:b.date===date))
    .sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
   const anchor=ordered.findIndex(b=>b.id===afterId);
   const after=anchor<0?ordered.at(-1):ordered[anchor];
   const next=anchor<0?undefined:ordered[anchor+1];
   added=placedBlocks(pieces,date,page,after?.order??Date.now(),next?.order);
   const records=added.map(b=>this.blockRecord(b));
   const depth=afterId&&this.notebook.layout.get(afterId)?.depth;
   if(depth)for(const b of added)records.push(layoutRecord(b.id,{depth},this.nextStamp()));
   await this.db.transaction('rw',this.db.operations,this.db.fileParts,async()=>{
    await this.addMissing(parts);
    await this.db.operations.bulkAdd(records.map(op=>({...op,pending:1})));
   });
   this.operations.push(...records);
   this.fileRevision++;
   this.channel?.postMessage('files');
  });
  return added;
 }
 private pageDrafts = new Map<string, Operation>();
 private nextStamp() {
  this.clock = Math.max(Date.now(), this.clock + 1);
  return String(this.clock).padStart(16, '0') + ':' + this.device;
 }
 private pageWrite(action: () => Promise<void>) {
  if (!this.active) return Promise.reject(Error('Notes account changed.'));
  const pending = this.queue.then(async () => {
   try {
    await this.ensureHistory();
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
   const changed = records.length > 0 || this.drafts.length > 0 || this.pageDrafts.size > 0 ||
    await this.db.operations.count() !== this.journalCount;
   return { daily, changed, promoted: records.length > 0 };
  });
 }
 async createPageFromText(title:string, content:string) {
  const id = pageId();
  await this.commitImport([], async () => {
   const createdAt = new Date().toISOString(), date = noteDay();
   const header = pageRecord(id, {title:title.trim(), typeId:genericType, collections:[], tags:[], createdAt}, this.nextStamp());
   const parts = documentPieces(content).map(({continuation, text, style}, i) =>
    pageRecord(partId(id,continuation), {text,style,date,createdAt,order:i+1}, this.nextStamp()));
   return [header,...parts];
  });
  return id;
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
     const { id: sourceId, ...delta } = block;
     const next=partId(id,continues(sourceId));
     records.push(pageRecord(next, { ...delta, createdAt }, this.nextStamp()));
     const meta=this.notebook.layout.get(block.id);
     if(meta)records.push(layoutRecord(next,meta,this.nextStamp()));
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
 async editOutline(source:Block,action:OutlineAction) {
  if(action.type!=='fold'&&action.type!=='foldAll')await this.flushDrafts();
  let focus='';
  await this.pageWrite(async()=>{
   const plan=planEdit(this.notebook,source,action,()=>this.nextStamp());
   if(plan.records.length)await this.appendRecords(plan.records);
   focus=plan.focus;
  });
  return focus;
 }
 async reorderBlocks(source: Block, target: Block, side?: 'before' | 'after') {
  if(source.id!==target.id)await this.editOutline(source,{type:'reorder',target:target.id,side});
 }
 // The journal is append-only. A pending flag, a cursor advance or a replay
 // of an existing ID cannot change its contents. Drafts, however, are mutable.
 private fileCount = 0;
 private needsTaskCheck = true;
 // On a warm open the notebook is ready before we need the raw operations.
 // Only an edit, a content change or an explicit history consumer loads them.
 private cachedCount?: number;
 private get journalCount() { return this.cachedCount ?? this.operations.length; }
 private snapshotTimer?: ReturnType<typeof setTimeout>;
 private scheduleSnapshot() {
  clearTimeout(this.snapshotTimer);
  if (!this.active || !crypto.subtle || this.operations.length < snapshotMinimum ||
      this.drafts.length || this.pageDrafts.size) return;
  this.snapshotTimer = setTimeout(() => { void this.cacheNotebook(); }, 1500);
 }
 private async cacheNotebook() {
  const book = this.notebook;
  const count = this.operations.length;
  if (!this.active || this.cachedCount !== undefined || this.drafts.length ||
      this.pageDrafts.size || count < snapshotMinimum) return;
  try {
   const value = await encodeSnapshot(this.userId, count, this.clock, book);
   if (!value || !this.active || book !== this.notebook) return;
   await this.db.transaction('rw', this.db.operations, this.db.drafts, this.db.metadata, async () => {
    // An edit or another tab may have moved ahead during serialization.
    if (await this.db.operations.count() !== count || await this.db.drafts.count() ||
        await this.db.metadata.where('key').startsWith('page-draft:').count()) return;
    if (this.active && book === this.notebook) await this.db.metadata.put({ key: snapshotKey, value });
   });
  } catch { /* Optional cache. Never fail an edit or sync for this. */ }
 }
 private async ensureHistory() {
  if (this.cachedCount !== undefined) await this.readJournal(false, false, true);
  if (!this.active) throw Error('Notes account changed.');
 }
 // Backups and import previews need the complete, original operations.
 prepareHistory() {
  const run = this.queue.then(() => this.ensureHistory());
  this.queue = run.catch(() => {});
  return run;
 }
 private async readJournal(initial = false, filesChanged = false, needHistory = false): Promise<void> {
  if (!this.active) return;
  const snapshot = await this.db.transaction('r', this.db.operations, this.db.drafts, this.db.metadata, this.db.fileParts, async () => {
   const [count, drafts, rows, cursor, files] = await Promise.all([
    this.db.operations.count(), this.db.drafts.toArray(),
    this.db.metadata.where('key').startsWith('page-draft:').toArray(),
    this.db.metadata.get('cursor'), this.db.fileParts.count(),
   ]);
   const pages = new Map(rows.map(row => [row.key, JSON.parse(row.value) as Operation]));
   const historyChanged = initial || count !== this.journalCount;
   const stamps = new Map(this.drafts.map(d => [d.id, d.stamp]));
   const draftsChanged = drafts.length !== this.drafts.length || pages.size !== this.pageDrafts.size ||
    drafts.some(d => stamps.get(d.id) !== d.stamp) ||
    [...pages].some(([key, op]) => this.pageDrafts.get(key)?.id !== op.id);
   const cached = initial && count >= snapshotMinimum && !drafts.length && !pages.size && crypto.subtle
    ? await this.db.metadata.get(snapshotKey) : undefined;
   const readHistory = historyChanged || (this.cachedCount !== undefined && (needHistory || draftsChanged));
   const history = readHistory && !cached ? await this.db.operations.toArray() : null;
   return { count, cached, history, historyChanged, draftsChanged, drafts, pages, cursor: cursor?.value || '', files };
  });
  if (!this.active) return;
  if (snapshot.cached) {
   const restored = await decodeSnapshot(snapshot.cached.value, this.userId, snapshot.count);
   if (!this.active) return;
   if (!restored) return this.readJournal(false, filesChanged, true);
   this.cachedCount = snapshot.count;
   this.notebook = restored.notebook;
   this.clock = Math.max(this.clock, restored.clock);
  }
  this.cursor = snapshot.cursor;
  const changedFiles = filesChanged || snapshot.files !== this.fileCount;
  this.fileCount = snapshot.files;
  if (changedFiles) this.fileRevision++;
  if (snapshot.history) {
   this.operations = snapshot.history.map(journalEntry);
   this.cachedCount = undefined;
  }
  if (!snapshot.cached && (snapshot.historyChanged || snapshot.draftsChanged)) {
   this.drafts = snapshot.drafts;
   this.pageDrafts = snapshot.pages;
   this.rebuild();
  }
  if (snapshot.historyChanged || snapshot.draftsChanged || changedFiles) this.emit();
 }
 async init() {
  this.status = navigator.onLine ? 'Saved on this device · syncing…' : 'Offline—saved on this device';
  await this.readJournal(true);
  if (!this.active) return this;
  if (typeof BroadcastChannel !== 'undefined') {
   this.channel = new BroadcastChannel('lif-notes-' + this.userId);
   this.channel.onmessage = e => { void this.reload(e.data === 'files'); };
  }
  void this.sync();
  return this;
 }
 // Serialize refreshes with local typing so an older read can't replace a newer draft.
 reload(filesChanged = false) {
  const run = this.queue.then(() => this.readJournal(false, filesChanged));
  this.queue = run.catch(() => {});
  return run;
 }
 rebuild() {
  this.needsTaskCheck = true;
  const draftOps = this.drafts.map(d => {
   const { id, ...patch } = d.block;
   return { id: d.id, entity: id, kind: 'block' as const, patch, baseText: d.baseText, stamp: '9999999999999999:' + d.stamp };
  });
  this.notebook = materialize([...this.operations, ...this.pageDrafts.values(), ...draftOps]);
  this.notebook.conflicts = this.notebook.conflicts.filter(c => this.operations.some(op => op.id === c.id));
  for (const op of [...this.operations, ...this.pageDrafts.values()]) this.clock = Math.max(this.clock, Number(op.stamp.split(':')[0]));
  this.scheduleSnapshot();
 }
 async change(kind: NoteKind, entity: string, patch: Operation['patch'], baseText?: string) {
  const op: Operation = { id: crypto.randomUUID(), entity, kind, patch, stamp: String(this.clock = Math.max(Date.now(), this.clock + 1)).padStart(16,'0') + ':' + this.device, ...(baseText !== undefined ? { baseText } : {}) };
  if(new TextEncoder().encode(JSON.stringify(op)).length>120000)throw Error('This block is too long to sync. Split it into smaller blocks.');
  const run = this.queue.then(async () => {
   await this.ensureHistory();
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
   await this.ensureHistory();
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
   const result = await this.promoteDrafts();
   daily = result.daily;
   if (result.changed) await this.readJournal();
   if (result.promoted && this.active) this.channel?.postMessage('changed');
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
 async writeParagraphs(blocks: Block[], source?: Block, toggle?:boolean) {
  if (!blocks.length) return;
  if (source) await this.flushDrafts();
  await this.pageWrite(async () => {
   if (source) this.checkSource(source);
   const records=blocks.map(b => this.blockRecord(b,b.id===source?.id ? source.text : undefined));
   // Apply slash conversion and removal of its typed token together.
   if(source&&toggle!==undefined&&toggle!==!!this.notebook.layout.get(source.id)?.toggle){
    records.push(layoutRecord(source.id,{toggle,folded:false},this.nextStamp()));
   }
   const depth=source&&this.notebook.layout.get(source.id)?.depth;
   if(depth)for(const b of blocks)if(b.id!==source?.id)records.push(layoutRecord(b.id,{depth},this.nextStamp()));
   await this.appendRecords(records);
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
  // Imported Daily Notes and copied task lines never schedule tasks, even after
  // restoring a backup or replaying the journal on another device.
  if(!canSchedule(block.id))return;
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
  let notify = false;
  const finish = (status: string) => {
   notify = this.status !== status;
   this.status = status;
  };
  try {
   await this.flushDrafts();
   if (!this.active) return;
   if (!navigator.onLine) return finish('Offline—saved on this device');
   let sentParts=0, receivedParts=0, sentText=0;
   const queuedText=await this.db.operations.where('pending').equals(1).count();
   while (this.active) {
    const pending = await this.db.operations.where('pending').equals(1).limit(20).toArray();
    if(!pending.length){
     const pieces=await this.db.fileParts.where('pending').equals(1).limit(24).toArray();
     if(!pieces.length)break;
     const left=await this.db.fileParts.where('pending').equals(1).count();
     this.fileStatus='Syncing attachments · '+Math.floor(100*sentParts/(sentParts+left))+'%';
     this.emit();
     const {accepted}=await notesRequest('append',{operations:pieces.map(packet)});
     if (!this.active) return;
     if(!Array.isArray(accepted)||!pieces.every(p=>accepted.includes(p.id)))throw Error('File sync incomplete. Will retry.');
     await this.db.fileParts.bulkPut(pieces.map(p=>({...p,pending:0})));
     sentParts+=pieces.length;
     if(this.active&&(this.drafts.length||this.pageDrafts.size))await this.flushDrafts();
     continue;
    }
    const batch: Stored[] = [];
    let bytes = 0;
    for (const item of pending) {
     bytes += new TextEncoder().encode(JSON.stringify(item)).length;
     if (bytes > 800000) break;
     batch.push(item);
    } const { accepted } = await notesRequest('append', { operations: batch.map(journalEntry) });
    if (!this.active) return;
    if (!Array.isArray(accepted) || !batch.every(op => accepted.includes(op.id))) throw Error('Sync incomplete. Will retry.');
    await this.db.operations.bulkPut(batch.map(op=>({...op,pending:0})));
    sentText+=batch.length;
    if(queuedText>100&&sentText%100<batch.length){
     this.fileStatus='Syncing Notes · '+Math.min(sentText,queuedText)+' of '+queuedText;
     this.emit();
    }
   }
   let more = true, showedFirstPage = false, receivedText = false;
   if(sentParts)this.fileStatus='Checking synced files…';
   // Re-read cursor because another tab may have advanced it.
   let cursor = (await this.db.metadata.get('cursor'))?.value || '';
   while (more && this.active) {
    const result = await notesRequest('list', cursor ? { cursor } : {});
    if (!this.active) return;
    const files:FilePart[]=[], records:Operation[]=[];
    for (const op of result.operations as Operation[]) {
     if(filePacket(op))files.push(unpack(op)); else records.push(op);
    }
    const empty = !files.length && !records.length && cursor === result.cursor;
    const added = empty ? 0 : await this.db.transaction('rw', this.db.operations, this.db.metadata, this.db.fileParts, async () => {
     if(files.length)await this.db.fileParts.bulkPut(files);
     const known = records.length ? await this.db.operations.bulkGet(records.map(op => op.id)) : [];
     const fresh=records.filter((_,i)=>!known[i]);
     if(fresh.length)await this.db.operations.bulkPut(fresh.map(op=>({...op,pending:0})));
     // Never roll back a newer cursor that another tab saved during the request.
     if (cursor !== result.cursor && ((await this.db.metadata.get('cursor'))?.value || '') === cursor) {
      await this.db.metadata.put({ key: 'cursor', value: result.cursor });
     }
     return fresh.length;
    });
    if (added) receivedText = true;
    cursor = result.cursor;
    more = result.more;
    // Show incoming text promptly, then rebuild once at the end. Replaying a
    // large local upload should never rematerialize the journal per cursor.
    if(more&&added&&!showedFirstPage){showedFirstPage=true;await this.reload();}
    if(files.length) {
     receivedParts+=files.length;
     this.fileStatus='Saving attachments for offline use…';
     this.emit();
    }
   }
   // Catch up even if a tab advanced the cursor and its notification was missed.
   await this.reload(receivedParts > 0);
   if (!this.active) return;
   if (receivedParts || receivedText) this.channel?.postMessage(receivedParts ? 'files' : 'changed');
   // Repair interrupted task links once per changed notebook, including startup.
   if (this.needsTaskCheck) {
    const checked = this.notebook;
    for (const block of checked.blocks) await this.reconcileTask(block);
    this.needsTaskCheck = this.notebook !== checked;
   }
   const pending = this.pageDrafts.size || this.drafts.length ||
    await this.db.operations.where('pending').equals(1).count() || await this.db.fileParts.where('pending').equals(1).count();
   finish(pending ? 'Saved on this device · syncing…' : 'Saved');
  } catch (error) { finish('Saved on this device · ' + (error instanceof Error ? error.message : 'Sync will retry')); }
  finally {
   notify ||= !!this.fileStatus;
   this.fileStatus=''; this.busy = false;
   if (notify) this.emit();
  }
 }
 async commitImport(parts:FilePart[],prepare:(book:Notebook,history:Operation[])=>Promise<Operation[]>) {
  if(!this.active)throw Error('Notes account changed.');
  await this.flushDrafts();
  await this.pageWrite(async()=>{
   const history=this.operations;
   const records=await prepare(this.notebook,history);
   if(!this.active)throw new RangeError('Notes account changed.');
   const combined=history.concat(records);
   if(combined.length>100000 || fileInventory(combined).reduce((n,f)=>n+f.size,0)>220_000_000 ||
      new TextEncoder().encode(JSON.stringify({version:1,operations:combined},null,2)).length>50_000_000)
    throw new RangeError('These items would exceed the backup limit. Choose fewer items.');
   validateBackup({version:1,operations:combined});
   await this.db.transaction('rw',this.db.operations,this.db.fileParts,async()=>{
    if(await this.db.operations.count()!==history.length)throw new RangeError('Notes changed while preparing. Review your selection again.');
    await this.addMissing(parts);
    await this.db.operations.bulkAdd(records.map(op=>({...op,pending:1})));
   });
   this.operations=combined;
   if(parts.length){this.fileRevision++;this.channel?.postMessage('files');}
  });
 }
 async restore(input: unknown) {
  const operations=validateBackup(input);
  for(const ref of fileInventory(operations)) {
   try { await this.readFile(ref); } catch { throw Error('This JSON needs original attachments. Choose the complete LIF backup ZIP.'); }
  }
  await this.restoreRecords(operations,[]);
 }
 async restoreArchive(bytes:ArrayBuffer) {
  const {operations,parts}=await readArchive(bytes);
  await this.restoreRecords(operations,parts);
 }
 private async restoreRecords(operations:Operation[],parts:FilePart[]) {
  if(!this.active)throw Error('Notes account changed.');
  await this.db.transaction('rw', this.db.operations,this.db.fileParts, async () => {
   await this.addMissing(parts);
   for(const op of operations) {
    const existing=await this.db.operations.get(op.id);
    if(!existing)await this.db.operations.add({...op,pending:1});
    else if(!sameOperation(existing,op))throw Error('A backup operation conflicts with existing history. Nothing imported.');
   }
  });
  await this.reload(parts.length > 0);
  this.channel?.postMessage(parts.length ? 'files' : 'changed');
  void this.sync();
 }
 async backup() {
  await this.flushDrafts();
  await this.prepareHistory();
  const { default: JSZip } = await import('jszip'); const zip = new JSZip();
  const refs=fileInventory(this.operations);
  const json=JSON.stringify({version:1,operations:this.operations},null,2);
  if(new TextEncoder().encode(json).length>50_000_000||this.operations.length>100000||refs.reduce((n,r)=>n+r.size,0)>220_000_000)
   throw Error('This notebook exceeds the current backup size limit.');
  zip.file('notes-backup.json',json);
  const pageFiles = pageMarkdown(this.notebook);
  const targets = new Map(pageFiles.map(file=>[file.id,file]));
  for (const page of pageFiles) zip.file(page.path, page.text);
  const days = new Set(this.notebook.blocks.filter(b => !b.deleted && b.text.trim()).map(b => b.date));
  for (const date of days) zip.file(date + '.md', '# ' + date + '\n\n' + this.notebook.blocks.filter(b => b.date === date && !b.deleted).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id)).map((b,i) => {
   const separator = i && !continues(b.id) ? '\n\n' : '';
   const task = this.notebook.tasks.find(t => t.blockId === b.id && !t.detached && !t.removed);
   const file=attachment(b.text);
   if(file)return separator+attachmentMarkdown(file);
   if (pageRef.test(b.text)) return separator+linkInBackup(b.text,targets);
   return separator + (b.style === 'heading' ? '## ' : b.style === 'writing' ? '## ' + (b.title || 'Dangerous Writing') + '\n\n' : task ? `- [${task.done ? 'x' : ' '}] ` : '') + b.text;
  }).join(''));
  for(const ref of refs) {
   try { zip.file(assetPath(ref),await this.readFile(ref)); }
   catch {throw Error('A file is missing or incomplete. Finish syncing before exporting a full backup.');}
  }
  return zip;
 }
 async export() {
  const zip=await this.backup();
  const blob = await zip.generateAsync({ type:'blob' });
  if(blob.size>300_000_000)throw Error('Backup exceeds the 300 MB ZIP restore limit.');
  if(!this.active)throw Error('Notes account changed.');
  downloadBlob(blob,'private-notes-'+noteDay()+'.zip');
 }
 close() { this.active = false; clearTimeout(this.snapshotTimer); clearTimeout(this.timer); this.channel?.close(); this.listeners.clear(); void this.queue.finally(() => this.db.close()); }
}
