import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import StoryPlayer,{type StoryProgress} from '@/components/animated/StoryPlayer';
import type {StoryPackage} from '../../functions/learning-content/src/story-engine.js';
const base=import.meta.env.BASE_URL,key='lif-friday-fee-premiere-v1';
type Source={title:string;description:string;notice:string;script:string;premise:string;sets:Record<string,string>;cast:string[]};
export default function PremiseScreening(){
 const [ready,setReady]=useState<{pack:StoryPackage;premise:string}>(),[error,fail]=useState('');
 const [initial]=useState<StoryProgress|undefined>(()=>{try{const saved=JSON.parse(localStorage.getItem(key)||'null');return Array.isArray(saved?.steps)&&Array.isArray(saved.quizzes)?saved:undefined;}catch{return;}});
 useEffect(()=>{const c=new AbortController();
  async function load(){
   async function json(path:string){const resp=await fetch(base+path,{signal:c.signal});if(!resp.ok)throw Error('Could not load the premise production.');return resp.json();}
   const s:Source=await json('stories/shared/fresh-scenes/friday-fee.json');
   const [rooms,cast]=await Promise.all([Promise.all(Object.entries(s.sets).map(async([name,id])=>{
    const room=await json('stories/animated/sets/'+id+'/set.json');
    for(const img of [room,...(room.stage?.layers||[])])img.src=base+img.src;
    return [name,room];
   })),Promise.all(s.cast.map(async id=>[id,await json('stories/animated/rigs/'+id.toLowerCase()+'-cartoon.json')]))]);
   const pack:StoryPackage={format:2,assessmentMode:'none',profile:'standalone',title:s.title,description:s.description,notice:s.notice,quiz:[],
    assets:{backgrounds:Object.fromEntries(rooms),characters:Object.fromEntries(cast)},script:s.script};
   if(!c.signal.aborted)setReady({pack,premise:s.premise});
  }
  load().catch(e=>{if(!c.signal.aborted)fail(e.message);});return()=>c.abort();
 },[]);
 return <main className="fresh-premise"><nav><Link to="/game/fresh-scene-comparison">Blind screening</Link></nav>
 {error?<p role="alert">{error}</p>:ready?<><details><summary>Original premise</summary><p>{ready.premise}</p></details>
 <StoryPlayer pack={ready.pack} initial={initial} cinema onProgress={p=>{try{localStorage.setItem(key,JSON.stringify(p));}catch{/* Continue in memory. */}}}/></>:<p role="status">Opening The Friday Fee…</p>}</main>;
}
