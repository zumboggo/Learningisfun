import {AnimalOperator} from './CompanionStation';
import {IllustratedStationContext} from './SeatedIllustration';
import {deskTouchAt} from './conversation-contact';
import ChairActor from './ChairStation';
import {LocationAtmosphere} from './LocationAtmosphere';
import {actingAt} from '../../../functions/learning-content/src/facial-performance.js';
import {ContactStage} from './physical-contact';
import {Scenery,Shoulder,cinematicFrame,filmAnchor,fitStageWindow,objectLocation,placementStyle,useMarkWalk} from './cinematic-stage';
import {allowsHeldGesture,stageX,type StageSet} from '../../../functions/learning-content/src/cinematic-stage.js';
import {WALK_PERIOD} from './activity-motion';
import {ACTING_PROFILES} from './acting-motion';
import ActivityRunner from './ActivityRunner';
import {actorBounds,fitCamera,unionBoxes} from './camera-framing';
import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import type {StoryPackage,StoryState} from '../../../functions/learning-content/src/story-engine.js';
import PuppetActor from './PuppetActor';
import MountedActor from './MountedActor';
import {armGeometry} from './character-geometry';
import {ACTIONS,POSES,everydayAt} from '../../../functions/learning-content/src/acting-library.js';
export default function StoryStage({pack,state:incoming,restoreChair=false,current,speaking,reduced,responses={},motionPaused,onMotionPause,hideMotionControl=false,actingStyle='polished',rehearsalMs,chairOverlay=false}:{restoreChair?:boolean;chairOverlay?:boolean;rehearsalMs?:number;pack:StoryPackage;state:StoryState;current:any;speaking:boolean;reduced:boolean;responses?:Record<string,string>;motionPaused?:boolean;onMotionPause?:(paused:boolean)=>void;hideMotionControl?:boolean;actingStyle?:'classic'|'polished'}){
 // Hosts know whether this mount is a restored bookmark or a new reveal.
 const state=useMemo(()=>restoreChair&&incoming.cues?.some(c=>['chair','container','walk','animal'].includes(c.type))?
  {...incoming,cues:incoming.cues.filter(c=>!['chair','container','walk','animal'].includes(c.type))}:incoming,[incoming,restoreChair]);
 const markedLines=useMemo(()=>(/# (acting|touch) /.test(pack.script))?pack.script.split(/\r?\n/):[],[pack.script]);
 const deskTouch=deskTouchAt(markedLines,current?.line);
 const directions=actingStyle==='polished'&&markedLines.length?actingAt(markedLines,current):{};
 const [activityResponses,setActivityResponses]=useState<Record<string,Record<string,string>>>({});
 const onActivityResponse=useCallback((actor:string,value:Record<string,string>)=>setActivityResponses(old=>({...old,[actor]:value})),[]);
 const [localPaused,setLocalPaused]=useState(false),[hidden,setHidden]=useState(()=>typeof document!=='undefined'&&document.hidden);
 const paused=motionPaused??localPaused,setPaused=onMotionPause??setLocalPaused;
 useEffect(()=>{const update=()=>setHidden(document.hidden);document.addEventListener('visibilitychange',update);return()=>document.removeEventListener('visibilitychange',update);},[]);
 const suspended=paused||hidden||reduced||state.ended||current?.type==='choice';
 const set:StageSet|undefined=pack.assets.backgrounds[state.stage.background||'']?.stage;
 const atmosphere=state.stage.lighting?{...set?.atmosphere,lighting:state.stage.lighting}:set?.atmosphere;
 const heldItems:Record<string,string>={};
 for(const [id,item] of Object.entries(state.stage.objects??{})){
  const def=set?.objects?.[id];if(def&&item.holder)heldItems[item.holder]=item.state+'-'+def.kind;
 }
 const transient=[...(state.cues||[]).filter(n=>['react','perform'].includes(n.type)),...(current?.type==='act'?[current]:[])];
 const blocked=new Set(transient.flatMap(n=>[n.actor,n.targetActor].filter(Boolean)));
 const enabled=(id:string)=>!suspended&&!state.stage.actors[id]?.activity?.paused&&!blocked.has(id)&&!blocked.has(state.stage.actors[id]?.activity?.targetActor);
 const activeEntries=Object.entries(state.stage.actors).filter(([,a])=>a.activity);
 const continuous=Object.assign({},...Object.entries(activityResponses).filter(([id])=>enabled(id)&&state.stage.actors[id]?.activity?.kind==='train').map(([,r])=>r));
 const allResponses={...continuous,...responses};
 // A cue's source line identifies an optional enhanced performance. Older
 // hosts and actors with full hands keep the ordinary Story 2 reaction.
 if(pack.script.includes('# gesture ')){
  const lines=pack.script.split('\n');
  for(const cue of state.cues||[]){
   const key=everydayAt(lines,cue),a=state.stage.actors[cue.actor];
   if(!key||!a||pack.assets.characters[cue.actor]?.rig?.preset!=='cartoon-v1')continue;
   if(!allowsHeldGesture(heldItems[cue.actor],key))continue;
   if(a.activity||a.prop&&a.prop!=='none'||a.rest&&['lying','reclining'].includes(a.rest))continue;
   if(allResponses[cue.actor]===cue.action||reduced&&!paused&&!state.ended)allResponses[cue.actor]=key;
  }
 }
 const training=activeEntries.find(([id,a])=>a.activity?.kind==='train'&&enabled(id));
 const walker=state.stage.scroll?state.stage.actors[state.stage.scroll]:undefined;
 const scrolling=walker?.activity?.kind==='walk'&&pack.assets.backgrounds[state.stage.background||'']?.loop==='mirror';
 const scrollRunning=!!scrolling&&enabled(state.stage.scroll!);
 const modern=pack.format===2,actors=Object.entries(state.stage.actors),speaker=current?.type==='say'&&current.actor!=='I'?current.actor:undefined;
 const performance=current?.type==='act'?current:state.cues?.find(n=>n.type==='perform')||(training?{actor:training[0],targetActor:training[1].activity?.targetActor,action:'sword-strike'}:undefined);
 const camera=state.stage.camera,requested=camera?.shot||'auto';
 const shot=performance?(requested==='action'?'action':'wide'):requested;
 const resolved=shot==='auto'?(speaker&&actors.length===1?'medium':'wide'):shot;
 const focus=camera?.actor||speaker||actors[0]?.[0];
 const stageRef=useRef<HTMLDivElement>(null),worldRef=useRef<HTMLDivElement>(null);
 const walks=useMarkWalk(worldRef,set,state,suspended,reduced,rehearsalMs);
 const backdrop=pack.assets.backgrounds[state.stage.background||'']?.src;
 const backgroundImage=useMemo(()=>backdrop?`url("${backdrop}")`:undefined,[backdrop]);
 const [travelSeconds,setTravelSeconds]=useState(34);
 useLayoutEffect(()=>{
  const world=worldRef.current;
  const actor=world?.querySelector<HTMLElement>(`[data-actor="${state.stage.scroll}"]`);
  if(!world||!actor||!scrolling)return;
  const update=()=>{
   // 48 SVG units per planted half-stride; match the ground to the actual rig scale.
   const pixelsPerSecond=96/(WALK_PERIOD[walker?.activity?.pace||'steady']/1000)*(actor.offsetHeight/600);
   if(pixelsPerSecond>0)setTravelSeconds(2*world.clientWidth/pixelsPerSecond);
  };
  update();if(typeof ResizeObserver==='undefined')return;
  const observer=new ResizeObserver(update);observer.observe(world);observer.observe(actor);return()=>observer.disconnect();
 },[scrolling,state.stage.scroll,walker?.activity?.pace]);
 const [frame,setFrame]=useState({scale:1,x:0,y:0});
 const [entryFrame,setEntryFrame]=useState({scale:1,x:0,y:0});
 const cameraNode=useRef<HTMLDivElement>(null),lensMotion=useRef<Animation|null>(null);
 const lensCue=state.cues?.findLast(c=>c.type==='camera');
 const detailMove=resolved==='detail'&&lensCue?.shot==='detail'&&camera?.duration&&!restoreChair?camera.duration*1000:0;

 const objectKey=JSON.stringify(state.stage.objects);
 const targetKey=actors.map(([id,a])=>`${id}:${a.position}:${a.rest}`).join('|');
 useLayoutEffect(()=>{
  const stage=stageRef.current,world=worldRef.current;if(!stage||!world)return;
  const update=()=>{
   const pair=['two','action'].includes(resolved);
   const ids=pair?[camera?.actor||performance?.actor||focus,camera?.otherActor||performance?.targetActor||actors.find(([id])=>id!==focus)?.[0]]:[focus];
   const boxes=ids.filter(Boolean).flatMap(id=>{
    const el=world.querySelector<HTMLElement>(`[data-actor="${id}"]`);if(!el)return [];
    const drop=POSES[state.stage.actors[id!]?.rest||'']?.bodyDrop||0;
    const box=actorBounds(el,resolved,drop);
    // Reserve the standing head position while an actor eases into a chair.
    if(set&&drop&&['medium','two'].includes(resolved)){
     const entryRoom=drop*el.offsetHeight/600;box.y-=entryRoom;box.height+=entryRoom;
    }
    return [box];
   });
   const box=!modern||resolved==='wide'?null:unionBoxes(boxes);
   const max=resolved==='action'?1.6:resolved==='medium'||resolved==='two'?2.2:3.4;
   const next=cinematicFrame(resolved,world,set,state)??(set?fitStageWindow(world,box,max):fitCamera(stage.clientWidth,stage.clientHeight,box,max));
   if(resolved==='detail'){
    const el=world.querySelector<HTMLElement>('[data-actor="'+focus+'"]');
    const box=filmAnchor(world,el,'face')||(el?actorBounds(el,'close'):null);
    const entry=set?fitStageWindow(world,box,2.75):fitCamera(stage.clientWidth,stage.clientHeight,box,2.75);
    setEntryFrame(old=>old.scale===entry.scale&&old.x===entry.x&&old.y===entry.y?old:entry);
   }
   setFrame(old=>old.scale===next.scale&&old.x===next.x&&old.y===next.y?old:next);
  };
  update();if(typeof ResizeObserver==='undefined')return;
  const observer=new ResizeObserver(update);observer.observe(stage);return()=>observer.disconnect();
 // Measure stable SVG geometry and stage layout, not animated screen rectangles.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[resolved,focus,camera?.otherActor,camera?.object,camera?.anchor,camera?.space,objectKey,set,targetKey,modern,performance?.actor,performance?.targetActor]);
 const transform=(f:typeof frame)=>`translate(${f.x}px, ${f.y}px) scale(${f.scale})`;
 const startTransform=transform(entryFrame),endTransform=transform(frame);
 useLayoutEffect(()=>{
  if(!detailMove||reduced||rehearsalMs!==undefined||!cameraNode.current?.animate)return;
  const animation=cameraNode.current.animate([{transform:startTransform},{transform:endTransform}],{duration:detailMove,easing:'cubic-bezier(.333333,0,.666667,1)',fill:'backwards'});
  lensMotion.current=animation;
  return ()=>{animation.cancel();lensMotion.current=null;};
 },[detailMove,reduced,startTransform,endTransform,rehearsalMs===undefined,state.cursor]);
 useLayoutEffect(()=>{const a=lensMotion.current;if(!a||a.playState==='finished')return;if(paused||hidden)a.pause();else a.play();},[paused,hidden,detailMove,state.cursor,startTransform,endTransform]);
 const progress=detailMove&&rehearsalMs!==undefined&&!reduced?Math.min(1,Math.max(0,rehearsalMs/detailMove)):1;
 const mix=progress*progress*(3-2*progress);
 const displayed=progress===1?frame:{x:entryFrame.x+(frame.x-entryFrame.x)*mix,y:entryFrame.y+(frame.y-entryFrame.y)*mix,scale:entryFrame.scale+(frame.scale-entryFrame.scale)*mix};
 const duration=reduced||paused||performance||resolved==='detail'||rehearsalMs!==undefined?0:camera?.duration??(['push','pullback','reveal'].includes(resolved)?2.2:resolved==='track'?1.5:.65);
 return <><div ref={stageRef} style={set?{containerType:'size',backgroundColor:'#23302f'}:undefined} className={`story-stage ${modern?'story-stage-living':''}`} data-lighting={atmosphere?.lighting} data-set={set?state.stage.background:undefined} data-ensemble={actors.some(([,a])=>a.position==='far-left'||a.position==='far-right')||undefined} data-idle-paused={paused||hidden||reduced||state.ended||undefined} data-shot={resolved} data-camera-anchor={camera?.anchor} data-camera-scale={displayed.scale.toFixed(3)} data-actions={/^(act|perform|activity) /m.test(pack.script)||undefined} data-paired={actors.length===2&&/^(act|perform) /m.test(pack.script)||undefined}>
  <div className="story-camera" ref={cameraNode} style={{...(set?{width:'max(100cqw, 158cqh)',height:'max(100cqh, 47.6cqw)'}:{}),transform:transform(displayed),transformOrigin:'0 0',transitionDuration:`${duration}s`} as CSSProperties}>
   <div ref={worldRef} className="story-world" style={{...(set?{containerType:'size',backgroundSize:'100% 100%',isolation:'isolate' as const}:{}),backgroundImage:scrolling?undefined:backgroundImage}}>
    {scrolling&&<div className="story-travel-backdrop" data-scroll={scrollRunning?'running':'paused'} aria-hidden="true" style={{animationPlayState:scrollRunning?'running':'paused',animationDirection:walker.activity!.direction==='left'?'reverse':'normal',animationDuration:`${travelSeconds}s`}}>{[0,1,2,3].map(i=><div key={i} style={{left:`${i*100}%`,transform:i%2?'scaleX(-1)':undefined,backgroundImage:`url("${pack.assets.backgrounds[state.stage.background!].src}")`}}/>)}</div>}
    {activeEntries.map(([id,a])=><ActivityRunner key={id} root={stageRef} actor={id} activity={a.activity!} enabled={enabled(id)} onResponse={onActivityResponse}/>)}
    {!reduced&&['dust','rain'].includes(state.stage.environment||'')&&<div style={set?{zIndex:101}:undefined} className={`story-environment environment-${state.stage.environment}`} aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} style={{left:`${(i*37+11)%100}%`,top:`${(i*23)%100}%`,animationDelay:`-${i*.71}s`,animationDuration:`${state.stage.environment==='rain'?1.4+(i%3)*.3:12+(i%5)*2}s`}}/>)}</div>}

    <ContactStage world={worldRef} set={set} state={state} paused={paused||hidden||current?.type==='choice'} reduced={reduced} rehearsalMs={rehearsalMs}>
    {atmosphere&&<LocationAtmosphere settings={atmosphere} paused={suspended} reduced={reduced} timeMs={rehearsalMs}/>}
    {set&&<Scenery set={set} characters={pack.assets.characters} state={state} frame={frame} duration={duration} still={reduced||paused}/>}
    {actors.map(([id,a])=>{const c=pack.assets.characters[id],asset=c.expressions[a.expression]||c.expressions.neutral;
     const target=a.gaze&&!['auto','away','down','front'].includes(a.gaze)?a.gaze:(performance?.actor===id?performance.targetActor:speaker&&speaker!==id?speaker:actors.find(([other])=>other!==id)?.[0]);
     const targetActor=state.stage.actors[target||''],point=a.gazeMark||'',mark=set?.marks[a.mark??''];
     const object=state.stage.objects?.[point],holder=state.stage.actors[object?.holder||''];
     const holderMark=set?.marks[holder?.mark||''],lookMark=set?.marks[point];
     const lookPoint=lookMark?{x:lookMark.x,y:lookMark.y-70*lookMark.scale}:holder&&holderMark?
      {x:holderMark.x,y:holderMark.y-holderMark.scale*(holder.rest==='seated'?38:56)}:set&&object?objectLocation(set,point,state):undefined;
     const direction=lookPoint?Math.sign(lookPoint.x-stageX(a,set)):targetActor?Math.sign(stageX(targetActor,set)-stageX(a,set)):0;
     const held=heldItems[id];
     const artFacing=c.rig?.handDressings||c.rig?.preset==='seated-illustration-v1'?1:a.facing;
     const gazeX=!lookPoint&&a.activity?.kind==='walk'&&(!a.gaze||a.gaze==='auto')?2.5:a.gaze==='front'||a.gaze==='down'?0:(a.gaze==='away'?-(direction||1):direction)*artFacing*2.5;
     const gazeY=lookPoint&&mark?Math.max(-2,Math.min(2.6,(lookPoint.y-mark.y+mark.scale*(a.rest==='seated'?62:80))*.14)):a.gaze==='down'||(!a.gaze&&a.expression==='embarrassed')?2:0;
     // Keep contact actions and activities in their authored geometry.
     const occupied=!!a.activity||!!walks[id]||!!held||!!a.prop&&a.prop!=='none'||!!a.rest||!!performance&&(performance.actor===id||performance.targetActor===id)||!!allResponses[id]&&!ACTING_PROFILES[allResponses[id]];
     const turn=occupied?0:Math.max(-1,Math.min(1,gazeX/2.5));
     const listening=!!speaker&&speaker!==id&&!occupied&&a.gaze!=='front'&&a.gaze!=='away'&&a.gaze!=='down';
     const chairCue=state.cues?.findLast(c=>c.type==='chair'&&c.actor===id&&c.object===a.chair?.object);
     const station=a.chair&&set?.objects?.[a.chair.object];
     const usingChair=!!station?.furniture&&!!a.chair&&(a.chair.phase!=='away'||!!chairCue);
     const vesselId=c.rig?.drawing?.container?.id,vessel=vesselId?state.stage.objects?.[vesselId]:undefined;
     const vesselCue=vessel&&state.cues?.findLast(n=>n.type==='container'&&n.actor===id&&n.object===vesselId);
     const vesselStage={cue:vesselCue,surface:!!vessel&&set?.objects?.[vesselId]?.mark===a.mark,state:{open:vessel?.state==='open',held:!!vessel?.vessel?.held},reflection:camera?.shot==='detail'&&camera?.actor===id&&(camera as any).anchor==='eye'};
     const actingTime=restoreChair&&rehearsalMs===undefined?60000:rehearsalMs;
     const drawing=performance?.action==='mounted-charge'&&performance.actor===id?<MountedActor character={c} emotion={a.expression} reduced={reduced} active={!!responses[id]} performanceKey={state.cursor}/>:c.rig?<PuppetActor deskTouch={deskTouch?.actor===id?deskTouch:undefined} facialDirection={directions[id]} listenerTone={actors.length===2&&listening?current?.emotion:undefined} rehearsalMs={actingTime} actingStyle={actingStyle} orientation={occupied?'front':a.orientation} turn={turn} listening={listening} idlePaused={paused||hidden||state.ended} activity={walks[id]||a.activity} activityPaused={!enabled(id)} gazeX={gazeX} gazeY={gazeY} character={c} actorId={id} performanceKey={training&&(id===training[0]||id===training[1].activity?.targetActor)?0:state.cursor} emotion={a.expression} talking={speaking&&id===speaker} gesture={id===speaker?current.gesture:undefined} rest={a.rest} prop={held||a.prop} response={allResponses[id]||current?.beatResponses?.[id]||(reduced&&current?.type==='act'?(id===current.actor?ACTIONS[current.action]?.actor:id===current.targetActor?ACTIONS[current.action]?.target:undefined):undefined)} reduced={reduced}/>:<img src={asset?.src} alt={`${c.name} — ${a.expression}`} onError={e=>{e.currentTarget.style.opacity='0';}}/>;
     const carrierId=a.carrier,carrier=carrierId?state.stage.objects?.[carrierId]:undefined,animal=carrier?.pet;
     const carrierDef=carrierId?set?.objects?.[carrierId]:undefined;
     const companion=animal?pack.assets.characters[animal.animal]:undefined;
     const animalCue=animal&&state.cues?.findLast(n=>n.type==='animal'&&n.actor===id&&n.object===carrierId);
     const puppet=c.rig?.preset==='seated-illustration-v1'?<IllustratedStationContext.Provider value={vesselStage}>{drawing}</IllustratedStationContext.Provider>:drawing;
     return <div data-fixed-facing={c.rig?.handDressings||c.rig?.preset==='seated-illustration-v1'?true:undefined} data-mark={a.mark} data-actor={id} data-window-source={atmosphere?.windowLight?.side} data-rest={a.rest} data-expression={a.expression} data-gaze={a.gaze||'auto'} data-impact={c.impact} style={{zIndex:performance?.actor===id?2:undefined,...(usingChair&&set?placementStyle(set.marks[station!.mark],atmosphere,a.facing):mark?placementStyle(mark,atmosphere,a.facing):{}),...(resolved==='shoulder'&&camera?.actor===id?{visibility:'hidden'}:{})}} key={id} className={`story-actor position-${a.position} ${c.rig?'has-rig':''} ${performance?.action==='mounted-charge'&&performance.actor===id?'is-mounted':''}`}>
     {animal&&companion&&carrierDef?<AnimalOperator hold={animal} cue={animalCue} atPacking={a.mark===carrierDef.mark} actor={id} beat={state.cursor} palette={companion.rig.palette} paused={paused||hidden||current?.type==='choice'} reduced={reduced} manual={rehearsalMs}>{puppet}</AnimalOperator>:usingChair&&set&&a.chair&&station?.furniture?<ChairActor hold={a.chair} cue={chairCue} station={station.furniture} anchor={set.marks[station.mark]}
      origin={set.marks[a.chair.origin]||set.marks[station.mark]} actor={id} cursor={state.cursor} paused={paused||hidden||current?.type==='choice'} reduced={reduced} manual={rehearsalMs} overlay={chairOverlay}>{puppet}</ChairActor>
      :<div className="story-facing" style={{transform:`scaleX(${artFacing})`}}>{puppet}</div>}
     {!modern&&<span>{c.name}</span>}
    </div>;})}</ContactStage>
    {performance&&['shoot-arrow','magic-beam'].includes(performance.action)&&<Projectile key={`${state.cursor}-${!!responses[performance.actor]}`} state={state} current={performance} reduced={reduced} active={!!responses[performance.actor]}/>}
   </div>
  </div>
  {resolved==='shoulder'&&camera?.actor&&camera.otherActor&&<Shoulder character={pack.assets.characters[camera.actor]} left={stageX(state.stage.actors[camera.actor],set)<=stageX(state.stage.actors[camera.otherActor],set)}/>}
  {pack.assets.backgrounds[state.stage.background||'']?.vignette==='memory'&&<div className="story-memory-haze" aria-hidden="true"/>}
 </div>
  {!hideMotionControl&&actors.some(([id])=>!!pack.assets.characters[id].rig)&&!state.ended&&<button className="story-motion-toggle" aria-pressed={paused} onClick={()=>setPaused(!paused)}>{paused?'Resume scene motion':'Pause scene motion'}</button>}
 </>;
}

function Projectile({state,current,reduced,active}:{state:StoryState;current:any;reduced:boolean;active:boolean}){
 const ref=useRef<SVGSVGElement>(null),[size,setSize]=useState({width:1000,height:600,actorX:240,actorY:30,actorHeight:576,targetX:760});
 useEffect(()=>{const parent=ref.current?.parentElement;if(!parent)return;const update=()=>{const actor=parent.querySelector<HTMLElement>(`[data-actor="${current.actor}"]`),target=parent.querySelector<HTMLElement>(`[data-actor="${current.targetActor}"]`);setSize({width:parent.clientWidth,height:parent.clientHeight,actorX:actor?actor.offsetLeft+actor.offsetWidth/2:0,actorY:actor?.offsetTop||0,actorHeight:actor?.offsetHeight||0,targetX:target?target.offsetLeft+target.offsetWidth/2:0});};update();const observer=new ResizeObserver(update);observer.observe(parent);return()=>observer.disconnect();},[]);
 const a=state.stage.actors[current.actor],b=state.stage.actors[current.targetActor];
 if(!a||!b)return null;
 const pose=POSES[ACTIONS[current.action].actor],hand=armGeometry('right',pose.rightUpperArm||0,pose.rightForearm||0),scale=size.actorHeight/600,d=a.facing;
 const x=size.actorX+(hand.wx-120)*scale*d,y=size.actorY+hand.wy*scale;
 const distance=Math.max(0,(size.targetX-x)*d-size.height*.06);
 return <svg ref={ref} className={`story-projectile ${reduced?'still':active?'active':'settled'}`} viewBox={`0 0 ${size.width} ${size.height}`} preserveAspectRatio="none" aria-label={current.action==='shoot-arrow'?'Arrow flight':'Magic beam'} role="img">
 <g transform={`translate(${x} ${y}) scale(${d} 1)`}>
 {current.action==='shoot-arrow'?<g className="story-arrow" style={{'--flight':`${Math.max(0,distance-32)}px`} as CSSProperties}><path d="M -20 0 H 32 M 32 0 L 24 -4 M 32 0 L 24 4 M -14 0 L -20 -4 M -14 0 L -20 4" fill="none" stroke="#463e32" strokeWidth="2"/></g>:<g className="story-beam"><path d={`M 0 0 H ${distance}`} stroke="#66d8e8" strokeWidth="14" strokeLinecap="round" opacity=".65"/><path d={`M 0 0 H ${distance}`} stroke="#edffff" strokeWidth="4" strokeLinecap="round"/><circle r="12" fill="#bafaff" opacity=".85"/></g>}
 </g></svg>;
}
