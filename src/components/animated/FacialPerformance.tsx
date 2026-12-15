import {useLayoutEffect,useRef,useState} from 'react';
import {FACE_REST,INTENTIONS,sampleIntention,type FacePose,type FacialDirection,type PhysicalProfile} from '../../../functions/learning-content/src/facial-performance.js';

function crossfade(from:FacePose,to:FacePose,fraction:number){
 if(fraction>=1)return to;
 const t=fraction*fraction*(3-2*fraction),result={...to};
 for(const key of Object.keys(result) as (keyof FacePose)[])result[key]=from[key]*(1-t)+to[key]*t;
 return result;
}

/** Elapsed reader time, sampled at 30 fps only while a thought is changing.
 * The last drawing survives a long reading hold. A laboratory seek is pure. */
export function useFacialPerformance(cue:FacialDirection|undefined,profile:PhysicalProfile,beat:number,reduced:boolean,paused:boolean,rehearsalMs?:number){
 const [rendered,render]=useState<FacePose>();
 const clock=useRef<{key:string;elapsed:number;from:FacePose;last?:FacePose}>({key:'',elapsed:0,from:FACE_REST});
 const intention=cue&&Object.hasOwn(INTENTIONS,cue.intention)?cue.intention:undefined,intensity=cue?.intensity,delayMs=cue?.delayMs||0;
 useLayoutEffect(()=>{
  if(rehearsalMs!==undefined)return;
  const target=intention&&intensity?{intention,intensity,delayMs}:undefined;
  const id=target?[beat,intention,intensity,delayMs,profile.label].join('/'):'';
  const c=clock.current;
  if(c.key!==id){c.key=id;c.elapsed=0;c.from=c.last||FACE_REST;}
  if(!target&&!c.last)return;
  const end=target?INTENTIONS[target.intention].stages.at(-1)!.at*profile.tempo+delayMs:220;
  const publish=(ms:number)=>{
   const to=sampleIntention(target,ms,profile);
   c.last=!target&&ms>=end?undefined:crossfade(c.from,to,Math.min(1,ms/220));
   render(c.last);
  };
  if(reduced){c.elapsed=end;publish(end);return;}
  if(paused||c.elapsed>=end)return;
  let frame=0,last=performance.now(),publishedAt=-Infinity;
  const tick=(now:number)=>{
   if(!document.hidden)c.elapsed=Math.min(end,c.elapsed+Math.max(0,Math.min(80,now-last)));
   last=now;
   if(now-publishedAt>=32||c.elapsed>=end){publish(c.elapsed);publishedAt=now;}
   if(c.elapsed<end)frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[intention,intensity,delayMs,profile,beat,reduced,paused,rehearsalMs]);
 return rehearsalMs===undefined?rendered:cue?sampleIntention(cue,rehearsalMs,profile):undefined;
}

export function eyelidTransform(x:number,y:number,face?:FacePose){
 if(!face)return;
 // Keep both corners of the drawn eye anchored as the lids meet.
 const openness=Math.max(.07,1+face.lids*(face.lids<0?.96:.46));
 return `translate(${x} ${y}) scale(1 ${openness}) translate(${-x} ${-y})`;
}
export function browTransform(x:number,y:number,side:'left'|'right',face?:FacePose){
 if(!face)return;
 const raise=face[side],angle=(side==='left'?1:-1)*raise*10;
 return `translate(0 ${-raise*5.5}) rotate(${angle} ${x} ${y})`;
}
/** A two-corner lip spline keeps its expression while a voice opens the jaw. */
export function PerformanceMouth({face,x=0,y=0,voice=0,width=10}:{face:FacePose;x?:number;y?:number;voice?:number;width?:number}){
 const {smile,asym,cheek}=face;
 const open=Math.max(0,face.open)*6+(voice===2?6:voice===1?3.5:0);
 const surprise=Math.max(0,face.open-Math.max(0,smile));
 const w=width*(1+Math.max(0,smile)*.22-.55*surprise);
 const left=-smile*4+asym*3.6,right=-smile*4-asym*3.6;
 const centre=smile*5+1-surprise*4.8;
 const upper=`M ${-w} ${left} Q 0 ${centre} ${w} ${right}`;
 const lower=` Q ${w*.16} ${centre+open*(2+surprise*.8)} ${-w} ${left} Z`;
 return <g transform={`translate(${x} ${y})`} data-lip-curve={smile.toFixed(2)} strokeLinejoin="round" strokeLinecap="round">
  <path d={open>.48?upper+lower:upper} fill={open>.48?'#643e38':'none'}/>
  {open>3&&smile>.35&&<path d={`M ${-w*.72} ${left+1} Q 0 ${centre+1.6} ${w*.72} ${right+1}`} fill="none" stroke="#fff1da" strokeWidth={Math.min(2.6,open*.36)}/>}
  {cheek>.05&&<path d={`M ${w+2} ${right-3} q 3 -2 1 -4 M ${-w-2} ${left-3} q -2 -1 -1 -3`} opacity={cheek*.55} fill="none" strokeWidth=".95"/>}
 </g>;
}
