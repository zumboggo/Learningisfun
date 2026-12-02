import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {animatedCall} from '@/services/animated-stories';
import {deadlineFor,nextWednesday} from '../../functions/learning-content/src/english-corner-model.js';
interface Student {userId:string;name:string;minSentences:2|5;override?:string;note?:string;status?:string;reason?:string;needsAnother?:boolean;answers?:{at:string;prompt:string;text:string;check?:{verdict:string;reason:string}}[]}
interface Session {dueDate:string;revision:number;students:Student[]}
interface TrackingData {roster:{userId:string;name:string}[];sessions:Session[];delivery:{status:string;ready?:boolean}}
export function EnglishCornerTracking({assignmentId,title}:{assignmentId:string;title:string}) {
 const [open,setOpen]=useState(false);
 return <><button type="button" className="mt-2 rounded-lg border border-orange-400 bg-white px-3 py-2 text-sm font-semibold text-orange-950" onClick={()=>setOpen(true)}>Track English Corner<span className="sr-only"> — {title}</span></button>{open&&createPortal(<TrackingDialog assignmentId={assignmentId} title={title} close={()=>setOpen(false)}/>,document.body)}</>;
}
function TrackingDialog({assignmentId,title,close}:{assignmentId:string;title:string;close:()=>void}) {
 const dialog=useRef<HTMLDialogElement>(null);
 const [initialDate]=useState(nextWednesday),[now,setNow]=useState(Date.now);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),60000);return()=>clearInterval(timer);},[]);
 const [data,setData]=useState<TrackingData>(),[date,setDate]=useState(initialDate),[selected,setSelected]=useState<Record<string,2|5>>({}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{dialog.current?.showModal();},[]);
 const apply=(result:TrackingData,date:string)=>{setData(result);const session=result.sessions.find(s=>s.dueDate===date);setSelected(Object.fromEntries((session?.students||[]).map(s=>[s.userId,s.minSentences])));};
 useEffect(()=>{let alive=true;animatedCall<TrackingData>('englishCornerRead',{assignmentId}).then(result=>{if(alive)apply(result,initialDate);}).catch(e=>{if(alive)setError(String(e));});return()=>{alive=false;};},[assignmentId,initialDate]);
 const current=data?.sessions.find(s=>s.dueDate===date);
 let expired=false;try{expired=now>=Date.parse(deadlineFor(date));}catch{/* Validation shown when saving. */}
 async function save(){setBusy(true);setError('');setNotice('');try{deadlineFor(date);const result=await animatedCall<TrackingData>('englishCornerSave',{assignmentId,dueDate:date,revision:current?.revision||0,students:Object.entries(selected).map(([userId,minSentences])=>({userId,minSentences}))});apply(result,date);setNotice(`Tracking ${Object.keys(selected).length} students · due ${date}, Wednesday midnight (China time).`);}catch(e){setError(String(e));}finally{setBusy(false);}}
 async function review(student:Student,override:string,note:string){setBusy(true);setError('');try{const result=await animatedCall<TrackingData>('englishCornerReview',{assignmentId,dueDate:date,revision:current?.revision,studentId:student.userId,override,note});apply(result,date);setNotice('Review decision saved.');}catch(e){setError(String(e));}finally{setBusy(false);}}
 async function refresh(){setBusy(true);setError('');try{apply(await animatedCall<TrackingData>('englishCornerRead',{assignmentId}),date);}catch(e){setError(String(e));}finally{setBusy(false);}}
 return <dialog ref={dialog} onCancel={close} aria-labelledby="ec-title" className="fixed inset-0 m-auto max-h-[90dvh] w-[min(95vw,850px)] overflow-y-auto rounded-2xl border border-orange-200 bg-white p-5 text-gray-900 shadow-xl backdrop:bg-black/50">
  <div className="flex items-start justify-between gap-4"><div><h2 id="ec-title" className="text-xl font-bold">Track English Corner</h2><p>{title}</p></div><button type="button" onClick={close} aria-label="Close tracking" className="rounded border px-3 py-2">Close</button></div>
  <p className="my-3 text-sm">Finish the episode and answer one final writing question meaningfully. Choose 5 sentences, or 2 for students who need a shorter response. Deadline: Wednesday midnight, China time.</p>
  <label className="block font-semibold">Wednesday deadline <input type="date" value={date} disabled={busy||!data} className="rounded border p-2" onChange={e=>{setDate(e.target.value);setNotice('');if(data)apply(data,e.target.value);}}/></label>
  {!!data?.sessions.length&&<label className="my-2 block">Saved tracking <select aria-label="Saved tracking" value={current?date:''} className="rounded border p-2" onChange={e=>{if(e.target.value){setDate(e.target.value);apply(data,e.target.value);setNotice('');}}}><option value="">Choose a saved deadline</option>{data.sessions.map(s=><option key={s.dueDate} value={s.dueDate}>{s.dueDate} · {s.students.length} students</option>)}</select></label>}
  {error&&<p role="alert" className="my-3 text-red-700">{error}</p>}{notice&&<p role="status" className="my-3 text-green-800">{notice}</p>}
  {!data&&!error&&<p role="status">Loading roster and results…</p>}
  {data&&<>
   <p className={`my-3 rounded-lg p-3 text-sm ${data.delivery.ready?'bg-blue-50':'bg-amber-50'}`}>{data.delivery.status}<br/>The scheduled AI check emails every tracked student’s status to david.hepting@cdischina.com. Your Mac must be online with Codex running at 6:30 a.m. Thursday.</p>
   {!expired&&<><div className="my-3 flex flex-wrap gap-3"><button type="button" disabled={busy} className="underline" onClick={()=>setSelected(Object.fromEntries(data.roster.map(s=>[s.userId,selected[s.userId]||5])))}>Select all</button><button type="button" disabled={busy} className="underline" onClick={()=>setSelected({})}>Clear selection</button><span>{Object.keys(selected).length} selected</span></div>
   <div className="max-h-72 overflow-auto rounded-lg border">{data.roster.map(s=><div key={s.userId} className="flex items-center justify-between gap-3 border-b p-3"><label className="flex items-center gap-2"><input type="checkbox" checked={!!selected[s.userId]} disabled={busy} onChange={e=>setSelected(old=>{const next={...old};if(e.target.checked)next[s.userId]=5;else delete next[s.userId];return next;})}/>{s.name}</label><select aria-label={`Sentence requirement for ${s.name}`} disabled={busy||!selected[s.userId]} value={selected[s.userId]||5} className="rounded border p-2" onChange={e=>setSelected(old=>({...old,[s.userId]:Number(e.target.value) as 2|5}))}><option value={5}>5 sentences</option><option value={2}>2 sentences</option></select></div>)}</div>
   <button type="button" className="my-4 rounded-lg bg-orange-900 px-4 py-3 font-semibold text-white disabled:opacity-50" disabled={busy||!Object.keys(selected).length} onClick={()=>void save()}>{busy?'Saving…':'Track selected students'}</button></>}
   {expired&&<p className="my-3">This deadline has passed. Results are preserved; you can review or excuse a student below.</p>}
   {current&&<section aria-label="Tracked student results"><div className="my-3 flex justify-between"><h3 className="font-bold">All tracked students</h3><button type="button" className="underline" disabled={busy} onClick={()=>void refresh()}>Refresh results</button></div>
    <p className="mb-3 font-semibold">Needs another English Corner: {current.students.filter(s=>s.needsAnother).map(s=>s.name).join(', ')||'None confirmed'}</p>
    {current.students.map(s=><StudentResult key={s.userId} student={s} busy={busy} review={review}/>)}
   </section>}
  </>}
 </dialog>;
}
function StudentResult({student:s,busy,review}:{student:Student;busy:boolean;review:(s:Student,override:string,note:string)=>Promise<void>}) {
 const [note,setNote]=useState(s.note||'');
 return <details className="my-2 rounded-lg border p-3"><summary className="cursor-pointer"><strong>{s.name}</strong> · {s.minSentences} sentences · {s.status}{s.needsAnother?' · Needs another English Corner':''}</summary><p className="my-2">{s.reason}</p>
  {s.answers?.length?<details><summary>Submitted answers ({s.answers.length})</summary>{s.answers.map((a,i)=><div key={i} className="my-2 rounded bg-gray-50 p-3"><p className="text-xs">Saved {new Date(a.at).toLocaleString('en-GB',{timeZone:'Asia/Shanghai'})} China time</p><p className="font-semibold">{a.prompt}</p><p className="whitespace-pre-wrap">{a.text}</p><p>{a.check?.reason||'Check pending'}</p></div>)}</details>:<p>No completed episode with a submitted final answer yet.</p>}
  <label className="my-2 block">Review note for {s.name}<input className="block w-full rounded border p-2" maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label><div className="flex flex-wrap gap-3">{[['complete','Accept completion'],['excused','Excuse'],['','Clear override']].map(([value,label])=><button key={label} type="button" className="rounded border px-3 py-2" disabled={busy} onClick={()=>void review(s,value,note)}>{label}</button>)}</div>
 </details>;
}
