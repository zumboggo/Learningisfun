import { visibleText, attachment, attachmentMarkdown } from './attachments';
import type { Block, Operation } from './model';

export interface Page {
  id: string;
  title: string;
  typeId: string;
  tags: string[];
  collections: string[];
  createdAt: string;
  updatedAt: string;
  pinned: boolean;
  archived: boolean;
  trashed: boolean;
}
export interface PageLabel { id: string; name: string; icon: string }
export interface PageVersion { id: string; blockId: string; text: string }
export interface PageState {
  pages: Page[];
  pageBlocks: Block[];
  labels: PageLabel[];
  versions: PageVersion[];
}
export type PagePatch = Partial<Omit<Page, 'id' | 'updatedAt'> & Omit<Block, 'id'> & Omit<PageLabel, 'id'>>;

const defaults: PageLabel[] = [
  { id: 'type1-page', name: 'Page', icon: '' },
  { id: 'type1-recipe', name: 'Recipe', icon: '🥣' },
  { id: 'type1-song', name: 'Song', icon: '♫' },
  { id: 'type1-writing', name: 'Writing', icon: '✎' },
  { id: 'type1-meeting', name: 'Meeting', icon: '◷' },
];
export const initialFilters = { query: '', type: '', collection: '', tag: '', shelf: 'active', sort: 'recent' };
export const genericType = defaults[0].id;
export const normalize = (s: string) => s.normalize('NFC').trim().toLowerCase();
export const pageTitle = (p: Page) => p.title.trim() || 'Untitled page';
export const pageId = () => 'page1-' + crypto.randomUUID();
// Continuations are storage boundaries inside a long paragraph. Keep them
// distinct from user-inserted paragraph breaks when searching or exporting.
export const partId = (page: string, continuation=false) => (continuation?'cont1-':'part1-') + page.slice(6) + '-' + crypto.randomUUID();
export const continues = (id:string) => id.startsWith('cont1-') || id.startsWith('continued-');
const partPattern = /^(?:part1|cont1)-([a-f0-9-]{36})-[a-f0-9-]{36}$/;
export function ownerPage(id: string) {
  const match = partPattern.exec(id);
  return match ? 'page1-' + match[1] : '';
}
const recordPattern = /^(?:page1-[a-f0-9-]{36}|(?:type|collection)1-[a-z0-9-]{1,40})$/;
const typePattern = /^type1-[a-z0-9-]{1,40}$/;
const collectionPattern = /^collection1-[a-z0-9-]{1,40}$/;
const marker = 'lif-private-pages-v1';
export function isPageOperation(op: Operation) {
  return op.kind === 'template' && (recordPattern.test(op.entity) || partPattern.test(op.entity));
}

// The deployed private journal accepts only four wire kinds. Use its text-record
// envelope for versioned deltas. A permanent legacy tombstone keeps old apps from
// displaying these records as templates or treating paragraphs as dated tasks.
// Archive, trash and paragraph removal live inside the delta, never in the envelope.
export function pageRecord(entity: string, delta: PagePatch, stamp: string, baseText?: string): Operation {
  const op: Operation = { id: crypto.randomUUID(), entity, kind: 'template', stamp,
    patch: { name: marker, text: JSON.stringify(delta), deleted: true },
    ...(baseText !== undefined ? { baseText } : {}) };
  if (!isPageOperation(op)) throw Error('Invalid page identifier.');
  readDelta(op);
  if (String(op.patch.text).length > 100000 || new TextEncoder().encode(JSON.stringify(op)).length > 120000) {
    throw Error('This paragraph is too long to save. Split it into shorter paragraphs.');
  }
  return op;
}

function readDelta(op: Operation): PagePatch {
  const invalid = () => { throw Error('Invalid private Page record.'); };
  if (op.patch.deleted !== true || op.patch.name !== marker || typeof op.patch.text !== 'string') return invalid();
  const delta = JSON.parse(op.patch.text) as PagePatch;
  if (!delta || typeof delta !== 'object' || Array.isArray(delta)) return invalid();
  const keys = ownerPage(op.entity) ? ['date','order','style','text','createdAt','deleted']
    : op.entity.startsWith('page1-') ? ['title','typeId','tags','collections','pinned','archived','trashed','createdAt']
    : ['name','icon'];
  for (const [key, value] of Object.entries(delta)) {
    if (!keys.includes(key)) return invalid();
    if (key === 'tags' || key === 'collections') {
      if (!Array.isArray(value) || value.length > 100 || value.some(v => typeof v !== 'string' ||
        !v.trim() || v.length > 80 || (key === 'collections' && !collectionPattern.test(v))) ||
        new Set(value.map(normalize)).size !== value.length) return invalid();
    } else if (['deleted','pinned','archived','trashed'].includes(key)) {
      if (typeof value !== 'boolean') return invalid();
    } else if (key === 'order') {
      if (typeof value !== 'number' || !Number.isFinite(value)) return invalid();
    } else {
      if (typeof value !== 'string' || value.length > (key === 'text' ? 40000 : key === 'title' ? 300 : 80)) return invalid();
      if (key === 'name' && !value.trim()) return invalid();
      if (key === 'typeId' && !typePattern.test(value)) return invalid();
      if (key === 'createdAt' && isNaN(Date.parse(value))) return invalid();
      if (key === 'date' && !/^\d{4}-\d\d-\d\d$/.test(value)) return invalid();
      if (key === 'style' && !['paragraph','heading'].includes(value)) return invalid();
    }
  }
  return delta;
}

export function pageState(sorted: Operation[], strict = false): PageState {
  const pages = new Map<string, Page>(), blocks = new Map<string, Block>();
  const labels = new Map(defaults.map(l => [l.id, l]));
  const edited = new Map<string, number>(), versions: PageVersion[] = [];
  for (const op of sorted) {
    const id = op.entity, patch = readDelta(op), parent = ownerPage(id);
    const time = Math.min(8640000000000000, Number(op.stamp.split(':')[0]));
    if (parent) {
      const before = blocks.get(id);
      if (before && typeof before.text === 'string' && patch.text !== undefined && op.baseText !== undefined &&
          op.baseText !== before.text && patch.text !== before.text) {
        versions.push({ id: op.id, blockId: id, text: before.text });
      }
      blocks.set(id, { ...before, ...patch, id } as Block);
      edited.set(parent, time);
    } else if (id.startsWith('page1-')) {
      const before = pages.get(id);
      const page = before ?? { id, title: '', typeId: genericType, tags: [], collections: [],
        pinned: false, archived: false, trashed: false, createdAt: '', updatedAt: '' };
      pages.set(id, { ...page, ...patch });
      if (Object.keys(patch).some(k => !['pinned','archived','trashed'].includes(k))) edited.set(id, time);
    } else {
      labels.set(id, { icon: '', name: '', ...labels.get(id), ...patch, id });
    }
  }
  for (const p of pages.values()) {
    p.updatedAt = new Date(edited.get(p.id) ?? 0).toISOString();
    if (strict && (!p.createdAt || !labels.has(p.typeId) || p.collections.some(id => !labels.has(id)))) {
      throw Error('Incomplete Page or missing collection in backup.');
    }
  }
  if (strict) {
    for (const b of blocks.values()) {
      if (!pages.has(ownerPage(b.id)) || !b.date || !b.createdAt || !b.style || typeof b.text !== 'string' || !Number.isFinite(b.order)) {
        throw Error('Incomplete Page paragraph in backup.');
      }
    }
    for (const label of labels.values()) if (!label.name) throw Error('Missing label in backup.');
  }
  // A paginated pull may receive an edit before the create record.
  return { pages: [...pages.values()].filter(p => p.createdAt), labels: [...labels.values()].filter(l => l.name),
    pageBlocks: [...blocks.values()].filter(b => b.createdAt && typeof b.text === 'string'), versions };
}

export interface PageEntry {
  page: Page;
  type: PageLabel;
  collections: string[];
  tags: string[];
  body: string;
  search: string;
}
export function indexPages(state: PageState, inlineTags: (s: string) => string[], markdown = false): PageEntry[] {
  const byId = new Map(state.labels.map(l => [l.id, l]));
  const parts = new Map<string, Block[]>();
  for (const b of state.pageBlocks) {
    if (b.deleted) continue;
    const id = ownerPage(b.id), list = parts.get(id) ?? [];
    list.push(b);
    parts.set(id, list);
  }
  return state.pages.map(page => {
    const body = (parts.get(page.id) ?? []).sort((a,b) => a.order-b.order || a.id.localeCompare(b.id)).map((b,i) =>
      (i && !continues(b.id) ? (markdown ? '\n\n' : '\n') : '') + (markdown && b.style === 'heading' ? '## ' : '') + (markdown ? b.text : visibleText(b.text))).join('');
    const collections = page.collections.map(id => byId.get(id)?.name ?? '').filter(Boolean);
    const type = byId.get(page.typeId) ?? defaults[0];
    const tags = [...new Set([...page.tags.map(normalize), ...inlineTags(body)])];
    return { page, type, tags, collections, body,
      search: normalize([pageTitle(page), type.name, ...collections, ...tags, body].join(' ')) };
  }).sort((a,b) => b.page.updatedAt.localeCompare(a.page.updatedAt) || a.page.id.localeCompare(b.page.id));
}
export function matchesPage(entry: PageEntry, query: string) {
  return normalize(query).split(/\s+/).every(word => entry.search.includes(word.replace(/^#/, '')));
}
export const pageRef = /^\[([^\n]*)\]\(lif-page:(page1-[a-f0-9-]{36})\)$/;

export function linkInBackup(text: string, targets: Map<string,{path:string;title:string}>, from='') {
  const file=attachment(text);
  if(file)return attachmentMarkdown(file,from.split('/').length-1);
  const ref=pageRef.exec(text);
  if (!ref) return text;
  const target=targets.get(ref[2]);
  if (!target) return text;
  const path=target.path.split('/');
  const dirs=from.split('/').slice(0,-1);
  while (dirs.length && dirs[0]===path[0]) { dirs.shift(); path.shift(); }
  const link='../'.repeat(dirs.length)+path.map(part=>encodeURIComponent(part).replaceAll('(','%28').replaceAll(')','%29')).join('/');
  return '['+target.title.replaceAll(']','\\]')+']('+link+')';
}

export function pageMarkdown(state: PageState) {
  const entries = indexPages(state, () => [], true);
  const targets = new Map<string,{path:string;title:string}>();
  for (const {page} of entries) {
    const name = pageTitle(page).replace(/[^\p{L}\p{N} _-]/gu, '_').slice(0, 90);
    const dir = page.trashed ? 'Trash/' : page.archived ? 'Archive/' : '';
    targets.set(page.id, {path:'Pages/' + dir + name + ' - ' + page.id + '.md', title:pageTitle(page)});
  }
  return entries.map(({ page, type, collections, body }) => {
    const {path}=targets.get(page.id)!;
    const meta = { title: pageTitle(page), type: type.name, collections, tags: page.tags,
      pinned: page.pinned, createdAt: page.createdAt, updatedAt: page.updatedAt };
    const header = Object.entries(meta).map(([k,v]) => k + ': ' + JSON.stringify(v)).join('\n');
    const content=body.includes('](lif-page:') || body.includes('](lif-file:') ? body.split('\n').map(line=>linkInBackup(line,targets,path)).join('\n') : body;
    return { id:page.id, title:meta.title, path, text:'---\n' + header + '\n---\n\n# ' + meta.title + '\n\n' + content };
  });
}
