import 'fake-indexeddb/auto';
import {beforeEach,describe,it,expect,vi} from 'vitest';
vi.mock('@/services/learning-content.service',()=>({executeLearningContent:vi.fn()}));
import {executeLearningContent} from '@/services/learning-content.service';
import {decisionSource,entryKey,newEntry,saveDraft,queueEntry,syncPortfolio,localEntries,portfolioDb,readPortfolio,syncNotebookDrafts,type Entry} from '@/services/ethics-portfolio.service';
import {newAttempt,extendAttempt,STONE_CLASS_ID} from '@/services/stone.service';
// @ts-expect-error Separately deployed backend module.
import {cleanEntry,choiceContext,ethicsPortfolioAction} from '../../functions/learning-content/src/ethics-portfolio.js';
const choices=['listen','needs','paid','bargain','investigate','balance','preserve','delegate','publish','council'];
const a=extendAttempt(newAttempt('alice',STONE_CLASS_ID,false),choices);
const draft=()=>({...newEntry('alice',STONE_CLASS_ID,decisionSource(a,1)),answers:['Distribute by need.','Needs differ, but equal shares are predictable.','I favour need with public reasons.']});
const call=vi.mocked(executeLearningContent);
beforeEach(async()=>{await portfolioDb.entries.clear();await portfolioDb.outbox.clear();call.mockReset();});
describe('reasoning records',()=>{
 it('reconstructs the actual source independently of supplied labels',()=>{const e=draft();const clean=cleanEntry({...e,submitted:true},null,{open:false});expect(clean.source.label).toContain('Distribute by need');expect(clean.source.outcome).toBeTruthy();expect(()=>choiceContext(['listen'],0)).toThrow();expect(()=>choiceContext(choices,99)).toThrow();});
 it('keeps the submitted original and allows only an opened reconsideration',()=>{const e=cleanEntry({...draft(),submitted:true},null,{open:false});expect(()=>cleanEntry({...e,answers:['Changed','why','now']},e,{open:true})).toThrow('preserved');expect(()=>cleanEntry({...e,reconsideration:'A peer noticed another cost.'},e,{open:false})).toThrow('not opened');expect(cleanEntry({...e,reconsideration:'I retain it for a stronger reason.'},e,{open:true}).answers).toEqual(e.answers);expect(()=>cleanEntry({...e,reconsideration:'late'},e,{open:true,deadline:'2020-01-01'})).toThrow('deadline');});
 it('accepts reading entries and rejects unsafe links and incomplete answers',()=>{const e={...draft(),source:{kind:'reading',title:'Ma’at',passage:'A specific passage',url:'https://example.org/reading'},submitted:true};expect(cleanEntry(e,null,{open:false}).source.kind).toBe('reading');expect(()=>cleanEntry({...e,source:{...e.source,url:'javascript:alert(1)'}},null,{})).toThrow();expect(()=>cleanEntry({...e,answers:['','','']},null,{})).toThrow();});
});
describe('account-scoped offline persistence',()=>{
 it('keeps drafts and queued originals across failure, and retries the same revision',async()=>{const e=draft();await saveDraft(e);expect((await localEntries('alice',STONE_CLASS_ID))[0].answers).toEqual(e.answers);expect(await localEntries('bob',STONE_CLASS_ID)).toEqual([]);await queueEntry({...e,submitted:true});call.mockRejectedValueOnce(Error('offline'));await expect(syncPortfolio('alice',STONE_CLASS_ID)).rejects.toThrow('offline');expect(await portfolioDb.outbox.count()).toBe(1);call.mockResolvedValue({saved:true});await syncPortfolio('alice',STONE_CLASS_ID);expect(await portfolioDb.outbox.count()).toBe(0);expect(call.mock.calls[0][0]).toEqual(call.mock.calls[1][0]);});
 it('sends originals before reconsiderations and preserves conflicts',async()=>{let e=await queueEntry({...draft(),submitted:true});e=await queueEntry({...e,reconsideration:'I still agree, after discussing the alternatives.'});call.mockResolvedValueOnce({saved:true}).mockRejectedValueOnce(Error('another device'));await expect(syncPortfolio('alice',STONE_CLASS_ID)).rejects.toThrow('another device');expect(await portfolioDb.outbox.count()).toBe(1);expect((await localEntries('alice',STONE_CLASS_ID))[0].reconsideration).toContain('still agree');expect(call.mock.calls.map(c=>(c[0].entry as any).revision)).toEqual([1,2]);});
 it('does not replace an unsent draft with a newer remote revision',async()=>{const e=draft();await saveDraft(e);call.mockResolvedValue({teacher:false,settings:{open:false},entries:[{...e,revision:2,answers:['remote','remote','remote']}]});await readPortfolio('alice',STONE_CLASS_ID);expect((await localEntries('alice',STONE_CLASS_ID))[0].answers).toEqual(e.answers);});
 it('prevents an older tab draft from replacing a submitted original',async()=>{const e=draft();await saveDraft(e);await queueEntry({...e,submitted:true});await expect(saveDraft({...e,answers:['stale','','']})).rejects.toThrow('another tab');expect((await localEntries('alice',STONE_CLASS_ID))[0].submitted).toBe(true);expect((await localEntries('alice',STONE_CLASS_ID))[0].answers).toEqual(e.answers);});
 it('never syncs preview writing',async()=>{await queueEntry({...draft(),preview:true,submitted:true});await syncPortfolio('alice',STONE_CLASS_ID);expect(call).not.toHaveBeenCalled();});
});
function fakeDb(){const rows=new Map<string,any>();return {rows,getDocument:vi.fn(async(_db:string,col:string,id:string)=>{if(col==='classes')return {teacherId:'teacher'};const row=rows.get(id);if(!row)throw Object.assign(Error('missing'),{code:404});return row;}),createDocument:vi.fn(async(_db:string,_col:string,id:string,data:any,_permissions:any[])=>{if(rows.has(id))throw Object.assign(Error('duplicate'),{code:409});const row={...data,$id:id,$createdAt:new Date().toISOString()};rows.set(id,row);return row;}),listDocuments:vi.fn(async()=>({documents:[]}))};}
describe('server authorization and concurrency',()=>{
 it('rejects nonmembers, other teachers, wrong classes and student stage changes',async()=>{const db=fakeDb(),base={db,databaseId:'main',body:{action:'readEthicsPortfolio',classId:STONE_CLASS_ID},userId:'outsider',profile:{role:'student'},memberClassIds:new Set()};await expect(ethicsPortfolioAction(base)).rejects.toThrow('membership');await expect(ethicsPortfolioAction({...base,profile:{role:'teacher'}})).rejects.toThrow('membership');await expect(ethicsPortfolioAction({...base,body:{...base.body,classId:'other'}})).rejects.toThrow('Ethics and Leadership');await expect(ethicsPortfolioAction({...base,memberClassIds:new Set([STONE_CLASS_ID]),body:{...base.body,action:'setEthicsPortfolioStage',open:true}})).rejects.toThrow('teacher');});
 it('uses authenticated ownership, creates immutable private revisions, and handles retries/conflicts',async()=>{const db=fakeDb(),entry={...draft(),revision:1,submitted:true,userId:'spoofed'},base={db,databaseId:'main',body:{action:'saveEthicsPortfolio',classId:STONE_CLASS_ID,entry},userId:'alice',profile:{role:'student'},memberClassIds:new Set([STONE_CLASS_ID])};await ethicsPortfolioAction(base);await ethicsPortfolioAction(base);expect(db.rows.size).toBe(1);expect([...db.rows.values()][0].userId).toBe('alice');expect(db.createDocument.mock.calls[0][4]).toEqual([]);await expect(ethicsPortfolioAction({...base,body:{...base.body,entry:{...entry,answers:['different','reason','judgment']}}})).rejects.toThrow('another device');await expect(ethicsPortfolioAction({...base,body:{...base.body,entry:{...entry,revision:3}}})).rejects.toThrow('earlier');});
});

it('accepts partial episode notebooks and permits revisiting all five answers without a teacher stage',()=>{
 const source={kind:'episode-notes',format:'stone',episode:'teaching-stone',version:1,title:'The Grain We Keep'};
 const initial=cleanEntry({id:'notes-one',source,answers:['A choice'],submitted:false},null,{open:false});
 expect(initial.answers).toEqual(['A choice','','','','']);
 const revised=cleanEntry({...initial,answers:['Changed','Care','Evidence','Yes','Elsewhere']},initial,{open:false});
 expect(revised.answers[0]).toBe('Changed');
 expect(()=>cleanEntry({...initial,source:{...source,episode:'another'}},initial,{})).toThrow('another episode');
});
it('rejects an episode notebook from an unrelated class or unreleased assignment',async()=>{
 const db=fakeDb(),base={db,databaseId:'main',userId:'alice',profile:{role:'student'},memberClassIds:new Set(['other']),body:{action:'saveEthicsPortfolio',classId:'other',entry:{id:'notes-one',revision:1,source:{kind:'episode-notes',format:'stone',episode:'teaching-stone',version:1},answers:[]}}};
 await expect(ethicsPortfolioAction(base)).rejects.toThrow('Ethics and Leadership');
 db.rows.set('assignment',{dataJson:JSON.stringify({type:'animated-assignment',classId:STONE_CLASS_ID,id:'test',releaseAt:'2099-01-01'})});
 await expect(ethicsPortfolioAction({...base,memberClassIds:new Set([STONE_CLASS_ID]),body:{...base.body,classId:STONE_CLASS_ID,entry:{...base.body.entry,source:{kind:'episode-notes',format:'animated',episode:'test',version:1,assignmentId:'assignment'}}}})).rejects.toThrow('unavailable');
});

it('saves a partial notebook for the actual released Teaching Stone episode without stage setup',async()=>{
 const db=fakeDb(),entry={id:'notes-stone',revision:1,source:{kind:'episode-notes',format:'stone',episode:'grain-we-keep',version:1,title:'The Grain We Keep'},answers:['I chose to share.']};
 await ethicsPortfolioAction({db,databaseId:'main',body:{action:'saveEthicsPortfolio',classId:STONE_CLASS_ID,entry},userId:'alice',profile:{role:'student'},memberClassIds:new Set([STONE_CLASS_ID])});
 expect(JSON.parse([...db.rows.values()][0].dataJson).answers).toEqual(['I chose to share.','','','','']);
});

it('recovers device-only episode answers from the class portfolio without uploading legacy drafts',async()=>{
 const e={...draft(),source:{kind:'episode-notes' as const,format:'stone' as const,episode:'grain-we-keep',version:1,title:'The Grain We Keep'},answers:['Saved while offline','','','','']};
 await saveDraft(e);await saveDraft(draft());call.mockResolvedValue({saved:true});
 await syncNotebookDrafts('alice',STONE_CLASS_ID);
 expect(call).toHaveBeenCalledTimes(1);
 expect((await portfolioDb.entries.get(e.key))?.revision).toBe(1);
 expect(await portfolioDb.outbox.count()).toBe(0);
});

it('recovers an existing device-only notebook even when an older upload conflicts',async()=>{
 const blockedId='aaa-blocked';
 const blocked=await queueEntry({...draft(),id:blockedId,key:entryKey('alice',STONE_CLASS_ID,blockedId),submitted:true});
 await queueEntry({...blocked,reconsideration:'A later revision of the blocked entry.'});
 const notebookId='notes-recovered';
 const notebook={...draft(),id:notebookId,key:entryKey('alice',STONE_CLASS_ID,notebookId),source:{kind:'episode-notes' as const,format:'stone' as const,episode:'grain-we-keep',version:1,title:'The Grain We Keep'}};
 // Older device-only entries can predate the dirty flag.
 await portfolioDb.entries.put(notebook);
 call.mockImplementation(async({entry})=>{
  if((entry as Entry).id===blocked.id)throw Error('This entry changed on another device.');
  return {saved:true};
 });

 await expect(syncNotebookDrafts('alice',STONE_CLASS_ID)).rejects.toThrow('another device');

 expect(call.mock.calls.map(([request])=>request.entry)).toEqual([
  expect.objectContaining({id:blocked.id,revision:1}),
  expect.objectContaining({id:notebook.id,answers:notebook.answers,submitted:false,revision:1}),
 ]);
 expect((await portfolioDb.outbox.toArray()).map(item=>item.entry.id)).toEqual([blocked.id,blocked.id]);
 expect(await portfolioDb.entries.get(notebook.key)).toMatchObject({answers:notebook.answers,dirty:false});
});

it('can submit a notebook while a previous account sync is still running',async()=>{
 const blocked=await queueEntry({...draft(),submitted:true});
 let rejectUpload!: (error:Error)=>void;
 let notifyStarted!: ()=>void;
 const started=new Promise<void>(resolve=>{notifyStarted=resolve;});
 call.mockImplementationOnce(()=>new Promise((_,reject)=>{rejectUpload=reject;notifyStarted();}));
 call.mockResolvedValue({saved:true});
 const accountSync=syncPortfolio('alice',STONE_CLASS_ID);
 const failure=expect(accountSync).rejects.toThrow('another device');
 await started;
 const notebook=await queueEntry({...draft(),submitted:true});
 const notebookSync=syncPortfolio('alice',STONE_CLASS_ID,notebook.key);
 rejectUpload(Error('This entry changed on another device.'));
 await failure;
 await notebookSync;

 expect(call.mock.calls.map(([request])=>request.entry)).toEqual([blocked,notebook]);
 expect((await portfolioDb.outbox.toArray()).map(item=>item.entry.id)).toEqual([blocked.id]);
});

it('keeps the device copy queued until the account confirms the save',async()=>{
 const entry=await queueEntry({...draft(),submitted:true});
 call.mockResolvedValueOnce({}).mockResolvedValueOnce({saved:true});

 await expect(syncPortfolio('alice',STONE_CLASS_ID,entry.key)).rejects.toThrow('did not confirm');
 expect(await portfolioDb.outbox.count()).toBe(1);
 await syncPortfolio('alice',STONE_CLASS_ID,entry.key);
 expect(await portfolioDb.outbox.count()).toBe(0);
});

it.each(['readEthicsPortfolio','saveEthicsPortfolio','setEthicsPortfolioStage'])('rejects %s outside Ethics even for class members and owners',async action=>{
 const db=fakeDb();
 for(const [userId,role] of [['alice','student'],['teacher','teacher']]){
  await expect(ethicsPortfolioAction({db,databaseId:'main',body:{action,classId:'other'},userId,profile:{role},memberClassIds:new Set(['other'])})).rejects.toThrow('Ethics and Leadership');
 }
 expect(db.getDocument).not.toHaveBeenCalled();expect(db.createDocument).not.toHaveBeenCalled();
});

it('persists notebook submission across devices and still permits later revisions',()=>{
 const source={kind:'episode-notes',format:'stone',episode:'teaching-stone',version:1,title:'The Grain We Keep'};
 const saved=cleanEntry({id:'notes-submit',source,answers:['A reason'],submitted:true},null,{open:false});
 expect(saved.submitted).toBe(true);expect(saved.submittedAt).toBeTruthy();
 const revised=cleanEntry({...saved,answers:['A stronger reason']},saved,{open:false});
 expect(revised.answers[0]).toBe('A stronger reason');expect(revised.submittedAt).toBe(saved.submittedAt);
});

it('validates the three-question snapshot and preserves its wording across revisions',async()=>{
 const {episodeNotesEntry,questionsForEntry}=await import('@/services/ethics-portfolio.service');
 const source={kind:'episode-notes' as const,format:'stone' as const,episode:'grain-we-keep',version:1,title:'The Grain We Keep'};
 const e=await episodeNotesEntry('alice',STONE_CLASS_ID,source);
 const saved=cleanEntry({...e,answers:['Share fairly','Needs differ','Ask about households'],notebook:{...e.notebook,selected:2}},null,{});
 expect(saved.answers).toHaveLength(3);expect(questionsForEntry(saved)[2]).toContain('households');
 expect(cleanEntry({...saved,answers:['Revised','Needs differ','Ask about households']},saved,{}).notebook).toEqual(saved.notebook);
 expect(()=>cleanEntry({...saved,notebook:undefined},saved,{})).toThrow('saved notebook');
 expect(()=>cleanEntry({...saved,notebook:{...saved.notebook,selected:3}},saved,{})).toThrow('Invalid notebook');
 expect(()=>cleanEntry({...saved,notebook:{...saved.notebook,options:['Forged','x','y']}},saved,{})).toThrow('Invalid notebook');
 const legacy=cleanEntry({...e,notebook:undefined,answers:['Old answer']},null,{});
 expect(()=>cleanEntry(e,legacy,{})).toThrow('original questions');
 const empty=cleanEntry({...e,notebook:undefined,answers:[]},null,{});
 expect(cleanEntry(e,empty,{}).answers).toHaveLength(3);
 expect(()=>cleanEntry({...e,source:{...source,episode:'second-ship-ethics'}},null,{})).toThrow('original questions');
});
it('exports the saved third prompt with its answer',async()=>{
 const {episodeNotesEntry,exportEntries}=await import('@/services/ethics-portfolio.service');
 const e=await episodeNotesEntry('alice',STONE_CLASS_ID,{kind:'episode-notes',format:'stone',episode:'grain-we-keep',version:1,title:'Grain'});
 e.notebook!.selected=1;e.answers=['Share','Need','Equal is not always fair'];
 let blob:Blob|undefined;
 vi.stubGlobal('URL',Object.assign(URL,{createObjectURL:vi.fn((b:Blob)=>{blob=b;return 'blob:export';}),revokeObjectURL:vi.fn()}));
 const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
 exportEntries([e]);const text=await blob!.text();
 expect(text).toContain(e.notebook!.options[1]);expect(text).toContain(e.answers[2]);expect(text).not.toContain('undefined');
 click.mockRestore();vi.unstubAllGlobals();
});
