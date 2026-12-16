import {observeSchedule} from '@/services/study-schedule-history';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import { EVERY_DAY, WEEKDAYS, frequencyPresets, reviewDaysLabel,loadReviewCalendar } from '@/services/review-calendar';
import { executeLearningContent } from '@/services/learning-content.service';

export function ReviewDaysPicker({value,onChange,inherit=false}:{value:number;onChange:(mask:number)=>void;inherit?:boolean}) {
  const days = [1,2,3,4,5,6,0].filter(day => value & (1<<day));
  return <fieldset className="space-y-2">
    <label className="block font-medium">Flashcard review schedule
      <select className="mt-1 block w-full rounded-lg border px-3 py-2" value={days.length} onChange={e => onChange(frequencyPresets[Number(e.target.value)-1] || 0)}>
        {inherit && <option value={0}>Follow my classes</option>}
        {frequencyPresets.map((_,i)=><option key={i} value={i+1}>{i===6?'Every day':(i+1)+' '+(i?'days':'day')+' per week'}</option>)}
      </select>
    </label>
    {value>0 && <div className="flex flex-wrap gap-1" aria-label="Review weekdays">{[1,2,3,4,5,6,0].map(day=>{
      const bit=1<<day, selected=Boolean(value & bit);
      return <button type="button" key={day} aria-pressed={selected} disabled={selected && days.length===1}
        className={'rounded-lg border px-2 py-2 '+(selected?'bg-green-800 text-white':'bg-white')}
        onClick={()=>onChange(value ^ bit)}>{WEEKDAYS[day]}</button>;
    })}</div>}
    <p className="text-sm text-slate-600">{value?'Reviews fall on '+reviewDaysLabel(value)+'.':'Assigned decks use their class schedule. Personal decks default to daily review.'} Missed reviews carry forward.</p>
  </fieldset>;
}

export function PersonalReviewSchedule({userId}:{userId:string}) {
  const saved=useLiveQuery(async()=>(await db.users.get(userId))?.reviewDays || 0,[userId]);
  const [draft,setDraft]=useState<number|null>(null);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  async function save() {
    if(draft===null || busy)return;
    setBusy(true);
    try {
      await executeLearningContent({action:'saveMyReviewDays',reviewDays:draft});
      await db.users.update(userId,{reviewDays:draft});
      void loadReviewCalendar(userId).then(c=>observeSchedule(userId,c.personalDays)).catch(()=>{});
      setDraft(null);setMessage('Schedule saved.');
    } catch {setMessage('Could not save your schedule. Check your connection and try again.');}
    finally {setBusy(false);}
  }
  return <details className="mb-4 rounded-lg border p-3"><summary className="cursor-pointer font-medium">My review schedule</summary>
    <div className="mt-3 space-y-3"><ReviewDaysPicker inherit value={draft??saved??0} onChange={n=>{setDraft(n);setMessage('');}}/>
    {draft!==null && <button disabled={busy} onClick={()=>void save()} className="rounded-lg bg-green-800 px-4 py-2 text-white">Save schedule</button>}
    {message && <p role="status">{message}</p>}</div></details>;
}
