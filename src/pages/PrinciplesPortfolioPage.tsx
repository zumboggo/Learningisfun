import {STONE_CLASS_ID} from '@/services/stone.service';
import {useLiveQuery} from 'dexie-react-hooks';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {useAuth} from '@/contexts/AuthContext';
import {db} from '@/db/schema';
import PortfolioEditor from '@/components/ethics/PortfolioEditor';
import {EpisodeNotebook} from '@/components/ethics/EpisodePortfolio';
import {exportEntries,localEntries,portfolioDb,questionsForEntry,readPortfolio,syncNotebookDrafts,type Entry} from '@/services/ethics-portfolio.service';
function answerProgress(entry:Entry){const total=questionsForEntry(entry).length;const answered=entry.answers.slice(0,total).filter(answer=>answer.trim()).length;return {total,answered,complete:answered===total};}
export default function PrinciplesPortfolioPage(){const {user}=useAuth(),{classId=''}=useParams();return classId!==STONE_CLASS_ID?<main className="p-6">The Principles Portfolio is available only for Ethics and Leadership. <Link className="underline" to={`/classes/${classId}`}>Return to class</Link></main>:user?<Portfolio key={user.$id+classId} userId={user.$id} role={user.role} classId={classId}/>:null;}
function Portfolio({userId,role,classId}:{userId:string;role:string;classId:string}){
 const [entries,setEntries]=useState<Entry[]>([]),[editor,setEditor]=useState<Entry|null>(null),[teacher,setTeacher]=useState(false),[allowed,setAllowed]=useState(false),[status,setStatus]=useState('Checking access…'),[busy,setBusy]=useState(false),[selected,setSelected]=useState<string[]>([]);
 const device=useLiveQuery(()=>portfolioDb.transaction('r',portfolioDb.entries,portfolioDb.outbox,async()=>{
  const entries=await localEntries(userId,classId);
  const queued=await portfolioDb.outbox.where('[userId+classId]').equals([userId,classId]).toArray();
  return {entries,pending:new Set(queued.map(item=>item.entry.key))};
 }),[userId,classId]);
 const shownEntries=teacher?entries:device?.entries||[];
 const refreshing=useRef(false);
 const refresh=useCallback(async()=>{
  if(refreshing.current)return;
  if(!navigator.onLine){setStatus('Offline. Connect to sync answers saved on this device.');return;}
  refreshing.current=true;
  setBusy(true);
  try{
   const syncError=await syncNotebookDrafts(userId,classId).then(()=>null,(error:unknown)=>error);
   const data=await readPortfolio(userId,classId);
   setTeacher(data.teacher);
   if(data.teacher)setEntries(data.entries);
   setStatus(syncError?`Some answers are still saved on this device. ${syncError instanceof Error?syncError.message:''}`:'Account entries updated.');
  }catch(error){
   setStatus(`Could not refresh the portfolio. ${error instanceof Error?error.message:''}`);
  }finally{refreshing.current=false;setBusy(false);}
 },[userId,classId]);
 useEffect(()=>{let active=true;void(async()=>{const cls=await db.classes.get(classId),members=await db.class_members.where('[classId+userId]').equals([classId,userId]).toArray();const ownTeacher=cls?.teacherId===userId&&['teacher','admin'].includes(role);if(!ownTeacher&&!(role==='student'&&members.some(m=>m.role==='student'&&(!m.expiresAt||Date.parse(m.expiresAt)>Date.now())))){if(active)setStatus('Class membership required.');return;}if(!active)return;setAllowed(true);setTeacher(ownTeacher);await refresh();})().catch(()=>{if(active)setStatus('Could not open this class. Please try again.');});return()=>{active=false;};},[userId,classId,role,refresh]);
 useEffect(()=>{
  if(!allowed)return;
  const retry=()=>{if(!editor)void refresh();};
  window.addEventListener('online',retry);
  return()=>window.removeEventListener('online',retry);
 },[allowed,editor,refresh]);
 return <main className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
  <Link className="text-teal-900 underline" to={`/classes/${classId}/game`}>← Class episodes</Link>
  <h1 className="text-3xl font-bold">Principles Portfolio</h1>
  <p className="text-sm text-gray-600">Expand an episode to read or continue your answers. Your teacher can see answers once they sync to your account.</p>
  <p role="status" className="text-sm">{status}</p>
  {allowed&&<>
   <button className="rounded-lg border px-4 py-3" disabled={busy||!!editor} onClick={()=>void refresh()}>Refresh saved portfolio</button>
   {editor&&<section className="rounded-xl border bg-teal-50 p-4"><button className="mb-4 rounded border px-3 py-2" onClick={()=>setEditor(null)}>Close answers</button>{editor.source.kind==='episode-notes'?<EpisodeNotebook key={editor.key} userId={userId} classId={classId} source={editor.source} preview={editor.preview} showSubmitted/>:<PortfolioEditor key={editor.key} initial={editor}/>}</section>}
   <section className="space-y-3"><h2 className="text-xl font-semibold">{teacher?'Class answers · private teacher view':'All your saved answers'}</h2>
    {teacher&&<p>Portfolio questions are automatically available in every episode. No assignment or discussion-stage setup is needed.</p>}
    {!shownEntries.length&&<p>No answers yet. <Link className="underline" to={`/classes/${classId}/game`}>Choose an episode to begin.</Link></p>}
    {!!shownEntries.length&&<p className="text-sm text-gray-600">{shownEntries.filter(e=>answerProgress(e).complete).length} of {shownEntries.length} entries complete · Complete means every question has an answer.</p>}
    <div className="divide-y rounded-lg border border-gray-200">
    {shownEntries.map(e=>{const {total,answered,complete}=answerProgress(e);
     const deviceOnly=!teacher&&(e.dirty||device?.pending.has(e.key)||e.revision===0);
     const saveStatus=e.preview?'Teacher preview · saved on this device':deviceOnly?'Latest answers on this device only':e.submitted?'Submitted to account':'Draft saved to account';
     return <article className="flex items-start gap-3 px-3 py-2" key={e.userId+e.id}>
     <input className="mt-2 h-4 w-4 shrink-0" aria-label={`Select ${e.source.title||'entry'} for export`} type="checkbox" checked={selected.includes(e.userId+e.id)} onChange={ev=>setSelected(s=>ev.target.checked?[...s,e.userId+e.id]:s.filter(k=>k!==e.userId+e.id))}/>
     <details className="min-w-0 flex-1">
      <summary className="cursor-pointer rounded py-1 focus-visible:outline-2 focus-visible:outline-teal-700">
       <span className="inline-flex w-[calc(100%-1.25rem)] flex-wrap items-center justify-between gap-x-3 gap-y-1 align-top">
        <span className="min-w-0 flex-1 text-sm font-semibold">{e.source.title||'Reading draft'}{teacher&&<span className="ml-2 font-normal text-gray-600">· {e.studentName||'Student'}</span>}</span>
        <span className="flex flex-wrap items-center gap-2 text-xs font-medium">
         <span className={`rounded-full px-2 py-0.5 ${complete?'bg-emerald-100 text-emerald-800':answered?'bg-amber-100 text-amber-900':'bg-gray-100 text-gray-600'}`}>{answered}/{total} answered</span>
         <span className={`rounded-full px-2 py-0.5 ${deviceOnly?'bg-amber-100 text-amber-900':'bg-gray-100 text-gray-700'}`}>{saveStatus}</span>
        </span>
       </span>
      </summary>
      <div className="pb-2 pt-3">
       <p className="text-xs text-gray-500">Updated {new Date(e.updatedAt).toLocaleDateString()}</p>
       {e.answers.map((a,i)=><div key={i} className="my-3 text-sm"><p className="font-semibold">{i+1}. {questionsForEntry(e)[i]}</p><p className="whitespace-pre-wrap">{a||'Not answered yet'}</p></div>)}
       {e.reconsideration&&<p className="whitespace-pre-wrap text-sm"><strong>Earlier reconsideration:</strong> {e.reconsideration}</p>}
       {!teacher&&<button disabled={!!editor} className="rounded border px-3 py-2 text-sm disabled:opacity-50" onClick={()=>setEditor(e)}>{complete?'Edit answers':'Continue writing'}</button>}
      </div>
     </details>
    </article>;})}
    </div>
    <button disabled={!selected.length} className="rounded-lg border px-4 py-3 disabled:opacity-50" onClick={()=>exportEntries(shownEntries.filter(e=>selected.includes(e.userId+e.id)))}>Export selected answers for my Principles Presentation</button>
   </section>
  </>}
 </main>;
}
