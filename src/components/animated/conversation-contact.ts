import {useLayoutEffect,useRef,useState,type RefObject} from 'react';

export type DeskTouch={actor:string;hand:'left'|'right';partner:string};
export function deskTouchAt(lines:string[],line:number|undefined):DeskTouch|undefined{
 if(!line||!lines.length)return;
 for(let n=Math.min(line-2,lines.length-1);n>=0;n--){
  const text=lines[n].trim();
  if(!text)continue;
  if(!text.startsWith('#'))break;
  const m=/^# touch ([A-Za-z][\w-]*) (left|right) ([A-Za-z][\w-]*) desk$/.exec(text);
  if(m&&m[1]!==m[3])return {actor:m[1],hand:m[2] as DeskTouch['hand'],partner:m[3]};
 }
}
type Reach={upper:number;forearm:number;mix:number;gap:number};
export function wristAngles(x:number,y:number,side:'left'|'right',palmOffset=0){
 const dx=x-(side==='left'?76:164),dy=y-213,d=Math.hypot(dx,dy);
 const lower=57+palmOffset;
 const span=Math.max(Math.abs(58-lower)+.01,Math.min(58+lower-.01,d));
 const elbow=(side==='left'?1:-1)*Math.acos(Math.max(-1,Math.min(1,(span*span-58*58-lower*lower)/(2*58*lower))));
 const upper=Math.atan2(-dx,dy)-Math.atan2(lower*Math.sin(elbow),58+lower*Math.cos(elbow));
 return {upper:upper*180/Math.PI,forearm:elbow*180/Math.PI,gap:Math.max(0,d-span)};
}
// Register the wrist against a point in a different SVG. Screen matrices
// include both the camera and each puppet's own rotations and scale.
export function useDeskTouch(root:RefObject<SVGSVGElement|null>,cue:DeskTouch|undefined,beat:number,manual:number|undefined,reduced:boolean,paused:boolean){
 const [sample,setSample]=useState<Reach|null>(null),clock=useRef({id:'',time:0});
 const side=cue?.hand==='right'?'left':'right',partner=cue?.partner;
 useLayoutEffect(()=>{
  if(!partner){setSample(null);return;}
  const svg=root.current,stage=svg?.closest('.story-stage');
  const arm=svg?.querySelector<SVGGElement>('[data-arm="'+side+'"]');
  const target=stage?.querySelector<SVGGraphicsElement>('[data-actor="'+partner+'"] [data-desk-touch]');
  if(!arm||!target){setSample(null);return;}
  const id=[beat,side,partner].join('/');
  if(clock.current.id!==id)clock.current={id,time:0};
  let raf=0,previous=performance.now(),lastPublish=-Infinity;
  const update=(t:number)=>{
   const transform=arm.getScreenCTM(),object=target.getScreenCTM();if(!transform||!object)return;
   const b=target.getBBox(),p=new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(object).matrixTransform(transform.inverse());
   const angles=wristAngles(p.x,p.y,side,4),u=Math.min(1,Math.max(0,(t-240)/710));
   const mix=u*u*(3-2*u);
   setSample(old=>old&&old.mix===mix&&Math.abs(old.upper-angles.upper)<.05&&Math.abs(old.forearm-angles.forearm)<.05?old:{...angles,mix});
  };
  const current=()=>manual??(reduced?1700:clock.current.time);
  const tick=(t:number)=>{
   if(!document.hidden)clock.current.time=Math.min(1700,clock.current.time+Math.min(90,t-previous));previous=t;
   if(t-lastPublish>30||clock.current.time===1700){update(current());lastPublish=t;}
   if(clock.current.time<1700)raf=requestAnimationFrame(tick);
  };
  update(current());
  if(manual===undefined&&!paused&&!reduced&&clock.current.time<1700)raf=requestAnimationFrame(tick);
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(()=>update(current()));
  if(stage)observer?.observe(stage);
  return ()=>{cancelAnimationFrame(raf);observer?.disconnect();};
 },[root,side,partner,beat,manual,reduced,paused]);
 return cue?sample:null;
}
