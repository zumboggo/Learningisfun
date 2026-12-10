import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useNotes } from '@/features/notes/use-notes';
import { type Block, type Template, type NoteTask, noteDay, shiftDay, tagsIn, matchesSearch } from '@/features/notes/model';
import type { NotesStore } from '@/features/notes/store';
import { listNoteBoards, type NoteBoard } from '@/features/notes/boards';
import '@/features/notes/notes.css';
const newBlock = (date: string, order = Date.now()): Block => ({ id: crypto.randomUUID(), date, order, text:'', style:'paragraph', createdAt:new Date().toISOString() });
const dateLabel = (date: string) => new Date(date + 'T12:00:00Z').toLocaleDateString('en-GB',{ weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC' });
function Highlight({text,query}:{text:string;query:string}) {
 const words = query.trim().split(/\s+/).filter(Boolean).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 if (!words.length) return <>{text}</>;
 const pattern = new RegExp('(' + words.join('|') + ')','gi'); return <>{text.split(pattern).map((s,i)=>i%2?<mark key={i}>{s}</mark>:s)}</>;
}
function NoteBlock({block,store,task,templates,allTags,onTag,onInsert,onMove,onDelete,focusId,report}:{block:Block;store:NotesStore;task?:NoteTask;templates:Template[];allTags:string[];onTag:(tag:string)=>void;onInsert:(block:Block,text?:string)=>void;onMove:(id:string,direction:number)=>void;onDelete:(block:Block)=>void;focusId:string;report:(message:string)=>void}) {
 const [text,setText] = useState(block.text), [expanded,setExpanded] = useState(block.id===focusId), [focused,setFocused] = useState(false);
 const [writingTitle,setWritingTitle]=useState(block.title||'');useEffect(()=>{if(!focused)setWritingTitle(block.title||'');},[block.title,focused]);
 const [checked,setChecked]=useState(!!task?.done);useEffect(()=>setChecked(!!task?.done),[task?.done]);
 const field = useRef<HTMLTextAreaElement>(null); const latest = useRef(block); latest.current = {...block,text,...(block.style==='writing'?{title:writingTitle}:{})};
 const base = useRef(block.text), saveQueue = useRef(Promise.resolve());
 useEffect(()=>{if(!focused){setText(block.text);base.current=block.text;}},[block.text,focused]);
 useEffect(()=>{if(focusId===block.id){setExpanded(true);requestAnimationFrame(()=>{document.getElementById('block-'+block.id)?.scrollIntoView({block:'center'});field.current?.focus();});}},[focusId,block.id]);
 const commit = (value:string, patch:Partial<Block>={}) => {
  const before=base.current; base.current=value; const updated={...latest.current,...patch,text:value}; latest.current=updated;
  saveQueue.current=saveQueue.current.then(()=>store.saveBlock(updated,before)).catch(err=>report(err.message));
 };
 const update = (value:string) => {setText(value);commit(value);};
 const key = (event:KeyboardEvent<HTMLTextAreaElement>) => {
  if(event.nativeEvent.isComposing||event.keyCode===229)return;
  if(event.key==='Enter'&&!event.shiftKey&&block.style!=='writing'){
   event.preventDefault();const start=event.currentTarget.selectionStart,end=event.currentTarget.selectionEnd;
   const after=text.slice(end);update(text.slice(0,start));onInsert({...block,order:latest.current.order},after);
  }
 };
 const templateQuery = text.match(/^\/([^\s]*)$/)?.[1]?.toLowerCase();
 const tagQuery = text.match(/(?:^|\s)#([\p{L}\p{N}_-]*)$/u)?.[1]?.toLowerCase();
 const editor = <>
  {block.style==='writing'&&<input className="notes-writing-title" aria-label="Writing title" value={writingTitle} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} onChange={e=>{setWritingTitle(e.target.value);commit(text,{title:e.target.value});}}/>}
  <textarea ref={field} aria-label={block.style==='writing'?'Saved writing':'Note block'} placeholder="Write a thought… #tag or /Daily" value={text} maxLength={40000} rows={Math.max(2,Math.min(16,text.split('\n').length+1))} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} onChange={e=>update(e.target.value)} onKeyDown={key}/>
  {focused&&templateQuery!==undefined&&<div className="notes-suggestions">{templates.filter(t=>t.name.toLowerCase().startsWith(templateQuery)).map(t=><button key={t.id} onMouseDown={e=>e.preventDefault()} onClick={()=>{const chunks=t.text.split(/\n\s*\n/).filter(Boolean);if(!chunks.length)return;const first=chunks.shift()!;const heading=/^#{1,3}\s/.test(first);const value=first.replace(/^#{1,3}\s/,'');setText(value);commit(value,{style:heading?'heading':'paragraph'});let order=block.order;for(const chunk of chunks)onInsert({...block,order:order+=0.001},chunk);}}>/{t.name}</button>)}</div>}
  {focused&&tagQuery!==undefined&&<div className="notes-suggestions">{allTags.filter(t=>t.startsWith(tagQuery)&&t!==tagQuery).slice(0,8).map(t=><button key={t} onMouseDown={e=>e.preventDefault()} onClick={()=>update(text.replace(/#[\p{L}\p{N}_-]*$/u,'#'+t+' '))}>#{t}</button>)}</div>}
 </>;
 return <article id={'block-'+block.id} className={`notes-block ${block.style} ${checked&&task&&!task.detached&&!task.removed?'completed':''}`}>
  <div className="notes-block-tools">
   {task&&!task.detached&&!task.removed&&<label><input type="checkbox" aria-label="Complete note task" checked={checked} onChange={e=>{const value=e.target.checked;setChecked(value);void store.complete(task.id,value).catch(err=>{setChecked(!value);report(err.message);});}}/> Task {task.archived?'· archived':''}</label>}
   {block.style!=='writing'&&<select aria-label="Block style" value={block.style} onChange={e=>commit(text,{style:e.target.value as Block['style']})}><option value="paragraph">Paragraph</option><option value="heading">Heading</option></select>}
   <button aria-label="Move block up" onClick={()=>onMove(block.id,-1)}>↑</button><button aria-label="Move block down" onClick={()=>onMove(block.id,1)}>↓</button>
   {!!text.trim()&&<button onClick={()=>onDelete({...block,text})}>Delete</button>}
   {task&&!task.detached&&!task.removed&&<button onClick={()=>{if(confirm('Unlink this task? The Planning item and this note will both be kept.'))void store.setTask(task.id,{detached:true}).catch(err=>report(err.message));}}>Unlink task</button>}
  </div>
  {block.style==='writing'?<details open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)}><summary>{block.title||'Dangerous Writing'} · {text.trim().split(/\s+/).filter(Boolean).length} words{block.duration?` · ${block.duration} min`:''}</summary>{editor}</details>:editor}
  <div className="notes-tags">{[...new Set(text.match(/https?:\/\/[^\s<>]+/g)||[])].map(url=><a key={url} href={url} target="_blank" rel="noopener noreferrer">{url.length>60?url.slice(0,57)+'…':url}</a>)}{tagsIn(text).map(tag=><button key={tag} onClick={()=>onTag(tag)}>#{tag}</button>)}</div>
 </article>;
}
export function NotesPage(){
 const {store,error,allowed}=useNotes();const [params,setParams]=useSearchParams();const candidate=params.get('date');const day=candidate&&/^\d{4}-\d{2}-\d{2}$/.test(candidate)&&!Number.isNaN(Date.parse(candidate+'T12:00:00Z'))?candidate:noteDay();
 const [view,setView]=useState<'day'|'tags'|'search'>('day'),[month,setMonth]=useState(day.slice(0,7)),[tag,setTag]=useState(''),[query,setQuery]=useState('');
 const [undoLinked,setUndoLinked]=useState(false);
 const [settings,setSettings]=useState(false),[boards,setBoards]=useState<NoteBoard[]>([]),[message,setMessage]=useState(''),[undo,setUndo]=useState<Block|null>(null);
 const [blank,setBlank]=useState(()=>newBlock(day)),[focusId,setFocusId]=useState(params.get('block')||'');
 const [templateId,setTemplateId]=useState('daily'),[templateName,setTemplateName]=useState('Daily'),[templateText,setTemplateText]=useState('## Priorities\n\n## Schedule\n\n## Notes\n\n## Reflection');
 const loadedBoardUser=useRef('');
 useEffect(()=>{setBlank(newBlock(day));setMonth(day.slice(0,7));},[day]);
 useEffect(()=>{setFocusId(params.get('block')||'');setView('day');},[params]);
 useEffect(()=>{if(!store||loadedBoardUser.current===store.userId)return;loadedBoardUser.current=store.userId;void listNoteBoards(store.userId).then(async list=>{setBoards(list);if(!store.notebook.settings.defaultBoardId&&list.length)await store.change('settings','preferences',{defaultBoardId:list[0].id});}).catch(e=>setMessage(e.message));},[store]);
 useEffect(()=>{if(store?.notebook.blocks.some(b=>b.id===blank.id))setBlank(newBlock(day));},[store?.notebook.blocks,blank.id,day]);
 if(!allowed)return <Navigate to="/dashboard" replace/>;
 if(!store)return <div className="notes-workspace"><h1>Notes</h1><p role="status">{error||'Opening your private notebook…'}</p></div>;
 const notebook=store.notebook,blocks=notebook.blocks.filter(b=>!b.deleted&&b.text.trim()),dayBlocks=notebook.blocks.filter(b=>!b.deleted&&b.date===day).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
 const allTags=[...new Set(blocks.flatMap(b=>tagsIn(b.text)))].sort();
 const templates=notebook.templates.filter(t=>!t.deleted);const availableTemplates=templates.length?templates:[{id:'daily',name:'Daily',text:'## Priorities\n\n## Schedule\n\n## Notes\n\n## Reflection'}];
 const go=(date:string,blockId='')=>{setParams({date,...(blockId?{block:blockId}:{})});setView('day');setFocusId(blockId);};
 const insert=async (after:Block,text='')=>{
  const next=dayBlocks.find(b=>b.order>after.order);const order=next?(after.order+next.order)/2:after.order+1;
  const created:Block={...newBlock(day,order),text:text.replace(/^#{1,3}\s/,''),style:/^#{1,3}\s/.test(text)?'heading':'paragraph'};
  if(text.trim()){try{await store.saveBlock(created);setFocusId(created.id);}catch(e){setMessage(String(e));}}else{setBlank(created);setFocusId(created.id);}
 };
 const move=async(id:string,direction:number)=>{const index=dayBlocks.findIndex(b=>b.id===id),other=dayBlocks[index+direction];if(!other)return;await store.change('block',id,{order:other.order});await store.change('block',other.id,{order:dayBlocks[index].order});};
 const remove=async(block:Block)=>{try{setUndoLinked(notebook.tasks.some(t=>t.blockId===block.id&&!t.detached&&!t.removed));await store.saveBlock({...block,deleted:true},block.text);setUndo(block);setMessage('Block deleted. Any Planning item was kept and unlinked.');}catch(e){setMessage(String(e));}};
 const results=blocks.filter(b=>view==='tags'?tagsIn(b.text).includes(tag):query.trim()&&matchesSearch(b,query)).sort((a,b)=>b.date.localeCompare(a.date)||a.order-b.order);
 const first=month+'-01',offset=(new Date(first+'T12:00:00Z').getUTCDay()+6)%7,days=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
 const defaultMissing=!notebook.settings.defaultBoardId||!boards.some(b=>b.id===notebook.settings.defaultBoardId);
 return <main className="notes-workspace">
  <header className="notes-toolbar"><h1>Notes</h1><button aria-pressed={view==='day'} onClick={()=>setView('day')}>Day</button><button aria-pressed={view==='tags'} onClick={()=>setView('tags')}>Tags</button><button aria-pressed={view==='search'} onClick={()=>setView('search')}>Search</button><button aria-expanded={settings} onClick={()=>setSettings(!settings)}>Settings</button></header>
  <p className="notes-status" role="status">{store.status} · Private to your account</p>
  {message&&<div className="notes-error" role="status">{message} {undo&&<button onClick={()=>{void store.saveBlock({...undo,deleted:false},undo.text).then(async()=>{if(undoLinked){const task=store.notebook.tasks.find(t=>t.blockId===undo.id);if(task)await store.setTask(task.id,{detached:false,removed:false});}setUndo(null);setMessage('Block restored.');}).catch(e=>setMessage(e.message));}}>Undo</button>} <button onClick={()=>setMessage('')}>Dismiss</button></div>}
  {!!notebook.conflicts.length&&<details className="notes-panel"><summary>{notebook.conflicts.length} earlier text version(s) preserved</summary>{notebook.conflicts.map(c=><div key={c.id} className="notes-recovery"><small>{c.date}</small><p>{c.text}</p><button onClick={()=>void store.saveBlock({...newBlock(c.date),id:'recovered-'+c.id,text:c.text,title:'Recovered text'}).catch(e=>setMessage(e.message))}>Keep as a separate block</button></div>)}</details>}
  {settings&&<section className="notes-panel" aria-label="Notes settings"><h2>Notebook settings</h2><p>Calendar timezone: Asia/Shanghai</p><label>Default Planning board <select value={notebook.settings.defaultBoardId||''} onChange={e=>{const boardId=e.target.value;void store.change('settings','preferences',{defaultBoardId:boardId}).then(async()=>{for(const task of notebook.tasks.filter(t=>!t.boardId))await store.setTask(task.id,{boardId});}).catch(e=>setMessage(e.message));}}><option value="">Choose a board</option>{boards.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}</select></label>{defaultMissing&&<p>Tasks stay safely pending until you choose an available board. <Link to="/brainstorming">Open Planning to create a board</Link></p>}
   <button onClick={()=>void listNoteBoards(store.userId).then(setBoards).catch(e=>setMessage(e.message))}>Refresh boards</button>
   {notebook.tasks.some(t=>!t.removed&&!t.archived&&!boards.some(b=>b.id===t.boardId))&&<button disabled={defaultMissing} onClick={()=>{void Promise.all(notebook.tasks.filter(t=>!t.removed&&!t.archived&&!boards.some(b=>b.id===t.boardId)).map(t=>store.setTask(t.id,{boardId:notebook.settings.defaultBoardId!,slot:null}))).catch(e=>setMessage(e.message));}}>Move pending tasks to default board</button>}
   <h2 className="mt-5">Templates</h2><div className="notes-tags">{availableTemplates.map(t=><button key={t.id} onClick={()=>{setTemplateId(t.id);setTemplateName(t.name);setTemplateText(t.text);}}>/{t.name}</button>)}<button onClick={()=>{setTemplateId(crypto.randomUUID());setTemplateName('');setTemplateText('');}}>New template</button></div>
   <label>Template name<input value={templateName} onChange={e=>setTemplateName(e.target.value.replace(/[^\p{L}\p{N}_-]/gu,''))} maxLength={40}/></label><label>Template text<textarea rows={8} value={templateText} onChange={e=>setTemplateText(e.target.value)} maxLength={40000}/></label><button disabled={!templateName.trim()||!templateText.trim()} onClick={()=>{if(templates.some(t=>t.id!==templateId&&t.name.toLowerCase()===templateName.toLowerCase())){setMessage('Choose a unique template name.');return;}void store.change('template',templateId,{name:templateName,text:templateText,deleted:false}).then(()=>setMessage('Template saved. Existing notes are unchanged.')).catch(e=>setMessage(e.message));}}>Save template</button>
   {templates.some(t=>t.id===templateId)&&<button onClick={()=>void store.change('template',templateId,{deleted:true}).catch(e=>setMessage(e.message))}>Delete template</button>}
   <h2 className="mt-5">Your writing, backed up</h2><button onClick={()=>void store.export().catch(e=>setMessage(e.message))}>Export Markdown + JSON backup</button><label>Restore Notes JSON<input type="file" accept=".json,application/json" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>50000000)throw Error('Backup exceeds 50 MB.');await store.restore(JSON.parse(await file.text()));setMessage('Backup restored. Existing notes kept.');}catch(err){setMessage(String(err));}e.target.value='';}}/></label>
  </section>}
  {view==='day'?<div className="notes-layout"><aside className="notes-calendar"><header><button aria-label="Previous month" onClick={()=>setMonth(shiftDay(first,-1).slice(0,7))}>‹</button><strong>{new Date(first+'T12:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})}</strong><button aria-label="Next month" onClick={()=>setMonth(shiftDay(first,32).slice(0,7))}>›</button></header><div className="notes-calendar-grid">{['M','T','W','T','F','S','S'].map((d,i)=><span key={'label'+i}>{d}</span>)}{Array.from({length:offset},(_,i)=><span key={'empty'+i}/>)}{Array.from({length:days},(_,i)=>{const date=month+'-'+String(i+1).padStart(2,'0');const has=blocks.some(b=>b.date===date);return <button key={date} aria-label={date+(has?' · has notes':'')} aria-current={date===day?'date':undefined} className={has?'has-notes':''} onClick={()=>go(date)}>{i+1}</button>;})}</div><input type="date" aria-label="Note date" value={day} onChange={e=>{if(e.target.value)go(e.target.value);}}/><div className="notes-toolbar mt-3"><button aria-label="Previous day" onClick={()=>go(shiftDay(day,-1))}>←</button><button onClick={()=>go(noteDay())}>Today</button><button aria-label="Next day" onClick={()=>go(shiftDay(day,1))}>→</button></div></aside>
   <section aria-label="Daily note"><h2 className="notes-day-title">{dateLabel(day)}</h2>{!dayBlocks.length&&<p className="notes-empty">A little room for this day. Nothing is saved until you write.</p>}
    {[...dayBlocks,...(dayBlocks.some(b=>b.id===blank.id)?[]:[{...blank,order:focusId===blank.id?blank.order:Math.max(blank.order,...dayBlocks.map(b=>b.order))+1}])].sort((a,b)=>a.order-b.order).map(block=><NoteBlock key={block.id} block={block} store={store} task={notebook.tasks.find(t=>t.blockId===block.id)} templates={availableTemplates} allTags={allTags} onTag={tag=>{setTag(tag);setView('tags');}} onInsert={(b,text)=>void insert(b,text)} onMove={(id,d)=>void move(id,d).catch(e=>setMessage(e.message))} onDelete={b=>void remove(b)} focusId={focusId} report={setMessage}/>)}
   </section></div>:<section>
   {view==='tags'?<><h2>Tags</h2><div className="notes-tags">{allTags.map(t=><button key={t} aria-pressed={tag===t} onClick={()=>setTag(t)}>#{t} · {blocks.filter(b=>tagsIn(b.text).includes(t)).length}</button>)}</div>{!allTags.length&&<p className="notes-empty">Add #Anna or another tag to any block to collect it here.</p>}</>:<><label htmlFor="notes-search">Search your writing</label><input autoFocus id="notes-search" type="search" className="notes-search" placeholder="Find a phrase, idea, or person…" value={query} onChange={e=>setQuery(e.target.value)}/><p className="notes-status">{store.status==='Saved'?'All synced notes, including saved writing.':'Searching writing currently available on this device.'}</p></>}
   <div className="notes-results">{results.map(b=>{const position=b.text.toLowerCase().indexOf(query.toLowerCase().trim().split(/\s+/)[0]),start=Math.max(0,position-80),excerpt=(start?'…':'')+b.text.slice(start,start+350)+(b.text.length>start+350?'…':'');return <button className="notes-result" key={b.id} onClick={()=>go(b.date,b.id)}><small>{dateLabel(b.date)}{b.title?' · '+b.title:''}</small><p><Highlight text={excerpt} query={view==='search'?query:''}/></p></button>;})}</div>{!results.length&&(query||tag)&&<p className="notes-empty">No matching writing yet.</p>}
  </section>}
 </main>;
}
