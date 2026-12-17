import { useMemo, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useNotes } from '@/features/notes/use-notes';
import { type Block, type Template, type NoteTask, noteDay, shiftDay, tagsIn, matchesSearch } from '@/features/notes/model';
import type { NotesStore } from '@/features/notes/store';
import { documentBlocks } from '@/features/notes/document-flow';
import { listNoteBoards, type NoteBoard } from '@/features/notes/boards';
import '@/features/notes/notes.css';
import { initialFilters, indexPages, matchesPage, ownerPage, partId } from '@/features/notes/pages';
import { PageHeading, PageLibrary, PageRows } from '@/features/notes/PageLibrary';
const newBlock = (date: string, order = Date.now(), page = ''): Block => ({ id: page ? partId(page) : crypto.randomUUID(), date, order, text:'', style:'paragraph', createdAt:new Date().toISOString() });
const dateLabel = (date: string) => new Date(date + 'T12:00:00Z').toLocaleDateString('en-GB',{ weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC' });
function Highlight({text,query}:{text:string;query:string}) {
 const words = query.trim().split(/\s+/).filter(Boolean).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 if (!words.length) return <>{text}</>;
 const pattern = new RegExp('(' + words.join('|') + ')','gi'); return <>{text.split(pattern).map((s,i)=>i%2?<mark key={i}>{s}</mark>:s)}</>;
}
function NoteIcon({name}:{name:'search'|'calendar'|'settings'}) {
 return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{name==='search'?<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>:name==='calendar'?<><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 11h16"/></>:<><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>}</svg>;
}
function InlineNote({text}:{text:string}) {
 return <>{text.split(/((?:^|\s)#[\p{L}\p{N}_-]+)/gu).map((part,i)=>/^(?:\s)?#/.test(part)?<span className="notes-inline-tag" key={i}>{part}</span>:part)}</>;
}
function closeNotePopovers(){document.querySelectorAll<HTMLDetailsElement>('.notes-popover[open]').forEach(menu=>menu.open=false);}
function NoteBlock({block,store,task,templates,allTags,onTag,onInsert,onMove,onDelete,focusId,onBoundary,showPlaceholder,report}:{block:Block;store:NotesStore;task?:NoteTask;templates:Template[];allTags:string[];onTag:(tag:string)=>void;onInsert:(block:Block,text?:string)=>void;onMove:(id:string,direction:number)=>void;onDelete:(block:Block)=>void;focusId:string;onBoundary:(block:Block,direction:number,merge:boolean)=>void;showPlaceholder:boolean;report:(message:string)=>void}) {
 const [text,setText] = useState(block.text), [expanded,setExpanded] = useState(block.id===focusId), [focused,setFocused] = useState(false);
 const [writingTitle,setWritingTitle]=useState(block.title||'');useEffect(()=>{if(!focused)setWritingTitle(block.title||'');},[block.title,focused]);
 const [checked,setChecked]=useState(!!task?.done);useEffect(()=>setChecked(!!task?.done),[task?.done]);
 const field = useRef<HTMLTextAreaElement>(null); const latest = useRef(block); latest.current = {...block,text,...(block.style==='writing'?{title:writingTitle}:{})};
 const base = useRef(block.text), saveQueue = useRef(Promise.resolve());
 useEffect(()=>{if(!focused){setText(block.text);base.current=block.text;}},[block.text,focused]);
 useEffect(()=>{if(focusId===block.id){setExpanded(true);requestAnimationFrame(()=>{document.getElementById('block-'+block.id)?.scrollIntoView({block:'center'});field.current?.focus();});}},[focusId,block.id]);
 useLayoutEffect(()=>{
  const element=field.current;if(!element)return;
  const resize=()=>{element.style.height='0px';element.style.height=Math.max(32,element.scrollHeight)+'px';};
  resize();let width=element.clientWidth,frame=0;
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(()=>{if(element.clientWidth!==width){width=element.clientWidth;cancelAnimationFrame(frame);frame=requestAnimationFrame(resize);}});observer?.observe(element);
  return ()=>{observer?.disconnect();cancelAnimationFrame(frame);};
 },[text,expanded,block.style]);
 const commit = (value:string, patch:Partial<Block>={}) => {
  const before=base.current; base.current=value; const updated={...latest.current,...patch,text:value}; latest.current=updated;
  saveQueue.current=saveQueue.current.then(()=>store.saveBlock(updated,before)).catch(err=>report(err.message));
 };
 const update = (value:string) => {setText(value);commit(value);};
 const key = (event:KeyboardEvent<HTMLTextAreaElement>) => {
  if(event.nativeEvent.isComposing||event.keyCode===229)return;
  const start=event.currentTarget.selectionStart,end=event.currentTarget.selectionEnd;
  if(!event.shiftKey&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&start===end&&((start===0&&(event.key==='Backspace'||event.key==='ArrowUp'))||(end===text.length&&event.key==='ArrowDown'))){
   event.preventDefault();void saveQueue.current.then(()=>onBoundary({...latest.current,text},event.key==='ArrowDown'?1:-1,event.key==='Backspace'));return;
  }
  if(event.key==='Enter'&&!event.shiftKey&&block.style!=='writing'){
   event.preventDefault();
   if(!text.trim()){update(text.slice(0,start)+'\n'+text.slice(end));requestAnimationFrame(()=>field.current?.setSelectionRange(start+1,start+1));return;}
   const after=text.slice(end);update(text.slice(0,start));
   void saveQueue.current.then(()=>onInsert({...block,order:latest.current.order},after));
  }
 };
 const templateQuery = text.match(/^\/([^\s]*)$/)?.[1]?.toLowerCase();
 const tagQuery = text.match(/(?:^|\s)#([\p{L}\p{N}_-]*)$/u)?.[1]?.toLowerCase();
 const editor = <>
  {block.style==='writing'&&<input className="notes-writing-title" aria-label="Writing title" value={writingTitle} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} onChange={e=>{setWritingTitle(e.target.value);commit(text,{title:e.target.value});}}/>}
  <div className={'notes-text-layer'+(focused?' is-editing':'')}><div className="notes-text-mirror" aria-hidden="true"><InlineNote text={text}/>{text.endsWith('\n')?'\u200b':''}</div><textarea ref={field} aria-label={block.style==='writing'?'Saved writing':'Note block'} placeholder={showPlaceholder?"Start writing…":""} value={text} maxLength={40000} rows={1} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} onChange={e=>update(e.target.value)} onKeyDown={key}/></div>
  {focused&&templateQuery!==undefined&&<div className="notes-suggestions">{templates.filter(t=>t.name.toLowerCase().startsWith(templateQuery)).map(t=><button key={t.id} onMouseDown={e=>e.preventDefault()} onClick={()=>{const chunks=t.text.split(/\n\s*\n/).filter(Boolean);if(!chunks.length)return;const first=chunks.shift()!;const heading=/^#{1,3}\s/.test(first);const value=first.replace(/^#{1,3}\s/,'');setText(value);commit(value,{style:heading?'heading':'paragraph'});let order=block.order;for(const chunk of chunks)onInsert({...block,order:order+=0.001},chunk);}}>/{t.name}</button>)}</div>}
  {focused&&tagQuery!==undefined&&<div className="notes-suggestions">{allTags.filter(t=>t.startsWith(tagQuery)&&t!==tagQuery).slice(0,8).map(t=><button key={t} onMouseDown={e=>e.preventDefault()} onClick={()=>update(text.replace(/#[\p{L}\p{N}_-]*$/u,'#'+t+' '))}>#{t}</button>)}</div>}
 </>;
 return <article id={'block-'+block.id} className={`notes-block ${block.style} ${task&&!task.detached&&!task.removed?'has-task ':''}${checked&&task&&!task.detached&&!task.removed?'completed':''}`}>
  <details className="notes-popover notes-block-menu"><summary aria-label="Block options" title="Block options">⋮</summary><div className="notes-menu-content" role="group" aria-label="Block options">
   {block.style!=='writing'&&<label>Style <select aria-label="Block style" value={block.style} onChange={e=>{commit(text,{style:e.target.value as Block['style']});closeNotePopovers();}}><option value="paragraph">Paragraph</option><option value="heading">Heading</option></select></label>}
   {tagsIn(text).map(tag=><button key={tag} onClick={()=>{onTag(tag);closeNotePopovers();}}>View #{tag}</button>)}
   {[...new Set(text.match(/https?:\/\/[^\s<>]+/g)||[])].map(url=><a key={url} href={url} target="_blank" rel="noopener noreferrer">Open {url.length>35?url.slice(0,32)+'…':url}</a>)}
   <button onClick={()=>{onMove(block.id,-1);closeNotePopovers();}}>Move up</button><button onClick={()=>{onMove(block.id,1);closeNotePopovers();}}>Move down</button>
   {!!text.trim()&&<button onClick={()=>{onDelete({...block,text});closeNotePopovers();}}>Delete block</button>}
   {task&&!task.detached&&!task.removed&&<button onClick={()=>{if(confirm('Unlink this task? The Planning item and this note will both be kept.'))void store.setTask(task.id,{detached:true}).catch(err=>report(err.message));closeNotePopovers();}}>Unlink task</button>}
  </div></details>
  {task&&!task.detached&&!task.removed&&<input className="notes-task-check" type="checkbox" aria-label="Complete note task" checked={checked} onChange={e=>{const value=e.target.checked;setChecked(value);void store.complete(task.id,value).catch(err=>{setChecked(!value);report(err.message);});}}/>}
  {block.style==='writing'?<details open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)}><summary>{block.title||'Dangerous Writing'}</summary><p className="notes-writing-meta">{text.trim().split(/\s+/).filter(Boolean).length} words{block.duration?` · ${block.duration} min`:''}</p>{editor}</details>:editor}

 </article>;
}
export function NotesPage(){
 const {store,error,allowed}=useNotes();const [params,setParams]=useSearchParams();const candidate=params.get('date');const day=candidate&&/^\d{4}-\d{2}-\d{2}$/.test(candidate)&&!Number.isNaN(Date.parse(candidate+'T12:00:00Z'))?candidate:noteDay();
 const pageKey=params.get('page') || '';
 const view=pageKey?'page':params.get('view')||'day';
 const [filters,setFilters]=useState(initialFilters);
 const [month,setMonth]=useState(day.slice(0,7)),[tag,setTag]=useState(''),[query,setQuery]=useState('');
 const [undoLinked,setUndoLinked]=useState(false);
 const [settings,setSettings]=useState(false),[boards,setBoards]=useState<NoteBoard[]>([]),[message,setMessage]=useState(''),[undo,setUndo]=useState<Block|null>(null);
 const [blank,setBlank]=useState(()=>newBlock(day,Date.now(),pageKey)),[focusId,setFocusId]=useState(params.get('block')||'');
 const [templateId,setTemplateId]=useState('daily'),[templateName,setTemplateName]=useState('Daily'),[templateText,setTemplateText]=useState('## Priorities\n\n## Schedule\n\n## Notes\n\n## Reflection');
 const loadedBoardUser=useRef('');
 useEffect(()=>{
  const outside=(event:PointerEvent)=>document.querySelectorAll<HTMLDetailsElement>('.notes-popover[open]').forEach(menu=>{if(!menu.contains(event.target as Node))menu.open=false;});
  const escape=(event:globalThis.KeyboardEvent)=>{if(event.key!=='Escape')return;const menus=[...document.querySelectorAll<HTMLDetailsElement>('.notes-popover[open]')];if(menus.length){event.preventDefault();closeNotePopovers();menus.at(-1)?.querySelector<HTMLElement>('summary')?.focus();}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
  return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
 },[]);
 useEffect(()=>{setBlank(newBlock(day,Date.now(),pageKey));setMonth(day.slice(0,7));},[day,pageKey]);
 useEffect(()=>{setFocusId(params.get('block')||'');setSettings(false);setUndo(null);setMessage('');},[params]);
 useEffect(()=>{if(!store||loadedBoardUser.current===store.userId)return;loadedBoardUser.current=store.userId;void listNoteBoards(store.userId).then(async list=>{setBoards(list);if(!store.notebook.settings.defaultBoardId&&list.length)await store.change('settings','preferences',{defaultBoardId:list[0].id});}).catch(e=>setMessage(e.message));},[store]);
 const savedBlocks = pageKey ? store?.notebook.pageBlocks : store?.notebook.blocks;
 useEffect(()=>{if(savedBlocks?.some(b=>b.id===blank.id))setBlank(newBlock(day,Date.now(),pageKey));},[savedBlocks,blank.id,day,pageKey]);
 const entries = useMemo(()=>store ? indexPages(store.notebook,tagsIn) : [],[store,store?.notebook]);
 const activeEntries = entries.filter(e=>!e.page.archived && !e.page.trashed);
 const currentPage = pageKey ? entries.find(e=>e.page.id===pageKey) : undefined;
 const setView=(name:string)=>{closeNotePopovers();if(name==='pages'&&view==='pages')setFilters(initialFilters);setParams({date:day,...(name==='day'?{}:{view:name})});};
 const openPage=(id:string)=>{closeNotePopovers();setParams({date:day,page:id});};
 if(!allowed)return <Navigate to="/dashboard" replace/>;
 if(!store)return <div className="notes-workspace"><h1>Notes</h1><p role="status">{error||'Opening your private notebook…'}</p></div>;
 const notebook=store.notebook,blocks=notebook.blocks.filter(b=>!b.deleted&&b.text.trim()),dayBlocks=(savedBlocks||[]).filter(b=>!b.deleted&&(pageKey?ownerPage(b.id)===pageKey:b.date===day)).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
 const editingBlocks=ownerPage(blank.id)===pageKey && blank.date===day ? documentBlocks(dayBlocks,blank,focusId) : [];
 const pageActions={store,report:setMessage,open:openPage};
 const pageMatches=activeEntries.filter(entry=>view==='tags'?entry.tags.includes(tag):view==='search'&&!!query.trim()&&matchesPage(entry,query));
 const allTags=[...new Set([...blocks.flatMap(b=>tagsIn(b.text)),...activeEntries.flatMap(e=>e.tags)])].sort();
 const templates=notebook.templates.filter(t=>!t.deleted);const availableTemplates=notebook.templates.some(t=>t.id==='daily'||t.name.toLowerCase()==='daily')?templates:[{id:'daily',name:'Daily',text:'## Priorities\n\n## Schedule\n\n## Notes\n\n## Reflection'},...templates];
 const go=(date:string,blockId='')=>{closeNotePopovers();setParams({date,...(blockId?{block:blockId}:{})});setFocusId(blockId);if(!blockId)requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('.notes-writing textarea')?.focus({preventScroll:true}));};
 const insert=async (after:Block,text='')=>{
  const next=dayBlocks.find(b=>b.order>after.order);const order=next?(after.order+next.order)/2:after.order+1;
  const created:Block={...newBlock(day,order,pageKey),text:text.replace(/^#{1,3}\s/,''),style:/^#{1,3}\s/.test(text)?'heading':'paragraph'};
  if(text.trim()){try{await store.saveBlock(created);setFocusId(created.id);}catch(e){setMessage(String(e));}}else{setBlank(created);setFocusId(created.id);}
 };
 const boundary=async(block:Block,direction:number,merge:boolean)=>{
  const index=editingBlocks.findIndex(b=>b.id===block.id),neighbor=editingBlocks[index+direction];if(!neighbor)return;
  let caret=direction<0?neighbor.text.length:0;
  try{
   if(merge&&block.style!=='writing'&&neighbor.style!=='writing'){
    const linked=(b:Block)=>(!pageKey&&tagsIn(b.text).includes('todo'))||notebook.tasks.some(t=>t.blockId===b.id&&!t.detached&&!t.removed);
    if(!block.text.trim()||(!linked(block)&&!linked(neighbor))){
     if(block.text.trim())await store.saveBlock({...neighbor,text:neighbor.text+block.text},neighbor.text);
     if(dayBlocks.some(b=>b.id===block.id))await store.saveBlock({...block,deleted:true},block.text);
     if(blank.id===block.id)setBlank(newBlock(day,Date.now(),pageKey));
    }
   }
   setFocusId(neighbor.id);
   requestAnimationFrame(()=>{const field=document.querySelector<HTMLTextAreaElement>('#block-'+CSS.escape(neighbor.id)+' textarea');field?.focus();field?.setSelectionRange(caret,caret);});
  }catch(error){setMessage(String(error));}
 };
 const move=async(id:string,direction:number)=>{const index=dayBlocks.findIndex(b=>b.id===id),other=dayBlocks[index+direction];if(index<0||!other)return;await store.reorderBlocks(dayBlocks[index],other);};
 const remove=async(block:Block)=>{try{setUndoLinked(notebook.tasks.some(t=>t.blockId===block.id&&!t.detached&&!t.removed));await store.saveBlock({...block,deleted:true},block.text);setUndo(block);setMessage(pageKey?'Paragraph deleted.':'Block deleted. Any Planning item was kept and unlinked.');}catch(e){setMessage(String(e));}};
 const results=blocks.filter(b=>view==='tags'?tagsIn(b.text).includes(tag):view==='search'&&query.trim()&&matchesSearch(b,query)).sort((a,b)=>b.date.localeCompare(a.date)||a.order-b.order);
 const first=month+'-01',offset=(new Date(first+'T12:00:00Z').getUTCDay()+6)%7,days=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
 const addTemplate=async(template:Template)=>{
  closeNotePopovers();let order=Math.max(0,...dayBlocks.map(b=>b.order));let last='';
  try{for(const chunk of template.text.split(/\n\s*\n/).filter(Boolean)){const block:Block={...newBlock(day,++order,pageKey),text:chunk.replace(/^#{1,3}\s/,''),style:/^#{1,3}\s/.test(chunk)?'heading':'paragraph'};await store.saveBlock(block);last=block.id;}if(last)setFocusId(last);}catch(error){setMessage(String(error));}
 };
 const defaultMissing=!notebook.settings.defaultBoardId||!boards.some(b=>b.id===notebook.settings.defaultBoardId);
 return <main className="notes-workspace">
  <header className="notes-toolbar"><nav className="notes-view-switch" aria-label="Notes views"><button aria-pressed={view==='day'} onClick={()=>setView('day')}>Day</button><button aria-pressed={view==='pages'||view==='page'} onClick={()=>setView('pages')}>Pages</button><button aria-pressed={view==='tags'} onClick={()=>setView('tags')}>Tags</button><button className="notes-icon-button" aria-label="Search" title="Search notes" aria-pressed={view==='search'} onClick={()=>setView('search')}><NoteIcon name="search"/></button></nav>
   <div className="notes-date-tools">{view!=='pages'&&view!=='page'&&<><div className="notes-day-navigation"><button aria-label="Previous day" title="Previous day" onClick={()=>go(shiftDay(day,-1))}>‹</button><button onClick={()=>go(noteDay())}>Today</button><button aria-label="Next day" title="Next day" onClick={()=>go(shiftDay(day,1))}>›</button></div>
   <details className="notes-popover notes-calendar-menu"><summary className="notes-icon-button" aria-label="Choose date" title="Choose date"><NoteIcon name="calendar"/></summary><div className="notes-calendar" role="dialog" aria-label="Choose date"><header><button aria-label="Previous month" onClick={()=>setMonth(shiftDay(first,-1).slice(0,7))}>‹</button><strong>{new Date(first+'T12:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})}</strong><button aria-label="Next month" onClick={()=>setMonth(shiftDay(first,32).slice(0,7))}>›</button></header><div className="notes-calendar-grid">{['M','T','W','T','F','S','S'].map((d,i)=><span key={'label'+i}>{d}</span>)}{Array.from({length:offset},(_,i)=><span key={'empty'+i}/>)}{Array.from({length:days},(_,i)=>{const date=month+'-'+String(i+1).padStart(2,'0');const has=blocks.some(b=>b.date===date);return <button key={date} aria-label={date+(has?' · has notes':'')} aria-current={date===day?'date':undefined} className={has?'has-notes':''} onClick={()=>go(date)}>{i+1}</button>;})}</div><input type="date" aria-label="Note date" value={day} onChange={e=>{if(e.target.value)go(e.target.value);}}/></div></details></>}
   <button className="notes-icon-button" aria-label="Notes settings" title="Notes settings" aria-expanded={settings} onClick={()=>setSettings(!settings)}><NoteIcon name="settings"/></button></div>
  </header>
  {message&&<div className="notes-error" role="status">{message} {undo&&<button onClick={()=>{void store.saveBlock({...undo,deleted:false},undo.text).then(async()=>{if(undoLinked){const task=store.notebook.tasks.find(t=>t.blockId===undo.id);if(task)await store.setTask(task.id,{detached:false,removed:false});}setUndo(null);setMessage('Block restored.');}).catch(e=>setMessage(e.message));}}>Undo</button>} <button onClick={()=>setMessage('')}>Dismiss</button></div>}
  {!!notebook.conflicts.length&&<details className="notes-panel"><summary>{notebook.conflicts.length} earlier text version(s) preserved</summary>{notebook.conflicts.map(c=><div key={c.id} className="notes-recovery"><small>{c.date}</small><p>{c.text}</p><button onClick={()=>void store.saveBlock({...newBlock(c.date),id:'recovered-'+c.id,text:c.text,title:'Recovered text'}).catch(e=>setMessage(e.message))}>Keep as a separate block</button></div>)}</details>}
  {settings&&<section className="notes-panel" aria-label="Notes settings"><h2>Notebook settings</h2><p>Calendar timezone: Asia/Shanghai</p><label>Default Planning board <select value={notebook.settings.defaultBoardId||''} onChange={e=>{const boardId=e.target.value;void store.change('settings','preferences',{defaultBoardId:boardId}).then(async()=>{for(const task of notebook.tasks.filter(t=>!t.boardId))await store.setTask(task.id,{boardId});}).catch(e=>setMessage(e.message));}}><option value="">Choose a board</option>{boards.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}</select></label>{defaultMissing&&<p>Tasks stay safely pending until you choose an available board. <Link to="/brainstorming">Open Planning to create a board</Link></p>}
   <button onClick={()=>void listNoteBoards(store.userId).then(setBoards).catch(e=>setMessage(e.message))}>Refresh boards</button>
   {notebook.tasks.some(t=>!t.removed&&!t.archived&&!boards.some(b=>b.id===t.boardId))&&<button disabled={defaultMissing} onClick={()=>{void Promise.all(notebook.tasks.filter(t=>!t.removed&&!t.archived&&!boards.some(b=>b.id===t.boardId)).map(t=>store.setTask(t.id,{boardId:notebook.settings.defaultBoardId!,slot:null}))).catch(e=>setMessage(e.message));}}>Move pending tasks to default board</button>}
   <h2 className="mt-5">Templates</h2><div className="notes-tags">{availableTemplates.map(t=><button key={t.id} onClick={()=>{setTemplateId(t.id);setTemplateName(t.name);setTemplateText(t.text);}}>/{t.name}</button>)}<button onClick={()=>{setTemplateId(crypto.randomUUID());setTemplateName('');setTemplateText('');}}>New template</button></div>
   <label>Template name<input aria-label="Template name" value={templateName} onChange={e=>setTemplateName(e.target.value.replace(/[^\p{L}\p{N}_-]/gu,''))} maxLength={40}/></label><label>Template text<textarea rows={8} value={templateText} onChange={e=>setTemplateText(e.target.value)} maxLength={40000}/></label><button disabled={!templateName.trim()||!templateText.trim()} onClick={()=>{if(templates.some(t=>t.id!==templateId&&t.name.toLowerCase()===templateName.toLowerCase())){setMessage('Choose a unique template name.');return;}void store.change('template',templateId,{name:templateName,text:templateText,deleted:false}).then(()=>setMessage('Template saved. Existing notes are unchanged.')).catch(e=>setMessage(e.message));}}>Save template</button>
   {templates.some(t=>t.id===templateId)&&<button onClick={()=>void store.change('template',templateId,{deleted:true}).catch(e=>setMessage(e.message))}>Delete template</button>}
   <h2 className="mt-5">Your writing, backed up</h2><button onClick={()=>void store.export().catch(e=>setMessage(e.message))}>Export Markdown + JSON backup</button><label>Restore Notes JSON<input type="file" accept=".json,application/json" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>50000000)throw Error('Backup exceeds 50 MB.');await store.restore(JSON.parse(await file.text()));setMessage('Backup restored. Existing notes kept.');}catch(err){setMessage(String(err));}e.target.value='';}}/></label>
  </section>}
  {view==='pages'?<PageLibrary {...pageActions} entries={entries} filters={filters} change={setFilters}/>:
   pageKey&&!currentPage?<section><h2>Page unavailable on this device</h2><p className="notes-empty">Check your connection or return to your saved pages.</p><button onClick={()=>setView('pages')}>All pages</button></section>:
   view==='day'||currentPage?<div className="notes-layout">
   <section className="notes-writing" aria-label={currentPage?'Private page':'Daily note'}>
   {currentPage?<PageHeading {...pageActions} key={currentPage.page.id} entry={currentPage} tags={allTags} back={()=>setView('pages')}/>:<header className="notes-date-heading"><p className="notes-weekday">{new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'long',timeZone:'UTC'})}</p><h1 className="notes-day-title">{new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}</h1></header>}
   {currentPage?.page.trashed?<div className="pl-trashed">{dayBlocks.map(b=><p key={b.id}>{b.text}</p>)}</div>:<>
   <div className="notes-template-row"><details className="notes-popover notes-template-menu"><summary>Add Templates <span aria-hidden="true">⌄</span></summary><div className="notes-menu-content" role="group" aria-label="Add Templates">{availableTemplates.map(template=><button key={template.id} onClick={()=>void addTemplate(template)}>{template.name}<small>/{template.name}</small></button>)}<button onClick={()=>{closeNotePopovers();setSettings(true);setTemplateId(crypto.randomUUID());setTemplateName('');setTemplateText('');requestAnimationFrame(()=>document.querySelector<HTMLInputElement>('[aria-label="Template name"]')?.focus());}}>Create a template…</button><button onClick={()=>{closeNotePopovers();setSettings(true);}}>Manage templates…</button></div></details><span className="notes-template-hint">Type / and a template name to add its text.</span></div>
    {editingBlocks.map(block=><NoteBlock key={block.id} block={block} store={store} task={notebook.tasks.find(t=>t.blockId===block.id)} templates={availableTemplates} allTags={allTags} onTag={tag=>{setTag(tag);setView('tags');}} onInsert={(b,text)=>void insert(b,text)} onMove={(id,d)=>void move(id,d).catch(e=>setMessage(e.message))} onDelete={b=>void remove(b)} focusId={focusId} onBoundary={(block,direction,merge)=>void boundary(block,direction,merge)} showPlaceholder={!dayBlocks.some(b=>b.text.trim())&&block.id===editingBlocks[0]?.id} report={setMessage}/>)}
   </>}
   </section></div>:<section>
   {view==='tags'?<><h2>Tags</h2><div className="notes-tags">{allTags.map(t=><button key={t} aria-pressed={tag===t} onClick={()=>setTag(t)}>#{t} · {blocks.filter(b=>tagsIn(b.text).includes(t)).length+activeEntries.filter(e=>e.tags.includes(t)).length}</button>)}</div>{!allTags.length&&<p className="notes-empty">Add #Anna or another tag to any block to collect it here.</p>}</>:<><label htmlFor="notes-search">Search your writing</label><input autoFocus id="notes-search" type="search" className="notes-search" placeholder="Find a phrase, idea, or person…" value={query} onChange={e=>setQuery(e.target.value)}/><p className="notes-status">{store.status==='Saved'?'All synced notes, including saved writing.':'Searching writing currently available on this device.'}</p></>}
   {!!pageMatches.length&&<section className="pl-library"><h2>Pages</h2><PageRows {...pageActions} entries={pageMatches} query={view==='search'?query:''}/></section>}
   {!!pageMatches.length&&!!results.length&&<h2 className="pl-results-day">Daily notes</h2>}
   <div className="notes-results">{results.map(b=>{const position=b.text.toLowerCase().indexOf(query.toLowerCase().trim().split(/\s+/)[0]),start=Math.max(0,position-80),excerpt=(start?'…':'')+b.text.slice(start,start+350)+(b.text.length>start+350?'…':'');return <button className="notes-result" key={b.id} onClick={()=>go(b.date,b.id)}><small>{dateLabel(b.date)}{b.title?' · '+b.title:''}</small><p><Highlight text={excerpt} query={view==='search'?query:''}/></p></button>;})}</div>{!pageMatches.length&&!results.length&&(view==='search'?query:tag)&&<p className="notes-empty">No matching writing yet.</p>}
  </section>}
  <p className={'notes-status notes-save-status'+(/could not|unavailable|failed|error/i.test(store.status)?' is-error':'')} role="status" title="Private to your account">{store.status==='Saved'?'Saved':store.status}</p>
 </main>;
}
