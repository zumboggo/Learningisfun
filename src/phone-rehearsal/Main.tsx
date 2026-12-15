import {useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import StoryStage from '@/components/animated/StoryStage';
import {replayStory,type StoryPackage} from '../../functions/learning-content/src/story-engine.js';
import {makeProbes,frameSummary,type Probe} from './probes';
import '@/components/animated/story-player.css';
import './phone.css';

const embedded=JSON.parse(document.getElementById('sets')!.textContent!);
const data=embedded.assets as StoryPackage['assets'];
for(const room of Object.values(data.backgrounds))for(const art of [room,...(room.stage.layers||[])])art.src=embedded.images[Number(art.src)];
const storageKey='story2-device-check-v1',resumeKey=storageKey+'-restore';
function store(k:string,v:string){try{localStorage.setItem(k,v);return true;}catch{return false;}}
function read(k:string){try{return localStorage.getItem(k);}catch{return null;}}
function bytesOnHeap(){return (performance as Performance&{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize??null;}
const net=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
const initial={device:'Unspecified',mode:location.protocol==='file:'?'Local file':navigator.onLine?'Online':'Offline',navigation:net?.type??null,transferBytes:net?.transferSize??null,decodedBytes:net?.decodedBodySize??null,viewport:[innerWidth,innerHeight],reducedMotion:matchMedia('(prefers-reduced-motion:reduce)').matches,priorOpening:read(storageKey)==='opened',onlineAtOpen:navigator.onLine,localFile:location.protocol==='file:',cachedNavigation:!!net?.workerStart};
const probes=makeProbes(data);
type Shot={probe:Probe;steps:(string|null)[];paused:boolean;key:number};
type Row=ReturnType<typeof frameSummary>&{scene:string;durationMs:number;heapStart:number|null;heapEnd:number|null;firstHalfP95:number|null;lastHalfP95:number|null;restored?:boolean;pauseObserved?:boolean;resumeObserved?:boolean};
const pre=(p:Probe,key:number):Shot=>({probe:p,steps:[],paused:false,key});
function initialShot(){
 try{const saved=JSON.parse(read(resumeKey)||'null'),p=probes.find(i=>i.id===saved?.id);if(p&&Array.isArray(saved.steps)&&saved.steps.length<=14){replayStory(p.story,saved.steps,5);return {...pre(p,0),steps:saved.steps};}}catch{/* A fresh run starts at the first pose. */}
 return pre(probes[0],0);
}
const afterPaint=()=>new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
function App(){
 const [shot,setShot]=useState<Shot>(initialShot),[rows,setRows]=useState<Row[]>([]),[run,running]=useState(false);
 const [device,pick]=useState(initial.device),[mode,useMode]=useState(initial.mode),[hold,length]=useState(8),[offline,setOffline]=useState(''),[note,say]=useState('');
 const [tap,tapSeen]=useState(0),[touches,setTouches]=useState<number[]>([]),[ready,setReady]=useState<number|null>(null),[copied,setCopied]=useState(false);
 const restoredOpening=useRef(shot.steps.length?{scene:shot.probe.id,readerSteps:shot.steps.length}:null);
 const generation=useRef(0),mounted=useRef(true),stage=useRef<HTMLDivElement>(null);
 const state=useMemo(()=>replayStory(shot.probe.story,shot.steps,5),[shot.probe,shot.steps]),current=shot.probe.story.nodes[state.cursor];
 useEffect(()=>{mounted.current=true;let active=true;(async()=>{
  const firstRoom=state.stage.background&&data.backgrounds[state.stage.background];
  if(firstRoom){const picture=new Image();picture.src=firstRoom.src;await picture.decode().catch(()=>{});}
  await afterPaint();if(active){setReady(Math.round(performance.now()));store(storageKey,'opened');}})();return()=>{active=false;mounted.current=false;generation.current++;};},[]);
 const report=JSON.stringify({schema:1,...initial,restoredOpening:restoredOpening.current,transferBytes:net?.transferSize??null,decodedBytes:net?.decodedBodySize??null,fileBytes:Number(document.querySelector('meta[name="diagnostic-bytes"]')?.getAttribute('content'))||null,device,mode,readyMs:ready,soakSeconds:hold,touchToNextPaintMs:touches,results:rows},null,2);
 function stop(message:string){generation.current++;running(false);setShot(s=>({...s,paused:true}));say(message);}
 async function test(){
  const token=++generation.current;const active=()=>mounted.current&&generation.current===token;
  setRows([]);tapSeen(0);setTouches([]);setCopied(false);running(true);say('');
  for(const [index,p] of probes.entries()){
   if(!active())return;
   setShot(pre(p,token*100+index));await afterPaint();if(!active())return;
   let steps=p.steps,changed=0,restored:boolean|undefined,pauseObserved:boolean|undefined,resumeObserved:boolean|undefined,heldPose:string|undefined;
   const gripPose=()=>Array.from(stage.current?.querySelectorAll('[data-contact-wrist],[data-contact-object="pencil"]')||[]).map(n=>[n.getAttribute('data-contact-wrist'),n.getAttribute('transform')]).flat().join('|');
   setShot(s=>({...s,steps:[...steps]}));await afterPaint();if(!active())return;
   const values:number[]=[],start=performance.now(),heapStart=bytesOnHeap(),duration=(p.id==='hold'?hold:p.seconds)*1000;
   let prev=start;
   await new Promise<void>(done=>{
    function sample(t:number){
     if(!active()||document.hidden){if(document.hidden&&active())stop('The page was hidden. Run again with the screen on.');done();return;}
     values.push(Math.max(0,t-prev));prev=t;
     if(p.id==='rapid'&&changed<9&&t-start>(changed+1)*140){
      changed++;steps=[...steps,null];setShot(s=>({...s,steps}));}
     if(p.id==='pause'&&t-start>350&&changed===0){changed=1;setShot(s=>({...s,paused:true}));}
     if(p.id==='pause'&&t-start>650&&changed===1){heldPose=gripPose();changed=2;}
     if(p.id==='pause'&&t-start>1250&&changed===2){pauseObserved=!!heldPose&&heldPose===gripPose();changed=3;setShot(s=>({...s,paused:false}));}
     if(p.id==='pause'&&t-start>1650&&changed===3&&!initial.reducedMotion){resumeObserved=!!heldPose&&heldPose!==gripPose();changed=4;}
     if(t-start<duration){requestAnimationFrame(sample);return;}done();
    }requestAnimationFrame(sample);
   });
   if(!active())return;
   if(p.id==='rapid'){
    const saved=JSON.stringify({id:p.id,steps});const persisted=store(resumeKey,saved);
    const parsed=persisted?JSON.parse(read(resumeKey)!):null;restored=!!parsed&&JSON.stringify(replayStory(p.story,steps,5))===JSON.stringify(replayStory(p.story,parsed.steps,5));
   }
   const mid=Math.floor(values.length/2);
   setRows(old=>[...old,{scene:p.id,durationMs:Math.round(prev-start),...frameSummary(values),heapStart,heapEnd:bytesOnHeap(),firstHalfP95:frameSummary(values.slice(0,mid)).p95Ms,lastHalfP95:frameSummary(values.slice(mid)).p95Ms,restored,pauseObserved,resumeObserved}]);
  }
  if(active()){running(false);say('Finished. Your results are ready to copy or save.');}
 }
 useEffect(()=>{const hidden=()=>{if(document.hidden&&run)stop('The page was hidden. Start a new run to compare uninterrupted frames.');};document.addEventListener('visibilitychange',hidden);return()=>document.removeEventListener('visibilitychange',hidden);},[run]);
 async function cache(){
  try{if(!('serviceWorker' in navigator)||location.protocol==='file:')throw Error('Use the downloaded HTML file for offline testing in this browser.');
   await navigator.serviceWorker.register('./offline.js',{scope:'./'});await navigator.serviceWorker.ready;
   setOffline('Saved on this device. Reload once online, then switch to airplane mode and reopen this address.');}
  catch(e){setOffline((e as Error).message);}
 }
 async function copy(){try{await navigator.clipboard.writeText(report);setCopied(true);}catch{say('Use Save JSON, or select the report below to copy it.');}}
 function save(){const url=URL.createObjectURL(new Blob([report],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='story2-phone-check.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <main className="phone-check"><header><h1>Phone rehearsal</h1><a href="../../../../#/game/chair-rehearsal">Chair studio</a></header>
 <p>Run the same native scenes on your phone. Results stay here until you choose to share the JSON file.</p>
 <div className="phone-grid"><div><div className="phone-stage animated-story story-modern" ref={stage}><StoryStage key={shot.key} pack={shot.probe.pack} current={current} state={state} speaking={current?.type==='say'&&current.actor!=='I'} reduced={initial.reducedMotion} motionPaused={shot.paused} hideMotionControl/></div>
 <p role="status">{run?shot.probe.label:note||'Ready'}{run&&' · '+(rows.length+1)+' of '+probes.length}</p>
 <div className="phone-controls"><button onClick={()=>run?stop('Stopped. Completed scene measurements are available below.'):void test()}>{run?'Stop':'Run test'}</button>
 <button data-tap={tap%2} onPointerDown={e=>{const t=e.timeStamp;tapSeen(n=>n+1);void afterPaint().then(()=>{if(mounted.current)setTouches(v=>[...v,Math.round(performance.now()-t)]);});}}>Tap to measure response</button></div></div>
 <aside><label>Device<select aria-label="Device" disabled={run} value={device} onChange={e=>pick(e.target.value)}>{['Unspecified','Samsung S23 Ultra','Other Android','iPhone','Desktop / emulated viewport'].map(o=><option key={o}>{o}</option>)}</select></label>
 <label>Launch condition<select aria-label="Launch condition" disabled={run} value={mode} onChange={e=>useMode(e.target.value)}>{[...new Set([initial.mode,'Cold launch (reported)','Warm reload (reported)','Offline','Local file','Online'])].map(o=><option key={o}>{o}</option>)}</select></label>
 <label>Reading hold<select aria-label="Reading hold" disabled={run} value={hold} onChange={e=>length(Number(e.target.value))}><option value="8">8 seconds</option><option value="60">1 minute</option><option value="300">5 minutes</option></select></label>
 <details><summary>Offline and restart checks</summary><p>For a cold run, close the browser and reopen this page. Reload for a warm run. The rapid-advance test saves a real episode bookmark. Reload afterwards to restore that pose.</p><button onClick={cache}>Prepare offline</button> <a href="./index.html" download="story2-phone-check.html">Download test</a><p role="status">{offline}</p></details></aside></div>
 {rows.length>0&&<section><h2>Frame intervals</h2><div className="phone-table"><table><thead><tr><th>Scene</th><th>Median</th><th>95th</th><th>99th</th><th>Over 50 ms</th></tr></thead><tbody>{rows.map(r=><tr key={r.scene}><th>{probes.find(p=>p.id===r.scene)?.label}</th><td>{r.medianMs}</td><td>{r.p95Ms}</td><td>{r.p99Ms}</td><td>{r.over50ms}</td></tr>)}</tbody></table></div></section>}
 <p>{restoredOpening.current&&<>Restored {restoredOpening.current.readerSteps} reader steps on open. </>}First playable frame {ready??'…'} ms. Touch samples {touches.length}. Frame timings are in milliseconds. Heap readings appear in the export when the browser provides them.</p>
 <div className="phone-controls"><button onClick={copy}>{copied?'Copied':'Copy results'}</button><button onClick={save}>Save JSON</button></div><details><summary>Inspect report</summary><pre>{report}</pre></details></main>
}
createRoot(document.getElementById('root')!).render(<App/>);
