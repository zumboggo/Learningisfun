import Dexie, { type Table } from 'dexie';
import { functions } from '@/lib/appwrite';
import { materialize, noteDay, tagsIn, taskText, validateBackup, type Block, type Notebook, type NoteKind, type NoteTask, type Operation } from './model';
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
 async init() {
  this.operations = (await this.db.operations.toArray()).map(({pending: _pending, ...op}) => op); this.cursor = (await this.db.metadata.get('cursor'))?.value || '';
  this.drafts=await this.db.drafts.toArray(); this.rebuild(); this.status = navigator.onLine ? 'Saved on this device · syncing…' : 'Offline—saved on this device'; this.emit();
  if (typeof BroadcastChannel !== 'undefined') { this.channel = new BroadcastChannel('lif-notes-' + this.userId); this.channel.onmessage = () => { void this.reload(); }; }
  void this.sync(); return this;
 }
 async reload() { if (!this.active) return; this.operations = (await this.db.operations.toArray()).map(({pending: _pending,...op}) => op); this.drafts=await this.db.drafts.toArray(); this.rebuild(); this.emit(); }
 rebuild() { this.notebook = materialize([...this.operations,...this.drafts.map(d=>{const {id,...patch}=d.block;return {id:d.id,entity:id,kind:'block' as const,patch,baseText:d.baseText,stamp:'9999999999999999:'+d.stamp};})]); this.notebook.conflicts=this.notebook.conflicts.filter(c=>this.operations.some(op=>op.id===c.id)); for (const op of this.operations) this.clock = Math.max(this.clock, Number(op.stamp.split(':')[0])); }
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
 async flushDrafts(){
  await this.queue;
  for(const draft of await this.db.drafts.toArray()){
   const {id,...patch}=draft.block;
   await this.change('block',id,patch,draft.baseText);
   await this.db.transaction('rw',this.db.drafts,async()=>{const current=await this.db.drafts.get(draft.id);if(current?.stamp===draft.stamp)await this.db.drafts.delete(draft.id);});
   await this.reconcileTask(draft.block);
  }
  await this.reload();
 }
 async reconcileTask(block: Block) {
  const task = this.notebook.tasks.find(t => t.blockId === block.id);
  const isTodo = !block.deleted && tagsIn(block.text).includes('todo') && !!taskText(block.text);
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
   let pending = await this.db.operations.where('pending').equals(1).toArray();
   while (pending.length && this.active) {
    const batch = pending.slice(0, 20); const { accepted } = await notesRequest('append', { operations: batch.map(({pending: _pending,...op}) => op) });
    await this.db.transaction('rw', this.db.operations, async () => { for (const id of accepted) await this.db.operations.update(id, { pending: 0 }); });
    pending = await this.db.operations.where('pending').equals(1).toArray();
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
   this.status = await this.db.operations.where('pending').equals(1).count() ? 'Saved on this device · syncing…' : 'Saved';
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
  const days = new Set(this.notebook.blocks.filter(b => !b.deleted && b.text.trim()).map(b => b.date));
  for (const date of days) zip.file(date + '.md', '# ' + date + '\n\n' + this.notebook.blocks.filter(b => b.date === date && !b.deleted).sort((a,b)=>a.order-b.order).map(b => {
   const task = this.notebook.tasks.find(t => t.blockId === b.id && !t.detached && !t.removed);
   return (b.style === 'heading' ? '## ' : b.style === 'writing' ? '## ' + (b.title || 'Dangerous Writing') + '\n\n' : task ? `- [${task.done ? 'x' : ' '}] ` : '') + b.text;
  }).join('\n\n'));
  const blob = await zip.generateAsync({ type:'blob' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'private-notes-' + noteDay() + '.zip'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
 }
 close() { this.active = false; clearTimeout(this.timer); this.channel?.close(); this.listeners.clear(); void this.queue.finally(() => this.db.close()); }
}
