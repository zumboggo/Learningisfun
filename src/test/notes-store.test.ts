import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const cloud=vi.hoisted(()=>({operations:[] as any[],fail:false}));
vi.mock('@/lib/appwrite',()=>({functions:{createExecution:vi.fn(async(_id:string,body:string)=>{
 if(cloud.fail)throw Error('Offline test');const request=JSON.parse(body);
 if(request.action==='append'){for(const op of request.operations)if(!cloud.operations.some(x=>x.id===op.id))cloud.operations.push(op);return {responseBody:JSON.stringify({accepted:request.operations.map((x:any)=>x.id)}),responseStatusCode:200};}
 return {responseBody:JSON.stringify({operations:cloud.operations,cursor:'',more:false}),responseStatusCode:200};
})}}));
import { NotesStore } from '@/features/notes/store';
import { type Block } from '@/features/notes/model';
let stores:NotesStore[]=[];
async function open(user:string=crypto.randomUUID()){const store=new NotesStore(user);stores.push(store);await store.init();while(store.busy)await new Promise(r=>setTimeout(r,1));return store;}
const block:Block={id:'block-1',date:'2026-12-10',text:'A thought',style:'paragraph',order:1,createdAt:'2026-12-10'};
beforeEach(()=>{cloud.operations=[];cloud.fail=false;});
afterEach(async()=>{for(const store of stores){while(store.busy)await new Promise(r=>setTimeout(r,1));store.close();}stores=[];});
describe('durable Notes storage',()=>{
 it('does not create content on opening and keeps accounts separate',async()=>{const a=await open(),b=await open();expect(a.notebook.blocks).toEqual([]);await a.saveBlock(block);expect(a.notebook.blocks[0].text).toBe('A thought');expect(b.notebook.blocks).toEqual([]);});
 it('coalesces typing into a durable draft and recovers it after reopening',async()=>{const store=await open();await store.saveBlock(block);await store.saveBlock({...block,text:'A longer thought'},block.text);expect(await store.db.drafts.count()).toBe(1);expect(store.operations).toHaveLength(0);cloud.fail=true;const next=await open(store.userId);expect(next.notebook.blocks[0].text).toBe('A longer thought');});
 it('makes one task, preserves completion on text edits, and retains it when unlinked',async()=>{const store=await open();await store.change('settings','preferences',{defaultBoardId:'board-1'});await store.saveBlock({...block,text:'Call #Anna #Todo'});await store.sync();expect(store.notebook.tasks).toHaveLength(1);const task=store.notebook.tasks[0];await store.complete(task.id,true);await store.saveBlock({...block,text:'Call Anna tomorrow #Todo'},'Call #Anna #Todo');await store.sync();expect(store.notebook.tasks[0]).toMatchObject({done:true,text:'Call Anna tomorrow'});await store.saveBlock({...block,text:'Called Anna'},'Call Anna tomorrow #Todo');await store.sync();expect(store.notebook.tasks[0].detached).toBe(true);});
 it('saves writing once per session and includes it in cloud history',async()=>{const store=await open();const a=await store.saveWriting('session-1','Full writing text',5);const b=await store.saveWriting('session-1','Full writing text',5);expect(a.id).toBe(b.id);await store.sync();expect(store.notebook.blocks).toHaveLength(1);expect(cloud.operations.some(op=>op.patch.text==='Full writing text')).toBe(true);});
 it('restores backups without duplicates and rejects changed identities atomically',async()=>{const store=await open();await store.saveBlock(block);await store.sync();const backup={version:1,operations:store.operations};await store.restore(backup);expect(store.notebook.blocks).toHaveLength(1);await expect(store.restore({version:1,operations:[{...store.operations[0],patch:{text:'changed'}}]})).rejects.toThrow();expect(store.notebook.blocks[0].text).toBe('A thought');});
});
