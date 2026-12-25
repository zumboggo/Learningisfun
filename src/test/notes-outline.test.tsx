import 'fake-indexeddb/auto';
import { useEffect, useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { TeacherWorkspace } from '@/components/layout/TeacherWorkspace';
import { PlanningPage } from '@/pages/teacher/PlanningPage';
import { NotesPage } from '@/pages/NotesPage';
import { NotesStore } from '@/features/notes/store';
import { NOTES_OWNER_ID, type Block, materialize, validateBackup } from '@/features/notes/model';
import { ownerPage, partId } from '@/features/notes/pages';
import { documentFor, outline, visibleRows } from '@/features/notes/outline';
import { dateQuery, rememberPage, searchIndex, searchNotes } from '@/features/notes/quick-search';
import { validateOperation } from '../../functions/private-notes/src/handler.js';

const state=vi.hoisted(()=>({store:null as NotesStore|null,user:''}));
vi.mock('@/features/notes/use-notes',()=>({useNotes:()=>{
  const [,refresh]=useState(0);
  useEffect(()=>state.store?.subscribe(()=>refresh(n=>n+1)),[]);
  return {allowed:true,store:state.store,error:''};
}}));
vi.mock('@/lib/appwrite',()=>({functions:{createExecution:vi.fn()}}));
vi.mock('@/features/notes/boards',()=>({listNoteBoards:async()=>[]}));
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>({user:{$id:state.user,role:'teacher'},isTeacher:true})}));

const date='2025-05-05';
let store:NotesStore;
const block=(text:string,order=1,style:Block['style']='paragraph'):Block=>({
  id:crypto.randomUUID(),date,createdAt:new Date().toISOString(),order,style,text
});
const mount=()=>render(<MemoryRouter initialEntries={['/notes?date='+date]}><NotesPage/></MemoryRouter>);
const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}));
const ordered=(b:Block)=>documentFor(store.notebook,b);
const values=(b:Block)=>ordered(b).map(x=>x.text);
const toggle={type:'toggle',caret:0} as const;
beforeEach(async()=>{
  Object.defineProperty(navigator,'onLine',{configurable:true,value:false});
  Element.prototype.scrollIntoView=vi.fn();
  store=state.store=new NotesStore(crypto.randomUUID());
  await store.init();
  state.user=NOTES_OWNER_ID;
});
afterEach(()=>{
  cleanup();
  store.close();
  state.store=null;
  Object.defineProperty(navigator,'onLine',{configurable:true,value:true});
});

it('folds headings through pagination and reveals only the path to a search hit',async()=>{
  const first=block('First',0,'heading'),second=block('Second',80,'heading');
  const lines=Array.from({length:32},(_,i)=>block('Passage '+i,i+1));
  await store.writeParagraphs([first,...lines,second,block('Last',81)]);
  await store.editOutline(first,{type:'foldAll',folded:true});
  const rows=outline(ordered(first),store.notebook.layout);
  expect(visibleRows(rows,'').map(r=>r.block.text)).toEqual(['First','Second']);
  expect(visibleRows(rows,lines[29].id)).toHaveLength(34);
  mount();
  expect(screen.queryByDisplayValue('Passage 29')).toBeNull();
  fireEvent.keyDown(window,{key:'k',metaKey:true});
  const search=screen.getByLabelText('Search your writing');
  fireEvent.change(search,{target:{value:'Passage 29'}});
  fireEvent.keyDown(search,{key:'Enter'});
  expect(await screen.findByDisplayValue('Passage 29')).toBeInTheDocument();
  expect(screen.queryByDisplayValue('Last')).toBeNull();
  expect(store.notebook.layout.get(second.id)?.folded).toBe(true);
});

it('turns the selected outline line into a toggle, keeping sibling bullets and nested text editable',async()=>{
  const page=await store.newPage();
  const original={...block('- Before\n- Topic\n  - Detail\n- After'),id:partId(page)};
  await store.writeParagraphs([original]);
  const id=await store.editOutline(original,{type:'toggle',caret:12});
  expect(values(original)).toEqual(['- Before','- Topic','  - Detail','- After']);
  const parent=ordered(original)[1];
  expect(parent.id).toBe(id);
  await store.editOutline(parent,{type:'fold',folded:true});
  await store.reload();
  expect(visibleRows(outline(ordered(parent),store.notebook.layout),'').map(r=>r.block.text)).toEqual(['- Before','- Topic','- After']);
  const duplicate=await store.newPage(store.notebook.pages[0]);
  expect(store.notebook.pageBlocks.filter(b=>ownerPage(b.id)===duplicate).map(b=>store.notebook.layout.get(b.id)?.folded)).toContain(true);
  await store.editOutline(parent,toggle);
  expect(ordered(parent).map(b=>store.notebook.layout.get(b.id)?.depth||0)).toEqual([0,0,0,0]);
  expect(values(parent)).toEqual(['- Before','- Topic','  - Detail','- After']);
});

it('moves a collapsed branch as a unit and preserves the hierarchy in private sync and backups',async()=>{
  const [first,child,grand,last]=['First','Child','Grandchild','Last'].map((text,i)=>block(text,i+1));
  await store.writeParagraphs([first,child,grand,last]);
  await store.editOutline(first,toggle);
  for(const b of [child,grand,grand])await store.editOutline(b,{type:'indent'});
  await store.editOutline(first,{type:'foldAll',folded:true});
  await store.reorderBlocks(first,grand,'after');
  expect(values(first)[0]).toBe('First');
  await store.reorderBlocks(first,last,'after');
  expect(values(first)).toEqual(['Last','First','Child','Grandchild']);
  const operations=store.operations.map(op=>validateOperation(op));
  const replay=materialize(validateBackup({version:1,operations}));
  const rows=outline(documentFor(replay,first),replay.layout);
  expect(rows.map(r=>r.depth)).toEqual([0,0,1,2]);
  expect(visibleRows(rows,'').map(r=>r.block.text)).toEqual(['Last','First']);
  expect(replay.templates).toEqual([]);
  const invalid={...store.operations.find(op=>op.entity==='outline1')!};
  invalid.patch={...invalid.patch,text:JSON.stringify({id:first.id,depth:-1})};
  expect(()=>validateBackup({version:1,operations:[invalid]})).toThrow();
});

it('moves a task and its parent across dates without duplicating or detaching Planning work',async()=>{
  const parent=block('Plan'),child=block('Call #Todo',2);
  await store.writeParagraphs([parent,child]);
  await store.complete(child.id,true);
  await store.editOutline(child,{type:'indent'});
  const next='2025-05-06';
  await store.editOutline(parent,{type:'transfer',copy:false,date:next});
  const moved={...parent,date:next};
  expect(values(parent)).toEqual([]);
  expect(values(moved)).toEqual(['Plan','Call #Todo']);
  expect(store.notebook.tasks[0]).toMatchObject({date:next,done:true,blockId:child.id});
  await store.editOutline(moved,{type:'duplicate'});
  expect(values(moved)).toEqual(['Plan','Call #Todo','Plan','Call #Todo']);
  for(const b of ordered(moved))await store.reconcileTask(b);
  expect(store.notebook.tasks).toHaveLength(1);
  const page=await store.newPage();
  await expect(store.editOutline(moved,{type:'transfer',page,copy:false})).rejects.toThrow('Copy to Page');
  await store.editOutline(moved,{type:'transfer',page,copy:true});
  expect(store.notebook.pageBlocks).toHaveLength(2);
  expect(ordered(moved)).toHaveLength(4);
});

it('keeps all originals on a failed transfer and moves only the selected branch to an existing Page',async()=>{
  const from=await store.newPage(),to=await store.newPage();
  const [one,two,three]=['First','Child','Sibling'].map((s,i)=>({...block(s,i+1),id:partId(from)}));
  await store.writeParagraphs([one,two,three]);
  await store.editOutline(two,{type:'indent'});
  vi.spyOn(store.db.operations,'bulkAdd').mockRejectedValueOnce(Error('quota'));
  await expect(store.editOutline(one,{type:'transfer',page:to,copy:false})).rejects.toThrow();
  await store.reload();
  expect(values(one)).toEqual(['First','Child','Sibling']);
  const target=await store.editOutline(one,{type:'transfer',page:to,copy:false});
  expect(values(one)).toEqual(['Sibling']);
  expect(values({...one,id:target})).toEqual(['First','Child']);
  expect(ownerPage(target)).toBe(to);
});

it('makes an ordinary line a toggle, inserts inside it and supports both keyboard indentation shortcuts',async()=>{
  const first=block('Topic');
  await store.writeParagraphs([first,block('Next',2)]);
  mount();
  const article=screen.getByDisplayValue('Topic').closest('article')!;
  fireEvent.click(within(article).getByTitle('Block options'));
  fireEvent.click(within(article).getByRole('button',{name:'Turn into toggle'}));
  // Let the queued draft and outline writes complete before querying the
  // button. Scanning the entire calendar on each poll can starve IndexedDB.
  await waitFor(()=>expect(store.notebook.layout.get(first.id)?.toggle).toBe(true));
  expect(within(article).getByRole('button',{name:'Add inside toggle'})).toBeInTheDocument();
  const field=screen.getByDisplayValue('Topic') as HTMLTextAreaElement;
  field.setSelectionRange(5,5);
  fireEvent.keyDown(field,{key:'Enter'});
  await waitFor(()=>expect(ordered(first)).toHaveLength(3));
  const child=ordered(first)[1];
  expect(store.notebook.layout.get(child.id)?.depth).toBe(1);
  const inside=screen.getAllByLabelText('Note block')[1];
  fireEvent.change(inside,{target:{value:'Nested'}});
  fireEvent.keyDown(inside,{key:'Tab',shiftKey:true});
  await waitFor(()=>expect(store.notebook.layout.get(child.id)?.depth).toBe(0));
  fireEvent.keyDown(inside,{key:'Tab'});
  await waitFor(()=>expect(store.notebook.layout.get(child.id)?.depth).toBe(1));
  click('Collapse all');
  await waitFor(()=>expect(screen.queryByDisplayValue('Nested')).toBeNull());
  click('Expand all');
  expect(await screen.findByDisplayValue('Nested')).toBeInTheDocument();
});

it('finds exact tags, title and passage matches, dates and device recents without archived or deleted writing',async()=>{
  const page=await store.createPageFromText('Banana bread','Add two eggs #Anna');
  const second=await store.createPageFromText('Shopping','Buy fruit');
  await store.setPage(page,{tags:['Anna']});
  const archive=await store.createPageFromText('Old','Old #Anna');
  await store.setPage(archive,{archived:true});
  await store.writeParagraphs([block('Try banana bread #Anna'),block('Hi #Annabelle',2),{...block('Deleted #Anna'),deleted:true}]);
  rememberPage(store.userId,page);
  rememberPage(store.userId,second);
  rememberPage(store.userId,archive);
  const index=searchIndex(store.notebook,store.userId);
  expect(searchNotes(index,'').map(x=>x.page)).toEqual([second,page]);
  expect(searchIndex(store.notebook,'other').recent).toBe(false);
  expect(searchNotes(index,'#anna')).toHaveLength(2);
  expect(searchNotes(index,'banana bread').map(x=>x.title)).toEqual(['Banana bread',date]);
  expect(searchNotes(index,'eggs')[0].block).toBeTruthy();
  expect(searchNotes(index,'May 2025').map(x=>x.date)).toEqual([date]);
  expect(dateQuery('yesterday','2026-01-01')).toBe('2025-12-31');
  expect(dateQuery('Feb 29, 2025')).toBeUndefined();
});

it('opens and dismisses quick search from the teacher workspace only for the Notes owner',async()=>{
  const workspace=()=>render(<MemoryRouter initialEntries={['/planner']}>
    <TeacherWorkspace quiet={false} accountStatus={null}>Boards</TeacherWorkspace>
  </MemoryRouter>);
  state.user='someone-else';
  const other=workspace();
  expect(fireEvent.keyDown(window,{key:'k',ctrlKey:true})).toBe(true);
  expect(screen.queryByRole('dialog',{name:'Quick search'})).toBeNull();
  other.unmount();
  state.user=NOTES_OWNER_ID;
  workspace();
  fireEvent.keyDown(window,{key:'k',ctrlKey:true});
  const dialog=await screen.findByRole('dialog',{name:'Quick search'});
  fireEvent.keyDown(dialog,{key:'Escape'});
  expect(screen.queryByRole('dialog',{name:'Quick search'})).toBeNull();
});

it('hears the shortcut when the cursor is inside the Planning board',async()=>{
  render(<MemoryRouter initialEntries={['/brainstorming']}><PlanningPage/></MemoryRouter>);
  const board=screen.getByTitle('Private planning boards') as HTMLIFrameElement;
  fireEvent.keyDown(board.contentDocument!.body,{key:'k',metaKey:true});
  expect(await screen.findByRole('dialog',{name:'Quick search'})).toBeInTheDocument();
});

it('keeps a new trailing line editable below a folded last heading',async()=>{
  const last=block('Last section',1,'heading');
  await store.writeParagraphs([last,block('Hidden',2)]);
  await store.editOutline(last,{type:'fold',folded:true});
  mount();
  const blank=screen.getAllByLabelText('Note block').at(-1)!;
  fireEvent.change(blank,{target:{value:'Still typing'}});
  await waitFor(()=>expect(values(last)).toContain('Still typing'));
  expect(screen.getByDisplayValue('Still typing')).toBeInTheDocument();
});

it('opens an editable private page with headings and italic bullets from Planning',async()=>{
  render(<MemoryRouter initialEntries={['/brainstorming']}><Routes>
    <Route path="/brainstorming" element={<PlanningPage/>}/>
    <Route path="/notes" element={<NotesPage/>}/>
  </Routes></MemoryRouter>);
  const board=screen.getByTitle('Private planning boards') as HTMLIFrameElement;
  fireEvent(window,new MessageEvent('message',{source:board.contentWindow,origin:window.location.origin,
    data:{type:'planning-request',id:'export',action:'notes-page',title:'Friday',content:'## To-dos\n\n- *Call Anna*\n\n## Class\n\n- Read'}}));
  expect(await screen.findByDisplayValue('Friday')).toBeInTheDocument();
  expect(document.querySelector('.notes-block.heading')?.textContent).toContain('To-dos');
  expect(document.querySelector('.notes-block em')?.textContent).toBe('Call Anna');
  expect(document.body.textContent).toContain('• Read');
  expect(store.notebook.tasks).toHaveLength(0);
});
