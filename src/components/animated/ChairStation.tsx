import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {chairDuration,sampleChair,type ChairAction,type ChairStyle,type ChairPhase,type ChairHold,type ChairStation,type ChairFrame} from '../../../functions/learning-content/src/chair-motion.js';
import type {StageMark} from '../../../functions/learning-content/src/cinematic-stage.js';
import {ChairRigContext} from './chair-rig';

function Seat({f,x,id,compression=0}:{f:ChairStation;x:number;id:string;compression?:number}){
 const floor=579,y=floor-f.seatHeight,l=-f.seatDepth*.43,r=f.seatDepth*.55,top=y-f.backHeight;
 return <g transform={`translate(${x} 0)`} data-chair-furniture={id} stroke="#493c32" strokeWidth="2.1" strokeLinejoin="round">
  <ellipse cx="5" cy={floor+1} rx={f.seatDepth*.70} ry="6" fill="#493a29" opacity=".16" stroke="none"/>
  <path d={`M${l+5} ${y-3} L${l-1} ${floor-5}h7l8 -118 M${r-15} ${y-7}l5 125h7l-3 -127`} fill="#806148"/>
  <path d={`M${l-7} ${top-4}q4 -6 10 -3l7 11 3 ${f.backHeight+3} -5 ${f.seatHeight}h-8l3 -130Z`} fill="#9c7453"/>
  <path d={`M${l-6} ${top+1}q9 -6 27 -2l18 10v29l-16 -1 -29 -12Z`} fill="#ab825a"/>
  <path d={`M${l+1} ${top+5}q10 -3 23 0l8 5m-29 4 27 8`} fill="none" stroke="#cba17a" strokeWidth="2"/>
  <path d={`M${l} ${y}l16 -5 ${f.seatDepth-20} 2 6 8 -18 8 -${f.seatDepth-19} -5Z`} fill="#a27b51"/>
  <path transform={`translate(0 ${compression})`} d={`M${l} ${y}q20 -4 ${f.seatDepth-8} 1l4 5q-40 4 -${f.seatDepth-5} -1Z`} fill="#6f8877"/>
  <path d={`M${r-10} ${y+9}l5 ${f.seatHeight-8}h8l-4 -${f.seatHeight-7}Z`} fill="#aa8058"/>
  <path d={`M${l+4} ${floor-34}l${f.seatDepth-3} 2`} fill="none" stroke="#916f50" strokeWidth="4"/>
  <circle data-chair-target="rail" cx={l} cy={top+11} r="0"/>
  <circle data-chair-target="seat" cx="11" cy={y+compression} r="0"/>
 </g>;
}
function Desk({f}:{f:ChairStation}){
 const y=579-f.deskHeight;
 return <g data-desk-furniture="worktop" stroke="#4f4033" strokeLinejoin="round" strokeWidth="2.2">
  <ellipse cx="198" cy="579" rx="132" ry="7" fill="#4e3d29" opacity=".11" stroke="none"/>
  <path d={`M17 ${y-5}h8l-2 231h-8Zm205 1h10l7 231h-8Z`} fill="#907351"/>
  <path d={`M70 ${y+11}h12l-6 ${579-y-11}H65Zm184 -3h12l7 ${579-y-8}h-12Z`} fill="#927255"/>
  <path d={`M54 ${y+5}l205 -4 -1 24 -198 5Z`} fill="#917052"/>
  <path d={`M-36 ${y-15}l26 -6 237 12 43 13 -4 6 -210 8Z`} fill="#bc9a70"/>
  <path d={`M-28 ${y-4}l88 17 198 -7 M62 ${y+19}l195 -8`} fill="none" stroke="#d5b68e" strokeWidth="2"/>
  <path d={`M151 ${y-5}l32 -1 19 5 -33 1Z`} fill="#ebe4c7" stroke="#9e8a69" strokeWidth="1.2"/>
 </g>;
}
export function EmptyChair({station,id,side}:{station:ChairStation;id:string;side:'left'|'right'}){
 return <svg viewBox="0 0 240 600" aria-hidden="true" style={{height:'100%',width:'100%',overflow:'visible'}}><g transform={`translate(120 0) scale(${side==='right'?-1:1} 1)`}><Desk f={station}/><Seat f={station} id={id} x={0}/></g></svg>;
}
function useChairClock(id:string,end:number,manual:number|undefined,paused:boolean,reduced:boolean,animated:boolean){
 const [sample,setSample]=useState({id,ms:0}),elapsed=useRef({id,ms:0});
 useEffect(()=>{
  if(elapsed.current.id!==id)elapsed.current={id,ms:0};
  if(manual!==undefined||reduced||paused||!animated)return;
  let raf=0,last:number|undefined;
  const tick=(now:number)=>{
   if(last!==undefined)elapsed.current.ms=Math.min(end,elapsed.current.ms+Math.min(80,Math.max(0,now-last)));
   last=now;setSample({id,ms:elapsed.current.ms});if(elapsed.current.ms<end)raf=requestAnimationFrame(tick);
  };
  raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);
 },[id,manual,paused,reduced,end,animated]);
 return Math.max(0,Math.min(end,!animated?end:manual??(reduced?end:sample.id===id?sample.ms:0)));
}
export default function ChairActor({hold,cue,station,anchor,origin,actor,cursor,paused,reduced,manual,overlay=false,children}:{hold:ChairHold;cue?:{action:ChairAction;fromPhase:ChairPhase;fromStyle?:ChairStyle;line:number};station:ChairStation;anchor:StageMark;origin:StageMark;actor:string;cursor:number;paused:boolean;reduced:boolean;manual?:number;overlay?:boolean;children:ReactNode}){
 const shell=useRef<SVGSVGElement>(null),[entry,setEntry]=useState(-305),dir=hold.side==='right'?-1:1;
 useLayoutEffect(()=>{
  const svg=shell.current,world=svg?.closest<HTMLElement>('.story-world');if(!svg||!world)return;
  const update=()=>{if(world.clientHeight){const factor=600/(anchor.scale*world.clientHeight);setEntry((origin.x-anchor.x)*world.clientWidth/100*factor*dir);}};
  update();if(typeof ResizeObserver==='undefined')return;const o=new ResizeObserver(update);o.observe(world);return()=>o.disconnect();
 },[anchor,origin,dir]);
 const action=cue?.action||(hold.phase==='seated'?'sit':hold.phase==='ready'?'hesitate':'cycle');
 const from=cue?.fromPhase||'away',end=chairDuration(action,from),id=actor+'/'+cursor+'/'+(cue?.line||0)+'/'+action;
 const ms=useChairClock(id,end,manual,paused,reduced,!!cue);
 const f=sampleChair({action,fromPhase:from,fromStyle:cue?.fromStyle,ms,style:hold.style,profile:hold.profile,furniture:station,entry});
 const nearOrigin=f.t<2?1-Math.min(1,f.t/2):f.t>21.85?Math.min(1,(f.t-21.85)/2.75):0;
 const scale=1+(origin.scale/anchor.scale-1)*nearOrigin;
 const height=(origin.y-anchor.y)*6/anchor.scale*nearOrigin+600*(1-scale);
 return <svg ref={shell} aria-label={actor+' · '+f.phase} role="img" data-chair-phase={f.phase} data-chair-ms={Math.round(ms)} data-chair-done={ms>=end||undefined}
  viewBox="0 0 240 600" style={{height:'100%',width:'100%',overflow:'visible'}}>
  <g transform={`translate(120 0) scale(${dir} 1)`}><Desk f={station}/><Seat f={station} id={hold.object} x={f.chairX} compression={f.compression}/>
  <g transform={`translate(${f.root} ${height}) scale(${scale}) translate(-120 0)`}>
   <ChairRigContext.Provider value={{frame:f,overlay}}><svg width="240" height="600" overflow="visible">{children}</svg></ChairRigContext.Provider>
  </g>{overlay&&<Targets frame={f}/>}
  </g>
 </svg>;
}
function Targets({frame:f}:{frame:ChairFrame}){
 const targets=[[f.rail+f.chairX,f.gripY],[f.seatX,f.seatY],[f.root,348+f.drop],[f.feet.left.x,579],[f.feet.right.x,579]];
 return <g data-chair-targets="true" fill="none" stroke="#00786d" strokeWidth="1.8" pointerEvents="none">
  {targets.map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}><circle r="5" stroke="#ffe592" strokeWidth="3"/><path d="M-8 0H8 M0 -8V8"/></g>)}
  <path d={`M${f.root} ${f.seatY+6}V580`} strokeDasharray="4 5" opacity=".65"/>
 </g>;
}
