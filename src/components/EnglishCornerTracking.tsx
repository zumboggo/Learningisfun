import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {animatedCall} from '@/services/animated-stories';
import {deadlineFor,nextWednesday,formatTrackingDeadline} from '../../functions/learning-content/src/english-corner-model.js';
type Minimum=2|4|5;
interface Student {userId:string;name:string;minSentences:Minimum;override?:string;note?:string;status?:string;reason?:string;needsAnother?:boolean;answers?:{at:string;prompt:string;text:string;check?:{verdict:string;reason:string}}[]}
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
 async function review(student:Student,override:string,note:string){setBusy(true);setError('');try{const result=await animatedCall<TrackingData>('englishCornerReview',{assignmentId,...(rolling?{sessionKey:current?.key}:{dueDate:date}),revision:current?.revision,studentId:student.userId,override,note});apply(result,viewId);setNotice('Review decision saved.');}catch(e){setError(String(e));}finally{setBusy(false);}}
 async function refresh(){setBusy(true);setError('');try{apply(await animatedCall<TrackingData>('englishCornerRead',{assignmentId}),viewId);}catch(e){setError(String(e));}finally{setBusy(false);}}
 return <dialog ref={dialog} onCancel={close} aria-labelledby="ec-title" className="fixed inset-0 m-auto max-h-[90dvh] w-[min(95vw,850px)] overflow-y-auto rounded-2xl border border-orange-200 bg-white p-5 text-gray-900 shadow-xl backdrop:bg-black/50">
  <div className="flex items-start justify-between gap-4"><div><h2 id="ec-title" className="text-xl font-bold">Track English Corner</h2><p>{title}</p></div><button type="button" onClick={close} aria-label="Close tracking" className="rounded border px-3 py-2">Close</button></div>
  <p className="my-3 text-sm">Finish the episode and answer one final writing question meaningfully. Choose 4 sentences, or 2 for students who need a shorter response.</p>
  <button type="button" className="mb-3 rounded-lg border border-orange-300 px-3 py-2 text-sm font-semibold text-orange-950" aria-label="Assign to everyone who has started the episode" disabled={busy||!data} onClick={()=>void loadStarted()}>Assign starters · 24h</button>
  <p className="mb-3 text-xs text-slate-600">Uses saved starts for this exact episode, not nicknames. Offline activity must sync first. Students already tracked keep their existing deadlines.</p>
  <label className="block font-semibold">Wednesday deadline <input type="date" value={date} disabled={busy||!data||!!preview} className="rounded border p-2" onChange={e=>{setDate(e.target.value);setNotice('');if(data)apply(data,e.target.value);}}/></label>
  {!!data?.sessions.length&&<label className="my-2 block">Saved tracking <select aria-label="Saved tracking" disabled={busy||!!preview} value={current?viewId:''} className="rounded border p-2" onChange={e=>{const saved=data.sessions.find(s=>identity(s)===e.target.value);if(saved){if(saved.mode!=='rolling24')setDate(saved.dueDate);apply(data,identity(saved));setNotice('');}}}><option value="">Choose a saved deadline</option>{data.sessions.map(s=><option key={identity(s)} value={identity(s)}>{s.mode==='rolling24'?`24h · ${formatTrackingDeadline(s.deadline)}`:s.dueDate} · {s.students.length} students</option>)}</select></label>}
  {error&&<p role="alert" className="my-3 text-red-700">{error}</p>}{notice&&<p role="status" className="my-3 text-green-800">{notice}</p>}
  {!data&&!error&&<p role="status">Loading roster and results…</p>}
  {data&&<>
   <p className={`my-3 rounded-lg p-3 text-sm ${data.delivery.ready?'bg-blue-50':'bg-amber-50'}`}>{data.delivery.status}<br/>Reports run Thursday at 6:30 a.m. China time. Each deadline is included in the first report after it expires.</p>
   {preview?<section aria-label="Started students preview" className="my-3 rounded-lg border border-orange-300 p-3"><h3 className="font-bold">{preview.eligibleCount} eligible students · server-confirmed preview</h3><p>{preview.startedCount} students have saved starts; {preview.alreadyTrackedCount} already tracked and excluded.</p><p className="my-2">Confirm one shared deadline, exactly 24 hours after the server saves this assignment. If saved at the preview time: <strong>{formatTrackingDeadline(preview.estimatedDeadline)}</strong>. The confirmed deadline will be shown after saving.</p>
    {preview.students.map(s=><div key={s.userId} className="flex items-center justify-between gap-3 border-b py-2"><span>{s.name}</span><SentenceSelect name={s.name} value={requirements[s.userId]||4} disabled={busy} onChange={value=>setRequirements(old=>({...old,[s.userId]:value}))}/></div>)}
    {!preview.eligibleCount&&<p className="my-2">No new students with synced starts are eligible. Existing tracking is unchanged.</p>}
    <div className="mt-3 flex flex-wrap gap-3"><button type="button" disabled={busy||!preview.eligibleCount} className="rounded-lg bg-orange-900 px-4 py-3 font-semibold text-white disabled:opacity-50" onClick={()=>void confirmStarted()}>Confirm · assign {preview.eligibleCount} students for 24 hours</button><button type="button" disabled={busy} className="underline" onClick={()=>setPreview(undefined)}>Cancel preview</button></div>
   </section>:<>
    {!expired&&!rolling&&<><div className="my-3 flex flex-wrap gap-3"><button type="button" disabled={busy} className="underline" onClick={()=>setSelected(Object.fromEntries(data.roster.map(s=>[s.userId,selected[s.userId]||4])))}>Select all</button><button type="button" disabled={busy} className="underline" onClick={()=>setSelected({})}>Clear selection</button><span>{Object.keys(selected).length} selected</span></div>
    <div className="max-h-72 overflow-auto rounded-lg border">{data.roster.map(s=><div key={s.userId} className="flex items-center justify-between gap-3 border-b p-3"><label className="flex items-center gap-2"><input type="checkbox" checked={!!selected[s.userId]} disabled={busy} onChange={e=>setSelected(old=>{const next={...old};if(e.target.checked)next[s.userId]=4;else delete next[s.userId];return next;})}/>{s.name}</label><SentenceSelect name={s.name} value={selected[s.userId]||4} disabled={busy||!selected[s.userId]} onChange={value=>setSelected(old=>({...old,[s.userId]:value}))}/></div>)}</div>
    <button type="button" className="my-4 rounded-lg bg-orange-900 px-4 py-3 font-semibold text-white disabled:opacity-50" disabled={busy||!Object.keys(selected).length} onClick={()=>void save()}>{busy?'Saving…':'Track selected students'}</button></>}
    {rolling&&<p className="my-3">Shared 24-hour deadline: <strong>{formatTrackingDeadline(current?.deadline)}</strong>. This saved deadline will not be reset by assigning starters again.</p>}
    {expired&&<p className="my-3">This deadline has passed. Results are preserved; you can review or excuse a student below.</p>}
    {current&&<section aria-label="Tracked student results"><div className="my-3 flex justify-between"><h3 className="font-bold">All tracked students</h3><button type="button" className="underline" disabled={busy} onClick={()=>void refresh()}>Refresh results</button></div>
     <p className="mb-3 font-semibold">Needs another English Corner: {current.students.filter(s=>s.needsAnother).map(s=>s.name).join(', ')||'None confirmed'}</p>
     {current.students.map(s=><StudentResult key={s.userId} student={s} busy={busy} review={review}/>)}
    </section>}
   </>}
  </>}
 </dialog>;
}
function SentenceSelect({name,value,disabled,onChange}:{name:string;value:Minimum;disabled:boolean;onChange:(value:Minimum)=>void}) {
 return <select aria-label={`Sentence requirement for ${name}`} disabled={disabled} value={value} className="rounded border p-2" onChange={e=>onChange(Number(e.target.value) as Minimum)}><option value={4}>4 sentences</option><option value={2}>2 sentences</option>{value===5&&<option value={5}>5 sentences (existing)</option>}</select>;
}
function StudentResult({student:s,busy,review}:{student:Student;busy:boolean;review:(s:Student,override:string,note:string)=>Promise<void>}) {
 const [note,setNote]=useState(s.note||'');
 return <details className="my-2 rounded-lg border p-3"><summary className="cursor-pointer"><strong>{s.name}</strong> · {s.minSentences} sentences · {s.status}{s.needsAnother?' · Needs another English Corner':''}</summary><p className="my-2">{s.reason}</p>
  {s.answers?.length?<details><summary>Submitted answers ({s.answers.length})</summary>{s.answers.map((a,i)=><div key={i} className="my-2 rounded bg-gray-50 p-3"><p className="text-xs">Saved {new Date(a.at).toLocaleString('en-GB',{timeZone:'Asia/Shanghai'})} China time</p><p className="font-semibold">{a.prompt}</p><p className="whitespace-pre-wrap">{a.text}</p><p>{a.check?.reason||'Check pending'}</p></div>)}</details>:<p>No completed episode with a submitted final answer yet.</p>}
  <label className="my-2 block">Review note for {s.name}<input className="block w-full rounded border p-2" maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label><div className="flex flex-wrap gap-3">{[['complete','Accept completion'],['excused','Excuse'],['','Clear override']].map(([value,label])=><button key={label} type="button" className="rounded border px-3 py-2" disabled={busy} onClick={()=>void review(s,value,note)}>{label}</button>)}</div>
 </details>;
}
