import {useEffect,useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import StoryStage from '@/components/animated/StoryStage';
import {loadWorldPackage} from '@/components/animated/perfect-excuse.mjs';
import {compileStory,replayStory,type StoryPackage} from '../../functions/learning-content/src/story-engine.js';
import '@/components/animated/story-player.css';
import './directing-comparison.css';

const cuts=['basic','automatic','refined'] as const;
const names={basic:'Basic staging',automatic:'Automatic direction',refined:'Reviewed cut'};
type Cut=typeof cuts[number];
type Notes={generatedDirections:number;events:number;correctedBeats:number;turningPoint:{text:string}|null;corrections:{line:number;before:string[];after:string[]}[]};
type Production={packs:StoryPackage[];report:Notes};
const saveKey='lif-spare-page-comparison-v1';

function Compare({packs,report}:Production){
 const stories=useMemo(()=>packs.map(p=>{
  const c=compileStory(p.script,p.assets);
  if(!c.story||c.errors.length)throw Error(c.errors[0]?.message||'Invalid comparison script');
  return c.story;
 }),[packs]);
 const [steps,setSteps]=useState<(string|null)[]>(()=>{
  try{const saved=JSON.parse(localStorage.getItem(saveKey)||'null');if(!Array.isArray(saved)||saved.length>500)return [];
   for(const story of stories)replayStory(story,saved,1);return saved;}catch{return [];}
 });
 const [accepted,accept]=useState(steps.length>0),[captions,showCaptions]=useState(true);
 const [view,setView]=useState<Cut|'all'>(()=>matchMedia('(max-width:720px)').matches?'refined':'all');
 const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion:reduce)').matches),[paused,pause]=useState(false);
 useEffect(()=>{const q=matchMedia('(prefers-reduced-motion:reduce)'),update=()=>setReduced(q.matches);q.addEventListener('change',update);return()=>q.removeEventListener('change',update);},[]);
 const states=useMemo(()=>stories.map(s=>replayStory(s,steps,1)),[stories,steps]);
 const state=states[0],node=stories[0].nodes[state.cursor],ended=state.ended;
 function go(next:(string|null)[]){setSteps(next);try{localStorage.setItem(saveKey,JSON.stringify(next));}catch{/* Session navigation still works. */}}
 return <main className="direction-screen"><header><Link to="/game/performance-studio">Performance studio</Link><h1>{packs[0].title}</h1></header>
 {!accepted?<section className="direction-welcome"><img src={Object.values(packs[0].assets.backgrounds)[0].src} alt="The empty reading room"/>
 <div><h2>One script, three performances</h2><p>{packs[0].notice||packs[0].description}</p><p>Read all three at the same pace. The dialogue and choices are shared.</p><button onClick={()=>accept(true)}>Accept and compare</button></div></section>:<>
 <div className="direction-toolbar"><label>View <select value={view} onChange={e=>setView(e.target.value as typeof view)}><option value="all">All three</option>{cuts.map(c=><option key={c} value={c}>{names[c]}</option>)}</select></label>
 <label><input type="checkbox" checked={captions} onChange={e=>showCaptions(e.target.checked)}/> Dialogue</label>
 <button aria-pressed={paused} onClick={()=>pause(!paused)}>{paused?'Resume motion':'Pause motion'}</button></div>
 <section aria-label="Matched performances" className={'direction-stages '+(view==='all'?'all':'single')}>{cuts.map((id,i)=>{
  if(view!=='all'&&view!==id)return null;
  const s=states[i],current=stories[i].nodes[s.cursor],responses=Object.fromEntries((s.cues||[]).filter(c=>c.type==='react').map(c=>[c.actor,c.action]));
  return <figure key={id}><figcaption>{names[id]}</figcaption><div className="animated-story story-modern"><StoryStage pack={packs[i]} state={s} current={current} responses={responses} speaking={!s.ended&&current?.type==='say'&&current.actor!=='I'} reduced={reduced} motionPaused={paused} hideMotionControl/></div></figure>;
 })}</section>
 <section className="direction-line" aria-live="polite">{ended?<h2>End of scene</h2>:captions&&<><strong>{node.actor==='I'?'':packs[0].assets.characters[node.actor]?.name||node.actor}</strong><p>{node.text||node.prompt}</p></>}
 <div className="direction-buttons"><button disabled={!steps.length} onClick={()=>go(steps.slice(0,-1))}>Previous beat</button>
 {ended?<button onClick={()=>go([])}>Play again</button>:node.type==='choice'?node.options.map((o:{id:string;text:string})=><button key={o.id} data-choice={o.id} onClick={()=>go([...steps,o.id])}>{o.text}</button>):<button data-next onClick={()=>go([...steps,null])}>Next beat</button>}</div></section>
 <details><summary>Direction notes</summary><p><a href={import.meta.env.BASE_URL+'stories/shared/phase-four/visuals/'}>View the matched frames and slow-motion studies</a></p><p>{report.generatedDirections} generated instructions from {report.events} authored event{report.events===1?'':'s'}. The reviewed cut changes {report.correctedBeats} beat{report.correctedBeats===1?'':'s'}.</p>
 {report.turningPoint&&<p>The director identified “{report.turningPoint.text}” as the turning point.</p>}
 {cuts.filter(c=>view==='all'||c===view).map(c=>{const i=cuts.indexOf(c),n=stories[i].nodes[states[i].cursor];
 const lines=packs[i].script.split('\n');let from=n.line-1;while(from>0&&!/^(?:story |label |choice |[\w-]+(?: \[[^\]]+\])?: )/.test(lines[from-1]))from--;
 return <div key={c}><h3>{names[c]}</h3><pre>{lines.slice(from,n.line).join('\n')}</pre></div>;
 })}</details></>}
 </main>;
}
export default function DirectingComparisonPage(){
 const [data,setData]=useState<Production>(),[error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();
  const readJson=async(path:string)=>{const r=await fetch(import.meta.env.BASE_URL+path,{signal:controller.signal});if(!r.ok)throw Error('Could not load the comparison.');return r.json();};
  Promise.all([Promise.all(cuts.map(id=>loadWorldPackage({readJson,imageUrl:p=>import.meta.env.BASE_URL+p},'directing-'+id))),readJson('stories/shared/phase-four/directing-report.json')]).then(([packs,report])=>{if(!controller.signal.aborted)setData({packs,report});}).catch(e=>{if(!controller.signal.aborted)setError(e.message);});
  return()=>controller.abort();
 },[]);
 return data?<Compare {...data}/>:<main className="direction-screen" role="status">{error||'Opening the three editions…'}</main>;
}
