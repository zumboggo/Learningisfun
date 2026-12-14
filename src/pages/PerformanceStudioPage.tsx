import {useEffect, useMemo, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import StoryStage from '@/components/animated/StoryStage';
import {loadLocation} from '@/components/animated/perfect-excuse.mjs';
import {inspectRenderedContact} from '@/components/animated/contact-inspection';
import {makeRehearsal,repertoire} from '@/components/animated/performance-rehearsal';
import type {Intensity} from '../../functions/learning-content/src/facial-performance.js';
import type {StoryPackage} from '../../functions/learning-content/src/story-engine.js';
import type {StageSet} from '../../functions/learning-content/src/cinematic-stage.js';
import '@/components/animated/story-player.css';
import './performance-studio.css';

const locations={'reading-room':'Reading room','classroom-morning':'Classroom','village-street':'Village market'};
const asset=(path:string)=>import.meta.env.BASE_URL+path;
async function json(path:string,signal:AbortSignal){
  const response=await fetch(asset(path),{signal});
  if(!response.ok) throw Error('Could not load '+path.split('/').at(-1)+'.');
  return response.json();
}
type Rehearsal=ReturnType<typeof makeRehearsal>;
function Selection({label,value,items,onChange}:{label:string;value:string;items:[string,string][];onChange:(value:string)=>void}){
  return <label>{label}<select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>{items.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>;
}

function Playback({take,reduced,sendCue}:{take:Rehearsal;reduced:boolean;sendCue?:(cue:string)=>void}) {
  const [step,setStep]=useState(0),[ms,setMs]=useState(reduced?2400:0);
  const [speed,setSpeed]=useState(1),[playing,setPlaying]=useState(!reduced),[strip,setStrip]=useState(false);
  const end=2400, beat=take.steps[step];
  const samples=useRef<HTMLDivElement>(null);
  const [inspection,setInspection]=useState<{step:number;rows:ReturnType<typeof inspectRenderedContact>[]}>();
  const contact=beat.state.cues?.find(c=>c.type==='object' && c.from && c.to);
  const sampleTimes=[0,450,950,1280,1780,2250];
  useEffect(()=>{
    if(!playing || reduced)return;
    let id=0, last=0, from=performance.now();
    function tick(t:number){
      if(t-last>=32){
        const delta=(t-from)*speed;
        from=t;last=t;
        setMs(value=>Math.min(end,value+delta));
      }
      id=requestAnimationFrame(tick);
    }
    id=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(id);
  },[playing,speed,reduced]);
  useEffect(()=>{
    if(!playing || ms<end)return;
    if(step+1<take.steps.length){setStep(step+1);setMs(0);}
    else setPlaying(false);
  },[ms,step,playing,take]);
  function seek(value:number){setPlaying(false);setMs(value);}
  function stage(time:number,still=false){
    const responses=Object.fromEntries((beat.state.cues||[]).filter(c=>c.type==='react').map(c=>[c.actor,c.action]));
    return <StoryStage pack={take.pack} state={beat.state} current={beat.current} responses={responses} speaking={false}
      reduced={reduced || still} hideMotionControl rehearsalMs={time}/>;
  }
  return <>
    <div className="performance-monitor animated-story story-modern">{stage(ms)}</div>
    <div className="performance-transport">
      <div><button type="button" disabled={reduced} onClick={()=>{
        if(!playing && ms>=end){setStep(0);setMs(0);}setPlaying(!playing);
      }}>{playing && !reduced?'Pause':ms>=end?'Replay':'Play'}</button>
      <button type="button" onClick={()=>{setMs(0);setPlaying(!reduced);}}>Replay beat</button>
      <Selection label="Speed" value={String(speed)} onChange={v=>setSpeed(Number(v))} items={[['0.25','¼ speed'],['0.5','½ speed'],['1','Normal']]}/></div>
      <label>Frame time <output>{(ms/1000).toFixed(2)} s</output>
        <input aria-label="Frame time" type="range" min="0" max={end} step="10" value={Math.round(ms)} onChange={e=>seek(Number(e.target.value))}/></label>
    </div>
    {reduced&&<p>Reduced motion is on. Use Frame time to inspect a pose.</p>}
    <p className="performance-caption">{beat.caption}</p>
    {take.steps.length>1&&<div className="performance-beats">{take.steps.map((s,i)=><button type="button" key={s.cue} aria-pressed={step===i}
      onClick={()=>{setStep(i);setMs(reduced?end:0);setPlaying(!reduced);}}>{s.cue.split(' ')[2]}</button>)}</div>}
    <details onToggle={e=>setStrip(e.currentTarget.open)}><summary>Motion strip</summary>
      {strip&&<div className="performance-frames" ref={samples}>{sampleTimes.map(time=><figure key={time}>
        <div className="performance-monitor animated-story story-modern">{stage(time,true)}</div>
        <figcaption><button type="button" onClick={()=>seek(time)}>{(time/1000).toFixed(2)} s</button></figcaption>
      </figure>)}</div>}
      {strip&&contact&&<><button type="button" onClick={()=>{
        const elements=samples.current?.querySelectorAll<HTMLElement>('.story-stage');
        if(elements)setInspection({step,rows:Array.from(elements).map(el=>inspectRenderedContact(el,contact.object))});
      }}>Inspect sampled grips</button>
      {inspection?.step===step&&<table className="performance-inspection"><caption>Rendered {contact.object} contact</caption>
        <thead><tr><th>Time</th><th>Phase</th><th>Holder</th><th>Geometry</th></tr></thead>
        <tbody>{inspection.rows.map((row,i)=><tr key={i}><td>{(sampleTimes[i]/1000).toFixed(2)} s</td>
          <td>{row.phase.replaceAll('-',' ')}</td><td>{row.owner}</td><td>{row.issues.join('. ') || (row.error===undefined?row.count+' visible':row.error.toFixed(2)+' px grip gap')}</td></tr>)}</tbody>
      </table>}</>}</details>
    {sendCue&&<button type="button" onClick={()=>sendCue(beat.cue)}>Use this beat in draft</button>}
    <details><summary>Animation instructions</summary><pre>{take.pack.script}</pre></details>
  </>;
}

export default function PerformanceStudioPage(){
  const draft=new URLSearchParams(window.location.hash.split('?')[1]||'').get('draft');
  const [sent,setSent]=useState('');
  const [lead,setLead]=useState('Mei'),[partner,setPartner]=useState('Kevin'),[setId,setSetId]=useState('reading-room');
  const [category,setCategory]=useState('All'),[search,setSearch]=useState(''),[selection,select]=useState('exchange');
  const [shot,setShot]=useState('automatic'),[intensity,setIntensity]=useState<Intensity>('normal'),[object,setObject]=useState('pencil');
  const [cast,setCast]=useState<{id:string;name:string}[]>([]);
  const [loaded,setLoaded]=useState<{room:StoryPackage['assets']['backgrounds'][string];characters:StoryPackage['assets']['characters'];id:string}>();
  const [error,setError]=useState(''),[reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(media.matches);
    media.addEventListener('change',change);return ()=>media.removeEventListener('change',change);},[]);
  const id=[lead,partner,setId].join('/');
  useEffect(()=>{
    const controller=new AbortController(),readJson=(path:string)=>json(path,controller.signal);
    setError('');
    Promise.all([readJson('stories/animated/rigs/catalog.json'),loadLocation(setId,{readJson,imageUrl:asset}),
      ...[lead,partner].map(a=>readJson('stories/animated/rigs/'+a.toLowerCase()+'-cartoon.json'))])
      .then(([names,room,a,b])=>{if(!controller.signal.aborted){setCast(names);setLoaded({room,characters:{[lead]:a,[partner]:b},id});}})
      .catch(e=>{if(!controller.signal.aborted)setError(String(e));});
    return ()=>controller.abort();
  },[id,setId,lead,partner]);
  const objects=Object.entries((loaded?.room?.stage as StageSet)?.objects||{}).filter(([,o])=>o.kind!=='door').map(([name])=>name);
  const prop=objects.includes(object)?object:(objects[0]||'');
  const list=repertoire.filter(i=>(category==='All'||category===i.category)&&(i.label+' '+i.key+' '+i.category).toLowerCase().includes(search.toLowerCase().trim()));
  const item=list.find(i=>i.key===selection)||list[0];
  const key=item?.key;
  const outcome=useMemo(()=>{
    if(!loaded || loaded.id!==id || !key)return {};
    try{return {take:makeRehearsal(loaded.room,loaded.characters,lead,partner,key,shot,intensity,prop)};}
    catch(e){return {reason:(e as Error).message};}
  },[loaded,id,key,lead,partner,shot,intensity,prop]);
  function sendCue(cue:string){
    if(!draft || !key)return;
    const channel=new BroadcastChannel('episode-rehearsal-'+draft);
    const selection=cue.startsWith('object ')?'object:'+cue.split(' ').slice(1,3).join(':'):key;
    channel.postMessage({key:selection,intensity});channel.close();
    setSent('Sent to the open draft. Return to the storyboard to review this beat.');
  }
  const canSend=typeof BroadcastChannel==='function' && !!draft && /^[\da-f-]{36}$/i.test(draft);
  const castOptions=cast.map(({id,name}):[string,string]=>[id,name]);
  return <main className="performance-studio"><header><div><Link to="/game">Episode studio collection</Link>
    <h1>Performance studio</h1></div><nav><Link to="/game/the-emergency">Play The Emergency</Link><Link to="/game/supporting-documents-comparison">Compare Supporting Documents</Link></nav></header>
    <div className="performance-workbench"><section className="performance-view" aria-label="Rehearsal">
      <h2>{item?.label || 'No matching performance'}</h2>
      {error||outcome.reason?<p role="alert">{error || outcome.reason}</p>:outcome.take?<Playback key={[id,key,prop,shot,intensity,reduced].join('/')} take={outcome.take} reduced={reduced} sendCue={canSend?sendCue:undefined}/>:<p role="status">{key?'Loading rehearsal…':'Change the search or category to see a performance.'}</p>}
      {sent&&<p role="status">{sent}</p>}
    </section><aside aria-label="Rehearsal controls">
      <h2>Catalogue</h2><label>Search<input type="search" value={search} placeholder="Find a performance" onChange={e=>setSearch(e.target.value)}/></label>
      <Selection label="Category" value={category} onChange={setCategory} items={['All',...new Set(repertoire.map(i=>i.category))].map(v=>[v,v])}/>
      <Selection label="Performance" value={key||''} onChange={select} items={list.map(i=>[i.key,i.label])}/>
      <h2>Cast and set</h2><div className="performance-pair">
      <Selection label="Lead" value={lead} onChange={v=>{if(v===partner)setPartner(lead);setLead(v);}} items={castOptions}/>
      <Selection label="Partner" value={partner} onChange={v=>{if(v===lead)setLead(partner);setPartner(v);}} items={castOptions}/></div>
      <Selection label="Location" value={setId} onChange={setSetId} items={Object.entries(locations)}/>
      {item?.category==='Object contact'&&key!=='write-page'&&objects.length>0&&<Selection label="Object" value={prop} onChange={setObject} items={objects.map(v=>[v,v])}/>}
      {['Facial acting','Active listening','Dramatic direction'].includes(item?.category||'')&&<Selection label="Intensity" value={intensity} onChange={v=>setIntensity(v as Intensity)} items={['subtle','normal','strong'].map(v=>[v,v])}/>}
      <Selection label="Camera" value={shot} onChange={setShot} items={['automatic','wide','two','shoulder','medium','extreme'].map(v=>[v,v])}/>
    </aside></div></main>;
}
