'use strict';
const $=s=>document.querySelector(s), KEY='brainstorming-board-v1', LIBRARY_KEY='learning-planning:'+window.PLANNING_USER;
const todayTitle=()=>new Date().toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'});
const blankBoard=()=>({title:todayTitle(),rowCount:8,columnCount:10,rows:Array(10).fill(''),cards:Array(100).fill(''),cardDone:Array(100).fill(false),notes:['',''],footerNote:'',todoMode:true,todoChecked:[],todoIds:[],todoLinks:[],cardLinks:Array(100).fill(null),archive:[],calendar:{}});
const validBoard=s=>s&&typeof s.title==='string'&&Array.isArray(s.rows)&&s.rows.every(x=>typeof x==='string')&&Array.isArray(s.cards)&&s.cards.every(x=>typeof x==='string')&&((s.rows.length===5&&s.cards.length===40)||(s.rows.length===10&&s.cards.length===100&&Number.isInteger(s.rowCount)&&s.rowCount>=1&&s.rowCount<=10&&Number.isInteger(s.columnCount)&&s.columnCount>=1&&s.columnCount<=10));
function normalizeBoard(board){if(board.cards.length===100)return {...board,calendar:normalizeCalendar(board.calendar),todoIds:board.todoIds||[],todoLinks:board.todoLinks||[],cardLinks:Array.from({length:100},(_,i)=>board.cardLinks?.[i]||null),archive:Array.isArray(board.archive)?board.archive.filter(item=>item&&typeof item.text==='string'):[],cardDone:Array.from({length:100},(_,i)=>board.cardDone?.[i]===true),todoMode:true,todoChecked:Array.isArray(board.todoChecked)?board.todoChecked.map(x=>x===true):[],rowCount:8,columnCount:10,notes:Array.isArray(board.notes)?board.notes.slice(0,2):['',''],footerNote:board.footerNote||''};const next=blankBoard();next.title=board.title;board.rows.forEach((name,r)=>next.rows[r]=name);board.cards.forEach((text,i)=>next.cards[Math.floor(i/8)*10+i%8]=text);return next}
const visibleSlots=()=>Array.from({length:state.rowCount},(_,r)=>Array.from({length:state.columnCount},(_,c)=>r*10+c)).flat();
const slotNumber=i=>Math.floor(i/10)*state.columnCount+i%10+1;
const dimensionsText=()=>state.rowCount+(state.rowCount===1?' row × ':' rows × ')+state.columnCount+(state.columnCount===1?' column':' columns');
const newId=()=>crypto.randomUUID();
let library,currentId,state,active=0,dragged=null,draggedRow=null,timer;
try{const saved=JSON.parse(localStorage.getItem(LIBRARY_KEY));if(saved&&Array.isArray(saved.boards)&&saved.boards.length&&saved.boards.every(b=>typeof b.id==='string'&&validBoard(b.data))){saved.boards.forEach(b=>b.data=normalizeBoard(b.data));library=saved;currentId=saved.boards.some(b=>b.id===saved.currentId)?saved.currentId:saved.boards[0].id;state=saved.boards.find(b=>b.id===currentId).data}}catch{}
if(!library){state=blankBoard();currentId=newId();library={currentId,boards:[{id:currentId,data:state}]}}
// Preserve older ninth/tenth rows in a continuation board before fixing the template.
function preserveOverflow(){for(const b of [...library.boards]){if(b.data.cards.slice(80).some(t=>t.trim())||b.data.rows.slice(8).some(t=>t.trim()&&!/^Row (9|10)$/.test(t))){const extra=blankBoard();extra.title=b.data.title+' — continued';extra.rows.splice(0,2,...b.data.rows.slice(8));extra.cards.splice(0,20,...b.data.cards.slice(80));extra.cardDone.splice(0,20,...b.data.cardDone.slice(80));b.data.cardDone.fill(false,80);library.boards.push({id:newId(),data:extra});b.data.rows.splice(8,2,'','');b.data.cards.fill('',80)}}}
preserveOverflow();
library.boards.forEach(board=>{mergeAdditionalNotes(board.data);ensureTaskIds(board.data,board.id)});
function ensureTaskIds(data,id){const lines=(data.notes[0]||'').split('\n');data.todoIds=lines.map((_,i)=>data.todoIds?.[i]||id+'-task-'+i);data.todoLinks=lines.map((_,i)=>data.todoLinks?.[i]||null);data.cardLinks=Array.from({length:100},(_,i)=>data.cardLinks?.[i]||null)}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('show'),3500)}
function save(){ensureTaskIds(state,currentId);library.currentId=currentId;library.boards.find(b=>b.id===currentId).data=state;let ok=true;try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(library));$('#saved').innerHTML='<i></i> Saved on this device'}catch{ok=false;$('#saved').textContent='Storage unavailable — export to keep your work'}const slots=visibleSlots();const filled=slots.filter(i=>state.cards[i].trim()).length;$('#count').textContent=filled+' / '+slots.length+' cards';const hidden=state.cards.filter(t=>t.trim()).length-filled;$('#hidden-cards').textContent=hidden?hidden+' hidden cards retained — expand to see them.':'';$('#current-board-name').textContent=state.title.trim()||'Untitled board';$('#archive-count').textContent=String(library.boards.reduce((total,board)=>total+(board.data.archive?.length||0),0));if(ok&&typeof window!=='undefined'){window.brainstormingSaved?.();window.notesPlanningSaved?.()}return ok}
function closeBoards(){$('#boards-menu').hidden=true;$('#boards-toggle').setAttribute('aria-expanded','false')}
function refreshBoards(){const list=$('#boards-list');list.replaceChildren();for(const b of library.boards){const entry=document.createElement('div');entry.className='board-entry'+(b.id===currentId?' selected':'');const open=document.createElement('button');open.className='open-board';open.textContent=(b.id===currentId?'✓  ':'')+(b.data.title.trim()||'Untitled board');open.setAttribute('aria-label','Open board: '+(b.data.title.trim()||'Untitled board'));open.onclick=()=>{if(!save()){toast('Cannot save changes. Export before switching boards.');return}currentId=b.id;state=b.data;$('#title').value=state.title;render();closeBoards()};const del=document.createElement('button');del.className='delete-board';del.textContent='Delete';del.setAttribute('aria-label','Delete board: '+(b.data.title.trim()||'Untitled board'));del.onclick=()=>deleteBoard(b.id);entry.append(open,del);list.append(entry)}}
function deleteBoard(id){const board=library.boards.find(b=>b.id===id);if(!confirm('Delete “'+(board.data.title.trim()||'Untitled board')+'” and all its cards and archived items?'))return;const previous={boards:library.boards,currentId,state};library.boards=library.boards.filter(b=>b.id!==id);if(!library.boards.length)library.boards=[{id:newId(),data:blankBoard()}];if(id===currentId){currentId=library.boards[0].id;state=library.boards[0].data}if(!save()){library.boards=previous.boards;currentId=previous.currentId;state=previous.state;toast('Could not delete board: storage unavailable.');return}$('#title').value=state.title;render();refreshBoards();toast('Board deleted')}
$('#boards-toggle').onclick=()=>{const opening=$('#boards-menu').hidden;if(opening)refreshBoards();$('#boards-menu').hidden=!opening;$('#boards-toggle').setAttribute('aria-expanded',String(opening))};
document.addEventListener('click',e=>{if(!e.target.closest('.board-picker'))closeBoards()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeBoards()});
$('#save-board').onclick=()=>{if(save()){refreshBoards();toast('Board saved: '+(state.title.trim()||'Untitled board'))}else toast('Could not save. Export to keep your work.')};
$('#new-board').onclick=()=>{if(!save()){toast('Export your changes before creating a board.');return}const previous={currentId,state};currentId=newId();state=blankBoard();library.boards.push({id:currentId,data:state});if(!save()){library.boards.pop();currentId=previous.currentId;state=previous.state;toast('Could not create board: storage unavailable.');return}$('#title').value=state.title;render();closeBoards();$('#title').focus();$('#title').select();toast('New board ready. Give it a title.')};

function refreshPlanner(){
  const previous=JSON.parse(JSON.stringify(state)),archivedAt=new Date().toISOString();
  const items=[];
  state.cards.forEach((text,index)=>{
    if(!state.cardDone[index])return;
    if(text.trim())items.push({id:newId(),text,taskLink:state.cardLinks[index],kind:'Note',location:(state.rows[Math.floor(index/10)]||'Column '+(Math.floor(index/10)+1))+' · Cell '+(index%10+1),boardTitle:state.title,archivedAt});
    state.cards[index]='';state.cardDone[index]=false;state.cardLinks[index]=null;
  });
  {
    const remaining=[],checks=[],ids=[],links=[];
    (state.notes[0]||'').split('\n').forEach((text,index)=>{
      if(state.todoChecked[index]){
        if(text.trim())items.push({id:newId(),text,taskLink:state.todoLinks[index],kind:'To Do',location:'Top-left checklist',boardTitle:state.title,archivedAt});
      }else{remaining.push(text);checks.push(false);ids.push(state.todoIds[index]);links.push(state.todoLinks[index])}
    });
    state.notes[0]=remaining.join('\n');state.todoChecked=checks;state.todoIds=ids;state.todoLinks=links;
  }
  // Close gaps within each topic, preserving the original order and full text.
  for(let r=0;r<state.rowCount;r++){
    const start=r*10,remaining=state.cards.slice(start,start+state.columnCount).map((text,c)=>({text,link:state.cardLinks[start+c]})).filter(item=>item.text.trim());
    for(let c=0;c<state.columnCount;c++){state.cards[start+c]=remaining[c]?.text||'';state.cardLinks[start+c]=remaining[c]?.link||null;state.cardDone[start+c]=false}
  }
  // Keep named topics as content too; move only completely empty groups to the end.
  const columns=Array.from({length:state.rowCount},(_,r)=>({title:state.rows[r],cards:state.cards.slice(r*10,r*10+10),done:state.cardDone.slice(r*10,r*10+10),links:state.cardLinks.slice(r*10,r*10+10)}));
  const populated=column=>!!column.title.trim()||column.cards.some(text=>text.trim());
  const ordered=[...columns.filter(populated),...columns.filter(column=>!populated(column))];
  ordered.forEach((column,r)=>{state.rows[r]=column.title;state.cards.splice(r*10,10,...column.cards);state.cardDone.splice(r*10,10,...column.done);state.cardLinks.splice(r*10,10,...column.links)});
  state.archive=[...(state.archive||[]),...items];
  if(!save()){
    state=previous;library.boards.find(board=>board.id===currentId).data=state;
    render();toast('Nothing archived: storage unavailable. Back up your boards and try again.');return;
  }
  render();toast(items.length?'Archived '+items.length+' completed '+(items.length===1?'item.':'items.')+' Columns tidied.':'Columns tidied. No completed items to archive.');
}
function archiveColumn(r){
 if(!confirm('Are you sure you want to archive the whole column?'))return;
 const previous=JSON.parse(JSON.stringify(state)),archivedAt=new Date().toISOString();
 const title=state.rows[r].trim(),location=title||'Column '+(r+1),items=[];
 if(title)items.push({id:newId(),text:state.rows[r],kind:'Column title',location,boardTitle:state.title,archivedAt});
 for(let c=0;c<state.columnCount;c++){
  const index=r*10+c,text=state.cards[index];
  if(text.trim())items.push({id:newId(),text,taskLink:state.cardLinks[index],kind:'Note',location:location+' · Cell '+(c+1),boardTitle:state.title,archivedAt});
  state.cards[index]='';state.cardDone[index]=false;state.cardLinks[index]=null;
 }
 state.rows[r]='';state.archive=[...(state.archive||[]),...items];
 if(!save()){
  state=previous;library.boards.find(board=>board.id===currentId).data=state;
  render();toast('Column was not archived: storage unavailable.');return;
 }
 render();document.querySelector(`[data-row="${r}"] .archive-column`)?.focus({preventScroll:true});
 toast(items.length?'Column archived. Find it in Options → Archive.':'Column is already empty.');
}
function showArchive(){
  const list=$('#archive-list');list.replaceChildren();
  const entries=library.boards.flatMap(board=>(board.data.archive||[]).map(item=>({...item,currentTitle:board.data.title})));
  entries.sort((a,b)=>String(b.archivedAt||'').localeCompare(String(a.archivedAt||'')));
  for(const item of entries){
    const article=document.createElement('article');article.className='archive-item';
    const heading=document.createElement('h3');heading.textContent=item.boardTitle||item.currentTitle||'Untitled board';
    const meta=document.createElement('p');meta.className='archive-meta';
    const date=new Date(item.archivedAt);
    meta.textContent=[item.kind||'Note',item.location,Number.isNaN(date.getTime())?'':date.toLocaleString()].filter(Boolean).join(' · ');
    const text=document.createElement('div');text.className='archive-text';text.textContent=item.text;
    article.append(heading,meta,text);if(item.taskLink){const source=document.createElement('button');source.textContent='Open source note';source.onclick=()=>window.openNoteSource?.(item.taskLink);article.append(source)}list.append(article);
  }
  if(!entries.length){const empty=document.createElement('p');empty.textContent='No archived items yet. Use a column’s Archive button, or mark items as dealt with and use Refresh planner.';list.append(empty)}
  $('#archive-dialog').showModal();
}
$('#refresh-planner').onclick=refreshPlanner;
$('#open-archive').onclick=showArchive;

let expandedReturn=null;
function expandColumn(r){
 const dialog=$('#expanded-column'),list=$('#expanded-cards');
 expandedReturn={column:r,x:window.scrollX,y:window.scrollY,overflow:document.documentElement.style.overflow};
 $('#expanded-title').textContent=state.rows[r].trim()||'Column '+(r+1);
 list.replaceChildren();
 for(let c=0;c<state.columnCount;c++){
  const i=r*10+c;if(!state.cards[i].trim())continue;
  const card=document.createElement('article');card.className='expanded-card'+(state.cardDone[i]?' dealt-with':'');
  const number=document.createElement('span');number.className='expanded-number';number.textContent='Card '+(c+1);
  const text=document.createElement('p');text.textContent=state.cards[i];card.append(number,text);list.append(card);
 }
 if(!list.children.length){const empty=document.createElement('p');empty.textContent='No cards in this column yet.';list.append(empty)}
 document.documentElement.style.overflow='hidden';dialog.showModal();dialog.scrollTop=0;$('#close-expanded').focus();
}
$('#close-expanded').onclick=()=>$('#expanded-column').close();
$('#expanded-column').addEventListener('close',()=>{
 if(!expandedReturn)return;const previous=expandedReturn;expandedReturn=null;
 document.documentElement.style.overflow=previous.overflow;
 document.querySelector(`[data-row="${previous.column}"] .expand-column`)?.focus({preventScroll:true});
 window.scrollTo(previous.x,previous.y);
});

function columnMarkdown(r){
 const title=state.rows[r].trim()||'Column '+(r+1);
 const cards=state.cards.slice(r*10,r*10+state.columnCount).filter(text=>text.trim());
 return '**'+markdownText(title.replace(/\s*\n\s*/g,' '))+'**\n\n'+cards.map(text=>'- '+markdownText(text.trim().replace(/\r\n?/g,'\n')).split('\n').join('  \n  ')).join('\n')+'\n';
}
async function copyColumn(r){
 const text=columnMarkdown(r);
 try{await navigator.clipboard.writeText(text);toast('Column copied')}catch{
  const input=document.createElement('textarea');input.value=text;document.body.append(input);input.select();
  try{toast(document.execCommand('copy')?'Column copied':'Clipboard unavailable. Please allow clipboard access and try again.')}catch{toast('Clipboard unavailable. Please try again.')}finally{input.remove()}
 }
}
function columnSlides(r){
 return state.cards.slice(r*10,r*10+state.columnCount).flatMap((text,c)=>{
  if(!text.trim()||state.cardDone[r*10+c])return [];
  const lines=text.replace(/\r\n?/g,'\n').split('\n'),divider=lines.findIndex(line=>line.trim()==='---');
  return [{text:(divider<0?text:lines.slice(0,divider).join('\n')).trim(),notes:divider<0?'':lines.slice(divider+1).join('\n').trim()}];
 });
}
let presentation=null,audienceWindow=null;
function openAudience(){
 if(!presentation)return;
 if(audienceWindow&&!audienceWindow.closed){audienceWindow.focus();return}
 audienceWindow=window.open('about:blank','_blank','popup,width=1100,height=760');
 if(!audienceWindow){$('#presentation-status').textContent='Audience window blocked. Allow pop-ups, then select Open audience window.';return}
 const doc=audienceWindow.document;
 doc.open();doc.write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Audience presentation</title><style>*{box-sizing:border-box}body{margin:0;background:#fffefa;color:#292722;font-family:system-ui,sans-serif;height:100dvh;display:flex;flex-direction:column}header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 24px;border-bottom:1px solid #d4dfd6;font-size:14px}button{font:inherit;padding:8px 12px;border:1px solid #b8cabc;border-radius:8px;background:white;cursor:pointer}main{display:flex;flex-direction:column;text-align:center;font-family:Georgia,Charter,serif;flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:clamp(24px,6vw,90px);font-size:clamp(28px,4vw,62px);line-height:1.4;white-space:pre-wrap;overflow-wrap:anywhere}main p{margin:auto 0;flex-shrink:0;width:100%}button:focus-visible,main:focus-visible{outline:3px solid #47795e}</style></head><body><header><span id="audience-title"></span><span id="audience-count"></span><button id="audience-fullscreen">Full screen</button></header><main id="audience-slide" tabindex="0" aria-label="Current slide"></main></body></html>');doc.close();
 doc.getElementById('audience-fullscreen').onclick=async()=>{try{if(doc.fullscreenElement)await doc.exitFullscreen();else await doc.documentElement.requestFullscreen()}catch{doc.getElementById('audience-fullscreen').textContent='Use browser full screen'}};
 doc.addEventListener('keydown',presentationKeys);
 $('#presentation-status').textContent='Move the audience window to your projector or second display. Notes stay here.';
 renderSlide();
}
function renderSlide(){
 if(!presentation)return;const slide=presentation.slides[presentation.index],count=(presentation.index+1)+' / '+presentation.slides.length;
 $('#presentation-count').textContent=count;const previewText=document.createElement('p');previewText.textContent=slide.text||'(Blank audience slide)';$('#presenter-slide').replaceChildren(previewText);$('#presenter-notes').textContent=slide.notes||'No presenter notes for this slide.';
 $('#presenter-slide').scrollTop=0;$('#presenter-notes').scrollTop=0;
 $('#previous-slide').disabled=presentation.index===0;$('#next-slide').disabled=presentation.index===presentation.slides.length-1;
 if(audienceWindow&&!audienceWindow.closed){
  const doc=audienceWindow.document;doc.getElementById('audience-title').textContent=presentation.title;doc.getElementById('audience-count').textContent=count;
  const content=doc.getElementById('audience-slide');const text=doc.createElement('p');text.textContent=slide.text;content.replaceChildren(text);content.scrollTop=0;
 }
}
function stepSlide(delta){if(!presentation)return;const next=Math.max(0,Math.min(presentation.slides.length-1,presentation.index+delta));if(next!==presentation.index){presentation.index=next;renderSlide()}}
function presentationKeys(event){if(event.altKey||event.ctrlKey||event.metaKey)return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();stepSlide(event.key==='ArrowLeft'?-1:1)}else if(event.key==='Escape'){event.preventDefault();$('#column-presentation').close()}}
function playColumn(r){
 const slides=columnSlides(r);if(!slides.length){toast('No unfinished cards to present in this column.');return}
 presentation={slides,index:0,column:r,title:state.rows[r].trim()||'Column '+(r+1),x:window.scrollX,y:window.scrollY,overflow:document.documentElement.style.overflow};
 $('#presentation-title').textContent=presentation.title;document.documentElement.style.overflow='hidden';$('#column-presentation').showModal();renderSlide();openAudience();$('#end-presentation').focus();
}
$('#column-presentation').addEventListener('keydown',presentationKeys);
$('#column-presentation').addEventListener('close',()=>{
 if(!presentation)return;const previous=presentation;presentation=null;
 if(audienceWindow&&!audienceWindow.closed)audienceWindow.close();audienceWindow=null;
 document.documentElement.style.overflow=previous.overflow;document.querySelector(`[data-row="${previous.column}"] .play-column`)?.focus({preventScroll:true});window.scrollTo(previous.x,previous.y);
});
$('#previous-slide').onclick=()=>stepSlide(-1);$('#next-slide').onclick=()=>stepSlide(1);
$('#open-audience').onclick=openAudience;$('#end-presentation').onclick=()=>$('#column-presentation').close();
window.addEventListener('pagehide',()=>{if(audienceWindow&&!audienceWindow.closed)audienceWindow.close()});

function moveRow(from,to){if(from===to)return;const groups=state.rows.map((name,i)=>({name,cards:state.cards.slice(i*10,i*10+10),done:state.cardDone.slice(i*10,i*10+10),links:state.cardLinks.slice(i*10,i*10+10)}));const [moving]=groups.splice(from,1);groups.splice(to,0,moving);state.rows=groups.map(g=>g.name);state.cards=groups.flatMap(g=>g.cards);state.cardDone=groups.flatMap(g=>g.done);state.cardLinks=groups.flatMap(g=>g.links);render();toast('Column moved to position '+(to+1))}
function setupRowDrag(row,heading,grip,r){heading.draggable=true;heading.title='Drag to move this column';heading.ondragstart=e=>{if(e.target.closest('textarea,button')){e.preventDefault();return}e.stopPropagation();draggedRow=r;dragged=null;e.dataTransfer.setData('text/plain','row:'+r);e.dataTransfer.effectAllowed='move';row.classList.add('row-dragging')};heading.ondragend=()=>{draggedRow=null;document.querySelectorAll('.row').forEach(el=>el.classList.remove('row-dragging','row-over'))};row.ondragover=e=>{if(draggedRow!==null){e.preventDefault();e.dataTransfer.dropEffect='move';row.classList.add('row-over')}};row.ondragleave=e=>{if(!row.contains(e.relatedTarget))row.classList.remove('row-over')};row.ondrop=e=>{if(draggedRow===null)return;e.preventDefault();e.stopPropagation();const from=draggedRow;draggedRow=null;moveRow(from,r)};
let origin=null,target=r,moved=false;grip.onpointerdown=e=>{if(e.button!==0)return;origin={x:e.clientX,y:e.clientY};target=r;moved=false;grip.setPointerCapture(e.pointerId);e.preventDefault()};grip.onpointermove=e=>{if(!origin)return;if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>6)moved=true;if(!moved)return;row.classList.add('row-dragging');const destination=document.elementFromPoint(e.clientX,e.clientY)?.closest('.row');document.querySelectorAll('.row').forEach(el=>el.classList.remove('row-over'));if(destination){target=Number(destination.dataset.row);destination.classList.add('row-over')}};grip.onpointerup=()=>{if(!origin)return;origin=null;document.querySelectorAll('.row').forEach(el=>el.classList.remove('row-dragging','row-over'));if(moved)moveRow(r,target)};grip.onpointercancel=()=>{origin=null;document.querySelectorAll('.row').forEach(el=>el.classList.remove('row-dragging','row-over'))};grip.onkeydown=e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const to=Math.max(0,Math.min(state.rowCount-1,r+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1)));moveRow(r,to);document.querySelector(`[data-row="${to}"] .row-grip`).focus()}}}
function preview(text){const words=text.trim().split(/\s+/);return words.slice(0,8).join(' ')+(words.length>8?'…':'')}

function mergeAdditionalNotes(board){
  const notes=Array.isArray(board.notes)?board.notes:['',''];
  if(notes[1]){
    const first=notes[0]||'',extra=notes[1];
    board.todoChecked=[...(first?first.split('\n').map((_,i)=>board.todoChecked?.[i]===true):[]),...extra.split('\n').map(()=>false)];
    board.notes=[first?first+'\n'+extra:extra,''];
  }
}
function updateTodoPriorities(){
  let remaining=2;
  document.querySelectorAll('.todo-row').forEach(row=>{
    const input=row.querySelector('textarea'),check=row.querySelector('input[type=checkbox]');
    const priority=!!input.value.trim()&&!check.checked&&remaining>0;
    input.classList.toggle('priority',priority);row.querySelector('.todo-linked-text')?.classList.toggle('priority',priority);if(priority)remaining--;
  });
}
function moveTodo(from,to){
  const lines=(state.notes[0]||'').split('\n');
  if(from===to||from<0||to<0||from>=lines.length||to>=lines.length)return;
  const checks=lines.map((_,i)=>state.todoChecked[i]===true);
  const [text]=lines.splice(from,1),[checked]=checks.splice(from,1),[id]=state.todoIds.splice(from,1),[link]=state.todoLinks.splice(from,1);
  lines.splice(to,0,text);checks.splice(to,0,checked);state.todoIds.splice(to,0,id);state.todoLinks.splice(to,0,link);
  state.notes[0]=lines.join('\n');state.todoChecked=checks;
  renderTodos();save();
  $('#todo-list').querySelector(`[data-todo="${to}"] .todo-grip`).focus();
}
function moveTodoToCard(index,slot){
 const lines=(state.notes[0]||'').split('\n');
 if(!visibleSlots().includes(slot)||!lines[index]?.trim())return;
 const previous=JSON.parse(JSON.stringify(state)),text=lines[index];
 const occupied=!!state.cards[slot].trim();
 if(occupied&&(state.todoLinks[index]||state.cardLinks[slot])){toast('Unlink the Notes task before merging into an occupied card.');return;}
 state.cardLinks[slot]=state.todoLinks[index]||null;
 state.cards[slot]=occupied?state.cards[slot]+'\n\n'+text:text;
 state.cardDone[slot]=occupied?false:state.todoChecked[index]===true;
 lines.splice(index,1);state.todoChecked.splice(index,1);state.todoIds.splice(index,1);state.todoLinks.splice(index,1);state.notes[0]=lines.join('\n');
 if(!save()){
  state=previous;library.boards.find(board=>board.id===currentId).data=state;
  render();toast('Task was not moved: storage unavailable.');return;
 }
 render();document.querySelector(`[data-slot="${slot}"]`)?.focus({preventScroll:true});
 toast(occupied?'Task added to card. Existing text kept.':'Task moved to card.');
}
function setupTodoDrag(row,grip,index){
 let origin=null,target=index,cardTarget=null,moved=false;
 const clear=()=>{origin=null;cardTarget=null;document.querySelectorAll('.todo-row').forEach(item=>item.classList.remove('todo-dragging','todo-over'));document.querySelectorAll('.todo-drop-target').forEach(item=>item.classList.remove('todo-drop-target'))};
 grip.onpointerdown=e=>{
  if(e.button!==0)return;
  delete grip.dataset.dragEnded;origin={x:e.clientX,y:e.clientY};target=index;cardTarget=null;moved=false;
  grip.setPointerCapture(e.pointerId);e.preventDefault();
 };
 grip.onpointermove=e=>{
  if(!origin||Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<6&&!moved)return;
  moved=true;row.classList.add('todo-dragging');
  const list=$('#todo-list'),bounds=list.getBoundingClientRect();
  if(e.clientX>=bounds.left&&e.clientX<=bounds.right){
   if(e.clientY<bounds.top+28)list.scrollTop-=12;
   else if(e.clientY>bounds.bottom-28)list.scrollTop+=12;
  }
  if(e.clientY<48)window.scrollBy(0,-18);else if(e.clientY>window.innerHeight-48)window.scrollBy(0,18);
  const hit=document.elementFromPoint(e.clientX,e.clientY),destination=hit?.closest('.todo-row'),card=hit?.closest('#board .card') || (document.body.classList.contains('phone-board') && hit?.closest('.outline-head')?.parentElement.querySelector('.card.empty'));
  document.querySelectorAll('.todo-row').forEach(item=>item.classList.remove('todo-over'));
  document.querySelectorAll('.todo-drop-target').forEach(item=>item.classList.remove('todo-drop-target'));
  cardTarget=card?Number(card.dataset.slot):null;target=index;
  if(card)card.classList.add('todo-drop-target');
  else if(destination&&list.contains(destination)){target=Number(destination.dataset.todo);destination.classList.add('todo-over')}
 };
 grip.onpointerup=()=>{if(!origin)return;const to=target,slot=cardTarget,wasMoved=moved;clear();if(wasMoved)grip.dataset.dragEnded='true';if(wasMoved&&slot!==null)moveTodoToCard(index,slot);else moveTodo(index,to)};
 grip.onpointercancel=clear;grip.onlostpointercapture=clear;
 grip.onkeydown=e=>{
  if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
  e.preventDefault();moveTodo(index,index+(e.key==='ArrowUp'?-1:1));
 };
}
function renderTodos(focusIndex){
  mergeAdditionalNotes(state);ensureTaskIds(state,currentId);
  const list=$('#todo-list');list.replaceChildren();
  const heading=document.createElement('h2');heading.className='todo-heading';heading.textContent='To-Do';list.append(heading);window.phoneTodoHeading?.(heading);
  const lines=(state.notes[0]||'').split('\n');
  state.todoChecked=lines.map((_,i)=>state.todoChecked?.[i]===true);
  lines.forEach((text,index)=>{
    const row=document.createElement('div');row.className='todo-row';row.dataset.todo=index;
    const grip=document.createElement('button');grip.type='button';grip.className='todo-grip';grip.textContent='⠿';
    grip.setAttribute('aria-label','Reorder task '+(index+1));grip.title='Drag to reorder or move into a card; use up and down arrow keys to reorder';
    setupTodoDrag(row,grip,index);window.phoneTodoMove?.(grip,index,text);
    const check=document.createElement('input');check.type='checkbox';check.checked=state.todoChecked[index]===true;
    check.setAttribute('aria-label','Complete task '+(index+1));
    const input=document.createElement('textarea');input.rows=1;input.value=text;input.placeholder='To do…';input.setAttribute('aria-label','Task '+(index+1));
    input.classList.toggle('completed',check.checked);
    let source,linkedText;
    if(state.todoLinks[index]){input.readOnly=true;input.hidden=true;input.classList.add('todo-linked-input');linkedText=document.createElement('div');linkedText.className='todo-linked-text'+(check.checked?' completed':'');linkedText.textContent=text;source=document.createElement('button');source.type='button';source.className='todo-source';source.textContent='↗';source.title='Read the full task in its source note';source.setAttribute('aria-label','Open source note');source.onclick=()=>window.openNoteSource?.(state.todoLinks[index]);}
    const resize=()=>{input.style.height='auto';input.style.height=Math.max(21,input.scrollHeight)+'px'};
    check.onchange=()=>{state.todoChecked[index]=check.checked;input.classList.toggle('completed',check.checked);linkedText?.classList.toggle('completed',check.checked);updateTodoPriorities();save()};
    input.oninput=()=>{
      const current=state.notes[0].split('\n'),parts=input.value.split('\n');
      current.splice(index,1,...parts);state.notes[0]=current.join('\n');
      if(parts.length>1){state.todoChecked.splice(index,1,...parts.map((_,i)=>i===0&&check.checked));state.todoIds.splice(index,1,...parts.map((_,i)=>i===0?state.todoIds[index]:newId()));state.todoLinks.splice(index,1,...parts.map(()=>null));}
      save();if(parts.length>1)renderTodos(index+parts.length-1);else {resize();updateTodoPriorities();}
    };
    input.onkeydown=e=>{
      if(e.isComposing||e.keyCode===229)return;
      if(input.readOnly){if(e.key==='Enter'){e.preventDefault();window.openNoteSource?.(state.todoLinks[index]);}return;}
      if(e.key==='Enter'){
        e.preventDefault();const start=input.selectionStart,end=input.selectionEnd;
        const current=state.notes[0].split('\n');current.splice(index,1,input.value.slice(0,start),input.value.slice(end));
        state.notes[0]=current.join('\n');
        while(state.todoChecked.length<lines.length)state.todoChecked.push(false);
        state.todoChecked.splice(index+1,0,false);state.todoIds.splice(index+1,0,newId());state.todoLinks.splice(index+1,0,null);save();renderTodos(index+1);
      }else if(e.key==='Backspace'&&!input.value&&lines.length>1){
        e.preventDefault();const current=state.notes[0].split('\n');current.splice(index,1);state.notes[0]=current.join('\n');state.todoChecked.splice(index,1);state.todoIds.splice(index,1);state.todoLinks.splice(index,1);save();renderTodos(Math.max(0,index-1));
      }
    };
    row.append(grip,check);if(linkedText)row.append(linkedText);row.append(input);if(source)row.append(source);list.append(row);resize();
    if(index===focusIndex){input.focus();input.setSelectionRange(input.value.length,input.value.length)}
  });
  updateTodoPriorities();
}
window.addEventListener('resize',()=>{document.querySelectorAll('.todo-row textarea').forEach(input=>{input.style.height='auto';input.style.height=Math.max(21,input.scrollHeight)+'px'})});

function render(){const board=$('#board');renderTodos();$('#footer-note').value=state.footerNote||'';$('#board-summary').textContent=state.rowCount+(state.rowCount===1?' row. ':' rows. ')+(state.rowCount*state.columnCount)+(state.rowCount*state.columnCount===1?' possibility.':' possibilities.');$('#copy-summary').textContent='Copy pastes into '+dimensionsText()+'. Card exports keep full text; backups also include calendar notes.';board.replaceChildren();renderCalendar();state.rows.slice(0,state.rowCount).forEach((label,r)=>{const row=document.createElement('div');row.className='row';row.dataset.row=r;const heading=document.createElement('div');heading.className='row-label';const n=document.createElement('span');n.textContent=String(r+1).padStart(2,'0');const grip=document.createElement('button');grip.type='button';grip.className='row-grip';grip.textContent='⠿';grip.setAttribute('aria-label','Move column '+(r+1)+'; drag or use arrow keys');const input=document.createElement('textarea');input.rows=5;input.placeholder='Topic / question';input.value=label;input.maxLength=300;input.setAttribute('aria-label','Name column '+(r+1));input.addEventListener('input',()=>{state.rows[r]=input.value;save()});const caption=document.createElement('div');caption.className='row-caption';const expand=document.createElement('button');expand.type='button';expand.className='expand-column';expand.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5M3 3l6 6m12-6-6 6m6 12-6-6M3 21l6-6"/></svg>';expand.title='Expand column';expand.setAttribute('aria-label','Expand column '+(r+1));expand.onclick=()=>expandColumn(r);const archive=document.createElement('button');archive.type='button';archive.className='archive-column';archive.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v12h14V8M9 12h6"/></svg>';archive.title='Archive whole column';archive.setAttribute('aria-label','Archive column '+(r+1));archive.onclick=()=>archiveColumn(r);caption.append(n,archive,grip);const controls=document.createElement('div');controls.className='column-controls';const play=document.createElement('button');play.type='button';play.className='play-column';play.textContent='▶';play.setAttribute('aria-label','Play column '+(r+1));play.title='Present this column';play.onclick=()=>playColumn(r);const md=document.createElement('button');md.type='button';md.className='copy-column';md.textContent='md';md.setAttribute('aria-label','Copy column '+(r+1)+' as Markdown');md.title='Copy full column, including presenter notes';md.onclick=()=>copyColumn(r);controls.append(expand,play,md);heading.append(caption,input,controls);setupRowDrag(row,heading,grip,r);row.append(heading);for(let c=0;c<state.columnCount;c++){const i=r*10+c,card=document.createElement('button');card.className='card'+(!state.cards[i].trim()?' empty':'')+(state.cardDone[i]?' dealt-with':'');card.draggable=!!state.cards[i].trim();card.dataset.slot=i;card.setAttribute('aria-label',`${label}, slot ${c+1}${state.cardDone[i]?' (dealt with)':''}: ${state.cards[i].trim()?preview(state.cards[i]):'Add a thought'}`);const num=document.createElement('span');num.className='number';num.textContent=String(slotNumber(i)).padStart(2,'0');const text=document.createElement('span');text.className=state.cards[i].trim()?'preview':'plus';text.textContent=state.cards[i].trim()?preview(state.cards[i]):'+';card.append(num,text);card.onclick=()=>openCard(i);card.ondragstart=e=>{e.stopPropagation();draggedRow=null;dragged=i;e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move';card.classList.add('dragging')};card.ondragend=()=>{dragged=null;document.querySelectorAll('.card').forEach(el=>el.classList.remove('dragging','over'))};card.ondragover=e=>{if(dragged!==null){e.preventDefault();e.dataTransfer.dropEffect='move';card.classList.add('over')}};card.ondragleave=()=>card.classList.remove('over');card.ondrop=e=>{if(dragged===null)return;e.preventDefault();e.stopPropagation();if(dragged!==null){const from=dragged;dragged=null;swapCards(from,i);document.querySelector(`[data-slot="${i}"]`).focus()}};row.append(card)}board.append(row)});window.renderPhoneColumns?.();$('#board-summary').textContent='8 topic columns · 80 cards';save()}
function swapCards(a,b){[state.cardLinks[a],state.cardLinks[b]]=[state.cardLinks[b],state.cardLinks[a]];[state.cards[a],state.cards[b]]=[state.cards[b],state.cards[a]];[state.cardDone[a],state.cardDone[b]]=[state.cardDone[b],state.cardDone[a]];render();toast(a===b?'Already in this slot':'Cards swapped')}
function updateCompletionButton(){
  const button=$('#complete-note'),done=state.cardDone[active]===true;
  button.setAttribute('aria-pressed',String(done));button.disabled=!state.cards[active].trim();
  button.title=done?'Mark note as still to address':'Mark note as dealt with';
  button.setAttribute('aria-label',button.title);
}
$('#complete-note').onclick=()=>{
  const previous=state.cardDone[active];state.cardDone[active]=!previous;
  if(!save()){state.cardDone[active]=previous;toast('Could not save this change.');return}
  updateCompletionButton();render();
  toast(state.cardDone[active]?'Marked as dealt with':'Marked as still to address');
};
function openCard(i){active=i;$('#thought').readOnly=!!state.cardLinks[i];$('#thought').title=state.cardLinks[i]?'Edit text in the source note':'';window.notesCardOpened?.(state.cardLinks[i]);$('#move').disabled=visibleSlots().length===1;$('#card-location').textContent=`${state.rows[Math.floor(i/10)]||'Column '+(Math.floor(i/10)+1)} / CARD ${slotNumber(i)}`;$('#thought').value=state.cards[i];updateCompletionButton();$('#move-controls').hidden=true;$('#destination').replaceChildren();for(const j of visibleSlots()){if(j===i)continue;const o=document.createElement('option');o.value=j;o.textContent=`${slotNumber(j)} · ${state.rows[Math.floor(j/10)]||'Column '+(Math.floor(j/10)+1)}`;$('#destination').append(o)}$('#editor').showModal();$('#thought').focus()}
$('#thought').oninput=()=>{state.cards[active]=$('#thought').value;if(!state.cards[active].trim())state.cardDone[active]=false;updateCompletionButton();save()};$('#editor').addEventListener('close',()=>{render();document.querySelector(`[data-slot="${active}"]`).focus()});$('#thought').onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){
    e.preventDefault();state.cards[active]=$('#thought').value;
    if(save())$('#editor').close();
  }
};
$('#delete-note').onclick=()=>{
  const previous=state.cards[active],wasDone=state.cardDone[active],wasLink=state.cardLinks[active];state.cardLinks[active]=null;state.cards[active]='';state.cardDone[active]=false;
  if(!save()){state.cards[active]=previous;state.cardDone[active]=wasDone;state.cardLinks[active]=wasLink;toast('Could not delete note: storage unavailable.');return}
  $('#thought').value='';$('#editor').close();toast('Note deleted');
};$('#move').onclick=()=>{$('#move-controls').hidden=!$('#move-controls').hidden};$('#swap').onclick=()=>{const to=Number($('#destination').value);swapCards(active,to);active=to;$('#editor').close()};
$('#title').value=state.title;$('#title').oninput=e=>{state.title=e.target.value;save()};
// Parse spreadsheet CSV, including quoted commas, escaped quotes and multiline cells.
function parseCSV(source){
 const text=source.replace(/^\uFEFF/,'');const rows=[];let row=[],field='',quoted=false,closed=false;
 const endField=()=>{row.push(field);field='';closed=false};
 const endRow=()=>{endField();rows.push(row);row=[]};
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(quoted){if(ch==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=ch;continue}
  if(ch===','){endField();continue}
  if(ch==='\r'||ch==='\n'){endRow();if(ch==='\r'&&text[i+1]==='\n')i++;continue}
  if(closed){if(ch===' '||ch==='\t')continue;throw new Error('The CSV has unexpected text after a closing quote.')}
  if(ch==='"'){if(field.length)throw new Error('A quoted CSV cell must start with a quote.');quoted=true;continue}
  field+=ch;
 }
 if(quoted)throw new Error('The CSV has a quoted cell that is missing its closing quote.');
 if(field.length||row.length||closed||!rows.length)endRow();
 return rows;
}
function cardsFromCSV(text){
 let rows=parseCSV(text);
 if(!rows.some(row=>row.some(cell=>cell.trim())))throw new Error('This CSV is empty. Add some text and try again.');
 while(rows.length>8&&rows.at(-1).every(cell=>!cell.trim()))rows.pop();
 const imported={cards:Array(100).fill(''),rowCount:state.rowCount,columnCount:state.columnCount};
 if(rows.every(row=>row.length===1)){
  if(rows.length>80)throw new Error('A single-column CSV can have up to 80 items.');
  imported.columnCount=10;
  imported.rowCount=8;
  rows.forEach((row,i)=>imported.cards[Math.floor(i/imported.columnCount)*10+i%imported.columnCount]=row[0]);return imported;
 }
 if(rows.length>8||rows.some(row=>row.slice(10).some(cell=>cell.trim())))throw new Error('Please use up to 8 rows × 10 columns, or a single column of up to 80 items. Nothing was imported.');
 imported.rowCount=8;imported.columnCount=10;
 rows.forEach((row,r)=>row.slice(0,10).forEach((cell,c)=>imported.cards[r*10+c]=cell));return imported;
}
function addImportedBoard(imported,name){
 if(!save())throw new Error('Could not save your current board. Export it before importing.');
 const previous={currentId,state};
 currentId=newId();state={...blankBoard(),title:name||'Imported board',...imported};library.boards.push({id:currentId,data:state});
 if(!save()){library.boards.pop();currentId=previous.currentId;state=previous.state;$('#title').value=state.title;render();throw new Error('Storage is full or unavailable. The CSV was not imported.')}
 $('#title').value=state.title;render();refreshBoards();closeBoards();toast('Imported '+imported.cards.filter(c=>c.trim()).length+' cards into a new board.');
}
$('#import-csv').onclick=()=>$('#csv-file').click();
$('#csv-file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;const button=$('#import-csv');button.disabled=true;
 try{
  if(file.size>2*1024*1024)throw new Error('Please choose a CSV smaller than 2 MB.');
  const cards=cardsFromCSV(await file.text());addImportedBoard(cards,file.name.replace(/\.csv$/i,'').trim().slice(0,120));
 }catch(error){toast(error.message||'Could not read this CSV. Please try another file.')}finally{button.disabled=false;e.target.value=''}
};

function cleanCell(s){return s.replace(/[\t\r\n]+/g,' ')}
function matrix(){return Array.from({length:state.rowCount},(_,r)=>state.cards.slice(r*10,r*10+state.columnCount))}
function download(data,type,ext){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=(state.title.trim().replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,70)||'Brainstorming')+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
// Escape literal board text so punctuation cannot change the exported structure.
function markdownText(text){return text.replace(/\\/g,'\\\\').replace(/([`*_{}\[\]()#+.!|>~-])/g,'\\$1').replace(/&/g,'&amp;').replace(/</g,'&lt;');}
function boardMarkdown(){
 const heading=text=>'**'+markdownText(text.trim().replace(/\s*\n\s*/g,' '))+'**';
 const item=text=>markdownText(text.trim().replace(/\r\n?/g,'\n')).split('\n').join('  \n  ');
 const sections=[heading(state.title||'Brainstorming'),'**To-dos**'];
 const todos=(state.notes[0]||'').split('\n').filter((text,index)=>text.trim()&&!state.todoChecked[index]);
 if(todos.length)sections[1]+='\n\n'+todos.map(text=>'- [ ] '+item(text)).join('\n');
 for(let r=0;r<state.rowCount;r++){
  const cards=state.cards.slice(r*10,r*10+state.columnCount).filter((text,c)=>text.trim()&&!state.cardDone[r*10+c]);
  if(cards.length)sections.push(heading(state.rows[r]||'Column '+(r+1))+'\n\n'+cards.map(text=>'- '+item(text)).join('\n'));
 }
 return sections.join('\n\n')+'\n';
}
$('#export-markdown').onclick=async()=>{
 const text=boardMarkdown();
 // Start clipboard access during the click, before downloading the identical text.
 const copied=(async()=>{try{await navigator.clipboard.writeText(text);return true}catch{
  const input=document.createElement('textarea');input.value=text;input.style.position='fixed';input.style.opacity='0';document.body.append(input);input.select();
  try{return document.execCommand('copy')}catch{return false}finally{input.remove()}
 }})();
 try{download(text,'text/markdown;charset=utf-8','md');toast(await copied?'Markdown downloaded and copied.':'Markdown downloaded. Clipboard unavailable; copy the text from the file.')}catch{toast(await copied?'Markdown copied. Download unavailable; paste into a text file.':'Could not export Markdown. Please try again.')}
};
$('#csv').onclick=()=>{const csv=matrix().map(row=>row.map(s=>'"'+s.replace(/"/g,'""')+'"').join(',')).join('\r\n');download('\ufeff'+csv,'text/csv;charset=utf-8','csv');toast('CSV exported · '+dimensionsText())};
$('#copy').onclick=async()=>{const rows=matrix(),plain=rows.map(r=>r.map(cleanCell).join('\t')).join('\n');const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');const html='<table>'+rows.map(r=>'<tr>'+r.map(s=>'<td>'+escape(cleanCell(s))+'</td>').join('')+'</tr>').join('')+'</table>';try{if(window.ClipboardItem&&navigator.clipboard.write){await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([plain],{type:'text/plain'}),'text/html':new Blob([html],{type:'text/html'})})])}else await navigator.clipboard.writeText(plain);toast('Copied! Paste into a spreadsheet for '+(state.rowCount*state.columnCount)+' cells.')}catch{try{await navigator.clipboard.writeText(plain);toast('Copied · '+dimensionsText())}catch{const ta=document.createElement('textarea');ta.value=plain;document.body.append(ta);ta.select();const ok=document.execCommand('copy');ta.remove();toast(ok?'Copied · '+dimensionsText():'Clipboard blocked. Use Export as CSV instead.')}}};
// A dependency-free A4 PDF, using embedded JPEG pages to preserve any script or font.
function wrap(ctx,text,width){const lines=[];for(const para of text.split('\n')){let line='';for(const word of para.split(/\s+/)){const candidate=line?line+' '+word:word;if(ctx.measureText(candidate).width<=width){line=candidate;continue}if(line){lines.push(line);line=''}for(const ch of Array.from(word)){if(ctx.measureText(line+ch).width>width&&line){lines.push(line);line=ch}else line+=ch}}lines.push(line)}return lines}
function makePage(){const canvas=document.createElement('canvas');canvas.width=1190;canvas.height=1684;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1190,1684);return{canvas,ctx}}
async function exportPDF(){const btn=$('#pdf');btn.disabled=true;try{if(document.fonts)await document.fonts.ready;const {canvas,ctx}=makePage();let overflow=false;
function box(x,y,w,h,text,bold=false,done=false){ctx.strokeStyle=bold?'#111':'#666';ctx.lineWidth=bold?3:1;ctx.strokeRect(x,y,w,h);let size=bold?19:16;let lines=[];do{ctx.font=(bold?'bold ':'')+size+'px sans-serif';lines=wrap(ctx,text,w-16);if(lines.length*(size*1.3)<=h-16)break;size--}while(size>7);if(lines.length*(size*1.3)>h-16)overflow=true;ctx.save();ctx.beginPath();ctx.rect(x+5,y+5,w-10,h-10);ctx.clip();ctx.fillStyle='#111';lines.forEach((line,i)=>{const baseline=y+8+size+i*size*1.3;ctx.fillText(line,x+8,baseline);if(done){ctx.strokeStyle='#111';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+8,baseline-size*.35);ctx.lineTo(x+8+ctx.measureText(line).width,baseline-size*.35);ctx.stroke()}});ctx.restore()}
{
box(60,60,344,1450,'');ctx.save();ctx.beginPath();ctx.rect(65,65,334,1440);ctx.clip();ctx.font='16px sans-serif';ctx.fillStyle='#111';ctx.strokeStyle='#111';ctx.lineWidth=1;ctx.font='bold 16px sans-serif';ctx.fillText('To-Do',69,84);ctx.font='16px sans-serif';let y=112;
(state.notes[0]||'').split('\n').forEach((text,index)=>{
  const lines=wrap(ctx,text,302),checked=state.todoChecked?.[index]===true;
  ctx.strokeRect(69,y-13,12,12);
  if(checked){ctx.beginPath();ctx.moveTo(71,y-8);ctx.lineTo(75,y-3);ctx.lineTo(80,y-12);ctx.stroke()}
  lines.forEach(line=>{if(y>1502)overflow=true;ctx.fillText(line,89,y);if(checked){ctx.beginPath();ctx.moveTo(89,y-5);ctx.lineTo(89+ctx.measureText(line).width,y-5);ctx.stroke()}y+=20.8});
});ctx.restore();
}box(60,1538,344,86,state.title,true);box(444,1538,686,86,state.footerNote||'');
for(let r=0;r<8;r++){const x=444+(r%4)*175,y=60+Math.floor(r/4)*738;box(x,y,161,70,state.rows[r],true);for(let c=0;c<10;c++)box(x,y+84+c*62,161,52,state.cards[r*10+c],false,state.cardDone[r*10+c])}
download(encodePDF([canvas]),'application/pdf','pdf');toast(overflow?'A4 saved. Some text is too long for the sheet; full text remains in your board and backup.':'A4 planning sheet saved')}catch(error){toast('Could not create the PDF. Please try again.');console.error(error)}finally{btn.disabled=false}}
function encodePDF(pages){const enc=new TextEncoder(),chunks=[],offsets=[0];let pos=0;const add=s=>{const b=typeof s==='string'?enc.encode(s):s;chunks.push(b);pos+=b.length};const obj=(id,body)=>{offsets[id]=pos;add(id+' 0 obj\n');add(body);add('\nendobj\n')};add('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')}] >>`);pages.forEach((canvas,i)=>{const id=3+i*3;obj(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`);const bytes=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.92).split(',')[1]),c=>c.charCodeAt(0));offsets[id+1]=pos;add(`${id+1} 0 obj\n<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);add(bytes);add('\nendstream\nendobj\n');const stream='q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';obj(id+2,`<< /Length ${enc.encode(stream).length} >>\nstream\n${stream}\nendstream`)});const xref=pos;add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);return new Blob(chunks,{type:'application/pdf'})}
$('#footer-note').oninput=e=>{state.footerNote=e.target.value;save()};
$('#backup').onclick=()=>download(JSON.stringify(library,null,2),'application/json','json');
$('#restore').onclick=()=>$('#backup-file').click();
$('#backup-file').onchange=async e=>{try{const data=JSON.parse(await e.target.files[0].text());if(!Array.isArray(data.boards)||!data.boards.every(b=>validBoard(b.data)))throw Error('Please choose a Brainstorming backup.');for(const b of data.boards)library.boards.push({id:newId(),data:normalizeBoard(b.data)});preserveOverflow();library.boards.forEach(board=>{mergeAdditionalNotes(board.data);ensureTaskIds(board.data,board.id)});save();refreshBoards();toast('Boards restored. Existing boards kept.')}catch(err){toast(err.message)}finally{e.target.value=''}};

// Calendar entries are independent of existing thought cards; older boards start empty.
function normalizeCalendar(value){
  const result={};
  if(value&&typeof value==='object'&&!Array.isArray(value))for(const [id,item] of Object.entries(value)){
    if(!/^[\w-]+$/.test(id))continue;
    if(item===null)result[id]=null;
    else if(item&&typeof item.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(item.date)&&typeof item.text==='string')result[id]={date:item.date,text:item.text};
  }
  return result;
}
const dateKey=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
let calendarMonth=dateKey(new Date()).slice(0,7),calendarDay=dateKey(new Date()),calendarActive=null;
const calendarItems=day=>Object.entries(state.calendar||{}).filter(([,item])=>item&&item.date===day);
const calendarPreview=text=>text.trim().split(/\s+/).slice(0,2).join(' ')||'New item';
function calendarButton(text,label,action){const button=document.createElement('button');button.type='button';button.textContent=text;button.setAttribute('aria-label',label);button.onclick=action;return button}
function renderCalendar(){
  const host=$('#calendar');host.replaceChildren();
  const month=document.createElement('div');month.className='calendar-month';
  const toolbar=document.createElement('div');toolbar.className='calendar-toolbar';
  const changeMonth=offset=>{const d=new Date(calendarMonth+'-01T12:00:00');d.setMonth(d.getMonth()+offset);calendarMonth=dateKey(d).slice(0,7);calendarDay=calendarMonth+'-01';calendarActive=null;renderCalendar()};
  const picker=document.createElement('input');picker.type='month';picker.value=calendarMonth;picker.setAttribute('aria-label','Calendar month');picker.onchange=()=>{if(/^\d{4}-\d{2}$/.test(picker.value)){calendarMonth=picker.value;calendarDay=calendarMonth+'-01';calendarActive=null;renderCalendar()}};
  toolbar.append(calendarButton('‹','Previous month',()=>changeMonth(-1)),picker,calendarButton('›','Next month',()=>changeMonth(1)),calendarButton('Today','Go to today',()=>{calendarDay=dateKey(new Date());calendarMonth=calendarDay.slice(0,7);calendarActive=null;renderCalendar()}));
  const grid=document.createElement('div');grid.className='calendar-grid';grid.setAttribute('aria-label','Month dates');
  for(const name of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']){const label=document.createElement('span');label.className='calendar-weekday';label.textContent=name;grid.append(label)}
  const first=new Date(calendarMonth+'-01T12:00:00');first.setDate(1-(first.getDay()+6)%7);
  for(let i=0;i<42;i++){
    const date=new Date(first);date.setDate(first.getDate()+i);const key=dateKey(date),items=calendarItems(key);
    const day=calendarButton('',date.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'})+`, ${items.length} items`,()=>{calendarDay=key;calendarMonth=key.slice(0,7);calendarActive=null;renderCalendar()});
    day.className='calendar-day'+(key.slice(0,7)!==calendarMonth?' outside':'')+(key===calendarDay?' selected':'');day.dataset.date=key;day.setAttribute('aria-pressed',String(key===calendarDay));
    if(key===dateKey(new Date()))day.setAttribute('aria-current','date');
    const top=document.createElement('span');top.className='calendar-date';top.textContent=String(date.getDate());
    if(items.length){const badge=document.createElement('span');badge.className='calendar-count';badge.textContent=String(items.length);top.append(badge)}day.append(top);
    for(const [,item] of items.slice(0,3)){const line=document.createElement('span');line.className='calendar-preview';line.textContent=calendarPreview(item.text);day.append(line)}
    day.onkeydown=e=>{const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(!delta)return;e.preventDefault();const next=new Date(date);next.setDate(next.getDate()+delta);calendarDay=dateKey(next);calendarMonth=calendarDay.slice(0,7);calendarActive=null;renderCalendar();$('#calendar').querySelector(`[data-date="${calendarDay}"]`).focus()};grid.append(day);
  }
  month.append(toolbar,grid);
  const panel=document.createElement('section');panel.className='calendar-panel';panel.setAttribute('aria-label','Selected day');
  const heading=document.createElement('h2');heading.textContent=new Date(calendarDay+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'});
  const add=calendarButton('+ Add item','Add calendar item',()=>{state.calendar||={};calendarActive=newId();state.calendar[calendarActive]={date:calendarDay,text:''};save();renderCalendar();$('#calendar-note').focus()});
  panel.append(heading,add);
  const entries=document.createElement('div');entries.className='calendar-entries';const items=calendarItems(calendarDay);
  if(!items.length){const empty=document.createElement('p');empty.className='calendar-empty';empty.textContent='A clear day. Add something important.';entries.append(empty)}
  for(const [id,item] of items){
    const card=document.createElement('div');card.className='calendar-entry';
    card.append(calendarButton(item.text.trim()||'New item','Open calendar item: '+(item.text.trim()||'New item'),()=>{calendarActive=calendarActive===id?null:id;renderCalendar()}));
    if(id===calendarActive){const note=document.createElement('textarea');note.id='calendar-note';note.value=item.text;note.placeholder='Important words first…';note.setAttribute('aria-label','Full calendar note');note.oninput=()=>{item.text=note.value;card.firstChild.textContent=item.text.trim()||'New item';card.firstChild.setAttribute('aria-label','Open calendar item: '+(item.text.trim()||'New item'));save();const lines=$('#calendar').querySelector(`[data-date="${calendarDay}"]`).querySelectorAll('.calendar-preview');const index=items.findIndex(([key])=>key===id);if(lines[index])lines[index].textContent=calendarPreview(item.text)};
      card.append(note,calendarButton('Done','Close calendar note',()=>{calendarActive=null;renderCalendar()}),calendarButton('Remove','Remove calendar item',()=>{state.calendar[id]=null;calendarActive=null;save();renderCalendar()}));
    }entries.append(card);
  }
  panel.append(entries);host.append(month,panel);
}

$('#pdf').onclick=exportPDF;render();

// Disclosure panels leave all existing action handlers and board data intact.
for (const [trigger, panel] of [['options-toggle','planning-options'],['help-toggle','planning-help']]) {
  const button = $('#'+trigger), content = $('#'+panel);
  button.onclick = () => { content.hidden = !content.hidden; button.setAttribute('aria-expanded', String(!content.hidden)); };
  content.addEventListener('keydown', event => { if(event.key === 'Escape') { content.hidden = true; button.setAttribute('aria-expanded','false'); button.focus(); } });
  button.addEventListener('keydown', event => { if(event.key === 'Escape') { content.hidden = true; button.setAttribute('aria-expanded','false'); } });
}

// Freeze the current screen layout before print media can reflow the board.
// A dedicated frame keeps the surrounding app and old print rules off the page.
$('#print-board').onclick=async()=>{
  document.getElementById('board-print-frame')?.remove();
  const sheet=document.querySelector('.planning-sheet');
  // Print every column, including ones folded in the phone outline.
  const phoneOutline=document.body.classList.contains('phone-board');
  if(phoneOutline)document.body.classList.remove('phone-board');
  const bounds=sheet.getBoundingClientRect();
  if(!bounds.width||!bounds.height){if(phoneOutline)document.body.classList.add('phone-board');return;}
  const clone=sheet.cloneNode(true);
  const sources=[sheet,...sheet.querySelectorAll('*')];
  const copies=[clone,...clone.querySelectorAll('*')];
  sources.forEach((source,index)=>{
    const target=copies[index],style=getComputedStyle(source);
    for(const property of style)target.style.setProperty(property,style.getPropertyValue(property));
    if(source instanceof HTMLTextAreaElement){target.value=source.value;target.textContent=source.value;}
    if(source instanceof HTMLInputElement){target.value=source.value;target.checked=source.checked;}
  });
  if(phoneOutline)document.body.classList.add('phone-board');
  const landscape=bounds.width>bounds.height;
  const pageWidth=landscape?281:194,pageHeight=landscape?194:281;
  const scale=Math.min(pageWidth*96/25.4/bounds.width,(pageHeight-0.5)*96/25.4/bounds.height);
  const frame=document.createElement('iframe');
  frame.id='board-print-frame';frame.title='Board print preview';
  frame.style.cssText='position:fixed;left:-10000px;top:0;width:1px;height:1px;border:0';
  document.body.append(frame);
  const doc=frame.contentDocument;
  doc.open();doc.write('<!doctype html><html><head><title>Planning board</title><style>@page{size:A4 '+(landscape?'landscape':'portrait')+';margin:8mm}html,body{margin:0;padding:0;background:white}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}.print-page{position:relative;overflow:hidden;width:'+pageWidth+'mm;height:'+(pageHeight-0.5)+'mm}</style></head><body><div class="print-page"></div></body></html>');doc.close();
  clone.style.setProperty('width',bounds.width+'px');
  clone.style.setProperty('height',bounds.height+'px');
  clone.style.setProperty('margin','0');
  clone.style.setProperty('position','absolute');
  clone.style.setProperty('transform-origin','top left');
  clone.style.setProperty('transform','scale('+scale+')');
  doc.querySelector('.print-page').append(clone);
  sources.forEach((source,index)=>{copies[index].scrollTop=source.scrollTop;copies[index].scrollLeft=source.scrollLeft;});
  await doc.fonts?.ready;
  frame.contentWindow.addEventListener('afterprint',()=>frame.remove(),{once:true});
  frame.contentWindow.focus();
  frame.contentWindow.print();
};
