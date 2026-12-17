import 'fake-indexeddb/auto';
import { webcrypto } from 'node:crypto';
import Dexie from 'dexie';
import { useEffect, useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotesPage } from '@/pages/NotesPage';
import { NotesStore } from '@/features/notes/store';
import { matchesSearch, tagsIn, validateBackup } from '@/features/notes/model';
import { indexPages, matchesPage } from '@/features/notes/pages';
import { asTemplate, tagIndex } from '@/features/notes/writing';
import { assetPath, attachment, attachmentText, maxFileBytes, packet, prepareFile } from '@/features/notes/attachments';
import { handleNotes } from '../../functions/private-notes/src/handler.js';

const state=vi.hoisted(()=>({store:null as NotesStore|null,execute:vi.fn(),render:vi.fn(),destroy:vi.fn()}));
vi.mock('@/features/notes/use-notes',()=>({useNotes:()=>{
  const [,refresh]=useState(0);
  useEffect(()=>state.store?.subscribe(()=>refresh(n=>n+1)),[]);
  return {allowed:true,store:state.store,error:''};
}}));
vi.mock('@/lib/appwrite',()=>({functions:{createExecution:state.execute}}));
vi.mock('@/features/notes/boards',()=>({listNoteBoards:async()=>[]}));
vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url',()=>({default:'worker.mjs'}));
vi.mock('pdfjs-dist',()=>({GlobalWorkerOptions:{},getDocument:()=>({
  destroy:state.destroy,promise:Promise.resolve({numPages:2,getPage:async(n:number)=>({
    getViewport:()=>({width:300,height:400}),cleanup:vi.fn(),render:()=>{
      state.render(n);return {promise:Promise.resolve(),cancel:vi.fn()};
    },
  })}),
})}));

const stores:NotesStore[]=[];
const online=(value:boolean)=>Object.defineProperty(navigator,'onLine',{configurable:true,value});
async function idle(s:NotesStore){while(s.busy)await new Promise(r=>setTimeout(r,2));}
async function open(user:string=crypto.randomUUID()){
  const s=new NotesStore(user);stores.push(s);await s.init();await idle(s);return s;
}
const day='2026-12-17';
const png=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/acUAAAAASUVORK5CYII='),c=>c.charCodeAt(0));
const pdf=new TextEncoder().encode('%PDF-1.7\n% test fixture\n%%EOF');
function file(name='桥.png',bytes:Uint8Array=png,type='image/png'){
  const f=new File([bytes.slice()],name,{type});
  Object.defineProperty(f,'arrayBuffer',{value:async()=>bytes.slice().buffer});
  return f;
}
const documentFile=()=>file('Menu.pdf',pdf,'application/pdf');
function mount(store:NotesStore,id=''){
  state.store=store;
  render(<MemoryRouter initialEntries={['/notes?date='+day+(id?'&page='+id:'')]}><NotesPage/></MemoryRouter>);
}
// Wait for the verified object URL inside the editor. Polling every role in
// the workspace (including the calendar) can starve async IndexedDB callbacks.
const photoReady=(area='Daily note')=>within(screen.getByLabelText(area))
  .findByRole('button',{name:'Enlarge 桥.png'},{timeout:3500});
const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}));
beforeEach(()=>{
  online(false);state.execute.mockReset();
  if(!crypto.subtle)Object.defineProperty(crypto,'subtle',{value:webcrypto.subtle,configurable:true});
  if(!Blob.prototype.arrayBuffer)Blob.prototype.arrayBuffer=async()=>new ArrayBuffer(5);
  URL.createObjectURL=vi.fn(()=>'blob:private');
  URL.revokeObjectURL=vi.fn();
  Element.prototype.scrollIntoView=vi.fn();
});
afterEach(async()=>{
  cleanup();
  for(const s of stores.splice(0)){await idle(s);s.close();}
  state.store=null;online(true);
});

it('rejects audio, active content, disguised files and oversize inputs without partially saving a batch',async()=>{
  const s=await open();
  for(const bad of [file('music.pdf',new TextEncoder().encode('ID3 audio data here'),'application/pdf'),
    file('x.png',new TextEncoder().encode('<svg onload="alert()"/>')),file('sound.mp3',png,'audio/mpeg'),
    file('big.jpg',new Uint8Array(maxFileBytes+1),'image/jpeg'),file('empty',new Uint8Array())]){
    await expect(s.attachFiles([file(),bad],day)).rejects.toThrow();
  }
  expect(await s.db.fileParts.count()).toBe(0);
  expect(s.notebook.blocks).toEqual([]);
  expect(state.execute).not.toHaveBeenCalled();
});

it('keeps one offline original through reuse and duplication with private, searchable captions and no template or task spillover',async()=>{
  const s=await open(),id=await s.newPage();
  const [b]=await s.attachFiles([file('a/te]st #Ignore.png')],day);
  const [p]=await s.attachFiles([file('another.png')],day,id);
  const ref=attachment(b.text)!;
  expect(ref.name).toBe('a_te_st #Ignore.png');
  expect(ref.hash).toBe(attachment(p.text)!.hash);
  const text=attachmentText({...ref,caption:'Three pears #Fruit #Todo'});
  await s.saveBlock({...b,text},b.text);
  await s.newPage(s.notebook.pages[0]);
  await s.sync();
  const again=await open(s.userId);
  expect(again.notebook.pageBlocks).toHaveLength(2);
  expect(await again.db.fileParts.count()).toBe(1);
  expect(await again.readFile(ref)).toEqual(png);
  expect(again.notebook.tasks).toEqual([]);
  expect(tagIndex(again.notebook).get('fruit')).toHaveLength(1);
  expect(tagsIn(text)).toEqual(['fruit','todo']);
  expect(asTemplate(again.notebook.blocks)).toBe('');
  expect(matchesSearch(again.notebook.blocks[0],'pears')).toBe(true);
  expect(matchesSearch(again.notebook.blocks[0],ref.hash)).toBe(false);
  expect(matchesPage(indexPages(again.notebook,tagsIn)[0],'another.png')).toBe(true);
  expect(JSON.stringify(again.operations)).not.toContain('iVBOR');
  await expect((await open()).readFile(ref)).rejects.toThrow(/sync/);
});

it('upgrades the existing offline database and separates any older cached file packets from text',async()=>{
  const user=crypto.randomUUID(),old=new Dexie('lif-private-notes-'+user);
  old.version(1).stores({operations:'id,pending',metadata:'key',drafts:'id'});
  const {ref,parts}=await prepareFile(file());
  const op=packet(parts[0]);
  await old.table('operations').add({...op,pending:0});
  await old.table('metadata').put({key:'cursor',value:'prior'});
  old.close();
  const s=await open(user);
  expect(s.operations).toEqual([]);
  expect(s.cursor).toBe('prior');
  expect(await s.readFile(ref)).toEqual(png);
  expect(()=>validateBackup({version:1,operations:[op]})).toThrow(/ZIP/);
});

it('retries a lost file acknowledgement and downloads multiple owner-only cursor pages to a second device',async()=>{
  const docs=new Map<string,{$id:string;ownerId:string;payload:string}>();
  const db={
    createDocument:async (_d:string,_c:string,id:string,data:{ownerId:string;payload:string})=>{
      if(docs.has(id))throw {code:409};
      docs.set(id,{...data,$id:id});
    },
    getDocument:async (_d:string,_c:string,id:string)=>docs.get(id),
    listDocuments:async (_d:string,_c:string,queries:string[])=>{
      const rows=[...docs.values()];
      const start=rows.findIndex(r=>queries.some(q=>q.includes(r.$id)))+1;
      return {documents:rows.slice(start,start+100)};
    },
  };
  let lose=true;
  state.execute.mockImplementation(async(name:string,raw:string)=>{
    expect(name).toBe('private-notes');
    const body=JSON.parse(raw);
    const response=await handleNotes({db,userId:'owner',allowedUser:'owner',body});
    if(lose&&body.operations?.[0].id.startsWith('file1-')){lose=false;throw Error('lost acknowledgement');}
    return {responseStatusCode:200,responseBody:JSON.stringify(response)};
  });
  const a=await open();
  const bytes=new Uint8Array(614400+7);bytes.set(png);bytes[614405]=25;
  const [b]=await a.attachFiles([file('test.png',bytes)],day);
  const ref=attachment(b.text)!;
  online(true);await a.sync();
  expect(a.status).toMatch(/lost acknowledgement/);
  const other=await open();
  await expect(other.readFile(ref)).rejects.toThrow(/sync/);
  await expect(other.backup()).rejects.toThrow(/incomplete/);
  await a.sync();await other.sync();
  expect(a.status).toBe('Saved');
  expect(docs.size).toBe(102);
  expect(other.notebook.templates).toEqual([]);
  expect(other.operations).toHaveLength(1);
  expect(await other.db.fileParts.where('pending').equals(1).count()).toBe(0);
  online(false);
  expect(Buffer.compare(await other.readFile(ref),bytes)).toBe(0);
  const snapshot=await a.backup();
  await other.restoreArchive(await snapshot.generateAsync({type:'arraybuffer'}));
  await idle(other);
  expect(await other.db.fileParts.where('pending').equals(1).count()).toBe(0);
  await expect(handleNotes({db,userId:'someone',allowedUser:'owner',body:{action:'list'}})).rejects.toMatchObject({code:403});
  await expect(handleNotes({db,userId:'',allowedUser:'owner',body:{action:'append'}})).rejects.toMatchObject({code:401});
});

it('round-trips ZIP originals and relative links including archived pages, and refuses incomplete or corrupt restores atomically',async()=>{
  const a=await open(),id=await a.newPage();
  const [image,doc]=await a.attachFiles([file(),documentFile()],day);
  await a.attachFiles([file(),documentFile()],day,id);
  await a.setPage(id,{archived:true});
  await a.saveBlock({...doc,deleted:true},doc.text);
  const zip=await a.backup();
  const img=attachment(image.text)!,path=assetPath(img);
  const docPath=assetPath(attachment(doc.text)!);
  expect(await zip.file(day+'.md')!.async('string')).toContain('![桥.png]('+path+')');
  const markdown=await zip.file(/^Pages\/Archive\/.*\.md$/)[0].async('string');
  expect(markdown).toContain('[Menu.pdf](../../'+docPath+')');
  expect(markdown).toContain('![桥.png](../../'+path+')');
  expect(zip.file(/^Attachments\//)).toHaveLength(2);
  const bytes=await zip.generateAsync({type:'arraybuffer',compression:'DEFLATE'});
  const b=await open();
  await expect(b.restore(JSON.parse(await zip.file('notes-backup.json')!.async('string')))).rejects.toThrow(/ZIP/);
  const bad=png.slice();bad[29]++;
  zip.file(path,bad);
  await expect(b.restoreArchive(await zip.generateAsync({type:'arraybuffer'}))).rejects.toThrow(/integrity/);
  zip.remove(path);
  await expect(b.restoreArchive(await zip.generateAsync({type:'arraybuffer'}))).rejects.toThrow(/missing/);
  expect(await b.db.fileParts.count()).toBe(0);
  expect(await b.db.operations.count()).toBe(0);
  await b.restoreArchive(bytes);await idle(b);
  const cached=await b.db.fileParts.where('hash').equals(img.hash).first();
  await b.db.fileParts.update(cached!.id,{bytes:bad});
  await expect(b.readFile(img)).rejects.toThrow(/integrity/);
  await b.restoreArchive(bytes);await idle(b);
  expect(b.operations).toHaveLength(a.operations.length);
  expect(await b.db.fileParts.count()).toBe(2);
  expect(await b.readFile(img)).toEqual(png);
  expect(Buffer.compare(await b.readFile(attachment(doc.text)!),pdf)).toBe(0);
});

it('pastes after the active paragraph, previews, edits, reads, removes and undoes a photo in a Daily Note',async()=>{
  const a=await open();
  await a.writeParagraphs(['First','Second'].map((text,order)=>({
    text,order,style:'paragraph',id:crypto.randomUUID(),date:day,createdAt:new Date().toISOString(),
  })));
  mount(a);
  fireEvent.paste(screen.getByDisplayValue('First'),{clipboardData:{files:[file()]}});
  const photo=await photoReady();
  expect(a.notebook.blocks.find(b=>attachment(b.text))?.order).toBe(0.5);
  fireEvent.click(photo);
  expect(screen.getByRole('dialog',{name:'桥.png'})).toBeInTheDocument();
  click('Zoom in');click('Close');
  expect(screen.getByRole('link',{name:'Download 桥.png'})).toHaveAttribute('download','桥.png');
  click('Add caption');
  fireEvent.change(screen.getByLabelText('File caption'),{target:{value:'Fresh #Food'}});
  click('Save caption');
  await waitFor(()=>expect(a.notebook.blocks.some(b=>b.text.endsWith('Fresh #Food'))).toBe(true));
  click('Read');
  expect(await within(screen.getByLabelText('Daily note')).findByRole('img',{name:'Fresh #Food'},{timeout:3500})).toBeVisible();
  click('Edit');
  const article=(await photoReady()).closest('article')!;
  fireEvent.click(within(article).getByTitle('Block options'));
  fireEvent.click(within(article).getByText('Remove attachment'));
  fireEvent.click(await screen.findByText('Undo'));
  await photoReady();
  expect(URL.revokeObjectURL).toHaveBeenCalled();
});

it('accepts a PDF in the Page picker, pages through it, handles drops and keeps the original out of Daily Notes',async()=>{
  const a=await open(),id=await a.newPage();mount(a,id);
  const picker=screen.getByLabelText('Add images or PDFs');
  expect(picker.getAttribute('accept')).not.toContain('audio');
  fireEvent.change(picker,{target:{files:[documentFile()]}});
  const button=await within(screen.getByLabelText('Private page')).findByRole('button',{name:'Open Menu.pdf'},{timeout:3500});
  await waitFor(()=>expect(button).toBeEnabled());fireEvent.click(button);
  await waitFor(()=>expect(state.render).toHaveBeenCalledWith(1));
  click('Next ›');
  await waitFor(()=>expect(state.render).toHaveBeenCalledWith(2));
  click('Close');
  expect(state.destroy).toHaveBeenCalled();
  fireEvent.drop(screen.getByLabelText('Private page'),{dataTransfer:{files:[file()]}});
  await photoReady('Private page');
  expect(a.notebook.blocks).toEqual([]);
  expect(a.notebook.pageBlocks).toHaveLength(2);
  expect(document.body.textContent).not.toContain('lif-file:');
});
