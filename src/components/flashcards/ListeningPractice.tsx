import {useEffect,useRef,useState} from 'react';
import {parseMedia,type AudioSettings} from '@/services/card-media';
import {canPlay,gap,playTrack,prepareSound} from '@/services/pronunciation';
import type {Preferences} from '@/services/study-preferences';
import {normalizedKey} from '@/services/study-preferences';
import type {FlashcardCard} from '@/types';
import {Modal} from '../common/Modal';
import {Speaker} from './ReviewFace';

const defaults={preset:'Listen and Recall',seconds:5,meaning:true,again:true,example:false,continuous:true,length:10};
export default function ListeningPractice({owner,cards,p,keys,close}:{owner:string;cards:FlashcardCard[];p:AudioSettings;keys:Preferences['keys'];close:()=>void}){
  const prefKey='lif:listening:'+owner;
  const [settings,setSettings]=useState(()=>{try{return {...defaults,...JSON.parse(localStorage.getItem(prefKey)||'{}')} as typeof defaults;}catch{return defaults;}});
  const [eligible,setEligible]=useState<FlashcardCard[]>([]),[ready,setReady]=useState(false),[running,setRunning]=useState(false),[pos,setPos]=useState(0),[nonce,replay]=useState(0);
  const [status,setStatus]=useState('Choose a sequence'),[back,setBack]=useState(false);
  const controller=useRef<AbortController|null>(null),limit=Math.max(1,Math.min(100,settings.length));
  const card=eligible.length?eligible[pos%eligible.length]:undefined;
  useEffect(()=>{try{localStorage.setItem(prefKey,JSON.stringify(settings));}catch{/* Optional. */}},[prefKey,settings]);
  useEffect(()=>{
    let active=true;setReady(false);setRunning(false);setPos(0);
    void (async()=>{const supported:FlashcardCard[]=[];
      for(const c of cards){if(!active)return;const m=parseMedia(c.languageMedia);
        if(await canPlay(owner,c,'word',m)&&(!settings.meaning||await canPlay(owner,c,'meaning',m))&&(!settings.example||await canPlay(owner,c,'example',m)))supported.push(c);}
      if(active){setEligible(supported);setReady(true);}
    })();return ()=>{active=false;};
  },[cards,owner,settings.meaning,settings.example]);
  function pause(){controller.current?.abort();setRunning(false);setStatus('Paused');}
  function start(){prepareSound();if(pos>=limit)setPos(0);setRunning(true);}
  function step(delta:number){controller.current?.abort();setBack(false);setPos(n=>Math.max(0,Math.min(limit,n+delta)));replay(n=>n+1);}
  useEffect(()=>{
    if(!running||!card)return;
    if(pos>=limit){setRunning(false);setStatus('Practice complete');return;}
    const run=new AbortController();controller.current=run;
    const m=parseMedia(card.languageMedia);
    void (async()=>{
      setBack(false);setStatus('Listen');await playTrack(owner,card,m,'word',p,p.repeats,run.signal);
      setStatus(settings.preset==='Shadowing'?'Say it aloud':'Recall');await gap(settings.seconds*1000,run.signal);setBack(true);
      if(settings.meaning){setStatus('Meaning');await playTrack(owner,card,m,'meaning',p,1,run.signal);}
      if(settings.again){setStatus('Listen again');await playTrack(owner,card,m,'word',p,1,run.signal);}
      if(settings.example){setStatus('Example');await playTrack(owner,card,m,'example',p,1,run.signal);}
      await gap(350,run.signal);
      if(!settings.continuous){setRunning(false);setStatus('Item complete');}
      setPos(n=>n+1);
    })().catch(e=>{if(!run.signal.aborted){setRunning(false);setStatus(e.message+' Press Play to retry.');}});
    return ()=>run.abort();
  },[card,p,owner,nonce,pos,running,settings,limit]);
  useEffect(()=>{
    const visibility=()=>{if(document.hidden)pause();};
    const handler=(e:KeyboardEvent)=>{
      if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||(e.target as Element)?.closest?.('input,select,textarea,[contenteditable=true]'))return;
      const k=normalizedKey(e.key);
      if(k===keys.pause){e.preventDefault();if(running)pause();else start();}
      else if(k===keys.exit||k===keys.listening){e.preventDefault();close();}
      else if(k===keys.replay){e.preventDefault();prepareSound();replay(n=>n+1);setRunning(true);}
      else if(k===keys.next||k===keys.previous){e.preventDefault();step(k===keys.next?1:-1);}
    };
    const actions={play:start,pause,previoustrack:()=>step(-1),nexttrack:()=>step(1),seekbackward:()=>step(0)};
    for(const [a,fn] of Object.entries(actions))try{navigator.mediaSession?.setActionHandler(a as MediaSessionAction,fn);}catch{/* Platform specific. */}
    document.addEventListener('visibilitychange',visibility);window.addEventListener('keydown',handler);
    return ()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('keydown',handler);
      for(const a of Object.keys(actions))try{navigator.mediaSession?.setActionHandler(a as MediaSessionAction,null);}catch{/* Unsupported. */}};
  });
  return <Modal open onClose={close} title="Hands-free practice"><div className="audio-settings">
    <label className="pref-field">Sequence<select disabled={running} value={settings.preset} onChange={e=>setSettings({...settings,preset:e.target.value,meaning:e.target.value==='Listen and Recall',again:true,example:e.target.value==='Immersion'})}>{['Listen and Recall','Shadowing','Immersion'].map(v=><option key={v}>{v}</option>)}</select></label>
    <details><summary>Adjust listening sequence</summary><fieldset disabled={running}>
      <label className="pref-field">Recall pause (seconds)<input type="number" min="1" max="60" value={settings.seconds} onChange={e=>setSettings({...settings,seconds:Math.max(1,Math.min(60,+e.target.value))})}/></label>
      <label className="pref-field">Session length<input type="number" min="1" max="100" value={limit} onChange={e=>setSettings({...settings,length:Math.min(100,Math.max(1,+e.target.value))})}/></label>
      {([['meaning','Speak the meaning'],['again','Repeat the target'],['example','Include the example'],['continuous','Continue automatically']] as const).map(([k,label])=><label className="pref-toggle" key={k}><input type="checkbox" checked={settings[k]} onChange={e=>setSettings({...settings,[k]:e.target.checked})}/>{label}</label>)}
    </fieldset></details>
    <p>{ready?eligible.length+' of '+cards.length+' cards support this sequence.':'Checking pronunciations…'}</p>
    <div className="listen-stage"><Speaker playing={running}/><p role="status">{status}</p>{card&&pos<limit&&<p>{pos+1} / {limit}{back?' · '+card.front+' · '+card.back:''}</p>}</div>
    <div className="listen-nav"><button onClick={()=>step(-1)} disabled={!pos}>Previous</button><button disabled={!ready||!eligible.length} onClick={()=>running?pause():start()}>{running?'Pause':'Play'}</button><button disabled={!eligible.length||pos>=limit} onClick={()=>{prepareSound();step(0);setRunning(true);}}>Replay</button><button disabled={pos>=limit||!eligible.length} onClick={()=>step(1)}>Next</button></div>
    <p>Keep this screen open. Listening earns no scheduled review credit.</p><button onClick={close}>Exit listening</button>
  </div></Modal>;
}
