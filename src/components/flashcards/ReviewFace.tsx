import {useState,useMemo,useRef,useEffect,useLayoutEffect,useCallback,type ComponentProps,type RefObject} from 'react';
import type {Preferences} from '@/services/study-preferences';
import {parseMedia,selectSide,type Track,type Side,type AudioSettings} from '@/services/card-media';
import {canPlay,playTrack,isBlocked,prepareSound} from '@/services/pronunciation';
import {readClip,privateAsset,localPreview} from '@/services/pronunciation-pack';
import {SourceFigure} from './SourceFigure';
import './sources.css';
import {StudyCard} from './StudyCard';
import {FocusTimer} from './FocusTimer';
import {Markdown} from '../common/Markdown';
import {ReadingImage} from '../common/ReadingImage';
import type {Context} from '@/services/vocabulary-private';
import type {FlashcardCard} from '@/types';

export interface FaceActions {play:(kind:Track)=>void;side:Side;stop:()=>void}
type Props=ComponentProps<typeof StudyCard>&{
  capitalCue?:boolean;prefs:Preferences;audio:AudioSettings;owner:string;seed:string;paused:boolean;focus:boolean;arrival:number;
  onContext?:(context:Context)=>void;examples?:Context[];favourite?:string;rotation?:number;
  actions:RefObject<FaceActions|null>;
};
export function Speaker({playing=false}:{playing?:boolean}){
  return <svg className="listen-icon" data-playing={playing} aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9h4l5-4v14l-5-4H4zM16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/></svg>;
}
function Picture({owner,card,src,alt}:{owner:string;card:FlashcardCard;src:string;alt:string}){
  const [url,setUrl]=useState('');
  useEffect(()=>{if(!privateAsset(src)&&!localPreview(owner,src))return;
    const run=new AbortController();let object='';
    void readClip(owner,{ref:src,card},run.signal).then(blob=>{if(!run.signal.aborted){object=URL.createObjectURL(blob);setUrl(object);}}).catch(()=>{});
    return ()=>{run.abort();if(object)URL.revokeObjectURL(object);};
  },[src,owner,card]);
  if(!privateAsset(src)&&!localPreview(owner,src))return <ReadingImage source={src} alt={alt}/>;
  return url?<img src={url} alt={alt}/>:null;
}
export function ReviewFace({owner,onContext,examples,favourite,rotation=0,capitalCue=false,seed,actions,prefs,audio,focus,paused,arrival,...props}:Props){
  const {card,revealed,onReveal}=props;
  const original=useMemo(()=>parseMedia(card.languageMedia),[card.languageMedia]);
  const changingExample=useRef(false);
  const [chosen,choose]=useState<number|null>(null);
  const sorted=useMemo(()=>(examples||[]).slice().sort((a,b)=>(b.savedAt||'').localeCompare(a.savedAt||'') || a.id.localeCompare(b.id)),[examples]);
  const start=audio.examples==='recent'?0:audio.examples==='rotate'?rotation%Math.max(sorted.length,1):audio.examples==='favourite'?sorted.findIndex(c=>c.id===favourite):-1;
  const index=chosen??start;
  const example=revealed&&audio.examples!=='none'?sorted[index]:undefined;
  const m=useMemo(()=>example?{...original,language:original.language||example.language,example:example.text,exampleTranslation:example.translation,examplePronunciation:undefined,exampleAudio:example.audio}:revealed&&audio.examples==='none'&&original.example?{...original,example:undefined,exampleAudio:undefined}:original,[original,example,revealed,audio.examples]);
  const rich=Object.keys(m).length>0;
  const [tracks,setTracks]=useState<Track[]|null>(null),[failure,setFailure]=useState(false),[status,setStatus]=useState(''),[playing,setPlaying]=useState(false);
  const [heard,setHeard]=useState(false),[timerId,resetTimer]=useState(0),[hidden,setHidden]=useState(document.hidden);
  const running=useRef<AbortController|null>(null);
  const stop=useCallback(()=>{running.current?.abort();running.current=null;},[]);
  useLayoutEffect(()=>{
    const visibility=()=>{if(document.hidden)stop();setHidden(document.hidden);};
    document.addEventListener('visibilitychange',visibility);
    return ()=>{stop();document.removeEventListener('visibilitychange',visibility);};
  },[stop]);
  useEffect(()=>{
    if(!rich)return;
    let active=true;
    const check=async()=>{
      const kinds=['word','meaning','example'] as const;
      const available=await Promise.all(kinds.map(k=>canPlay(owner,card,k,m)));
      if(active)setTracks(prev=>{const next=kinds.filter((_,i)=>available[i]);return prev?.join()===next.join()?prev:next;});
    };
    void check();
    window.speechSynthesis?.addEventListener('voiceschanged',check);
    window.addEventListener('online',check);window.addEventListener('offline',check);
    return ()=>{active=false;window.speechSynthesis?.removeEventListener('voiceschanged',check);window.removeEventListener('online',check);window.removeEventListener('offline',check);};
  },[rich,owner,card,m]);
  const locate=m.generated?.kind==='image'&&audio.visualMode==='locate';
  const spokenLocate=locate&&(audio.autoPrompt||audio.mode==='audio')&&audio.volume>0&&!failure;
  const waiting=spokenLocate&&!tracks&&!revealed||!m.generated&&rich&&!tracks&&!revealed&&audio.mode!=='standard';
  const produced=m.generated?.kind==='image'&&!locate&&audio.mode==='reverse'&&!!m.generated.meaning;
  const side=m.generated?(produced?'reverse':'standard'):selectSide(audio,!!tracks?.includes('word')&&audio.volume>0&&!failure,!!m.reverse,seed);
  const soundPrompt=side==='audio'||Boolean(spokenLocate&&tracks?.includes('word'));
  const locked=paused||hidden||props.disabled;
  const play=useCallback(async(sequence:Track[],manual:boolean)=>{
    if(locked||!sequence.length)return;
    stop();
    if(manual)prepareSound();
    const run=new AbortController();running.current=run;
    setPlaying(true);setStatus('');
    if(!revealed&&soundPrompt&&audio.restart){setHeard(false);resetTimer(n=>n+1);}
    try{
      for(const k of sequence)await playTrack(owner,card,m,k,audio,k==='word'&&(!revealed||manual)?audio.repeats:1,run.signal);
      if(!run.signal.aborted)setHeard(true);
    }catch(e){
      if(!run.signal.aborted){
        setStatus(isBlocked(e)?'Press Replay to enable sound.':'Pronunciation unavailable.');
        if(!isBlocked(e)&&!revealed&&soundPrompt){setFailure(true);setStatus('Recording unavailable · visual recall');}
      }
    }finally{if(running.current===run){running.current=null;setPlaying(false);}}
  },[audio,card,locked,m,owner,revealed,soundPrompt,stop]);
  useLayoutEffect(()=>{
    stop();setPlaying(false);
    if(!revealed)changingExample.current=false;
    if(locked||waiting||!tracks||revealed&&changingExample.current)return;
    const sequence:Track[]=revealed?[
      ...(audio.onReveal?['word' as const]:[]),...(audio.speakMeaning?['meaning' as const]:[]),...(audio.speakExample?['example' as const]:[]),
    ]:soundPrompt||side==='standard'&&!m.generated&&audio.autoPrompt&&!failure?['word']:[];
    void play(sequence.filter(k=>tracks.includes(k)),false);
    return stop;
  },[play,tracks,revealed,side,locked,waiting,audio,failure,stop]);
  useLayoutEffect(()=>{
    actions.current={side,stop,play:(kind)=>{if(tracks?.includes(kind)&&(revealed||m.generated?.kind==='image'&&audio.visualMode==='locate'&&kind==='word'||!m.generated&&kind==='word'&&side!=='reverse'))void play([kind],true);}};
    return ()=>{actions.current=null;};
  },[actions,side,stop,tracks,revealed,play,m.generated]);
  const [imageReady,setImageReady]=useState(false);
  const seconds=m.generated?.seconds??prefs.seconds;
  const timer=(!m.generated||m.generated.kind!=='image'||imageReady)&&!revealed&&focus&&seconds>0&&!waiting&&(!soundPrompt||heard)?<FocusTimer key={timerId+':'+seconds} seconds={seconds} expiry={prefs.expiry} style={prefs.timer} arrival={soundPrompt?0:arrival} paused={locked||playing||status==='Press Replay to enable sound.'} onReveal={()=>{if(!running.current&&!document.hidden)onReveal();}}/>:undefined;
  function speaker(k:Track,label:string){return <button type="button" aria-label={label} title={label} onClick={()=>void play([k],true)}><Speaker playing={playing}/>{k!=='word'&&<span>{k==='meaning'?'Meaning':'Example'}</span>}</button>;}
  const prompt=side==='reverse'?(card.backMarkdown||card.back):(card.frontMarkdown||card.front);
  const generated=m.generated;
  const figure=generated?.kind==='image'&&m.image?<SourceFigure owner={owner} card={card} image={m.image} g={generated} revealed={revealed} mode={audio.visualMode} ready={setImageReady} onLocate={onReveal}/>:null;
  const content=generated?<>{(!produced&&!capitalCue||revealed)&&figure}{!revealed?<>{capitalCue?<p>{generated.capital?.startsWith('City')?'Identify this city':'Name the administrative centre'} · {generated.answer}</p>:produced?<p>{generated.meaning}</p>:spokenLocate&&(tracks===null||soundPrompt)?<p>Locate the place you hear.</p>:locate?<p>Find <strong lang={m.language}>{generated.answer}</strong></p>:<Markdown content={prompt}/>}</>:<div className="language-answer"><div className="target-word">{capitalCue?generated.capital:generated.answer}</div><div className="phonetics">{m.pronunciation}</div><p>{generated.meaning}</p>
    {m.example&&<div className="example-line"><p>{m.example}</p><small>{m.exampleTranslation}</small></div>}{(generated.detail||generated.capital||m.source)&&<details><summary>More</summary><p>{generated.capital}</p><p>{generated.detail}</p><small>{m.source}</small></details>}</div>}</>:waiting?<span className="listen-label">Preparing prompt…</span>:!revealed&&side==='audio'?
    <button className="listen-prompt" type="button" aria-label="Replay pronunciation" data-playing={playing} onClick={()=>void play(['word'],true)}><Speaker playing={playing}/><span>{playing?'Listening':'Listen again'}</span></button>:
    !revealed?<><Markdown content={prompt}/>{side==='standard'&&m.imageFront&&m.image&&<Picture owner={owner} card={card} src={m.image} alt={m.imageAlt||''}/>}</>:
    <div className="language-answer"><div className="target-word" lang={m.language}><Markdown content={card.frontMarkdown||card.front}/></div>{m.pronunciation&&<div className="phonetics">{m.pronunciation}</div>}<Markdown content={card.backMarkdown||card.back}/>
      {m.example&&<div className="example-line"><p lang={m.language}>{m.example}</p>{m.examplePronunciation&&<small>{m.examplePronunciation}</small>}{m.exampleTranslation&&<small>{m.exampleTranslation}</small>}</div>}
      {m.image&&<Picture owner={owner} card={card} src={m.image} alt={m.imageAlt||''}/>}
      {(m.partOfSpeech||m.meanings||m.source||card.hint||props.memoryAid)&&<details><summary>Notes</summary>{[m.partOfSpeech,m.meanings,card.hint,props.memoryAid,m.source].filter(Boolean).map((t,i)=><p key={i}>{t}</p>)}</details>}</div>;
  return <StudyCard {...props} next={!generated&&audio.mode==='standard'&&!props.next?.languageMedia?.includes('"generated"')?props.next:undefined} promptLength={prompt.length} timer={timer} content={rich?content:undefined} tools={(rich||revealed&&sorted.length>0)&&<><div className="pronounce-controls">
    {tracks?.includes('word')&&(revealed||locate||!generated&&side==='standard')&&speaker('word','Play pronunciation')}
    {revealed&&tracks?.includes('meaning')&&speaker('meaning','Play meaning')}{revealed&&tracks?.includes('example')&&speaker('example','Play example')}
    </div>{revealed&&audio.examples!=='none'&&sorted.length>0&&<div className="pronounce-controls">{example&&<small>{example.title}</small>}{example?.sourceType==='episode'&&!example.book.startsWith('assignment:')&&onContext&&<button onClick={()=>{stop();onContext(example)}}>Revisit conversation</button>}<button onClick={()=>{stop();changingExample.current=true;choose(index+1>=sorted.length?-1:index+1);}}>Change example</button></div>}{status&&<p role="status" className="audio-status">{status}</p>}</>}/>;
}
