import {createContext,useContext,useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {CONTAINER_DURATIONS,sampleContainer,solveIllustratedArm,type ContainerCue,type VesselState,type IllustrationDrawing,type XY} from '../../../functions/learning-content/src/seated-illustration.js';
import {PERFORMANCE_PROFILES,FACE_REST,type FacialDirection} from '../../../functions/learning-content/src/facial-performance.js';
import {useFacialPerformance} from './FacialPerformance';
import {useIllustrationPlates} from './illustration-plates';
import {useStageCueClock} from './stage-cue-clock';
import {GlassJar,IllustratedHand,JarLid,Surface,Sleeve} from './ContainerIllustration';

export const IllustratedStationContext=createContext<{cue?:ContainerCue;state?:VesselState;reflection?:boolean;surface?:boolean}>({});
const drawingProfile={...PERFORMANCE_PROFILES.neutral,label:'restrained seated illustration',tempo:1.2,amplitude:.63,lean:.5,gesture:.4};
const pair=(p:XY)=>p.join(' ');
function useVoice(talking:boolean,still:boolean,manual?:number){
 const [mouth,set]=useState(0);
 useEffect(()=>{if(!talking||still||manual!==undefined){set(0);return;}let i=0;const poses=[.45,.85,.21,.60,0,.28,0];
  const advance=()=>set(poses[i++%poses.length]);advance();const id=setInterval(advance,137);return()=>clearInterval(id);
 },[talking,still,manual]);
 return talking&&manual!==undefined?[.45,.85,.21,.60,0,.28,0][Math.floor(manual/137)%7]:mouth;
}
// Reference the actual partner puppet in this stage. SVG <use> also follows the
// live gaze, torso and hand drawing. Displacement is measured in room space so
// a camera push cannot be mistaken for movement by the reflected performer.
function useReflectedPartner(svg:React.RefObject<SVGSVGElement|null>,enabled:boolean,id:string,paused:boolean,clock?:number){
 const [reflection,set]=useState<{source:string;shift:number}>();
 useLayoutEffect(()=>{
  if(!enabled){set(undefined);return;}
  const host=svg.current?.closest('.story-stage'),world=svg.current?.closest<HTMLElement>('.story-world');
  const live=Array.from(host?.querySelectorAll<SVGSVGElement>('[data-actor] svg.cartoon-actor')||[]).find(el=>el!==svg.current&&!el.closest('[data-foreground]'));
  if(!live||!world){set(undefined);return;}
  const existing=live.id,source=existing||id+'-reflected';if(!existing)live.id=source;
  let raf=0,until=0,first:number|undefined;
  const update=(now:number)=>{
   const rect=world.getBoundingClientRect(),head=live.querySelector('[data-film-anchor="face"]')||live;
   const box=head.getBoundingClientRect(),pos=rect.width?(box.left+box.width/2-rect.left)/rect.width:0;
   if(first===undefined)first=pos;
   const shift=Math.max(-2.8,Math.min(2.8,(pos-first)*35));
   set(old=>old?.source===source&&Math.abs(shift-old.shift)<.015?old:{source,shift});
   if(!paused&&clock===undefined&&now<until)raf=requestAnimationFrame(update);
  };
  until=performance.now()+3300;update(performance.now());
  return()=>{cancelAnimationFrame(raf);if(!existing&&live.id===source)live.removeAttribute('id');};
 },[svg,enabled,id,paused,clock]);
 return enabled?reflection:undefined;
}
export default function SeatedIllustration({character,emotion='neutral',talking=false,facialDirection,reduced=false,idlePaused=false,actorId='actor',performanceKey=0,gazeX=0,gazeY=0,rehearsalMs}:{character:any;emotion?:string;talking?:boolean;facialDirection?:FacialDirection;reduced?:boolean;idlePaused?:boolean;actorId?:string;performanceKey?:number;gazeX?:number;gazeY?:number;rehearsalMs?:number}){
 const d=character.rig.drawing as IllustrationDrawing,station=useContext(IllustratedStationContext);
 const uid='illustration-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const svg=useRef<SVGSVGElement>(null),cue=station.cue;
 const duration=cue?CONTAINER_DURATIONS[cue.action]:0;
 const ms=useStageCueClock([actorId,performanceKey,cue?.line].join('/'),duration,rehearsalMs,idlePaused,reduced,!!cue);
 let f=sampleContainer(d.container,cue?.from||station.state||{open:false,held:false},cue?.action,ms);
 const delivery=character.rig.performanceProfile as keyof typeof PERFORMANCE_PROFILES;
 const profile=Object.hasOwn(PERFORMANCE_PROFILES,delivery)?PERFORMANCE_PROFILES[delivery]:drawingProfile;
 const face=useFacialPerformance(facialDirection,profile,performanceKey,reduced,idlePaused,rehearsalMs)||FACE_REST;
 const voice=useVoice(talking,reduced||idlePaused,rehearsalMs);
 const reflected=useReflectedPartner(svg,!!station.reflection,uid,idlePaused||reduced,rehearsalMs);
 const src=character.expressions?.[d.expression]?.src;
 const plates=useIllustrationPlates(d,src,!!station.surface);
 const plate=(url:string)=><image href={url} width={d.width} height={d.height} preserveAspectRatio="none"/>;
 const art='#'+uid+'-art',clip=(s:string)=>'url(#'+uid+'-'+s+')';
 const whole=()=> <use href={art}/>;
 const aperture=cue?Math.sin(f.t*Math.PI):0;
 const shoulder:XY=[face.lean*.6-f.drink*.7,face.chin*-.5-face.shoulder*1.3-.7*aperture];
 const headShift:XY=[face.lean*.7-f.drink*.25,-face.chin*1.3+f.drink*.8];
 // At maximum sip the lips remain at the registered rim. The head dips on
 // approach and recovers as the glass leaves, with both horn banks attached.
 const dip=cue?.action==='sip'?Math.sin(f.drink*Math.PI)*2:0;
 const angle=face.tilt*(profile.delivery==='gaze-first'?10:1.45)+dip+(f.indicating?.7:0);
 const headTransform=`translate(${headShift[0]+shoulder[0]} ${headShift[1]+shoulder[1]}) rotate(${angle} ${pair(d.pivot)})`;
 if(cue?.action==='sip'){
  const r=angle*Math.PI/180,[x,y]=d.container.sip,[cx,cy]=d.pivot;
  const sip:XY=[cx+(x-cx)*Math.cos(r)-(y-cy)*Math.sin(r)+headShift[0]+shoulder[0],
   cy+(x-cx)*Math.sin(r)+(y-cy)*Math.cos(r)+headShift[1]+shoulder[1]];
  f=sampleContainer({...d.container,sip},cue.from,cue.action,ms);
 }
 const farShift:XY=[shoulder[0]-6*f.lidGrip,shoulder[1]+4*f.lidGrip];
 const solved={near:solveIllustratedArm(d.near,f.near.pin,f.near.angle,27,shoulder),far:solveIllustratedArm(d.far,f.far.pin,f.far.angle,27,farShift)};
 const tether:XY=[(solved.far.B[0]+solved.far.C[0])/2,(solved.far.B[1]+solved.far.C[1])/2];
 const arm=(s:'near'|'far')=>{
  const p=solved[s];
  return <g data-illustrated-arm={s} data-reach-error={p.error.toFixed(2)}>
   <Sleeve from={p.A} to={p.B} upper d={d} uid={uid}/><Sleeve from={p.B} to={p.C} upper={false} d={d} uid={uid}/>
  </g>;
 };
 const lids=Math.max(.4,Math.min(1.12,1+face.lids*.60));
 // Eyes remain liquid black. Small moving catches and upper-lid occlusion read
 // as attention shifts without giving a nonhuman character human sclera.
 const glintX=Math.max(-1.35,Math.min(1.35,gazeX*.20+face.look*.88)),glintY=Math.max(-1.1,Math.min(1.1,gazeY*.22-face.lift*.8+f.grip*.16));
 const mouth=d.mouth,half=d.mouthWidth/2,smile=face.smile*2.6+(emotion==='happy'?.35:0);
 const open=Math.max(0,face.open*1.6+voice*.85+f.drink*.33+face.lick*.8);
 return <svg ref={svg} className="puppet-actor seated-illustration" viewBox="0 0 240 600" role="img" aria-label={character.name+' — '+emotion}
  data-seated-illustration={actorId} data-container-action={cue?.action} data-container-ms={Math.round(ms)} data-container-done={!cue||ms>=duration||undefined} data-intention={facialDirection?.intention} style={{overflow:'visible'}}>
  <g transform={`translate(120 0) scale(${600/d.height}) translate(${-d.width/2} 0)`}>
  <defs>
   <image id={uid+'-art'} href={src} width={d.width} height={d.height} preserveAspectRatio="none"/>
   <mask id={uid+'-base'} maskUnits="userSpaceOnUse" x="-2" y="-2" width={d.width+4} height={d.height+4}>
    <rect width={d.width} height={d.height} fill="white"/>{[d.head,d.torso,...(station.surface?[d.cutTether,...[d.near,d.far].flatMap(a=>[a.upper,a.lower,a.originalHand])]:[])].map((path,i)=><path key={i} d={path} fill="black" stroke="black" strokeWidth="1.3"/>)}
   </mask>
   <clipPath id={uid+'-head'}><path d={d.head}/></clipPath><clipPath id={uid+'-torso'}><path d={d.torso}/></clipPath>
   {d.eyes.map((e,i)=><clipPath id={uid+'-eye-'+i} key={i}><path d={e.path}/></clipPath>)}
   <linearGradient id={uid+'-sleeve'} x2="0" y2="1"><stop stopColor={d.palette.cuff}/><stop offset=".32" stopColor={d.palette.cloth}/><stop offset=".68" stopColor="#504447"/><stop offset="1" stopColor={d.palette.cuff}/></linearGradient>
   <radialGradient id={uid+'-reflect-fade'}><stop offset=".25" stopColor="white"/><stop offset="1" stopColor="#707070"/></radialGradient>
   <mask id={uid+'-eye-depth'}><ellipse cx={d.eyes.at(-1)!.at[0]+2} cy={d.eyes.at(-1)!.at[1]+1} rx="10" ry="8" fill={'url(#'+uid+'-reflect-fade)'}/></mask>
   <radialGradient id={uid+'-eye-glass'} cx=".35" cy=".22" r=".9"><stop stopColor="#303032"/><stop offset=".43" stopColor="#111115"/><stop offset=".86" stopColor="#08090b"/><stop offset="1" stopColor="#252429"/></radialGradient>
  </defs>
  <g data-art-layer="chair-legs" data-prepared={!!plates} mask={plates?undefined:clip('base')}>{plates?plate(plates.base):whole()}</g>
  {station.surface&&d.repairs.map((p,i)=><path key={i} d={p.path} fill={p.color}/>)}
  <g data-art-layer="torso" transform={`translate(${pair(shoulder)})`}><g clipPath={plates?undefined:clip('torso')}>{plates?plate(plates.torso):whole()}</g></g>
  <g data-art-layer="head" transform={headTransform}>
   <g clipPath={plates?undefined:clip('head')}>{plates?plate(plates.head):whole()}</g>
   {d.eyes.map((e,i)=><g key={i} data-liquid-eye={i===d.eyes.length-1?'near':'far'} clipPath={clip('eye-'+i)}>
    <path d={e.path} fill={'url(#'+uid+'-eye-glass)'} opacity=".67"/>
    {reflected&&i===d.eyes.length-1&&<g mask={clip('eye-depth')}><g opacity=".45" data-live-reflection={reflected.source} transform={`translate(${e.at[0]+3.0+reflected.shift} ${e.at[1]+.2}) scale(-.048 .045) translate(-120 -134)`}><use href={'#'+reflected.source} width="240" height="600"/></g></g>}
    <ellipse cx={e.at[0]-2.3*e.size+glintX*.8} cy={e.at[1]-.7*e.size+glintY*.65} rx={.88*e.size} ry={.55*e.size} transform={`rotate(-20 ${pair(e.at)})`} fill="#f3efe1" opacity=".82"/>
    <ellipse cx={e.at[0]+3.4*e.size+glintX*.4} cy={e.at[1]+1.8*e.size+glintY*.25} rx={.65*e.size} ry={.4*e.size} fill="#9e9ca3" opacity=".65"/>
    {lids<1&&<path d={e.path} transform={`translate(0 ${profile.delivery==='gaze-first'?-11*e.size*Math.max(0,1+face.lids):-.5-e.size*10*lids})`} fill={d.palette.skinShadow}/>}
   </g>)}

   {(open>.08||Math.abs(smile)>.15)&&<path data-art-layer="mouth" d={`M${mouth[0]-half} ${mouth[1]+1.1} Q${mouth[0]-.5} ${mouth[1]-2+smile} ${mouth[0]+half} ${mouth[1]-.7*smile} Q${mouth[0]+.2} ${mouth[1]+open*2+smile-.6} ${mouth[0]-half} ${mouth[1]+1.1}Z`} fill="#493e47" stroke={d.palette.ink} strokeWidth=".65"/>}
   {Object.entries(d.anchors).filter(([k])=>['face','eye','eyes'].includes(k)).map(([key,[x,y,w,h]])=><rect key={key} data-film-anchor={key} x={x} y={y} width={w} height={h} fill="none"/>)}
   {face.lick>.07&&<path data-lip-gesture="taste" d={`M${mouth[0]-1} ${mouth[1]+1}q${4*face.lick} ${-4*face.lick} ${5*face.lick} ${-1.4*face.lick}q-1 2 -5 2Z`} fill="#9f777f" stroke="#674950" strokeWidth=".7"/>}
   <rect data-film-anchor="mouth" x={mouth[0]-half-5} y={mouth[1]-7} width={d.mouthWidth+10} height="14" fill="none"/>
   <circle data-contact-mouth="sip" cx={mouth[0]} cy={mouth[1]} r=".25" fill="none" stroke="none" pointerEvents="none"/>
  </g>
  {station.surface&&<>{d.restraint?.cord&&<g><path d={`M${tether[0]+5} ${tether[1]+18} Q${d.width-78} ${Math.max(325,tether[1]+44)} ${d.width-48} 318T${d.width+8} 307`} fill="none" stroke="#72441d" strokeWidth="4.1"/>
  <path d={`M${tether[0]+5} ${tether[1]+18} Q${d.width-78} ${Math.max(325,tether[1]+44)} ${d.width-48} 318T${d.width+8} 307`} fill="none" stroke={d.palette.tether} strokeWidth="2.7"/></g>}
  <Surface d={d} uid={uid}/>
  {arm('far')}{arm('near')}
  {(['far','near'] as const).map(s=><IllustratedHand key={s} hand={f[s]} wrist={solved[s].C} d={d} side={s} front={false}/>)}
  <ellipse data-container-shadow="jar" cx={d.container.home[0]} cy={d.container.home[1]+.8} rx={d.container.width*(.56-.26*f.drink)} ry={2.4-f.drink} fill="#142226" opacity={.39-.28*f.drink}/>
  <GlassJar at={f.jar} angle={f.tip} d={d} uid={uid}/>
  <JarLid at={f.lid} twist={f.twist} tilt={f.lidTilt} d={d}/>
  {(['far','near'] as const).map(s=><IllustratedHand key={s} hand={f[s]} wrist={solved[s].C} d={d} side={s} front/>)}
  </>}
  {Object.entries(d.anchors).filter(([k])=>['upper-body','hands'].includes(k)).map(([key,[x,y,w,h]])=><rect key={key} data-film-anchor={key} x={x} y={y} width={w} height={h} fill="none"/>)}
  </g>
 </svg>;
}
