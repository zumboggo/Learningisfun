import {useEffect, useMemo, useRef, useState} from 'react';
import StoryStage from './StoryStage';
import {rehearsalShots,type FilmPack} from './ConversationRehearsal';

type Sample={pack:FilmPack;labels:string[]};
type Mode='reader'|'rehearsal';
type Timing=ReturnType<typeof summarizeIntervals>;
type Result={episode:string;shot:string;frames:number;elapsedMs:number;timing:Timing};
export function summarizeIntervals(intervals:number[]){
 const a=[...intervals].sort((x,y)=>x-y);
 const percentile=(p:number)=>Math.round((a[Math.max(0,Math.ceil(a.length*p)-1)]??0)*10)/10;
 return {median:percentile(.5),p95:percentile(.95),p99:percentile(.99),over33:a.filter(ms=>ms>33.4).length,long50:a.filter(ms=>ms>50).length,stall100:a.filter(ms=>ms>100).length};
}
const memory=()=>Math.round(((performance as Performance&{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize??0)/1048576)||undefined;
const reportVersion='native-motion-7.1';

export default function EpisodeMotionBenchmark({samples,loadMs}:{samples:Sample[];loadMs?:number}){
 const takes=useMemo(()=>samples.flatMap(({pack,labels})=>{
  const film=rehearsalShots(pack,{},false);
  return labels.map(label=>({pack,label,shot:film.shots.find(s=>s.label===label)}));
 }),[samples]);
 const missing=takes.filter(t=>!t.shot).map(t=>t.label);
 const [mode,setMode]=useState<Mode>('reader'),[index,select]=useState(-1),[tick,seek]=useState(0),[rows,save]=useState<Result[]>([]);
 const [status,tell]=useState('Ready'),[copied,copy]=useState(false),[heapEnd,setHeapEnd]=useState<number>();
 const startHeap=useRef<number|undefined>(undefined);
 const [firstPaint,setFirstPaint]=useState<number>(),startTime=useRef(0);
 const take=takes[index],active=!!take?.shot,done=rows.length>0&&rows.length===takes.length&&!active;
 useEffect(()=>{
  if(!take?.shot)return;
  const duration=Math.max(3000,take.shot.seconds*1000);
  const intervals:number[]=[];
  let id=0,start:number|undefined,last=0,published=0;
  function cancel(){if(!document.hidden)return;cancelAnimationFrame(id);select(-1);tell('Run interrupted when the page was hidden. Run again in the foreground.');}
  function frame(time:number){
   if(document.hidden){cancel();return;}
   if(start===undefined){start=time;if(index===0)setFirstPaint(Math.round(time-startTime.current));}
   if(last)intervals.push(time-last);
   last=time;
   const elapsed=time-start;
   if(mode==='rehearsal'&&time-published>=33){seek(elapsed);published=time;}
   if(elapsed<duration){id=requestAnimationFrame(frame);return;}
   save(previous=>[...previous,{episode:take.pack.title,shot:take.label,frames:intervals.length,elapsedMs:Math.round(elapsed),timing:summarizeIntervals(intervals)}]);
   if(index+1===takes.length){select(-1);setHeapEnd(memory());tell('Run complete');}
   else{seek(0);select(index+1);}
  }
  id=requestAnimationFrame(frame);document.addEventListener('visibilitychange',cancel);
  return()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',cancel);};
 },[take,index,takes.length,mode]);
 const report={version:reportVersion,mode,environment:{browser:navigator.userAgent,viewport:[innerWidth,innerHeight],pixelRatio:devicePixelRatio,reducedMotion:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false},packageReadyMs:loadMs===undefined?undefined:Math.round(loadMs),startToFirstFrameMs:firstPaint,heapMiB:{before:startHeap.current,after:heapEnd},shots:rows};
 function run(){startTime.current=performance.now();startHeap.current=memory();setHeapEnd(undefined);setFirstPaint(undefined);save([]);copy(false);seek(0);select(0);tell('Running');}
 return <main className="conversation-reel motion-benchmark"><header><div><h1>Phone playback test</h1></div></header>
 <p>Play short scenes from Episodes 31 and 32. Keep this tab visible. Results stay on this device. Your reading position is preserved.</p>
 <label>Playback <select aria-label="Test playback mode" disabled={active} value={mode} onChange={e=>setMode(e.target.value as Mode)}><option value="reader">Ordinary reader</option><option value="rehearsal">Cinematic rehearsal</option></select></label>
 <div className="reel-transport">{active?<button onClick={()=>{select(-1);tell('Stopped');}}>Stop test</button>:<button disabled={!takes.length||!!missing.length} onClick={run}>{rows.length?'Run again':'Run test'}</button>}
 <output aria-live="polite">{active?status+' · '+(index+1)+' / '+takes.length:status}</output></div>
 {missing.length>0&&<p role="alert">Unavailable shots: {missing.join(', ')}.</p>}
 {take?.shot&&<div className="animated-story story-modern reel-picture"><StoryStage pack={take.pack} state={take.shot.state} current={take.shot.node} speaking={false} reduced={false} rehearsalMs={mode==='rehearsal'?tick:undefined} hideMotionControl/></div>}
 {done&&<section><h2>Playback smoothness</h2><p>{rows.reduce((sum,r)=>sum+r.timing.stall100,0)} frame gaps over 100 ms. A 60 Hz screen has about 17 ms per frame. At 30 Hz it has about 33 ms.</p>
 <table><thead><tr><th>Shot</th><th>Median</th><th>95th</th><th>99th</th><th>Over 50 ms</th></tr></thead><tbody>{rows.map((r,i)=><tr key={i}><th>{r.shot.replaceAll('_',' ')}</th><td>{r.timing.median}</td><td>{r.timing.p95}</td><td>{r.timing.p99}</td><td>{r.timing.long50}</td></tr>)}</tbody></table>
 <p>Times are browser animation-frame intervals in milliseconds. The report includes heap usage on browsers that expose it.</p>
 <details><summary>Full report</summary><textarea readOnly aria-label="Performance report" value={JSON.stringify(report,null,2)} onFocus={e=>e.target.select()}/></details>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(JSON.stringify(report,null,2));copy(true);}catch{tell('Select and copy the text under Full report.');}}}>{copied?'Copied':'Copy report'}</button></section>}</main>;
}
