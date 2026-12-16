import {type AudioSettings,type Track,type LanguageMedia,trackFor} from './card-media';
import {localPreview,hasClip,permitted,readClip,discardClip} from './pronunciation-pack';
import type {FlashcardCard} from '@/types';

let context:AudioContext|undefined;
function audioContext(){
  if(!window.AudioContext)throw Error('Audio playback is unavailable.');
  return context??=new AudioContext();
}
export function prepareSound(){
  try {void audioContext().resume().catch(()=>{});}catch{/* Local speech can still work. */}
  window.speechSynthesis?.getVoices();
}
export function localVoice(lang?:string,preferred=''){
  if(!lang)return undefined;
  const voices=window.speechSynthesis?.getVoices().filter(v=>v.localService)||[];
  const locale=({'zh':'zh-cn',cmn:'zh-cn'} as Record<string,string>)[lang.toLowerCase()]||lang.replaceAll('_','-').toLowerCase();
  const favorite=voices.find(v=>v.voiceURI===preferred && v.lang.replaceAll('_','-').toLowerCase()===locale);
  if(favorite)return favorite;
  const exact=voices.find(v=>v.lang.replaceAll('_','-').toLowerCase()===locale);
  if(exact||locale.startsWith('zh')||locale.startsWith('yue'))return exact;
  return voices.find(v=>v.lang.split(/[-_]/)[0].toLowerCase()===locale.split('-')[0]);
}
export async function canPlay(owner:string,card:FlashcardCard,kind:Track,m:LanguageMedia){
  const {text,asset,lang}=trackFor(card,m,kind);
  if(!text)return false;
  if(localPreview(owner,asset)||localVoice(lang))return true;
  return !!asset&&permitted(asset)&&(navigator.onLine||await hasClip(owner,asset).catch(()=>false));
}
export function cancellable(signal:AbortSignal,start:(finish:(e?:Error)=>void)=>()=>void){
  return new Promise<void>((resolve,reject)=>{
    signal.throwIfAborted();
    let cleanup:(()=>void)|undefined,done=false;
    const abort=()=>finish(new DOMException('Stopped','AbortError'));
    function finish(error?:Error){
      if(done)return;done=true;signal.removeEventListener('abort',abort);cleanup?.();
      if(error)reject(error);else resolve();
    }
    signal.addEventListener('abort',abort,{once:true});
    try{cleanup=start(finish);if(done)cleanup();}catch(e){finish(e as Error);}
  });
}
export const gap=(ms:number,signal:AbortSignal)=>cancellable(signal,finish=>{
  const timer=setTimeout(finish,ms);return ()=>clearTimeout(timer);
});
const blocked=()=>new DOMException('Press Replay to enable sound.','NotAllowedError');
export const isBlocked=(e:unknown)=>e instanceof Error&&e.name==='NotAllowedError';
async function say(text:string,voice:SpeechSynthesisVoice,p:AudioSettings,signal:AbortSignal){
  await cancellable(signal,finish=>{
    const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=p.speed;u.volume=p.volume;
    u.onend=()=>finish();u.onerror=e=>finish(e.error==='not-allowed'?blocked():Error('Device voice interrupted.'));
    const timer=setTimeout(()=>finish(Error('Device voice timed out.')),Math.min(45000,5000+text.length*550/p.speed));
    window.speechSynthesis.speak(u);
    return ()=>{clearTimeout(timer);u.onend=u.onerror=null;window.speechSynthesis.cancel();};
  });
}
async function recording(owner:string,card:FlashcardCard,asset:string,p:AudioSettings,signal:AbortSignal,decoded:{buffer?:AudioBuffer}){
  const ctx=audioContext();
  if(ctx.state!=='running'){
    // A suspended resume promise can remain pending until a gesture.
    void ctx.resume().catch(()=>{});await gap(80,signal);
    if(String(ctx.state)!=='running')throw blocked();
  }
  if(!decoded.buffer){
    const blob=await readClip(owner,{ref:asset,card},signal);
    try{decoded.buffer=await ctx.decodeAudioData(await blob.arrayBuffer());}
    catch{await discardClip(owner,asset);throw Error('Recording cannot be played.');}
  }
  const buffer=decoded.buffer;
  signal.throwIfAborted();
  await cancellable(signal,finish=>{
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;source.playbackRate.value=p.speed;gain.gain.value=p.volume;
    source.connect(gain);gain.connect(ctx.destination);
    source.onended=()=>finish();
    const interrupted=()=>{if(ctx.state!=='running')finish(Error('Playback interrupted.'));};
    ctx.addEventListener('statechange',interrupted);
    const timer=setTimeout(()=>finish(Error('Playback interrupted.')),buffer.duration*1000/p.speed+2500);
    source.start();
    return ()=>{clearTimeout(timer);ctx.removeEventListener('statechange',interrupted);source.onended=null;source.stop();source.disconnect();gain.disconnect();};
  });
}
export async function playTrack(owner:string,card:FlashcardCard,m:LanguageMedia,kind:Track,p:AudioSettings,reps:number,signal:AbortSignal){
  const {asset,text,lang}=trackFor(card,m,kind);
  if(!text||p.volume===0)throw Error('Pronunciation is unavailable or muted.');
  const voice=localVoice(lang,p.voiceURI),sources:(()=>Promise<void>)[]=[];
  if(voice)sources.push(()=>say(text,voice,p,signal));
  if(asset&&(permitted(asset)||localPreview(owner,asset))){
    const decoded:{buffer?:AudioBuffer}={};
    const play=()=>recording(owner,card,asset,p,signal,decoded);
    if(p.deviceFirst&&!m.variant)sources.push(play);else sources.unshift(play);
  }
  if(!sources.length)throw Error('Pronunciation unavailable.');
  let source=0;
  for(let rep=0;rep<reps;rep++){
    if(rep)await gap(p.gap,signal);
    while(true){
      signal.throwIfAborted();
      try{await sources[source]();break;}
      catch(e){if(signal.aborted||isBlocked(e)||++source===sources.length)throw e;}
    }
  }
}
