import {EmptyCarrier,ExitFixture,FixedPackingBin} from './CompanionStation';
import {EmptyChair} from './ChairStation';
import {LIGHTING_PRESETS,planTravel,walkRoute,windowExposure,type StageAtmosphere} from '../../../functions/learning-content/src/stage-world.js';
import {useHingeContact} from './physical-contact';
import {Fragment,useLayoutEffect,useRef,useState,type CSSProperties,type RefObject} from 'react';
import type {StoryActivity,StoryState} from '../../../functions/learning-content/src/story-engine.js';
import {MARK_MOTION_ID,type StageMark,type StageSet} from '../../../functions/learning-content/src/cinematic-stage.js';
import {travelProgress,type MarkTravel} from './activity-motion';
import {actorBounds,fitCamera,unionBoxes,type Framing,type Box} from './camera-framing';

export function placementStyle(mark:StageMark,atmosphere?:StageAtmosphere,facing=1):CSSProperties {
 const height=mark.scale*100;
 return {height:height+'%',width:height*.4+'cqh',left:`calc(${mark.x}% - ${height*.2}cqh)`,
  bottom:100-mark.y+'%',zIndex:mark.depth,...(atmosphere?.windowLight?{
   '--actor-sun':windowExposure(atmosphere.windowLight,mark),
   '--sun-side':(atmosphere.windowLight.side==='left'?1:-1)*facing,
   '--actor-light':LIGHTING_PRESETS[atmosphere.lighting]?.light,
  }:{}),transition:'none',transformOrigin:'50% 100%'};
}

export function objectLocation(set:StageSet,id:string,state:StoryState){
 const def=set.objects?.[id],item=state.stage.objects?.[id];
 if(!def||!item)return;
 const mark=set.marks[item.mark];
 const origin=set.marks[def.mark];
 return {x:mark.x+(def.x-origin.x)*mark.scale/origin.scale,
  y:mark.y+(def.y-origin.y)*mark.scale/origin.scale,depth:item.mark===def.mark?def.depth:mark.depth+1,scale:mark.scale};
}

export function Scenery({set,state,frame,duration,still,characters={}}:{characters?:Record<string,any>;set:StageSet;state:StoryState;frame:Framing;duration:number;still:boolean}){
 const activeDoor=set.layers?.find(l=>l.hinge)?.when?.object;
 const liveHinge=useHingeContact(activeDoor);
 return <>
  {(set.layers??[]).filter(l=>l.hinge||!l.when||state.stage.objects?.[l.when.object]?.state===l.when.state).map(l=>{
   // Artists opt distant plates into a small independent offset. Contact layers remain registered.
   const shift=(l.parallax??0)*.035/frame.scale;
   const isOpen=l.hinge&&l.when&&state.stage.objects?.[l.when.object]?.state==='open';
   const fraction=l.when?.object===activeDoor&&liveHinge!==undefined?liveHinge:isOpen?1:0;
   const swing=l.hinge?` perspective(900px) rotateY(${fraction*(l.hinge==='left'?-84:84)}deg)`:'';
   const mirror=l.mirror?' translateX(100%) scaleX(-1)':'';
   const speed=l.hinge?(still||liveHinge!==undefined?0:.72):duration;
   const style:CSSProperties={position:'absolute',pointerEvents:'none',maxWidth:'none',left:l.x+'%',top:l.y+'%',width:l.width+'%',height:l.height+'%',
    zIndex:l.depth,transformOrigin:l.hinge?l.hinge+' center':undefined,transform:`translate(${frame.x*shift}px, ${frame.y*shift}px)${swing}`,transition:`transform ${speed}s ease`};
   const door=l.hinge&&l.when&&set.objects?.[l.when.object];
   return <Fragment key={l.id}><img data-layer={l.id} aria-hidden="true" alt="" draggable={false} src={l.src} style={{...style,transform:style.transform+mirror}}/>
    {door&&l.when&&<div aria-hidden="true" style={style}><i data-door-socket={l.when.object} style={{position:'absolute',left:100*(door.x-l.x)/l.width+'%',top:100*(door.y-l.y)/l.height+'%',width:0,height:0}}/></div>}
   </Fragment>;
  })}
  {Object.entries(state.stage.objects??{}).map(([id,item])=>{
   const obj=set.objects?.[id],p=objectLocation(set,id,state);
   if(obj?.kind==='carrier'||obj?.kind==='bin'||obj?.kind==='door-handle'){
    const station=obj.kind==='carrier'?obj:Object.values(set.objects||{}).find(o=>o.carrier?.bin===id);
    const entry=station?.carrier,owner=station&&Object.entries(state.stage.objects||{}).find(([k])=>set.objects?.[k]===station)?.[1].pet;
    const performer=owner&&state.stage.actors[owner.actor],palette=entry&&characters[entry.animal]?.rig?.palette;
    if(obj.kind==='carrier'&&(owner||!palette)||obj.kind==='bin'&&performer?.mark===station?.mark)return null;
    return <div key={id} data-physical-fixture={id} style={{position:'absolute',...placementStyle(set.marks[obj.mark]),zIndex:obj.depth,pointerEvents:'none'}}>{obj.kind==='door-handle'?<ExitFixture/>:obj.kind==='bin'?<FixedPackingBin/>:<EmptyCarrier palette={palette}/>}</div>;
   }
   if(obj?.furniture){
    const occupied=Object.entries(state.stage.actors).some(([actor,a])=>a.chair?.object===id&&
     (a.chair.phase!=='away'||state.cues?.some(c=>c.type==='chair'&&c.actor===actor&&c.object===id)));
    if(occupied)return null;
    return <div key={id} style={{position:'absolute',...placementStyle(set.marks[obj.mark]),zIndex:obj.depth,pointerEvents:'none'}}><EmptyChair station={obj.furniture} id={id} side={item.chairSide||obj.furniture.side||'left'}/></div>;
   }
   if(!obj||!p||item.holder||obj.surface||obj.kind==='door'||obj.kind==='jar')return null;
   return <svg key={id} data-stage-object={id} data-state={item.state} role="img" aria-label={obj.kind==='pencil'?'pencil':item.state+' '+obj.kind} viewBox="0 0 100 48"
    style={{position:'absolute',pointerEvents:'none',width:p.scale*16+'cqh',height:p.scale*7.68+'cqh',left:p.x+'%',top:p.y+'%',zIndex:p.depth,transform:'translate(-50%,-100%)'}}>
    {obj.kind==='pencil'?<g transform="translate(13 32) rotate(-12)"><path d="M1 -3h65l10 3-10 3H1Z" fill="#edba46" stroke="#554536" strokeWidth="1.5"/><path d="M65 -3 76 0 65 3Z" fill="#dcc09b"/><path d="m72 -1.3 4 1.3-4 1.2" fill="#393635"/><path d="M1 -3h6v6H1Z" fill="#d08780"/></g>:item.state==='open'?<><path d="M2 9Q24 2 50 11Q76 2 98 9L88 42Q67 37 50 47Q30 37 9 42Z" fill="#315a60" stroke="#243c43" strokeWidth="2"/>
    <path d="M5 6Q28 0 50 9Q71 0 95 6L86 38Q66 34 50 43Q31 34 11 38Z" fill="#fff2d0"/><path d="M50 9v34M16 15q14-3 25 2m-23 6q10-2 22 2m18-8q12-4 24-3m-23 11q9-4 19-3" fill="none" stroke="#9a8f78" strokeWidth="2"/></>:
    <><path d="M4 19 68 5 96 26 32 44Z" fill="#f6e5c8" stroke="#354655" strokeWidth="3"/><path d="M4 14 68 1 96 22 32 38Z" fill={obj.kind==='book'?'#316766':'#536d80'} stroke="#354655" strokeWidth="2"/><path d="m15 14 27 21" stroke="#d7ad66" strokeWidth="3"/></>}
    {obj.kind==='notebook'&&item.state==='open'&&item.inscription&&<text x="50" y="27" textAnchor="middle" fontSize="7" fill="#253e46" fontFamily="Georgia,serif" fontStyle="italic">{item.inscription}</text>}
   </svg>;
  })}
 </>;
}

// Moving the actor with a transform leaves the requested camera geometry stable.
// On fresh mount or resume show the saved mark. A fresh readable step always wins.
export function useMarkWalk(world:RefObject<HTMLDivElement|null>,set:StageSet|undefined,state:StoryState,suspended:boolean,reduced:boolean,rehearsalMs?:number){
 const last=useRef<StoryState|undefined>(undefined),animations=useRef<Animation[]>([]);
 const [walking,setWalking]=useState<Record<string,StoryActivity & {travel?:MarkTravel}>>({});
 const interrupted=useRef<Record<string,{mark:StageMark;via:string}>>({});
 const preview=rehearsalMs!==undefined;
 const clockRef=useRef(rehearsalMs);clockRef.current=rehearsalMs;
 const isSuspended=useRef(suspended);isSuspended.current=suspended;
 useLayoutEffect(()=>{
  const previous=last.current;last.current=state;
  const el=world.current,jobs:Animation[]=[];
  const continuing=previous&&state.history.length===previous.history.length+1&&previous.stage.background===state.stage.background;
  const inPreview=preview&&!reduced;
  const newReveal=!previous&&state.cues?.some(n=>n.type==='walk'&&n.from);
  const carry=continuing?interrupted.current:{};interrupted.current={};
  if(!el||!set||(!(continuing||newReveal)||isSuspended.current)&&!inPreview){setWalking({});return;}
  const capture:(()=>void)[]=[];
  const active:Record<string,StoryActivity & {travel?:MarkTravel}>={};
  const cues=(state.cues??[]).filter(n=>n.type==='walk');
  for(const [id,a] of Object.entries(state.stage.actors)){
   const moves=cues.filter(n=>n.actor===id);
   if(!moves.length)continue;
   const origin=moves[0].from??previous?.stage.actors[id]?.mark??'';
   const from=set.marks[origin],to=set.marks[a.mark??''];
   const actor=el.querySelector<HTMLElement>(`[data-actor="${id}"]`);
   if(!from||!to||!actor?.animate)continue;
   const others=Object.entries(previous?.stage.actors??state.stage.actors).filter(([other])=>id!==other)
    .map(([,person])=>set.marks[person.mark??'']).filter(Boolean);
   const pending=carry[id];
   const route=[pending?.via??origin];
   for(const move of moves){
    const start=route[route.length-1];
    const leg=move.route?.[0]===start?move.route:walkRoute(set,start,move.mark,others,state.stage.objects);
    if(!leg.length){route.length=0;break;}
    route.push(...leg.slice(1));
   }
   const points=route.map(k=>set.marks[k]);
   if(pending&&points.length){points.unshift(pending.mark);route.unshift(pending.via);}
   if(points.length<2)continue;
   const width=el.clientWidth,height=el.clientHeight;
   const {distanceMs,duration:crossingMs,sample,bends}=planTravel(points,width,height);
   const turnMs=set.navigation?Math.min(175,distanceMs*.18):0;
   const duration=crossingMs+turnMs;
   const progressAt=(ms:number)=>travelProgress(ms-turnMs,crossingMs);
   const count=Math.max(32,16*route.length);
   const offsets=new Set(Array.from({length:count+1},(_,i)=>i/count));
   for(const bend of bends){
    let lo=0,hi=1;for(let i=0;i<22;i++){const mid=(lo+hi)/2;if(progressAt(mid*duration)<bend)lo=mid;else hi=mid;}
    offsets.add(hi);
   }
   const oldFacing=previous?.stage.actors[id]?.facing??a.facing;
   const frames=[...offsets].sort((a,b)=>a-b).map(t=>{
    const mark=sample(progressAt(t*duration));
    const x=(mark.x-to.x)*width/100,y=(mark.y-to.y)*height/100,ratio=mark.scale/to.scale;
    const facing=t*duration<turnMs*.5?oldFacing:Math.sign(mark.dx)||a.facing;
    return {t,x,y,ratio,facing,depth:mark.depth,light:set.atmosphere?.windowLight?windowExposure(set.atmosphere.windowLight,mark):undefined};
   });
   const anim=actor.animate(frames.map(({t,x,y,ratio,depth,light,facing})=>({offset:t,...(light!==undefined?{'--actor-sun':String(light),'--sun-side':String((set.atmosphere?.windowLight?.side==='left'?1:-1)*facing)}:{}),
    transform:`translate(${x}px,${y}px) scale(${ratio})`,zIndex:String(Math.round(depth))})),{duration,easing:'linear'});
   if(set.navigation){
    capture.push(()=>{
     const elapsed=Number(anim.currentTime);
     if(!Number.isFinite(elapsed)||elapsed>=duration)return;
     const mark=sample(progressAt(elapsed));
     interrupted.current[id]={mark,via:route[mark.segment+1]};
    });
    const facing=actor.querySelector<HTMLElement>('.story-facing');
    if(facing?.animate&&!actor.hasAttribute('data-fixed-facing')){
     const keys=frames.map(({t,facing})=>({offset:t,easing:'steps(1,end)',transform:'scaleX('+facing+')'}));
     jobs.push(facing.animate(keys,{duration,easing:'linear'}));
    }
   }
   // Follow the same walk clock at the same world positions, including scale and
   // camera bounds at the edges. A fast next tap cancels both animations.
   if(state.stage.camera?.shot==='track'&&state.stage.camera.actor===id&&el.parentElement?.animate){
    const box=actorBounds(actor,'medium'),width=el.clientWidth,height=el.clientHeight;
    const cx=to.x*width/100,feet=to.y*height/100;
    const keys=frames.map(({t,x,y,ratio})=>{
     const sample={x:cx+x+(box.x-cx)*ratio,y:feet+y+(box.y-feet)*ratio,width:box.width*ratio,height:box.height*ratio};
     const f=fitStageWindow(el,sample,1.65);
     return {offset:t,transform:`translate(${f.x}px,${f.y}px) scale(${f.scale})`};
    });
    jobs.push(el.parentElement.animate(keys,{duration,easing:'linear'}));
   }
   jobs.push(anim);active[id]={kind:'walk',pace:'brisk',direction:to.x<from.x?'left':'right',paused:false,travel:{animation:anim,distanceMs,duration,...(set.navigation?{heading:(p:number)=>sample(p),turnMs,progressAt}:{})}};
   anim.onfinish=()=>setWalking(old=>{const next={...old};delete next[id];return next;});
  }
  for(const job of jobs){
   job.id=MARK_MOTION_ID;
   if(inPreview){job.pause();job.currentTime=Math.min(Number(job.effect?.getTiming().duration)||0,clockRef.current??0);}
  }
  animations.current=jobs;setWalking(active);
  return ()=>{if(!inPreview)for(const save of capture)save();for(const anim of jobs){anim.onfinish=null;anim.cancel();}animations.current=[];};
 // Preview controls can re-create state snapshots without advancing.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[world,state.cursor,state.stage.background,set,reduced,preview]);
 useLayoutEffect(()=>{
  for(const a of animations.current){
   if(rehearsalMs!==undefined){a.pause();a.currentTime=Math.min(Number(a.effect?.getTiming().duration)||0,rehearsalMs);}
   else if(a.playState!=='finished'){if(suspended)a.pause();else a.play();}
  }
 },[suspended,rehearsalMs,set]);
 return walking;
}

// Camera coordinates are always logical world pixels. The stage window may be
// narrower than the painting on a phone. Fit both subjects when they separate.
export function fitStageWindow(world:HTMLElement,subject:Box|null,max:number,centerX=.5):Framing{
 const viewport=world.parentElement?.parentElement;
 if(!viewport||!subject)return {scale:1,x:0,y:0};
 const w=viewport.clientWidth,h=viewport.clientHeight,ww=world.clientWidth,wh=world.clientHeight;
 if(!w||!h||!ww||!wh)return {scale:1,x:0,y:0};
 const minimum=Math.min(w/ww,h/wh);
 const scale=Math.max(minimum,Math.min(max,w*.88/Math.max(1,subject.width),h*.86/Math.max(1,subject.height)));
 const anchor=(position:number,windowSize:number,worldSize:number,center=.5)=>{
  const spare=windowSize-worldSize*scale;
  return spare>=0?spare/2:Math.min(0,Math.max(spare,windowSize*center-position*scale));
 };
 return {scale,x:anchor(subject.x+subject.width/2,w,ww,centerX),y:anchor(subject.y+subject.height/2,h,wh)};
}

export function establishingFrame(world:HTMLElement):Framing{
 const actors=[...world.querySelectorAll<HTMLElement>('[data-actor]')];
 if(!actors.length)return fitStageWindow(world,{x:0,y:0,width:world.clientWidth,height:world.clientHeight},1);
 const box=unionBoxes(actors.map(el=>({x:el.offsetLeft,y:el.offsetTop,width:el.offsetWidth,height:el.offsetHeight})));
 return fitStageWindow(world,box,1);
}

// Both rectangles include the current camera transform. Dividing by the world
// scale maps rotated, nested SVG landmarks back into stable scene coordinates.
export function filmAnchor(world:HTMLElement,actor:HTMLElement|null,name:string):Box|null{
 const node=actor?.querySelector<SVGGraphicsElement>('[data-film-anchor="'+name+'"]');
 if(!node)return null;
 const rect=node.getBoundingClientRect(),scene=world.getBoundingClientRect();
 if(!rect.width||!rect.height||!scene.width||!scene.height)return null;
 const sx=world.clientWidth/scene.width,sy=world.clientHeight/scene.height;
 return {x:(rect.left-scene.left)*sx,y:(rect.top-scene.top)*sy,width:rect.width*sx,height:rect.height*sy};
}

export function cinematicFrame(shot:string,world:HTMLElement,set:StageSet|undefined,state:StoryState):Framing|undefined{
 const cam=state.stage.camera,w=world.clientWidth,h=world.clientHeight;
 const actor=(id?:string)=>id?world.querySelector<HTMLElement>(`[data-actor="${id}"]`):null;
 const box=(id:string|undefined,kind:string)=>{
  const el=actor(id);
  const illustrated=el?.querySelector('[data-seated-illustration], [data-rig="seated-illustration-v1"]');
  if(illustrated){const anchor=filmAnchor(world,el,kind==='close'?'face':'upper-body');if(anchor)return anchor;}
  return el?actorBounds(el,kind,el.dataset.rest==='seated'?100:0):null;
 };
 let subject:Box|null=null,max=3;
 if(shot==='pullback'||set&&shot==='wide')return set?establishingFrame(world):{scale:1,x:0,y:0};
 if(shot==='detail'){
  subject=filmAnchor(world,actor(cam?.actor),cam?.anchor||'face')||box(cam?.actor,'close');
  max=['eye','eyes'].includes(cam?.anchor||'')?12:7.5;
 }else if(shot==='medium-two'){
  const upper=(id?:string)=>filmAnchor(world,actor(id),'upper-body')||box(id,'medium');
  subject=unionBoxes([upper(cam?.actor),upper(cam?.otherActor)].filter((b):b is Box=>!!b));
  max=3;
 }else if(['medium','close','speaker','listener'].includes(shot)&&actor(cam?.actor)?.querySelector('[data-seated-illustration]')){
  subject=box(cam?.actor,shot==='medium'?'medium':'close');
  max=shot==='medium'?3:4.2;
 }else if(shot==='negative'){
  subject=box(cam?.actor,'close');
  if(set)return fitStageWindow(world,subject,3.7,cam?.space==='right'?.34:.66);
  if(subject)subject={...subject,x:subject.x+subject.width*(cam?.space==='right'?.40:-.40)};
 }else if(shot==='insert'&&set&&cam?.object){
  const item=state.stage.objects?.[cam.object],p=objectLocation(set,cam.object,state);
  const hand=item?.holder&&actor(item.holder);
  if(hand){
   // Match the study grip in the 240×600 rig view box, including the seated body drop.
   const height=hand.offsetHeight,y=hand.offsetTop+height*((hand.dataset.rest==='seated'?.175:0)+(item?.poised ? .53 : .44));
   subject={x:hand.offsetLeft+hand.offsetWidth/2-height*.115,y:y-height*.08,width:height*.23,height:height*.18};
  }else if(p)subject={x:w*p.x/100-h*.16,y:h*p.y/100-h*.14,width:h*.32,height:h*.23};
  max=5.2;
 }else if(shot==='shoulder'){
  const bg=box(cam?.otherActor,'medium'),fg=box(cam?.actor,'medium');
  if(bg&&fg){
   // Include an edge of the nearer actor in the composition, favour the listener.
   const center=bg.x+bg.width/2,sign=fg.x<bg.x?-1:1;
   const edge=fg.x+(sign<0?.85:.15)*fg.width;
   const near=center+sign*Math.min(Math.abs(edge-center),bg.width*1.6);
   const x=Math.min(bg.x,near);subject={x,y:bg.y,width:Math.max(bg.x+bg.width,near)-x,height:bg.height*.82};
  }
  max=2.65;
 }else if(['extreme','push','track','reveal'].includes(shot)){
  subject=box(cam?.actor,shot==='track'?'medium':'close');
  if(subject&&shot==='extreme')subject={x:subject.x+subject.width*.08,y:subject.y+subject.height*.045,width:subject.width*.84,height:subject.height*.74};
  max=shot==='extreme'?4.7:shot==='track'?1.65:2.9;
 }else return;
 return set?fitStageWindow(world,subject,max):fitCamera(w,h,subject,max);
}

// A soft, close foreground shoulder keeps the reverse angle readable even when
// two blocking marks are far apart. Cast palettes follow the actual costume.
export function Shoulder({character,left}:{character:any;left:boolean}){
 const hair=character?.rig?.palette?.hair||'#293338';
 const shirt=character?.rig?.appearance?.face==='kevin'?'#e8e7db':character?.rig?.palette?.shirt||'#b93f46';
 return <svg aria-hidden="true" data-shoulder={left?'left':'right'} viewBox="0 0 150 270" preserveAspectRatio="none"
  style={{pointerEvents:'none',position:'absolute',bottom:'-3%',width:'clamp(40px,17%,190px)',height:'66%',
   left:left?'-1%':undefined,right:left?undefined:'-1%',transform:left?undefined:'scaleX(-1)',filter:'blur(1.8px) brightness(.72)'}}>
  <path d="M-16 80Q33 68 62 92L66 135 96 169 73 204-15 199Z" fill={character?.rig?.palette?.skin||'#dab493'}/>
  <path d="M-12 3Q9-19 40 1Q78 9 77 55Q78 88 65 104L56 125 45 115Q24 130-9 119Z" fill={hair}/>
  <path d="M-8 131Q24 143 54 129L78 143Q113 148 127 175Q139 201 154 278H-9Z" fill={shirt}/>
  <path d="M-5 134Q26 151 56 130L72 140Q40 158 2 150Z" fill="#bbb6a9" opacity=".65"/>
 </svg>;
}
