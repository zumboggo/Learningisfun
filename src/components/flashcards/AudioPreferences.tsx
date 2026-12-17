import {prepareStudyScreens} from '@/services/offline-study-screens';
import {useEffect,useMemo,useRef,useState} from 'react';
import {cleanAudio,languagePresets,parseMedia,speeds,type AudioSettings} from '@/services/card-media';
import {downloadPack,inspectPack,packClips,permitted,removePack} from '@/services/pronunciation-pack';
import {ensureDeckCards} from '@/services/flashcard-cache';
import {db} from '@/db/schema';
import type {FlashcardCard} from '@/types';

export function AudioPreferences({value:p,onChange}:{value:AudioSettings;onChange:(v:AudioSettings)=>void}){
  const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]);
  useEffect(()=>{const synth=window.speechSynthesis;const refresh=()=>setVoices(synth?.getVoices().filter(v=>v.localService)||[]);refresh();synth?.addEventListener('voiceschanged',refresh);return ()=>synth?.removeEventListener('voiceschanged',refresh);},[]);
  const set=(patch:Partial<AudioSettings>)=>onChange(cleanAudio({...p,...patch}));
  return <div className="audio-settings">
    <label className="pref-field">Language preset<select value="" onChange={e=>set(languagePresets[e.target.value as keyof typeof languagePresets])}>
      <option value="" disabled>Choose a starting point</option>{Object.keys(languagePresets).map(k=><option key={k}>{k}</option>)}</select></label>
    <label className="pref-field">Presentation<select value={p.mode} onChange={e=>set({mode:e.target.value as AudioSettings['mode']})}>
      {Object.entries({standard:'Standard recall',mixed:'Mixed practice',audio:'Audio first',reverse:'Reverse recall',listening:'Listening practice'}).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
    <label className="pref-field">Example after reveal<select value={p.examples} onChange={e=>set({examples:e.target.value as AudioSettings['examples']})}>{Object.entries({original:'Original card example',recent:'Most recently saved',favourite:'Favourite example',rotate:'Rotate my examples',none:'No example'}).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
    <label className="pref-field">Image recall<select value={p.visualMode} onChange={e=>set({visualMode:e.target.value as AudioSettings['visualMode']})}>{Object.entries({source:'Author’s setting',one:'Hide one, guess one',all:'Hide all, guess one',locate:'Locate it'}).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></label>
    {p.mode==='mixed'&&<><label className="pref-field">Audio first · {p.audioPercent}%<input type="range" min="0" max="100" value={p.audioPercent} onChange={e=>set({audioPercent:+e.target.value})}/></label>
    <label className="pref-field">Reverse · {p.reversePercent}%<input type="range" min="0" max={100-p.audioPercent} value={p.reversePercent} onChange={e=>set({reversePercent:+e.target.value})}/></label>
    <p>Standard recall · {100-p.audioPercent-p.reversePercent}%</p></>}
    <label className="pref-field">Pronunciation source<select value={p.deviceFirst?'device':'clip'} onChange={e=>set({deviceFirst:e.target.value==='device'})}><option value="device">On-device voice first</option><option value="clip">Recording first</option></select></label>
    {voices.length?<label className="pref-field">Preferred local voice<select value={p.voiceURI} onChange={e=>set({voiceURI:e.target.value})}><option value="">Match the card’s language</option>{voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}</select></label>:<p>This browser has not reported a local voice. Available recordings can play.</p>}
    <label className="pref-field">Word repetitions<select value={p.repeats} onChange={e=>set({repeats:+e.target.value})}>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label>
    <label className="pref-field">Time between repetitions<select value={p.gap} onChange={e=>set({gap:+e.target.value})}>{[0,250,400,750,1000,1500].map(n=><option key={n} value={n}>{n/1000} s</option>)}</select></label>
    <label className="pref-field">Playback speed<select value={p.speed} onChange={e=>set({speed:+e.target.value})}>{speeds.map(n=><option value={n} key={n}>{n}×</option>)}</select></label>
    <label className="pref-field">Volume · {Math.round(100*p.volume)}%<input type="range" min="0" max="1" step=".05" value={p.volume} onChange={e=>set({volume:+e.target.value})}/></label>
    {([['autoPrompt','Read the standard prompt'],['onReveal','Repeat the word on reveal'],['speakMeaning','Read the meaning on reveal'],['speakExample','Read the example on reveal'],['restart','Restart the recall timer after replay']] as const).map(([k,label])=><label key={k} className="pref-toggle"><input type="checkbox" checked={p[k]} onChange={e=>set({[k]:e.target.checked})}/>{label}</label>)}
  </div>;
}
export function OfflinePack({owner,deck,cards:provided}:{owner:string;deck:string;cards?:FlashcardCard[]}){
  const [cards,setCards]=useState<FlashcardCard[]>([]),[examples,setExamples]=useState(false),[revision,refresh]=useState(0);
  const [info,setInfo]=useState<{downloaded:number;available:number;bytes:number}>(),[message,setMessage]=useState(''),[working,setWorking]=useState(false);
  const controller=useRef<AbortController|null>(null);
  useEffect(()=>{let active=true;setCards([]);setMessage('');
    if(provided)setCards(provided);
    else void ensureDeckCards(owner,deck).then(()=>db.flashcard_cards.where('deckId').equals(deck).toArray()).then(rows=>{if(active)setCards(rows);}).catch(e=>{if(active)setMessage(e.message);});
    return ()=>{active=false;controller.current?.abort();};
  },[owner,deck,provided]);
  const clips=useMemo(()=>packClips(cards,examples),[cards,examples]);
  useEffect(()=>{let active=true;setInfo(undefined);void inspectPack(owner,clips).then(v=>{if(active)setInfo(v);}).catch(()=>{if(active)setMessage('Local storage is unavailable.');});return ()=>{active=false;};},[owner,clips,revision]);
  async function download(){
    if(working)return;const run=new AbortController();controller.current=run;setWorking(true);
    try{await prepareStudyScreens(deck.startsWith('sample-'),run.signal);}
    catch{setWorking(false);setMessage('Reconnect to prepare the listening and settings screens.');return;}
    const {failed}=await downloadPack(owner,clips,run.signal,(done,errors)=>setMessage(done+' / '+clips.length+' checked · '+errors+' failed'));
    setMessage(run.signal.aborted?'Download paused. Resume to check remaining files.':failed?'Some files could not be saved. Check free space and retry.':'Download checked.');
    setWorking(false);refresh(n=>n+1);
  }
  const images=cards.some(c=>permitted(parseMedia(c.languageMedia).image));
  const wordCount=cards.filter(c=>parseMedia(c.languageMedia).audio).length;
  return <div className="audio-pack"><p>{cards.length} cards · {wordCount} linked word recordings</p>
    <label><input type="checkbox" checked={examples} disabled={working} onChange={e=>setExamples(e.target.checked)}/> Include example recordings</label>
    {info&&<p>{info.downloaded} of {info.available} {images?'media files':'recordings'} stored · {(info.bytes/1024).toFixed(0)} KB</p>}
    {working?<button onClick={()=>controller.current?.abort()}>Pause download</button>:<button disabled={!info?.available} onClick={()=>void download()}>{images?'Download remaining media':'Download remaining audio'}</button>}
    <button disabled={working||!info?.downloaded} onClick={()=>void removePack(owner,deck).then(()=>{refresh(n=>n+1);setMessage('Removed this deck’s downloads.');}).catch(()=>setMessage('Storage unavailable.'))}>Remove downloads</button>
    <output aria-live="polite">{message}</output>
  </div>;
}
