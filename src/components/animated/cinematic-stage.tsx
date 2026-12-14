import {useLayoutEffect,useRef,useState,type CSSProperties,type RefObject} from 'react';
import type {StoryActivity,StoryState} from '../../../functions/learning-content/src/story-engine.js';
import {MARK_MOTION_ID,type StageMark,type StageSet} from '../../../functions/learning-content/src/cinematic-stage.js';
import {travelProgress,type MarkTravel} from './activity-motion';
import {actorBounds,fitCamera,unionBoxes,type Framing,type Box} from './camera-framing';

export function placementStyle(mark:StageMark):CSSProperties {
 const height=mark.scale*100;
 return {height:height+'%',width:height*.4+'cqh',left:`calc(${mark.x}% - ${height*.2}cqh)`,
  bottom:100-mark.y+'%',zIndex:mark.depth,transition:'none',transformOrigin:'50% 100%'};
}

export function objectLocation(set:StageSet,id:string,state:StoryState){
 const def=set.objects?.[id],item=state.stage.objects?.[id];
 if(!def||!item)return;
 const mark=set.marks[item.mark];
 const origin=set.marks[def.mark];
 return {x:mark.x+(def.x-origin.x)*mark.scale/origin.scale,
  y:mark.y+(def.y-origin.y)*mark.scale/origin.scale,depth:item.mark===def.mark?def.depth:mark.depth+1,scale:mark.scale};
}

export function Scenery({set,state,frame,duration,still}:{set:StageSet;state:StoryState;frame:Framing;duration:number;still:boolean}){
 return <>
  {(set.layers??[]).filter(l=>l.hinge||!l.when||state.stage.objects?.[l.when.object]?.state===l.when.state).map(l=>{
   // Artists opt distant plates into a small independent offset. Contact layers remain registered.
   const shift=(l.parallax??0)*.035/frame.scale;
   const isOpen=l.hinge&&l.when&&state.stage.objects?.[l.when.object]?.state==='open';
   const swing=l.hinge?` perspective(900px) rotateY(${isOpen?(l.hinge==='left'?-84:84):0}deg)`:'';
   const speed=l.hinge?(still?0:.72):duration;
   return <img key={l.id} data-layer={l.id} aria-hidden="true" alt="" draggable={false} src={l.src}
    style={{position:'absolute',pointerEvents:'none',maxWidth:'none',left:l.x+'%',top:l.y+'%',width:l.width+'%',height:l.height+'%',
     zIndex:l.depth,transformOrigin:l.hinge?l.hinge+' center':undefined,transform:`translate(${frame.x*shift}px, ${frame.y*shift}px)${swing}`,transition:`transform ${speed}s ease`}}/>;
  })}
  {Object.entries(state.stage.objects??{}).map(([id,item])=>{
   const obj=set.objects?.[id],p=objectLocation(set,id,state);
   if(!obj||!p||item.holder||obj.kind==='door')return null;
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
export function useMarkWalk(world:RefObject<HTMLDivElement|null>,set:StageSet|undefined,state:StoryState,suspended:boolean,reduced:boolean){
 const last=useRef<StoryState|undefined>(undefined),animations=useRef<Animation[]>([]);
 const [walking,setWalking]=useState<Record<string,StoryActivity & {travel?:MarkTravel}>>({});
 const isSuspended=useRef(suspended);isSuspended.current=suspended;
 useLayoutEffect(()=>{
  const previous=last.current;last.current=state;
  const el=world.current,jobs:Animation[]=[];
  if(!el||!set||!previous||state.history.length<=previous.history.length||previous.stage.background!==state.stage.background||isSuspended.current){setWalking({});return;}
  const active:Record<string,StoryActivity & {travel?:MarkTravel}>={};
  const cues=(state.cues??[]).filter(n=>n.type==='walk');
  for(const [id,a] of Object.entries(state.stage.actors)){
   if(!cues.some(n=>n.actor===id))continue;
   const from=set.marks[previous.stage.actors[id]?.mark??''],to=set.marks[a.mark??''];
   const actor=el.querySelector<HTMLElement>(`[data-actor="${id}"]`);
   if(!from||!to||from===to||!actor?.animate)continue;
   const dx=(from.x-to.x)*el.clientWidth/100,dy=(from.y-to.y)*el.clientHeight/100;
   const change=to.scale/from.scale;
   const averageScale=change===1?from.scale:(to.scale-from.scale)/Math.log(change);
   const stridePixels=96*el.clientHeight*averageScale/600;
   const distanceMs=1050*Math.hypot(dx,dy*.7)/Math.max(1,stridePixels);
   const duration=Math.max(460,distanceMs+Math.min(220,distanceMs*.22));
   // Constant walking cadence projects to a larger screen stride nearer the lens.
   const steps=Array.from({length:33},(_,i)=>{
    const t=i/32,travel=travelProgress(t*duration,duration);
    const progress=change===1?travel:(change**travel-1)/(change-1);
    return {t,back:1-progress};
   });
   const anim=actor.animate(steps.map(({t,back})=>({offset:t,
    transform:`translate(${dx*back}px,${dy*back}px) scale(${1+back*(from.scale/to.scale-1)})`,
    zIndex:String(Math.round(to.depth+back*(from.depth-to.depth)))})),{duration,easing:'linear'});
   // Follow the same walk clock at the same world positions, including scale and
   // camera bounds at the edges. A fast next tap cancels both animations.
   if(state.stage.camera?.shot==='track'&&state.stage.camera.actor===id&&el.parentElement?.animate){
    const box=actorBounds(actor,'medium'),width=el.clientWidth,height=el.clientHeight;
    const cx=to.x*width/100,feet=to.y*height/100;
    const keys=steps.map(({t,back})=>{
     const ratio=1+back*(from.scale/to.scale-1);
     const sample={x:cx+dx*back+(box.x-cx)*ratio,y:feet+dy*back+(box.y-feet)*ratio,width:box.width*ratio,height:box.height*ratio};
     const f=fitStageWindow(el,sample,1.65);
     return {offset:t,transform:`translate(${f.x}px,${f.y}px) scale(${f.scale})`};
    });
    jobs.push(el.parentElement.animate(keys,{duration,easing:'linear'}));
   }
   jobs.push(anim);active[id]={kind:'walk',pace:'brisk',direction:dx>0?'left':'right',paused:false,travel:{animation:anim,distanceMs,duration}};
   anim.onfinish=()=>setWalking(old=>{const next={...old};delete next[id];return next;});
  }
  for(const job of jobs)job.id=MARK_MOTION_ID;
  animations.current=jobs;setWalking(active);
  return ()=>{for(const anim of jobs){anim.onfinish=null;anim.cancel();}animations.current=[];};
 // Preview controls can re-create state snapshots without advancing.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[world,state.cursor,state.stage.background,set,reduced]);
 useLayoutEffect(()=>{for(const a of animations.current)if(a.playState!=='finished'){if(suspended)a.pause();else a.play();}},[suspended]);
 return walking;
}

// Camera coordinates are always logical world pixels. The stage window may be
// narrower than the painting on a phone. Fit both subjects when they separate.
export function fitStageWindow(world:HTMLElement,subject:Box|null,max:number):Framing{
 const viewport=world.parentElement?.parentElement;
 if(!viewport||!subject)return {scale:1,x:0,y:0};
 const w=viewport.clientWidth,h=viewport.clientHeight,ww=world.clientWidth,wh=world.clientHeight;
 if(!w||!h||!ww||!wh)return {scale:1,x:0,y:0};
 const minimum=Math.min(w/ww,h/wh);
 const scale=Math.max(minimum,Math.min(max,w*.88/Math.max(1,subject.width),h*.86/Math.max(1,subject.height)));
 const anchor=(position:number,windowSize:number,worldSize:number)=>{
  const spare=windowSize-worldSize*scale;
  return spare>=0?spare/2:Math.min(0,Math.max(spare,windowSize/2-position*scale));
 };
 return {scale,x:anchor(subject.x+subject.width/2,w,ww),y:anchor(subject.y+subject.height/2,h,wh)};
}

export function establishingFrame(world:HTMLElement):Framing{
 const actors=[...world.querySelectorAll<HTMLElement>('[data-actor]')];
 if(!actors.length)return fitStageWindow(world,{x:0,y:0,width:world.clientWidth,height:world.clientHeight},1);
 const box=unionBoxes(actors.map(el=>({x:el.offsetLeft,y:el.offsetTop,width:el.offsetWidth,height:el.offsetHeight})));
 return fitStageWindow(world,box,1);
}

export function cinematicFrame(shot:string,world:HTMLElement,set:StageSet|undefined,state:StoryState):Framing|undefined{
 const cam=state.stage.camera,w=world.clientWidth,h=world.clientHeight;
 const actor=(id?:string)=>id?world.querySelector<HTMLElement>(`[data-actor="${id}"]`):null;
 const box=(id:string|undefined,kind:string)=>{
  const el=actor(id);return el?actorBounds(el,kind,el.dataset.rest==='seated'?100:0):null;
 };
 let subject:Box|null=null,max=3;
 if(shot==='pullback'||set&&shot==='wide')return set?establishingFrame(world):{scale:1,x:0,y:0};
 if(shot==='insert'&&set&&cam?.object){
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
