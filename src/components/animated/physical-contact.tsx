import {createContext,useContext,useLayoutEffect,useRef,useState,type ReactNode,type RefObject} from 'react';
import {CONTACT_MS,activeContactCue,contactPhase,solveWrist,type ContactAction,type Hand,type Point} from '../../../functions/learning-content/src/contact-motion.js';
import {OBJECT_RIGS,nearHand,surfacePosition,type StageObject,type StageSet} from '../../../functions/learning-content/src/cinematic-stage.js';
import type {StoryState} from '../../../functions/learning-content/src/story-engine.js';

interface Held {
 coverLift?:number;unfold?:number;tucked?:boolean;offsetY?:number;spine?:boolean;id:string;kind:StageObject['kind'];state:string;hand:Hand;axis:number;socket:number;
 poised?:boolean;inscription?:string;written?:number;letterDirection?:number;size?:number;angle?:number;turn?:number;oldInk?:string;
}
interface Reach {hand:Hand;target:Point;pinch:boolean}
type FloorPose=ReturnType<typeof surfacePosition>;
interface SurfaceDraw {id:string;pose:FloorPose;state:string;socket?:number;spine?:boolean;coverLift?:number}
interface Anchor {object:string;actor:string;hand:Hand;x:number;y:number;active:boolean;phase:string;concealed:boolean}
interface RigContact {hipShift?:Point;anchor?:Anchor;floor?:SurfaceDraw;hideFloor?:string;hinge?:{id:string;fraction:number};items:Held[];reach?:Reach;phase?:string;issue?:string;surfaceDepth?:number}
type Cast=Record<string,RigContact>;
const ContactContext=createContext<Cast>({});
export function useHingeContact(id:string|undefined){
 const cast=useContext(ContactContext);
 return id?Object.values(cast).find(v=>v.hinge?.id===id)?.hinge?.fraction:undefined;
}
export const useRigContact=(actor:string)=>useContext(ContactContext)[actor];
const sideSign=(hand:Hand)=>hand==='right'?1:-1;
const carry=(hand:Hand)=>({x:120+sideSign(hand)*52,y:267});
const stackCarry=(hand:Hand)=>({x:120+sideSign(hand)*32,y:285});
const stackSupport=(hand:Hand)=>({x:120-sideSign(hand)*16,y:288});
const free=(hand:Hand)=>({x:120+sideSign(hand)*52,y:317});
const mix=(a:Point,b:Point,t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t-14*Math.sin(Math.PI*t)});
function castItems(set:StageSet,state:StoryState):Cast{
 const cast:Cast={};
 for(const [id,item] of Object.entries(state.stage.objects??{})){
  const def=set.objects?.[id],holder=item.holder;
  if(!holder||!def||!state.stage.actors[holder])continue;
  const hand=item.hand??'right',actor=cast[holder]??={items:[]},orientation=item.reverseGrip?-1:1;
  actor.items.push({id,kind:def.kind,state:item.state,hand,axis:sideSign(hand)*orientation,socket:-OBJECT_RIGS[def.kind].grip*orientation,
   ...(item.socket!==undefined?{axis:state.stage.actors[holder].facing||1,socket:item.socket}:{}),
   ...(def.on?{spine:true,coverLift:state.stage.objects?.[def.on]?.holder===holder?0:1,offsetY:state.stage.objects?.[def.on]?.holder===holder?-34:0}:{}),
   inscription:item.inscription,poised:item.poised,letterDirection:state.stage.actors[holder].facing});
  const registered=actor.items[actor.items.length-1];
   if(def.kind==='book-stack'||def.on&&state.stage.objects?.[def.on]?.holder===holder){registered.axis=-sideSign(hand);registered.socket=-24;}
   if(def.kind==='notebook')registered.tucked=Object.values(state.stage.objects??{}).some(o=>o.container===id);
   const actorMark=state.stage.actors[holder].mark;
  if((item.socket!==undefined||item.poised&&item.state==='open')&&def.kind==='notebook'&&actorMark===def.mark&&set.marks[actorMark]&&
    def.depth>set.marks[actorMark].depth)actor.surfaceDepth=def.depth;

 }
 return cast;
}
function surfaceCast(world:HTMLElement,set:StageSet,state:StoryState,cue:any,elapsed:number,cast:Cast){
 const id=cue.object,actor=cue.actor,hand:Hand=cue.hand,def=set.objects![id],item=state.stage.objects![id];
 const source=world.querySelector<HTMLElement>(`[data-actor="${actor}"]`);
 const arm=source?.querySelector<SVGGElement>(`[data-arm="${hand}"]`),body=source?.querySelector<SVGGElement>('[data-body-drop]');
 if(body)body.style.translate='';
 const a=cast[actor]??={items:[]};let g=arm?.getScreenCTM();
 if(!g||!g.a||!g.d)return cast;
 const rect=world.getBoundingClientRect(),w=rect.width,h=rect.height,scale=Math.hypot(g.a,g.b);
 if(!w||!h)return cast;
 const point=(p:FloorPose)=>new DOMPoint(rect.left+p.x*w/100,rect.top+p.y*h/100);
 const p0=surfacePosition(set,id,cue.fromMark),p1=surfacePosition(set,id,cue.toMark);
 const phase=contactPhase(cue.action,elapsed),u=phase.travel??0;
 const lerp=(x:number,y:number,t:number)=>x+(y-x)*t;
 const targetPose={x:lerp(p0.x,p1.x,u),y:lerp(p0.y,p1.y,u),scale:lerp(p0.scale,p1.scale,u),angle:p1.angle,depth:p1.depth};
 const dock=cue.action==='tuck'&&cue.container?surfacePosition(set,cue.container,state.stage.objects![cue.container].mark):
  cue.action==='slide'?targetPose:cue.action==='pickup'?p0:p1;
 const axis=state.stage.actors[actor].facing||1,angle=(dock.angle*Math.PI)/180;
 const unit=dock.scale*h/600,center=point(dock),socket=cue.socket??0;
 let goal=new DOMPoint(center.x+Math.cos(angle)*socket*unit,center.y+Math.sin(angle)*socket*unit);
 a.phase=phase.phase;
 const stack=a.items.find(o=>o.kind==='book-stack'&&o.hand!==hand);
 const idle=stack?stackSupport(stack.hand):free(hand);
 const base=(cue.action==='pickup'&&!phase.attached||['place','return','tuck'].includes(cue.action)&&!phase.attached||
    cue.action==='slide'||cue.action==='operate'||cue.action==='catch'&&!phase.attached)?idle:carry(hand);
 const held:Held={id,kind:def.kind,hand,state:item.state,axis,socket,inscription:item.inscription,tucked:def.kind==='notebook'&&Object.values(state.stage.objects??{}).some(o=>o.container===id),letterDirection:axis,...(def.on?{spine:true}:{})};
 a.items=a.items.filter(o=>o.id!==id);
 a.hideFloor=id;
 const visible=(pose:FloorPose,coverLift?:number)=>{a.floor={id,pose,state:item.state,spine:!!def.on,coverLift};};
 if(cue.action==='examine'){
  const q=phase.inspection??0,home=carry(hand);
  a.reach={hand,target:{x:home.x+sideSign(hand)*10*q,y:home.y-36*q},pinch:true};
  a.items.push({...held,angle:sideSign(hand)*-28*q});
  return cast;
 }
 if(cue.action==='operate'){
  const layer=set.layers?.find(l=>l.hinge&&l.when?.object===id);
  if(!layer)return cast;
  const start=cue.previousState==='open'?1:0,end=cue.value==='open'?1:0;
  const fraction=lerp(start,end,u),rotation=fraction*(layer.hinge==='left'?-84:84)*Math.PI/180;
  a.hinge={id,fraction};
  const hingeX=layer.x+(layer.hinge==='right'?layer.width:0),hingeY=layer.y+layer.height/2;
  const dx=(def.x-hingeX)*world.clientWidth/100,dy=(def.y-hingeY)*world.clientHeight/100;
  const perspective=1+dx*Math.sin(rotation)/900;
  goal=new DOMPoint(rect.left+(hingeX/100+dx*Math.cos(rotation)/perspective/world.clientWidth)*w,
   rect.top+(hingeY/100+dy/perspective/world.clientHeight)*h);
 }else if(cue.action==='catch'){
  const hand0:Hand=cue.sourceHand??'right';
  const src=world.querySelector<SVGGElement>(`[data-actor="${cue.from}"] [data-arm="${hand0}"]`)?.getScreenCTM();
  if(!src)return cast;
  const onStack=def.on&&state.stage.objects?.[def.on]?.holder===cue.from,home=onStack?stackCarry(hand0):carry(hand0);
  const source= new DOMPoint(home.x,home.y+(onStack?-34:0)).matrixTransform(src);
  const facing=state.stage.actors[actor].facing||1;
  const end=new DOMPoint(120+sideSign(hand)*85,282).matrixTransform(g);
  const sourceScale=Math.hypot(src.a,src.b),fromAxis=(onStack?-1:1)*sideSign(hand0)*Math.sign(src.a||1);
  const fromCenter=new DOMPoint(source.x+OBJECT_RIGS[def.kind].grip*fromAxis*sourceScale,source.y);
  // Mirroring the cover and turning it upside down are different motions.
  // Tip its leading edge toward the receiver and show the cover as it falls.
  const theta=(end.x<source.x?-1:1)*18*u;
  // The book slips independently of both hands. The receiving wrist meets
  // the moving socket before it takes ownership and absorbs the drop.
  const dx=Math.cos(theta*Math.PI/180),dy=Math.sin(theta*Math.PI/180);
  goal=end;
  const fallScale=lerp(sourceScale,scale,u);
  if(!phase.attached)visible({x:(lerp(fromCenter.x,end.x-dx*socket*scale,u)-rect.left)/w*100,
   y:(lerp(fromCenter.y,end.y-dy*socket*scale,u)-Math.sin(Math.PI*u)*7*scale-rect.top)/h*100,
   angle:theta,scale:fallScale*600/h,depth:Math.max(set.marks[state.stage.actors[actor].mark??'']?.depth??51,set.marks[state.stage.actors[cue.from].mark??'']?.depth??51)+1},u);
  else a.items.push({...held,coverLift:1,angle:facing*theta*(phase.reach??0)});
 }else if(cue.action==='slide')visible(targetPose);
 else if(!phase.attached){
  if(cue.action!=='tuck'||phase.phase==='lower')visible(dock);
 }else{
  const weight=phase.reach??0,localAxis=new DOMPoint(0,0).matrixTransform(g.inverse());
  const vector=new DOMPoint(Math.cos(angle)*axis,Math.sin(angle)*axis).matrixTransform(g.inverse());
  const localAngle=Math.atan2(vector.y-localAxis.y,vector.x-localAxis.x)*180/Math.PI;
  a.items.push({...held,angle:localAngle*weight,size:lerp(1,unit/scale,weight)});
 }
 const reach=phase.reach??0;
 // A closing leaf can sweep a full arm span. Take a lateral half-step
 // while reaching and follow the latch back to the closed position.
 if(source&&arm&&cue.action==='operate'&&reach>0){
  const shoulder=new DOMPoint(hand==='right'?164:76,213).matrixTransform(g);
  const dx=goal.x-shoulder.x,extra=Math.max(0,Math.abs(dx)-104*scale);
  if(extra){
   const baseX=parseFloat(source.style.translate)||0,baseY=parseFloat(source.style.translate.split(' ')[1])||0;
   source.style.translate=(baseX+Math.sign(dx)*extra*reach*world.clientWidth/w)+'px '+baseY+'px';
   g=arm.getScreenCTM()||g;
  }
 }
 a.anchor={object:id,actor,hand,x:(goal.x-rect.left)/w*100,y:(goal.y-rect.top)/h*100,phase:phase.phase,
  active:cue.action==='operate'||cue.action==='slide'?!!phase.attached:reach>=.9999,
  concealed:cue.action==='tuck'&&!phase.attached};
 // Shift the upper body into a low reach. Use the parent's actual coordinate
 // system so a mirrored rig, seated drop and moving camera remain registered.
 const shoulder=new DOMPoint(hand==='right'?164:76,213).matrixTransform(g);
 const dx=goal.x-shoulder.x,dy=goal.y-shoulder.y,dist=Math.hypot(dx,dy);
 if(body&&arm&&dist>104*scale&&reach>0){
  const standing=!source?.dataset.rest||source.dataset.rest==='standing';
  const canBend=standing&&dy>Math.abs(dx)&&['pickup','return','place','tuck','slide'].includes(cue.action);
  const sideLimit=Math.abs(dx)>0?68*scale*dist/Math.abs(dx):Infinity;
  const allowance=canBend?Math.min(152*scale,sideLimit):68*scale;
  const amount=Math.min(allowance,dist-104*scale)*reach/dist;
  const parent=(body.parentElement as unknown as SVGGElement).getScreenCTM();
  if(parent){
   const p=new DOMPoint(0,0).matrixTransform(parent.inverse()),q=new DOMPoint(dx*amount,dy*amount).matrixTransform(parent.inverse());
   const shift={x:q.x-p.x,y:q.y-p.y};
   // A low tabletop can lie below a standing actor's arm span. Bend the knees
   // with the lowering hips while keeping both soles planted at their marks.
   if(canBend)a.hipShift=shift;
   body.style.translate=shift.x+'px '+shift.y+'px';
   g=arm.getScreenCTM()||g;
  }
 }
 const local=goal.matrixTransform(g.inverse());
 if(reach>.985&&solveWrist(hand,local).clamped)a.issue='out-of-reach';
 a.reach={hand,target:mix(base,local,reach),pinch:!!phase.attached};
 if(cue.action!=='operate'&&cue.action!=='catch'&&def.kind!=='chair')a.surfaceDepth=dock.depth+1;
 return cast;
}
// Evaluate against the displayed matrices. Mirroring, costume proportions, moving
// marks, seated body drop and the current camera are already present in each arm.
function sample(world:HTMLElement,set:StageSet,state:StoryState,cue:any,elapsed:number):Cast{
 const cast=castItems(set,state);
 if(!cue)return cast;
 const {object:id,action}=cue;
 if(['pickup','place','return','tuck','slide','examine','operate','catch'].includes(action))return surfaceCast(world,set,state,cue,elapsed,cast);
 if(action==='fold'||action==='unfold'){
  const actor=cast[cue.actor],note=actor?.items.find(i=>i.id===id);
  if(note){note.unfold=contactPhase(action,elapsed).travel;actor.phase=contactPhase(action,elapsed).phase;}
  return cast;
 }
 if(action==='turn'){
  const page=cast[cue.actor]?.items.find(i=>i.id===id);
  if(page){page.turn=contactPhase('turn',elapsed).turn;page.oldInk=cue.previousInk;}
  return cast;
 }
 if(action==='write'){
  const page=cast[cue.actor]?.items.find(i=>i.id===id);
  if(page)page.written=contactPhase('write',elapsed).write;
  return cast;
 }
 const def=set.objects?.[id],item=state.stage.objects?.[id];
 const giver=state.stage.actors[cue.from],receiver=state.stage.actors[cue.to];
 if(!def||!item||!giver||!receiver)return cast;
 const from=cast[cue.from]??={items:[]},to=cast[cue.to]??={items:[]};
 const gh:Hand=cue.giverHand,rh:Hand=cue.receiverHand;
 const arm=(id:string,hand:Hand)=>world.querySelector<SVGGElement>(`[data-actor="${id}"] [data-arm="${hand}"]`)?.getScreenCTM();
 const g=arm(cue.from,gh),r=arm(cue.to,rh);
 if(!g||!r)return cast;
 const shoulder=(h:Hand,m:DOMMatrix)=>new DOMPoint(h==='right'?164:76,213).matrixTransform(m);
 const gs=shoulder(gh,g),rs=shoulder(rh,r);
 const direction=Math.sign(rs.x-gs.x)||1,grip=OBJECT_RIGS[def.kind].grip;
 // Reach circles are measured in the same screen coordinates. Share the work
 // in proportion to each actor's scale, then offset the two sockets on the object.
 const giverScale=Math.hypot(g.a,g.b),receiverScale=Math.hypot(r.a,r.b);
 const share=giverScale/(giverScale+receiverScale);
 const center={x:gs.x+(rs.x-gs.x)*share,y:gs.y+(rs.y-gs.y)*share+30*Math.min(giverScale,receiverScale)};
 const phase=contactPhase(action,elapsed,cue.extended);
 const owner=phase.owner==='receiver'?'receiver':'giver';
 const objectScale=owner==='giver'?giverScale:receiverScale+(giverScale-receiverScale)*(phase.receiver??0);
 const target=(m:DOMMatrix,sign:number)=>new DOMPoint(center.x+direction*sign*grip*objectScale,center.y).matrixTransform(m.inverse());
 const gt=target(g,-1),rt=target(r,1);
 if(solveWrist(gh,gt).clamped||solveWrist(rh,rt).clamped){
  from.issue=to.issue='out-of-reach';return cast;
 }
 const giverHome=owner==='giver'?carry(gh):free(gh);
 const receiverHome=owner==='receiver'?carry(rh):free(rh);
 from.reach={hand:gh,target:mix(giverHome,gt,phase.giver??0),pinch:owner==='giver'||phase.phase==='shared-contact'};
 to.reach={hand:rh,target:mix(receiverHome,rt,phase.receiver??0),pinch:owner==='receiver'||phase.phase==='shared-contact'};
 from.phase=to.phase=phase.phase;
 from.items=from.items.filter(i=>i.id!==id);to.items=to.items.filter(i=>i.id!==id);
 const actor=owner==='giver'?from:to,hand=owner==='giver'?gh:rh,holder=owner==='giver'?giver:receiver;
 const orientation=cue.reverseGrip?-1:1;
 const m=owner==='giver'?g:r,local=m.inverse(),axis=direction*holder.facing*orientation;
 const angle=Math.atan2(local.b*direction*orientation*axis,local.a*direction*orientation*axis)*180/Math.PI;
 actor.items.push({id,kind:def.kind,hand,state:item.state,axis,angle,size:objectScale/(owner==='giver'?giverScale:receiverScale),socket:(owner==='giver'?-grip:grip)*orientation,
  inscription:item.inscription,letterDirection:holder.facing});
 return cast;
}
export function ContactStage({world,set,state,paused,reduced,rehearsalMs,children}:{world:RefObject<HTMLDivElement|null>;set?:StageSet;state:StoryState;paused:boolean;reduced:boolean;rehearsalMs?:number;children:ReactNode}){
 const anchor=useRef<HTMLSpanElement>(null);
 const [sampled,setSampled]=useState<{key:string;value:Cast}>();
 const key=state.stage.background+'|'+state.cursor+'|'+JSON.stringify(state.stage.objects);
 const clock=useRef({key:'',elapsed:0}),last=useRef({cursor:state.cursor,history:state.history.length});
 const pausedRef=useRef(paused);pausedRef.current=paused;
 useLayoutEffect(()=>{
  // Child layout effects also run on the first paint of a frozen motion strip,
  // before React attaches the parent world's ref.
  const root=world.current??anchor.current?.parentElement;if(!set||!root)return;
  const prior=last.current;
  last.current={cursor:state.cursor,history:state.history.length};
  const fresh=state.history.length===prior.history+1&&prior.cursor!==state.cursor;
  const explicit=activeContactCue(state.cues,state.stage.objects);
  const outstanding=Object.entries(state.stage.objects??{}).find(([,item])=>item.holder&&item.offeredTo&&state.stage.actors[item.holder]&&state.stage.actors[item.offeredTo]);
  let cue=explicit;
  if(!cue&&outstanding){
   const [object,item]=outstanding,from=item.holder!,to=item.offeredTo!;
   cue={object,action:'offer',from,to,giverHand:item.hand??nearHand(state.stage.actors[from],state.stage.actors[to],set),
    receiverHand:nearHand(state.stage.actors[to],state.stage.actors[from],set)};
  }
  if(!cue){setSampled({key,value:castItems(set,state)});return;}
  const normalDuration=CONTACT_MS[cue.action as ContactAction];
  const approach=cue.previousMark&&cue.stance&&cue.previousMark!==cue.stance?900:0;
  const duration=normalDuration+approach;
  const moving=cue.finalStance?root.querySelector<HTMLElement>(`[data-actor="${cue.actor}"]`):null;
  if(clock.current.key!==key)clock.current={key,elapsed:fresh&&explicit?0:duration};
  const playback=clock.current;
  const stationary=reduced||state.ended;
  let frame=0,previous:number|undefined;
  const paint=()=>{
   const t=Math.max(0,Math.min(duration,rehearsalMs??(stationary?duration:playback.elapsed)));
   const actionTime=Math.max(0,t-approach);
   if(moving){moving.style.translate='';moving.style.scale='';}
   if(moving&&cue.previousMark&&cue.stance&&cue.finalStance!==cue.previousMark){
    const origin=set.marks[cue.previousMark],stance=set.marks[cue.stance],end=set.marks[cue.finalStance];
    const travel=contactPhase(cue.action,actionTime).travel??0;
    const approachT=approach?Math.min(1,t/approach):1;
    const smooth=approachT*approachT*(3-2*approachT);
    const offset=(key:'x'|'y'|'scale')=>(origin[key]-stance[key])*(1-smooth)+(stance[key]-end[key])*(1-travel);
    moving.style.translate=(offset('x')*root.clientWidth/100)+'px '+(offset('y')*root.clientHeight/100)+'px';
    moving.style.scale=String(1+offset('scale')/end.scale);
   }
   const value=sample(root,set,state,cue,actionTime);
   setSampled({key,value});
  };
  const tick=(now:number)=>{
   if(previous!==undefined&&!pausedRef.current&&!document.hidden)playback.elapsed+=Math.min(80,now-previous);
   previous=now;paint();
   if(playback.elapsed<duration&&!pausedRef.current&&!document.hidden)frame=requestAnimationFrame(tick);
  };
  paint();
  if(!stationary&&!paused&&rehearsalMs===undefined&&playback.elapsed<duration)frame=requestAnimationFrame(tick);
  const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(paint);observer?.observe(root);
  return()=>{cancelAnimationFrame(frame);observer?.disconnect();if(moving){moving.style.translate='';moving.style.scale='';const body=moving.querySelector<SVGGElement>('[data-body-drop]');if(body)body.style.translate='';}};
 // A host can reconstruct state objects for the same saved cursor.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[key,set,paused,reduced,rehearsalMs,world,state.ended]);
 const cast=sampled?.key===key?sampled.value:set?castItems(set,state):{};
 return <ContactContext.Provider value={cast}><span ref={anchor} hidden/>{children}
  {Object.values(cast).map(({anchor:p})=>p&&<i key={'socket-'+p.object} data-surface-target={p.object} data-owner={p.actor} data-hand={p.hand} data-phase={p.phase} data-concealed={p.concealed} data-touching={p.active} aria-hidden="true" style={{position:'absolute',pointerEvents:'none',left:p.x+'%',top:p.y+'%',width:0,height:0}}/>)}
  {set&&Object.entries(state.stage.objects??{}).map(([id,item])=>{
   const def=set.objects?.[id];
   const active=Object.values(cast).find(a=>a.hideFloor===id);
   if(!def||(!def.surface&&!active)||def.kind==='door')return null;
   const at=active?active.floor:!item.holder&&!item.container?{id,state:item.state,pose:surfacePosition(set,id,item.mark),spine:!!def.on}:undefined;
   if(!at)return null;
   const p=at.pose;
   const tucked=def.kind==='notebook'&&Object.entries(state.stage.objects??{}).some(([child,o])=>{
    const action=Object.values(cast).find(a=>a.hideFloor===child);
    return o.container===id&&(!action||action.anchor?.concealed);
   });
   return <svg key={id} data-surface-object={id} aria-label={def.kind} viewBox="-60 -60 120 120" style={{position:'absolute',left:p.x+'%',top:p.y+'%',width:p.scale*20+'cqh',height:p.scale*20+'cqh',overflow:'visible',pointerEvents:'none',transform:'translate(-50%,-50%)',zIndex:p.depth}}>
    <HandObject item={{id,kind:def.kind,hand:'right',state:at.state,tucked,axis:1,socket:0,angle:p.angle,inscription:item.inscription,spine:at.spine,coverLift:at.coverLift}} wx={0} wy={0}/>
   </svg>;
  })}
  {Object.entries(state.stage.objects??{}).map(([id,o])=>o.container&&<span key={'stored-'+id} hidden data-stored-object={id} data-container={o.container}/>)}
  {Object.entries(cast).map(([id,a])=>a.surfaceDepth!==undefined&&<TabletopArms key={id} actor={id} depth={a.surfaceDepth}/>)}
 </ContactContext.Provider>;
}

// A desk occludes the pelvis and chair, while the working hands sit on its
// top. SVG use instances project the two actual arm drawings into that depth
// plane. Their original groups remain measurement sources and do not paint.
function TabletopArms({actor,depth}:{actor:string;depth:number}){
 const overlay=useRef<SVGSVGElement>(null);
 useLayoutEffect(()=>{
  const svg=overlay.current,world=svg?.parentElement;if(!svg||!world)return;
  const source=world.querySelector<HTMLElement>(`[data-actor="${actor}"]`);if(!source)return;
  const draw=()=>{
   svg.style.visibility=source.style.visibility;
   const m=svg.getScreenCTM();if(!m||!m.a||!m.d)return;
   for(const use of svg.querySelectorAll('use')){
    const arm=source.querySelector<SVGGElement>(`[data-arm="${use.dataset.surfaceHand}"]`);
    const matrix=(arm?.parentElement as unknown as SVGGElement)?.getScreenCTM();
    if(!arm?.id||!matrix)continue;
    const p=m.inverse().multiply(matrix);
    use.setAttribute('href','#'+arm.id);
    use.setAttribute('transform',`matrix(${p.a} ${p.b} ${p.c} ${p.d} ${p.e} ${p.f})`);
   }
  };
  draw();
  const changed=new MutationObserver(draw);changed.observe(source,{subtree:true,attributes:true,attributeFilter:['style','transform']});
  const resize=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(draw);resize?.observe(world);resize?.observe(source);
  return ()=>{changed.disconnect();resize?.disconnect();};
 },[actor,depth]);
 return <svg ref={overlay} data-tabletop-hands={actor} aria-hidden="true" style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',overflow:'visible',zIndex:depth}}>
  <use data-surface-hand="left"/><use data-surface-hand="right"/>
 </svg>;
}

// Legacy read-book / take-notes assets remain available for a single open
// study item. A physical pencil and paper use two independent, solved hands.
export function rigContactPose(contact:RigContact|undefined){
 const pose:Record<string,number>={},attachments:Held[]=[];
 let support:Hand|undefined;
 if(!contact)return {pose,attachments,support};
 const items=contact.items,paired=items.some(i=>i.kind==='pencil')&&items.some(i=>i.kind==='book'||i.kind==='notebook');
 const set=(side:Hand,p:Point,elbowOut=false)=>{const solved=solveWrist(side,p,elbowOut);pose[side+'UpperArm']=solved.upper;pose[side+'Forearm']=solved.forearm;};
 const page=items.find(i=>i.kind!=='pencil');
 const writing=paired&&page?.poised&&page.state==='open';
 for(const item of items){
  if((item.kind==='notebook'||item.kind==='book')&&item.state==='open'&&!paired&&!contact.reach&&!item.inscription&&item.turn===undefined)continue;
  const hand=writing?(item.kind==='pencil'?'right':'left'):item.hand;
  let target=item.kind==='book-stack'||item.offsetY===-34?stackCarry(hand):carry(hand);
  if(writing&&item.kind!=='pencil')target={x:94,y:321};
  if(writing&&item.kind==='pencil'){
   const t=page.written??(page.inscription?1:0);
   const line=pageLine(page.inscription??'',t);
   const direction=page.letterDirection??1;
   const across=27+line.x*direction,y=line.y-5;
   // Match the tilted page matrix below. The sharpened tip is (-13.5,16)
   // from the pinching fingers, regardless of the writer's facing.
   const lift=page.inscription?Math.max(0,(t-.94)/.06):0;
   target={x:94+across+.17*y+13.5+lift*5,y:321-.10*across+.64*y-16+(t<1?Math.sin(t*120):0)-lift*4};
  }
  if(contact.reach?.hand!==hand)set(hand,target,paired||item.kind==='book-stack'||item.offsetY===-34);
  attachments.push({...item,hand,...(writing&&item.kind!=='pencil'?{axis:1,socket:-27}:{}),...(writing&&item.kind==='pencil'?{poised:true}:{})});
 }
 const stack=items.find(o=>o.kind==='book-stack');
 if(stack){
  const other=stack.hand==='right'?'left':'right';
  if(contact.reach?.hand!==other&&!items.some(o=>o.hand===other)){
   support=other;set(other,stackSupport(stack.hand),true);
  }
 }
 if(contact.reach)set(contact.reach.hand,contact.reach.target,!!stack);
 return {pose,attachments,support};
}
function pageLines(text:string):string[]{
 const lines=[''];
 for(const word of text.split(/\s+/)){
  if(lines.at(-1)!.length+word.length>14)lines.push('');
  lines[lines.length-1]+=(lines.at(-1)?' ':'')+word;
 }
 return lines;
}
function pageLine(text:string,t:number){
 const lines=pageLines(text);
 let count=Math.round(t*lines.join('').length),index=0;
 while(index<lines.length-1&&count>lines[index].length){count-=lines[index++].length;}
 return {x:-17+count*2.55,y:-5+index*7};
}
export function HandObject({item,wx,wy}:{item:Held;wx:number;wy:number}){
 const {kind,axis,socket,state,poised}=item;
 return <g data-contact-object={item.id} data-held-item={state+'-'+kind} data-grip-hand={item.hand} transform={`translate(${wx} ${wy+(item.offsetY??0)}) rotate(${item.angle??0}) scale(${item.size??1})`} stroke="#433c37" strokeWidth="1.3" strokeLinejoin="round">
 {kind==='pencil'?(poised?<g transform="rotate(40)"><circle data-pencil-tip="true" cy="21" r=".1" fill="transparent" stroke="none"/><path d="M-2 -36h4v51l-2 6-2-6z" fill="#e6ad3f"/><path d="M-2 15h4l-2 6z" fill="#e6c49c"/><path d="m-1 18 1 3 1-3" fill="#37322d"/><path d="M-2 -35h4v5h-4z" fill="#e38c85"/></g>:
 <g transform={`scale(${axis} 1) translate(${-socket} 0)`}>
  <path d="M-31 -2.8H24L33 0 24 2.8H-31Q-34 0 -31 -2.8Z" fill="#efbe4e"/><path d="M23 -2.7 33 0 23 2.7Z" fill="#e7c69c"/><path d="m29 -1.2 4 1.2-4 1.2" fill="#383735"/>
  <path d="M-31 -2.7h5v5.4h-5q-3-2.7 0-5.4Z" fill="#d9817c"/><path d="M-26 -2.8h5v5.6h-5z" fill="#afbab9"/><path d="M-18 -1h40" stroke="#fff0a3" strokeWidth=".9"/>
 </g>):<g transform={`${poised?'matrix(1 -.10 .17 .64 0 0)':''} scale(${axis} 1) translate(${-socket} ${poised?-5:0})`}>
  {kind==='chair'?<g><path d="M-40 7l4 165h8L-20 9m49-2L20 168h8L45 7" fill="#815438"/><path d="M-48 -7Q0 -21 48 -7l-3 39q-46 -8 -89 0Z" fill="#a87750"/><path d="M-40 76L35 68l36 20-76 13Z" fill="#a77c57"/><path d="M-4 101l1 91h8l5-91M58 91l-3 76h7l5-78" fill="#69432f"/><path d="M-38 0Q-9 -9 39 -1" stroke="#c49b77" fill="none"/></g>
  :kind==='note'?<FoldedNote value={item.unfold??(state==='open'?1:0)} ink={item.inscription}/>

  :item.spine?<SlippingVolume lift={item.coverLift??1}/>:kind==='book-stack'?<g>{['#315b62','#b57352','#4b596b'].map((color,i)=><g key={i} transform={`translate(${i%2?3:-1} ${-i*11}) rotate(${i%2?-3:2})`}><path d="M-34 -7h63l5 4v8h-64l-4-4Z" fill={color}/><path d="M-26 -3h57v5h-57Z" fill="#eddcba" strokeWidth=".65"/><path d="M-29 -2h8" stroke="#d8bd82"/></g>)}</g>
  :<>
  <path d="M-31 -22 Q-8 -24 0 -19 Q14 -23 31 -22 L31 21 Q12 20 0 24 Q-10 21 -31 22Z" fill={kind==='book'?'#306760':'#405e71'}/>
  {state==='open'&&kind==='notebook'?<>
   <rect x="-30" y="-23" width="60" height="43" rx="2" fill="#fff6df"/>
   <path d="M-22 -10H25 M-22 -2H25 M-22 6H25 M-22 14H25" fill="none" stroke="#9cabb3" strokeWidth=".65"/>
   <path d="M-22 -19V19" stroke="#ce9f96" strokeWidth=".65"/>
   {[-23,-13,-3,7,17,26].map(x=><path key={x} d={`M${x} -19q-3 -7 1 -7`} fill="none" stroke="#6a7279" strokeWidth="1.35"/>)}
  </>:state==='open'?<>
   <path d="M-29 -21 Q-13 -23 0 -18 Q14 -22 29 -21 V18 Q13 17 0 21 Q-15 18 -29 19Z" fill="#fff5db"/>
   <path d="M0 -17 V19 M-24 -13L-5 -12 M4 -12L24 -13 M-24 3L-5 5 M4 5L24 3 M-24 11L-5 12 M4 12L24 11" stroke="#9dafb3" strokeWidth=".7" fill="none"/>
  </>:<><path d="M-26 -21v41" stroke="#e0b16e" strokeWidth="2.8"/><path d="M-17 -13h26m-26 4h17" fill="none" stroke="#b2c4c6" strokeWidth="1"/></>}
  {kind==='notebook'&&item.tucked&&<g data-tucked-corner="true"><path d="M9 -21L26 -34l3 12-2 3Z" fill="#fff0bf" stroke="#9e8555"/><path d="M17 -26l9 5" stroke="#caa66e" fill="none"/></g>}
  {item.turn!==undefined&&item.turn<1&&<g data-page-turn={item.turn.toFixed(3)}>
   <path d={`M-28 -20H28 Q${33-13*item.turn} ${8-35*item.turn} ${26-54*item.turn} ${19-45*item.turn} Q-2 ${20-39*item.turn} -28 ${18-40*item.turn}Z`} fill="#faf0d2" stroke="#bdaa8d"/>
   <path d={`M-28 ${18-40*item.turn} Q-1 ${20-39*item.turn} ${26-54*item.turn} ${19-45*item.turn}`} fill="none" stroke="#c8b794"/>
   {item.oldInk&&item.turn<.45&&<text x="-18" y={-5-18*item.turn} fontSize="6" stroke="none" opacity={1-item.turn*2} fill="#334955">{item.oldInk}</text>}
  </g>}
  {item.inscription&&state==='open'&&<g transform={`scale(${axis*(item.letterDirection??1)} 1)`} fill="#23394b" stroke="none" fontSize="6.2" fontFamily="Georgia,serif" fontStyle="italic">
   {pageLines(item.inscription.slice(0,Math.round(item.inscription.length*(item.written??1)))).map((line,i)=><text x="-17" y={-5+i*7} key={i}>{line}</text>)}
  </g>}
 </>}
 </g>}
 {!poised&&<circle data-opposite-socket={item.id} cx={-2*socket*axis} r=".1" fill="transparent" stroke="none"/>}
 <circle data-grip-socket={item.id} r=".1" fill="transparent" stroke="none"/>
 </g>;
}
// The spine sits against the supporting fingers. A changing projection of the
// cover lets a loose volume tip toward the viewer without moving its socket.
function SlippingVolume({lift}:{lift:number}){
 const depth=8+32*lift,top=-4-depth;
 return <g data-cover-lift={lift.toFixed(3)}>
  <path d={`M-39 -4L-33 ${top}H39L34 -4Z`} fill="#246a73"/>
  <g transform={`translate(0 -4) matrix(1 0 -.12 ${depth/40} 0 0)`} fill="none" stroke="#f3c97c" strokeWidth="1.65">
   <path d="M-31 -4H28V-36H-31Z"/><circle cx="-2" cy="-20" r="12"/>
   <ellipse cx="-2" cy="-20" rx="5.4" ry="12"/><path d="M-13 -23Q-2 -18 9 -23m-22 7q11 4 22 0"/>
  </g>
  <path d="M-39 -4H34L39 -8V1L34 6H-39Z" fill="#194c55"/>
  <path d="M-34 -1H32L36 -4V0L32 3H-34Z" fill="#f1dbaf" strokeWidth=".7"/>
  <path d="M-38 -3h5v8h-5Z" fill="#c29a5d" strokeWidth=".65"/>
 </g>;
}
function FoldedNote({value:t,ink}:{value:number;ink?:string}){
 const w=23+8*t,h=12+10*t,top=-h;
 return <g data-unfold={t.toFixed(3)}>
  <path d={`M${-w} ${top+2}L${w-1} ${top} ${w+1} ${h-1} ${-w+2} ${h}Z`} fill="#fff0bf"/>
  <path d={`M${-w} ${top+2}L1 ${5-4*t} ${w-1} ${top}`} fill={t<.5?'#f8e9b6':'none'} stroke="#c9ac79" opacity={1-t}/>
  <path d={`M0 ${top}l2 ${2*h-1}m${-w-1} ${-h}l${2*w} 1`} fill="none" stroke="#c9ac79" opacity={t}/>
  {t>.34&&<text x="0" y="-7" textAnchor="middle" fill="#23485b" stroke="none" fontFamily="Georgia,serif" fontStyle="italic" fontSize="6" opacity={Math.min(1,(t-.34)/.5)}>{pageLines(ink??'').map((l,i)=><tspan key={i} x="0" dy={i?8:0}>{l}</tspan>)}</text>}
 </g>;
}
export function ContactHand({wx,wy,side,gripping,cradle,skin,ink}:{wx:number;wy:number;side:Hand;gripping:boolean;cradle?:boolean;skin:string;ink:string}){
 return <g data-hand={cradle?'support':gripping?'pinch':'reach'} data-contact-wrist={side} transform={`translate(${wx} ${wy}) scale(${sideSign(side)} 1)`} fill={skin} stroke={ink} strokeWidth="1.5" strokeLinejoin="round">
 {cradle?<><path d="M6 7Q10 1 7-5Q5-9 2-8Q0-7 1-3L-9-4Q-14-6-16-3Q-17 0-14 2L-7 7Q-1 13 6 7Z"/><path d="M-12 0Q-6 4-2 4M-7-2l6 3" fill="none"/></>:gripping?<><path d="M-8 -5 C-6 -9 -3 -9 1 -8 L8 -6 Q12 -5 11 -2 Q11 0 8 0 L4 -1 Q9 1 8 4 Q7 6 5 5 Q6 8 4 9 Q2 10 0 8 Q1 11 -2 11 L-7 8 Q-12 6 -11 2Z"/><path d="M-5 -3 Q-4 -6 0 -5 L6 -2 M0 0 Q4 1 5 4 M-3 3 L1 6" fill="none"/></>:
 <><path d="M-8 -6 Q-3 -10 2 -8 L7 -4 L19 -2 Q23 0 19 2 L7 2 L16 5 Q20 7 17 9 L6 7 L13 10 Q15 12 12 13 L3 10 Q6 15 1 14 L-6 10 Q-13 7 -10 1Z"/><path d="M-4 -3 Q1 -3 5 0" fill="none"/></>}
 </g>;
}
