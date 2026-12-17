import {MARK_MOTION_ID} from '../../../functions/learning-content/src/cinematic-stage.js';
import {periodCount,formatTrackingDeadline} from '../../../functions/learning-content/src/english-corner-model.js';
import {modes,assistanceModes,type IndependentControls} from './independent-controls';
import EncounterControls from './EncounterControls';
import {readEncounters} from './encounters';
import {lazy,Suspense} from 'react';
import type {EpisodeSelection} from '../vocabulary/EpisodeWord';
const EpisodeWord=lazy(()=>import('../vocabulary/EpisodeWord'));
import {ChineseReading,type ChineseSupport} from './ChineseReading';
import './chinese-reading.css';
import StoryInterlude from './StoryInterlude';
import {storyInterludeCursors} from '@/services/story-interludes';
import TaxiCutscene from './TaxiCutscene';
import {taxiCutsceneCursors,taxiWording} from '@/services/magical-taxi';
import StoryKeepsake from './StoryKeepsake';
import SimulationScorecard,{simulationResult,type SimulationResult} from './SimulationScorecard';
import StoryAtmosphere from './StoryAtmosphere';
import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {advanceStory,replayStory,initialStoryState,settleStory,validatePackage,quizScore,type StoryPackage,type StoryState} from '../../../functions/learning-content/src/story-engine.js';
import './story-player.css';
import StoryStage from './StoryStage';
import {playSceneMotion} from './scene-motion';
import {GameFullscreenButton} from '../GameFullscreenButton';
import StoryPanel from './StoryPanel';
export interface StoryWriting {question:number;text:string;submitted:boolean;revision:number}
export interface StoryProgress {writing?:StoryWriting;choicePauseUntil?:number;steps:(string|null)[];quizzes:number[][];seed:number}
export default function StoryPlayer({pack,mediaUrls,initial,onProgress,onReplay,debug=false,studentName,endContent,cinema=false,notebook,openNotebook=false,tools,status,englishCorner,vocabulary,independent}:{independent?:IndependentControls;vocabulary?:{owner:string;slug:string};pack:StoryPackage & {chinese?:ChineseSupport};mediaUrls?:Record<string,string>;initial?:StoryProgress;onProgress?:(p:StoryProgress,state?:StoryState)=>void;onReplay?:()=>void;debug?:boolean;studentName?:string;endContent?:ReactNode;cinema?:boolean;notebook?:ReactNode;openNotebook?:boolean;tools?:ReactNode;status?:string;englishCorner?:{minSentences?:number;dueDate?:string;deadline?:string;status:string;reason:string}}){
 const [selectedWord,inspectWord]=useState<EpisodeSelection|null>(null);
 const chinese=pack.profile==='chinese'?pack.chinese:undefined;
 const [classEncounters,setClassEncounters]=useState(readEncounters),[encounter,setEncounter]=useState(0),[autoVoice,setAutoVoice]=useState(false),[voiceError,setVoiceError]=useState('');
 const encounters=independent?.encounters??classEncounters,setEncounters=independent?.onEncounters??setClassEncounters;
 const [lineHelp,setLineHelp]=useState({cursor:-1,pinyin:false,gloss:false,translation:false,characters:false,hidden:false});
 const [lineSaved,setLineSaved]=useState(-1),[narrationPaused,setNarrationPaused]=useState(false);
 const encounterNext=useRef<()=>void>(()=>{});
 const activeSupport=encounters.items[Math.min(encounter,encounters.count-1)];
 useEffect(()=>{if(independent)return;try{localStorage.setItem('lif-chinese-encounters-v1',JSON.stringify(encounters));}catch{/* Optional storage. */}},[encounters]);
 const voice=useRef<HTMLAudioElement|null>(null);
 const voiceGeneration=useRef(0);
 const [introDone,setIntroDone]=useState(!chinese?.intro||!!initial?.steps.length||!!(independent&&initial)),[introPlaying,setIntroPlaying]=useState(false);
 const introVideo=useRef<HTMLVideoElement>(null);
 const audioRun=useRef<AbortController|null>(null),voiceUrl=useRef(''),paused=useRef(false);
 const releaseVoice=()=>{voiceGeneration.current++;audioRun.current?.abort();audioRun.current=null;if(voice.current){voice.current.onplay=null;voice.current.onended=null;voice.current.onerror=null;voice.current.pause();voice.current=null;}if(voiceUrl.current){URL.revokeObjectURL(voiceUrl.current);voiceUrl.current='';}};
 const stopVoice=()=>{releaseVoice();setSpeaking(false);};
 useEffect(()=>()=>releaseVoice(),[]);
 const playVoice=async(text:string,actor='I',rate=encounters.rate,allowAdvance=true)=>{
  stopVoice();introVideo.current?.pause();setVoiceError('');const path=chinese?.audio[actor+'|'+text];if(!path){setVoiceError('No recording for this line. Reading controls remain available.');return;}
  const token=voiceGeneration.current,controller=new AbortController();audioRun.current=controller;
  let src=/^(data:audio\/|https?:\/\/|blob:)/.test(path)?path:import.meta.env.BASE_URL+path;
  if(independent){try{const blob=await independent.audio(path,controller.signal);if(controller.signal.aborted||token!==voiceGeneration.current)return;src=URL.createObjectURL(blob);voiceUrl.current=src;}catch{if(!controller.signal.aborted)setVoiceError('Recording unavailable. Reveal the line or continue.');return;}}
  const a=new Audio(src);voice.current=a;a.playbackRate=rate;
  a.onplay=()=>{if(token===voiceGeneration.current)setSpeaking(actor!=='I'&&!chinese?.recordedLines?.includes(text));};
  a.onended=()=>{if(token===voiceGeneration.current){setSpeaking(false);if(autoVoice&&allowAdvance)encounterNext.current();}};
  a.onerror=()=>{if(token===voiceGeneration.current){setSpeaking(false);setVoiceError('Audio unavailable. You can keep reading and try replay.');}};
  void a.play().catch(()=>{if(token===voiceGeneration.current){setSpeaking(false);setVoiceError('Tap Listen to play the Mandarin audio.');}});
 };
 const help=(key:'characters'|'gloss'|'pinyin'|'translation'|'hidden')=>lineHelp.cursor===state?.cursor&&lineHelp[key];
 const dialogueVisible=()=>!help('hidden')&&(activeSupport.characters||activeSupport.pinyin||activeSupport.gloss||help('characters')||help('pinyin')||help('gloss'));
 const toggleHelp=(key:'characters'|'gloss'|'pinyin'|'translation'|'hidden')=>{stopVoice();setAutoVoice(false);if(key==='hidden'){const visible=dialogueVisible();setLineHelp({cursor:state.cursor,hidden:visible,characters:!visible,pinyin:false,gloss:false,translation:false});return;}setLineHelp(prev=>({...{characters:false,pinyin:false,gloss:false,translation:false,hidden:false},...(prev.cursor===state.cursor?prev:{}),cursor:state.cursor,hidden:false,[key]:!help(key)}));};
 const renderLine=(text:string,interactive=false)=>chinese?<ChineseReading text={text} line={chinese.lines[text]} key={text+encounter} characters={current?.type==='choice'?(independent?true:encounters.items[0].characters):!help('hidden')&&(help('characters')||activeSupport.characters)} pinyin={!help('hidden')&&(help('pinyin')||(current?.type==='choice'?encounters.items[0].pinyin:activeSupport.pinyin))} gloss={!help('hidden')&&(help('gloss')||(current?.type==='choice'?encounters.items[0].gloss:activeSupport.gloss))} support={independent&&interactive&&independent.assistance!=='full'?(g)=>{const a=independent.support(g);return {pinyin:help('pinyin')||a.pinyin,gloss:help('gloss')||a.gloss}}:undefined} interactive={interactive} onWord={interactive&&vocabulary&&current?.type==='say'?(chunk,index)=>{paused.current=true;stopVoice();setAutoVoice(false);const line=independent?.edition.lines[state.cursor];inspectWord({location:line?.expressions[index]?[independent!.edition.edition,line.id,line.expressions[index]].join('.'):undefined,phrase:{text:chunk.chinese.replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu,'') || chunk.chinese,pinyin:chunk.pinyin.replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu,''),gloss:chunk.gloss},text,translation:chinese.lines[text]?.english||'',lineId:String(state.cursor),audio:chinese.audio[current.actor+'|'+text]});}:undefined}/>:taxiWording(text);
 const displayPack=useMemo(()=>({...pack,assets:{...pack.assets,characters:Object.fromEntries(Object.entries(pack.assets.characters).map(([id,actor])=>[id,{...actor,name:taxiWording(actor.name)}]))}}),[pack]);
 const [previousSimulation,setPreviousSimulation]=useState<SimulationResult|null>(null);
 const compiled=useMemo(()=>validatePackage(pack),[pack]);const story=compiled.story;
 const [contextRead,setContextRead]=useState(false);
 const [accepted,setAccepted]=useState(!!initial?.steps.length||!!(independent&&initial)),[progress,setProgress]=useState<StoryProgress>(initial||{steps:[],quizzes:[],seed:1});
 const [state,setState]=useState<StoryState>(()=>{if(!story)return null as any;let s=settleStory(story,initialStoryState(story,initial?.seed||1));for(const step of initial?.steps.slice(0,independent?.position??initial.steps.length)||[])s=advanceStory(story,s,step);
  // A saved reader step owns the committed furniture pose. Starting a fresh
  // transition here would visibly rewind the chair each time a reader reopens it.
  if(initial?.steps.length&&s.cues?.some(c=>c.type==='chair'||c.type==='container'||c.type==='animal'))return {...s,cues:s.cues.filter(c=>c.type!=='chair'&&c.type!=='container'&&c.type!=='animal')};
  return s;});
 const [viewStep,setViewStep]=useState(independent?.position??initial?.steps.length??0);
 const [answers,setAnswers]=useState<number[]>([-1,-1,-1,-1]),[showHistory,setShowHistory]=useState(false),[busy,setBusy]=useState(false),[music,setMusic]=useState(false),[jump,setJump]=useState('');
 const [reduced,setReduced]=useState(!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),[speaking,setSpeaking]=useState(false),[responses,setResponses]=useState<Record<string,string>>({});
 const [panel,setPanel]=useState<'History'|'Notebook'|'Episode menu'|null>(openNotebook&&notebook?'Notebook':null),[motionPaused,setMotionPaused]=useState(false);
 const choicePause=useRef(initial?.choicePauseUntil||0),[pauseTick,setPauseTick]=useState(0);
 useEffect(()=>{const left=choicePause.current-Date.now();if(left>0){const t=setTimeout(()=>setPauseTick(v=>v+1),left);return()=>clearTimeout(t);}},[pauseTick,progress.choicePauseUntil]);
 const choiceBlocked=choicePause.current>Date.now();
 const motion=useRef<AbortController|null>(null);
 const generation=useRef(0),animationRoot=useRef<HTMLDivElement|null>(null);
 useEffect(()=>{const m=window.matchMedia?.('(prefers-reduced-motion: reduce)');if(!m)return;const change=()=>setReduced(m.matches);m.addEventListener?.('change',change);return()=>m.removeEventListener?.('change',change);},[]);
 useEffect(()=>{if(chinese)return;const n=story?.nodes[state?.cursor];setSpeaking(accepted&&n?.type==='say'&&n.actor!=='I');const t=setTimeout(()=>setSpeaking(false),Math.min(7000,Math.max(1600,(n?.text?.length||0)*40)));return()=>clearTimeout(t);},[state?.cursor,accepted,story]);
 const lock=useRef(false),root=useRef<HTMLDivElement>(null),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),audio=useRef<HTMLAudioElement>(null);
 useEffect(()=>()=>{generation.current++;motion.current?.abort();clearTimeout(timer.current);animationRoot.current?.getAnimations?.({subtree:true}).forEach(a=>a.cancel());},[]);
 useEffect(()=>{if(!accepted||initial?.steps.length||!root.current)return;const controller=new AbortController();motion.current=controller;void playSceneMotion(root.current,state?.cues||[],story?.nodes[state?.cursor],reduced,setResponses,controller.signal);return()=>controller.abort();
 // Opening only; later cues are dispatched by advance, and saved motion is not replayed.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[accepted]);
 useEffect(()=>{if(reduced||motionPaused){motion.current?.abort();setResponses({});animationRoot.current?.getAnimations?.({subtree:true}).forEach(a=>{if(reduced||a.id!==MARK_MOTION_ID)a.cancel();});}},[reduced,motionPaused]);
 const simulation=story?simulationResult(pack,story,state):null;
 const current=story?.nodes[state?.cursor],score=progress.quizzes.length?quizScore(pack.quiz,progress.quizzes.at(-1)!):null,passed=pack.assessmentMode==='none'||score!==null&&score>=75;
 const taxiCursors=useMemo(()=>pack.template&&pack.taxiClips!==true?{}:taxiCutsceneCursors(story),[story,pack.template,pack.taxiClips]);
 const interludeCursors=useMemo(()=>storyInterludeCursors(story,mediaUrls),[story,mediaUrls]);
 const interlude=accepted&&!state?.ended?interludeCursors[state?.cursor]:undefined;
 const taxiClip=accepted&&!state?.ended?taxiCursors[state?.cursor]:undefined;
 useEffect(()=>{if(taxiClip||interlude){motion.current?.abort();setResponses({});audio.current?.pause();setMusic(false);}},[taxiClip,interlude]);
 useEffect(()=>{
  if(!chinese||!accepted||!introDone||independent&&narrationPaused||(!autoVoice&&(!independent?.automaticallyRead||paused.current))||selectedWord||state.ended||panel||taxiClip||interlude||!['say','act'].includes(current?.type))return;
  if(activeSupport.audio&&chinese.audio[current.actor+'|'+current.text])playVoice(current.text,current.actor);
  else {if(independent&&activeSupport.audio){setVoiceError('No recording for this line. Show characters or continue.');setAutoVoice(false);return;}if(!autoVoice)return;if(activeSupport.audio)setVoiceError('No recording for this line; using the reading timer.');const t=setTimeout(()=>{if(!independent||!paused.current)encounterNext.current()},encounters.readingSeconds*1000);return()=>clearTimeout(t);}
  return()=>releaseVoice();
 // Each encounter owns its audio and timer; changes cancel the previous one.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[state?.cursor,accepted,introDone,autoVoice,encounter,encounters,panel,selectedWord,taxiClip,interlude,independent?.automaticallyRead]);
 useEffect(()=>{const hide=()=>{if(document.hidden){paused.current=true;stopVoice();setAutoVoice(false);introVideo.current?.pause();}};document.addEventListener('visibilitychange',hide);return()=>document.removeEventListener('visibilitychange',hide);},[]);
 const pauseNarration=()=>{if(!independent)return;if(!narrationPaused){paused.current=true;if(!voice.current)releaseVoice();voice.current?.pause();setSpeaking(false);setNarrationPaused(true);}else{paused.current=false;setNarrationPaused(false);if(voice.current&&!voice.current.ended)void voice.current.play().catch(()=>setVoiceError('Tap Listen to resume.'));else if(current?.type==='say')void playVoice(current.text,current.actor);}};
 const languageControls=chinese&&<EncounterControls value={encounters} current={encounter} automatic={autoVoice} error={voiceError} onChange={v=>{stopVoice();setEncounters(v);setEncounter(n=>Math.min(n,v.count-1));}} onAutomatic={()=>{paused.current=autoVoice;stopVoice();setAutoVoice(v=>!v);}} onStop={()=>{paused.current=true;stopVoice();setAutoVoice(false);}}/>;
 const save=(p:StoryProgress,next?:StoryState)=>{setProgress(p);if(independent)onProgress?.(p,next);else onProgress?.(p);};
 const cancel=()=>{stopVoice();generation.current++;motion.current?.abort();clearTimeout(timer.current);root.current?.getAnimations?.({subtree:true}).forEach(a=>a.cancel());setResponses({});lock.current=false;setBusy(false);};
 const replay=()=>{setEncounter(0);if(onReplay){onReplay();return;}if(onProgress)return;setPreviousSimulation(simulation);cancel();setState(settleStory(story,initialStoryState(story,progress.seed)));setProgress({steps:[],quizzes:[],seed:progress.seed});setAnswers([-1,-1,-1,-1]);setShowHistory(false);setPanel(null);root.current?.scrollIntoView?.({block:'start',behavior:'instant'});};
 const back=()=>{
  if(chinese&&encounter>0){stopVoice();setEncounter(n=>n-1);return;}
  setEncounter(0);
  const position=onProgress?viewStep:progress.steps.length;
  if(!story||!position||choicePause.current>Date.now())return;
  cancel();setSpeaking(false);setAnswers([-1,-1,-1,-1]);
  const p={...progress,steps:progress.steps.slice(0,position-1)};
  setState(replayStory(story,p.steps,p.seed));setViewStep(position-1);independent?.onPosition(position-1);
  if(!onProgress)save(p);
 };
 const history=<>{state.history.map((h,i)=>h.choice?<section className="story-history-choice" key={i} aria-label="Decision"><p><strong>{taxiWording(h.choice.prompt)}</strong></p><p><strong>What do I do?</strong></p><ol>{h.choice.options.map(o=><li key={o.id} className={o.id===h.choice!.selected?'story-history-picked':undefined}>{renderLine(o.text)}{o.id===h.choice!.selected&&<strong className="story-history-badge"> ✓ You chose</strong>}</li>)}</ol></section>:<p className="cinema-history-line" key={i}><strong>{h.actor==='I'?'I':displayPack.assets.characters[h.actor]?.name}</strong>{renderLine(h.text)}</p>)}</>;
 const animate=async(el:HTMLElement|null,frames:Keyframe[],duration=420)=>{if(reduced||motionPaused||!el?.animate)return;const animation=el.animate(frames,{duration,easing:'ease-in-out'});try{await animation.finished;}catch{/* Navigation cancels effects. */}};
 const reviewing=!!onProgress&&viewStep<progress.steps.length;
 const advance=async(option:string|null)=>{if(lock.current||state.ended||choicePause.current>Date.now())return;
  if(independent){setVoiceError('');if(!narrationPaused)paused.current=false;}
  if(chinese&&['say','act'].includes(current?.type)&&encounter<encounters.count-1){stopVoice();setEncounter(n=>n+1);return;}
  setEncounter(0);
  if(reviewing){
   if(option!==progress.steps[viewStep])return;
   cancel();setViewStep(viewStep+1);independent?.onPosition(viewStep+1);setState(replayStory(story,progress.steps.slice(0,viewStep+1),progress.seed));return;
  }stopVoice();motion.current?.abort();setResponses({});lock.current=true;setBusy(true);setSpeaking(false);const token=++generation.current;
  const next=advanceStory(story,state,option);
  if(current?.type==='choice'&&pack.profile==='english-corner')choicePause.current=Date.now()+2000;
  // Keep departing actors mounted until their exit is complete.
  for(const id of Object.keys(state.stage.actors)){if(!next.stage.actors[id])await animate(root.current?.querySelector(`[data-actor="${id}"]`)||null,[{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(65px)'}]);if(token!==generation.current)return;}
  setState(next);setViewStep(progress.steps.length+1);save({...progress,steps:[...progress.steps,option],...(pack.profile==='english-corner'?{choicePauseUntil:choicePause.current}:{})},next);
  await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
  if(token!==generation.current)return;
  const controller=new AbortController();motion.current=controller;
  const cues=(next.cues||[]).map(n=>({...n,entering:n.type==='show'&&!state.stage.actors[n.actor]}));
  if(root.current)void playSceneMotion(root.current,cues,story.nodes[next.cursor],reduced||motionPaused,setResponses,controller.signal);
  if(token!==generation.current)return;lock.current=false;setBusy(false);root.current?.querySelector<HTMLButtonElement>('[data-next]')?.focus();
 };
 encounterNext.current=()=>{void advance(null);};
 // Follow the current legal beat and panel state without retaining a stale callback.
 useEffect(()=>{
  if(!accepted||panel||selectedWord)return;
  const choose=(event:KeyboardEvent)=>{const target=event.target instanceof Element?event.target:null;
   if(independent&&event.key==='Escape'&&!document.querySelector('dialog[open]')){const open=root.current?.querySelectorAll<HTMLDetailsElement>('details[open]');if(open?.length){event.preventDefault();open[open.length-1].open=false;return;}}
   if(independent&&event.repeat){if(!target?.closest('input,textarea,select,[contenteditable="true"]'))event.preventDefault();return;}
   if(event.defaultPrevented||event.repeat||event.ctrlKey||event.metaKey||event.altKey||target?.closest(independent?'input,textarea,select,[contenteditable="true"],dialog,details[open]':'input,textarea,select,[contenteditable="true"],dialog,details')||root.current?.querySelector('.cinema-sound details[open]'))return;
   if(independent){
    if(document.querySelector('dialog[open]')||root.current?.querySelector('details[open]'))return;
    const k=event.key===' '?'Space':event.key.length===1?event.key.toLowerCase():event.key,keys=independent.keys;
    if(event.repeat){event.preventDefault();return;}
    if(k===keys.preferences){event.preventDefault();const settings=root.current?.querySelector<HTMLDetailsElement>('.episode-experience');if(settings)settings.open=true;return;}
    if(k===keys.exit){event.preventDefault();location.hash='/chinese';return;}
    if(k===keys.previous){event.preventDefault();back();return;}
    if(state.ended)return;
    if(current?.type==='choice'){
      const opts=Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[data-choice]:not(:disabled)')||[]),index=opts.indexOf(document.activeElement as HTMLButtonElement);
      if(k==='ArrowDown'||k==='ArrowUp'){event.preventDefault();opts[(index+(k==='ArrowDown'?1:-1)+opts.length)%opts.length]?.focus();return;}
      const mapped=independent.choiceKeys.indexOf(k);if(mapped>=0&&current.options[mapped]){event.preventDefault();void advance(current.options[mapped].id);return;}
    }
    if(current?.type==='say'){
     if(k===keys.next){event.preventDefault();void advance(null);return;}
     if(k===keys.replay||k===keys.play){setNarrationPaused(false);event.preventDefault();void playVoice(current.text,current.actor);return;}
     if(k===independent.pauseKey){event.preventDefault();pauseNarration();return;}
     if(k===keys.continuous){event.preventDefault();paused.current=autoVoice;stopVoice();setAutoVoice(v=>!v);return;}
     const action=k===keys.pinyin?'pinyin':k===keys.translation?'translation':k===keys.gloss?'gloss':k===keys.flow?'hidden':null;
     if(action){event.preventDefault();toggleHelp(action);return;}
     if(k==='b'){event.preventDefault();independent.saveLine(state.cursor);setLineSaved(state.cursor);return;}
     if(k===keys.words){event.preventDefault();root.current?.querySelector<HTMLButtonElement>('.story-dialogue button[aria-label^="Inspect"]')?.click();return;}
    }
   }
   if(event.key==='ArrowLeft'){event.preventDefault();back();return;}
   if(state?.ended)return;
   if(event.key==='ArrowRight'&&reviewing){event.preventDefault();void advance(progress.steps[viewStep]);return;}
   if(event.key==='ArrowRight'&&!taxiClip&&!interlude&&['say','act'].includes(current?.type)){event.preventDefault();void advance(null);return;}
   if(!cinema||current?.type!=='choice')return;
   const option=current.options[Number(event.key)-1];
   if(!/^[1-6]$/.test(event.key)||!option)return;
   event.preventDefault();void advance(option.id);
  };
  document.addEventListener('keydown',choose);return()=>document.removeEventListener('keydown',choose);
 });
 if(compiled.errors.length)return <div role="alert">{compiled.errors.map((e,i)=><p key={i}>Line {e.line}: {e.message}</p>)}</div>;
 const previewControls=debug&&<details><summary>Preview controls</summary><select aria-label="Jump to scene" value={jump} onChange={e=>setJump(e.target.value)}><option value="">Choose a label</option>{Object.keys(story.labels).map(l=><option key={l}>{l}</option>)}</select><button onClick={()=>{if(jump){cancel();setState(settleStory(story,{...initialStoryState(story,1),cursor:story.labels[jump],variables:state.variables}));setProgress({steps:[],quizzes:[],seed:1});}}}>Jump</button>{Object.entries(state.variables).map(([k,v])=><label key={k}>{k}<input type={typeof v==='boolean'?'checkbox':'number'} checked={typeof v==='boolean'?v:undefined} value={typeof v==='number'?v:undefined} onChange={e=>setState({...state,variables:{...state.variables,[k]:typeof v==='boolean'?e.target.checked:Number(e.target.value)}})}/></label>)}<button onClick={()=>{cancel();setState(settleStory(story,initialStoryState(story,1)));setProgress({steps:[],quizzes:[],seed:1});}}>Restart</button></details>;
 const musicControl=pack.assets.music&&<><audio ref={audio} src={pack.assets.music.src} loop/><button onClick={()=>{if(music)audio.current?.pause();else void audio.current?.play();setMusic(!music);}}>Music {music?'off':'on'}</button></>;
 const panelImage = pack.comicPanels?.[state?.cursor] && pack.assets.backgrounds[pack.comicPanels[state.cursor]];
 const introPath=(path:string)=>new URL(path,new URL(import.meta.env.BASE_URL,location.origin)).href;
 const toolbar=cinema&&<header className="cinema-toolbar">
  <a className="cinema-back" href={independent?'#/chinese':'#/game'} aria-label="Back to episodes">← <span>Episodes</span></a>
  <div className="cinema-title"><h1>{pack.title}</h1>{englishCorner?.minSentences&&<span>English Corner · {englishCorner.minSentences} sentences · due {formatTrackingDeadline(englishCorner.deadline,englishCorner.dueDate)}</span>}{status&&<span role="status" title={status}>{status}</span>}</div>
  <nav aria-label="Story controls">
   {notebook&&<button onClick={()=>setPanel('Notebook')}>Notebook</button>}
   {accepted&&!taxiClip&&!interlude&&<><button aria-label="Recall the conversation" onClick={()=>setPanel('History')}>History</button><button aria-label={motionPaused?'Resume scene motion':'Pause scene motion'} aria-pressed={motionPaused} onClick={()=>setMotionPaused(value=>!value)}>Motion <small>{motionPaused?'paused':'on'}</small></button><StoryAtmosphere compact root={root} preset={state.ended?'none':state.stage.ambience} ducked={speaking}>{musicControl}</StoryAtmosphere></>}
   {(tools||debug)&&<button onClick={()=>setPanel('Episode menu')} aria-label="Episode menu" title="Episode menu">•••</button>}
   <GameFullscreenButton/>
  </nav>
 </header>;
 const drawer=cinema&&panel&&<StoryPanel title={panel} onClose={()=>setPanel(null)}>{panel==='Notebook'?notebook:panel==='History'?<><p className="cinema-panel-hint">Your conversation so far.</p>{state.history.length?history:<p>The conversation will appear here as you play.</p>}</>:<>{status&&<p role="status">{status}</p>}{tools}{previewControls}</>}</StoryPanel>;
 if(!accepted)return <div className={cinema?'animated-story story-cinema cinema-intro':''}>{toolbar}<section className="story-disclaimer"><p className="cinema-intro-kicker">An interactive story</p>{englishCorner?.minSentences&&<p><strong>English Corner requirement:</strong> finish the episode and write at least {englishCorner.minSentences} sentences answering one final question. Due {formatTrackingDeadline(englishCorner.deadline,englishCorner.dueDate)}. Simple English is welcome.</p>}<h2>{pack.title}</h2><p>{pack.notice||'All characters are imaginative recreations of real or fictional people and may not represent their actual views or ideas. Only labelled source excerpts are authentic quotations.'}</p><button autoFocus={!!independent} onClick={()=>{setAccepted(true);if(!chinese?.intro)independent?.onEnter();}}>Accept</button></section>{drawer}</div>;
 if(chinese?.intro&&accepted&&!introDone)return <div className="animated-story mandarin-intro"><h2>{pack.title}</h2>{introPlaying&&!reduced?<video ref={introVideo} src={independent?.video||introPath(chinese.intro.video)} poster={independent?.poster||introPath(chinese.intro.poster)} controls autoPlay playsInline onEnded={()=>{setIntroDone(true);independent?.onEnter();}} onError={()=>{setIntroPlaying(false);setVoiceError('Video unavailable; listen to the line or continue.');}}/>:<img src={independent?.poster||introPath(chinese.intro.poster)} alt={pack.description}/>}<p>{renderLine(chinese.intro.line)}</p>{voiceError&&<p role="status">{voiceError}</p>}{!reduced&&!introPlaying&&independent?.video!==''&&<button onClick={()=>{stopVoice();setIntroPlaying(true);}}>Play teaser</button>}<button onClick={()=>playVoice(chinese.intro!.line,chinese.intro!.actor)}>Listen to the line</button><button autoFocus={!!independent} onClick={()=>{stopVoice();setIntroDone(true);independent?.onEnter();}}>Continue to story →</button></div>;
 if(pack.context?.length===2&&!contextRead&&progress.steps.length===0)return <>{cinema&&panel&&toolbar}<StoryInterlude media={{kind:'crawl',title:pack.title,kicker:'Before the story',fullTextLabel:'Show full text',paragraphs:pack.context,seconds:24}} reduced={reduced} onContinue={()=>setContextRead(true)}/>{drawer}</>;
 if(interlude)return <div className={`animated-story ${cinema?'story-cinema':''}`}>{toolbar}<StoryInterlude key={state.cursor} media={interlude} reduced={reduced} disabled={busy||choiceBlocked} onContinue={()=>void advance(null)}/>{drawer}</div>;
 if(taxiClip)return <div className={`animated-story taxi-playing ${cinema?'story-cinema':''}`}>{toolbar}<TaxiCutscene key={state.cursor} clip={taxiClip} disabled={busy||choiceBlocked} onContinue={()=>void advance(null)}/>{drawer}</div>;
 const lastLine=state.history.at(-1),choiceContext=current.type==='choice'&&lastLine&&lastLine.text.length<=220?lastLine:null;
 return <div className={`animated-story ${pack.format===2?'story-modern':''} ${cinema?'story-cinema':''} ${state.ended?'story-ended':''} ${independent?'story-independent':''}`} ref={el=>{root.current=el;if(el)animationRoot.current=el;}}>
  {toolbar}
  {independent?<details className="episode-experience" onToggle={ev=>{if(ev.currentTarget.open){paused.current=true;stopVoice();setAutoVoice(false);}}}><summary>{independent.mode} · Viewing options</summary>
   <label>Experience <select aria-label="Experience" value={independent.mode} onChange={e=>{stopVoice();setLineHelp({cursor:-1,pinyin:false,gloss:false,translation:false,characters:false,hidden:false});setEncounter(0);independent.onMode(e.target.value as typeof independent.mode)}}>{modes.map(m=><option key={m}>{m}</option>)}</select></label>
   <label>Word assistance <select aria-label="Word assistance" value={independent.assistance} onChange={e=>independent.onAssistance(e.target.value as typeof independent.assistance)}>{assistanceModes.map((m,i)=><option key={m} value={m}>{['Full support','Adaptive support','Gentle immersion','Independent'][i]}</option>)}</select></label>
   <label><input type="checkbox" checked={independent.automaticallyRead} onChange={e=>independent.onRead(e.target.checked)}/> Play each line on arrival</label>
   <button onClick={pauseNarration}>{narrationPaused?'Resume narration':'Pause narration'}</button>{languageControls}</details>:languageControls}
  {!cinema&&previewControls}
  <div className="story-content">
  <div className="story-stage-shell">{panelImage ? <img className="story-comic-panel" src={panelImage.src} alt={panelImage.name}/> : <StoryStage pack={displayPack} state={state} current={current} speaking={speaking&&!state.ended} reduced={reduced} responses={responses} motionPaused={cinema?motionPaused:undefined} onMotionPause={cinema?setMotionPaused:undefined} hideMotionControl={cinema}/>}</div>
  {!cinema&&!state.ended&&<StoryAtmosphere root={root} preset={state.stage.ambience} ducked={speaking}/>}
  {pack.keepsake&&Object.hasOwn(story.labels,pack.keepsake.revealAt)&&state.cursor>=story.labels[pack.keepsake.revealAt]&&<StoryKeepsake pack={pack} story={story} progress={progress}/>}
  {simulation&&state.ended&&<SimulationScorecard result={simulation} previous={previousSimulation} complete={state.ended}/>}
  {simulation&&!state.ended&&<div className="story-meters" aria-label="Simulation score so far"><strong>Decision total: {simulation.total}/{simulation.maximum}</strong>{simulation.categories.map(c=><span key={c.variable}>{c.label}: {c.value}/{c.maximum}</span>)}</div>}
  {!simulation&&<div className="story-meters">{Object.entries(story.variables).filter(([,v]:any)=>v.visible).map(([k])=><span key={k}>{k}: {String(state.variables[k])}</span>)}</div>}
  {selectedWord&&vocabulary&&<Suspense fallback={null}><EpisodeWord owner={vocabulary.owner} slug={vocabulary.slug} title={pack.title} selection={selectedWord} close={()=>inspectWord(null)}/></Suspense>}
  <section className={`story-dialogue ${current?.type==='choice'?'story-choice-dialogue':''}`} aria-live="polite">{cinema&&choiceContext&&<p className="cinema-choice-context"><strong>{choiceContext.actor==='I'?'My story':displayPack.assets.characters[choiceContext.actor]?.name}</strong><span>{renderLine(choiceContext.text)}</span></p>}{!state.ended&&current.type==='say'&&<><strong>{current.beat?'On the scene':current.actor==='I'?'My story':displayPack.assets.characters[current.actor].name}</strong><p>{renderLine(current.text,true)}</p>{independent&&voiceError&&<div role="status">{voiceError} <button onClick={()=>{setLineHelp({cursor:state.cursor,pinyin:false,gloss:false,characters:true,translation:false,hidden:false});setVoiceError('')}}>Show line</button></div>}{independent&&help('translation')&&!help('hidden')&&<p lang="en">{chinese?.lines[current.text]?.english}</p>}
   {independent&&<details key={state.cursor} className="episode-line-help" onToggle={ev=>{if(ev.currentTarget.open){paused.current=true;stopVoice();setAutoVoice(false);}}}><summary>Line help</summary><div>{(['characters','pinyin','gloss','translation','hidden'] as const).map((key,i)=><button key={key} aria-pressed={help(key)} onClick={()=>toggleHelp(key)}>{['Show characters','Show pinyin','Word meanings','Translation',dialogueVisible()?'Hide dialogue':'Show dialogue'][i]}</button>)}<button onClick={()=>void playVoice(current.text,current.actor,.75,false)}>Listen slowly</button><button onClick={()=>{independent.saveLine(state.cursor);setLineSaved(state.cursor)}}>{lineSaved===state.cursor?'Line saved':'Save this line'}</button><button disabled={!viewStep} onClick={back}>Previous line</button></div></details>}
   {chinese&&<button className="mandarin-listen" onClick={()=>playVoice(current.text,current.actor)}>Listen ↻</button>}<button data-next disabled={busy||choiceBlocked} onClick={()=>advance(null)}>{current.beat?'Continue →':'Next →'}</button></>}{!state.ended&&current.type==='act'&&<><strong>On the scene</strong><p>{renderLine(current.text,true)}</p>{chinese&&<button className="mandarin-listen" onClick={()=>playVoice(current.text,current.actor)}>Listen ↻</button>}<button data-next disabled={busy||choiceBlocked} onClick={()=>advance(null)}>{busy?'Action playing…':'Continue →'}</button></>}{!state.ended&&current.type==='choice'&&<><h2>What do I do?</h2>{reviewing&&<p>Reviewing your recorded choice. Press → or select it to continue.</p>}<div className="story-options" style={{gridTemplateColumns:cinema?`repeat(${current.options.length===4?2:Math.min(current.options.length,3)}, minmax(0, 1fr))`:undefined}}>{current.options.map((o:any,i:number)=><div className={chinese?'mandarin-option':undefined} style={chinese?undefined:{display:'contents'}} key={o.id}><button key={o.id} data-choice={o.id} disabled={busy||choiceBlocked||(reviewing&&o.id!==progress.steps[viewStep])} onClick={()=>advance(o.id)}>{cinema&&<kbd aria-hidden="true">{i+1}</kbd>}<span>{renderLine(o.text)}</span></button>{chinese&&<button className="mandarin-listen" aria-label={`Listen to choice ${i+1}`} onClick={()=>playVoice(o.text)}>Listen ↻</button>}</div>)}</div></>}
  {choiceBlocked&&<p role="status">Take a moment to read the response…</p>}
  {state.ended&&<>{(onReplay||!onProgress)&&<button onClick={replay}>Replay episode</button>}<h2>{pack.assessmentMode==='none'?'Story complete':passed?'Home again':'Four questions before we return'}</h2>{!independent&&pack.assessmentMode==='none'&&<p>Completed · no knowledge quiz</p>}{score!==null&&<p role="status">{score/25}/4 correct · {score}/100 · {passed?(pack.writing?(progress.writing?.submitted?'Quiz passed. Your paragraph is ready for teacher review.':'Quiz passed. Complete your paragraph below.'):'Complete. Your story choices are separate from this knowledge score.'):'Review the explanations, then try again.'}</p>}{!passed&&pack.quiz.map((q,i)=><fieldset key={i}><legend>{i+1}. {q.prompt}</legend>{q.options.map((o,j)=><label key={j}><input type="radio" name={'question-'+i} checked={answers[i]===j} onChange={()=>setAnswers(answers.map((v,k)=>k===i?j:v))}/>{o}</label>)}{score!==null&&<p>{q.explanation}</p>}</fieldset>)}{!passed&&<button disabled={answers.includes(-1)||choiceBlocked} onClick={()=>{if(lock.current||choicePause.current>Date.now())return;lock.current=true;save({...progress,quizzes:[...progress.quizzes,answers.slice()]});setAnswers([-1,-1,-1,-1]);timer.current=setTimeout(()=>{lock.current=false;},300);}}>Check answers</button>}</>}
  {state.ended&&(score!==null||pack.assessmentMode==='none')&&pack.writing&&<section className="story-writing" aria-label="Writing response">
   {englishCorner&&<aside className="rounded-lg border border-orange-300 bg-orange-50 p-3 text-gray-950"><p><strong>English Corner: at least {englishCorner.minSentences||'your assigned number of'} sentences</strong>{englishCorner.dueDate&&<> · Due {formatTrackingDeadline(englishCorner.deadline,englishCorner.dueDate)}</>}</p><p>{periodCount(progress.writing?.text)} periods counted. Your teacher will review your answer.</p><p role="status">{englishCorner.status} · {englishCorner.reason}</p></aside>}
   <div className="story-writing-heading"><h2>{progress.writing?.submitted?'Ready for teacher review':'Choose one question · write one paragraph'}</h2>{progress.writing?.submitted&&<button type="button" className="story-writing-edit" aria-label="Edit your answer" title="Edit your answer" onClick={()=>{if(!progress.writing)return;save({...progress,writing:{...progress.writing,submitted:false,revision:progress.writing.revision+1}});}}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m16 3 5 5-13 13H3v-5L16 3Z"/><path d="m14 5 5 5"/></svg></button>}</div>
   {progress.writing?.submitted?<><p><strong>{pack.title}</strong>{studentName&&<> · Student: {studentName}</>}</p>{score!==null&&<p>{score/25}/4 correct · {score}/100</p>}<p><strong>{pack.writing.prompts[progress.writing.question]}</strong></p><p style={{whiteSpace:'pre-wrap'}}>{progress.writing.text}</p><p role="status"><strong>Keep this tab open. Show your quiz score and paragraph to the English Corner teacher before closing it.</strong></p></>:<>
    <p>Answer one question in one paragraph in English. Include a specific episode detail and explain how it supports your answer.</p>
    <fieldset><legend>Choose your question</legend>{pack.writing.prompts.map((prompt,i)=><label key={i} style={{display:'block',marginBlock:12}}><input type="radio" name="writing-question" checked={progress.writing?.question===i} onChange={()=>save({...progress,writing:{question:i,text:progress.writing?.text||'',submitted:false,revision:(progress.writing?.revision||0)+1}})}/>{prompt}</label>)}</fieldset>
    <label>Your paragraph<textarea autoFocus rows={7} maxLength={4000} value={progress.writing?.text||''} disabled={!progress.writing} onChange={e=>save({...progress,writing:{...progress.writing!,text:e.target.value,revision:progress.writing!.revision+1}})} /></label>
    <button disabled={!progress.writing?.text.trim()||choiceBlocked} onClick={()=>{if(!progress.writing?.text.trim()||choicePause.current>Date.now())return;save({...progress,writing:{...progress.writing,submitted:true,revision:progress.writing.revision+1}});}}>Submit paragraph for teacher review</button>
   </>}
  </section>}
  </section>{state.ended&&endContent}</div>{!cinema&&<footer><button onClick={()=>setShowHistory(!showHistory)}>Recall the conversation</button>{musicControl}</footer>}
  {!cinema&&showHistory&&<aside aria-label="Conversation history">{history}</aside>}
  {drawer}
 </div>;
}
