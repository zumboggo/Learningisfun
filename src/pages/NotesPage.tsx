import { lazy, Suspense } from 'react';
import { acceptedFiles, attachment, attachmentText, visibleText } from '@/features/notes/attachments';
import { useMemo, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { QuickSearch } from '@/features/notes/QuickSearch';
import { rememberPage } from '@/features/notes/quick-search';
import { useQuickSearch } from '@/features/notes/use-quick-search';
import { useNotes } from '@/features/notes/use-notes';
import { type Block, type Template, type NoteTask, noteDay, shiftDay, tagsIn, matchesSearch } from '@/features/notes/model';
import type { NotesStore } from '@/features/notes/store';
import { OnThisDay } from '@/features/notes/OnThisDay';
import { useMemoryPreference } from '@/features/notes/memories';
import { FoldButton, TransferDialog, type Edit, type Transfer } from '@/features/notes/OutlineTools';
import { foldable, maxDepth, outline, visibleRows, type Row } from '@/features/notes/outline';
import { needsOriginal, type OutlineAction } from '@/features/notes/outline-edits';
import { BlockHandle } from '@/features/notes/BlockHandle';
import { documentBlocks } from '@/features/notes/document-flow';
import { listNoteBoards, type NoteBoard } from '@/features/notes/boards';
import '@/features/notes/notes.css';
import { SlashMenu } from '@/features/notes/SlashMenu';
import { choicesFor, convertLine, insertTemplate, triggerAt, type Choice } from '@/features/notes/slash';
import { asTemplate, canSchedule, changeCheck, continueList, documentPieces, pageRef, placedBlocks, planningTodo, sectionLimit, tagIndex, tagToken, type Piece } from '@/features/notes/writing';
import { FormatBar, MakePage, ReadText, type Format, type ReaderActions } from '@/features/notes/WritingTools';
import { TagReader } from '@/features/notes/TagReader';
import '@/features/notes/writing.css';
import { notebookIndex } from '@/features/notes/notebook-index';
import { initialFilters, matchesPage, ownerPage, partId } from '@/features/notes/pages';
import { PageHeading, PageLibrary, PageRows } from '@/features/notes/PageLibrary';
const CapacitiesImport=lazy(()=>import('@/features/notes/CapacitiesImport'));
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
function closeNotePopovers(){document.querySelectorAll<HTMLDetailsElement>('.notes-popover[open]').forEach(menu=>menu.open=false);}
function indentation(depth:number) {
 // On a narrow phone, leave at least half the column for text at level 12.
 const percent=depth<=4?depth*7:28+(depth-4)*3;
 return {marginInlineStart:'min('+depth*24+'px,'+percent+'%)'};
}
function placeBlockMenu(menu:HTMLDetailsElement) {
 if(!menu.open)return;
 const panel=menu.querySelector<HTMLElement>('.notes-menu-content')!;
 const box=menu.getBoundingClientRect();
 const above=box.top-72,below=window.innerHeight-box.bottom-18;
 const up=above>below;
 menu.classList.toggle('opens-up',up);
 panel.style.maxHeight=Math.max(125,Math.min(540,up?above:below))+'px';
 panel.style.left=Math.min(0,window.innerWidth-12-box.left-panel.offsetWidth)+'px';
 panel.scrollTop=0;
}
function NoteBlock({block:savedBlock,row:savedRow,edit,transfer,onStart,protectBranch,store,task,templates,getTags,actions,onInsert,onReplace,onMove,onDropBlock,onDelete,onPage,focusId,onBoundary,showPlaceholder,report}: {
 block:Block; row:Row; edit:Edit; onStart?:()=>void; protectBranch:boolean; transfer:(b:Block,kind:Transfer['kind'])=>void; store:NotesStore; task?:NoteTask; templates:Template[]; getTags:()=>string[];
 actions:ReaderActions; onInsert:(block:Block,text?:string)=>void;
 onReplace:(block:Block,pieces:Piece[])=>Promise<void>;
 onDropBlock?:(target:string,side:'before'|'after')=>void;
 onMove:(id:string,direction:number)=>void; onDelete:(block:Block)=>void; onPage:(block:Block)=>void;
 focusId:string; onBoundary:(block:Block,direction:number,merge:boolean)=>void;
 showPlaceholder:boolean; report:(message:string)=>void;
}) {
 const [conversion,setConversion]=useState<ReturnType<typeof convertLine>|null>(null);
 const block=conversion?{...savedBlock,style:conversion.style}:savedBlock;
 const row=conversion?{...savedRow,block,toggle:conversion.toggle}:savedRow;
 const [text,setText] = useState(block.text), [expanded,setExpanded] = useState(block.id===focusId), [focused,setFocused] = useState(false);
 const [writingTitle,setWritingTitle]=useState(block.title||'');
 const [pending,setPending]=useState(false);
 const [cursor,setCursor]=useState({at:text.length,typed:false,selected:-1,closed:false});
 const [composing,setComposing]=useState(false);
 const writing=block.style==='writing';
 const linked=task&&!task.detached&&!task.removed;
 const protectedSource=writing || linked || planningTodo(text);
 useEffect(()=>{if(!focused)setWritingTitle(block.title||'');},[block.title,focused]);
 const [checked,setChecked]=useState(!!task?.done);
 useEffect(()=>setChecked(!!task?.done),[task?.done]);
 const field=useRef<HTMLTextAreaElement>(null),caret=useRef(0);
 const latest=useRef(block);
 latest.current={...block,text,...(writing?{title:writingTitle}:{})};
 const base=useRef(block.text),saveQueue=useRef(Promise.resolve());
 useEffect(()=>{if(!focused&&!pending){setText(block.text);base.current=block.text;}},[block.text,focused,pending]);
 useEffect(()=>{
  if(focusId!==block.id)return;
  setExpanded(true);
  const frame=requestAnimationFrame(()=>{
   document.getElementById('block-'+block.id)?.scrollIntoView?.({block:'center'});
   field.current?.focus();
  });
  return ()=>cancelAnimationFrame(frame);
 },[focusId,block.id]);
 useLayoutEffect(()=>{
  const element=field.current;
  if(!element || (!focused && text))return;
  const resize=()=>{element.style.height='0px';element.style.height=Math.max(32,element.scrollHeight)+'px';};
  resize();let width=element.clientWidth,frame=0;
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(()=>{if(element.clientWidth!==width){width=element.clientWidth;cancelAnimationFrame(frame);frame=requestAnimationFrame(resize);}});
  observer?.observe(element);
  return ()=>{observer?.disconnect();cancelAnimationFrame(frame);};
 },[text,expanded,block.style,focused]);
 const commit=(value:string,patch:Partial<Block>={})=>{
  onStart?.();
  const before=base.current;
  base.current=value;
  const updated={...latest.current,...patch,text:value};
  latest.current=updated;
  saveQueue.current=saveQueue.current.then(()=>store.saveBlock(updated,before)).catch(err=>report(err.message));
 };
 const update=(value:string,patch:Partial<Block>={})=>{setText(value);commit(value,patch);};
 const select=(start:number,end=start)=>requestAnimationFrame(()=>{
  field.current?.focus();field.current?.setSelectionRange(start,end);
 });
 const replace=async (pieces:Piece[])=>{
  if(pending||!pieces.length)return;
  if(protectedSource && pieces.length>1){
   report('Paste longer text in a separate paragraph to keep this entry intact.');return;
  }
  setPending(true);
  try{
   await saveQueue.current;
   await onReplace(latest.current,pieces);
   base.current=pieces[0].text;
   setText(pieces[0].text);
  }catch(e){report(String(e));}
  finally{setPending(false);}
 };
 const menuId='commands-'+block.id;
 const trigger=focused&&!pending&&!protectedSource&&!composing&&!cursor.closed
   ?triggerAt(text,cursor.at,cursor.typed):undefined;
 const choices=trigger?choicesFor(trigger,templates,!task&&canSchedule(block.id),row.depth<maxDepth):[];
 const selected=cursor.selected<0&&trigger?.slash?0:Math.min(cursor.selected,choices.length-1);
 useLayoutEffect(()=>{
  if(conversion)field.current?.setSelectionRange(conversion.caret,conversion.caret);
 },[conversion]);
 function choose(item:Choice){
  if(!trigger)return;
  setCursor(previous=>({...previous,closed:true}));
  const source=latest.current;
  if(item.id==='template'){
   void replace(insertTemplate(source,trigger,item.template));
   return;
  }
  const next=convertLine(source.text,trigger,item.id);
  if(next.text.length>40000){report('Split this paragraph before changing its format.');return;}
  // Keep the caret live for the first keystroke after Enter, even while
  // earlier typing drafts are still being promoted on a large notebook.
  const updated={...source,style:next.style,text:next.text};
  setConversion(next);
  setText(next.text);
  latest.current=updated;
  base.current=updated.text;
  saveQueue.current=saveQueue.current.then(()=>store.writeParagraphs([updated],source,next.toggle))
   .catch(error=>{
    if(latest.current.text===updated.text){
     base.current=source.text;
     setText(source.text);
    }
    report(error.message);
   })
   .finally(()=>setConversion(current=>current===next?null:current));
 }
 const tagQuery=text.match(/#([\p{L}\p{N}_-]*)$/u)?.[1]?.toLowerCase();
 function format(action:Format){
  const target=field.current;
  if(!target)return;
  const start=target.selectionStart,end=target.selectionEnd;
  if(action==='heading'){
   if(!writing)commit(text,{style:block.style==='heading'?'paragraph':'heading'});
   select(start,end);return;
  }
  const marker=action==='bold'?'**':action==='italic'?'*':action==='strike'?'~~':'';
  if(marker){
   const undo=start>=marker.length && text.slice(start-marker.length,start)===marker && text.slice(end,end+marker.length)===marker;
   const shift=undo?-marker.length:marker.length;
   const value=undo ? text.slice(0,start+shift)+text.slice(start,end)+text.slice(end-shift) :
     text.slice(0,start)+marker+text.slice(start,end)+marker+text.slice(end);
   update(value);select(start+shift,end+shift);return;
  }
  const from=start?text.lastIndexOf('\n',start-1)+1:0, next=text.indexOf('\n',end), to=next<0?text.length:next;
  const lines=text.slice(from,to).split('\n');
  const prefixes:Record<string,RegExp>={check:/^[-*] \[[ xX]\] /,bullet:/^[-*] (?!\[[ xX]\] )/,number:/^\d+\. /,quote:/^> /};
  const remove=lines.every(line=>prefixes[action].test(line));
  const changed=lines.map((line,i)=>{
   const clean=line.replace(/^(?:[-*] \[[ xX]\] |[-*] |\d+\. |> )/,'');
   return remove?clean:(action==='check'?'- [ ] ':action==='bullet'?'- ':action==='quote'?'> ':String(i+1)+'. ')+clean;
  }).join('\n');
  update(text.slice(0,from)+changed+text.slice(to));
  select(from+changed.length);
 }
 const runEdit=(action:OutlineAction)=>{
  closeNotePopovers();
  void saveQueue.current.then(()=>edit(latest.current,action));
 };
 const key=(event:KeyboardEvent<HTMLTextAreaElement>)=>{
  if(composing||event.nativeEvent.isComposing||event.keyCode===229||pending)return;
  const start=event.currentTarget.selectionStart,end=event.currentTarget.selectionEnd;
  if(choices.length&&!event.shiftKey&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
   if(event.key==='Escape'){
    event.preventDefault();setCursor(previous=>({...previous,closed:true}));return;
   }
   if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    event.preventDefault();
    const delta=event.key==='ArrowDown'?1:-1;
    const index=selected<0?(delta===1?0:choices.length-1):(selected+delta+choices.length)%choices.length;
    setCursor(previous=>({...previous,selected:index}));return;
   }
   if((event.key==='Enter'||event.key==='Tab')&&choices[selected]){
    event.preventDefault();choose(choices[selected]);return;
   }
  }
  if(event.key==='Tab'&&!event.metaKey&&!event.ctrlKey&&!event.altKey){
   if(event.shiftKey?!row.depth:!row.index||row.depth>=maxDepth)return;
   event.preventDefault();runEdit({type:event.shiftKey?'outdent':'indent'});return;
  }
  if((event.metaKey||event.ctrlKey)&&['b','i'].includes(event.key.toLowerCase())){
   event.preventDefault();format(event.key.toLowerCase()==='b'?'bold':'italic');return;
  }
  if(!event.shiftKey&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&start===end&&((start===0&&(event.key==='Backspace'||event.key==='ArrowUp'))||(end===text.length&&event.key==='ArrowDown'))){
   event.preventDefault();void saveQueue.current.then(()=>onBoundary(latest.current,event.key==='ArrowDown'?1:-1,event.key==='Backspace'));return;
  }
  if(event.key!=='Enter'||event.shiftKey||writing)return;
  event.preventDefault();
  if((row.toggle||row.block.style!=='heading'&&foldable(row))&&start===text.length){
   runEdit({type:'insert',text:'',child:true});return;
  }
  const lineStart=start?text.lastIndexOf('\n',start-1)+1:0;
  const list=continueList(text.slice(lineStart,start));
  if(list && !linked && !planningTodo(text)){
   if(list.empty && (end===text.length||text[end]==='\n')){
    update(text.slice(0,lineStart)+text.slice(end));select(lineStart);return;
   }
   const prefix='\n'+list.prefix;
   if(text.length+prefix.length<40000) {
    update(text.slice(0,start)+prefix+text.slice(end));select(start+prefix.length);return;
   }
  }
  if(!text.trim()&&row.depth){runEdit({type:'outdent'});return;}
  if(!text.trim()){update(text.slice(0,start)+'\n'+text.slice(end));select(start+1);return;}
  const after=text.slice(end);
  update(text.slice(0,start));
  void saveQueue.current.then(()=>onInsert(latest.current,after));
 };
 const file=!writing&&attachment(text);
 const editor=<>
  {writing&&<input className="notes-writing-title" aria-label="Writing title" value={writingTitle} onFocus={()=>setFocused(true)}
    onBlur={()=>setFocused(false)} onChange={e=>{setWritingTitle(e.target.value);commit(text,{title:e.target.value});}}/>}
  <div className={'notes-text-layer'+(focused?' is-editing':text?' nw-preview':'')}>
   {!focused && text && <div className="notes-text-mirror"><ReadText {...actions} text={text}
     check={linked?undefined:line=>update(changeCheck(text,line))} /></div>}
   <textarea ref={field} aria-label={writing?'Saved writing':'Note block'} placeholder={row.toggle?'Toggle title…':block.style==='heading'?'Heading…':showPlaceholder?'Start writing…':''}
    aria-autocomplete={choices.length?'list':undefined} aria-controls={choices.length?menuId:undefined}
    aria-activedescendant={choices[selected]?menuId+'-'+selected:undefined}
    onCompositionStart={()=>setComposing(true)} onCompositionEnd={()=>setComposing(false)}
    value={text} readOnly={pending} onSelect={e=>{
     const {selectionStart,selectionEnd}=e.currentTarget;
     caret.current=selectionStart;
     const at=selectionStart===selectionEnd?selectionStart:-1;
     setCursor(previous=>previous.at===at?previous:{...previous,at,selected:-1});
    }} maxLength={40000} rows={1} onFocus={()=>setFocused(true)} onBlur={e=>{caret.current=e.currentTarget.selectionStart;setFocused(false);}}
    onPaste={e=>{
     const clip=e.clipboardData.getData('text/plain');
     if(!clip)return;
     const {selectionStart,selectionEnd}=e.currentTarget;
     const value=text.slice(0,selectionStart)+clip+text.slice(selectionEnd);
     if(value.length<=sectionLimit && (!clip.includes('\n\n')||protectedSource))return;
     e.preventDefault();
     if(protectedSource){report('Paste longer text in a separate paragraph to keep this entry intact.');return;}
     const pieces=documentPieces(value);
     if(block.style==='heading')pieces[0].style='heading';
     void replace(pieces);
    }}
    onChange={e=>{
     const value=e.target.value;
     setCursor({at:e.target.selectionStart,selected:-1,typed:true,closed:false});
     if(value.length>sectionLimit && text.length<=sectionLimit && !protectedSource){
      void replace(documentPieces(value));return;
     }
     update(value);
    }} onKeyDown={key}/>
   {!!choices.length&&<SlashMenu id={menuId} choices={choices} active={selected} choose={choose}/>}
  </div>
  {focused&&tagQuery!==undefined&&<div className="notes-suggestions">{getTags().filter(t=>t.startsWith(tagQuery)&&t!==tagQuery)
   .slice(0,8).map(t=><button key={t} onMouseDown={e=>e.preventDefault()}
    onClick={()=>update(text.replace(/#[\p{L}\p{N}_-]*$/u,()=>tagToken(t)+' '))}>#{t}</button>)}</div>}
  {focused&&!writing&&!choices.length&&<FormatBar apply={format}/>}
  {pending&&<span role="status">Saving paragraphs…</span>}
 </>;
 const canEdit=!!text.trim()||writing;
 const count=row.end-row.index;
 const send=(kind:Transfer['kind'])=>{
  closeNotePopovers();
  void saveQueue.current.then(()=>transfer(latest.current,kind));
 };
 return <article style={indentation(row.depth)} id={'block-'+block.id} data-outline-index={row.index} data-outline-end={row.end} data-outline-depth={row.depth} data-block-id={onDropBlock ? block.id : undefined} className={'notes-block '+block.style+(linked?' has-task':'')+(checked&&linked?' completed':'')}>
  <FoldButton row={row} edit={edit}/>
  <details className="notes-popover notes-block-menu" onToggle={e=>placeBlockMenu(e.currentTarget)}>
   <BlockHandle onDrop={pending?undefined:onDropBlock}
    label={writing ? writingTitle || 'Saved writing' : file ? file.name : pageRef.exec(text)?.[1] || text.trim().slice(0,100) || 'Empty block'}/>
   <div className="notes-menu-content" role="group" aria-label="Block options">
    {!file&&!writing&&<label>Style <select aria-label="Block style" value={block.style}
      onChange={e=>{commit(text,{style:e.target.value as Block['style']});closeNotePopovers();}}>
      <option value="paragraph">Paragraph</option><option value="heading">Heading</option></select></label>}
    {canEdit&&!file&&!writing&&<button onClick={()=>runEdit({type:'toggle',caret:caret.current})}>
      {row.toggle?'Remove toggle':'Turn into toggle'}</button>}
    {count>1&&<button onClick={()=>runEdit({type:'fold',folded:!row.folded})}>{row.folded?'Expand':'Collapse'}</button>}
    {row.depth<maxDepth&&canEdit&&<button onClick={()=>runEdit({type:'insert',text:'',child:true})}>Add inside</button>}
    {row.index>0&&row.depth<maxDepth&&<button onClick={()=>runEdit({type:'indent'})}>Indent <kbd>Tab</kbd></button>}
    {row.depth>0&&<button onClick={()=>runEdit({type:'outdent'})}>Outdent <kbd>Shift + Tab</kbd></button>}
    {canEdit&&<>
     <button onClick={()=>runEdit({type:'duplicate'})}>Duplicate</button>
     <button onClick={()=>send('day')}>Move to another day…</button>
     {!protectBranch&&<button onClick={()=>send('move')}>Move to Page…</button>}
     <button onClick={()=>send('copy')}>Copy to Page…</button>
    </>}
    {!file&&!writing&&!linked&&<button onClick={()=>{format('check');closeNotePopovers();}}>Toggle checklist</button>}
    {!file&&!!text.trim()&&!pageRef.test(text)&&count===1&&<button onClick={()=>{
      closeNotePopovers();void saveQueue.current.then(()=>onPage(latest.current));
    }}>{protectedSource?'Copy to new Page':'Turn into Page'}</button>}
    {tagsIn(text).map(tag=><button key={tag} onClick={()=>{actions.onTag(tag);closeNotePopovers();}}>View #{tag}</button>)}
    {[...new Set(text.match(/https?:\/\/[^\s<>]+/g)||[])].map(url=><a key={url} href={url} target="_blank" rel="noopener noreferrer">Open {url.length>35?url.slice(0,32)+'…':url}</a>)}
    <button onClick={()=>{onMove(block.id,-1);closeNotePopovers();}}>Move up</button>
    <button onClick={()=>{onMove(block.id,1);closeNotePopovers();}}>Move down</button>
    {!!text.trim()&&<button onClick={()=>{onDelete({...block,text});closeNotePopovers();}}>{file?'Remove attachment':'Delete block'}</button>}
    {linked&&<button onClick={()=>{if(confirm('Unlink this task? The Planning item and this note will both be kept.'))void store.setTask(task.id,{detached:true}).catch(err=>report(err.message));closeNotePopovers();}}>Unlink task</button>}
   </div>
  </details>
  {linked&&<input className="notes-task-check" type="checkbox" aria-label="Complete note task" checked={checked} onChange={e=>{
   const value=e.target.checked;setChecked(value);
   void store.complete(task.id,value).catch(err=>{setChecked(!value);report(err.message);});
  }}/>}
  {file?<ReadText {...actions} text={text} onCaption={caption=>update(attachmentText({...file,caption}))}/>:writing?<details open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)}><summary>{block.title||'Dangerous Writing'}</summary>
   <p className="notes-writing-meta">{text.trim().split(/\s+/).filter(Boolean).length} words{block.duration?' · '+block.duration+' min':''}</p>{editor}</details>:editor}
 </article>;
}
export function NotesPage(){
 const {store,error,allowed}=useNotes();const [params,setParams]=useSearchParams();const candidate=params.get('date');const day=candidate&&/^\d{4}-\d{2}-\d{2}$/.test(candidate)&&!Number.isNaN(Date.parse(candidate+'T12:00:00Z'))?candidate:noteDay();
 const quick=useQuickSearch(allowed);
 const [memories,setMemories]=useMemoryPreference(store?.userId);
 const pageKey=params.get('page') || '';
 const view=pageKey?'page':params.get('view')||'day';
 const [filters,setFilters]=useState(initialFilters);
 const [month,setMonth]=useState(day.slice(0,7)),[tag,setTag]=useState(''),[query,setQuery]=useState('');
 const [undoLinked,setUndoLinked]=useState(false);
 const [settings,setSettings]=useState(false),[boards,setBoards]=useState<NoteBoard[]>([]),[message,setMessage]=useState(''),[undo,setUndo]=useState<Block|null>(null);
 const [blank,setBlank]=useState(()=>newBlock(day,Date.now(),pageKey)),[focusId,setFocusId]=useState(params.get('block')||'');
 const [templateId,setTemplateId]=useState('daily'),[templateName,setTemplateName]=useState('Daily'),[templateText,setTemplateText]=useState('## Priorities\n\n## Schedule\n\n## Notes\n\n## Reflection');
 const [transfer,setTransfer]=useState<Transfer|null>(null);
 const [converting,setConverting]=useState<Block|null>(null);
 const [reading,setReading]=useState(false),[find,setFind]=useState('');
 const picker=useRef<HTMLInputElement>(null);
 const [adding,setAdding]=useState(false),[dragging,setDragging]=useState(false);
 const [importing,setImporting]=useState(false);
 const [backingUp,setBackingUp]=useState(false);
 const loadedBoardUser=useRef('');
 useEffect(()=>{
  const outside=(event:PointerEvent)=>document.querySelectorAll<HTMLDetailsElement>('.notes-popover[open]').forEach(menu=>{if(!menu.contains(event.target as Node))menu.open=false;});
  const escape=(event:globalThis.KeyboardEvent)=>{if(event.key!=='Escape')return;const menus=[...document.querySelectorAll<HTMLDetailsElement>('.notes-popover[open]')];if(menus.length){event.preventDefault();closeNotePopovers();menus.at(-1)?.querySelector<HTMLElement>('summary')?.focus();}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
  return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
 },[]);
 useEffect(()=>{setBlank(newBlock(day,Date.now(),pageKey));setMonth(day.slice(0,7));},[day,pageKey]);
 useEffect(()=>{setFocusId(params.get('block')||'');setSettings(false);setConverting(null);setTransfer(null);setReading(false);setFind('');setUndo(null);setMessage('');},[params]);
 // A board list is only needed for the settings picker or the first default.
 const defaultBoardId = store?.notebook.settings.defaultBoardId;
 useEffect(() => {
  if (!store || (defaultBoardId && !settings) || loadedBoardUser.current === store.userId) return;
  const load = () => {
   if (!store.active) return;
   loadedBoardUser.current = store.userId;
   void listNoteBoards(store.userId).then(async list => {
    if (!store.active) return;
    setBoards(list);
    if (!store.notebook.settings.defaultBoardId && list.length) {
     await store.change('settings', 'preferences', { defaultBoardId: list[0].id });
    }
   }).catch(e => { if (store.active) setMessage(e.message); });
  };
  if (settings) load();
  else {
   const timer = setTimeout(load, 500);
   return () => clearTimeout(timer);
  }
 }, [store, settings, defaultBoardId]);
 const savedBlocks = pageKey ? store?.notebook.pageBlocks : store?.notebook.blocks;
 useEffect(()=>{if(savedBlocks?.some(b=>b.id===blank.id))setBlank(newBlock(day,Date.now(),pageKey));},[savedBlocks,blank.id,day,pageKey]);
 const notebook = store?.notebook;
 const catalog = useMemo(()=>notebook && notebookIndex(notebook),[notebook]);
 const currentPage = pageKey ? catalog?.pages().find(e=>e.page.id===pageKey) : undefined;
 const recentId=currentPage&&!currentPage.page.trashed&&!currentPage.page.archived?pageKey:'';
 useEffect(()=>{if(store&&recentId)rememberPage(store.userId,recentId);},[store,recentId]);
 const setView=(name:string)=>{closeNotePopovers();if(name==='pages'&&view==='pages')setFilters(initialFilters);setParams({date:day,...(name==='day'?{}:{view:name})});};
 const openPage=(id:string,block='')=>{closeNotePopovers();setParams({date:day,page:id,...(block?{block}:{})});};
 const index=useMemo(()=>store&&view==='tags'?tagIndex(store.notebook):new Map(),[store,store?.notebook,view]);
 if(!allowed)return <Navigate to="/dashboard" replace/>;
 if(!store || !notebook || !catalog)return <div className="notes-workspace"><h1>Notes</h1><p role="status">{error||'Opening your private notebook…'}</p></div>;
 const dayBlocks=(savedBlocks||[]).filter(b=>!b.deleted&&(pageKey?ownerPage(b.id)===pageKey:b.date===day)).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
 const editable=ownerPage(blank.id)===pageKey && blank.date===day ? documentBlocks(dayBlocks,blank,focusId) : [];
 const sourceRows=reading?dayBlocks:editable;
 const trailing=!reading&&sourceRows.at(-1)?.id===blank.id;
 const rows=outline(trailing?sourceRows.slice(0,-1):sourceRows,notebook.layout);
 const visible=visibleRows(rows,focusId);
 if(trailing)visible.push({...outline([sourceRows.at(-1)!],notebook.layout)[0],index:rows.length,end:rows.length+1});
 const byId=new Map((find.trim()?rows:visible).map(r=>[r.block.id,r]));
 const editingBlocks=visible.map(r=>r.block);
 const sections=rows.filter(r=>r.end>r.index+1);
 const collapse=sections.some(r=>!r.folded||byId.get(r.block.id)?.folded===false);
 const pageActions={store,report:setMessage,open:openPage};
 const actions:ReaderActions={store,pages:notebook.pages,openPage,onTag:value=>{setTag(value);setView('tags');}};
 const sectionSize=20;
 const documentView=reading?(find.trim()?dayBlocks:editingBlocks).filter(b=>b.text.trim()&&(!find.trim()||matchesSearch(b,find))):editingBlocks;
 const section=Math.max(0,Math.floor(documentView.findIndex(b=>b.id===focusId)/sectionSize));
 const windows=Math.ceil(documentView.length/sectionSize);
 const shown=documentView.slice(section*sectionSize,(section+1)*sectionSize);
 const navigateSection=(n:number)=>{
  const target=documentView[n*sectionSize];
  if(!target)return;
  setFocusId(target.id);
  if(reading)requestAnimationFrame(()=>document.getElementById('notes-section-start')?.scrollIntoView?.());
 };
 const pagination=windows>1&&<nav className="nw-sections" aria-label="Document sections">
   <button disabled={section===0} onClick={()=>navigateSection(section-1)}>‹ Previous</button>
   <select aria-label="Jump to section" value={section} onChange={e=>navigateSection(Number(e.target.value))}>
    {Array.from({length:windows},(_,i)=><option key={i} value={i}>Section {i+1} of {windows}</option>)}
   </select>
   <button disabled={section>=windows-1} onClick={()=>navigateSection(section+1)}>Next ›</button>
 </nav>;
 const searching=view==='search' && !!query.trim();
 const pageMatches=searching ? catalog.activePages().filter(entry=>matchesPage(entry,query)) : [];
 const templates=notebook.templates.filter(t=>!t.deleted);const availableTemplates=notebook.templates.some(t=>t.id==='daily'||t.name.toLowerCase()==='daily')?templates:[{id:'daily',name:'Daily',text:'## Priorities\n\n## Schedule\n\n## Notes\n\n## Reflection'},...templates];
 const go=(date:string,blockId='')=>{closeNotePopovers();setParams({date,...(blockId?{block:blockId}:{})});setFocusId(blockId);if(!blockId)requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('.notes-writing textarea')?.focus({preventScroll:true}));};
 const edit:Edit=async(source,action)=>{
  try{
   if(source.id===blank.id&&!source.text.trim())await store.writeParagraphs([source]);
   const target=await store.editOutline(source,action);
   if(action.type==='foldAll')setFocusId('');
   else if(action.type==='fold'){
    const parent=byId.get(source.id),child=byId.get(focusId);
    if(parent&&child&&child.index>parent.index&&child.index<parent.end)setFocusId(source.id);
   }else if(target)setFocusId(target);
   else if(action.type==='indent'||action.type==='outdent')setFocusId(source.id);
  }catch(e){setMessage(e instanceof Error?e.message:String(e));}
 };
 const needsCopy=(row:Row)=>rows.slice(row.index,row.end).some(r=>needsOriginal(notebook,r.block));
 const chooseTarget=(block:Block,kind:Transfer['kind'])=>{
  const row=byId.get(block.id);
  if(!row)return;
  setTransfer({block,kind,count:row.end-row.index,protectedSource:needsCopy(row)});
 };
 const replaceBlock=async (source:Block,pieces:Piece[])=>{
  const next=dayBlocks.find(b=>b.order>source.order);
  const created=placedBlocks(pieces,day,pageKey,source.order,next?.order,source);
  await store.writeParagraphs(created,source);
  const target=created.at(-1)!;
  setFocusId(target.id);
  requestAnimationFrame(()=>{
   const t=document.getElementById('block-'+target.id)?.querySelector('textarea');
   t?.focus();t?.setSelectionRange(t.value.length,t.value.length);
  });
 };
 const insert=async (after:Block,text='')=>{
  const row=byId.get(after.id);
  if(row&&(row.depth||row.toggle||row.folded||row.end>row.index+1)){
   edit(after,{type:'insert',text,child:row.toggle||row.block.style!=='heading'&&foldable(row)});return;
  }
  const next=dayBlocks.find(b=>b.order>after.order);const order=next?(after.order+next.order)/2:after.order+1;
  const created:Block={...newBlock(day,order,pageKey),text:text.replace(/^#{1,3}\s/,''),style:/^#{1,3}\s/.test(text)?'heading':'paragraph'};
  if(text.trim()){try{await store.saveBlock(created);setFocusId(created.id);}catch(e){setMessage(String(e));}}else{setBlank(created);setFocusId(created.id);}
 };
 const boundary=async(block:Block,direction:number,merge:boolean)=>{
  const index=editingBlocks.findIndex(b=>b.id===block.id),neighbor=editingBlocks[index+direction];if(!neighbor)return;
  const caret=direction<0?neighbor.text.length:0;
  try{
   const here=byId.get(block.id),before=byId.get(neighbor.id);
   if(merge&&here?.depth){edit(block,{type:'outdent'});return;}
   if(merge&&here&&before&&!foldable(here)&&!foldable(before)&&here.index===before.index+1&&block.style!=='writing'&&neighbor.style!=='writing'){
    const linked=(b:Block)=>!!attachment(b.text)||pageRef.test(b.text)||(!pageKey&&planningTodo(b.text))||notebook.tasks.some(t=>t.blockId===b.id&&!t.detached&&!t.removed);
    if(!block.text.trim()||(!linked(block)&&!linked(neighbor))){
     if(block.text.trim()){
      if(neighbor.text.length+block.text.length>sectionLimit){setMessage('Keep a paragraph break here so both sections can sync.');return;}
      await store.saveBlock({...neighbor,text:neighbor.text+block.text},neighbor.text);
     }
     if(dayBlocks.some(b=>b.id===block.id))await store.saveBlock({...block,deleted:true},block.text);
     if(blank.id===block.id)setBlank(newBlock(day,Date.now(),pageKey));
    }
   }
   setFocusId(neighbor.id);
   requestAnimationFrame(()=>{const field=document.querySelector<HTMLTextAreaElement>('#block-'+CSS.escape(neighbor.id)+' textarea');field?.focus();field?.setSelectionRange(caret,caret);});
  }catch(error){setMessage(String(error));}
 };
 const dropBlock=(block:Block,target:string,side:'before'|'after')=>{
  const anchor=dayBlocks.find(b=>b.id===target);
  if(anchor)void store.reorderBlocks(block,anchor,side).catch(e=>setMessage(e.message));
 };
 const move=async(id:string,direction:number)=>{
  const row=byId.get(id);
  if(!row)return;
  let other=rows[direction<0?row.index-1:row.end];
  while(other?.parent&&other.depth>row.depth)other=other.parent;
  if(other&&other.depth===row.depth&&other!==row.parent)await store.reorderBlocks(row.block,other.block);
 };
 const remove=async(block:Block)=>{try{setUndoLinked(notebook.tasks.some(t=>t.blockId===block.id&&!t.detached&&!t.removed));await store.saveBlock({...block,deleted:true},block.text);setUndo(block);setMessage(attachment(block.text)?'Attachment removed from this note. The original stays in your private history.':pageKey?'Paragraph deleted.':'Block deleted. Any Planning item was kept and unlinked.');}catch(e){setMessage(String(e));}};
 const results=searching ? catalog.blocks.filter(b=>matchesSearch(b,query)).sort((a,b)=>b.date.localeCompare(a.date)||a.order-b.order) : [];
 const first=month+'-01',offset=(new Date(first+'T12:00:00Z').getUTCDay()+6)%7,days=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
 const addTemplate=async(template:Template)=>{
  closeNotePopovers();
  try{
   const created=placedBlocks(documentPieces(template.text),day,pageKey,dayBlocks.at(-1)?.order??0);
   await store.writeParagraphs(created);
   setFocusId(created.at(-1)?.id||'');
  }catch(error){setMessage(String(error));}
 };
 const prepareTemplate=()=>{
  closeNotePopovers();
  const draft=asTemplate(dayBlocks);
  if(!draft){setMessage('Write a paragraph first. Saved writing, files and Page links stay private to their source.');return;}
  if(draft.length>40000 || new TextEncoder().encode(JSON.stringify(draft)).length>115000){
   setMessage('This document is too long for one template. Use a shorter set of paragraphs.');return;
  }
  const suggested=(currentPage?.page.title||'').replace(/[^\p{L}\p{N}_-]/gu,'').slice(0,40);
  setTemplateId(crypto.randomUUID());setTemplateName(suggested);setTemplateText(draft);setSettings(true);
  requestAnimationFrame(()=>{const el=document.querySelector<HTMLInputElement>('[aria-label="Template name"]');el?.select();el?.scrollIntoView?.({block:'center'});});
 };
 const canAttach=!reading&&!currentPage?.page.trashed;
 const attach=async(files:File[],target?:EventTarget)=>{
  if(!canAttach||!files.length)return;
  if(adding){setMessage('Wait for the current files to finish saving.');return;}
  const anchor=target instanceof Element?target.closest('[id^="block-"]')?.id.slice(6):undefined;
  setAdding(true);
  try{
   const added=await store.attachFiles(files,day,pageKey,anchor);
   setFocusId(added.at(-1)?.id||'');
  }catch(e){setMessage(e instanceof RangeError?e.message:'Could not save these files. Check the storage available on this device.');}
  finally{setAdding(false);}
 };
 const defaultMissing=!notebook.settings.defaultBoardId||!boards.some(b=>b.id===notebook.settings.defaultBoardId);
 return <main className="notes-workspace">
  <header className="notes-toolbar"><nav className="notes-view-switch" aria-label="Notes views"><button aria-pressed={view==='day'} onClick={()=>setView('day')}>Day</button><button aria-pressed={view==='pages'||view==='page'} onClick={()=>setView('pages')}>Pages</button><button aria-pressed={view==='tags'} onClick={()=>setView('tags')}>Tags</button><button className="notes-icon-button" aria-label="Search" title="Quick search (⌘K / Ctrl+K)" aria-keyshortcuts="Meta+K Control+K" aria-haspopup="dialog" onClick={()=>{closeNotePopovers();quick.setOpen(true);}}><NoteIcon name="search"/></button></nav>
   <div className="notes-date-tools">{view!=='pages'&&view!=='page'&&<><div className="notes-day-navigation"><button aria-label="Previous day" title="Previous day" onClick={()=>go(shiftDay(day,-1))}>‹</button><button onClick={()=>go(noteDay())}>Today</button><button aria-label="Next day" title="Next day" onClick={()=>go(shiftDay(day,1))}>›</button></div>
   <details className="notes-popover notes-calendar-menu"><summary className="notes-icon-button" aria-label="Choose date" title="Choose date"><NoteIcon name="calendar"/></summary><div className="notes-calendar" role="dialog" aria-label="Choose date"><header><button aria-label="Previous month" onClick={()=>setMonth(shiftDay(first,-1).slice(0,7))}>‹</button><strong>{new Date(first+'T12:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})}</strong><button aria-label="Next month" onClick={()=>setMonth(shiftDay(first,32).slice(0,7))}>›</button></header><div className="notes-calendar-grid">{['M','T','W','T','F','S','S'].map((d,i)=><span key={'label'+i}>{d}</span>)}{Array.from({length:offset},(_,i)=><span key={'empty'+i}/>)}{Array.from({length:days},(_,i)=>{const date=month+'-'+String(i+1).padStart(2,'0');const has=catalog.dates.has(date);return <button key={date} aria-label={date+(has?' · has notes':'')} aria-current={date===day?'date':undefined} className={has?'has-notes':''} onClick={()=>go(date)}>{i+1}</button>;})}</div><input type="date" aria-label="Note date" value={day} onChange={e=>{if(e.target.value)go(e.target.value);}}/></div></details></>}
   <button className="notes-icon-button" aria-label="Notes settings" title="Notes settings" aria-expanded={settings} onClick={()=>setSettings(!settings)}><NoteIcon name="settings"/></button></div>
  </header>
  {quick.open&&<QuickSearch store={store} error={error} close={()=>quick.setOpen(false)}/>}
  {transfer&&<TransferDialog action={transfer} pages={catalog.activePages()} close={()=>setTransfer(null)}
    submit={async(date,page)=>{
     const id=await store.editOutline(transfer.block,{type:'transfer',date,page,copy:transfer.kind==='copy'});
     setTransfer(null);
     if(page)openPage(page,id);else go(date,id);
    }}/>}
  {converting&&<MakePage block={converting}
    protectedSource={converting.style==='writing'||planningTodo(converting.text)||notebook.tasks.some(t=>t.blockId===converting.id&&!t.detached&&!t.removed)}
    onClose={()=>setConverting(null)}
    onCreate={async(title,keep)=>{const id=await store.turnIntoPage(converting,title,keep);setConverting(null);openPage(id);}}/>}
  {message&&<div className="notes-error" role="status">{message} {undo&&<button onClick={()=>{void store.saveBlock({...undo,deleted:false},undo.text).then(async()=>{if(undoLinked){const task=store.notebook.tasks.find(t=>t.blockId===undo.id);if(task)await store.setTask(task.id,{detached:false,removed:false});}setUndo(null);setMessage('Block restored.');}).catch(e=>setMessage(e.message));}}>Undo</button>} <button onClick={()=>setMessage('')}>Dismiss</button></div>}
  {!!notebook.conflicts.length&&<details className="notes-panel"><summary>{notebook.conflicts.length} earlier text version(s) preserved</summary>{notebook.conflicts.map(c=><div key={c.id} className="notes-recovery"><small>{c.date}</small><p>{visibleText(c.text)}</p><button onClick={()=>void store.saveBlock({...newBlock(c.date),id:'recovered-'+c.id,text:c.text,title:'Recovered text'}).catch(e=>setMessage(e.message))}>Keep as a separate block</button></div>)}</details>}
  {settings&&<section className="notes-panel" aria-label="Notes settings"><h2>Notebook settings</h2><p>Calendar timezone: Asia/Shanghai</p>
   <label className="memory-preference"><input type="checkbox" checked={memories} onChange={e=>setMemories(e.target.checked)}/>Show On this day below daily notes on this device</label>
   <label>Default Planning board <select value={notebook.settings.defaultBoardId||''} onChange={e=>{const boardId=e.target.value;void store.change('settings','preferences',{defaultBoardId:boardId}).then(async()=>{for(const task of notebook.tasks.filter(t=>!t.boardId))await store.setTask(task.id,{boardId});}).catch(e=>setMessage(e.message));}}><option value="">Choose a board</option>{boards.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}</select></label>{defaultMissing&&<p>Tasks stay safely pending until you choose an available board. <Link to="/brainstorming">Open Planning to create a board</Link></p>}
   <button onClick={()=>void listNoteBoards(store.userId).then(setBoards).catch(e=>setMessage(e.message))}>Refresh boards</button>
   {notebook.tasks.some(t=>!t.removed&&!t.archived&&!boards.some(b=>b.id===t.boardId))&&<button disabled={defaultMissing} onClick={()=>{void Promise.all(notebook.tasks.filter(t=>!t.removed&&!t.archived&&!boards.some(b=>b.id===t.boardId)).map(t=>store.setTask(t.id,{boardId:notebook.settings.defaultBoardId!,slot:null}))).catch(e=>setMessage(e.message));}}>Move pending tasks to default board</button>}
   <h2 className="mt-5">Templates</h2><div className="notes-tags">{availableTemplates.map(t=><button key={t.id} onClick={()=>{setTemplateId(t.id);setTemplateName(t.name);setTemplateText(t.text);}}>/{t.name}</button>)}<button onClick={()=>{setTemplateId(crypto.randomUUID());setTemplateName('');setTemplateText('');}}>New template</button></div>
   <label>Template name<input aria-label="Template name" value={templateName} onChange={e=>setTemplateName(e.target.value.replace(/[^\p{L}\p{N}_-]/gu,''))} maxLength={40}/></label><label>Template text<textarea rows={8} value={templateText} onChange={e=>setTemplateText(e.target.value)} maxLength={40000}/></label><button disabled={!templateName.trim()||!templateText.trim()} onClick={()=>{if(templates.some(t=>t.id!==templateId&&t.name.toLowerCase()===templateName.toLowerCase())){setMessage('Choose a unique template name.');return;}void store.change('template',templateId,{name:templateName,text:templateText,deleted:false}).then(()=>setMessage('Template saved. Existing notes are unchanged.')).catch(e=>setMessage(e.message));}}>Save template</button>
   {templates.some(t=>t.id===templateId)&&<button onClick={()=>void store.change('template',templateId,{deleted:true}).catch(e=>setMessage(e.message))}>Delete template</button>}
   <h2 className="mt-5">Capacities</h2>
   <button className="nw-mode" onClick={()=>void store.prepareHistory().then(()=>setImporting(true)).catch(e=>setMessage(e.message))}>Preview Capacities export</button>
   {importing&&<Suspense fallback={<p role="status">Loading importer…</p>}>
    <CapacitiesImport key={store.userId} store={store} close={()=>setImporting(false)}/>
   </Suspense>}
   <h2 className="mt-5">Your writing, backed up</h2>
   <p>The ZIP includes Markdown, history and original files, including attachments removed from notes. Keep it somewhere private.</p>
   <button disabled={backingUp} onClick={async()=>{
    setBackingUp(true);
    try{await store.export();}catch(e){setMessage(String(e));}finally{setBackingUp(false);}
   }}>{backingUp?'Preparing backup…':'Export complete ZIP'}</button>
   <label>Restore Notes ZIP or JSON<input type="file" accept=".zip,.json,application/zip,application/json" onChange={async e=>{
    const file=e.target.files?.[0];if(!file)return;e.target.value='';
    try{
     if(/\.zip$/i.test(file.name)){
      if(file.size>300_000_000)throw Error('Backup exceeds 300 MB.');
      await store.restoreArchive(await file.arrayBuffer());
     }else{
      if(file.size>50_000_000)throw Error('JSON exceeds 50 MB.');
      await store.restore(JSON.parse(await file.text()));
     }
     setMessage('Backup restored. Existing notes kept.');
    }catch(err){setMessage(String(err));}
   }}/></label>
  </section>}
  {view==='tags'?<TagReader index={index} tag={tag} actions={actions} jump={item=>{
    if(item.page)openPage(item.page,item.whole?'':item.id);else go(item.date,item.id);
   }}/>:view==='pages'?<PageLibrary {...pageActions} entries={catalog.pages()} filters={filters} change={setFilters}/>:
   pageKey&&!currentPage?<section><h2>Page unavailable on this device</h2><p className="notes-empty">Check your connection or return to your saved pages.</p><button onClick={()=>setView('pages')}>All pages</button></section>:
   view==='day'||currentPage?<div className="notes-layout">
   <section className={'notes-writing'+(dragging?' nf-drop':'')} aria-label={currentPage?'Private page':'Daily note'}
    onPasteCapture={e=>{
     if(!canAttach||e.target instanceof HTMLInputElement||!e.currentTarget.contains(e.target as Node))return;
     const files=Array.from(e.clipboardData.files||[]);
     if(!files.length)for(const item of Array.from(e.clipboardData.items||[])){
      const file=item.kind==='file'&&item.getAsFile();if(file)files.push(file);
     }
     if(files.length){e.preventDefault();e.stopPropagation();void attach(files,e.target);}
    }}
    onDragOver={e=>{
     if(!e.currentTarget.contains(e.target as Node)||!Array.from(e.dataTransfer.types||[]).includes('Files'))return;
     e.preventDefault();e.dataTransfer.dropEffect=canAttach?'copy':'none';setDragging(canAttach);
    }}
    onDragLeave={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setDragging(false);}}
    onDrop={e=>{
     setDragging(false);
     if(!e.currentTarget.contains(e.target as Node)||!e.dataTransfer.files?.length)return;
     e.preventDefault();e.stopPropagation();void attach(Array.from(e.dataTransfer.files),e.target);
    }}>
   {currentPage?<PageHeading {...pageActions} saveTemplate={prepareTemplate} onTag={actions.onTag} key={currentPage.page.id} entry={currentPage} tags={catalog.tags()} back={()=>setView('pages')}/>:<header className="notes-date-heading"><p className="notes-weekday">{new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'long',timeZone:'UTC'})}</p><h1 className="notes-day-title">{new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}</h1></header>}
   {currentPage?.page.trashed?<div className="pl-trashed">{dayBlocks.map(b=><p key={b.id}>{visibleText(b.text)}</p>)}</div>:<>
   <div className="notes-template-row" id="notes-section-start">
    {!reading&&<details className="notes-popover notes-template-menu"><summary>Add Templates <span aria-hidden="true">⌄</span></summary><div className="notes-menu-content" role="group" aria-label="Add Templates">{availableTemplates.map(template=><button key={template.id} onClick={()=>void addTemplate(template)}>{template.name}<small>/{template.name}</small></button>)}<button onClick={()=>{closeNotePopovers();setSettings(true);setTemplateId(crypto.randomUUID());setTemplateName('');setTemplateText('');requestAnimationFrame(()=>document.querySelector<HTMLInputElement>('[aria-label="Template name"]')?.focus());}}>Create a template…</button><button onClick={()=>{closeNotePopovers();setSettings(true);}}>Manage templates…</button><button onClick={prepareTemplate}>Save as template…</button></div></details>}
    {!reading&&<>
     <input hidden ref={picker} aria-label="Add images or PDFs" type="file" multiple accept={acceptedFiles}
      onChange={e=>{void attach(Array.from(e.currentTarget.files||[]));e.currentTarget.value='';}}/>
     <button className="nf-attach" disabled={adding} title="Choose, paste or drop images and PDFs up to 10 MB each" onClick={()=>picker.current?.click()}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
       <path d="M20 11.5 11.5 20a6 6 0 0 1-8.5-8.5L12 2.6a4 4 0 0 1 5.7 5.7l-8.9 8.9a2 2 0 0 1-2.8-2.8l8-8"/>
      </svg>{adding?'Saving files…':'Attach'}
     </button>
    </>}
    {!reading&&<span className="notes-template-hint">Type / for blocks and templates. Use # for tags.</span>}
    {reading&&<input type="search" className="nw-find" aria-label="Find in this note" placeholder="Find in this note…" value={find}
      onChange={e=>{setFind(e.target.value);setFocusId('');}}/>}
    {!!sections.length&&!find.trim()&&<button className="notes-fold-all" onClick={()=>edit(sections[0].block,{type:'foldAll',folded:collapse})}>{collapse?'Collapse all':'Expand all'}</button>}
    <button className="nw-mode" aria-pressed={reading} onClick={()=>{setReading(v=>!v);setFind('');}}>{reading?'Edit':'Read'}</button>
   </div>
   {pagination}
    {reading?<div className="nw-document">{shown.filter(b=>b.text.trim()).map(b=>
      <article className={'nw-passage '+b.style} style={indentation(byId.get(b.id)!.depth)} key={b.id}>
       {!find.trim()&&<FoldButton row={byId.get(b.id)!} edit={edit} reading/>}
       {b.title&&<h3>{b.title}</h3>}
       <ReadText {...actions} text={b.text} />
       {!!find.trim()&&<button className="nw-jump" onClick={()=>{setFocusId(b.id);setReading(false);setFind('');}}>Edit this paragraph ↗</button>}
      </article>)}
      {!documentView.length&&<p className="notes-empty">{find.trim()?'No matching passages.':'Nothing written yet.'}</p>}
    </div>:shown.map(block=><NoteBlock row={byId.get(block.id)!} edit={edit} transfer={chooseTarget} key={block.id} block={block} store={store} task={notebook.tasks.find(t=>t.blockId===block.id)} templates={availableTemplates} getTags={catalog.tags} actions={actions} onPage={setConverting} onReplace={replaceBlock}
        protectBranch={needsCopy(byId.get(block.id)!)} onStart={block.id===blank.id?()=>setFocusId(block.id):undefined}
      onDropBlock={block.id===blank.id || !block.text.trim() && block.style!=='writing' ? undefined : (target,side)=>dropBlock(block,target,side)}
      onInsert={(b,text)=>void insert(b,text)} onMove={(id,d)=>void move(id,d).catch(e=>setMessage(e.message))} onDelete={b=>void remove(b)} focusId={focusId} onBoundary={(block,direction,merge)=>void boundary(block,direction,merge)} showPlaceholder={!dayBlocks.some(b=>b.text.trim())&&block.id===editingBlocks[0]?.id} report={setMessage}/>)}
    {shown.length>=10&&pagination}
    {memories && view==='day' && !find.trim() && <OnThisDay key={day} date={day} blocks={notebook.blocks}
      actions={actions} open={date=>{setParams({date});window.scrollTo({top:0});}}/>}
   </>}
   </section></div>:<section>
   <label htmlFor="notes-search">Search your writing</label><input autoFocus id="notes-search" type="search" className="notes-search" placeholder="Find a phrase, idea, or person…" value={query} onChange={e=>setQuery(e.target.value)}/><p className="notes-status">{store.status==='Saved'?'All synced notes, including saved writing.':'Searching writing currently available on this device.'}</p>
   {!!pageMatches.length&&<section className="pl-library"><h2>Pages</h2><PageRows {...pageActions} entries={pageMatches} query={view==='search'?query:''}/></section>}
   {!!pageMatches.length&&!!results.length&&<h2 className="pl-results-day">Daily notes</h2>}
   <div className="notes-results">{results.map(b=>{const content=visibleText(b.text),position=content.toLowerCase().indexOf(query.toLowerCase().trim().split(/\s+/)[0]),start=Math.max(0,position-80),excerpt=(start?'…':'')+content.slice(start,start+350)+(content.length>start+350?'…':'');return <button className="notes-result" key={b.id} onClick={()=>go(b.date,b.id)}><small>{dateLabel(b.date)}{b.title?' · '+b.title:''}</small><p><Highlight text={excerpt} query={view==='search'?query:''}/></p></button>;})}</div>{!pageMatches.length&&!results.length&&(view==='search'?query:tag)&&<p className="notes-empty">No matching writing yet.</p>}
  </section>}
  <p className={'notes-status notes-save-status'+(/could not|unavailable|failed|error/i.test(store.status)?' is-error':'')} role="status" title="Private to your account">{store.fileStatus||store.status}</p>
 </main>;
}
