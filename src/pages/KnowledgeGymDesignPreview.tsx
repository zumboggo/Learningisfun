import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {db} from '@/db/schema';
import {executeLearningContent as call} from '@/services/learning-content.service';
import {gymAreas,gymArea,choosePilot,emptyPilot,pilotEvidence,pilotKey,readPilot,recordPilot,type PilotItem,type PilotState,type PilotFeedback} from '@/lib/gym-pilot';
import {GymMilestoneCelebration,GymMilestoneProgress,type GymMilestone} from '@/components/GymMilestones';
import {apLangBonusClassId} from '../../functions/learning-content/src/gym-milestones.js';
import './knowledge-gym-design.css';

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
 const [pending,setPending]=useState<SavedAnswer[]>([]);
 const [area,setArea]=useState('all');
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
 if(saved.draft&&saved.attempts.some(a=>a.id===saved.draft?.requestId))saved.draft=undefined;latest.current=saved;setState(saved);setBank(r.items);setReady(true);}}).catch(e=>{if(live)setError(String(e.message||e));});return()=>{live=false;};},[key,classId,student]);
 useEffect(()=>{if(!open)return;const el=dialog.current!,overflow=document.body.style.overflow;el.showModal();document.body.style.overflow='hidden';return()=>{if(el.open)el.close();document.body.style.overflow=overflow;};},[open]);
 useEffect(()=>{if(!open)return;const started=Date.now();const tick=()=>setElapsed(Math.floor((Date.now()-started)/60000));tick();const timer=setInterval(tick,15000);return()=>clearInterval(timer);},[open]);
 useEffect(()=>{if(input.current){input.current.style.height='auto';input.current.style.height=Math.max(82,input.current.scrollHeight)+'px';}},[draft?.answer,open]);
 useEffect(()=>()=>{void audio.current?.close().catch(()=>{});audio.current=null;},[]);
 function save(next:PilotState){latest.current=next;setState(next);const write=writes.current.catch(()=>{}).then(async()=>{await db.app_metadata.put({key,value:JSON.stringify(next)});});writes.current=write;return write.catch(e=>{setSaveError(true);setError('Could not save your draft on this device. Keep it open and retry saving. '+String(e.message||e));throw e;});}
 function nextQuestion(current=latest.current,exclude=recent,focus=area){const choice=choosePilot(focus==='all'?bank:bank.filter(i=>gymArea(i)===focus),current,new Date(),exclude);setReason(choice?.reason||'Practice is up to date');void save({...current,draft:choice?{itemId:choice.item.id,answer:'',supported:false,requestId:crypto.randomUUID()}:undefined}).catch(()=>{});}
 function launch(){
  if(student&&window.AudioContext){
   try{
    audio.current??=new AudioContext();
    void audio.current.resume().catch(()=>{});
   }catch{/* Training can start without sound. */}
  }
  setMilestone(undefined);
  setError('');setOpen(true);setProgress(false);setRecent([]);const current=latest.current;const currentItem=bank.find(i=>i.id===current.draft?.itemId);const untouchedStart=!Object.keys(current.parkedDrafts||{}).length&&current.draft&&!current.draft.answer.trim()&&!current.draft.supported&&!current.draft.feedback&&!current.draft.responseKey&&!current.attempts.length&&!Object.keys(current.cards).length&&!Object.keys(current.evidence||{}).length;if(untouchedStart){nextQuestion(current,[],area);return;}if(current.draft&&(area==='all'||(currentItem&&gymArea(currentItem)===area)))return;const parked={...current.parkedDrafts};if(current.draft&&currentItem)parked[gymArea(currentItem)]=current.draft;const resume=parked[area];delete parked[area];const next={...current,parkedDrafts:parked,draft:resume};if(resume)void save(next).catch(()=>{});else nextQuestion(next,[],area);}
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
 const progressView=<section className="kg-progress" aria-label="Progress"><h2>{student?'Your progress':'Small things, becoming familiar.'}</h2>{student&&<GymMilestoneProgress completed={completedCount} apLangBonus={apLangBonus}/>}<p>{student?'Completed reviews sync to your account.':'Teacher practice is saved on this device.'} Independent success and review timing are separate: a skill stays in your deck after a milestone.</p><p>{tracks.filter(i=>state.cards[i.track]).length} of {tracks.length} tracks explored · recent responses below</p>{gymAreas.map(group=><details key={group.id}><summary><strong>{group.title}</strong> · {tracks.filter(i=>gymArea(i)===group.id&&pilotEvidence(state,i.track).days>0).length} / {tracks.filter(i=>gymArea(i)===group.id).length} with independent success</summary><div className="kg-design-map">{tracks.filter(i=>gymArea(i)===group.id).map(i=>{const e=pilotEvidence(state,i.track);return <article key={i.track}><strong>{i.skill}</strong><p>{e.status}{e.milestone?' · three-day milestone earned':''}</p><small>{e.days}{e.days>=4?'+':''} independent days · {e.variants}{e.variants>=6?'+':''} examples</small><small>{e.card?`${e.card.due<=new Date()?'Ready to revisit':'Next review'} · ${e.card.due.toLocaleString()}`:'New practice'}</small></article>;})}</div></details>)}<details><summary>Review my recent responses</summary>{state.attempts.length===0?<p>Your first attempt will appear here.</p>:state.attempts.slice().reverse().map(a=><article key={a.id}><h4>{bank.find(i=>i.id===a.itemId)?.skill} · {new Date(a.at).toLocaleString()}</h4><p>{a.answer}</p><p>{a.feedback.feedback}</p><small>{a.assessor==='ai'?'AI provisional judgment':'Teacher self-review'} · {a.supported?'supported / revised':'without in-app help'} · {a.rating===0?'schedule unchanged':`retrieval rating ${a.rating}`}</small></article>)}</details><p>These are practice milestones, not grades or proof of whole-standard mastery.</p></section>;
 return <>
 <section className="kg-training-home" aria-label="Knowledge Gym training"><div className="kg-training-hero"><img src={import.meta.env.BASE_URL+'images/knowledge-gym/brain-day.webp'} width="280" height="280" alt="A cheerful pink brain in a sweatband lifting a barbell"/><div><p className="gym-eyebrow">A little practice. Lasting strength.</p><h2>Don’t skip brain day.</h2><p>Build your skills, then bring them back. As recall gets stronger, reviews move farther apart.</p><button className="kg-train-button" disabled={!ready} onClick={launch}>Train Now</button><p className="kg-training-caption">{area==='all'?'A balanced workout across your seven areas':gymAreas.find(g=>g.id===area)?.title} · about ten minutes</p><button className="kg-growth-link" disabled={!ready} aria-expanded={progress&&!open} onClick={()=>setProgress(!progress)}>{progress?'Hide progress':'Progress'}</button></div></div>
 {!open&&progress&&progressView}
 <fieldset className="kg-area-picker"><legend>Choose a focus for today, if you like.</legend><p>Due reviews come first. New practice rotates across areas unless you choose one.</p><button type="button" aria-pressed={area==='all'} onClick={()=>setArea('all')}>All areas · mix my workout</button><div className="kg-area-grid">{gymAreas.map((g,index)=><button type="button" key={g.id} aria-pressed={area===g.id} onClick={()=>setArea(g.id)}><span className="kg-area-number">0{index+1}</span><strong>{g.title}</strong><small>{g.description}</small></button>)}</div></fieldset>
 <p className="gym-muted">{student?'Completed training and review schedules sync to your account; unfinished drafts stay on this device.':'Teacher preview: answers and review schedules stay on this device, separately from student work.'} Feedback is provisional. Flashcards and their histories are preserved.</p></section>
 {!open&&student&&pending.length>0&&<details className="gym-card"><summary>Saved answers & feedback · {pending.length}</summary><p>These answers are preserved. Viewing recovered feedback does not change your review schedule.</p>{pending.map(p=><article key={p.responseKey||p.requestId}><h3>{bank.find(i=>i.id===p.itemId)?.skill||'Saved answer'}</h3><small>{new Date(p.at).toLocaleString()}{p.recovered?' · Feedback recovered':''}</small><p>{p.answer}</p><p>{p.feedback?.feedback||'Feedback has not been saved yet. Your original answer is safe.'}</p>{p.feedback?.needsReview&&<p>Teacher review needed · schedule unchanged</p>}</article>)}</details>}
 {!open&&error&&<p role="alert">{error}</p>}
 {createPortal(<dialog ref={dialog} className="kg-design-dialog" aria-label={student?"Knowledge Gym training":"Knowledge Gym teacher pilot"} onClose={()=>setOpen(false)} onCancel={e=>{if(busy)e.preventDefault();else setOpen(false);}}><div className="kg-design-toolbar"><span>{student?'Training':'Teacher preview'} · {elapsed>=10?'Ten minutes reached — finish whenever you like':'A quiet ten minutes'}</span><div><button disabled={busy} onClick={()=>{setMilestone(undefined);setProgress(!progress);}}>{progress?'Return to practice':'Progress'}</button> <button disabled={busy} onClick={()=>{dialog.current?.close();setOpen(false);}}>{student?'Finish training':'Close preview'}</button></div></div><div id="kg-design"><header className="kg-top"><span className="kg-wordmark">Knowledge</span><span className="kg-mode">Gym</span></header>{error&&<p role="alert">{error} {saveError&&<button onClick={()=>void save(latest.current).then(()=>{setError('');setSaveError(false);}).catch(()=>{})}>Retry saving</button>}</p>}
 {progress&&open?progressView:milestone&&open?<GymMilestoneCelebration milestone={milestone} apLangBonus={apLangBonus} onContinue={continueTraining}/>:<div className="kg-center" ref={practice} tabIndex={-1}><div className="kg-composition">{item&&draft?<section aria-label="Practice question"><p className="kg-label">{reason}</p>{item.source&&<><p className="kg-credit">{item.source.context}</p><blockquote cite={item.source.url}>“{item.source.text}”</blockquote><p className="kg-credit"><a href={item.source.url} target="_blank" rel="noreferrer">{item.source.label}</a> · excerpt</p></>}<h2>{item.prompt}</h2><p className="kg-instruction">{item.kind==='vocabulary'?'A sentence is enough.':item.kind==='writing'?'Follow the task; a short answer is enough.':'Two or three sentences are enough.'}</p>
 {!draft.feedback?<><label className="kg-sr" htmlFor="kg-design-answer">Your answer</label><textarea ref={input} id="kg-design-answer" rows={2} maxLength={1600} value={draft.answer} disabled={busy} onChange={e=>edit(e.target.value)} onKeyDown={e=>{if(e.key!=='Enter'||e.shiftKey||e.nativeEvent.isComposing||e.nativeEvent.keyCode===229)return;e.preventDefault();if(!e.repeat&&!busy)void assess();}} aria-describedby="kg-answer-shortcut" placeholder="Your thought…"/><p id="kg-answer-shortcut" className="kg-note">Return to submit · Shift+Return for a new line</p><div className="kg-actions"><button disabled={busy||!draft.answer.trim()} onClick={()=>void assess()}>{busy?'Reading your answer…':'Get feedback'}</button><button disabled={busy} className="kg-secondary" onClick={()=>void showHint()}>A small hint</button></div>{draft.supported&&<p className="kg-note">{item.hint} · Supported practice</p>}{!student&&<details onToggle={e=>{if(e.currentTarget.open&&!latest.current.draft?.supported)void save({...latest.current,draft:{...latest.current.draft!,supported:true}}).catch(()=>{});}}><summary>Teacher self-review</summary><p>{item.anchor}</p><p>Use this if feedback is unavailable or you want to test the scheduler manually. Self-review does not count as independent AI evidence.</p><button disabled={busy||!draft.answer.trim()} onClick={()=>void save({...state,draft:{...draft,supported:true,assessor:'teacher',feedback:{verdict:'demonstrated',feedback:'Teacher self-review: compare your response with the guidance above.',criteria:[]}}}).catch(()=>{})}>Use self-review</button></details>}</>:<section aria-label="Response feedback"><p className="kg-own">{draft.answer}</p><p className="kg-model">{draft.feedback.feedback}</p><p className="kg-note">{draft.assessor==='ai'?'Provisional AI feedback':'Teacher self-review'} · {draft.feedback.verdict.replaceAll('-',' ')}</p><details><summary>Compare with guidance</summary><p>{item.anchor||item.hint}</p>{draft.feedback.criteria.map((c,i)=><p key={i}>{item.criteria[i]} — {c.result}{c.evidence?`: “${c.evidence}”`:''}</p>)}</details>{!student&&<button disabled={busy} className="kg-secondary" onClick={()=>void save({...state,draft:{...draft,assessor:'teacher',feedback:{...draft.feedback!,verdict:'demonstrated',feedback:'Teacher override: the response meets the task criteria.'}}}).catch(()=>{})}>Teacher: this answer meets the criteria</button>}<p className="kg-note">How did the original retrieval feel? Supported work receives at most Hard. Uncertain feedback leaves the schedule unchanged.</p><div className="kg-actions">{(draft.feedback.verdict==='uncertain'?[[2,'Save for review']]:[[1,'Again'],[2,'Hard'],[3,'Good'],[4,'Easy']]).map(([n,label])=><button key={n} disabled={busy} onClick={()=>void rate(Number(n))}>{label}</button>)}</div><button disabled={busy} className="kg-secondary" onClick={()=>void save({...state,draft:{...draft,responseKey:undefined,feedback:undefined,supported:true,requestId:crypto.randomUUID()}}).catch(()=>{})}>Revise with this feedback</button></section>}
 <p className="kg-note">{gymAreas.find(g=>g.id===gymArea(item))?.title} → {item.skill}</p></section>:<section><h2>A good place to pause.</h2><p>Your selected practice is up to date. These skills stay in your deck and return when due. Choose another area from the home screen, or come back later.</p><button onClick={()=>nextQuestion(latest.current,[])}>Check for due practice</button><button onClick={()=>setProgress(true)}>See my progress</button></section>}</div></div>}<footer className="kg-footer">Your practice, your pace</footer></div></dialog>,document.body)}
 </>;
}
