import {createContext,useContext,useLayoutEffect,useRef,useState,type ReactNode,type RefObject} from 'react';
import {CONTACT_MS,activeContactCue,contactPhase,solveWrist,type ContactAction,type Hand,type Point} from '../../../functions/learning-content/src/contact-motion.js';
import {OBJECT_RIGS,nearHand,type StageObject,type StageSet} from '../../../functions/learning-content/src/cinematic-stage.js';
import type {StoryState} from '../../../functions/learning-content/src/story-engine.js';

interface Held {
 id:string;kind:StageObject['kind'];state:string;hand:Hand;axis:number;socket:number;
 poised?:boolean;inscription?:string;written?:number;letterDirection?:number;size?:number;angle?:number;turn?:number;oldInk?:string;
}
interface Reach {hand:Hand;target:Point;pinch:boolean}
interface RigContact {items:Held[];reach?:Reach;phase?:string;issue?:string;surfaceDepth?:number}
type Cast=Record<string,RigContact>;
const ContactContext=createContext<Cast>({});
export const useRigContact=(actor:string)=>useContext(ContactContext)[actor];
const sideSign=(hand:Hand)=>hand==='right'?1:-1;
const carry=(hand:Hand)=>({x:120+sideSign(hand)*52,y:267});
const free=(hand:Hand)=>({x:120+sideSign(hand)*52,y:317});
const mix=(a:Point,b:Point,t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t-14*Math.sin(Math.PI*t)});
function castItems(set:StageSet,state:StoryState):Cast{
 const cast:Cast={};
 for(const [id,item] of Object.entries(state.stage.objects??{})){
  const def=set.objects?.[id],holder=item.holder;
  if(!holder||!def||!state.stage.actors[holder])continue;
  const hand=item.hand??'right',actor=cast[holder]??={items:[]},orientation=item.reverseGrip?-1:1;
  actor.items.push({id,kind:def.kind,state:item.state,hand,axis:sideSign(hand)*orientation,socket:-OBJECT_RIGS[def.kind].grip*orientation,
   inscription:item.inscription,poised:item.poised,letterDirection:state.stage.actors[holder].facing});
  const actorMark=state.stage.actors[holder].mark;
  if(item.poised&&item.state==='open'&&def.kind==='notebook'&&actorMark===def.mark&&set.marks[actorMark]&&
    def.depth>set.marks[actorMark].depth)actor.surfaceDepth=def.depth;

 }
 return cast;
}
// Evaluate against the displayed matrices. Mirroring, costume proportions, moving
// marks, seated body drop and the current camera are already present in each arm.
function sample(world:HTMLElement,set:StageSet,state:StoryState,cue:any,elapsed:number):Cast{
 const cast=castItems(set,state);
 if(!cue)return cast;
 const {object:id,action}=cue;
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
  const duration=CONTACT_MS[cue.action as ContactAction];
  if(clock.current.key!==key)clock.current={key,elapsed:fresh&&explicit?0:duration};
  const playback=clock.current;
  const stationary=reduced||state.ended;
  let frame=0,previous:number|undefined;
  const paint=()=>{
   const t=Math.max(0,Math.min(duration,rehearsalMs??(stationary?duration:playback.elapsed)));
   const value=sample(root,set,state,cue,t);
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
  return()=>{cancelAnimationFrame(frame);observer?.disconnect();};
 // A host can reconstruct state objects for the same saved cursor.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[key,set,paused,reduced,rehearsalMs,world,state.ended]);
 const cast=sampled?.key===key?sampled.value:set?castItems(set,state):{};
 return <ContactContext.Provider value={cast}><span ref={anchor} hidden/>{children}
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
 if(!contact)return {pose,attachments};
 const items=contact.items,paired=items.some(i=>i.kind==='pencil')&&items.some(i=>i.kind==='book'||i.kind==='notebook');
 const set=(side:Hand,p:Point,elbowOut=false)=>{const solved=solveWrist(side,p,elbowOut);pose[side+'UpperArm']=solved.upper;pose[side+'Forearm']=solved.forearm;};
 const page=items.find(i=>i.kind!=='pencil');
 const writing=paired&&page?.poised&&page.state==='open';
 for(const item of items){
  if(item.kind!=='pencil'&&item.state==='open'&&!paired&&!contact.reach&&!item.inscription&&item.turn===undefined)continue;
  const hand=writing?(item.kind==='pencil'?'right':'left'):item.hand;
  let target=carry(hand);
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
  if(contact.reach?.hand!==hand)set(hand,target,paired);
  attachments.push({...item,hand,...(writing&&item.kind!=='pencil'?{axis:1,socket:-27}:{}),...(writing&&item.kind==='pencil'?{poised:true}:{})});
 }
 if(contact.reach)set(contact.reach.hand,contact.reach.target);
 return {pose,attachments};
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
 return <g data-contact-object={item.id} data-held-item={state+'-'+kind} data-grip-hand={item.hand} transform={`translate(${wx} ${wy}) rotate(${item.angle??0}) scale(${item.size??1})`} stroke="#433c37" strokeWidth="1.3" strokeLinejoin="round">
 {kind==='pencil'?(poised?<g transform="rotate(40)"><circle data-pencil-tip="true" cy="21" r=".1" fill="transparent" stroke="none"/><path d="M-2 -36h4v51l-2 6-2-6z" fill="#e6ad3f"/><path d="M-2 15h4l-2 6z" fill="#e6c49c"/><path d="m-1 18 1 3 1-3" fill="#37322d"/><path d="M-2 -35h4v5h-4z" fill="#e38c85"/></g>:
 <g transform={`scale(${axis} 1) translate(${-socket} 0)`}>
  <path d="M-31 -2.8H24L33 0 24 2.8H-31Q-34 0 -31 -2.8Z" fill="#efbe4e"/><path d="M23 -2.7 33 0 23 2.7Z" fill="#e7c69c"/><path d="m29 -1.2 4 1.2-4 1.2" fill="#383735"/>
  <path d="M-31 -2.7h5v5.4h-5q-3-2.7 0-5.4Z" fill="#d9817c"/><path d="M-26 -2.8h5v5.6h-5z" fill="#afbab9"/><path d="M-18 -1h40" stroke="#fff0a3" strokeWidth=".9"/>
 </g>):<g transform={`${poised?'matrix(1 -.10 .17 .64 0 0)':''} scale(${axis} 1) translate(${-socket} ${poised?-5:0})`}>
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
  {item.turn!==undefined&&item.turn<1&&<g data-page-turn={item.turn.toFixed(3)}>
   <path d={`M-28 -20H28 Q${33-13*item.turn} ${8-35*item.turn} ${26-54*item.turn} ${19-45*item.turn} Q-2 ${20-39*item.turn} -28 ${18-40*item.turn}Z`} fill="#faf0d2" stroke="#bdaa8d"/>
   <path d={`M-28 ${18-40*item.turn} Q-1 ${20-39*item.turn} ${26-54*item.turn} ${19-45*item.turn}`} fill="none" stroke="#c8b794"/>
   {item.oldInk&&item.turn<.45&&<text x="-18" y={-5-18*item.turn} fontSize="6" stroke="none" opacity={1-item.turn*2} fill="#334955">{item.oldInk}</text>}
  </g>}
  {item.inscription&&state==='open'&&<g transform={`scale(${axis*(item.letterDirection??1)} 1)`} fill="#23394b" stroke="none" fontSize="6.2" fontFamily="Georgia,serif" fontStyle="italic">
   {pageLines(item.inscription.slice(0,Math.round(item.inscription.length*(item.written??1)))).map((line,i)=><text x="-17" y={-5+i*7} key={i}>{line}</text>)}
  </g>}
 </g>}
 {!poised&&<circle data-opposite-socket={item.id} cx={-2*socket*axis} r=".1" fill="transparent" stroke="none"/>}
 <circle data-grip-socket={item.id} r=".1" fill="transparent" stroke="none"/>
 </g>;
}
export function ContactHand({wx,wy,side,gripping,skin,ink}:{wx:number;wy:number;side:Hand;gripping:boolean;skin:string;ink:string}){
 return <g data-hand={gripping?'pinch':'reach'} data-contact-wrist={side} transform={`translate(${wx} ${wy}) scale(${sideSign(side)} 1)`} fill={skin} stroke={ink} strokeWidth="1.5" strokeLinejoin="round">
 {gripping?<><path d="M-8 -5 C-6 -9 -3 -9 1 -8 L8 -6 Q12 -5 11 -2 Q11 0 8 0 L4 -1 Q9 1 8 4 Q7 6 5 5 Q6 8 4 9 Q2 10 0 8 Q1 11 -2 11 L-7 8 Q-12 6 -11 2Z"/><path d="M-5 -3 Q-4 -6 0 -5 L6 -2 M0 0 Q4 1 5 4 M-3 3 L1 6" fill="none"/></>:
 <><path d="M-8 -6 Q-3 -10 2 -8 L7 -4 L19 -2 Q23 0 19 2 L7 2 L16 5 Q20 7 17 9 L6 7 L13 10 Q15 12 12 13 L3 10 Q6 15 1 14 L-6 10 Q-13 7 -10 1Z"/><path d="M-4 -3 Q1 -3 5 0" fill="none"/></>}
 </g>;
}
