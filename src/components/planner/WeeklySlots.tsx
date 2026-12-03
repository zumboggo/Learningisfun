import { PlannerDueLists } from './PlannerDueLists';
import {PlannerTextBadges} from './PlannerTextBadges';
import {isPlannerTextLabel,textLabelDragType,textLabelUpdate,type PlannerTextLabel} from '@/services/planner-text-labels';
import { PlannerCardPreview } from './PlannerCardPreview';
import { ResourceTitleField, ResourceLinkField } from '@/components/common/ResourceFields';
import { PlannerPowerPointAttachment } from './PlannerPowerPointAttachment';
import { isTitleOnly, isQuiz, isCopywork, isAssignedReading, resourceTitle, resourceCategory, resourceColor } from '@/services/planner-appearance';
import { isTextDiscussion, routineNames, routineSlot } from '@/services/planner-routines';
import { prepareWeeklyBank, editWeeklyResource, shortWords } from '@/services/planner-bank';
import { useState, type DragEvent } from 'react';
import { CopyLessonDialog } from './CopyLessonDialog';
import { Modal } from '@/components/common/Modal';
import type { WeeklyPlanData } from '@/services/planner.service';
import { blankResource, courseCode, resourceSlot, type LessonSlot, type UnitPlan, type ResourceKind } from '@/services/unit-planning';
import { orderedLessonSlots, removeLessonCard, placePlannerCard, undoPlannerPlacement, type CardSelection } from '@/services/planner-cards';
import { PlannerResourceTray } from './PlannerResourceTray';
import { recallPlannerChoice, rememberPlannerChoice } from '@/services/planner-navigation';
import { plannerLabel } from '@/services/planner-layout';

const icon = 'h-8 w-8 shrink-0 rounded bg-white/90 p-1 text-slate-600 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-600';
const input = 'mt-1 w-full rounded-lg border p-2 text-sm';
const dragType = 'application/planning-slot';

export function WeeklySlots({ data: suppliedData, units, onChange, preferenceKey }: { data: WeeklyPlanData; units: UnitPlan[]; onChange: (data: WeeklyPlanData) => void; onUnitsChange?: (units: UnitPlan[]) => void; preferenceKey?: string }) {
  const data = prepareWeeklyBank(suppliedData);
  const [code, setClassCode] = useState(() => preferenceKey ? recallPlannerChoice(preferenceKey, data.week.blocks.map(block=>block.code), data.lessons[0]?.classCode || '') : data.lessons[0]?.classCode || '');
  const [compare,setCompare]=useState(()=>code.startsWith('WL-')&&data.week.blocks.some(block=>block.code==='WL-B')&&data.week.blocks.some(block=>block.code==='WL-R'));
  const [copySource,setCopySource]=useState('');
  const [quickActivity,setQuickActivity]=useState<{lessonId:string;title:string}|null>(null);
  const setCode = (value:string) => { setCompare(false); setClassCode(value); if(preferenceKey)rememberPlannerChoice(preferenceKey,value); };
  const [history,setHistory] = useState<Array<{before:WeeklyPlanData; label:string}>>([]);
  const [dragTarget,setDragTarget] = useState('');
  const commitPlacement = (next:WeeklyPlanData,label:string) => { if(next===data)return; setHistory(old=>[...old.slice(-9),{before:structuredClone(data),label}]); onChange(next); };
  const placementMutation = (fn:(draft:WeeklyPlanData)=>void,label:string) => { const next=structuredClone(data);fn(next);commitPlacement(next,label); };
  const [activeTextLabel,setActiveTextLabel]=useState<PlannerTextLabel|null>(null);
  const [selected, setSelected] = useState<CardSelection | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [choosingRoutine,setChoosingRoutine]=useState(false);
  const [pickingLesson,setPickingLesson]=useState<LessonSlot|null>(null);
  const [preview, setPreview] = useState<LessonSlot | null>(null);
  const [message, setMessage] = useState('');
  const relevant = units.filter(unit => unit.course === courseCode(code));
  const cards = relevant.flatMap(unit => unit.cards).filter(card => card.week === data.week.startDate);
  const resources = relevant.flatMap(unit => unit.resources);
  const lessons = data.lessons.filter(lesson => compare ? lesson.classCode.startsWith('WL-') : lesson.classCode === code);
  const lessonGroups=compare?['WL-B','WL-R'].map(classCode=>({classCode,lessons:data.lessons.filter(lesson=>lesson.classCode===classCode).sort((a,b)=>a.date.localeCompare(b.date))})):[{classCode:code,lessons:[...lessons].sort((a,b)=>a.date.localeCompare(b.date))}];
  const mutate = (fn: (draft: WeeklyPlanData) => void) => { const next = structuredClone(data); fn(next); onChange(next); };
  const register = (draft:WeeklyPlanData, slot:LessonSlot, targetCode:string) => {
    const course=courseCode(targetCode);
    let item=draft.weeklyResources!.find(item=>item.course===course && (slot.planningItemId ? item.id===slot.planningItemId : slot.resourceId ? item.resourceId===slot.resourceId : item.id===slot.id));
    if(!item){ item={...slot,id:crypto.randomUUID(),course}; draft.weeklyResources!.push(item); }
    return {...item,planningItemId:item.id};
  };
  const labelText=(slot:LessonSlot,label:PlannerTextLabel,lessonId?:string)=>{
    if(resourceCategory(slot)!=='text')return;
    const next=structuredClone(data),targetCode=lessonId?next.lessons.find(lesson=>lesson.id===lessonId)?.classCode||code:code;
    const linked=register(next,slot,targetCode);
    onChange(editWeeklyResource(next,linked.planningItemId!,textLabelUpdate(label)));
    setActiveTextLabel(null);setSelected(null);
  };
  const selectResource=(slot:LessonSlot)=>{
    const next=structuredClone(data), linked=register(next,slot,code);
    onChange(next);setSelected({slot:linked});
  };
  const place = (lessonId: string, index: number, selection = selected, parentTextId?: string) => {
    if (!selection) return;
    const next=structuredClone(data), destination=next.lessons.find(l=>l.id===lessonId);
    if(!destination)return;
    const source=selection.from ? next.lessons.find(l=>l.id===selection.from) : undefined;
    const linked=next.weeklyResources!.find(item=>item.id===selection.slot.planningItemId);
    if((source && courseCode(source.classCode)!==courseCode(destination.classCode)) || (linked && linked.course!==courseCode(destination.classCode))) {
      setMessage('Use this item within its course. World Lit Blue and Red share a course.');return;
    }
    const prepared=selection.from?selection:{slot:{...register(next,selection.slot,destination.classCode),id:selection.slot.id}};
    commitPlacement(placePlannerCard(next,prepared,lessonId,index,parentTextId), selection.from ? 'Moved card' : 'Added card');
    setSelected(null);setDragTarget('');
  };
  const drop = (event: DragEvent, lessonId: string, index: number, target?:LessonSlot) => {
    event.preventDefault(); event.stopPropagation(); setDragTarget('');
    const label=event.dataTransfer.getData(textLabelDragType);
    if(target&&isPlannerTextLabel(label)){labelText(target,label,lessonId);return;}
    try { const payload = JSON.parse(event.dataTransfer.getData(dragType)); if (payload.slot?.id && payload.slot?.kind) place(lessonId, index, payload, target && resourceCategory(target)==='text' && isTextDiscussion(payload.slot)?target.id:undefined); } catch { /* Ignore external drags. */ }
  };
  const addResource = (kind:ResourceKind, routine?:typeof routineNames[number] | 'Custom activity') => {

    const slot=routine && routine!=='Custom activity' ? routineSlot(routine) : resourceSlot({...blankResource(),kind,title:kind==='quiz'?'Quiz':'New '+kind,week:data.week.startDate});
    setChoosingRoutine(false);
    const next=structuredClone(data),linked=register(next,slot,code);
    onChange(next);if(isTitleOnly(linked))setPickingLesson(linked);else setEditing(linked.planningItemId!);setSelected(null);
  };
  const addQuickActivity = () => {
    const title=quickActivity?.title.trim();
    const lesson=data.lessons.find(row=>row.id===quickActivity?.lessonId);
    if(!title || !lesson)return;
    const next=structuredClone(data);
    const slot=resourceSlot({...blankResource(),kind:'activity',title,week:data.week.startDate});
    const linked=register(next,slot,lesson.classCode);
    commitPlacement(placePlannerCard(next,{slot:linked},lesson.id,lesson.slots?.length||0),'Added activity');
    setQuickActivity(null);setSelected(null);
  };
  const editedSlot = data.weeklyResources?.find(item=>item.id===editing);
  const removeResource = (resourceId: string | null = editing) => {
    if(!resourceId || !window.confirm('Delete this planning resource and remove it from every lesson in this week? Published class materials will remain.'))return;
    const next=structuredClone(data);
    if(next.weeklyResources!.some(item=>item.id===resourceId&&item.existingTextId))next.dismissedAssignedTexts=[...(next.dismissedAssignedTexts||[]),resourceId];
    if(resourceId.startsWith('starter:'))next.dismissedStarterResources=[...(next.dismissedStarterResources||[]),resourceId];
    next.weeklyResources=next.weeklyResources!.filter(item=>item.id!==resourceId);
    for(const lesson of next.lessons){
      for(const slot of lesson.slots?.filter(slot=>slot.planningItemId===resourceId)||[])lesson.slots=removeLessonCard(lesson.slots||[],slot.id);
      lesson.overflow=lesson.overflow?.filter(slot=>slot.planningItemId!==resourceId);
    }
    onChange(next);setEditing(null);setSelected(null);setPickingLesson(null);setHistory([]);
  };
  const edit = (update:Partial<LessonSlot>) => { if(editing)onChange(editWeeklyResource(data,editing,update)); };
  return <section className="space-y-3" onDragEnd={()=>setDragTarget('')}>
    {history.length>0&&<div role="status" className="sticky top-20 z-10 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-sm"><span>{history.at(-1)!.label}</span><button className="rounded border border-emerald-300 bg-white px-3 py-2 font-medium" onClick={()=>{onChange(undoPlannerPlacement(data,history.at(-1)!.before));setHistory(old=>old.slice(0,-1));setSelected(null);setEditing(null);}}>↶ Undo</button></div>}
    {message && <p role="status" className="text-sm text-blue-800">{message}</p>}
    <div className="flex flex-wrap gap-2">{data.week.blocks.map(block => <button key={block.code} aria-pressed={!compare && code === block.code} className={'rounded-lg border px-3 py-2 text-sm ' + (code === block.code ? 'bg-blue-50 text-blue-800' : 'bg-white')} onDragOver={e => { e.preventDefault(); setCode(block.code); }} onClick={() => setCode(block.code)}>{plannerLabel[block.code] || block.label}</button>)}{data.week.blocks.some(block=>block.code==='WL-B')&&data.week.blocks.some(block=>block.code==='WL-R')&&<button className={'rounded-lg border px-3 py-2 text-sm '+(compare?'bg-blue-50 text-blue-800':'bg-white')} aria-pressed={compare} onClick={()=>{setClassCode('WL-B');setCompare(true);}}>Compare Blue / Red</button>}</div>
    <details className="rounded-xl border border-slate-200 bg-slate-50 p-3"><summary className="cursor-pointer text-sm font-semibold">Goals &amp; vocabulary <span className="font-normal text-slate-500">· {cards.length} words</span></summary><p className="mt-1 whitespace-pre-wrap text-sm">{data.week.blocks.find(block => block.code === code)?.goal}</p>{relevant.filter(unit => unit.startDate <= data.week.startDate && unit.endDate >= data.week.startDate).map(unit => <p key={unit.id} className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{unit.knowledge} {unit.skills}</p>)}<div className="mt-2 flex flex-wrap gap-1">{cards.map(card => <details key={card.id} className="rounded-lg bg-blue-50 px-2 py-1 text-sm"><summary className="cursor-pointer">{card.front}</summary><p className="mt-1 max-w-sm">{card.back}</p></details>)}</div></details>
    <details className="rounded-lg border bg-white p-2"><summary className="cursor-pointer text-xs text-slate-500">Course notes and activity leadership</summary>{data.courses.filter(course => course.classCode === code).map(course => <div key={course.classCode} className="mt-2 space-y-2"><label className="block text-sm">Private weekly intention<textarea className={input} value={course.intention} onChange={e => mutate(draft => { draft.courses.find(row => row.classCode === code)!.intention=e.target.value; })}/></label><label className="block text-sm">We Do leader<select className={input} value={course.weDoLead} onChange={e => mutate(draft => { draft.courses.find(row => row.classCode === code)!.weDoLead=e.target.value as typeof course.weDoLead; })}><option value="teacher">Teacher</option><option value="students">Students</option><option value="named">Named student</option></select></label>{course.weDoLead === 'named' && <input aria-label="Leader name" className={input} value={course.leadName} onChange={e => mutate(draft => { draft.courses.find(row => row.classCode === code)!.leadName=e.target.value; })}/>} {code.startsWith('WL-') && <label className="block text-sm">Keep Blue and Red aligned<textarea className={input} value={course.sectionBalanceNote || ''} onChange={e => mutate(draft => { draft.courses.filter(row => row.classCode.startsWith('WL-')).forEach(row => { row.sectionBalanceNote=e.target.value; }); })}/></label>}</div>)}</details>
    <p className="text-xs text-slate-500">Use + beside a lesson date to add a quick activity. Create and edit resources on the left. Drag Copywork or Assigned onto a text to label it. Drag Text Discussion onto a lesson text to discuss it. Click lesson cards for details.</p>
    {activeTextLabel&&<div role="status" className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 p-2 text-sm"><span>{activeTextLabel==='copywork'?'Copywork':'Assigned'} — choose a text to label.</span><button className={icon} onClick={()=>setActiveTextLabel(null)}>Cancel</button></div>}
    {selected && <div role="status" className="sticky top-2 z-10 flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 p-2 text-sm"><span>{selected.from ? 'Move' : 'Add'}: {selected.slot.title} — choose a position below.</span><button className={icon} onClick={() => setSelected(null)}>Cancel</button></div>}
    <div data-testid="planning-desk" className="grid items-start gap-4 lg:grid-cols-[minmax(18rem,0.85fr)_minmax(0,1.6fr)]">
      <PlannerResourceTray key={code} courseLabel={code.startsWith('WL-')?'World Lit Blue + Red resource bank':(plannerLabel[code]||code)+' resource bank'} resources={resources} week={data.week.startDate} lessons={data.lessons.filter(l=>courseCode(l.classCode)===courseCode(code))} items={(data.weeklyResources||[]).filter(item=>item.course===courseCode(code))} onSelect={selectResource} onPreview={setPreview} onAdd={addResource} onUpload={()=>addResource('presentation')} onAddRoutine={()=>setChoosingRoutine(true)} onEdit={setEditing} onPlace={slot=>{setSelected(null);setPickingLesson(slot);}} onDelete={removeResource} onTextLabel={labelText} activeTextLabel={activeTextLabel} onSelectTextLabel={label=>{setActiveTextLabel(current=>current===label?null:label);setSelected(null);}}/>
      <div className={'grid min-w-0 items-start gap-3 '+(compare?'md:grid-cols-2':'')}>{lessonGroups.map(group=><section key={group.classCode} aria-label={(plannerLabel[group.classCode]||group.classCode)+' lessons'} className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white"><header className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-3"><h3 className="flex items-center gap-2 text-sm font-semibold"><span className={'h-2.5 w-2.5 rounded-full '+(group.classCode==='WL-R'?'bg-rose-500':'bg-blue-600')}/>{plannerLabel[group.classCode]||group.classCode}</h3><span className="text-xs text-slate-500">{group.lessons.length} lessons</span></header><PlannerDueLists week={data.week} classCode={group.classCode}/><div className="divide-y divide-slate-200">{group.lessons.map(lesson=><article key={lesson.id} aria-label={lesson.date + ' ' + lesson.classLabel} onDragOver={e => e.preventDefault()} onDrop={e => drop(e, lesson.id, lesson.slots?.length || 0)} className="bg-white p-2">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-500">{lesson.daytype}</span>{lesson.classCode.startsWith('WL-')&&<button className="text-xs text-blue-700" onClick={()=>setCopySource(lesson.id)}>Copy lesson cards…</button>}</div><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{new Date(lesson.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</h3><button type="button" className={icon+' border border-blue-200 text-xl text-blue-700'} aria-label={'Add activity to '+lesson.classLabel+' on '+lesson.date} title="Add quick activity" onClick={()=>{setQuickActivity({lessonId:lesson.id,title:''});setSelected(null);}}>+</button></div>
        {quickActivity?.lessonId===lesson.id&&<form className="mt-2 flex flex-wrap items-center gap-2" onSubmit={event=>{event.preventDefault();addQuickActivity();}}>
          <input autoFocus aria-label="Activity title" placeholder="Activity title" className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm" value={quickActivity.title} onChange={event=>setQuickActivity({...quickActivity,title:event.target.value})} onKeyDown={event=>{if(event.key==='Escape')setQuickActivity(null);}}/>
          <button type="submit" disabled={!quickActivity.title.trim()} className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white disabled:opacity-40">Add</button>
          <button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={()=>setQuickActivity(null)}>Cancel</button>
        </form>}
        <div className="mt-2 space-y-1.5">{orderedLessonSlots(lesson.slots || []).map(({slot,index}) => <div key={slot.id} draggable onDragStart={e => { e.dataTransfer.setData(dragType, JSON.stringify({ slot, from: lesson.id, index })); e.dataTransfer.effectAllowed = 'move'; }} onDragOver={e => {e.preventDefault();e.stopPropagation();setDragTarget(lesson.id+':'+index);}} onDrop={e => drop(e, lesson.id, index, slot)} className={'flex h-12 cursor-grab items-center gap-1 rounded-xl border px-2 py-1 ' + resourceColor(slot) + (slot.parentTextId?' ml-5 border-l-4':'') + (dragTarget===lesson.id+':'+index?' border-t-4 border-t-blue-600':'')}>
          <button className="min-w-0 flex-1 text-left text-sm" aria-label={activeTextLabel&&resourceCategory(slot)==='text'?'Mark '+slot.title+' as '+activeTextLabel:selected ? (isTextDiscussion(selected.slot)&&resourceCategory(slot)==='text'?'Discuss ':'Place before ') + slot.title : 'Open ' + slot.title + ' details'} onClick={() => activeTextLabel&&resourceCategory(slot)==='text'?labelText(slot,activeTextLabel,lesson.id):selected ? place(lesson.id, index, selected, isTextDiscussion(selected.slot)&&resourceCategory(slot)==='text'?slot.id:undefined) : setPreview(slot)}><span className="sr-only">{isQuiz(slot)?'':resourceCategory(slot)==='text'?(isAssignedReading(slot)?'Assigned reading':'Text'):resourceCategory(slot)}</span><span className="block truncate text-xs font-semibold"><PlannerTextBadges item={slot}/>{shortWords(resourceTitle(slot),6)}</span>{!isTitleOnly(slot) && slot.content && <span className="block truncate text-[11px] opacity-70">{shortWords(slot.content,12)}</span>}</button>
          <div className="flex shrink-0 gap-0.5"><button className={icon} aria-label={'Move ' + slot.title} title="Select, then choose a new position" onClick={() => setSelected({ slot, from: lesson.id, index })}>⠿</button>
          <button className={icon} aria-label={'Copy ' + slot.title} title="Copy to another period or section" onClick={() => setSelected({ slot: { ...slot } })}><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></svg></button>
          <button className={icon} aria-label={'Remove ' + slot.title + ' from this lesson'} title="Remove from this lesson" onClick={() => { placementMutation(draft => { const row=draft.lessons.find(item => item.id === lesson.id)!;row.slots=removeLessonCard(row.slots||[],slot.id); }, 'Removed card'); setSelected(null); }}>×</button></div>
        </div>)}</div>
        <button className="mt-2 w-full rounded-lg border border-dashed px-2 py-2 text-left text-xs text-slate-500" disabled={!selected} onClick={() => place(lesson.id, lesson.slots?.length || 0)}>{selected ? '+ Place ' + selected.slot.title + ' here' : 'Drop an item here'}</button>
        {Boolean(lesson.overflow?.length) && <details className="mt-2"><summary className="cursor-pointer text-xs text-slate-500">Previously unplaced items ({lesson.overflow!.length})</summary>{lesson.overflow!.map((slot, index) => <div key={slot.id} className="mt-1 flex justify-between text-sm"><button className="text-left" onClick={() => setPreview(slot)}>{slot.title} ✎</button><button aria-label={'Remove unplaced ' + slot.title} onClick={() => placementMutation(draft => { draft.lessons.find(row => row.id === lesson.id)!.overflow!.splice(index,1); }, 'Removed unplaced card')}>×</button><button onClick={() => placementMutation(draft => { const row = draft.lessons.find(item => item.id === lesson.id)!; row.slots ||= []; row.slots.push(...row.overflow!.splice(index, 1)); }, 'Placed card')}>Place</button></div>)}</details>}
        <details className="mt-2"><summary className="cursor-pointer text-xs text-slate-400">Lesson notes and reminders</summary>{(['goal', 'settle', 'exit', 'privateNotes'] as const).map(field => <label key={field} className="mt-2 block text-xs">{field === 'privateNotes' ? 'Private notes' : field}<textarea className={input} value={lesson[field]} onChange={e => mutate(draft => { draft.lessons.find(item => item.id === lesson.id)![field] = e.target.value; })}/></label>)}<label className="mt-2 block text-xs">Reminders (one per line)<textarea className={input} value={lesson.reminders.join('\n')} onChange={e => mutate(draft => { draft.lessons.find(item => item.id === lesson.id)!.reminders = e.target.value.split('\n'); })}/></label></details>
      </article>)}</div>{!group.lessons.length&&<p className="p-4 text-sm text-slate-500">No lessons scheduled this week.</p>}</section>)}</div>
    </div>
    <Modal open={choosingRoutine} onClose={()=>setChoosingRoutine(false)} title="Add routine"><div className="space-y-3"><p className="text-sm text-slate-600">Choose a reusable routine.</p><div className="grid grid-cols-2 gap-2">{[...routineNames,'Custom activity' as const].map(name=><button key={name} className="rounded-lg border px-3 py-3 text-left text-sm hover:bg-emerald-50" onClick={()=>addResource('activity',name)}>{name}</button>)}</div></div></Modal>
    <Modal open={Boolean(pickingLesson)} onClose={()=>setPickingLesson(null)} title="Add to lessons">{pickingLesson&&<div className="space-y-3">
      <p className="text-sm font-medium">{pickingLesson.title}</p>
      <p className="text-xs text-slate-500">Add to as many lessons as you need. Use × to remove this item from a lesson. Changes save as you go; choose Done when finished.</p>
      <div className="max-h-[60vh] space-y-2 overflow-y-auto">{data.lessons.filter(lesson=>courseCode(lesson.classCode)===((data.weeklyResources||[]).find(item=>item.id===pickingLesson.planningItemId)?.course||courseCode(code))).sort((a,b)=>a.date.localeCompare(b.date)||a.classCode.localeCompare(b.classCode)).map(lesson=>{
        const count=(lesson.slots||[]).filter(slot=>slot.planningItemId===pickingLesson.planningItemId).length;
        const label=(plannerLabel[lesson.classCode]||lesson.classLabel)+' · '+lesson.date;
        return <div key={lesson.id} className={'flex items-center gap-2 rounded-xl border p-2 '+(count?'border-emerald-200 bg-emerald-50':'bg-white')}>
          <button className="min-w-0 flex-1 rounded-lg px-1 py-1 text-left hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-600" onClick={()=>{place(lesson.id,lesson.slots?.length||0,{slot:pickingLesson});setMessage('Added '+pickingLesson.title+' to '+label);}}>
            <span className="block text-sm font-semibold">{plannerLabel[lesson.classCode]||lesson.classLabel}</span>
            <span className="block text-xs text-slate-600">{new Date(lesson.date+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})}</span>
            <span className="block text-xs text-slate-600">{count ? 'Included'+(count>1?' · '+count+' copies':'')+' · + add another copy' : '+ Add to this lesson'}</span>
          </button>
          {count>0&&<button className="h-8 w-8 shrink-0 rounded-lg border bg-white text-lg text-red-700 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-blue-600" aria-label={'Remove '+pickingLesson.title+' from '+label} title="Remove from this lesson only" onClick={()=>{placementMutation(draft=>{const target=draft.lessons.find(row=>row.id===lesson.id)!;for(const slot of target.slots?.filter(slot=>slot.planningItemId===pickingLesson.planningItemId)||[])target.slots=removeLessonCard(target.slots||[],slot.id);},'Removed from lesson');setMessage('Removed '+pickingLesson.title+' from '+label);}}>×</button>}
        </div>;
      })}</div>
      {!data.lessons.some(lesson=>courseCode(lesson.classCode)===courseCode(code))&&<p className="text-sm text-slate-500">No lessons scheduled for this course this week.</p>}
      <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white" onClick={()=>setPickingLesson(null)}>Done</button>
    </div>}</Modal>
    {copySource&&<CopyLessonDialog key={copySource} data={data} sourceId={copySource} onClose={()=>setCopySource('')} onCopy={next=>{commitPlacement(next,'Copied lesson cards');setSelected(null);}}/>}
    <PlannerCardPreview item={preview} onClose={()=>setPreview(null)} onPlace={()=>{if(preview)setPickingLesson(preview);setPreview(null);setSelected(null);}} onEdit={()=>{if(!preview)return;const next=structuredClone(data),linked=register(next,preview,code);onChange(next);setEditing(linked.planningItemId!);setPreview(null);}}/>
    <Modal open={Boolean(editedSlot)} onClose={() => setEditing(null)} title="Edit planning resource">{editedSlot && <div className="space-y-3"><p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">One resource · used in {data.lessons.filter(lesson=>[...(lesson.slots||[]),...(lesson.overflow||[])].some(slot=>slot.planningItemId===editedSlot.id)).length} lessons this week. Edits here update all those placements; completed status stays with each lesson.</p>{editedSlot.kind==='presentation'&&<PlannerPowerPointAttachment key={editedSlot.id} title={editedSlot.title} url={editedSlot.url} onAttach={url=>edit({url,publishClassIds:editedSlot.publishClassIds||[...new Set(data.lessons.filter(l=>courseCode(l.classCode)===editedSlot.course).map(l=>l.classId).filter(Boolean))]})}/>}{editedSlot.kind==='presentation'&&<fieldset className="rounded-lg border p-3"><legend className="text-sm font-semibold">Classes to include when sharing</legend>{data.courses.map(c=>({code:c.classCode,id:data.lessons.find(l=>l.classCode===c.classCode)?.classId})).filter(c=>c.id).map(c=><label key={c.code} className="mt-1 flex items-center gap-2 text-sm"><input type="checkbox" checked={(editedSlot.publishClassIds||data.lessons.filter(l=>l.slots?.some(s=>s.planningItemId===editedSlot.id)).map(l=>l.classId)).includes(c.id!)} onChange={e=>{const ids=editedSlot.publishClassIds||data.lessons.filter(l=>l.slots?.some(s=>s.planningItemId===editedSlot.id)).map(l=>l.classId);edit({publishClassIds:e.target.checked?[...new Set([...ids,c.id!])]:ids.filter(id=>id!==c.id)});}}/>{plannerLabel[c.code]||c.code}</label>)}</fieldset>}{!isQuiz(editedSlot)&&<ResourceTitleField value={editedSlot.title} onChange={title=>edit({title})}/>}<label className="block text-sm">Type<select className={input} value={editedSlot.kind==='copywork'?'text':editedSlot.kind} onChange={e => edit({ kind: e.target.value as LessonSlot['kind'] })}>{['presentation', 'text', 'activity', 'quiz', 'assignment'].map(kind => <option key={kind}>{kind}</option>)}</select></label>{!isQuiz(editedSlot)&&<label className="block text-sm">Details<textarea rows={2} className={input} value={editedSlot.content} onChange={e => edit({ content: e.target.value })}/></label>}{!isQuiz(editedSlot)&&<ResourceLinkField label="Link" allowFileReference value={editedSlot.url} onChange={url=>edit({url})}/>}{(editedSlot.kind === 'text' || editedSlot.kind === 'presentation') && <><label className="block text-sm">Assigned / due date (leave blank to follow lesson)<input type="date" className={input} value={editedSlot.dueDate || ''} onChange={e => edit({dueDate:e.target.value})}/></label><p className="text-xs text-slate-500">Not shared by autosave. Text links require a URL to create a separate class reading. </p></>}{editedSlot.kind === 'presentation' && <label className="block text-sm">Presenter<input className={input} value={editedSlot.givenBy || ''} onChange={e => edit({givenBy:e.target.value})}/></label>}{resourceCategory(editedSlot)==='text'&&<div className="space-y-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isAssignedReading(editedSlot)} onChange={e=>edit({assignedReading:e.target.checked})}/>Assigned reading</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(isCopywork(editedSlot))} onChange={e=>edit({isCopywork:e.target.checked,...(editedSlot.kind==='copywork'&&!e.target.checked?{kind:'text' as const}:{})})}/>C · Copywork</label><p className="text-xs text-slate-500">Planning labels only; sharing still requires confirmation.</p></div>}<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={editedSlot.publish !== false} onChange={e => edit({publish:e.target.checked})}/>Include for students when I publish</label><p className="text-xs text-slate-500">Controls the agenda and separate text/presentation entry. Previously published items remain until changed in the class.</p><div className="flex items-center justify-between"><button className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white" disabled={!editedSlot.title.trim()} onClick={() => setEditing(null)}>Done</button><button className="text-sm text-red-700" onClick={()=>removeResource()}>Delete resource</button></div><p className="text-xs text-slate-500">Changes autosave privately and update every linked lesson item in this week, including both World Lit sections. Other weeks and unit originals are unchanged.</p></div>}</Modal>
  </section>;
}
