import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { materialize, noteDay, tagsIn, matchesSearch, validateBackup, type Operation, type Block } from '@/features/notes/model';
import { handleNotes } from '../../functions/private-notes/src/handler.js';
const block:Block={id:'block-1',date:'2026-12-10',text:'Walk with #Anna #Todo',style:'paragraph',order:1,createdAt:'2026-12-10'};
const operation=(id:string,patch:Operation['patch'],baseText?:string):Operation=>({id,entity:'block-1',kind:'block',stamp:id.padStart(16,'0')+':device',patch,...(baseText!==undefined?{baseText}:{})});
describe('private notebook model',()=>{
 it('uses Shanghai calendar days across midnight and year boundaries',()=>{expect(noteDay(new Date('2026-12-31T16:01:00Z'))).toBe('2027-01-01');});
 it('tags apply to a whole block and search matches all words including writing titles',()=>{expect(tagsIn('A #Anna memory\n#ANNA #Todo')).toEqual(['anna','todo']);expect(matchesSearch({...block,title:'Evening'},'evening anna')).toBe(true);expect(matchesSearch(block,'anna missing')).toBe(false);});
 it('merges different fields and preserves concurrent same-block text',()=>{
  const result=materialize([operation('1',{...block}),operation('2',{text:'First edit'},block.text),operation('3',{text:'Other device'},block.text),operation('4',{order:5})]);
  expect(result.blocks[0]).toMatchObject({text:'Other device',order:5});expect(result.conflicts[0].text).toBe('First edit');
 });
 it('retains deletion tombstones and validates backups before import',()=>{expect(materialize([operation('1',{text:'kept'}),operation('2',{deleted:true})]).blocks[0].deleted).toBe(true);expect(()=>validateBackup({version:1,operations:[operation('1',{unexpected:'bad'})]})).toThrow();expect(validateBackup({version:1,operations:[operation('1',{date:block.date,text:'valid',style:'paragraph',order:1,createdAt:block.createdAt})]})).toHaveLength(1);});
});
describe('Notes backend isolation and replay',()=>{
 const docs=new Map<string,any>();const db={createDocument:vi.fn(async(_d,_c,id,data,permissions)=>{if(docs.has(id))throw {code:409};docs.set(id,{$id:id,...data,$permissions:permissions});}),getDocument:vi.fn(async(_d,_c,id)=>docs.get(id)),listDocuments:vi.fn(async()=>({documents:[...docs.values()]}))};
 beforeEach(()=>{docs.clear();vi.clearAllMocks();});
 it('denies anonymous, other teachers/admins, and disabled access before touching storage',async()=>{for(const args of [{userId:undefined},{userId:'other'},{userId:'owner',enabled:false}])await expect(handleNotes({db,allowedUser:'owner',body:{action:'list'},...args})).rejects.toMatchObject({code:args.userId?403:401});expect(db.listDocuments).not.toHaveBeenCalled();});
 it('ignores spoofed ownership and appends once with no direct document read permissions',async()=>{const args={db,userId:'owner',allowedUser:'owner',body:{action:'append',ownerId:'other',operations:[operation('1',{text:'Private'})]}};await handleNotes(args);await handleNotes(args);expect(docs.size).toBe(1);expect([...docs.values()][0]).toMatchObject({ownerId:'owner',$permissions:[]});});
 it('rejects changing an already accepted operation',async()=>{await handleNotes({db,userId:'owner',allowedUser:'owner',body:{action:'append',operations:[operation('1',{text:'original'})]}});await expect(handleNotes({db,userId:'owner',allowedUser:'owner',body:{action:'append',operations:[operation('1',{text:'replacement'})]}})).rejects.toMatchObject({code:409});});
 it('rejects unknown fields before writing any part of a batch',async()=>{await expect(handleNotes({db,userId:'owner',allowedUser:'owner',body:{action:'append',operations:[operation('1',{date:block.date,text:'valid',style:'paragraph',order:1,createdAt:block.createdAt}),operation('2',{ownerId:'other'})]}})).rejects.toMatchObject({code:400});expect(docs.size).toBe(0);});
});
