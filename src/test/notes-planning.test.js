import {test,expect} from 'vitest';
import {JSDOM} from 'jsdom';
import markup from '../features/planning/editor.html?raw';
import editor from '../features/planning/editor.js?raw';
import bridge from '../features/planning/notes.js?raw';
async function setup(){
 const dom=new JSDOM(markup,{url:'https://example.test/',runScripts:'outside-only'});const w=dom.window;w.PLANNING_USER='owner';w.PLANNING_NOTES=true;w.PLANNING_ORIGIN='https://example.test';w.confirm=()=>true;
 const tasks=[{id:'task-1',blockId:'block-1',date:'2026-12-10',text:'Call Anna',done:false,slot:null,boardId:'board-1'}],updates=[];
 w.notesPlanningRequest=async(action,body)=>{if(action==='notes-task'){updates.push(body);Object.assign(tasks[0],body.patch);}return {tasks:JSON.parse(JSON.stringify(tasks))};};
 w.eval(editor+"\nlibrary.boards[0].id='board-1';currentId='board-1';library.currentId='board-1';\n"+bridge+"\nwindow.testApi={moveTodoToCard,swapCards,refreshPlanner,archiveColumn,moveRow,getState:()=>state,getLibrary:()=>library};");
 await new Promise(r=>setTimeout(r,30));return {dom,w,tasks,updates};
}
test('injects one linked task and mirrors completion by stable ID',async()=>{const {dom,w,updates}=await setup();expect(w.testApi.getState().todoLinks.filter(Boolean)).toEqual(['task-1']);const box=w.document.querySelector('.todo-row input');box.checked=true;box.dispatchEvent(new w.Event('change'));await new Promise(r=>setTimeout(r,30));expect(updates.some(u=>u.taskId==='task-1'&&u.patch.done===true)).toBe(true);expect(w.testApi.getState().todoLinks.filter(Boolean)).toHaveLength(1);dom.window.close();});
test('card moves, swaps and row movement preserve source references',async()=>{const {dom,w}=await setup();w.testApi.moveTodoToCard(0,0);expect(w.testApi.getState().cardLinks[0]).toBe('task-1');w.testApi.swapCards(0,1);expect(w.testApi.getState().cardLinks[1]).toBe('task-1');w.testApi.moveRow(0,1);expect(w.testApi.getState().cardLinks[11]).toBe('task-1');dom.window.close();});
test('refresh archives a completed source task without losing its reference',async()=>{const {dom,w,updates}=await setup();w.testApi.getState().todoChecked[0]=true;w.testApi.refreshPlanner();await new Promise(r=>setTimeout(r,30));expect(w.testApi.getState().archive.some(item=>item.taskLink==='task-1')).toBe(true);expect(updates.some(u=>u.patch.archived)).toBe(true);dom.window.close();});

test('linked checklist rows keep a compact source arrow after the text, with no inline unlink control',async()=>{
 const {dom,w}=await setup();let opened='';w.openNoteSource=id=>{opened=id;};
 const row=[...w.document.querySelectorAll('.todo-row')].find(row=>row.querySelector('textarea').value==='Call Anna');
 expect([...row.children].map(child=>child.tagName)).toEqual(['BUTTON','INPUT','DIV','TEXTAREA','BUTTON']);
 expect(row.querySelector('textarea').hidden).toBe(true);expect(row.querySelector('.todo-linked-text').textContent).toBe('Call Anna');
 expect(row.lastElementChild.className).toBe('todo-source');expect(row.textContent).not.toContain('Unlink');
 row.lastElementChild.click();expect(opened).toBe('task-1');dom.window.close();
});

test('export copies ordered boxes and italic tasks without modifying the board',async()=>{
 const {dom,w}=await setup();
 try{
  const board=w.testApi.getState();
  board.title='Friday';
  board.rows[0]='Class';
  board.cards[1]='First\nidea';
  board.cards[4]='Next';
  board.cards[20]='Later';
  board.cardDone[20]=true;
  board.footerNote='Wrap up';
  const before=JSON.stringify(board);
  const requests=[];
  w.notesPlanningRequest=async(action,data)=>requests.push({action,...data});
  const button=w.document.querySelector('#export-page');
  button.click();
  button.click();
  expect(requests).toEqual([{action:'notes-page',title:'Friday',
   content:'## To-dos\n\n- *Call Anna*\n\n## Class\n\n- First idea\n\n- Next\n\n## Column 3\n\n- ✓ Later\n\n## Closing notes\n\n- Wrap up'}]);
  expect(JSON.stringify(board)).toBe(before);
 }finally{dom.window.close()}
});
