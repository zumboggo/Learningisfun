import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { NotesPage } from '@/pages/NotesPage';
import { NotesStore } from '@/features/notes/store';
import { materialize, tagsIn, validateBackup, type Block, type Operation } from '@/features/notes/model';
import { indexPages, matchesPage, pageId, pageMarkdown, pageRecord, partId } from '@/features/notes/pages';
import { handleNotes } from '../../functions/private-notes/src/handler.js';

const state = vi.hoisted(() => ({ store: null as NotesStore | null, allowed: true, execute: vi.fn(), boards: vi.fn() }));
vi.mock('@/features/notes/use-notes', () => ({ useNotes: () => {
  const [, refresh] = useState(0);
  useEffect(() => state.store?.subscribe(() => refresh(n => n+1)), []);
  return { allowed:state.allowed, store:state.store, error:'' };
}}));
import { useEffect, useState } from 'react';
vi.mock('@/features/notes/boards', () => ({ listNoteBoards: state.boards }));
vi.mock('@/lib/appwrite', () => ({ functions: { createExecution: state.execute } }));

const stores: NotesStore[] = [];
const onLine = (online: boolean) => Object.defineProperty(navigator, 'onLine', { configurable:true, value:online });
async function idle(store: NotesStore) {
  while (store.busy) await new Promise(r => setTimeout(r, 2));
}
async function open(user: string = crypto.randomUUID()) {
  const store = new NotesStore(user);
  stores.push(store);
  await store.init();
  await idle(store);
  return store;
}
const block = (id:string, text:string, order = 1):Block => ({
  id:partId(id), text, date:'2026-12-17', createdAt:new Date().toISOString(), style:'paragraph', order,
});

beforeEach(() => {
  state.allowed = true;
  state.execute.mockReset();
  state.boards.mockReset().mockResolvedValue([]);
  onLine(false);
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(async () => {
  cleanup();
  for (const s of stores.splice(0)) { await idle(s); s.close(); }
  state.store = null;
  onLine(true);
});

it('keeps page drafts private offline and out of the calendar, templates and Planning', async () => {
  const a = await open(), id = await a.newPage(), b = block(id,'First');
  await a.setPageTitle(id,'Morning');
  await a.setPageTitle(id,'Morning pages');
  await a.saveBlock(b);
  await a.saveBlock({...b,text:'Remember #Todo #Stories'},'First');
  expect(a.operations).toHaveLength(1);
  const isolated = await open();
  expect(isolated.notebook.pages).toEqual([]);
  const reopened = await open(a.userId);
  expect(reopened.notebook.pages[0].title).toBe('Morning pages');
  expect(reopened.notebook.pageBlocks[0].text).toBe('Remember #Todo #Stories');
  expect(reopened.notebook).toMatchObject({ tasks:[], blocks:[], templates:[] });
  expect(reopened.operations).toHaveLength(3);
  expect(state.execute).not.toHaveBeenCalled();
});

it('uses the deployed owner-only handler and retries an accepted batch after a lost acknowledgement', async () => {
  const docs = new Map<string,{ownerId:string;payload:string}>();
  const db = {
    createDocument: async (_d:string,_c:string,id:string,data:{ownerId:string;payload:string}) => {
      if (docs.has(id)) throw {code:409};
      docs.set(id,data);
    },
    getDocument: async (_d:string,_c:string,id:string) => docs.get(id),
    listDocuments: async () => ({documents:[...docs.values()]}),
  };
  let lose = true;
  state.execute.mockImplementation(async (name:string, raw:string) => {
    expect(name).toBe('private-notes');
    const body=JSON.parse(raw);
    const response=await handleNotes({db,userId:'owner',allowedUser:'owner',body});
    if (body.action === 'append' && lose) { lose=false; throw Error('lost acknowledgement'); }
    return {responseBody:JSON.stringify(response),responseStatusCode:200};
  });
  const a = await open(), id = await a.newPage();
  await a.setPageTitle(id,'Soup');
  await a.setPage(id,{typeId:'type1-recipe',pinned:true});
  await a.saveBlock(block(id,'Mix in the ginger'));
  onLine(true);
  await a.sync();
  expect(a.status).toContain('lost acknowledgement');
  await a.sync();
  expect(a.status).toBe('Saved');
  expect(docs.size).toBe(4);
  const b = await open();
  expect(b.notebook.pages[0]).toMatchObject({title:'Soup',pinned:true,typeId:'type1-recipe'});
  expect(b.notebook.pageBlocks[0].text).toBe('Mix in the ginger');
  expect(b.operations.every(op => op.kind==='template' && op.patch.deleted===true)).toBe(true);
  await expect(handleNotes({db,userId:'other',allowedUser:'owner',body:{action:'list'}})).rejects.toMatchObject({code:403});
});

it('sorts by editing time independently of pins and preserves duplicate titles, labels and metadata on restore',async () => {
  const s=await open();
  await s.savePageLabel({id:'collection1-a',name:'Quick dinners',icon:''});
  await s.savePageLabel({id:'collection1-b',name:'Favourites',icon:''});
  const id=await s.newPage();
  await s.setPageTitle(id,'Soup / 汤');
  await s.setPage(id,{typeId:'type1-recipe',collections:['collection1-a','collection1-b'],tags:['Family meal','Vegan']});
  await s.saveBlock(block(id,'Ginger #Spice'));
  const other=await s.newPage();
  await s.setPageTitle(other,'Soup / 汤');
  await s.setPage(id,{pinned:true});
  await s.savePageLabel({id:'collection1-a',name:'Weeknights',icon:''});
  await s.sync();
  const entries=indexPages(s.notebook,tagsIn);
  expect(entries.map(e=>e.page.id)).toEqual([other,id]);
  expect(matchesPage(entries[1],'汤 #vegan weeknights ginger')).toBe(true);
  expect(entries[1].tags).toEqual(['family meal','vegan','spice']);
  const exported=pageMarkdown(s.notebook);
  expect(new Set(exported.map(e=>e.path)).size).toBe(2);
  expect(exported.find(e=>e.path.includes(id))?.text).toContain('Weeknights');
  const backup={version:1,operations:s.operations};
  const recovered=await open();
  await recovered.restore(backup);
  await idle(recovered);
  expect(indexPages(recovered.notebook,tagsIn)).toEqual(entries);
  await expect(recovered.restore({version:1,operations:s.operations.filter(op=>op.entity!==id)})).rejects.toThrow(/Incomplete/);
  expect(recovered.operations.length).toBe(s.operations.length);
});

it('preserves concurrent paragraph edits, rejects invalid metadata and does not unarchive on a stale edit',()=>{
  const id=pageId(), {id:part,...initial}=block(id,'original');
  let time=0;
  const stamp=()=>String(++time).padStart(16,'0')+':test';
  const ops=[pageRecord(id,{createdAt:initial.createdAt},stamp()),pageRecord(part,initial,stamp()),
    pageRecord(part,{text:'one'},stamp(),'original'),pageRecord(id,{archived:true},stamp()),
    pageRecord(part,{text:'two'},stamp(),'original')];
  const n=materialize(ops.reverse());
  expect(n.versions[0].text).toBe('one');
  expect(n.pages[0].archived).toBe(true);
  expect(()=>pageRecord(id,{tags:['Test','test']},stamp())).toThrow();
  const bad:Operation={...ops[0],patch:{...ops[0].patch,deleted:false}};
  expect(()=>validateBackup({version:1,operations:[bad]})).toThrow();
});

it('duplicates independent text, preserves paragraph order and keeps trash reversible',async()=>{
  const s=await open(), id=await s.newPage();
  const one=block(id,'One'), two=block(id,'Two',2);
  await s.saveBlock(one);
  await s.saveBlock(two);
  await s.reorderBlocks(one,two);
  const copy=await s.newPage(s.notebook.pages[0]);
  await s.setPage(id,{trashed:true});
  await s.saveBlock({...one,text:'Edited'},'One');
  await s.sync();
  expect(indexPages(s.notebook,tagsIn).find(e=>e.page.id===copy)?.body).toBe('Two\nOne');
  expect(s.notebook.pages.find(p=>p.id===id)?.trashed).toBe(true);
  await s.setPage(id,{trashed:false});
  expect(s.notebook.pages.filter(p=>!p.trashed)).toHaveLength(2);
});

const mount=()=>render(<MemoryRouter initialEntries={['/notes']}><Routes><Route path="/notes" element={<NotesPage/>}/>
  <Route path="/dashboard" element={<div>Dashboard</div>}/></Routes></MemoryRouter>);
const click = (name:string) => fireEvent.click(screen.getByRole('button',{name}));
const edit = (label:string,value:string) => fireEvent.change(screen.getByLabelText(label),{target:{value}});

it('leaves Planning closed on a normal Day visit and loads board choices on demand', async () => {
  const store = state.store = await open();
  await store.change('settings', 'preferences', { defaultBoardId: 'main' });
  state.boards.mockResolvedValue([{ id: 'main', title: 'Main board' }]);
  mount();
  expect(state.boards).not.toHaveBeenCalled();
  click('Notes settings');
  await screen.findByRole('option', { name: 'Main board' });
  expect(state.boards).toHaveBeenCalledTimes(1);
  expect(store.notebook.settings.defaultBoardId).toBe('main');
});

it('still sets an initial default when a notebook has no board', async () => {
  const store = state.store = await open();
  state.boards.mockResolvedValue([{ id: 'first', title: 'First board' }]);
  mount();
  expect(state.boards).not.toHaveBeenCalled();
  await waitFor(() => expect(store.notebook.settings.defaultBoardId).toBe('first'), { timeout: 2500 });
  expect(state.boards).toHaveBeenCalledTimes(1);
});

it('creates a page from the private workspace, organizes, searches, pins, archives and restores it',async()=>{
  const s=state.store=await open();
  mount();
  click('Pages');
  click('New page');
  await screen.findByLabelText('Page title');
  edit('Page title','Lentil soup');
  edit('Note block','Simmer with cumin');
  await waitFor(()=>expect(s.notebook.pageBlocks[0]?.text).toBe('Simmer with cumin'));
  fireEvent.click(screen.getByText('Organize'));
  click('+ New type');
  edit('Name of type','Kitchen');
  click('Save type');
  await waitFor(()=>expect(s.notebook.pages[0].typeId).not.toBe('type1-page'));
  for (const name of ['Dinner','Fast']) {
    click('+ New collection');
    edit('Name of collection',name);
    click('Save collection');
    await waitFor(()=>expect(screen.getByLabelText(name)).toBeChecked());
  }
  edit('Page tags','Family meal, Vegan, vegan');
  click('Add');
  await waitFor(()=>expect(s.notebook.pages[0].tags).toEqual(['Family meal','Vegan']));
  click('Pin Lentil soup');
  await waitFor(()=>expect(s.notebook.pages[0].pinned).toBe(true));
  click('Pages');
  expect(screen.getByText('Pinned')).toBeInTheDocument();
  edit('Search pages','cumin dinner');
  click('Open Lentil soup');
  fireEvent.click(screen.getByLabelText('Page actions'));
  click('Archive');
  await screen.findByLabelText('Page status');
  expect(screen.queryByText('Lentil soup')).toBeNull();
  edit('Page status','archive');
  click('Open Lentil soup');
  click('Restore page');
  await waitFor(()=>expect(s.notebook.pages[0].archived).toBe(false));
  click('Day');
  expect(screen.getByLabelText('Note block')).toHaveValue('');
  click('Tags');
  click('#family meal · 1');
  click('Open Lentil soup');
  expect(screen.getByDisplayValue('Simmer with cumin')).toBeInTheDocument();
  click('Search');
  edit('Search your writing','soup');
  expect(screen.getByRole('button',{name:'Open Lentil soup'})).toBeInTheDocument();
});

it('does not expose Pages to an account without private Notes access',()=>{
  state.allowed=false;
  mount();
  expect(screen.getByText('Dashboard')).toBeInTheDocument();
  expect(screen.queryByText('Pages')).toBeNull();
});
