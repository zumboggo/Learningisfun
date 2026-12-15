import {useEffect,useMemo,useRef,useState} from 'react';
import StoryStage from './StoryStage';
import {advanceStory,compileStory,initialStoryState,settleStory,type StoryPackage,type StoryState} from '../../../functions/learning-content/src/story-engine.js';
import './conversation-rehearsal.css';

export type FilmPack=StoryPackage&{presentation?:{animationLabels?:string[]}};
type Shot={label:string;state:StoryState;node:any;seconds:number};
// Let the action finish and the eye settle before cutting.
const animalSeconds:Record<string,number>={notice:2.8,brace:4.1,dodge:3.05,settle:3.4,discard:3.55,lift:2.05,handle:2.8};
const readable=(node:any)=>node?.type==='say'||node?.type==='act';
const human=(s:string)=>s.replace(/[_-]/g,' ').replace(/^./,c=>c.toUpperCase());
export function rehearsalShots(pack:FilmPack,picks:Record<string,string>,allLines:boolean){
 const {story,errors}=compileStory(pack.script,pack.assets);
 if(!story||errors.length)return {shots:[] as Shot[],choices:[] as any[],error:errors[0]?.message||'Unable to load the rehearsal.'};
 const marked=new Map<number,string>();
 for(const label of pack.presentation?.animationLabels||[]){
  let i=story.labels[label];if(i===undefined)continue;
  while(i<story.nodes.length&&!readable(story.nodes[i])&&!['end','choice','goto','if','chance'].includes(story.nodes[i].type))i++;
  if(readable(story.nodes[i]))marked.set(i,label);
 }
 const shots:Shot[]=[],choices:any[]=[];
 let s=settleStory(story,initialStoryState(story,1));
 for(let i=0;!s.ended&&i<=story.nodes.length;i++){
  const node=story.nodes[s.cursor],label=marked.get(s.cursor);
  if(node.type==='choice'){
   choices.push(node);s=advanceStory(story,s,node.options.find((o:any)=>o.id===picks[node.id])?.id||node.options[0].id);continue;
  }
  if(readable(node)&&(allLines||label||!marked.size)){
   const action=s.cues?.findLast(c=>c.type==='container');
   const animal=s.cues?.findLast(c=>c.type==='animal');
   const seconds=animal?(animalSeconds[animal.action]??2.8):action?.action==='sip'?3.8:action?.action==='open'?3.4:2.8;
   shots.push({label:label||'Line '+(shots.length+1),node,state:s,seconds});
  }
  s=advanceStory(story,s,null);
 }
 return {shots,choices,error:''};
}

function profileStudy(pack:FilmPack):FilmPack|undefined {
 const opening=pack.script.split(/\r?\n/);
 const entrance=[];
 for(const line of opening){
  if(/^(?:\w+:|choice |end$)/.test(line.trim()))break;
  if(/^(?:scene|show|look) /.test(line.trim()))entrance.push(line.trim());
 }
 const ids=entrance.filter(line=>line.startsWith('show ')).map(line=>line.split(/\s+/)[1])
  .filter(id=>pack.assets.characters[id]?.rig&&pack.assets.characters[id]?.rig?.preset!=='cat-v1');
 if(ids.length<2)return;
 const [a,b]=ids;
 const actors={...pack.assets.characters};
 for(const [i,id] of [a,b].entries()){
  const actor=actors[id];
  actors[id]={...actor,rig:{...actor.rig!,performanceProfile:i?'deliberate':'quick-thinking'}};
 }
 const cues=[a,b].map(id=>'# acting '+id+' dry-amusement normal').join('\n');
 const shots=[['Together','medium-two '+a+' '+b],[a,'medium '+a],[b,'close '+b]];
 const script=['story 2',...entrance,...shots.flatMap(([label,shot])=>['label '+label,'camera '+shot+' cut',cues,'I: …']),'end'].join('\n');
 return {...pack,title:'One joke, two reactions',assets:{...pack.assets,characters:actors},script,presentation:{animationLabels:shots.map(([label])=>label)}};
}

// Project the actual animated sockets after transforms. Empty SVG anchors carry
// no paint, so clipping can be measured here while overlap is judged in the picture.
export function projectedLandmarks(stage:Element){
 const frame=stage.getBoundingClientRect();
 return Array.from(stage.querySelectorAll<SVGElement>('[data-film-anchor]')).flatMap(anchor=>{
  const b=anchor.getBoundingClientRect();
  if(!b.width||!b.height||anchor.closest('defs'))return [];
  const w=Math.max(0,Math.min(b.right,frame.right)-Math.max(b.left,frame.left));
  const h=Math.max(0,Math.min(b.bottom,frame.bottom)-Math.max(b.top,frame.top));
  return [{actor:anchor.closest('[data-actor]')?.getAttribute('data-actor')||'Set',feature:anchor.dataset.filmAnchor,w:Math.round(b.width),h:Math.round(b.height),visible:Math.round(100*w*h/(b.width*b.height))}];
 });
}

export default function ConversationRehearsal({pack,baseline,readerUrl,silent=false,comparisonLabel='Phase 5 baseline'}:{pack:FilmPack;baseline?:FilmPack;readerUrl?:string;silent?:boolean;comparisonLabel?:string}){
 const [profiles,showProfiles]=useState(()=>!silent&&new URLSearchParams(window.location.search).get('profiles')==='1');
 const study=useMemo(()=>profileStudy(pack),[pack]);
 const [allLines,setAllLines]=useState(false);
 const [picks,choose]=useState<Record<string,string>>({}),[earlier,compare]=useState(false);
 const [index,select]=useState(0),[ms,seek]=useState(0),[playing,play]=useState(false),[speed,rate]=useState(1),[captions,caption]=useState(false);
 const [reduced,motion]=useState(()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false);
 useEffect(()=>{const media=window.matchMedia?.('(prefers-reduced-motion: reduce)');if(!media)return;const reset=()=>{motion(media.matches);if(media.matches)play(false);};media.addEventListener('change',reset);return()=>media.removeEventListener('change',reset);},[]);
 const version=profiles&&study?study:earlier&&baseline?baseline:pack,film=useMemo(()=>rehearsalShots(version,picks,allLines),[version,picks,allLines]);
 const shot=film.shots[Math.min(index,film.shots.length-1)],duration=(shot?.seconds||0)*1000;
 const screen=useRef<HTMLElement>(null);
 const [landmarks,inspect]=useState<ReturnType<typeof projectedLandmarks>>();
 const clock=useRef(ms);
 function jump(i:number,at=0){inspect(undefined);select(Math.max(0,Math.min(i,film.shots.length-1)));clock.current=at;seek(at);}
 function scrub(t:number){inspect(undefined);play(false);clock.current=t;seek(t);}
 useEffect(()=>{
  if(!playing||!duration)return;
  let id=0,last=0,published=0;
  const step=(t:number)=>{
   if(last&&!document.hidden)clock.current=Math.min(duration,clock.current+Math.min(90,t-last)*speed);
   last=t;
   if(t-published>=33||clock.current>=duration){seek(clock.current);published=t;}
   if(clock.current>=duration){
    if(index===film.shots.length-1)play(false);else{clock.current=0;seek(0);select(index+1);}
    return;
   }
   id=requestAnimationFrame(step);
  };
  const visibility=()=>{last=0;};document.addEventListener('visibilitychange',visibility);id=requestAnimationFrame(step);
  return ()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',visibility);};
 },[playing,duration,speed,index,film.shots.length]);
 if(!shot)return <section role="alert">{film.error||'This rehearsal has no readable shots.'}</section>;
 const actor=shot.node.actor,words=shot.node.text;
 const toggle=()=>{inspect(undefined);if(!playing&&ms>=duration)jump(index===film.shots.length-1?0:index);play(!playing);};
 const picture=<div className="animated-story story-modern reel-picture"><StoryStage pack={version} state={shot.state} current={shot.node} speaking={false} rehearsalMs={ms} reduced={reduced&&!playing} motionPaused={!playing} hideMotionControl/>
 {!silent&&captions&&<p className="reel-caption"><b>{version.assets.characters[actor]?.name||'I'}</b> {words}</p>}</div>;
 if(silent)return <main className="conversation-reel reel-silent"><section aria-label="Silent film">{picture}</section><div className="reel-transport"><button onClick={toggle}>{playing?'Pause':'Play film'}</button><button onClick={()=>{jump(0);play(true);}}>Restart</button></div></main>;
 return <main className="conversation-reel"><header><div><small>Screening room</small><h1>{version.title}</h1></div>{readerUrl&&<a href={readerUrl}>Read episode ↗</a>}</header>
 <div className="reel-layout"><section ref={screen} className="reel-screen" aria-label="Shot preview">
 {picture}
 <div className="reel-transport"><button onClick={toggle}>{playing?'Pause':'Play film'}</button>
 <button aria-label="Previous shot" disabled={!index} onClick={()=>{play(false);jump(index-1);}}>←</button>
 <button aria-label="Next shot" disabled={index===film.shots.length-1} onClick={()=>{play(false);jump(index+1);}}>→</button>
 <button aria-label="Step back one frame" onClick={()=>scrub(Math.max(0,ms-1000/24))}>−1f</button><button aria-label="Step forward one frame" onClick={()=>scrub(Math.min(duration,ms+1000/24))}>+1f</button>
 <label>Speed <select aria-label="Playback speed" value={speed} onChange={e=>rate(Number(e.target.value))}><option value="1">1×</option><option value="0.5">½×</option><option value="0.25">¼×</option></select></label></div>
 <input aria-label="Shot time" type="range" min="0" max={duration} step="1" value={Math.round(ms)} onChange={e=>scrub(Number(e.target.value))}/>
 <div className="reel-time"><b>{human(shot.label)}</b><output>{(ms/1000).toFixed(2)} / {shot.seconds.toFixed(1)} s</output></div>
 </section><aside><label>Shot<select aria-label="Select shot" value={index} onChange={e=>{play(false);jump(Number(e.target.value));}}>{film.shots.map((f,i)=><option key={f.state.cursor} value={i}>{human(f.label)}</option>)}</select></label>
 <label>Coverage<select aria-label="Film coverage" value={allLines?'full':'shots'} onChange={e=>{play(false);jump(0);setAllLines(e.target.value==='full');}}><option value="shots">Directed shots</option><option value="full">Every reading beat</option></select></label>
 {study&&<label className="reel-check"><input type="checkbox" checked={profiles} onChange={e=>{play(false);jump(0);showProfiles(e.target.checked);}}/> Compare acting profiles</label>}
 {baseline&&!profiles&&<label>Direction<select aria-label="Direction version" value={earlier?'prior':'current'} onChange={e=>{play(false);compare(e.target.value==='prior');}}><option value="current">Current direction</option><option value="prior">{comparisonLabel}</option></select></label>}
 <label className="reel-check"><input type="checkbox" checked={captions} onChange={e=>caption(e.target.checked)}/> Show dialogue</label>
 {film.choices.length>0&&<details><summary>Story choices</summary>{film.choices.map(node=><label key={node.id}>{human(node.id)}<select value={picks[node.id]||node.options[0].id} onChange={e=>{play(false);jump(0);choose({...picks,[node.id]:e.target.value});}}>{node.options.map((o:any)=><option key={o.id} value={o.id}>{o.text}</option>)}</select></label>)}</details>}
 <details><summary>Phone framing</summary><button onClick={()=>{play(false);const stage=screen.current?.querySelector('.story-stage');if(stage)inspect(projectedLandmarks(stage));}}>Measure this frame</button>
 {landmarks&&<div className="reel-landmarks"><p>Projected width × height in CSS pixels and area inside the frame. Inspect overlap in the picture.</p><ul>{landmarks.map((a,i)=><li key={i}>{a.actor} · {a.feature} · {a.w} × {a.h} · {a.visible}%</li>)}</ul></div>}</details>
 </aside></div></main>;
}
