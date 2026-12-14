import {makeTake,sampleTake,pairs,starts,duration} from './fixture.mjs';
import * as adapter from 'exchange-adapter';
import {sampleRig} from './sample-rig.js';
import './host.css';

const data=JSON.parse(document.getElementById('take').textContent);
const {renderer,stageAssets,plates}=data;
for(const group of Object.values(plates))for(const plate of [group.background,group.foreground,...group.actors.flatMap(a=>[a.body,...Object.values(a.bodies||{}),...Object.values(a.faces)])])plate.src=data.images[plate.src];
data.images.length=0;
const $=id=>document.getElementById(id),stage=$('exchange-stage');
const reducePref=matchMedia('(prefers-reduced-motion: reduce)');
const params=new URLSearchParams(location.search);
let cast, take, instance, mountPoint, current, timeMs=0, settled=false, playing=false, restored=null, handle=0, last=0, reduced=reducePref.matches, serial=0;
function render(){
  if(!instance)return;
  current=sampleTake(take,timeMs,settled||reduced,restored);
  instance.draw(renderer==='native'?current:sampleRig(current,plates[cast]));
  $('timeline').value=timeMs;
  $('time').textContent=(timeMs/1000).toFixed(2)+' / 20.00 s';
  $('dialogue').textContent=(current.beat.node.actor==='I'?'':(take.pack.assets.characters[current.beat.node.actor]?.name||current.beat.node.actor)+' · ')+current.beat.node.text;
  $('prev').disabled=current.step===0;$('next').disabled=current.step===6;
  $('play').textContent=playing?'Pause':timeMs>=duration?'Replay':'Play';
  $('play').disabled=reduced;$('motion').checked=reduced;
}
function pause(){playing=false;cancelAnimationFrame(handle);if(instance)render();}
function seek(ms){if(!Number.isFinite(ms))throw TypeError('Expected a finite time');timeMs=Math.max(0,Math.min(duration,ms));settled=false;restored=null;last=performance.now();render();}
function tick(now){if(!playing)return;timeMs=Math.min(duration,timeMs+(now-last));last=now;settled=false;restored=null;if(timeMs===duration)playing=false;render();if(playing)handle=requestAnimationFrame(tick);}
function play(){if(!instance||playing||reduced)return;if(timeMs>=duration)seek(0);playing=true;last=performance.now();render();handle=requestAnimationFrame(tick);}
function next(){if(!instance)return;pause();seek(starts[Math.min(6,current.step+1)]);}
function back(){if(!instance)return;pause();seek(starts[Math.max(0,current.step-1)]);}
function save(){if(!current)throw Error('The take is loading.');return {version:1,cast,seed:7,steps:Array(current.step).fill(null)};}
async function restore(mark){
  if(mark?.version!==1||!Object.hasOwn(pairs,mark.cast)||mark.seed!==7||!Array.isArray(mark.steps)||mark.steps.length>6||mark.steps.some(v=>v!==null))throw Error('Invalid bookmark');
  if(cast!==mark.cast)await setCast(mark.cast);
  pause();timeMs=starts[mark.steps.length];restored=take.restore(mark.steps.length);settled=true;render();
}
function setReduced(value){reduced=!!value;pause();render();}
async function setCast(name){
  if(!Object.hasOwn(pairs,name))throw Error('Unknown cast');
  const epoch=++serial;
  pause();
  const nextTake=makeTake(stageAssets,name);
  const slot=document.createElement('div');slot.style.cssText='position:absolute;inset:0;visibility:hidden';stage.append(slot);
  let candidate;
  try {candidate=await adapter.mount(slot,plates?.[name],nextTake);}
  catch(error){slot.remove();if(epoch!==serial)return;$('cast').value=cast||name;throw error;}
  if(epoch!==serial){candidate.destroy();slot.remove();return;}
  instance?.destroy();mountPoint?.remove();mountPoint=slot;slot.style.visibility='';
  cast=name;$('cast').value=name;take=nextTake;instance=candidate;
  settled=false;restored=null;timeMs=0;render();
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
}
function snapshot(){return {timeMs,step:current.step,phase:current.phase,owner:current.owner,cast,renderer,reduced,playing,inspection:instance.inspect()};}
function resize(){const scale=$('frame').clientWidth/960;stage.style.transform='scale('+scale+')';}
resize();new ResizeObserver(resize).observe($('frame'));
$('play').onclick=()=>playing?pause():play();$('prev').onclick=back;$('next').onclick=next;
$('timeline').oninput=e=>{pause();seek(e.target.valueAsNumber);};
$('cast').onchange=e=>setCast(e.target.value);$('motion').onchange=e=>setReduced(e.target.checked);
$('hide').onchange=e=>{$('dialogue').style.visibility=e.target.checked?'hidden':'visible';};
let bookmark;
$('save').onclick=()=>{bookmark=save();try{localStorage.setItem('pencil-render-trial',JSON.stringify(bookmark));}catch{} $('status').textContent='Saved at beat '+(current.step+1)+'.';$('restore').disabled=false;};
try{bookmark=JSON.parse(localStorage.getItem('pencil-render-trial'));}catch{}
$('restore').disabled=!bookmark;$('restore').onclick=()=>restore(bookmark).then(()=>{$('status').textContent='Restored the settled pose.';});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause();});
reducePref.addEventListener('change',e=>setReduced(e.matches));
const controls=document.querySelectorAll('main button,main input,main select');
for(const control of controls)control.disabled=true;
const ready=setCast(params.get('cast')==='recast'?'recast':'primary').then(()=>{
  for(const control of controls)control.disabled=false;
  $('restore').disabled=!bookmark;render();
});
ready.catch(e=>{$('status').textContent='Could not open the trial. '+e.message;});
window.exchange={ready,seek,play,pause,next,back,save,restore,setCast,setReduced,snapshot,
  selectRenderer:async name=>{if(name!==renderer)throw Error('Open the '+name+' edition to change renderer.');}};
