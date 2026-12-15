import {useEffect,useMemo,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import StoryStage from '@/components/animated/StoryStage';
import {loadExcusePackage} from '@/components/animated/perfect-excuse.mjs';
import {CHAIR_PHASES,CHAIR_DEFAULTS,chairDuration} from '../../functions/learning-content/src/chair-motion.js';
import type {StoryPackage} from '../../functions/learning-content/src/story-engine.js';
import {chairActions,chairCommand,chairMoods,rehearseChair,type ChairTake} from '@/components/furniture/rehearse';
import '@/components/animated/story-player.css';
import './furniture-studio.css';

const names:Record<string,string>={Kevin:'Kevin',Mei:'Mei',Hepting:'Mr. Hepting',cycle:'Complete performance',sit:'Approach and sit',stand:'Stand and return the chair',hesitate:'Change your mind',lean:'Lean in and listen',auto:'Cast default',kevin:'Kevin',mei:'Mei',hepting:'Mr. Hepting',neutral:'Neutral',standard:'Interview chair',low:'Low reading chair',high:'Tall desk chair',legacy:'Earlier seated pose'};
const cast=['Kevin','Mei','Hepting'];
const dimensions={standard:CHAIR_DEFAULTS,low:{seatHeight:116,seatDepth:114,backHeight:139,pullDistance:60,deskHeight:232},high:{seatHeight:140,seatDepth:91,backHeight:150,pullDistance:54,deskHeight:251}};
function Select({title,value,options,change}:{title:string;value:string;options:readonly string[];change:(v:string)=>void}){
 return <label>{title}<select aria-label={title} value={value} onChange={e=>change(e.target.value)}>{options.map(v=><option key={v} value={v}>{names[v]||v[0].toUpperCase()+v.slice(1)}</option>)}</select></label>;
}
export default function FurnitureStudioPage(){
 const [pack,setPack]=useState<StoryPackage>(),[error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();const base=import.meta.env.BASE_URL;
  async function read(path:string){const r=await fetch(base+path,{signal:controller.signal});if(!r.ok)throw Error('The rehearsal set could not be opened.');return r;}
  loadExcusePackage({readJson:async p=>(await read(p)).json(),readText:async p=>(await read(p)).text(),imageUrl:p=>base+p},'the-interview')
   .then(p=>{if(!controller.signal.aborted)setPack(p);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);});return()=>controller.abort();
 },[]);
 return pack?<Workbench pack={pack}/>:<main className="furniture-studio" role="status">{error||'Opening the interview alcove…'}</main>;
}
function Workbench({pack}:{pack:StoryPackage}){
 const [settings,set]=useState<ChairTake>({actor:'Kevin',side:'left',action:'cycle',mood:'relaxed',profile:'auto'}),[variant,choose]=useState<keyof typeof dimensions>('standard');
 const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion:reduce)').matches);
 const [playing,play]=useState(!reduced),[ms,seek]=useState(0),[speed,rate]=useState(1),[overlay,inspect]=useState(false),[compare,setCompare]=useState('none'),[notice,sent]=useState('');
 const msRef=useRef(0);msRef.current=ms;
 useEffect(()=>{const q=matchMedia('(prefers-reduced-motion:reduce)'),onChange=()=>{setReduced(q.matches);if(q.matches)play(false);};q.addEventListener('change',onChange);return()=>q.removeEventListener('change',onChange);},[]);
 const room=useMemo(()=>{const result=structuredClone(pack),fixture=result.assets.backgrounds.interview.stage.objects.visitor_chair;
   Object.assign(fixture.furniture,dimensions[variant]);return result;},[pack,variant]);
 const take=useMemo(()=>rehearseChair(room,settings),[room,settings]);
 const second=useMemo(()=>compare==='none'?null:rehearseChair(room,{...settings,actor:compare==='legacy'?settings.actor:compare,profile:compare==='legacy'?settings.profile:'auto'},compare==='legacy'),[room,settings,compare]);
 const duration=chairDuration(settings.action),time=Math.min(ms,duration);
 const frame=CHAIR_PHASES.filter(([t])=>t*1000<=time).at(-1)?.[1];
 function scrub(t:number){play(false);seek(t);}
 function change<K extends keyof ChairTake>(k:K,value:ChairTake[K]){if(k==='actor'&&value===compare)setCompare(settings.actor);set(s=>({...s,[k]:value}));sent('');if(k==='action')scrub(0);}
 useEffect(()=>{if(!playing)return;let raf=0,last:number|undefined;
  const tick=(stamp:number)=>{if(!document.hidden&&last!==undefined){const next=Math.min(duration,msRef.current+(stamp-last)*speed);msRef.current=next;seek(next);if(next>=duration){play(false);return;}}last=stamp;raf=requestAnimationFrame(tick);};
  const reset=()=>{last=undefined;};document.addEventListener('visibilitychange',reset);raf=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',reset);};
 },[playing,duration,speed]);
 const draft=new URLSearchParams(location.hash.split('?')[1]).get('draft'),validDraft=draft&&/^[\da-f-]{36}$/i.test(draft)&&typeof BroadcastChannel==='function';
 function stage(t:typeof take){return <div className="furniture-monitor animated-story story-modern"><StoryStage pack={t.pack} state={t.state} current={t.current} reduced={reduced} motionPaused={!playing} chairOverlay={overlay} rehearsalMs={time} speaking={false} hideMotionControl/></div>;}
 return <main className="furniture-studio"><header><Link to={'/game/performance-studio'+(validDraft?'?draft='+draft:'')}>← Performance studio</Link><a href={import.meta.env.BASE_URL+'stories/shared/phase-five/phone-check/'}>Phone test</a></header>
 <div className="furniture-title"><h1>Chair rehearsal</h1><Link to="/game/the-interview">Play The Interview ↗</Link></div>
 <div className="furniture-layout"><section aria-label="Rehearsal monitor">
 {stage(take)}
 <div className="furniture-transport"><button onClick={()=>{if(time>=duration){seek(0);msRef.current=0;}play(!playing);}}>{playing?'Pause':time>=duration?'Replay':'Play'}</button>
 <label>Speed<select aria-label="Playback speed" value={speed} onChange={e=>rate(Number(e.target.value))}><option value="1">1×</option><option value="0.5">½×</option><option value="0.25">¼×</option></select></label>
 <output>{(time/1000).toFixed(2)} / {(duration/1000).toFixed(1)} s</output></div>
 <input className="furniture-scrub" aria-label="Pose time" type="range" min="0" max={duration} step="10" value={Math.round(time)} onChange={e=>scrub(Number(e.target.value))}/>
 {settings.action==='cycle'&&<div className="furniture-stops"><label>Pose<select aria-label="Jump to pose" value={frame} onChange={e=>scrub(1000*(CHAIR_PHASES.find(([,name])=>name===e.target.value)?.[0]||0))}>{CHAIR_PHASES.map(([,name])=><option key={name}>{name}</option>)}</select></label></div>}
 {second&&<figure>{stage(second)}<figcaption>{compare==='legacy'?'Earlier placement and seated pose':names[compare]+' · same time, cast performance'}</figcaption></figure>}
 </section><aside><h2>Cast and furniture</h2>
 <Select title="Performer" value={settings.actor} options={cast} change={v=>change('actor',v)}/><Select title="Furniture" value={variant} options={Object.keys(dimensions)} change={v=>choose(v as keyof typeof dimensions)}/>
 <Select title="Movement" value={settings.action} options={chairActions} change={v=>change('action',v as ChairTake['action'])}/><Select title="Sitting style" value={settings.mood} options={chairMoods} change={v=>change('mood',v as ChairTake['mood'])}/>
 <details><summary>Direction and inspection</summary><Select title="Approach from" value={settings.side} options={['left','right']} change={v=>change('side',v as ChairTake['side'])}/>
 <Select title="Movement personality" value={settings.profile} options={['auto','kevin','mei','hepting','neutral']} change={v=>change('profile',v)}/>
 <Select title="Compare at this time" value={compare} options={['none',...cast.filter(c=>c!==settings.actor),'legacy']} change={setCompare}/>
 <label className="furniture-check"><input type="checkbox" checked={overlay} onChange={e=>inspect(e.target.checked)}/> Show joints and contact targets</label>
 <code>{chairCommand(settings)}</code>
 {validDraft&&<button onClick={()=>{const ch=new BroadcastChannel('episode-rehearsal-'+draft);ch.postMessage({key:['chair','visitor_chair',settings.action,settings.mood,settings.side,settings.profile].join(':')});ch.close();sent('Ready to review on the selected storyboard line.');}}>Use movement in draft</button>}{notice&&<p role="status">{notice}</p>}
 </details></aside></div></main>;
}
