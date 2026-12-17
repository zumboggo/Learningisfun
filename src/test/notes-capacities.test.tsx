import 'fake-indexeddb/auto';
import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import JSZip from 'jszip';
import CapacitiesImport from '@/features/notes/CapacitiesImport';
import { previewCapacities, type Preview } from '@/features/notes/capacities';
import { destinations, importSelected } from '@/features/notes/capacities-import';
import { NotesStore } from '@/features/notes/store';
import { attachment } from '@/features/notes/attachments';
import { indexPages } from '@/features/notes/pages';
import { tagsIn } from '@/features/notes/writing';
import { validateOperation } from '../../functions/private-notes/src/handler.js';

const execute=vi.hoisted(()=>vi.fn());
vi.mock('@/lib/appwrite',()=>({functions:{createExecution:execute}}));

const png=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/acUAAAAASUVORK5CYII='),c=>c.charCodeAt(0));
const md=(type:string,title:string,extra:string,body:string)=>"---\ntype: '"+type+"'\ntitle: "+title+"\n"+extra+"\n---\n\n"+body;
const day='2023-12-01';
async function bytes(text='Mix the ingredients.') {
  const zip=new JSZip(),root=zip.folder('Example')!;
  root.file('Recipes/Pear.md',md('Recipe',"'Chef''s pear'",[
    "collections: 'Fruit, Family'","tags: ['#Food', '#Family meal']",
    "createdAt: '2023-03-04T00:00:00.000Z'","lastUpdated: '2024-01-02T03:04:05.000Z'",
  ].join('\n'),text+'\n\n![image](../Images/Media/Fresh%20pear%20%281%29.png)\n[image - Notes](../Images/Fresh.md)\n\nSee [pear](../Pages/Pear.md).'));
  root.file('Pages/Pear.md',md('Page','Pear','tags: []','- [ ] Taste #Todo'));
  root.file('Pages/Long.md',md('Page','Long','tags: []','测试🥣'.repeat(18000)));
  root.file('DailyNotes/'+day+'.md',md('DailyNote','One',"date: '2023-11-30T16:00:00Z'\ntags: ['#Journal']",'Private #Todo'));
  root.file('DailyNotes/'+day+' (1).md',md('DailyNote','Two','tags: []','More writing'));
  root.file('DailyNotes/2024-01-01.md',md('DailyNote','Empty','tags: []',''));
  root.file('Images/Media/Fresh pear (1).png',png);
  root.file('Images/Fresh.md',md('Image','Fresh','tags: []','Media: ![Image](./Media/Fresh%20pear%20(1).png)'));
  root.file('PDFs/Media/Doc.pdf','%PDF-1.7\n% fixture\n%%EOF');
  root.file('PDFs/Doc.md',md('PDF','Local','url: null','Media: [PDF](./Media/Doc.pdf)'));
  root.file('PDFs/Link.md',md('PDF','External','url: https://example.invalid/a.pdf','Media: No file'));
  root.file('Templates/Review.md',md('Template','Review','tags: []','## Good things'));
  root.file('Audios/Sound.md',md('Audio','Sound','tags: []','Media: [Audio](./Media/a.mp3)'));
  root.file('Audios/Media/a.mp3','unsupported');
  root.file('Files/Media/Anything.md','unrelated');
  root.file('Pages/list.csv','title;path\nPear;./Pear.md');
  return zip.generateAsync({type:'arraybuffer',compression:'DEFLATE'});
}
const stores:NotesStore[]=[];
async function idle(s:NotesStore){while(s.busy)await new Promise(r=>setTimeout(r,2));}
async function open(){
  const s=new NotesStore(crypto.randomUUID());stores.push(s);
  await s.init();await idle(s);return s;
}
const select=(p:Preview,...folders:string[])=>new Set(p.items.filter(i=>folders.includes(i.folder)).map(i=>i.key));
beforeEach(()=>{
  if(!crypto.subtle)Object.defineProperty(crypto,'subtle',{value:webcrypto.subtle,configurable:true});
  Object.defineProperty(navigator,'onLine',{configurable:true,value:false});
  execute.mockClear();
  vi.stubGlobal('fetch',vi.fn(()=>{throw Error('Unexpected remote request');}));
});
afterEach(async()=>{
  cleanup();vi.unstubAllGlobals();
  for(const s of stores.splice(0)){await idle(s);s.close();}
  Object.defineProperty(navigator,'onLine',{configurable:true,value:true});
});

it('previews exported metadata, escaped links, local originals and external PDFs entirely offline',async()=>{
  const p=await previewCapacities(await bytes());
  expect(p).toMatchObject({images:1,pdfs:1,audio:1,emptyDays:1,repeatedDays:1});
  expect(p.items).toHaveLength(9);
  const recipe=p.items.find(i=>i.type==='Recipe')!;
  expect(recipe).toMatchObject({title:"Chef's pear",collections:['Fruit','Family'],tags:['Food','Family meal']});
  expect(recipe.files[0].name).toBe('Fresh pear (1).png');
  expect(recipe.pieces.map(b=>b.text).join('')).toContain('See pear.');
  expect(recipe.pieces.map(b=>b.text).join('')).not.toContain(' - Notes');
  expect(p.items.find(i=>i.title==='External')).toMatchObject({linkOnly:true,files:[]});
  expect(p.items.find(i=>i.title==='Local')?.files[0].ext).toBe('pdf');
  expect(p.items.filter(i=>i.kind==='day').map(i=>i.date)).toEqual([day,day]);
  expect(fetch).not.toHaveBeenCalled();expect(execute).not.toHaveBeenCalled();
});

it('imports only selected records, reuses labels, preserves prior writing and never schedules historical tasks',async()=>{
  const s=await open(),p=await previewCapacities(await bytes());
  await s.savePageLabel({id:'collection1-local',name:'fruit',icon:''});
  await s.writeParagraphs([{id:crypto.randomUUID(),date:day,createdAt:new Date().toISOString(),style:'paragraph',order:99,text:'Already here'}]);
  const chosen=select(p,'Recipes','DailyNotes','Templates');
  expect(await importSelected(s,p,chosen)).toBe(4);
  const [page]=s.notebook.pages;
  expect(s.notebook.pages).toHaveLength(1);
  expect(page).toMatchObject({title:"Chef's pear",typeId:'type1-recipe',updatedAt:'2024-01-02T03:04:05.000Z'});
  expect(page.collections).toContain('collection1-local');
  expect(s.notebook.templates.filter(t=>!t.deleted).map(t=>t.name)).toEqual(['Review']);
  expect(s.notebook.blocks.sort((a,b)=>a.order-b.order)[0].text).toBe('Already here');
  expect(s.notebook.blocks.every(b=>b.date===day)).toBe(true);
  expect(s.notebook.blocks.some(b=>b.text==='#Journal')).toBe(true);
  for(const b of s.notebook.blocks)await s.reconcileTask(b);
  expect(s.notebook.tasks).toEqual([]);
  expect(await s.db.fileParts.count()).toBe(1);
  expect(await s.readFile(p.items.find(i=>i.type==='Recipe')!.files[0])).toEqual(png);
  for(const op of s.operations)expect(()=>validateOperation(op)).not.toThrow();
  const zip=await s.backup(),b=await open();
  await b.restoreArchive(await zip.generateAsync({type:'arraybuffer'}));await idle(b);
  const previous=destinations(p.items,b.notebook,b.operations);
  expect([...previous.values()].filter(i=>i.blocked)).toHaveLength(4);
  const block=b.notebook.blocks.find(i=>i.text.includes('#Todo'))!;
  await b.reconcileTask(block);
  expect(b.notebook.tasks).toEqual([]);
  expect(b.notebook.pageBlocks.some(i=>attachment(i.text))).toBe(true);
});

it('preserves long text, deduplicates attachments and prevents repeated or changed exports from overwriting edits',async()=>{
  const s=await open(),p=await previewCapacities(await bytes());
  const chosen=select(p,'Pages','Images','Recipes','PDFs');
  await importSelected(s,p,chosen);
  expect(await s.db.fileParts.count()).toBe(2);
  expect(indexPages(s.notebook,tagsIn).find(e=>e.page.title==='Long')?.body).toBe('测试🥣'.repeat(18000));
  const page=s.notebook.pages.find(i=>i.typeId==='type1-recipe')!;
  await s.setPageTitle(page.id,'Local version');
  await s.flushDrafts();
  const before=s.operations.length;
  await expect(importSelected(s,p,chosen)).rejects.toThrow(/selection/i);
  const revised=await previewCapacities(await bytes('A new version'));
  const item=revised.items.find(i=>i.type==='Recipe')!;
  expect(destinations([item],s.notebook,s.operations).get(item.key)?.blocked).toContain('Source changed');
  await expect(importSelected(s,revised,new Set([item.key]))).rejects.toThrow();
  expect(s.operations).toHaveLength(before);
  expect(s.notebook.pages.find(i=>i.id===page.id)?.title).toBe('Local version');
});

it('rejects unsafe paths and unreadable files, with no partial records when an original fails verification',async()=>{
  const zip=new JSZip();zip.file('test/../Pages/P.md',md('Page','test','tags: []','content'));
  await expect(previewCapacities(await zip.generateAsync({type:'arraybuffer'}))).rejects.toThrow(/unsafe/i);
  await expect(previewCapacities(new ArrayBuffer(2))).rejects.toThrow();
  const p=await previewCapacities(await bytes()),s=await open();
  const ref=p.items.find(i=>i.title==='Local')!.files[0];
  p.assets.delete(ref.hash);
  await expect(importSelected(s,p,select(p,'PDFs','Recipes'))).rejects.toThrow(/missing/);
  expect(await s.db.operations.count()).toBe(0);expect(await s.db.fileParts.count()).toBe(0);
});

it('requires explicit review and confirmation and supports closing with no writes',async()=>{
  const s=await open(),close=vi.fn();
  const data=await bytes(),file=new File([data],'Export.zip');
  Object.defineProperty(file,'arrayBuffer',{value:async()=>data});
  const mount=async()=>{
    render(<CapacitiesImport store={s} close={close}/>);
    fireEvent.change(screen.getByLabelText('Capacities export ZIP'),{target:{files:[file]}});
    await screen.findByLabelText('Search preview');
  };
  const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}));
  await mount();
  expect(screen.getByRole('button',{name:'Review selection'})).toBeDisabled();
  click('Close importer');expect(close).toHaveBeenCalled();
  cleanup();
  await mount();
  fireEvent.change(screen.getByLabelText('Source folder'),{target:{value:'Pages'}});
  fireEvent.click(screen.getByLabelText('Select Pear'));
  click('Review selection');
  expect(await s.db.operations.count()).toBe(0);
  expect(execute).not.toHaveBeenCalled();expect(fetch).not.toHaveBeenCalled();
  click('Back');click('Review selection');click('Import into private Notes');
  await waitFor(()=>expect(screen.getByText('Import complete')).toBeVisible());
  expect(s.notebook.pages.map(p=>p.title)).toEqual(['Pear']);
  expect(s.notebook.tasks).toEqual([]);
});

it('syncs a multipage import without rebuilding after every cursor page or creating tasks on another device',async()=>{
  const zip=new JSZip();
  for(let n=0;n<160;n++)zip.file('Space/Pages/P'+n+'.md',md('Page','Note '+n,'tags: []','Paragraph '+n));
  zip.file('Space/DailyNotes/'+day+'.md',md('DailyNote','One','tags: []','Old #Todo'));
  const p=await previewCapacities(await zip.generateAsync({type:'arraybuffer'}));
  const s=await open(),other=await open();
  await importSelected(s,p,select(p,'Pages','DailyNotes'));
  const reload=vi.spyOn(other,'reload');
  const rows:ReturnType<typeof validateOperation>[]=[];
  execute.mockImplementation(async(name:string,request:string)=>{
    expect(name).toBe('private-notes');
    const body=JSON.parse(request);
    if(body.action==='append'){
      const verified=body.operations.map(validateOperation);
      rows.push(...verified);
      return {responseBody:JSON.stringify({accepted:verified.map((op:{id:string})=>op.id)})};
    }
    const start=Number(body.cursor||0),end=Math.min(rows.length,start+100);
    return {responseBody:JSON.stringify({operations:rows.slice(start,end),cursor:String(end),more:end<rows.length})};
  });
  Object.defineProperty(navigator,'onLine',{configurable:true,value:true});
  await s.sync();await other.sync();
  expect(s.status).toBe('Saved');
  expect(other.status).toBe('Saved');
  expect(other.notebook.pages).toHaveLength(160);
  expect(other.notebook.blocks[0].text).toBe('Old #Todo');
  expect(other.notebook.tasks).toEqual([]);
  expect(reload.mock.calls.length).toBeLessThanOrEqual(3);
  expect(rows).toHaveLength(321);
});
