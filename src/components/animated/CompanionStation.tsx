import {createContext,memo,useContext,useId,type ReactNode} from 'react';
import {ANIMAL_DURATIONS,carrierReachPoint,sampleAnimal,type AnimalCue,type AnimalFrame,type CompanionState} from '../../../functions/learning-content/src/animal-motion.js';
import {useStageCueClock} from './stage-cue-clock';
import {CatDrawing,type CatPalette} from './CompanionCat';

const AnimalRig=createContext<{frame:AnimalFrame;id:string}|null>(null);
export const useAnimalRig=()=>useContext(AnimalRig);
const idle=sampleAnimal();
const shellStyle={width:'100%',height:'100%',overflow:'visible'} as const;

const BasketBack=memo(function BasketBack(){return <g data-loss-bin="true" stroke="#3e4c4c" strokeWidth="1.6">
 <ellipse cx="-93" cy="577" rx="33" ry="4.5" fill="#4b493a" opacity=".16" stroke="none"/>
 <path d="M-119 504Q-93 494 -67 504L-73 568Q-91 578 -111 569Z" fill="#667678"/><ellipse cx="-93" cy="504" rx="26" ry="7.5" fill="#28383e"/>
 </g>;});
const BasketFront=memo(function BasketFront(){return <g strokeLinejoin="round"><path d="M-119 504Q-94 517 -67 504L-73 568Q-92 577 -111 569Z" fill="#657678" stroke="#384a4f" strokeWidth="1.6"/><path d="M-116 510q22 9 46 0m-39 7 5 44m8 -43 1 47m9 -46 -2 45m8 -48 -3 43" fill="none" stroke="#99a3a0" strokeWidth="1.5" opacity=".85"/></g>;});
export function FixedPackingBin(){return <svg aria-hidden="true" viewBox="0 0 240 600" style={shellStyle}><BasketBack/><BasketFront/></svg>;}
export function ExitFixture(){return <svg viewBox="0 0 240 600" style={shellStyle} aria-hidden="true"><g data-exit-fixture="door">
 <path d="M-181 9L11 24V570L-181 600Z" fill="#354847" stroke="#283736" strokeWidth="5"/>
 <path d="M-171 21L2 33V560L-171 587Z" fill="#435854" stroke="#8e9581" strokeWidth="2"/>
 <path d="M-156 41L-15 49V231L-156 230Z" fill="#344c50" stroke="#283d3d" strokeWidth="5"/>
 <path d="M-152 44l133 8v174l-133 -.8Z" fill="#4b6262" stroke="#778b80" strokeWidth="2"/>
 <path d="M-148 48l97 6 -98 111Zm35 179 93 -128v22l-74 106Z" fill="#839b95" opacity=".16"/>
 <path d="M-157 329L-15 324V535L-157 551Z" fill="#394d49" stroke="#283c38" strokeWidth="5"/>
 <path d="M-151 334l131 -5v199l-131 16Z" stroke="#718073" fill="none" strokeWidth="1.8"/>
 <path d="M6 25l10 1v545l-10 2Z" fill="#293c39" stroke="#8d8d75" strokeWidth="1.4"/>
 <rect x="-10" y="251" width="18" height="61" rx="5" fill="#a89468" stroke="#343e38" strokeWidth="1.8"/>
 <circle cx="-1" cy="258" r="1.4" fill="#e4cfa0"/><circle cx="-1" cy="304" r="1.35" fill="#4a5145"/>
 <path d="M0 273q6 0 6 6v4q0 3 -6 4l-41 5q-6 0 -6 -5t6 -6Z" fill="#d5c298" stroke="#3a423b" strokeWidth="2"/>
 <path d="M-39 282l36 -5" stroke="#f6e0b6" strokeWidth="2" fill="none"/>
 <path d="M-3 295q1 -4 4 -.6l-.8 5h-2.8Z" fill="#414b40"/>
 <circle data-exit-socket="handle" cx={carrierReachPoint.x} cy={carrierReachPoint.y} r="0"/>
 </g></svg>;}
const CaseBack=memo(function CaseBack(){return <g data-carrier-shell="back" strokeLinejoin="round">
 <path d="M-61 499Q-62 486 -53 480L-29 468Q-23 464 -15 465L65 467Q76 467 83 477L97 492 100 555Q100 566 90 571L60 577 -57 571Z" fill="#404854" stroke="#30343c" strokeWidth="3"/>
 <path d="M-53 485l29 -16 86 1 17 11 -33 11Z" fill="#58616b" stroke="#333a42" strokeWidth="1.5"/>
 <path d="M-1 477l1 -16q1 -9 10 -9h16q7 0 8 8v17" fill="none" stroke="#282f38" strokeWidth="7" strokeLinecap="round"/><path d="M1 466v-4q0 -7 8 -7h17" fill="none" stroke="#848a86" strokeWidth="2.1"/>
 <path d="M40 493Q43 480 55 478l17 -1q13 0 19 16l5 62q0 6 -8 9l-42 7Z" fill="#232c34" stroke="#1c242c" strokeWidth="2"/>
 <path d="M47 557l43 -8 4 11 -47 10Z" fill="#666860"/>
 </g>;});
const CaseSide=memo(function CaseSide(){return <g data-carrier-shell="side" strokeLinejoin="round">
 <path d="M-59 489l99 4 7 79 -101 -4q-4 0 -5 -7Z" fill="#424c59" stroke="#2e3640" strokeWidth="2.3"/>
 <path d="M-59 532l103 4 2 27 -101 -1Z" fill="#394352"/>
 <path d="M-52 500l82 2 1 24 -82 -2Z" fill="#252f3a" stroke="#59626a" strokeWidth="1.6"/>
 {[-45,-33,-21,-9,3,15,25].map((x,i)=><path key={x} d={`M${x} ${500+i*.3}l1.6 23`} stroke="#758087" strokeWidth="2.6"/>)}
 <path d="M-57 538l99 3m-96 26 99 4" stroke="#79818a" strokeWidth="2.6" fill="none"/>
 <rect x="-26" y="539" width="15" height="7" rx="2" fill="#a79b78" stroke="#444852" strokeWidth="1.2"/>
 </g>;});
function Gate({closed}:{closed:number}){
 const x=91-46*closed,width=5+45*closed,top=488+closed*4;
 return <g data-carrier-gate={closed.toFixed(3)} transform={`translate(${x} ${top})`} strokeLinecap="round">
  <path d={`M0 0Q${width*.2} -4 ${width-3} -6L${width} 66 ${2} 76Z`} fill="#59626c" fillOpacity={.05+.08*closed} stroke="#737e85" strokeWidth={1.8+closed*.6}/>
  {[.13,.32,.51,.7,.88].map(r=><path key={r} d={`M${width*r} ${-r*5}L${width*r+1.4} ${73-r*7}`} stroke="#9caaa9" strokeWidth={2.2}/>)}
  <path d={`M1 21l${width-2} -5m${-width+3} 30l${width-3} -7`} fill="none" stroke="#727c82" strokeWidth="1.9"/>
  <path d={`M${width*.79} 22l6 -1v9l-6 1Z`} fill="#b6a27d" stroke="#4c4a45" strokeWidth="1"/>
 </g>;
}
function TunaTin({f}:{f:AnimalFrame}){if(!f.tin.visible)return null;return <g data-tuna-tin="empty" transform={`translate(${f.tin.x} ${f.tin.y}) rotate(${f.tin.spin})`} strokeWidth="1.25" strokeLinejoin="round">
 <path d="M-10 -4l1 9q9 3 18 0l1 -9Z" fill="#c1b58f" stroke="#565d5b"/><path d="M-9 -1q9 2 18 -.2v3q-9 3 -18 .4Z" fill="#718b88"/>
 <ellipse cy="-3.8" rx="10" ry="3.1" fill="#6e7d78" stroke="#bfc4ad"/><path d="M-6 -4q6 -2 12 -.4" fill="none" stroke="#344749"/>
 </g>;}
export function EmptyCarrier({palette}:{palette:CatPalette}){
 return <svg viewBox="0 0 240 600" style={shellStyle} role="img" aria-label="Cat near an open carrier"><CaseBack/><CatDrawing palette={palette} cat={idle.cat}/><CaseSide/><Gate closed={0}/><TunaTin f={idle}/></svg>;
}
function Guides({f}:{f:AnimalFrame}){
 const ax=f.cat.x+f.carrier.x,ay=f.cat.y+f.carrier.y;
 return <g fill="none" pointerEvents="none" aria-hidden="true">
 <rect data-film-anchor="animal" x={ax-82} y={ay-75} width="178" height="125"/>
 <rect data-film-anchor="carrier" x={-68+f.carrier.x} y={440+f.carrier.y} width="179" height="145"/>
 <rect data-film-anchor="near-miss" x="35" y="334" width="267" height="230"/>
 <rect data-film-anchor="packing" x="-106" y="95" width="420" height="494"/>
 <rect data-film-anchor="tin" x="-134" y="335" width="250" height="247"/>
 <rect data-film-anchor="handle" x="-78" y="218" width="201" height="139"/>
 <rect data-film-anchor="departure" x="-90" y="18" width="462" height="365"/>
 </g>;
}
export function AnimalOperator({hold,cue,atPacking,paused,reduced,manual,actor,beat,palette,children}:{hold:CompanionState;cue?:AnimalCue;atPacking:boolean;paused:boolean;reduced:boolean;manual?:number;actor:string;beat:number;palette:CatPalette;children:ReactNode}){
 const id='carrier-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const ms=useStageCueClock([actor,beat,cue?.line||0].join('/'),cue?ANIMAL_DURATIONS[cue.action]:0,manual,paused,reduced,!!cue,30);
 const f=sampleAnimal({action:cue?.action,phase:hold.phase,ms,discarded:cue?cue.wasDiscarded:hold.discarded});
 const move=`translate(${f.carrier.x} ${f.carrier.y})`;
 return <svg viewBox="0 0 240 600" style={shellStyle} data-animal-operator={actor} data-animal-phase={hold.phase} data-animal-action={cue?.action} data-animal-ms={Math.round(ms)} data-animal-done={!cue||ms>=ANIMAL_DURATIONS[cue.action]||undefined} role="img" aria-label={actor+' and '+hold.animal}>
  <defs><clipPath id={id+'-interior'}><path d="M42 492Q46 479 56 479l16 -1q10 0 18 16l5 63q0 5 -7 8l-41 6Z"/></clipPath></defs>
  {atPacking&&<BasketBack/>}
  {atPacking&&<ellipse cx="18" cy="575" rx={88-f.lift*20} ry="6" fill="#292b28" opacity={.18-f.lift*.1}/>}
  {!f.contained&&<ellipse cx={f.cat.x-1} cy="576.5" rx="56" ry="4.3" fill="#302f27" opacity={Math.max(.045,.19-(530-f.cat.y)*.0035)}/>}
  <g transform={move}><CaseBack/></g>
  <AnimalRig.Provider value={{frame:f,id}}><svg x="0" y="0" width="240" height="600" overflow="visible">{children}</svg></AnimalRig.Provider>
  <g data-companion={hold.animal} transform={move}>
   <g clipPath={f.contained?'url(#'+id+'-interior)':undefined}><CatDrawing cat={f.cat} palette={palette}/></g>
   <CaseSide/>{f.contained&&<path d="M42 493Q44 478 56 477l17 -1q13 2 20 18l4 61q0 7 -8 10l-43 8Z" fill="#18202b" fillOpacity=".17" stroke="#353d47" strokeWidth="3.5"/>}<Gate closed={f.gate}/>
   <circle data-carrier-grip="handle" cx="15" cy="453" r="0"/>
  </g>
  <TunaTin f={f}/>
  {atPacking&&<BasketFront/>}
  <g transform={`translate(${f.hip} ${f.drop}) rotate(${f.tilt} 120 348)`}>
   {f.recoil>.02?<use href={'#'+id+'-limb-left'}/>:f.lockLeft>.1&&<use href={'#'+id+'-left'}/>}
   {f.lockRight>.1&&<use href={'#'+id+'-right'}/>}
  </g>
  <Guides f={f}/>
 </svg>;
}
