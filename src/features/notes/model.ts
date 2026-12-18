import { readLayout, type Layout } from './outline';
import { visibleText, filePacket } from './attachments';
import { isPageOperation, pageState, type PageState } from './pages';
import { PERSONAL_WORKSPACE_OWNER_ID } from '@/services/personal-workspace';
export const NOTES_OWNER_ID = PERSONAL_WORKSPACE_OWNER_ID;
export const canUseNotes = (user?: { $id: string } | null) => user?.$id === NOTES_OWNER_ID;
export type NoteKind = 'block' | 'template' | 'task' | 'settings';
export interface Operation { id: string; entity: string; kind: NoteKind; stamp: string; patch: Record<string, string | number | boolean | null>; baseText?: string }
export interface Block { id: string; date: string; text: string; style: 'paragraph' | 'heading' | 'writing'; order: number; createdAt: string; title?: string; duration?: number; sessionId?: string; deleted?: boolean }
export interface Template { id: string; name: string; text: string; deleted?: boolean }
export interface NoteTask { id: string; blockId: string; boardId: string; text: string; date: string; done: boolean; archived?: boolean; detached?: boolean; removed?: boolean; slot?: number | null; order: number }
export interface Conflict { id: string; blockId: string; text: string; date: string }
export interface Notebook extends PageState { layout: Layout; blocks: Block[]; templates: Template[]; tasks: NoteTask[]; settings: { defaultBoardId?: string; timezone: string }; conflicts: Conflict[] }
export { tagsIn } from './writing';
export const taskText = (text: string) => text.replace(/(^|\s)#todo(?=$|[^\p{L}\p{N}_-])/giu, '$1').trim();
export const noteDay = (date = new Date(), timezone = 'Asia/Shanghai') => new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
export const shiftDay = (day: string, count: number) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + count); return d.toISOString().slice(0, 10); };
export const matchesSearch = (block: Block, query: string) => query.toLocaleLowerCase().trim().split(/\s+/).every(word => `${block.title || ''} ${visibleText(block.text)}`.toLocaleLowerCase().includes(word));
export function materialize(operations: Operation[], strict = false): Notebook {
 const layout:Layout = new Map();
 const pageOps: Operation[] = [];
 const entities = new Map<string, Record<string, unknown>>(), conflicts: Conflict[] = [];
 for (const op of [...operations].sort((a,b) => a.stamp.localeCompare(b.stamp) || a.id.localeCompare(b.id))) {
  if (readLayout(op,layout)) continue;
  if (isPageOperation(op)) { pageOps.push(op); continue; }
  const key = op.kind + ':' + op.entity, before = entities.get(key) || { id: op.entity };
  if (op.kind === 'block' && typeof op.patch.text === 'string' && typeof before.text === 'string' && op.baseText !== undefined && op.baseText !== before.text && op.patch.text !== before.text) {
   conflicts.push({ id: op.id, blockId: op.entity, text: before.text, date: String(before.date || op.patch.date || '') });
  }
  const patch=op.kind==='task'&&op.patch.blockId&&before.blockId?Object.fromEntries(Object.entries(op.patch).filter(([field])=>!(field in before))):op.patch;
  entities.set(key, { ...before, ...patch });
 }
 const kind = <T,>(name: string) => [...entities.entries()].filter(([key]) => key.startsWith(name + ':')).map(([, value]) => value as T);
 const blocks = kind<Block>('block');
 return { ...pageState(pageOps, strict), layout, blocks, templates: kind<Template>('template'), tasks: kind<NoteTask>('task'), settings: { timezone: 'Asia/Shanghai', ...kind<Partial<Notebook['settings']>>('settings')[0] }, conflicts: conflicts.filter(c => !entities.get('block:recovered-' + c.id)) };
}
export function validateBackup(input: unknown): Operation[] {
 const value = input as { version?: number; operations?: Operation[] };
 if (value?.version !== 1 || !Array.isArray(value.operations) || value.operations.length > 100000) throw Error('Choose a version 1 Notes JSON backup.');
 const fields: Record<string,string[]> = { block:['date','text','style','order','title','duration','sessionId','createdAt','deleted'], template:['name','text','deleted'], task:['blockId','boardId','text','done','archived','detached','removed','slot','order','date'], settings:['defaultBoardId','timezone'] };
 const ids = new Set<string>();
 for (const op of value.operations) {
  if (!op || !Object.hasOwn(fields, op.kind) || typeof op.id !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(op.id) || ids.has(op.id) || typeof op.entity !== 'string' || !/^[a-zA-Z0-9-]{1,100}$/.test(op.entity) || !/^\d{16}:[a-zA-Z0-9-]+$/.test(op.stamp) || !op.patch || Array.isArray(op.patch) || typeof op.patch !== 'object' || new TextEncoder().encode(JSON.stringify(op)).length > 120000) throw Error('Invalid Notes backup. Nothing imported.');
  if(filePacket(op))throw Error('Choose a complete Notes ZIP with original files.');
  ids.add(op.id);
  for (const [key, data] of Object.entries(op.patch)) {
   if (!fields[op.kind].includes(key)) throw Error('Unknown backup field.');
   if (['deleted','done','archived','detached','removed'].includes(key) ? typeof data !== 'boolean' : ['order','duration','slot'].includes(key) ? data !== null && (typeof data !== 'number' || !Number.isFinite(data)) : typeof data !== 'string' || data.length > 100000) throw Error('Invalid backup value.');
  }
  if (op.patch.date!==undefined&&(!/^\d{4}-\d{2}-\d{2}$/.test(String(op.patch.date))||Number.isNaN(Date.parse(String(op.patch.date)+'T12:00:00Z'))))throw Error('Invalid backup date.');
  if(op.patch.style!==undefined&&!['paragraph','heading','writing'].includes(String(op.patch.style)))throw Error('Invalid block style.');
  if(op.patch.timezone!==undefined&&op.patch.timezone!=='Asia/Shanghai')throw Error('Unsupported notebook timezone.');
  if (op.baseText !== undefined && typeof op.baseText !== 'string') throw Error('Invalid text revision.');
 }
 const notebook=materialize(value.operations, true);
 for(const block of notebook.blocks)if(typeof block.date!=='string'||typeof block.text!=='string'||!['paragraph','heading','writing'].includes(block.style)||!Number.isFinite(block.order)||typeof block.createdAt!=='string')throw Error('The backup contains an incomplete note block.');
 for(const template of notebook.templates)if(typeof template.name!=='string'||typeof template.text!=='string')throw Error('The backup contains an incomplete template.');
 for(const task of notebook.tasks)if(typeof task.blockId!=='string'||typeof task.boardId!=='string'||typeof task.text!=='string'||typeof task.done!=='boolean')throw Error('The backup contains an incomplete task.');
 return value.operations;
}
