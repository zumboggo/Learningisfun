import {createContext,useContext} from 'react';
import type {ChairFrame} from '../../../functions/learning-content/src/chair-motion.js';
import {legGeometry} from './character-geometry';

export const ChairRigContext=createContext<{frame:ChairFrame;overlay:boolean}|undefined>(undefined);
export const useChairRig=()=>useContext(ChairRigContext);

/** The ankle is fixed in world coordinates during support. A tapered continuous
 * trouser outline wraps both fixed-length bones and rounds the patella. */
export function ChairLegs({frame,overlay,cloth,shoes,ink,highlight}:{frame:ChairFrame;overlay:boolean;cloth:string;shoes:string;ink:string;highlight:string}){
 const {root,drop,sitting}=frame;
 return <g strokeLinejoin="round" strokeLinecap="round">
 {(['left','right'] as const).map((side,i)=>{
  const foot=frame.feet[side],offset=foot.x-root-(i?22:-22);
  const g=legGeometry(side,drop,offset,1,foot.lift);
  const A={x:g.x,y:g.y},B={x:g.kx,y:g.ky},C={x:g.fx,y:g.fy};
  const n1={x:(B.y-A.y)/109,y:(A.x-B.x)/109},n2={x:(C.y-B.y)/109,y:(B.x-C.x)/109};
  const p=(q:typeof A,n:typeof A,width:number)=>`${q.x+n.x*width} ${q.y+n.y*width}`;
  const thigh={x:(A.x+B.x)/2,y:(A.y+B.y)/2},shin={x:(B.x+C.x)/2,y:(B.y+C.y)/2};
  const heel=-17-17*frame.exitTurn,toe=35-18*frame.exitTurn;
  const laces=5-15*frame.exitTurn;
  const axis=`M${A.x} ${A.y} L${B.x} ${B.y} L${C.x} ${C.y}`;
  return <g key={side} data-chair-leg={side}>
   <path d={`M${p(A,n1,21)} Q${p(thigh,n1,20)} ${p(B,n1,15)} Q${p(B,n2,16)} ${p(shin,n2,13)} L${p(C,n2,11)} L${p(C,n2,-12)} Q${p(shin,n2,-14)} ${p(B,n2,-13)} Q${p(B,n1,-15)} ${p(thigh,n1,-18)} L${p(A,n1,-21)} Z`} fill={cloth} stroke={ink} strokeWidth="2.3"/>
   <path d={`M${p(thigh,n1,13)} Q${p(B,n1,11)} ${p(B,n2,9)} M${p(B,n2,-6)} q7 5 14 2 M${p(C,n2,-9)} l17 -2`} fill="none" stroke={highlight} opacity={.32+.16*sitting} strokeWidth="1.5"/>
   <g transform={`translate(${C.x} ${C.y})`} data-chair-ankle={side}>
    <path d={`M-12 -7Q-3 -4 9 -8Q13 0 ${toe-5} 4Q${toe+3} 6 ${toe} 11Q${toe-2} 15 ${toe-11} 15H${heel+3}Q${heel-2} 13 ${heel} 7Q${heel+1} 3 -13 -3Z`} fill={shoes} stroke={ink} strokeWidth="2.2"/>
    <path d={`M${heel+2} 10Q1 14 ${toe-3} 10M${laces} -3l8 2m-4 1 9 2`} fill="none" stroke={highlight} opacity=".65" strokeWidth="1.4"/>
   </g>
   {overlay&&<g fill="#fff1aa" stroke="#18766f" strokeWidth="2.2" data-chair-joints={side}><path d={axis} strokeDasharray="4 4" fill="none"/>{[A,B,C].map((j,k)=><circle key={k} cx={j.x} cy={j.y} r="3.8"/>)}</g>}
  </g>;
 })}
 <circle data-chair-pelvis="seat" cx="120" cy={365+drop} r="0"/>
 <path d={`M78 ${335+drop}Q119 ${326+drop} 161 ${335+drop}L158 ${355+drop}Q148 ${369+drop} 131 ${365+drop}L103 ${365+drop}Q86 ${365+drop} 81 ${353+drop}Z`} fill={cloth} stroke={ink} strokeWidth="2.2"/>
 {sitting>.15&&<path d={`M88 ${348+drop}Q101 ${357+drop} 115 ${355+drop}m12 1q14 1 20 -6`} fill="none" stroke={highlight} opacity={sitting*.45} strokeWidth="1.4"/>}
 </g>;
}

export function ChairHand({side,frame,wx,wy,b,skin,ink}:{side:'left'|'right';frame:ChairFrame;wx:number;wy:number;b:number;skin:string;ink:string}){
 const a=frame.arms[side],curl=a.grip,rest=a.support;
 const angle=(b*180/Math.PI)*(1-Math.max(curl,rest))-frame.tilt*Math.max(curl,rest)-72*rest;
 const finger=19-10*curl+3*rest;
 return <g transform={`translate(${wx} ${wy}) rotate(${angle})`} data-chair-wrist={side} data-hand={a.shape}>
  <circle data-chair-fingers={side} cx="0" cy="5" r="0"/>
  <g transform={side==='left'?'scale(-1 1)':undefined}>
   <path d={`M-6 -5Q-10 -1 -9 5L-11 12Q-11 16 -8 15L-5 10L-5 ${finger}Q-4 ${finger+5} -1 ${finger+1}Q2 ${finger+6} 4 ${finger}Q7 ${finger+2} 8 ${finger-3}L9 8Q10 3 7 -2L5 -5Z`} fill={skin} stroke={ink} strokeWidth="1.5"/>
   <path d={`M-1 11L-1 ${finger}M3 11L4 ${finger-1}M6 10L7 ${finger-3}`} stroke={ink} opacity=".55" strokeWidth=".85" fill="none"/>
   {curl>.3&&<g opacity={curl} fill={skin} stroke={ink} strokeWidth=".9"><path d="M-7 4Q-5 1 -2 2L3 4Q6 7 4 9Q2 10 0 7L-4 6Z"/><path d="M-5 9Q-3 7 -1 9L3 13Q4 15 2 16L-4 13Z"/></g>}
   {curl>.05&&<path d="M-8 11Q-9 5 -3 3L3 3Q6 4 5 6L-2 7L-4 12Z" fill={skin} stroke={ink} strokeWidth="1.15" opacity={curl}/>}
  </g>
 </g>;
}
