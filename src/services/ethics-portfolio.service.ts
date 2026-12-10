import Dexie,{type EntityTable} from 'dexie';
import {executeLearningContent} from './learning-content.service';
import egypt from '../../functions/learning-content/src/ethics-egypt-context.json';
import notebookQuestions from '../../functions/learning-content/src/ethics-notebook-questions.json';
import type {StoneAttempt} from './stone.service';
export type EpisodeNotesSource={kind:'episode-notes';episode:string;format:'animated'|'classic'|'stone';version:number;title:string;assignmentId?:string};
export const secondShipQuestions=['What happened and what did you choose?','What principle guided you?','What supports or challenges that principle?','Has your thinking changed, and why?','How might you apply this principle elsewhere?'];
export const principleQuestions=[
 'Choose: What should the person do? Why?',
 'Explain: Give your strongest reason and one specific detail from the episode.',
 'Consider another view: What is the strongest reason for a different choice?',
 'State your principle: What general principle would help you or others in this situation? How might you apply the principle in one other situation?',
 'Test your principle: What change to the situation might make you reconsider it? Explain why.'
];
export const courageQuestions=principleQuestions.map((question,index)=>index===2?'Explain the other side: How might someone guided by Aristotle choose differently from someone mainly seeking public honour? Explain the strongest alternative reason and evaluate it.':question);
export const questionsForEpisode=(source:EpisodeNotesSource)=>source.episode==='second-ship-ethics'?secondShipQuestions:source.episode==='courage-without-applause'?courageQuestions:principleQuestions;
export type Source=EpisodeNotesSource|{kind:'reading';title:string;url:string;passage:string}|{kind:'episode';episode:string;version:number;attemptId:string;choices:string[];index:number;title?:string;passage?:string;label?:string;outcome?:string;options?:string[][];aside?:string};
export interface NotebookQuestions {version:1;options:string[];selected:number;}
export interface Entry {notebook?:NotebookQuestions;id:string;source:Source;answers:string[];submitted:boolean;submittedAt?:string|null;reconsideration:string;reconsideredAt?:string|null;revision:number;updatedAt:string;userId:string;classId:string;key:string;dirty?:boolean;studentName?:string;preview?:boolean;}
export const fixedNotebookQuestions=notebookQuestions.fixedQuestions;
export function notebookOptions(source:EpisodeNotesSource):string[]|undefined {
 return (notebookQuestions.options as Record<string,string[]>)[source.episode]||notebookQuestions.defaultOptions;
}
export function upgradeEmptyNotebook(entry:Entry):Entry {
 if(entry.source.kind!=='episode-notes'||entry.notebook||entry.answers.some(a=>a.trim())||entry.submitted||notebookQuestions.legacyEpisodes.includes(entry.source.episode))return entry;
 const options=notebookOptions(entry.source);
 return options?{...entry,answers:['','',''],notebook:{version:1,options:[...options],selected:0}}:entry;
}
export const questionsForEntry=(entry:Entry):string[]=>entry.source.kind!=='episode-notes'?['Idea or choice','Reasons and difficulty','Original judgment']:entry.notebook?[...fixedNotebookQuestions,entry.notebook.options[entry.notebook.selected]]:questionsForEpisode(entry.source);
export const notebookContent=(entry:Entry)=>JSON.stringify([entry.answers,entry.notebook]);
interface Pending {key:string;userId:string;classId:string;entry:Entry;}
export interface PortfolioData {teacher:boolean;settings:{open:boolean;deadline:string|null};entries:Entry[];}
export const portfolioDb=new Dexie('LearningIsFunEthicsPortfolio') as Dexie&{entries:EntityTable<Entry,'key'>;outbox:EntityTable<Pending,'key'>};
portfolioDb.version(1).stores({entries:'key,[userId+classId],updatedAt',outbox:'key,[userId+classId]'});
export const entryKey=(userId:string,classId:string,id:string)=>JSON.stringify([userId,classId,id]);
export const textOnly=(s:string)=>s.replace(/<[^>]*>/g,'');
export function decisionSource(a:StoneAttempt,index:number):Source {const s=egypt.scenes[index],choice=a.choices[index];return {kind:'episode',episode:a.episode,version:a.version,attemptId:a.attemptId,choices:a.choices.slice(),index,title:s.title,passage:s.text.map(textOnly).join('\n\n'),aside:textOnly(s.aside),options:s.choices,label:s.choices.find(c=>c[0]===choice)?.[1]||choice,outcome:s.responses[choice as keyof typeof s.responses]||''};}
export function newEntry(userId:string,classId:string,source:Source,preview=false):Entry{const id=crypto.randomUUID();return {id,key:entryKey(userId,classId,id),userId,classId,source,answers:['','',''],submitted:false,reconsideration:'',revision:0,updatedAt:new Date().toISOString(),preview};}
export async function localEntries(userId:string,classId:string){return (await portfolioDb.entries.where('[userId+classId]').equals([userId,classId]).toArray()).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));}
export async function saveDraft(entry:Entry){
 await portfolioDb.transaction('rw',portfolioDb.entries,async()=>{
  const current=await portfolioDb.entries.get(entry.key);
  if(current&&(current.revision!==entry.revision||(current.submitted&&current.source.kind!=='episode-notes'&&(JSON.stringify(current.answers)!==JSON.stringify(entry.answers)||JSON.stringify(current.source)!==JSON.stringify(entry.source)))))throw Error('This entry changed in another tab. Export your visible writing before reopening.');
  await portfolioDb.entries.put({...entry,dirty:true,updatedAt:new Date().toISOString()});
 });
}
export async function queueEntry(entry:Entry){
 const next={...entry,revision:entry.revision+1,dirty:false,updatedAt:new Date().toISOString()};
 await portfolioDb.transaction('rw',portfolioDb.entries,portfolioDb.outbox,async()=>{
  const current=await portfolioDb.entries.get(entry.key);if(current&&current.revision!==entry.revision)throw Error('This entry changed in another tab. Your writing is still visible; export it before reopening.');
  await portfolioDb.entries.put(next);if(!next.preview)await portfolioDb.outbox.put({key:next.key+':'+next.revision,userId:next.userId,classId:next.classId,entry:next});
 });return next;
}

function hasDeviceNotebook(entry:Entry){
 return entry.source.kind==='episode-notes'&&(entry.dirty||(
  entry.revision===0&&(entry.submitted||entry.answers.some(answer=>answer.trim()))
 ));
}

export function queueNotebookDraft(key:string){
 return portfolioDb.transaction('rw',portfolioDb.entries,portfolioDb.outbox,async()=>{
  const entry=await portfolioDb.entries.get(key);
  if(entry&&hasDeviceNotebook(entry))return queueEntry(entry);
 });
}

const syncing=new Map<string,Promise<void>>();
export function syncPortfolio(userId:string,classId:string,onlyEntryKey?:string){
 const scope=entryKey(userId,classId,'sync');
 // Read the queue after the preceding sync. The caller may have queued another revision while it ran.
 const previous=syncing.get(scope)?.catch(()=>{})??Promise.resolve();
 const job=previous.then(async()=>{
  const pending=await portfolioDb.outbox.where('[userId+classId]').equals([userId,classId]).toArray();
  pending.sort((a,b)=>a.entry.revision-b.entry.revision);
  const failures=new Map<string,Error>();
  for(const item of pending){
   if((onlyEntryKey&&item.entry.key!==onlyEntryKey)||failures.has(item.entry.key))continue;
   try{
    const result=await executeLearningContent<{saved?:boolean}>({action:'saveEthicsPortfolio',classId,entry:item.entry});
    if(result?.saved!==true)throw new Error('The account did not confirm the save. Refresh to try again.');
    await portfolioDb.outbox.delete(item.key);
   }catch(error){
    // Later revisions of this notebook need the failed revision. Other notebooks can still sync.
    failures.set(item.entry.key,error instanceof Error?error:new Error(String(error)));
   }
  }
  if(failures.size===1)throw failures.values().next().value;
  if(failures.size)throw new Error(`${failures.size} entries are still waiting to sync.`,{cause:failures.values().next().value});
 }).finally(()=>{if(syncing.get(scope)===job)syncing.delete(scope);});
 syncing.set(scope,job);
 return job;
}

export async function readPortfolio(userId:string,classId:string){
 const data=await executeLearningContent<PortfolioData>({action:'readEthicsPortfolio',classId});
 if(!data.teacher){
  await portfolioDb.transaction('rw',portfolioDb.entries,portfolioDb.outbox,async()=>{
   const pending=new Set((await portfolioDb.outbox.where('[userId+classId]').equals([userId,classId]).toArray()).map(item=>item.entry.key));
   for(const entry of data.entries){
    const key=entryKey(userId,classId,entry.id);
    const local=await portfolioDb.entries.get(key);
    if(!pending.has(key)&&!local?.dirty&&(!local||entry.revision>local.revision)){
     await portfolioDb.entries.put({...entry,userId,classId,key});
    }
   }
  });
 }
 return data;
}
export const setPortfolioStage=(classId:string,open:boolean,deadline:string|null)=>executeLearningContent<{settings:PortfolioData['settings']}>({action:'setEthicsPortfolioStage',classId,open,deadline});
export function exportEntries(entries:Entry[]){const text=entries.map(e=>{const s=e.source;return [`# ${s.title||'Episode decision'}`,`Source: ${s.kind==='episode-notes'?s.episode:s.kind==='reading'?s.url:`${s.episode} · version ${s.version} · life ${s.attemptId} · decision ${s.index+1}`}`,textOnly('passage' in s?s.passage||'':''),s.kind==='episode'?`Choice: ${s.label}\nOutcome: ${s.outcome}`:'',...e.answers.map((a,i)=>`## ${questionsForEntry(e)[i]}\n${a}`),...(s.kind==='episode-notes'?[]:[`Original submitted: ${e.submittedAt||'Draft'}`,`## Reconsideration\n${e.reconsideration||'Not yet added'}\n${e.reconsideredAt||''}`])].join('\n\n');}).join('\n\n---\n\n');const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='principles-portfolio.txt';a.click();URL.revokeObjectURL(url);}

// One notebook per episode, independent of replay and version.
export async function episodeNotesEntry(userId:string,classId:string,source:EpisodeNotesSource,preview=false){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source.format+':'+source.episode));
 const id='notes-'+Array.from(new Uint8Array(digest)).slice(0,16).map(b=>b.toString(16).padStart(2,'0')).join('');
 const key=entryKey(userId,classId,id);
 return upgradeEmptyNotebook(await portfolioDb.entries.get(key)||{...newEntry(userId,classId,source,preview),id,key,answers:['','','','','']});
}

// Recover device-only episode drafts when returning to the class portfolio after a reload.
export async function syncNotebookDrafts(userId:string,classId:string){
 if(!navigator.onLine)return;
 const drafts=(await localEntries(userId,classId)).filter(entry=>!entry.preview&&hasDeviceNotebook(entry));
 // A queueing failure must still permit uploads of previously queued entries.
 const queued=await Promise.allSettled(drafts.map(entry=>queueNotebookDraft(entry.key)));
 await syncPortfolio(userId,classId);
 const failure=queued.find(result=>result.status==='rejected');
 if(failure)throw failure.reason;
}
