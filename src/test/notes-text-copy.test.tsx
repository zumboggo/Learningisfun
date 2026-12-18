import 'fake-indexeddb/auto';
import { useEffect, useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { NOTES_OWNER_ID, validateBackup } from '@/features/notes/model';
import { NotesStore } from '@/features/notes/store';
import { attachmentText } from '@/features/notes/attachments';
import { pageMarkdown, partId } from '@/features/notes/pages';
import { classroomWriting, copyProblem, pageWriting, saveClassroomDraft } from '@/features/notes/text-copy';
import { NotesPage } from '@/pages/NotesPage';
import { CopyToPages } from '@/features/notes/CopyWriting';
import type { LearningText } from '@/types';

const state=vi.hoisted(()=>({store:null as NotesStore|null, request:vi.fn(), load:vi.fn(), userId:'', teacher:true}));
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>({user:{$id:state.userId},isTeacher:state.teacher})}));
vi.mock('@/features/notes/use-notes',()=>({useNotes:()=>{
  const [,tick]=useState(0);
  useEffect(()=>state.store?.subscribe(()=>tick(n=>n+1)),[]);
  return {allowed:true,store:state.store,error:''};
}}));
vi.mock('@/features/notes/boards',()=>({listNoteBoards:async()=>[]}));
vi.mock('@/services/text.service',()=>({loadTextForEditing:state.load}));
vi.mock('@/services/learning-content.service',()=>({executeLearningContent:state.request}));
vi.mock('@/lib/appwrite',()=>({functions:{createExecution:vi.fn()}}));

const text:LearningText={$id:'essay',teacherId:NOTES_OWNER_ID,title:'Essay',author:'Author',source:'source',
 status:'published',contentMode:'full',createdAt:'2025-02-02',updatedAt:'2025-02-02',syncStatus:'synced'};
const paragraph=(content:string,sortOrder=0)=>({textId:'essay',$id:'row'+sortOrder,content,sortOrder});
const online=(value:boolean)=>Object.defineProperty(navigator,'onLine',{configurable:true,value});
let store:NotesStore;
beforeEach(async()=>{
  online(false);
  state.userId=NOTES_OWNER_ID;state.teacher=true;
  state.request.mockReset();state.load.mockReset();
  store=state.store=new NotesStore(NOTES_OWNER_ID);
  await store.init();
  while(store.busy)await new Promise(resolve=>setTimeout(resolve,1));
  online(true);
});
afterEach(async()=>{
  cleanup();store.close();await store.db.delete();state.store=null;online(true);
});
function Location(){const location=useLocation();return <p>{location.pathname+location.search}</p>;}
const button=(name:string)=>screen.getByRole('button',{name});

it('copies all Page sections in order but omits private links, attachments, deleted and unrelated writing',async()=>{
  const id=await store.newPage();
  await store.setPage(id,{title:'My essay',tags:['Private'],pinned:true});
  const b=(value:string,order:number)=>({text:value,date:'2026-12-18',createdAt:'2026-12-18',order,id:partId(id),style:'paragraph' as const});
  const attachment=attachmentText({name:'private.jpg',caption:'Secret caption',ext:'jpg',size:230,hash:'c'.repeat(64)});
  await store.writeParagraphs([{...b('Heading',1),style:'heading'},b('Contin',2),{...b('ued',3),id:partId(id,true)},
    b(attachment,4),b('[Private](lif-page:'+id+')',5),{...b('Omitted',6),deleted:true},
    {...b('Other',7),id:partId(await store.newPage())},b('Last',8)]);
  const body=pageWriting(store.notebook.pages.find(p=>p.id===id)!,store.notebook.pageBlocks);
  expect(body).toEqual({title:'My essay',content:'## Heading\n\nContinued\n\nLast'});
  expect(copyProblem({...body,content:'[internal](#/notes?page='+id+')'},true)).toMatch(/private links/);
  expect(copyProblem({...body,content:'a'.repeat(70001)},true)).toMatch(/70,000/);
});

it('reviews the latest edit, cancels safely and creates only a fresh unreviewed draft on confirmation',async()=>{
  const id=await store.newPage();
  await store.setPageTitle(id,'Private title');
  await store.saveBlock({text:'First draft',order:1,date:'2026-12-18',createdAt:'2026-12-18',style:'paragraph',id:partId(id)});
  state.request.mockResolvedValue({revision:1});
  render(<MemoryRouter initialEntries={['/notes?page='+id]}><Routes>
    <Route path="/notes" element={<NotesPage/>}/><Route path="/create/text" element={<Location/>}/>
  </Routes></MemoryRouter>);
  async function start(){
    fireEvent.click(screen.getByLabelText('Page actions'));
    fireEvent.click(button('Copy to Texts…'));
    return screen.findByLabelText('Writing to copy');
  }
  expect(await start()).toHaveValue('First draft');
  fireEvent.click(button('Cancel'));
  expect(state.request).not.toHaveBeenCalled();
  fireEvent.change(await start(),{target:{value:'Only this paragraph'}});
  fireEvent.change(screen.getByLabelText('Title'),{target:{value:'Class title'}});
  fireEvent.click(button('Create unpublished draft'));
  await screen.findByText(/^\/create\/text\?draft=.+&step=edit$/);
  expect(state.request).toHaveBeenCalledOnce();
  const request=state.request.mock.calls[0][0];
  expect(request).toMatchObject({action:'textSaveDraft',revision:0,value:{title:'Class title',content:'Only this paragraph',
    reviewed:false,scenes:[],messages:[],sources:[]}});
  expect(JSON.stringify(request)).not.toMatch(/Private title|First draft|page1-|classId/);
  expect(store.notebook.pageBlocks[0].text).toBe('First draft');
  expect(store.notebook.pages[0].title).toBe('Private title');
});

it('recognizes an acknowledged draft on retry without overwriting',async()=>{
  const copy={title:'Essay',content:'My writing'};
  state.request.mockRejectedValueOnce({code:409}).mockResolvedValueOnce({value:copy});
  await saveClassroomDraft(copy,'same-id');
  expect(state.request.mock.calls.map(c=>c[0].action)).toEqual(['textSaveDraft','textReadDraft']);
  state.request.mockRejectedValueOnce({code:409}).mockResolvedValueOnce({value:{...copy,title:'Edited'}});
  await expect(saveClassroomDraft(copy,'same-id')).rejects.toThrow('different version');
});

it('brings only teacher writing into an independent, restorable Page and keeps Planning untouched',async()=>{
  state.load.mockResolvedValue([paragraph('Second #Todo',3),paragraph('## Heading'),paragraph('First',1),
    paragraph('![Private](reading-image:essay:img_xyz)',2),{...paragraph('Other',4),textId:'elsewhere'}]);
  render(<MemoryRouter initialEntries={['/texts']}><Routes>
    <Route path="/texts" element={<CopyToPages text={text} close={vi.fn()}/>}/><Route path="/notes" element={<Location/>}/>
  </Routes></MemoryRouter>);
  const field=await screen.findByLabelText('Writing to copy');
  expect(field).toHaveValue('By Author\n\n## Heading\n\nFirst\n\nSecond #Todo');
  fireEvent.change(field,{target:{value:'## New heading\n\nA thought #Todo'}});
  fireEvent.click(button('Save private Page'));
  await screen.findByText(/^\/notes\?page=page1-/);
  await store.reload();
  expect(store.notebook.pages).toHaveLength(1);
  expect(store.notebook.pageBlocks.map(b=>b.style)).toContain('heading');
  expect(pageMarkdown(store.notebook)[0].text).toContain('## New heading\n\nA thought #Todo');
  expect(store.notebook.tasks).toHaveLength(0);
  expect(store.notebook.blocks).toHaveLength(0);
  expect(validateBackup({version:1,operations:store.operations})).toHaveLength(3);
  expect(state.request).not.toHaveBeenCalled();
});

it('keeps links as links, rejects other teachers and hides the action outside the owner account',async()=>{
  expect(classroomWriting({...text,contentMode:'link',externalUrl:'https://example.org/read'},[]).content).toContain('https://example.org/read');
  expect(()=>classroomWriting({...text,teacherId:'someone'},[])).toThrow('own texts');
  state.userId='someone';
  render(<MemoryRouter><CopyToPages text={text} close={vi.fn()}/></MemoryRouter>);
  await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
  expect(state.load).not.toHaveBeenCalled();
});
