import {useEffect,useState} from 'react';
import type {IllustrationDrawing} from '../../../functions/learning-content/src/seated-illustration.js';

type Plates={base:string;head:string;torso:string};
const cache=new WeakMap<IllustrationDrawing,Map<string,Promise<Plates>>>();

// Isolate opaque artwork once at its original resolution. Mobile WebKit can
// then move the head without re-painting a full character through a live mask.
async function prepare(d:IllustrationDrawing,src:string,station:boolean):Promise<Plates>{
 const art=new Image();art.src=src;await art.decode();
 const canvas=document.createElement('canvas');canvas.width=art.naturalWidth;canvas.height=art.naturalHeight;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('No illustration canvas');
 ctx.scale(canvas.width/d.width,canvas.height/d.height);
 function layer(paths:string[],base=false){
  ctx!.clearRect(0,0,d.width,d.height);ctx!.save();
  if(base){ctx!.drawImage(art,0,0,d.width,d.height);ctx!.globalCompositeOperation='destination-out';ctx!.lineWidth=1.3;}
  for(const outline of paths){const path=new Path2D(outline);ctx!.fill(path);if(base)ctx!.stroke(path);}
  if(!base){ctx!.globalCompositeOperation='source-in';ctx!.drawImage(art,0,0,d.width,d.height);}
  ctx!.restore();return canvas.toDataURL('image/png');
 }
 try{return {base:layer([d.head,d.torso,...(station?[d.cutTether,...[d.near,d.far].flatMap(a=>[a.upper,a.lower,a.originalHand])]:[])],true),head:layer([d.head]),torso:layer([d.torso])};}
 finally{canvas.width=canvas.height=0;}
}
export function useIllustrationPlates(d:IllustrationDrawing,src:string,station:boolean){
 const [ready,setReady]=useState<{src:string;d:IllustrationDrawing;station:boolean;value:Plates}>();
 useEffect(()=>{
  if(!src||typeof Path2D==='undefined'||typeof Image.prototype.decode!=='function')return;
  const entries=cache.get(d)??new Map<string,Promise<Plates>>();cache.set(d,entries);
  const key=(station?'station:':'free:')+src;let pending=entries.get(key);
  if(!pending){pending=prepare(d,src,station);entries.set(key,pending);}
  let mounted=true;pending.then(value=>{if(mounted)setReady({src,d,station,value});}).catch(()=>{entries.delete(key);});
  return()=>{mounted=false;};
 },[d,src,station]);
 return ready?.d===d&&ready.src===src&&ready.station===station?ready.value:undefined;
}
