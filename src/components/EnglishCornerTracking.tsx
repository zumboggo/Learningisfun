import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {animatedCall} from '@/services/animated-stories';
import {deadlineFor,nextWednesday,formatTrackingDeadline} from '../../functions/learning-content/src/english-corner-model.js';
type Minimum=2|4|5;
interface Student {userId:string;name:string;minSentences:Minimum;override?:string;note?:string;status?:string;reason?:string;needsAnother?:boolean;periodCount?:number;answers?:{at:string;prompt:string;text:string;periodCount?:number;check?:{verdict:string;reason:string}}[]}
interface Session {key?:string;mode?:'rolling24'|'wednesday';deadline?:string;dueDate:string;revision:number;students:Student[]}
interface TrackingData {roster:{userId:string;name:string}[];sessions:Session[];serverNow?:string;savedSessionKey?:string;delivery:{status:string;ready?:boolean}}
interface StartedPreview {previewToken:string;serverNow:string;estimatedDeadline:string;students:{userId:string;name:string}[];eligibleCount:number;startedCount:number;alreadyTrackedCount:number;requestId:string}
const identity=(s:Session)=>s.mode==='rolling24'?s.key!:s.dueDate;
export function EnglishCornerTracking({assignmentId,title}:{assignmentId:string;title:string}) {
 const [open,setOpen]=useState(false);
 return <><button type="button" className="mt-2 rounded-lg border border-orange-400 bg-white px-3 py-2 text-sm font-semibold text-orange-950" onClick={()=>setOpen(true)}>Track English Corner<span className="sr-only"> — {title}</span></button>{open&&createPortal(<TrackingDialog assignmentId={assignmentId} title={title} close={()=>setOpen(false)}/>,document.body)}</>;
}
function TrackingDialog({assignmentId,title,close}:{assignmentId:string;title:string;close:()=>void}) {
 const dialog=useRef<HTMLDialogElement>(null);
 const [initialDate]=useState(nextWednesday),[now,setNow]=useState(Date.now);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),60000);return()=>clearInterval(timer);},[]);
 const [data,setData]=useState<TrackingData>(),[date,setDate]=useState(initialDate),[viewId,setViewId]=useState(initialDate),[selected,setSelected]=useState<Record<string,Minimum>>({}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [preview,setPreview]=useState<StartedPreview>(),[requirements,setRequirements]=useState<Record<string,Minimum>>({});
 useEffect(()=>{dialog.current?.showModal();},[]);
 const apply=(result:TrackingData,choice:string)=>{setData(result);setViewId(choice);const session=result.sessions.find(s=>identity(s)===choice);setSelected(Object.fromEntries((session?.students||[]).map(s=>[s.userId,s.minSentences])));};
 useEffect(()=>{let alive=true;animatedCall<TrackingData>('englishCornerRead',{assignmentId}).then(result=>{if(alive)apply(result,initialDate);}).catch(e=>{if(alive)setError(String(e));});return()=>{alive=false;};},[assignmentId,initialDate]);
 const current=data?.sessions.find(s=>identity(s)===viewId),rolling=current?.mode==='rolling24';
 let expired=false;try{expired=now>=Date.parse(current?.deadline||deadlineFor(date));}catch{/* Server validates the selected date. */}
 async function save(){setBusy(true);setError('');setNotice('');try{deadlineFor(date);const result=await animatedCall<TrackingData>('englishCornerSave',{assignmentId,dueDate:date,revision:current?.revision||0,students:Object.entries(selected).map(([userId,minSentences])=>({userId,minSentences}))});apply(result,date);setNotice(`Tracking ${Object.keys(selected).length} students · due ${date}, Wednesday midnight (China time).`);}catch(e){setError(String(e));}finally{setBusy(false);}}
 async function loadStarted(){setBusy(true);setError('');setNotice('');setPreview(undefined);try{const result=await animatedCall<StartedPreview>('englishCornerPreviewStarted',{assignmentId});setPreview({...result,requestId:crypto.randomUUID()});setRequirements(Object.fromEntries(result.students.map(s=>[s.userId,4])));}catch(e){setError(String(e));}finally{setBusy(false);}}
 async function confirmStarted(){if(!preview)return;setBusy(true);setError('');try{const result=await animatedCall<TrackingData>('englishCornerAssignStarted',{assignmentId,previewToken:preview.previewToken,requestId:preview.requestId,students:preview.students.map(s=>({userId:s.userId,minSentences:requirements[s.userId]}))});const saved=result.sessions.find(s=>s.key===result.savedSessionKey);if(!saved?.deadline||!saved.key)throw Error('Save was not confirmed. Retry this confirmation without refreshing to avoid resetting the deadline.');apply(result,saved.key);setPreview(undefined);setNotice(`Tracking ${saved.students.length} students · shared deadline ${formatTrackingDeadline(saved.deadline)}. Existing tracking was preserved.`);}catch(e){setError(String(e));}finally{setBusy(false);}}
 async function review(session:Session,student:Student,override:string,note:string){setBusy(true);setError('');try{const result=await animatedCall<TrackingData>('englishCornerReview',{assignmentId,...(session.key?{sessionKey:session.key}:{dueDate:session.dueDate}),revision:session.revision,studentId:student.userId,override,note});apply(result,viewId);setNotice('Review decision saved.');}catch(e){setError(String(e));}finally{setBusy(false);}}
 async function refresh(){setBusy(true);setError('');try{apply(await animatedCall<TrackingData>('englishCornerRead',{assignmentId}),viewId);}catch(e){setError(String(e));}finally{setBusy(false);}}
 const entries=data?.sessions.flatMap(session=>session.students.map(student=>({session,student}))).sort((a,b)=>a.student.name.localeCompare(b.student.name))||[];
 const total=new Set(entries.map(({student})=>student.userId)).size;
 return <dialog ref={dialog} onCancel={close} aria-labelledby="ec-title" className="fixed inset-0 m-auto max-h-[90dvh] w-[min(95vw,850px)] overflow-y-auto rounded-lg border bg-white p-5 text-gray-900 shadow-xl backdrop:bg-black/50">
  <div className="flex items-start justify-between gap-4"><div><h2 id="ec-title" className="text-xl font-bold">Track English Corner</h2><p>{title}</p></div><button type="button" onClick={close} aria-label="Close tracking" className="underline">Close</button></div>
  <p className="my-3 text-sm">4 sentences by default, or 2 for a shorter answer. We count periods (.). You decide if the answer is good enough.</p>
  <button type="button" className="my-2 rounded border px-3 py-2" aria-label="Assign to everyone who has started the episode" disabled={busy||!data} onClick={()=>void loadStarted()}>Assign starters · 24h</button>
  {error&&<p role="alert" className="my-3 text-red-700">{error}</p>}{notice&&<p role="status" className="my-3">{notice}</p>}
  {!data&&!error&&<p role="status">Loading students…</p>}
  {data&&<>
   {preview&&<section aria-label="Started students preview" className="my-3 border-y py-3"><h3 className="font-bold">Add {preview.eligibleCount} students</h3><p className="text-sm">{preview.alreadyTrackedCount} already tracked — their deadlines stay unchanged. Offline starts must sync first.</p><p className="my-2 text-sm">Due 24 hours after you confirm, about {formatTrackingDeadline(preview.estimatedDeadline)}.</p>
    {preview.students.map(s=><div key={s.userId} className="flex items-center justify-between gap-3 py-1"><span>{s.name}</span><SentenceSelect name={s.name} value={requirements[s.userId]||4} disabled={busy} onChange={value=>setRequirements(old=>({...old,[s.userId]:value}))}/></div>)}
    {!preview.eligibleCount&&<p className="my-2">Everyone with a saved start is already tracked.</p>}
    <div className="mt-3 flex flex-wrap gap-4"><button type="button" disabled={busy||!preview.eligibleCount} className="rounded border px-3 py-2 disabled:opacity-50" onClick={()=>void confirmStarted()}>Confirm · assign {preview.eligibleCount} students for 24 hours</button><button type="button" disabled={busy} className="underline" onClick={()=>setPreview(undefined)}>Cancel preview</button></div>
   </section>}
   <section aria-label="Tracked student results" className="my-4"><div className="flex justify-between gap-3"><h3 className="font-bold">All tracked students ({total})</h3><button type="button" className="underline" disabled={busy} onClick={()=>void refresh()}>Refresh</button></div>
    {!entries.length&&<p className="my-3">No students tracked yet.</p>}
    {entries.map(({session,student})=><StudentResult key={identity(session)+':'+student.userId} student={student} deadline={formatTrackingDeadline(session.deadline,session.dueDate)} busy={busy} review={(student,override,note)=>review(session,student,override,note)}/>)}
   </section>
   <details className="my-4 border-t pt-3"><summary className="cursor-pointer">Choose students manually / Wednesday deadline</summary>
    <label className="my-3 block">Wednesday deadline <input type="date" value={date} disabled={busy||!!preview} className="rounded border p-2" onChange={e=>{setDate(e.target.value);setNotice('');apply(data,e.target.value);}}/></label>
    {!!data.sessions.length&&<label className="my-2 block">Saved tracking <select aria-label="Saved tracking" disabled={busy||!!preview} value={current?viewId:''} className="rounded border p-2" onChange={e=>{const saved=data.sessions.find(s=>identity(s)===e.target.value);if(saved){if(saved.mode!=='rolling24')setDate(saved.dueDate);apply(data,identity(saved));}}}><option value="">Choose a saved deadline</option>{data.sessions.map(s=><option key={identity(s)} value={identity(s)}>{formatTrackingDeadline(s.deadline,s.dueDate)} · {s.students.length} students</option>)}</select></label>}
    {!expired&&!rolling&&<><div className="my-3 flex gap-3"><button type="button" disabled={busy} className="underline" onClick={()=>setSelected(Object.fromEntries(data.roster.map(s=>[s.userId,selected[s.userId]||4])))}>Select all</button><button type="button" disabled={busy} className="underline" onClick={()=>setSelected({})}>Clear selection</button><span>{Object.keys(selected).length} selected</span></div>
     <div className="max-h-72 overflow-auto">{data.roster.map(s=><div key={s.userId} className="flex items-center justify-between gap-3 py-2"><label><input type="checkbox" checked={!!selected[s.userId]} disabled={busy} onChange={e=>setSelected(old=>{const next={...old};if(e.target.checked)next[s.userId]=4;else delete next[s.userId];return next;})}/> {s.name}</label><SentenceSelect name={s.name} value={selected[s.userId]||4} disabled={busy||!selected[s.userId]} onChange={value=>setSelected(old=>({...old,[s.userId]:value}))}/></div>)}</div>
     <button type="button" className="my-3 rounded border px-3 py-2 disabled:opacity-50" disabled={busy||!Object.keys(selected).length||!!preview} onClick={()=>void save()}>Track selected students</button></>}
    {rolling&&<p>This group has a fixed 24-hour deadline. Review students above.</p>}
    {expired&&<p>This deadline has passed. Review students above.</p>}
   </details>
   <details className="text-sm"><summary className="cursor-pointer">Thursday report</summary><p>{data.delivery.status}</p><p>Thursday 6:30 a.m. China time, covering deadlines that have passed.</p></details>
  </>}
 </dialog>;
}

function SentenceSelect({name,value,disabled,onChange}:{name:string;value:Minimum;disabled:boolean;onChange:(value:Minimum)=>void}) {
 return <select aria-label={`Sentence requirement for ${name}`} disabled={disabled} value={value} className="rounded border p-2" onChange={e=>onChange(Number(e.target.value) as Minimum)}><option value={4}>4 sentences</option><option value={2}>2 sentences</option>{value===5&&<option value={5}>5 sentences (existing)</option>}</select>;
}
function StudentResult({student:s,deadline,busy,review}:{student:Student;deadline:string;busy:boolean;review:(s:Student,override:string,note:string)=>Promise<void>}) {
 const [note,setNote]=useState(s.note||'');
 const latest=s.answers?.at(-1);
 return <article aria-label={`Tracking for ${s.name}`} className="my-4 border-b pb-4"><p><strong>{s.name}</strong> · {s.status}{s.needsAnother?' · Follow-up needed':''}</p><p className="text-sm">Due {deadline} · {s.periodCount??0}/{s.minSentences} periods</p>
  {latest?<><p className="mt-2 text-sm">{latest.prompt}</p><p className="my-2 whitespace-pre-wrap">{latest.text}</p>{s.answers!.length>1&&<details><summary>Earlier answers ({s.answers!.length-1})</summary>{s.answers!.slice(0,-1).map((a,i)=><div key={i} className="my-2"><p className="text-xs">{new Date(a.at).toLocaleString('en-GB',{timeZone:'Asia/Shanghai'})} China time · {a.periodCount} periods</p><p>{a.prompt}</p><p className="whitespace-pre-wrap">{a.text}</p></div>)}</details>}</>:<p className="my-2 text-sm">No completed episode with a submitted answer yet.</p>}
  {s.reason&&<p className="text-sm">{s.reason}</p>}
  <div className="my-2 flex flex-wrap gap-4">{[['complete','Accept completion'],['revise','Needs work'],['excused','Excuse'],...(s.override?[["","Clear override"]]:[])].map(([value,label])=><button key={label} type="button" className="underline disabled:opacity-50" disabled={busy} onClick={()=>void review(s,value,note)}>{label}</button>)}</div>
  <details><summary className="text-sm">Add a note</summary><label className="block text-sm">Review note for {s.name}<input className="block w-full rounded border p-2" maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label></details>
 </article>;
}
