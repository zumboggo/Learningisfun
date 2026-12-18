import 'fake-indexeddb/auto';
import { useEffect, useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotesPage } from '@/pages/NotesPage';
import { NotesStore } from '@/features/notes/store';
import { type Block, materialize, tagsIn, validateBackup } from '@/features/notes/model';
import { indexPages, pageMarkdown, partId } from '@/features/notes/pages';
import { asTemplate, continueList, documentPieces, placedBlocks, tagIndex, tagSpans, pageRef } from '@/features/notes/writing';
import { convertLine, triggerAt } from '@/features/notes/slash';
import { ReadText } from '@/features/notes/WritingTools';
import { validateOperation } from '../../functions/private-notes/src/handler.js';

const state = vi.hoisted(()=>({store:null as NotesStore|null, execute:vi.fn()}));
vi.mock('@/features/notes/use-notes',()=>({useNotes:()=>{
  const [,refresh]=useState(0);
  useEffect(()=>state.store?.subscribe(()=>refresh(n=>n+1)),[]);
  return {allowed:true,store:state.store,error:''};
}}));
vi.mock('@/lib/appwrite',()=>({functions:{createExecution:state.execute}}));
vi.mock('@/features/notes/boards',()=>({listNoteBoards:async()=>[]}));

const date='2026-12-05';
let store:NotesStore;
const block=(text:string,order=1):Block=>({id:crypto.randomUUID(),date,createdAt:new Date().toISOString(),order,style:'paragraph',text});
const mount=(page='')=>render(<MemoryRouter initialEntries={['/notes?date='+date+(page?'&page='+page:'')]}><NotesPage/></MemoryRouter>);
const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}));
const change=(field:HTMLElement,value:string)=>fireEvent.change(field,{target:{value}});
beforeEach(async()=>{
  Object.defineProperty(navigator,'onLine',{configurable:true,value:false});
  Element.prototype.scrollIntoView=vi.fn();
  store=state.store=new NotesStore(crypto.randomUUID());
  await store.init();
  while(store.busy) await new Promise(resolve=>setTimeout(resolve,2));
});
afterEach(async()=>{
  cleanup();
  while(store.busy) await new Promise(resolve=>setTimeout(resolve,2));
  store.close();
  state.store=null;
  Object.defineProperty(navigator,'onLine',{configurable:true,value:true});
});

it('recognizes attached, punctuated, adjacent, multiword and Chinese tags without indexing URL fragments or code',()=>{
  expect(tagsIn('After.#Stories#Friend "Hello"#Stories\n故事#生活 #[Family meal] #STORIES https://x.test/#web \x60#code\x60 ## Title'))
    .toEqual(['stories','friend','生活','family meal']);
  expect(tagSpans('test#Stories#Stories').map(t=>t.start)).toEqual([4,12]);
});
it('keeps local checklist items and incidental hashtags out of Planning while honoring explicit daily tasks',async()=>{
  await store.writeParagraphs([block('- [ ] Local\n- [x] Done'),block('Text.#Todo'),block('#Family#Todo'),block('Call #Todo')]);
  await store.sync();
  expect(store.notebook.tasks.map(t=>t.text)).toEqual(['Call']);
  expect(continueList('7. Seven')).toMatchObject({prefix:'8. '});
  expect(continueList('- [x] Read')).toMatchObject({prefix:'- [ ] '});
  expect(continueList('- [ ] ')).toMatchObject({empty:true});
});
it('shows complete passages in date order and jumps to the exact source',async()=>{
  await store.writeParagraphs([{...block('Old story.#Stories'),date:'2024-12-30'},block('New story #STORIES')]);
  mount();
  click('Tags');
  click('#stories · 2');
  const dates=()=>Array.from(document.querySelectorAll('.nw-reader time'),n=>n.getAttribute('datetime'));
  expect(dates()).toEqual([date,'2024-12-30']);
  change(screen.getByLabelText('Reading order'),'oldest');
  expect(dates()).toEqual(['2024-12-30',date]);
  click('Open daily note 2024-12-30');
  await waitFor(()=>expect(screen.getByDisplayValue('Old story.#Stories')).toHaveFocus());
});
it('avoids double counting a page tag and its inline matches and excludes archived and trashed pages',async()=>{
  const id=await store.newPage();
  await store.setPage(id,{tags:['Stories']});
  await store.writeParagraphs([{...block('Story #Stories #Dreams'),id:partId(id)},{...block('And another',2),id:partId(id)}]);
  const index=tagIndex(store.notebook);
  expect(index.get('stories')).toHaveLength(1);
  expect(index.get('stories')![0].blocks).toHaveLength(2);
  expect(index.get('dreams')![0].blocks).toHaveLength(1);
  await store.setPage(id,{archived:true});
  expect(tagIndex(store.notebook).size).toBe(0);
  await store.setPage(id,{archived:false,trashed:true});
  expect(tagIndex(store.notebook).size).toBe(0);
});
it('converts a paragraph to a private page with a stable, rename-safe return link',async()=>{
  const original=block('Observations about class #Teaching');
  await store.saveBlock(original);
  mount();
  fireEvent.click(screen.getAllByLabelText('Block options')[0]);
  click('Turn into Page');
  const dialog=await screen.findByRole('dialog',{name:'Turn into Page'});
  change(within(dialog).getByLabelText('New page title'),'Teaching notes');
  fireEvent.click(within(dialog).getByRole('button',{name:'Create page'}));
  await screen.findByLabelText('Page title');
  expect(store.notebook.pageBlocks[0].text).toBe(original.text);
  expect(pageRef.exec(store.notebook.blocks[0].text)?.[2]).toBe(store.notebook.pages[0].id);
  change(screen.getByLabelText('Page title'),'Renamed');
  await waitFor(()=>expect(store.notebook.pages[0].title).toBe('Renamed'));
  click('Day');
  fireEvent.click(await screen.findByRole('button',{name:/Renamed/}));
  expect(await screen.findByLabelText('Page title')).toHaveValue('Renamed');
});
it('keeps original tasks and writing and refuses stale or failed conversions without altering the source',async()=>{
  const task=block('Teach #Todo'),writing={...block('Draft'),style:'writing' as const,sessionId:'first'};
  await store.writeParagraphs([task,writing]);
  await store.turnIntoPage(task,'Lesson',false);
  await store.turnIntoPage(writing,'Journal',false);
  expect(store.notebook.tasks).toHaveLength(1);
  expect(store.notebook.blocks.map(b=>b.text).sort()).toEqual(['Draft','Teach #Todo']);
  await expect(store.turnIntoPage({...task,text:'stale'},'Stale',false)).rejects.toThrow(/changed/);
  const other=block('Keep this');
  await store.writeParagraphs([other]);
  vi.spyOn(store.db.operations,'bulkAdd').mockRejectedValueOnce(Error('quota'));
  await expect(store.turnIntoPage(other,'Oops',false)).rejects.toThrow(/quota/);
  expect(store.notebook.pages).toHaveLength(2);
  expect(store.notebook.blocks.find(b=>b.id===other.id)?.text).toBe(other.text);
});
it('renders safe Markdown, checklists, links and tables without injecting HTML',()=>{
  const check=vi.fn();
  render(<ReadText pages={[]} check={check} onTag={vi.fn()} openPage={vi.fn()}
    text={'**Bold** *emphasis* ~~old~~\n> A quote\n- [ ] Learn\n|A|B|\n|---|---|\n|1|2|\n<img src=x> [safe](https://example.org) [bad](javascript:alert(1))'} />);
  expect(document.querySelector('strong')).toHaveTextContent('Bold');
  expect(document.querySelector('em')).toHaveTextContent('emphasis');
  expect(document.querySelector('blockquote')).toHaveTextContent('A quote');
  expect(screen.getByRole('table')).toHaveTextContent('AB12');
  expect(screen.getAllByRole('link')).toHaveLength(1);
  expect(document.querySelector('img')).toBeNull();
  fireEvent.click(screen.getByRole('checkbox'));
  expect(check).toHaveBeenCalledWith(2);
});
it('toggles a checklist, continues it and preserves its state after syncing',async()=>{
  await store.writeParagraphs([block('- [ ] Read')]);
  mount();
  fireEvent.click(screen.getByRole('checkbox',{name:'Checklist item 1'}));
  await waitFor(()=>expect(store.notebook.blocks[0].text).toBe('- [x] Read'));
  const field=screen.getByDisplayValue('- [x] Read') as HTMLTextAreaElement;
  fireEvent.focus(field);
  field.setSelectionRange(10,10);
  fireEvent.keyDown(field,{key:'Enter'});
  await waitFor(()=>expect(store.notebook.blocks[0].text).toBe('- [x] Read\n- [ ] '));
  cleanup();
  await store.sync();
  expect(store.notebook.tasks).toHaveLength(0);
  expect(store.notebook.blocks[0].text).toBe('- [x] Read\n- [ ] ');
});
it('inserts a slash template at the correct position and leaves checked source items untouched',async()=>{
  const original={...block('Morning'),style:'heading' as const};
  const checklist=block('- [x] Read\n- [ ] Walk',2);
  const template=asTemplate([original,checklist]);
  expect(template).toBe('## Morning\n\n- [ ] Read\n- [ ] Walk');
  expect(checklist.text).toContain('[x]');
  await store.change('template','ritual',{name:'Ritual',text:template});
  await store.writeParagraphs([block('/Ritual'),block('After',2)]);
  mount();
  const input=screen.getByDisplayValue('/Ritual');
  fireEvent.focus(input);
  fireEvent.keyDown(input,{key:'Enter'});
  await waitFor(()=>expect(store.notebook.blocks).toHaveLength(3));
  const ordered=[...store.notebook.blocks].sort((a,b)=>a.order-b.order);
  expect(ordered[0]).toMatchObject({text:'Morning',style:'heading'});
  expect(ordered.map(b=>b.text)).toEqual(['Morning','- [ ] Read\n- [ ] Walk','After']);
});
it('preserves a long Unicode paragraph through storage, export, duplication, backup and validation',async()=>{
  const id=await store.newPage();
  const text=('家'.repeat(7999)+'🎒').repeat(197);
  const pieces=documentPieces(text);
  expect(pieces.length).toBeGreaterThan(190);
  expect(pieces.every(p=>p.text.length<=8000&&!/[\uD800-\uDBFF]$/.test(p.text))).toBe(true);
  await store.writeParagraphs(placedBlocks(pieces,date,id,0));
  await store.newPage(store.notebook.pages[0]);
  await store.sync();
  const ops=store.operations.map(op=>validateOperation(op));
  const book=materialize(validateBackup({version:1,operations:ops}));
  expect(indexPages(book,tagsIn).every(entry=>entry.body===text)).toBe(true);
  expect(pageMarkdown(book).every(file=>file.text.endsWith(text))).toBe(true);
  expect(book.blocks).toHaveLength(0);
});
it('supports a large paste without mounting an editor for every paragraph',async()=>{
  const id=await store.newPage();
  mount(id);
  const input=screen.getByLabelText('Note block');
  fireEvent.focus(input);
  const text='x'.repeat(210000);
  fireEvent.paste(input,{clipboardData:{getData:()=>text}});
  await waitFor(()=>expect(store.notebook.pageBlocks.length).toBeGreaterThan(20));
  expect(screen.getAllByLabelText('Note block').length).toBeLessThanOrEqual(20);
  expect(indexPages(store.notebook,tagsIn)[0].body).toBe(text);
});

it('formats selected words, reads the result and searches across distant sections', async()=>{
  const id=await store.newPage();
  const ordered=Array.from({length:45},(_,i)=>({...block('Paragraph '+i,i+1),id:partId(id)}));
  await store.writeParagraphs(ordered);
  mount(id);
  const field=screen.getByDisplayValue('Paragraph 0') as HTMLTextAreaElement;
  fireEvent.focus(field);
  field.setSelectionRange(0,9);
  fireEvent.keyDown(field,{ctrlKey:true,key:'b'});
  await waitFor(()=>expect(store.notebook.pageBlocks.find(b=>b.id===ordered[0].id)?.text).toBe('**Paragraph** 0'));
  click('Read');
  expect(document.querySelector('.nw-document strong')).toHaveTextContent('Paragraph');
  change(screen.getByLabelText('Find in this note'),'Paragraph 42');
  click('Edit this paragraph ↗');
  await waitFor(()=>expect(screen.getByDisplayValue('Paragraph 42')).toHaveFocus());
});

it('prepares a reusable page snapshot without changing the source',async()=>{
  const page=await store.newPage();
  await store.setPageTitle(page,'Weekly plan');
  await store.writeParagraphs([{...block('Goals'),style:'heading',id:partId(page)},
    {...block('- [x] Read',2),id:partId(page)}]);
  mount(page);
  fireEvent.click(screen.getByLabelText('Page actions'));
  const menu=screen.getByLabelText('Page actions').closest('details')!;
  fireEvent.click(within(menu).getByRole('button',{name:'Save as template…'}));
  expect(screen.getByLabelText('Template text')).toHaveValue('## Goals\n\n- [ ] Read');
  click('Save template');
  await waitFor(()=>expect(store.notebook.templates.find(t=>t.name==='Weeklyplan')?.text).toBe('## Goals\n\n- [ ] Read'));
  expect(store.notebook.pageBlocks.find(b=>b.order===2)?.text).toBe('- [x] Read');
});

it('exports relative Markdown links between Pages even after the target is renamed and archived',async()=>{
  const page=await store.newPage();
  const original={...block('Try ginger'),id:partId(page)};
  await store.writeParagraphs([original]);
  const id=await store.turnIntoPage(original,'Recipe',false);
  await store.setPageTitle(id,'Red lentils');
  await store.setPage(id,{archived:true});
  const md=pageMarkdown(store.notebook).find(f=>f.id===page);
  expect(md?.text).toContain('[Red lentils](Archive/Red%20lentils%20-%20'+id+'.md)');
});

it('inserts a Page block at the drop line, keeps its draft and leaves other Pages untouched',async()=>{
 const page=await store.newPage(), other=await store.newPage();
 const rows=['One','Two','Three','Four'].map((text,i)=>({...block(text,i+1),id:partId(page)}));
 const outside={...block('Outside'),id:partId(other)};
 await store.writeParagraphs([...rows,outside]);
 await store.saveBlock({...rows[3],text:'Edited'},'Four');
 await store.reorderBlocks(rows[3],rows[1],'before');
 await store.reload();
 const entries=indexPages(store.notebook,tagsIn);
 expect(entries.find(e=>e.page.id===page)?.body).toBe('One\nEdited\nTwo\nThree');
 expect(entries.find(e=>e.page.id===other)?.body).toBe('Outside');
 await expect(store.reorderBlocks(rows[1],outside,'after')).rejects.toThrow('same note');
 expect(store.notebook.blocks).toEqual([]);
});

it('filters slash commands, leaves the caret on an empty toggle, and accepts immediate typing',async()=>{
  mount();
  const field=screen.getByLabelText('Note block') as HTMLTextAreaElement;
  fireEvent.focus(field);
  change(field,'/');
  const menu=screen.getByRole('listbox',{name:'Block commands and templates'});
  expect(within(menu).getByRole('option',{name:'Toggle'})).toHaveAttribute('aria-selected','true');
  expect(within(menu).getByRole('option',{name:'Daily template'})).toBeInTheDocument();
  change(field,'/ToG');
  expect(screen.getAllByRole('option').filter(el=>el.closest('[role=listbox]'))).toHaveLength(1);
  fireEvent.keyDown(field,{key:'Enter'});
  expect(field).toHaveValue('');
  expect(field).toHaveAttribute('placeholder','Toggle title…');
  change(field,'Plans');
  await waitFor(()=>expect(store.notebook.blocks[0]?.text).toBe('Plans'));
  const id=store.notebook.blocks[0].id;
  expect(store.notebook.layout.get(id)?.toggle).toBe(true);
  fireEvent.keyDown(field,{key:'Enter'});
  await waitFor(()=>expect(store.notebook.blocks).toHaveLength(2));
  expect(store.notebook.layout.get(store.notebook.blocks[1].id)?.depth).toBe(1);
  expect(store.notebook.conflicts).toEqual([]);
});

it('uses the arrow keys to select a heading and keeps the heading style when typing immediately',async()=>{
  mount();
  const field=screen.getByLabelText('Note block');
  fireEvent.focus(field);
  change(field,'/');
  fireEvent.keyDown(field,{key:'ArrowDown'});
  fireEvent.keyDown(field,{key:'ArrowDown'});
  expect(within(screen.getByRole('listbox')).getByRole('option',{name:'Heading'})).toHaveAttribute('aria-selected','true');
  fireEvent.keyDown(field,{key:'Enter'});
  change(field,'Weekend');
  await waitFor(()=>expect(store.notebook.blocks[0]).toMatchObject({text:'Weekend',style:'heading'}));
  expect(store.notebook.blocks).toHaveLength(1);
});

it('converts text before the slash into a local Todo and only schedules an explicit Planning task',async()=>{
  const one=block('Read'),two=block('Call',2);
  await store.writeParagraphs([one,two]);
  mount();
  const field=screen.getByDisplayValue('Read');
  fireEvent.focus(field);
  change(field,'Read /todo');
  fireEvent.click(screen.getByRole('option',{name:'Todo'}));
  await waitFor(()=>expect(store.notebook.blocks[0].text).toBe('- [ ] Read'));
  fireEvent.blur(field);
  fireEvent.click(screen.getByRole('checkbox',{name:'Checklist item 1'}));
  await waitFor(()=>expect(store.notebook.blocks[0].text).toBe('- [x] Read'));
  expect(store.notebook.tasks).toHaveLength(0);
  const next=screen.getByDisplayValue('Call');
  fireEvent.focus(next);
  change(next,'Call /task');
  fireEvent.keyDown(next,{key:'Enter'});
  await waitFor(()=>expect(store.notebook.tasks[0]).toMatchObject({blockId:two.id,text:'Call'}));
  expect(store.notebook.tasks).toHaveLength(1);
});

it('offers a clickable saved template by plain prefix without taking over normal Enter',async()=>{
  await store.change('template','ritual',{name:'Ritual',text:'## Morning\n\n- [ ] Read'});
  await store.writeParagraphs([block('Before'),block('Replace',2),block('After',3)]);
  mount();
  const target=screen.getByDisplayValue('Replace');
  fireEvent.focus(target);
  change(target,'riT');
  fireEvent.click(screen.getByRole('option',{name:'Ritual template'}));
  const ordered=()=>[...store.notebook.blocks].sort((a,b)=>a.order-b.order);
  await waitFor(()=>expect(ordered().map(b=>b.text)).toEqual(['Before','Morning','- [ ] Read','After']));
  expect(ordered()[1].style).toBe('heading');
  const last=screen.getByDisplayValue('After');
  fireEvent.focus(last);
  change(last,'Daily');
  expect(screen.getByRole('option',{name:'Daily template'})).toHaveAttribute('aria-selected','false');
  fireEvent.keyDown(last,{key:'Enter'});
  await waitFor(()=>expect(ordered().at(-1)?.text).toBe('Daily'));
  expect(ordered()).toHaveLength(4);
});

it('inserts Daily at the cursor in a nested Page and retains the surrounding text and depth',async()=>{
  const page=await store.newPage();
  const [parent,inside,after]=['Parent','Here','After'].map((text,i)=>({...block(text,i+1),id:partId(page)}));
  await store.writeParagraphs([parent,inside,after]);
  await store.editOutline(inside,{type:'indent'});
  mount(page);
  const input=screen.getByDisplayValue('Here') as HTMLTextAreaElement;
  act(()=>input.focus());
  change(input,'Here /dai next');
  act(()=>{
    input.setSelectionRange(9,9);
    fireEvent.select(input);
  });
  fireEvent.click(screen.getByRole('option',{name:'Daily template'}));
  await waitFor(()=>expect(store.notebook.pageBlocks).toHaveLength(8));
  const ordered=[...store.notebook.pageBlocks].sort((a,b)=>a.order-b.order);
  expect(ordered.map(b=>b.text)).toEqual(['Parent','Here','Priorities','Schedule','Notes','Reflection','next','After']);
  expect(ordered.slice(1,-1).every(b=>store.notebook.layout.get(b.id)?.depth===1)).toBe(true);
  expect(store.notebook.blocks).toEqual([]);
});

it('dismisses with Escape and ignores URLs, dates, composition and unsupported Planning destinations',async()=>{
  const page=await store.newPage();
  mount(page);
  const field=screen.getByLabelText('Note block');
  fireEvent.focus(field);
  for(const value of ['https://example.org/tog','12/','1/2','files/dai','/unknown']){
    change(field,value);
    expect(screen.queryByRole('listbox')).toBeNull();
  }
  change(field,'/');
  expect(screen.queryByRole('option',{name:/Planning task/})).toBeNull();
  fireEvent.keyDown(field,{key:'Escape'});
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(field).toHaveValue('/');
  fireEvent.compositionStart(field);
  change(field,'/tog');
  fireEvent.keyDown(field,{key:'Enter',isComposing:true});
  expect(screen.queryByRole('listbox')).toBeNull();
  fireEvent.compositionEnd(field);
  expect(screen.getByRole('option',{name:'Toggle'})).toBeInTheDocument();
  await waitFor(()=>expect(store.notebook.pageBlocks[0]?.text).toBe('/tog'));
});

it('formats only the current line and removes the command without duplicating spaces',()=>{
  const text='Before\nFind /b seeds\nAfter';
  const trigger=triggerAt(text,text.indexOf(' seeds'),true)!;
  expect(convertLine(text,trigger,'bullet').text).toBe('Before\n- Find seeds\nAfter');
  expect(convertLine(text,trigger,'number').text).toBe('Before\n1. Find seeds\nAfter');
  expect(convertLine(text,trigger,'quote').text).toBe('Before\n> Find seeds\nAfter');
});
