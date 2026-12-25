// Linked Notes tasks use stable references. The Notes store owns shared state;
// board snapshots retain their presentation and source references for exports.
(() => {
 if(!window.PLANNING_NOTES)return;
 // Copy visible text only. The page has no live task or board references.
 function pageSnapshot(){
  const sections=[];
  const line=text=>text.trim().replace(/\s*[\r\n]+\s*/g,' ');
  function section(title,items){
   if(title||items.length)sections.push('## '+title,...items);
  }
  function bullet(text,done,task){
   const value=line(text);
   return '- '+(done?'✓ ':'')+(task?'*'+value+'*':value);
  }
  const todos=(state.notes[0]||'').split('\n').flatMap((text,i)=>
   text.trim()?[bullet(text,state.todoChecked[i],true)]:[]);
  if(todos.length)section('To-dos',todos);
  for(let r=0;r<state.rowCount;r++){
   const items=[];
   for(let c=0;c<state.columnCount;c++){
    const i=r*10+c;
    if(state.cards[i].trim())items.push(bullet(state.cards[i],state.cardDone[i],state.cardLinks[i]));
   }
   const name=line(state.rows[r]);
   if(name||items.length)section(name||'Column '+(r+1),items);
  }
  if(state.footerNote.trim())section('Closing notes',[bullet(state.footerNote,false,false)]);
  return {title:state.title.trim()||'Untitled board',content:sections.join('\n\n')};
 }
 const exportPage=document.createElement('button');
 exportPage.type='button';
 exportPage.id='export-page';
 exportPage.textContent='Export to Notes page';
 $('#export-markdown').before(exportPage);
 exportPage.onclick=async()=>{
  exportPage.disabled=true;
  try{await window.notesPlanningRequest('notes-page',pageSnapshot())}
  catch(error){toast(error.message||'Could not create the page.');}
  finally{exportPage.disabled=false}
 };
 const key='learning-notes-planning-outbox:'+window.PLANNING_USER;
 let applying=false,busy=false,known=[],observed=new Map(),outbox={};
 try{outbox=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
 function positions(){
  const result=new Map();
  for(const board of library.boards){ensureTaskIds(board.data,board.id);const data=board.data;
   data.todoLinks.forEach((id,i)=>{if(id)result.set(id,{boardId:board.id,done:!!data.todoChecked[i],slot:null,order:i,archived:false,removed:false})});
   data.cardLinks.forEach((id,i)=>{if(id)result.set(id,{boardId:board.id,done:!!data.cardDone[i],slot:i,archived:false,removed:false})});
   for(const item of data.archive||[])if(item.taskLink&&!result.has(item.taskLink))result.set(item.taskLink,{boardId:board.id,archived:true});
  }return result;
 }
 observed=positions();
 function storeOutbox(){try{localStorage.setItem(key,JSON.stringify(outbox));return true}catch{toast('Task sync could not be saved. Keep this page open.');return false}}
 function capture(){
  if(applying)return;if(window.notesPlanningRemote){observed=positions();return;}
  const now=positions();
  for(const [id,value] of now){const old=observed.get(id);if(!old)continue;const patch={};for(const [field,next]of Object.entries(value))if(next!==old[field])patch[field]=next;if(Object.keys(patch).length)outbox[id]={...(outbox[id]||{}),...patch};}
  for(const [id,old]of observed)if(!now.has(id)&&library.boards.some(b=>b.id===old.boardId)){
   const board=library.boards.find(b=>b.id===old.boardId),kept=board.data.todoIds.includes(id)||(old.slot!==null&&board.data.cards[old.slot]?.trim());
   outbox[id]={...(outbox[id]||{}),...(kept?{detached:true}:{removed:true,detached:true})};
  }
  observed=now;storeOutbox();void refresh();
 }
 function removeReferences(id,keepText=false){
  for(const board of library.boards){const d=board.data;ensureTaskIds(d,board.id);let lines=(d.notes[0]||'').split('\n');
   for(let i=d.todoLinks.length-1;i>=0;i--)if(d.todoLinks[i]===id){if(keepText)d.todoLinks[i]=null;else{lines.splice(i,1);d.todoChecked.splice(i,1);d.todoIds.splice(i,1);d.todoLinks.splice(i,1)}}
   d.notes[0]=lines.join('\n');
   d.cardLinks.forEach((link,i)=>{if(link===id){d.cardLinks[i]=null;if(!keepText){d.cards[i]='';d.cardDone[i]=false;}}});
  }
 }
 function apply(tasks){
  applying=true;known=tasks;
  for(const task of tasks){
   if(outbox[task.id])continue;
   if(task.detached||task.removed){removeReferences(task.id,!task.removed);continue;}
   const board=library.boards.find(b=>b.id===task.boardId);if(!board)continue;
   const d=board.data;ensureTaskIds(d,board.id);
   const position=positions().get(task.id);
   if(task.archived){
    removeReferences(task.id);
    if(!(d.archive||[]).some(item=>item.taskLink===task.id))d.archive.push({id:'notes-'+task.id,taskLink:task.id,text:task.text,kind:'To Do',location:'Notes',boardTitle:d.title,archivedAt:new Date().toISOString()});
    continue;
   }
   d.archive=(d.archive||[]).filter(item=>item.taskLink!==task.id);
   const desiredSlot=Number.isInteger(task.slot)&&task.slot>=0&&task.slot<80?task.slot:null;
   if(desiredSlot!==null&&(!d.cards[desiredSlot]?.trim()||d.cardLinks[desiredSlot]===task.id)){
    removeReferences(task.id);d.cards[desiredSlot]=task.text;d.cardDone[desiredSlot]=!!task.done;d.cardLinks[desiredSlot]=task.id;
   }else{
    let index=d.todoLinks.indexOf(task.id);
    if(position?.boardId!==board.id||position?.slot!==null){removeReferences(task.id);index=-1;}
    let lines=(d.notes[0]||'').split('\n');
    if(index<0){if(lines.length===1&&!lines[0]){lines=[];d.todoIds=[];d.todoLinks=[];d.todoChecked=[];}index=lines.length&& !lines.at(-1).trim()?lines.length-1:lines.length;d.todoIds.splice(index,0,task.id);d.todoLinks.splice(index,0,task.id);d.todoChecked.splice(index,0,false);lines.splice(index,0,'');}
    lines[index]=task.text.replace(/\r?\n/g,' ');d.todoChecked[index]=!!task.done;if(lines.at(-1)?.trim()){lines.push('');d.todoIds.push(newId());d.todoLinks.push(null);d.todoChecked.push(false);}d.notes[0]=lines.join('\n');
   }
  }
  observed=positions();render();observed=positions();applying=false;
 }
 async function refresh(){
  if(busy)return;busy=true;
  try{
   for(const [id,patch]of Object.entries({...outbox})){
    await window.notesPlanningRequest('notes-task',{taskId:id,patch});
    if(JSON.stringify(outbox[id])===JSON.stringify(patch))delete outbox[id];storeOutbox();
   }
   if(!window.document)return;
   if(document.querySelector('dialog[open]')||['INPUT','TEXTAREA'].includes(document.activeElement?.tagName))return;
   const result=await window.notesPlanningRequest('notes-state');apply(result.tasks||[]);
  }catch(error){if(window.document)$('#cloud-message').textContent='Notes tasks: '+error.message;}finally{busy=false;}
 }
 window.notesPlanningSaved=capture;
 window.openNoteSource=id=>{const task=known.find(t=>t.id===id);if(task)parent.postMessage({type:'notes-open',date:task.date,blockId:task.blockId},window.PLANNING_ORIGIN)};
 const source=document.createElement('button');source.type='button';source.textContent='Open source note';source.hidden=true;$('#editor .editor-actions').prepend(source);
 const unlink=document.createElement('button');unlink.type='button';unlink.textContent='Unlink';unlink.hidden=true;$('#editor .editor-actions').prepend(unlink);
 window.notesCardOpened=id=>{source.hidden=!id;unlink.hidden=!id;source.onclick=()=>window.openNoteSource(id);unlink.onclick=()=>{if(confirm('Unlink this task? Both the note and card will be kept.')){state.cardLinks[active]=null;save();$('#editor').close();}};};
 setInterval(()=>{if(!document.hidden)void refresh()},10000);
 window.addEventListener('focus',()=>void refresh());window.addEventListener('online',()=>void refresh());document.addEventListener('focusout',()=>setTimeout(()=>void refresh(),100));
 void refresh();
})();
