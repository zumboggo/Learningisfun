import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {db} from '@/db/schema';
import {executeLearningContent as call} from '@/services/learning-content.service';
import {gymAreas,gymArea,choosePilot,solvedPilotItem,pilotReviewDate,suggestedPilotRating,ratingNames,emptyPilot,pilotEvidence,pilotKey,readPilot,recordPilot,type PilotItem,type PilotState,type PilotFeedback} from '@/lib/gym-pilot';
import {GymMilestoneCelebration,GymMilestoneProgress,type GymMilestone} from '@/components/GymMilestones';
import {apLangBonusClassId} from '../../functions/learning-content/src/gym-milestones.js';
import './knowledge-gym-design.css';
import {useGymInput} from '@/components/writing/gym-input';

type PilotDraft = NonNullable<PilotState['draft']>;
const hasWork = (d:PilotDraft) => !!(d.answer.trim() || d.supported || d.feedback || d.responseKey);

async function playMilestoneChime(audio:AudioContext){
 try{
  if(audio.state!=='running')await audio.resume();
  if(document.hidden)return;
  const now=audio.currentTime;
  [523.25,659.25,783.99,1046.5].forEach((frequency,index)=>{
   const start=now+index*.12,tone=audio.createOscillator(),volume=audio.createGain();
   tone.type='triangle';
   tone.frequency.value=frequency;
   volume.gain.setValueAtTime(0,start);
   volume.gain.linearRampToValueAtTime(.09,start+.025);
   volume.gain.exponentialRampToValueAtTime(.001,start+.36);
   tone.connect(volume);
   volume.connect(audio.destination);
   tone.onended=()=>{tone.disconnect();volume.disconnect();};
   tone.start(start);
   tone.stop(start+.38);
  });
 }catch{/* Visual celebration works even if browser audio is unavailable. */}
}

export function KnowledgeGymDesignPreview({userId,classId,student=false}:{userId:string;classId:string;student?:boolean}){
 type SavedAnswer=NonNullable<PilotState['draft']>&{at:string;recovered?:boolean};
 type TrainingProgress={state:PilotState;completedCount?:number;milestone?:GymMilestone};
 const gymInput=useGymInput(student);
 const [pending,setPending]=useState<SavedAnswer[]>([]);
 const [area,setArea]=useState('all');
 const [includeSolved,setIncludeSolved]=useState(false);
 const [saveError,setSaveError]=useState(false);
 const [completedCount,setCompletedCount]=useState<number>();
 const [milestone,setMilestone]=useState<GymMilestone>();
 const audio=useRef<AudioContext>(null);
 const practice=useRef<HTMLDivElement>(null);
 const apLangBonus=classId===apLangBonusClassId;
 const [bank,setBank]=useState<PilotItem[]>([]),[state,setState]=useState<PilotState>(emptyPilot),[ready,setReady]=useState(false),[open,setOpen]=useState(false),[progress,setProgress]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[reason,setReason]=useState('Your saved question'),[recent,setRecent]=useState<string[]>([]),[elapsed,setElapsed]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLTextAreaElement>(null),latest=useRef(state),writes=useRef(Promise.resolve()),saving=useRef(false);
 const key=student?`gym-training-local:v1:${userId}:${classId}`:pilotKey(userId,classId),draft=state.draft,item=bank.find(i=>i.id===draft?.itemId);
 useEffect(()=>{let live=true;Promise.all([call<{items:PilotItem[];state?:PilotState;pending?:SavedAnswer[];completedCount?:number}>({action:student?'gymTrainRead':'gymPreviewBank',classId}),db.app_metadata.get(key)]).then(([r,s])=>{if(live){if(!Array.isArray(r.items))throw Error('Training bank is unavailable.');const local=readPilot(s?.value);const saved=student?{...r.state!,draft:local.draft,parkedDrafts:local.parkedDrafts}:local;if(student){setCompletedCount(r.completedCount);setPending(r.pending||[]);const reply=(r.pending||[]).find(p=>p.requestId===saved.draft?.requestId||(p.recovered&&p.itemId===saved.draft?.itemId&&p.answer===saved.draft?.answer));if(reply?.feedback&&saved.draft)saved.draft={...saved.draft,...reply};}
 if(saved.draft&&saved.attempts.some(a=>a.id===saved.draft?.requestId))saved.draft=undefined;
 // Older versions parked one draft per area. Index by prompt so skipping a
 // second unfinished answer in that area cannot overwrite the first one.
 saved.parkedDrafts = Object.fromEntries(Object.values(saved.parkedDrafts || {})
  .filter(d=>hasWork(d)&&!saved.attempts.some(a=>a.id===d.requestId))
  .map(d=>[d.itemId,d]));
 latest.current=saved;setState(saved);setBank(r.items);setReady(true);}}).catch(e=>{if(live)setError(String(e.message||e));});return()=>{live=false;};},[key,classId,student]);
 useEffect(()=>{if(!open)return;const el=dialog.current!,overflow=document.body.style.overflow;el.showModal();document.body.style.overflow='hidden';return()=>{if(el.open)el.close();document.body.style.overflow=overflow;};},[open]);
 useEffect(()=>{if(!open)return;const started=Date.now();const tick=()=>setElapsed(Math.floor((Date.now()-started)/60000));tick();const timer=setInterval(tick,15000);return()=>clearInterval(timer);},[open]);
 useEffect(()=>{if(input.current){input.current.style.height='auto';input.current.style.height=Math.max(82,input.current.scrollHeight)+'px';}},[draft?.answer,open]);
 useEffect(()=>()=>{void audio.current?.close().catch(()=>{});audio.current=null;},[]);
 function save(next:PilotState){latest.current=next;setState(next);const write=writes.current.catch(()=>{}).then(async()=>{await db.app_metadata.put({key,value:JSON.stringify(next)});});writes.current=write;return write.catch(e=>{setSaveError(true);setError('Could not save your draft on this device. Keep it open and retry saving. '+String(e.message||e));throw e;});}
 const focusBank = area === 'all' ? bank : bank.filter(i => gymArea(i) === area);
 const parked = Object.values(state.parkedDrafts || {});
 function park(current:PilotState) {
  const parkedDrafts = {...current.parkedDrafts};
  if(current.draft && hasWork(current.draft)) parkedDrafts[current.draft.itemId] = current.draft;
  return {...current, parkedDrafts, draft:undefined};
 }
 function resumeDraft(current:PilotState, saved:PilotDraft) {
  const parkedDrafts = {...current.parkedDrafts};
  delete parkedDrafts[saved.itemId];
  setReason('Your saved question');
  void save({...current, parkedDrafts, draft:saved}).catch(()=>{});
 }
 function nextQuestion(current=latest.current, exclude=recent, randomize=false) {
  const reserved = Object.values(current.parkedDrafts || {}).map(d => bank.find(i => i.id === d.itemId)?.track);
  const available = focusBank.filter(i => !reserved.includes(i.track));
  const choice = choosePilot(available, current, new Date(), exclude, {randomize,includeSolved});
  if (!choice && randomize) {
   setError('This is the last available question in this workout.');
   return false;
  }
  setReason(choice?.reason || 'Practice is up to date');
  void save({...current,draft:choice ? {
   itemId:choice.item.id, answer:'', supported:false, requestId:crypto.randomUUID(),
  } : undefined}).catch(()=>{});
  return true;
 }
 function moveOn(randomize:boolean) {
  if (!item || !draft || draft.feedback || busy || saveError) return;
  setError('');
  const seen = [...recent, item.track];
  if (nextQuestion(park(latest.current), seen, randomize)) setRecent(seen);
 }
 function launch(selected?:PilotDraft) {
  if(student&&window.AudioContext){
   try{
    audio.current??=new AudioContext();
    void audio.current.resume().catch(()=>{});
   }catch{/* Training can start without sound. */}
  }
  setMilestone(undefined);
  if (!saveError) setError('');
  setOpen(true); setProgress(false); setRecent([]);
  const current = latest.current;
  if (!selected && current.draft && hasWork(current.draft) && focusBank.some(i => i.id === current.draft?.itemId)) {
   setReason('Your saved question');
   return;
  }
  // Recheck untouched questions against the latest server history and today's focus.
  const next = park(current);
  const resume = selected || Object.values(next.parkedDrafts).find(d => focusBank.some(i => i.id === d.itemId));
  if (resume) resumeDraft(next, resume);
  else nextQuestion(next, []);
 }
 async function showHint(){if(!draft||!item||busy)return;setBusy(true);try{if(student)await call({action:'gymTrainHelp',classId,itemId:item.id,requestId:draft.requestId,...(draft.responseKey?{responseKey:draft.responseKey}:{})});await save({...latest.current,draft:{...latest.current.draft!,supported:true}});}catch(e){setError(String((e as Error).message||e));}finally{setBusy(false);}}
 async function assess(){if(!item||!draft?.answer.trim()||saving.current)return;saving.current=true;setBusy(true);setError('');try{await writes.current;const feedback=await call<PilotFeedback>({action:student?'gymTrainAssess':'gymPreviewAssess',classId,itemId:item.id,response:draft.answer,requestId:draft.requestId,...(draft.responseKey?{responseKey:draft.responseKey}:{}),supported:draft.supported});await save({...latest.current,draft:{...latest.current.draft!,feedback,assessor:'ai'}});}catch(e){setError(String((e as Error).message||e));}finally{saving.current=false;setBusy(false);}}
 async function rate(rating:number){
  if(!item||!draft?.feedback||saving.current)return;
  saving.current=true;
  setBusy(true);
  setError('');
  try{
   let next:PilotState;
   if(student){
    const result=await call<TrainingProgress>({
     action:'gymTrainRate',classId,itemId:item.id,requestId:draft.requestId,
     ...(draft.responseKey?{responseKey:draft.responseKey}:{}),rating,
    });
    if(result.completedCount!==undefined)setCompletedCount(result.completedCount);
    if(result.milestone&&(completedCount===undefined||completedCount<result.milestone)){
     setMilestone(result.milestone);
     if(audio.current)void playMilestoneChime(audio.current);
    }
    next={...result.state,parkedDrafts:latest.current.parkedDrafts};
   }else{
    next=recordPilot(latest.current,item,{
     id:draft.requestId,at:new Date().toISOString(),answer:draft.answer,rating,feedback:draft.feedback,
     assessor:draft.assessor||'teacher',supported:draft.supported,
    });
   }
   await save(next);
   setPending(rows=>rows.filter(p=>p.requestId!==draft.requestId));
   const seen=[...recent,item.track];
   setRecent(seen);
   nextQuestion(next,seen);
  }catch(e){setError(String((e as Error).message||e));}
  finally{saving.current=false;setBusy(false);}
 }
 function continueTraining(){
  setMilestone(undefined);
  requestAnimationFrame(()=>{(input.current||practice.current)?.focus();});
 }
 function edit(answer:string){if(!draft)return;void save({...state,draft:{...draft,responseKey:undefined,answer,feedback:undefined,requestId:crypto.randomUUID()}}).catch(()=>{});}
 const tracks=[...new Map(bank.map(i=>[i.track,i])).values()];
 const progressView=progress && <section className="kg-progress" aria-label="Progress"><h2>{student?'Your progress':'Small things, becoming familiar.'}</h2>{student&&<GymMilestoneProgress completed={completedCount} apLangBonus={apLangBonus}/>}<p>{student?'Completed reviews sync to your account.':'Teacher practice is saved on this device.'} Good and Easy set that question aside. You can still get a different example of the same skill.</p><p>{tracks.filter(i=>state.cards[i.track]).length} of {tracks.length} tracks explored · recent responses below</p>{gymAreas.map(group=><details key={group.id}><summary><strong>{group.title}</strong> · {tracks.filter(i=>gymArea(i)===group.id&&pilotEvidence(state,i.track).days>0).length} / {tracks.filter(i=>gymArea(i)===group.id).length} with independent success</summary><div className="kg-design-map">{tracks.filter(i=>gymArea(i)===group.id).map(i=>{const e=pilotEvidence(state,i.track);
 const due=e.card && pilotReviewDate(e.card);
 const solved=bank.filter(q=>q.track===i.track).every(q=>solvedPilotItem(q,state));
 return <article key={i.track}><strong>{i.skill}</strong><p>{e.status}{e.milestone?' · three-day milestone earned':''}</p><small>{e.days}{e.days>=4?'+':''} independent days · {e.variants}{e.variants>=6?'+':''} examples</small><small>{solved&&!includeSolved?'All examples solved':due?`${due<=new Date()?'Ready to revisit':'Next review'} · ${due.toLocaleString()}`:'New practice'}</small></article>;})}</div></details>)}<details><summary>Review my recent responses</summary>{state.attempts.length===0?<p>Your first attempt will appear here.</p>:state.attempts.slice().reverse().map(a=><article key={a.id}><h4>{bank.find(i=>i.id===a.itemId)?.skill} · {new Date(a.at).toLocaleString()}</h4><p>{a.answer}</p><p>{a.feedback.feedback}</p><small>{a.assessor==='ai'?'AI provisional judgment':'Teacher self-review'} · {a.supported?'supported / revised':'without in-app help'} · {a.rating===0?'schedule unchanged':ratingNames[a.rating]}</small></article>)}</details><p>These are practice milestones, not grades or proof of whole-standard mastery.</p></section>;
 return <>
 <section className="kg-training-home" aria-label="Knowledge Gym training"><div className="kg-training-hero"><img src={import.meta.env.BASE_URL+'images/knowledge-gym/brain-day.webp'} width="280" height="280" alt="A cheerful pink brain in a sweatband lifting a barbell"/><div><p className="gym-eyebrow">A little practice. Lasting strength.</p><h2>Don’t skip brain day.</h2><p>Build your skills, then bring them back. As recall gets stronger, reviews move farther apart.</p><button className="kg-train-button" disabled={!ready} onClick={()=>launch()}>Train Now</button><p className="kg-training-caption">{area==='all'?'A balanced workout across your seven areas':gymAreas.find(g=>g.id===area)?.title} · about ten minutes</p><button className="kg-growth-link" disabled={!ready} aria-expanded={progress&&!open} onClick={()=>setProgress(!progress)}>{progress?'Hide progress':'Progress'}</button></div></div>
 {!open&&progress&&progressView}
 <fieldset className="kg-area-picker"><legend>Choose a focus for today, if you like.</legend><p>Start with two new skills for every review when both are available. Each skill comes up at most once a day.</p><button type="button" aria-pressed={area==='all'} onClick={()=>setArea('all')}>All areas · mix my workout</button><div className="kg-area-grid">{gymAreas.map((g,index)=><button type="button" key={g.id} aria-pressed={area===g.id} onClick={()=>setArea(g.id)}><span className="kg-area-number">0{index+1}</span><strong>{g.title}</strong><small>{g.description}</small></button>)}</div></fieldset>
 <label className="kg-solved-option"><input type="checkbox" checked={includeSolved} onChange={e=>setIncludeSolved(e.target.checked)}/> Include questions I rated Good or Easy when they’re due</label>
 {!open && parked.length>0 && <section className="kg-resume"><h3>Set aside on this device</h3>
  {parked.map(d=>{
   const savedItem=bank.find(i=>i.id===d.itemId);
   return savedItem && <button key={d.requestId} onClick={()=>{setArea(gymArea(savedItem));launch(d);}}>Resume {savedItem.skill}</button>;
  })}
 </section>}
 <p className="gym-muted">{student?'Completed training and review schedules sync to your account; unfinished drafts stay on this device.':'Teacher preview: answers and review schedules stay on this device, separately from student work.'} Feedback is provisional. Flashcards and their histories are preserved.</p></section>
 {!open&&student&&pending.length>0&&<details className="gym-card"><summary>Saved answers & feedback · {pending.length}</summary><p>These answers are preserved. Viewing recovered feedback does not change your review schedule.</p>{pending.map(p=><article key={p.responseKey||p.requestId}><h3>{bank.find(i=>i.id===p.itemId)?.skill||'Saved answer'}</h3><small>{new Date(p.at).toLocaleString()}{p.recovered?' · Feedback recovered':''}</small><p>{p.answer}</p><p>{p.feedback?.feedback||'Feedback has not been saved yet. Your original answer is safe.'}</p>{p.feedback?.needsReview&&<p>Teacher review needed · schedule unchanged</p>}</article>)}</details>}
 {!open&&error&&<p role="alert">{error}</p>}
 {createPortal(<dialog ref={dialog} className="kg-design-dialog" aria-label={student?"Knowledge Gym training":"Knowledge Gym teacher pilot"} onClose={()=>setOpen(false)} onCancel={e=>{if(busy)e.preventDefault();else setOpen(false);}}><div className="kg-design-toolbar"><span>{student?'Training':'Teacher preview'} · {elapsed>=10?'Ten minutes reached — finish whenever you like':'A quiet ten minutes'}</span><div><button disabled={busy} onClick={()=>{setMilestone(undefined);setProgress(!progress);}}>{progress?'Return to practice':'Progress'}</button> <button disabled={busy} onClick={()=>{dialog.current?.close();setOpen(false);}}>{student?'Finish training':'Close preview'}</button></div></div><div id="kg-design"><header className="kg-top"><span className="kg-wordmark">Knowledge</span><span className="kg-mode">Gym</span></header>{error&&<p role="alert">{error} {saveError&&<button onClick={()=>void save(latest.current).then(()=>{setError('');setSaveError(false);}).catch(()=>{})}>Retry saving</button>}</p>}
 {progress&&open?progressView:milestone&&open?<GymMilestoneCelebration milestone={milestone} apLangBonus={apLangBonus} onContinue={continueTraining}/>:<div className="kg-center" ref={practice} tabIndex={-1}><div className="kg-composition">{item&&draft?<section aria-label="Practice question"> <div className="kg-question-bar">
  <p className="kg-label">{reason}</p>
  {!draft.feedback && <div className="kg-navigation">
   <button type="button" disabled={busy||saveError} onClick={()=>moveOn(true)} title="Pick another question at random in this focus">
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-1 4-3m4-6c1-2 2-3 4-3h3m-3-3 3 3-3 3"/></svg>
    Randomize
   </button>
   <button type="button" disabled={busy||saveError} onClick={()=>moveOn(false)} title="Set this question aside until your next workout">
    Skip
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5l10 7-10 7zm14 0v14"/></svg>
   </button>
  </div>}
 </div>
{item.source&&<><p className="kg-credit">{item.source.context}</p><blockquote cite={item.source.url}>“{item.source.text}”</blockquote><p className="kg-credit"><a href={item.source.url} target="_blank" rel="noreferrer">{item.source.label}</a> · excerpt</p></>}<h2 aria-live="polite">{item.prompt}</h2><p className="kg-instruction">{item.kind==='vocabulary'?'A sentence is enough.':item.kind==='writing'?'Follow the task; a short answer is enough.':'Two or three sentences are enough.'}</p>
 {!draft.feedback?<><label className="kg-sr" htmlFor="kg-design-answer">Your answer</label><textarea {...gymInput.handlers} ref={input} id="kg-design-answer" rows={2} maxLength={1600} value={draft.answer} disabled={busy} onChange={e=>edit(e.target.value)} onKeyDown={e=>{if(e.key!=='Enter'||e.shiftKey||e.nativeEvent.isComposing||e.nativeEvent.keyCode===229)return;e.preventDefault();if(!e.repeat&&!busy)void assess();}} aria-describedby="kg-answer-shortcut" placeholder="Your thought…"/><p id="kg-answer-shortcut" className="kg-note">Return to submit · Shift+Return for a new line</p>{gymInput.notice&&<p className="kg-note" role="status">{gymInput.notice}</p>}
 {hasWork(draft)&&<p className="kg-draft-note">Skip and Randomize keep your draft on this device.</p>}<div className="kg-actions"><button disabled={busy||!draft.answer.trim()} onClick={()=>void assess()}>{busy?'Reading your answer…':'Get feedback'}</button><button disabled={busy} className="kg-secondary" onClick={()=>void showHint()}>A small hint</button></div>{draft.supported&&<p className="kg-note">{item.hint} · Supported practice</p>}{!student&&<details onToggle={e=>{if(e.currentTarget.open&&!latest.current.draft?.supported)void save({...latest.current,draft:{...latest.current.draft!,supported:true}}).catch(()=>{});}}><summary>Teacher self-review</summary><p>{item.anchor}</p><p>Use this if feedback is unavailable or you want to test the scheduler manually. Self-review does not count as independent AI evidence.</p><button disabled={busy||!draft.answer.trim()} onClick={()=>void save({...state,draft:{...draft,supported:true,assessor:'teacher',feedback:{verdict:'demonstrated',feedback:'Teacher self-review: compare your response with the guidance above.',criteria:[]}}}).catch(()=>{})}>Use self-review</button></details>}</>:<section aria-label="Response feedback"><p className="kg-own">{draft.answer}</p><p className="kg-model">{draft.feedback.feedback}</p><p className="kg-note">{draft.assessor==='ai'?'Provisional AI feedback':'Teacher self-review'} · {draft.feedback.verdict.replaceAll('-',' ')}</p><details><summary>Compare with guidance</summary><p>{item.anchor||item.hint}</p>{draft.feedback.criteria.map((c,i)=><p key={i}>{item.criteria[i]} — {c.result}{c.evidence?`: “${c.evidence}”`:''}</p>)}</details>{!student&&<button disabled={busy} className="kg-secondary" onClick={()=>void save({...state,draft:{...draft,assessor:'teacher',feedback:{...draft.feedback!,verdict:'demonstrated',feedback:'Teacher override: the response meets the task criteria.'}}}).catch(()=>{})}>Teacher: this answer meets the criteria</button>}
 <ReviewControls key={draft.requestId} state={state} item={item} draft={draft} busy={busy} rate={rate}/>
 <button disabled={busy} className="kg-secondary" onClick={()=>void save({...state,draft:{...draft,responseKey:undefined,feedback:undefined,supported:true,requestId:crypto.randomUUID()}}).catch(()=>{})}>Revise with this feedback</button></section>}
 <p className="kg-note">{gymAreas.find(g=>g.id===gymArea(item))?.title} → {item.skill}</p></section>:<section><h2>A good place to pause.</h2><p>No more questions in this workout. Finish to choose another area, revisit skipped questions or come back tomorrow.</p><div className="kg-actions"><button onClick={()=>{dialog.current?.close();setOpen(false);}}>Back to training options</button><button className="kg-secondary" onClick={()=>setProgress(true)}>See my progress</button></div></section>}</div></div>}<footer className="kg-footer">Your practice, your pace</footer></div></dialog>,document.body)}
 </>;
}

function ReviewControls({state,item,draft,busy,rate}:{
 state:PilotState; item:PilotItem; draft:PilotDraft; busy:boolean; rate:(rating:number)=>Promise<void>;
}) {
 const [manual, setManual] = useState(false);
 const next = useRef<HTMLButtonElement>(null);
 useEffect(()=>{if (!busy) next.current?.focus();}, [busy]);
 const suggested = suggestedPilotRating(state,item,draft);
 const feedback = draft.feedback!;
 if (feedback.verdict === 'uncertain') return <>
  <p className="kg-note">Your review schedule will stay the same.</p>
  <button disabled={busy} onClick={()=>void rate(2)}>Save for review</button>
 </>;
 const max = feedback.verdict === 'needs-practice' ? 1 : draft.supported ? 2 : 4;
 if (suggested === null || manual) return <>
  <p className="kg-note">How did it feel? {max === 2 && 'With help, the highest rating is Hard.'}</p>
  <div className="kg-actions">{ratingNames.slice(1,max+1).map((label,index) =>
   <button key={label} disabled={busy} onClick={()=>void rate(index+1)}>{label}</button>
  )}</div>
 </>;
 const why = [
  '', 'This answer needs another try.', 'You used a hint or revised your answer.',
  'You met the criteria on your own.', 'You met the criteria independently on different days.',
 ][suggested];
 return <div className="kg-recommendation">
  <p>Suggested rating · <strong>{ratingNames[suggested]}</strong> · {why}</p>
  <div className="kg-actions">
   <button ref={next} disabled={busy} onClick={()=>void rate(suggested)} onKeyDown={e=>{if(e.repeat)e.preventDefault();}}>
    {busy?'Saving…':'Next question'}
   </button>
   {max>1 && <button className="kg-secondary" disabled={busy} onClick={()=>setManual(true)}>Change rating</button>}
  </div>
 </div>;
}
