import {useEffect,useMemo,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import PremiseScreening from './PremiseScreening';
import StoryStage from '@/components/animated/StoryStage';
import {compileStory,replayStory,type StoryPackage} from '../../functions/learning-content/src/story-engine.js';
import '@/components/animated/story-player.css';
import './directing-comparison.css';
import './fresh-scene-comparison.css';

type Cut='basic'|'solo'|'intents'|'reviewed';
type Scene={id:string;title:string;description:string;language:string;set:string;location:string;cast:string[];
 scripts:Record<Cut,string>;sample:string[];counts:{solo:number;intents:number;edits:number};};
const ids=['attendance','bookmark','mandarin'];
const titles=['Present Company','Page Forty','给谁留的？'];
const names:Record<Cut,string>={basic:'Basic staging',solo:'Script alone',intents:'Structured intentions',reviewed:'Visually reviewed'};
const base=import.meta.env.BASE_URL;
async function json(path:string,signal:AbortSignal){
 const r=await fetch(base+path,{signal});if(!r.ok)throw Error('Could not load the scene.');return r.json();
}
function randomOrder(){
 const all=Object.keys(names) as Cut[];
 // Fisher–Yates. The order is fixed for this viewing and independent between scenes.
 for(let i=all.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[all[i],all[j]]=[all[j],all[i]];}
 return all;
}
async function load(id:string,signal:AbortSignal){
 const scene:Scene=await json('stories/shared/fresh-scenes/'+id+'.json',signal);
 const [room,...cast]=await Promise.all([json('stories/animated/sets/'+scene.set+'/set.json',signal),...scene.cast.map(c=>json('stories/animated/rigs/'+c.toLowerCase()+'-cartoon.json',signal))]);
 for(const image of [room,...(room.stage?.layers||[])])image.src=base+image.src;
 const assets:StoryPackage['assets']={characters:Object.fromEntries(scene.cast.map((c,i)=>[c,cast[i]])),backgrounds:{[scene.location]:room}};
 function pack(script:string):StoryPackage{return {format:2,profile:'standalone',title:scene.title,description:scene.description,assessmentMode:'none',quiz:[],assets,script};}
 const packs={basic:pack(scene.scripts.basic),solo:pack(scene.scripts.solo),intents:pack(scene.scripts.intents),reviewed:pack(scene.scripts.reviewed)};
 return {scene,packs};
}
type Production=Awaited<ReturnType<typeof load>>;
function Screening({scene,packs}:{scene:Scene;packs:Production['packs']}){
 const [order,shuffle]=useState(randomOrder),[selected,select]=useState('0'),[steps,go]=useState<(string|null)[]>([]);
 const [showText,text]=useState(true),[key,reveal]=useState(false),[pause,setPause]=useState(false),[vote,choose]=useState('');
 const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{const m=matchMedia('(prefers-reduced-motion: reduce)'),update=()=>setReduced(m.matches);m.addEventListener('change',update);return()=>m.removeEventListener('change',update);},[]);
 const stories=useMemo(()=>order.map(c=>{
  const r=compileStory(packs[c].script,packs[c].assets);if(!r.story||r.errors.length)throw Error('Invalid scene edition.');return r.story;
 }),[packs,order]);
 const states=useMemo(()=>stories.map(s=>replayStory(s,steps,1)),[stories,steps]);
 const cur=stories[0].nodes[states[0].cursor],ended=states[0].ended;
 function restart(){shuffle(randomOrder());go([]);select('0');reveal(false);choose('');}
 return <>
  <div className="fresh-heading"><h1>{scene.title}</h1><p>{scene.description}</p></div>
  <div className="direction-toolbar"><label>View <select aria-label="View" value={selected} onChange={e=>select(e.target.value)}>
   {order.map((c,i)=><option key={c} value={i}>Take {i+1}{key?' · '+names[c]:''}</option>)}<option value="all">All four</option></select></label>
   <label><input type="checkbox" checked={showText} onChange={e=>text(e.target.checked)}/> Dialogue</label>
   <button onClick={()=>setPause(!pause)} aria-pressed={pause}>{pause?'Resume motion':'Pause motion'}</button>
  </div>
  <section className={'direction-stages fresh-stages '+(selected==='all'?'all':'single')} aria-label="Matched performances">
   {order.map((cut,i)=>{if(selected!=='all'&&Number(selected)!==i)return null;
    const s=states[i],node=stories[i].nodes[s.cursor];
    const responses=Object.fromEntries((s.cues||[]).filter(c=>c.type==='react').map(c=>[c.actor,c.action]));
    return <figure key={cut}><figcaption>Take {i+1}{key?' · '+names[cut]:''}</figcaption><div className="animated-story story-modern"><StoryStage pack={packs[cut]} state={s} current={node} reduced={reduced} motionPaused={pause} hideMotionControl responses={responses} speaking={!ended&&node.type==='say'&&node.actor!=='I'}/></div></figure>;
   })}
  </section>
  <section className="direction-line" aria-label="Story position" lang={scene.language}>
   {ended?<p>{scene.language==='zh'?'完':'End of scene'}</p>:showText&&cur.type==='say'?<p><strong>{cur.actor==='I'?(scene.language==='zh'?'我':'I'):packs.basic.assets.characters[cur.actor]?.name} </strong>{cur.text}</p>:null}
   <div className="direction-buttons"><button disabled={!steps.length} onClick={()=>go(steps.slice(0,-1))}>Previous beat</button>
    {ended?<button onClick={()=>go([])}>Play again</button>:cur.type==='choice'?cur.options.map((o:{id:string;text:string})=><button key={o.id} data-choice={o.id} onClick={()=>go([...steps,o.id])}>{o.text}</button>):<button data-next onClick={()=>go([...steps,null])}>Next beat</button>}
   </div>
  </section>
  <section className="fresh-ballot" aria-label="Compare your impression"><label>Your preference <select aria-label="Your preference" value={vote} onChange={e=>choose(e.target.value)}><option value="">Undecided</option>{order.map((_,i)=><option key={i} value={i}>Take {i+1}</option>)}<option value="tie">No clear difference</option></select></label>
   <button onClick={()=>reveal(!key)}>{key?'Hide identities':'Reveal identities'}</button>
   {key&&<><p>{scene.counts.solo} instructions from the script alone. {scene.counts.intents} with intentions. The visual review changed {scene.counts.edits} {scene.counts.edits===1?'beat':'beats'}.</p><button onClick={restart}>Shuffle and restart</button><a href={base+'stories/shared/fresh-scenes/screening/'}>Original blind review and motion samples</a></>}
  </section>
 </>;
}
function BlindRoom(){
 const [id,change]=useState(ids[0]),[loaded,ready]=useState<Production>(),[error,fail]=useState('');
 useEffect(()=>{const c=new AbortController();ready(undefined);fail('');load(id,c.signal).then(v=>{if(!c.signal.aborted)ready(v);}).catch(e=>{if(!c.signal.aborted)fail(e.message);});return()=>c.abort();},[id]);
 return <main className="direction-screen fresh-comparison"><header><nav><Link to="/game/performance-studio">Performance studio</Link> · <Link to="/game/fresh-scene-comparison?production=friday-fee">Play the premise experiment</Link></nav>
 <label>Blind screening <select aria-label="Blind screening" value={id} onChange={e=>change(e.target.value)}>{ids.map((s,i)=><option key={s} value={s}>{titles[i]}</option>)}</select></label></header>
 {error?<p role="alert">{error}</p>:loaded&&loaded.scene.id===id?<Screening key={id} {...loaded}/>:<p role="status">Opening the four takes…</p>}</main>;
}

export default function FreshSceneComparisonPage(){
 const [query]=useSearchParams();
 return query.get('production')==='friday-fee'?<PremiseScreening/>:<BlindRoom/>;
}
