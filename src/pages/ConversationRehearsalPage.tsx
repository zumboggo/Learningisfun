import {useEffect,useState} from 'react';
import ConversationRehearsal from '@/components/animated/ConversationRehearsal';
import {loadExcusePackage} from '@/components/animated/perfect-excuse.mjs';
import type {StoryPackage} from '../../functions/learning-content/src/story-engine.js';
import '@/components/animated/story-player.css';

const script=`story 2
scene interview
show Kevin neutral at entry_left
show Mei neutral at interviewer
look Kevin Mei
look Mei Kevin
label explanation
camera medium-two Kevin Mei cut
Kevin: It's a very small correction to the minutes.
label waiting
camera listener Mei cut
# acting Mei quiet-appraisal subtle
Mei: How small?
label almost
camera negative Kevin right cut
# acting Kevin reconsider-question subtle
Kevin: Where it says the motion passed unanimously…
label answer
camera listener Mei cut
# acting Mei suppress-laugh subtle after 350
Kevin: Could you add “among the people who remembered to vote”?
label silence
camera medium-two Kevin Mei cut
# acting Kevin wait-for-answer subtle
I: Mei put the cap back on her pen.
end`;
export default function ConversationRehearsalPage(){
 const [pack,setPack]=useState<StoryPackage>(),[error,setError]=useState('');
 useEffect(()=>{
  const ac=new AbortController(),base=import.meta.env.BASE_URL;
  async function read(p:string){const r=await fetch(base+p,{signal:ac.signal});if(!r.ok)throw Error('The rehearsal could not load its set.');return r;}
  loadExcusePackage({readJson:async p=>(await read(p)).json(),readText:async p=>(await read(p)).text(),imageUrl:p=>base+p},'the-interview')
   .then(p=>{if(!ac.signal.aborted)setPack({...p,title:'A small correction',script});}).catch(e=>{if(!ac.signal.aborted)setError(e.message);});
  return()=>ac.abort();
 },[]);
 return pack?<><ConversationRehearsal pack={{...pack,presentation:{animationLabels:['explanation','waiting','almost','answer','silence']}}}/><footer className="conversation-reel"><a href="https://zumboggo.github.io/ChunkyChinese/?episode=supportive-31-v1&rehearsal=1">Screen the Mandarin episode ↗</a></footer></>:<p role="status">{error||'Opening the screening room…'}</p>;
}
