import {useAnimalRig} from './CompanionStation';
import {PERFORMANCE_PROFILES,suggestListening,type FacialDirection} from '../../../functions/learning-content/src/facial-performance.js';
import {wristAngles,useDeskTouch,type DeskTouch} from './conversation-contact';
import {useFacialPerformance,browTransform,eyelidTransform,PerformanceMouth} from './FacialPerformance';
import {ContactHand,HandObject,rigContactPose,useRigContact} from './physical-contact';
import {ChairHand,ChairLegs,useChairRig} from './chair-rig';
import {WindowPaintStop} from './LocationAtmosphere';
import RearFigure from './RearFigure';
import {classroomIdentity,classroomDesign} from './classroom-art';
import {useWalkClock,walkingPose,eatingPose,travelProgress,type MarkTravel} from './activity-motion';
import type {StoryActivity} from '../../../functions/learning-content/src/story-engine.js';
import {characterAngle,shoulderOffset,type CharacterOrientation} from './character-angles';
import AngleFace,{type VectorAngleDesign} from './AngleFace';
import {ACTING_PROFILES,performanceDuration,performancePose,useContinuousPose} from './acting-motion';
import KevinFace from './KevinFace';
import RefinedFace from './RefinedFace';
import {armGeometry,legGeometry,FACE_PATHS,heldPropPose} from './character-geometry';
import {useEffect,useId,useRef,useState} from 'react';
import {AUTO_ACTING,EVERYDAY,POSES} from '../../../functions/learning-content/src/acting-library.js';

type Props={deskTouch?:DeskTouch;facialDirection?:FacialDirection;listenerTone?:string;rehearsalMs?:number;angleDesigns?:Partial<Record<'three-quarter'|'profile',VectorAngleDesign>>;orientation?:CharacterOrientation;actingStyle?:'classic'|'polished';turn?:number;listening?:boolean;idlePaused?:boolean;activity?:StoryActivity & {travel?:MarkTravel};activityPaused?:boolean;gazeX?:number;gazeY?:number;character:any;emotion?:string;talking?:boolean;gesture?:string;rest?:string;prop?:string;response?:string;reduced?:boolean;actorId?:string;performanceKey?:number;experiment?:'current'|'polished'|'hybrid';headImage?:string;portrait?:boolean;rider?:boolean};
export function shade(hex:string,amount:number){const target=amount<0?0:255;return '#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-Math.abs(amount))+target*Math.abs(amount)).toString(16).padStart(2,'0')).join('');}
const joints=['bodyDrop','leftFootX','rightFootX','head','torso','leftUpperArm','leftForearm','rightUpperArm','rightForearm','leftHand','rightHand'];
const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
/** One finite gesture: preparation, emphasis, hold, then a quiet return. */
export function gestureEnvelope(ms:number){if(ms<180)return -.08*smooth(ms/180);if(ms<650)return -.08+1.08*smooth((ms-180)/470);if(ms<1150)return 1;if(ms<1900)return 1-smooth((ms-1150)/750);return 0;}
// Silhouettes use the wrist as their origin, with fingers extending along
// the local positive Y axis. The same artwork mirrors onto the opposite hand.
function gestureHand(shape:string|undefined, fingers:number):string|undefined{
 switch(shape){
  case 'pinch':return 'M-7 -3 Q-12 2 -13 12 Q-14 20 -9 21 Q-6 20 -6 16 L-4 12 Q-2 10 1 11 L3 13 L4 20 Q5 24 8 21 L8 10 Q10 6 8 0 Q4 -5 -7 -3Z';
  case 'cup':return 'M-7 -3 Q-10 1 -9 7 L-12 13 Q-12 17 -9 16 L-5 12 Q-5 21 -1 23 Q5 26 8 18 L10 8 Q10 1 6 -2Z';
  case 'loose-fist':return 'M-7 -3 Q-12 1 -10 9 Q-11 15 -5 17 Q1 20 7 16 L10 9 Q11 5 8 3 Q9 -2 3 -3Z';
  case 'count':
   if(fingers<.5)return gestureHand('loose-fist',0);
   if(fingers>=2.5)return 'M-7 -3 L-10 5 L-12 12 Q-12 17 -9 15 L-6 11 L-8 24 Q-7 27 -4 25 L-1 13 L0 27 Q2 30 4 26 L4 13 L7 23 Q10 26 10 21 L8 6 Q8 -3 2 -3Z';
   if(fingers>=1.5)return 'M-7 -3 Q-11 2 -10 10 L-6 16 L-7 24 Q-6 28 -3 25 L0 13 L3 25 Q5 29 7 24 L5 11 Q12 11 9 3 Q7 -4 2 -3Z';
   return gestureHand('index',0);
  case 'index':return 'M-7 -3 Q-11 1 -9 10 L-6 14 L-5 25 Q-4 29 -1 26 L1 14 Q7 17 9 11 L9 3 Q7 -4 1 -3Z';
 }
}
export default function CartoonActor({character,deskTouch,facialDirection,listenerTone,rehearsalMs,angleDesigns,orientation='auto',actingStyle='polished',activity,activityPaused=false,emotion='neutral',talking=false,gesture,rest,prop,response,reduced=false,actorId='Lin',performanceKey=0,turn=0,listening=false,idlePaused=false,gazeX=0,gazeY=0,experiment,headImage,portrait=false,rider=false}:Props){
 const animalRig=useAnimalRig(),animal=animalRig?.frame;
 const actorSvg=useRef<SVGSVGElement>(null);
 const touch=useDeskTouch(actorSvg,deskTouch,performanceKey,rehearsalMs,reduced,idlePaused);
 const chair=useChairRig(),seat=chair?.frame;
 const contact=useRigContact(actorId),physical=rigContactPose(contact);
 const identity=experiment?undefined:classroomIdentity(character);
 // Authorised classroom refresh: retain identity data and the canonical animation controller.
 if(identity)character={...character,rig:{...character.rig,finish:'polished',head:undefined,views:undefined}};
 const occupied=!!contact?.reach||!!rider||!!activity||!!prop&&prop!=='none'||!!response&&!ACTING_PROFILES[response]||['seated','lying','reclining','kneeling','crouched','sheltered'].includes(rest||'');
 const movingRoute=activity?.travel;
 const routeTime=rehearsalMs??(Number(movingRoute?.animation.currentTime)||0);
 const heading=movingRoute?.heading?.(movingRoute.progressAt?.(routeTime)??travelProgress(routeTime,movingRoute.duration));
 const depthWalk=heading&&heading.dy < -Math.abs(heading.dx)*.24;
 const travelAngle=depthWalk?(Math.abs(heading.dx)<Math.abs(heading.dy)*.3?'back':'rear-three-quarter'):heading&&Math.abs(heading.dx)>Math.abs(heading.dy)*1.6?'profile':'three-quarter';
 const desired=animal?'front':seat? (seat.exitTurn>.84?'profile':seat.exitTurn>.36||seat.turn>.45?'three-quarter':'front'):heading?(routeTime<(movingRoute?.turnMs??0)*.5?'three-quarter':travelAngle):orientation;
 const freeToTurn=!rider&&!rest&&(!prop||prop==='none')&&!contact?.reach&&!contact?.items?.length;
 const view=characterAngle(character.rig,desired,turn,!seat&&occupied&&!(heading&&freeToTurn));
 if(seat&&seat.exitTurn>.36)view.direction=-1;
 const bodyCompression=(identity||character.rig.appearance?.face==='kevin') ? .16 : .32;
 const customProfile:unknown=character.rig.performanceProfile;
 const personality=actingStyle==='classic'?'neutral':typeof customProfile==='string'&&Object.hasOwn(PERFORMANCE_PROFILES,customProfile)?customProfile as keyof typeof PERFORMANCE_PROFILES:character.rig.appearance?.face==='kevin'?'kevin':identity==='Mei'?'mei':identity==='Hepting'?'hepting':'neutral';
 const profile=PERFORMANCE_PROFILES[personality];
 const direction=actingStyle==='classic'?undefined:facialDirection||suggestListening(listenerTone,profile);
 const napeSide=character.rig.handDressings?.left==='tape'?'left':'right';
 const facePose=useFacialPerformance(direction,profile,performanceKey,reduced,idlePaused,rehearsalMs);
 const yaw=view.angle==='front'?(orientation==='auto'&&!occupied?Math.max(-1,Math.min(1,turn)):0):view.direction;
 const farSide=view.direction>0?'left':'right',nearSide=farSide==='left'?'right':'left';
 const turnStyle=(amount:number,scale:number,duration=360)=>({transform:`translateX(${yaw*amount}px) scaleX(${1-Math.abs(yaw)*scale})`,transformOrigin:'120px 176px',transition:reduced?'none':`transform ${duration}ms ease-out`});
 const listeningState=listening?(['skeptical','angry','worried','scared'].includes(emotion)?'guarded':['happy','relieved','laughing'].includes(emotion)?'warm':'attentive'):undefined;
 const featureStyle={transform:`translateX(${yaw*5}px)`,transition:reduced?'none':'transform 280ms ease-out'};
 const faceRef=useRef<SVGGElement>(null);
 useEffect(()=>{if(reduced)return;const a=faceRef.current?.animate?.([{opacity:.65},{opacity:1}],{duration:220});return()=>a?.cancel();},[emotion,reduced,view.angle,view.direction]);
 const gradientId=useId().replace(/:/g,'');
 const finish=experiment==='current'?undefined:experiment||character.rig.finish;
 const headSource=headImage||character.rig.head?.src;
 const headFrame=character.rig.head?.frame||[57,34,126,157];
 const [failedHead,setFailedHead]=useState('');
 const illustrated=finish==='hybrid'&&!!headSource&&failedHead!==headSource;
 const vocal=talking||response==='phone-talk'||response==='phone-shout';
 const automatic=AUTO_ACTING[emotion]||AUTO_ACTING.neutral;
 const expressive=['shock','laugh','rage','excited','scared','facepalm','proud','plead','disappointed'];
 const acting=response||(!activity&&(rest==='arms-crossed'&&!gesture?'cross-arms':talking?(gesture||automatic.talk):!listening&&expressive.includes(automatic.talk)?automatic.talk:''))||'';
 const legacyStudy=!contact||(!contact.reach&&!physical.attachments.length);
 const studyItem=legacyStudy&&prop?.match(/^(open|closed)-(book|notebook)$/);
 const studyGesture=legacyStudy&&(acting==='read-book'||acting==='take-notes');
 const studyAction=studyGesture?acting:studyItem?(studyItem[1]==='closed'?'closed-book':studyItem[2]==='book'?'hold-book':'hold-notebook'):undefined;
 const studyGrip=studyItem?{leftUpperArm:47,leftForearm:-127,rightUpperArm:-45,rightForearm:128}:undefined;
 const grip:Record<string,number>=studyGrip??(rider?POSES['mounted-charge']:POSES[heldPropPose(prop)]||{});
 const resting:Record<string,number>={leftUpperArm:10,leftForearm:-17,rightUpperArm:-11,rightForearm:17,...(POSES[rest||(listeningState==='attentive'?'attentive':listeningState==='warm'?'relaxed':automatic.rest)]||{}),...grip},action={...resting,...(POSES[acting]||{}),...((!!studyItem&&!studyGesture||prop==='phone'||(prop==='lance'&&!['lance-threat','mounted-charge'].includes(acting)))?grip:{})};
 if(!occupied&&actingStyle==='polished'){
  resting.torso=(resting.torso||0)+profile.posture;
  for(const key of ['head','torso','leftUpperArm','leftForearm','rightUpperArm','rightForearm']){
   action[key]=(resting[key]||0)+((action[key]||0)-(resting[key]||0))*profile.gesture;
  }
 }
 const [heldPose,setPose]=useState<Record<string,number>>(resting),[blink,setBlink]=useState(false),[speechMouth,setMouth]=useState(0);
 const current=useRef(heldPose);
 const pausedRef=useRef(idlePaused);pausedRef.current=idlePaused;
 const lastPerformance=useRef<{response?:string;emotion?:string;talking?:boolean;gesture?:string;performanceKey?:number}>({});
 // Audio changes and ordinary text cursors do not restart an explicit reaction.
 const motionTalking=response?false:talking,responseKey=response?performanceKey:0;
 // Kevin commits a little early. Mei lets the first thought register before
 // the hand follows. The rig identity owns this phrasing, independent of cast ID.
 const phrasing=character.rig.appearance?.face==='kevin'?.25:identity==='Mei'?-.22:0;
 const phase=[...actorId].reduce((a,c)=>a*31+c.charCodeAt(0),0)>>>0;
 useEffect(()=>{
 const previous=lastPerformance.current;lastPerformance.current={response,emotion,talking,gesture,performanceKey};
 const shouldPerform=!!acting&&(response?previous.response!==response||previous.performanceKey!==performanceKey:previous.emotion!==emotion||talking&&(!previous.talking||previous.gesture!==gesture));
 if(rehearsalMs!==undefined)return;
 if(reduced){current.current=acting?{...resting,...action}:resting;setPose(current.current);return;}
 let frame=0,start:number|undefined,elapsed=0,last:number|undefined;
 const from={...current.current};
 const tick=(now:number)=>{
  start??=now;
  if(last!==undefined&&!document.hidden&&!pausedRef.current)elapsed+=Math.min(64,now-last);
  last=now;
  const entry=smooth(elapsed/420);
  const next=shouldPerform?performancePose(acting,elapsed,from,resting,action,phase,actingStyle==='classic',phrasing):Object.fromEntries([...new Set([...joints,...Object.keys(from),...Object.keys(resting)])].map(k=>[k,(from[k]||0)*(1-entry)+(resting[k]||0)*entry]));
  if(response==='wave')next.rightHand=(next.rightHand||0)+Math.sin(elapsed/110)*12*gestureEnvelope(elapsed);
  if(acting==='rage'){const swing=Math.sin(elapsed/100)*18*gestureEnvelope(elapsed);next.leftUpperArm+=swing;if(prop!=='phone'&&prop!=='lance')next.rightUpperArm-=swing;}
  if(acting==='excited')next.torso+=Math.sin(elapsed/100)*5*gestureEnvelope(elapsed);
  current.current=next;setPose(next);
  if(elapsed<(shouldPerform?performanceDuration(acting)*1.06:420))frame=requestAnimationFrame(tick);
 };
 frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[motionTalking,gesture,response,rest,prop,emotion,reduced,responseKey,activity?.kind,listeningState,actingStyle,rehearsalMs!==undefined,personality]);

 useEffect(()=>{if(reduced||idlePaused||rehearsalMs!==undefined||direction?.intention==='deadpan'){setBlink(false);return;}let timer:ReturnType<typeof setTimeout>,closed:ReturnType<typeof setTimeout>,cycle=0;const schedule=()=>{timer=setTimeout(()=>{setBlink(true);closed=setTimeout(()=>{setBlink(false);cycle++;schedule();},115);},4200+((phase+cycle*3)%7)*330);};schedule();return()=>{clearTimeout(timer);clearTimeout(closed);};},[phase,reduced,idlePaused,rehearsalMs!==undefined,direction?.intention]);
 useEffect(()=>{setMouth(0);if(!vocal||reduced||idlePaused||rehearsalMs!==undefined)return;let timer:ReturnType<typeof setTimeout>,step=0;const shapes=[1,0,2,1,0,0,1,2,0],delays=[170,130,160,180,240,390,160,170,360];const tick=()=>{setMouth(shapes[step%shapes.length]);timer=setTimeout(tick,delays[step++%delays.length]*profile.voice);};timer=setTimeout(tick,180);return()=>clearTimeout(timer);},[vocal,reduced,performanceKey,idlePaused,rehearsalMs!==undefined,profile]);
 const walking=activity?.kind==='walk',eating=activity?.kind==='eat';
 const walkTime=useWalkClock(rehearsalMs===undefined&&(walking||eating)&&!activityPaused&&!reduced&&!response&&!(eating&&vocal));
 // Reactions temporarily own the body. Speech only changes the face during work.
 const sampleMs=rehearsalMs??walkTime;
 const travel=activity?.travel;
 const travelTime=travel?(rehearsalMs??(Number(travel.animation.currentTime)||0)):0;
 const strideTime=travel?travel.distanceMs*(travel.progressAt?.(travelTime)??travelProgress(travelTime,travel.duration)):sampleMs;
 const gait=walking&&(!reduced||rehearsalMs!==undefined)&&!response?walkingPose(strideTime,activity.pace):null;
 if(gait && travel){
  // Transfer weight into the first step and settle into the destination pose.
  const weight=Math.max(0,Math.min(1,(travelTime-(travel.turnMs??0))/150,(travel.duration-travelTime)/190));
  for(const key of Object.keys(gait) as (keyof typeof gait)[]){
   const start=resting[key]??0;
   gait[key]=start+(gait[key]-start)*weight;
  }
 }
 const meal=eating?eatingPose(reduced&&rehearsalMs===undefined?0:sampleMs,activity.pace):null;
 const mouth=meal&&!vocal&&!response?meal.mouth:speechMouth;
 const gesturePose=rehearsalMs!==undefined?(acting?performancePose(acting,rehearsalMs,resting,resting,action,phase,actingStyle==='classic',phrasing):resting):heldPose;
 const targetPose:Record<string,number>=meal?{...gesturePose,...meal.pose}:gait?{...gesturePose,...gait,...(prop&&prop!=='none'?{rightUpperArm:gesturePose.rightUpperArm||0,rightForearm:gesturePose.rightForearm||0}:{} )}:gesturePose;
 const transitionKey=[activity?.kind,activity?.pace,response,rest,prop,acting,emotion,orientation,turn].join('|');
 const blendedPose=useContinuousPose(targetPose,transitionKey,reduced||rehearsalMs!==undefined,idlePaused);
 const pose={...blendedPose,...physical.pose};
 if(seat){
  pose.bodyDrop=seat.drop;pose.torso=seat.tilt/.55;pose.head=seat.head;
  for(const side of ['left','right'] as const){pose[side+'UpperArm']=seat.arms[side].upper;pose[side+'Forearm']=seat.arms[side].forearm;}
 }
 // Utensils follow the blended wrist, including activity entry and interruptions.
 const mealWrist=armGeometry('right',pose.rightUpperArm||0,pose.rightForearm||0);
 const mealLeft=armGeometry('left',pose.leftUpperArm||0,pose.leftForearm||0);
 const partner=Math.sign(gazeX)||Math.sign(turn)||1;
 if(facePose){
  gazeX=gazeX*(1-Math.abs(facePose.look))+partner*facePose.look*3;
  gazeY=gazeY*(1-Math.abs(facePose.lift))-facePose.lift*2.8;
  if(!occupied&&!seat)pose.torso=(pose.torso||0)+facePose.lean*4.8*partner;
  if(!seat&&!contact?.reach&&!activity&&!response&&(!prop||prop==='none')&&(facePose.brace||facePose.hand||facePose.raise)){
   pose.bodyDrop=(pose.bodyDrop||0)+Math.max(0,facePose.brace)*5;
   pose.leftUpperArm=(pose.leftUpperArm||0)+facePose.brace*9+Math.min(0,facePose.hand)*35;
   pose.leftForearm=(pose.leftForearm||0)-facePose.brace*24+Math.min(0,facePose.hand)*40;
   pose.rightUpperArm=(pose.rightUpperArm||0)-facePose.brace*8;
   pose.rightForearm=(pose.rightForearm||0)+facePose.brace*19;
   // The near hand carries an interrupted question into the same frame as the mouth.
   const sign=nearSide==='right'?-1:1;
   pose[nearSide+'UpperArm']=(pose[nearSide+'UpperArm']||0)+sign*46*facePose.raise;
   pose[nearSide+'Forearm']=(pose[nearSide+'Forearm']||0)+sign*123*facePose.raise;
   pose.pelvisX=(pose.pelvisX||0)+facePose.lean*10*partner;
  }
 }
 // The untaped hand follows a curved reach to the nape. The head tips toward the
 // arriving fingers; the elbow and hand return later than the eyes.
 if(facePose&&!seat&&!contact?.reach&&!activity&&(!prop||prop==='none')){
  const s=facePose.nape;
  if(s>0){
   const side=napeSide;
   const sign=side==='right'?1:-1,rest=armGeometry(side,pose[side+'UpperArm']||0,pose[side+'Forearm']||0);
   const x=rest.wx+(120+sign*41-rest.wx)*s+sign*60*Math.sin(Math.PI*s);
   const y=rest.wy+(103-rest.wy)*s-22*Math.sin(Math.PI*s);
   const reach=wristAngles(x,y,side);
   pose[side+'UpperArm']=reach.upper;pose[side+'Forearm']=reach.forearm;
   pose[side+'Hand']=-sign*s*18;
  }
  pose.bodyDrop=(pose.bodyDrop||0)-facePose.shoulder*7;
 }
 if(touch&&deskTouch&&!seat&&!contact?.reach){
  const arm=deskTouch.hand==='right'?'left':'right';
  for(const [part,angle] of [['UpperArm',touch.upper],['Forearm',touch.forearm]] as const){
   const k=arm+part;pose[k]=(pose[k]||0)*(1-touch.mix)+angle*touch.mix;
  }
 }
 if(animal){
  pose.pelvisX=animal.hip;pose.bodyDrop=animal.drop;pose.torso=animal.tilt/.55;
  if(!animal.steady){pose.head=animal.head;gazeY+=animal.lookY;gazeX+=animal.t<10?1:-1;}
  pose.leftHand=0;pose.rightHand=0;
  if(!activity?.travel){pose.leftFootX=-8;pose.rightFootX=13;pose.leftFootLift=0;pose.rightFootLift=0;pose.leftBend=1;pose.rightBend=1;}
  for(const side of ['left','right'] as const){const arm=side==='left'?animal.leftArm:animal.rightArm;pose[side+'UpperArm']=arm.upper;pose[side+'Forearm']=arm.forearm;}
 }
 gazeX=Math.max(-3,Math.min(3,gazeX+(pose.gazeDX||0)));
 gazeY=Math.max(-2.8,Math.min(2.8,gazeY+(pose.gazeDY||0)+(seat?.lookY||0)));
 if(seat)gazeX=gazeX*(1-seat.exitTurn)-2*seat.exitTurn;
 const gazeStyle={transform:`translate(${gazeX}px, ${gazeY}px)`,transition:reduced?'none':'transform 100ms ease-out'};
 const handShapes=Object.hasOwn(EVERYDAY,acting)?EVERYDAY[acting].hands:undefined;
 const studyOpacity=studyItem?1:(pose.paper||0);
 const manga=character.rig.style==='manga';
 const appearance=character.rig.appearance||{},elder=appearance.age==='elder',adult=['adult','elder'].includes(appearance.age),hairstyle=appearance.hair||'layered',teacher=appearance.outfit==='teacher',glasses=appearance.glasses==='round',bearded=appearance.facialHair==='full';
 const eyeStyle=appearance.eyes||'default',keen=eyeStyle==='keen',gentle=eyeStyle==='gentle',narrow=eyeStyle==='narrow',tailored=['workshirt','cardigan','suit'].includes(appearance.outfit),suit=appearance.outfit==='suit',cardigan=appearance.outfit==='cardigan',longSleeves=suit||cardigan;
 const historical=['tunic','robe'].includes(appearance.outfit),robe=appearance.outfit==='robe';
 const palette=character.rig.palette||{},skin=finish?`url(#${gradientId}-skin)`:palette.skin||'#eac09c',hair=finish?`url(#${gradientId}-hair)`:palette.hair||'#293338',shirt=finish?`url(#${gradientId}-shirt)`:palette.shirt||'#b93f46',ink=appearance.face==='kevin'?'#51473e':'#344048';
 const skinBase=palette.skin||'#eac09c',hairBase=palette.hair||'#293338',shirtBase=palette.shirt||'#b93f46';
 const trouserBase=appearance.face==='kevin'?'#27313b':historical?skinBase:tailored?shade(shirtBase,-.4):teacher?'#b6a183':'#354459';
 const shoeBase=appearance.face==='kevin'?'#252a30':tailored?'#34363a':teacher?'#634d3e':'#faf2e7';
 const trousers=finish?`url(#${gradientId}-trousers)`:historical?skin:trouserBase;
 const shoes=historical?skin:finish?`url(#${gradientId}-shoes)`:shoeBase;
 const handSkin=finish?`url(#${gradientId}-hand-skin)`:skin;
 const seated=!seat&&rest==='seated',recumbent=rest==='lying'||rest==='reclining';
 const sway=seat||contact?.hipShift?0:pose.pelvisX||0;
 const drop=Math.max(0,pose.bodyDrop||0),hipX=contact?.hipShift?.x??sway;
 const legDrop=drop+Math.max(0,contact?.hipShift?.y??0),low=legDrop>.01,hem=robe?541-legDrop:Math.min(414,548-legDrop);
 const bowHand=armGeometry('left',pose.leftUpperArm||0,pose.leftForearm||0);
 const behindHair=(side:'left'|'right')=>side===napeSide&&(facePose?.nape??0)>.68&&(!view.amount||nearSide===side);
 const arm=(side:'left'|'right')=>{const item=physical.attachments.find(i=>i.hand===side),reach=contact?.reach?.hand===side?contact.reach:undefined;const shape=animal?((side==='left'?animal.lockLeft:animal.lockRight)>.65?'cup':animal.recoil>.2&&side==='left'?'open':undefined):handShapes?.[side];const scratching=side===napeSide&&(facePose?.nape??0)>.62;const handPath=animal&&shape==='cup'?'M-6 -3Q0 -5 5 -2L7 3 12 4Q14 6 11 8L7 8Q9 12 7 15Q5 18 3 15Q0 19 -2 16Q-5 18 -7 14L-8 6Z':scratching?'M-7-3 Q-12 2-10 9 L-6 14 Q-4 18-1 15 L1 9 L4 14 Q6 16 8 12 L8 6 L12 4 Q14 2 12 0 Q9-3 6 0 L3 3 Q3-5-1-6Z':gestureHand(shape,pose.fingers||0);const {x,y,ex,ey,wx,wy,a,b,path:d}=armGeometry(side,pose[side+'UpperArm']||0,pose[side+'Forearm']||0);const anatomical=side==='left'?'right':'left';const tape=character.rig.handDressings?.[anatomical]==='tape';const open=!!acting||(facePose?.hand||0)<-.3;const fist=(facePose?.hand||0)>.48&&(!prop||prop==='none')&&!reach|| (acting==='take-notes'&&side==='right')||acting==='cross-arms'||acting==='rage'||acting==='insist'||((side==='right'||prop==='bow')&&!!prop&&prop!=='none');const artwork=<g id={animalRig?animalRig.id+'-limb-'+side:contact?.surfaceDepth!==undefined?gradientId+'-working-'+side:undefined} data-arm={side} style={{transform:`translateX(${seat||animal?0:shoulderOffset(side,view.amount,view.direction)}px)`,transformOrigin:`${side==='left'?73:167}px 204px`,transition:reduced?'none':'transform 460ms ease-out'}}>{seat&&<circle data-chair-elbow={side} cx={ex} cy={ey} r="0"/>}<path d={d} fill="none" stroke={ink} strokeWidth="21" strokeLinecap="round"/><path d={d} fill="none" stroke={longSleeves?shirt:finish?`url(#${gradientId}-${side}-limb-skin)`:skin} strokeWidth="17" strokeLinecap="round"/>{finish&&<path data-limb-light="true" d={d} transform="translate(-3 0)" fill="none" stroke={shade(longSleeves?shirtBase:skinBase,.38)} opacity=".25" strokeWidth="3" strokeLinecap="round"/>}<g transform={`translate(${x} ${y}) rotate(${a*180/Math.PI})`}><path d={seat?"M-12 -10Q-10 -19 -2 -20Q11 -20 14 -8Q16 0 12 18Q2 23 -11 19Q-16 1 -12 -10Z":"M -13 -14 C -11 -24 8 -25 14 -13 Q 17 3 12 20 Q 0 26 -12 20 Q -16 3 -13 -14 Z"} fill={shirt} stroke={ink} strokeWidth="2"/><path d="M -12 17 Q 0 21 12 17" fill="none" stroke={tailored?shade(shirtBase,.18):historical?(palette.trim||'#b19a63'):'#f9e8dc'} strokeWidth="2"/></g>{longSleeves&&<path d={`M ${wx+Math.cos(b)*7} ${wy+Math.sin(b)*7-5} L ${wx-Math.cos(b)*7} ${wy-Math.sin(b)*7-5}`} stroke={palette.trim||'#e8e1cf'} strokeWidth="4"/>}<g data-prop={side==='right'?prop:undefined} transform={`translate(${wx} ${wy}) rotate(${b*180/Math.PI+(pose[side+'Hand']||0)})`} fill="none" stroke={ink} strokeWidth="2" strokeLinejoin="round">
 {side==='right'&&prop==='rubber-duck'&&<g data-comic-prop="rubber-duck" transform="translate(0 -20)"><path d="M -27 2 Q -36 -13 -20 -8 Q -9 -4 -6 -13 Q -15 -32 0 -38 Q 19 -45 23 -25 Q 25 -13 16 -9 Q 35 -5 27 10 Q 16 24 -12 17 Q -28 15 -27 2 Z" fill="#f5d447"/><path d="M 20 -28 L 39 -23 L 21 -17 Z" fill="#ed983f"/><circle cx="13" cy="-29" r="2.5" fill="#30383f"/><path d="M -15 1 Q 0 -8 13 1 Q 5 13 -15 1" fill="#eaba34"/></g>}
 {side==='right'&&prop==='pool-noodle'&&<g data-comic-prop="pool-noodle"><path d="M 0 35 Q -9 -28 7 -102" fill="none" stroke="#673c69" strokeWidth="23" strokeLinecap="round"/><path d="M 0 35 Q -9 -28 7 -102" fill="none" stroke="#e590bf" strokeWidth="18" strokeLinecap="round"/><path d="M -4 29 Q -11 -28 3 -96" fill="none" stroke="#f5bcd9" strokeWidth="4" strokeLinecap="round"/><ellipse cx="7" cy="-102" rx="8" ry="5" fill="#be699c"/><ellipse cx="7" cy="-102" rx="3" ry="2" fill="#673c69"/></g>}
 {side==='right'&&prop==='phone'&&<g transform="rotate(180)"><rect x="-11" y="-9" width="22" height="45" rx="4" fill="#263842"/><rect x="-7" y="-3" width="14" height="28" rx="1" fill="#a4d5df"/><path d="M -3 -6 H 3" stroke="#f4e3c2"/><circle cx="0" cy="30" r="2" fill="#dce6eb"/></g>}
 {side==='right'&&prop==='lance'&&<g data-lance="true"><path d="M 0 188 V -204" stroke="#755034" strokeWidth="7"/><path d="M -1 181 V -202" stroke="#ba9060" strokeWidth="2"/><path d="M -7 -203 L 0 -237 L 7 -203 L 0 -194 Z" fill="#d5e6ec"/><path d="M 0 -230 V -200" stroke="#8ca6b4"/><path d="M -4 -14 H 4 M -4 -7 H 4 M -4 0 H 4 M -4 7 H 4" stroke="#44372e" strokeWidth="3"/></g>}
 {side==='right'&&prop==='sword'&&<g><path d="M -5 -18 L -6 -98 L 0 -116 L 6 -98 L 5 -18 Z" fill="#d5e6ec"/><path d="M 0 -108 V -19" stroke="#8ca6b4"/><path d="M -20 -15 Q 0 -23 20 -15" stroke="#be9348" strokeWidth="7"/><path d="M 0 -12 V 20" stroke="#6a4433" strokeWidth="9"/><circle cy="22" r="6" fill="#be9348"/></g>}
 {side==='right'&&prop==='bow'&&<g><path d="M 0 -85 Q 66 0 0 85" stroke="#8a582c" strokeWidth="7"/><path d={`M 0 -85 L ${bowHand.wx-wx} ${bowHand.wy-wy} L 0 85`} stroke="#e7d7ac"/><path d="M -8 -8 V 8" stroke="#4e352b" strokeWidth="9"/>{acting==='draw-bow'&&<g key={performanceKey} className={reduced?'':'story-nocked-arrow'}><path d={`M ${bowHand.wx-wx} ${bowHand.wy-wy} L 52 0`} stroke="#c5b080" strokeWidth="3"/><path d="M 52 0 L 40 -5 L 40 5 Z" fill="#d7e8ee"/></g>}</g>}
 </g>{physical.attachments.filter(i=>i.hand===side).map(i=><HandObject key={i.id} item={i} wx={wx} wy={wy}/>)}
 {seat?<ChairHand frame={seat} side={side} wx={wx} wy={wy} b={b} skin={handSkin} ink={ink}/>:item||reach||physical.support===side?<ContactHand wx={wx} wy={wy} side={side} gripping={!!item||!!reach?.pinch||physical.support===side} cradle={item?.kind==='book-stack'||physical.support===side} skin={handSkin} ink={ink}/>:<g opacity={studyAction?1-studyOpacity:undefined} id={animalRig?animalRig.id+'-'+side:undefined} data-anatomical-hand={anatomical} data-hand={shape||(fist?'fist':open?'open':'relaxed')} transform={`translate(${wx} ${wy}) rotate(${b*180/Math.PI+(pose[side+'Hand']||0)})`}>{animal&&<circle data-pet-finger={side} cx="0" cy="10" r="0"/>}<rect data-film-anchor={anatomical+'-hand'} x="-17" y="-15" width="38" height="46" fill="none" pointerEvents="none"/><path transform={handPath&&side==='left'?'scale(-1 1)':undefined} d={handPath||(response==='point'&&side==='right'?'M -7 -2 L -7 10 Q -11 16 -6 19 L 5 19 Q 10 16 8 8 L 4 6 L 3 -17 Q 0 -21 -2 -17 L -2 4 Z':fist?'M -7 -3 Q -12 0 -10 9 L -7 16 Q 1 21 9 14 L 9 1 Q 5 -7 -7 -3 Z':open?'M -7 -2 Q -9 5 -12 8 Q -13 13 -9 12 L -6 8 L -6 22 Q -5 26 -2 23 L -1 12 L 0 25 Q 2 28 4 24 L 4 12 L 6 22 Q 9 24 9 20 L 8 6 Q 7 -2 3 -3 Z':'M -7 -3 L -8 14 Q -7 21 -3 21 L 5 20 Q 9 18 8 13 L 7 1 Q 4 -5 -7 -3 Z')} fill={handSkin} stroke={ink} strokeWidth="1.7" strokeLinejoin="round"/>{finish&&<path d="M -4 5 Q -1 2 4 5 M -3 12 L -3 16" fill="none" stroke={shade(skinBase,-.25)} opacity=".55" strokeWidth=".8" strokeLinecap="round"/>}{tape&&<g data-hand-dressing={anatomical} strokeLinejoin="round"><path d="M-9 -4q7 -3 16 0l1 12q-7 4 -17 0z" fill="#eddec3" stroke="#766c5b" strokeWidth="1.1"/><path d="m-8 -1 15 4m-15 -1 15 4m-14 -1 13 3" fill="none" stroke="#b6a88d" strokeWidth="1.2"/></g>}</g>}</g>;return contact?.surfaceDepth===undefined?artwork:<g opacity="0">{artwork}</g>;};
 const startled=acting==='phone-shout'||['surprised','shocked','scared'].includes(emotion)||['shock','scared'].includes(acting),laughing=emotion==='laughing'||acting==='laugh',skeptical=emotion==='skeptical';
 const worried=['worried','sad','embarrassed','scared','pleading','disappointed','frustrated'].includes(emotion),smile=['happy','relieved','laughing','excited','proud'].includes(emotion),firm=(['angry','determined'].includes(emotion)||acting==='rage'),tilt=(pose.head||0)+(facePose?.tilt||0)*12;
 const kevin=appearance.face==='kevin'&&!illustrated;
 const refined=['scrappy','spirited'].includes(appearance.face)&&!illustrated;
 const detailedEyes=eyeStyle!=='default';
 const eyePath=(x:number)=>startled?`M ${x-9} 121 Q ${x} 107 ${x+9} 120 Q ${x} 136 ${x-9} 121`:firm?`M ${x-9} 119 L ${x+9} 121 Q ${x} 130 ${x-9} 119`:gentle?`M ${x-9} 121 Q ${x} 113 ${x+9} 121 Q ${x} 129 ${x-9} 121`:`M ${x-9} 119 Q ${x} 114 ${x+9} 121 Q ${x} 129 ${x-9} 119`;
 const brows=startled?'M 95 105 Q 102 98 110 105 M 130 105 Q 138 98 145 105':worried?'M 96 111 L 108 108 M 132 108 L 144 111':firm?'M 96 108 L 108 112 M 132 112 L 144 108':emotion==='curious'||emotion==='skeptical'?'M 96 108 Q 103 105 109 108 M 132 112 L 144 111':keen?'M 94 108 Q 102 103 110 109 M 130 110 Q 138 107 146 109':narrow?'M 94 109 Q 102 104 110 109 M 130 109 Q 139 104 147 109':gentle?'M 95 110 Q 102 106 110 111 M 130 111 Q 138 106 145 110':'M 96 110 Q 103 108 109 110 M 131 110 Q 138 108 144 110';
 const rear=desired==='back'||desired==='rear-three-quarter';
 if(rear&&freeToTurn&&(kevin||identity)){
  return <RearFigure variant={desired} tousled={kevin} longHair={appearance.hair==='long'}
   coat={identity==='Hepting'} name={character.name} skin={skinBase} shirt={shirtBase} hair={hairBase}
   ink={ink} trousers={trouserBase} pose={pose}/>;
 }
 return <svg ref={actorSvg} data-touch-gap={touch?.gap.toFixed(2)} viewBox={portrait?(refined?"35 35 170 215":"0 25 240 345"):"0 0 240 600"} data-chair-actor={seat?actorId:undefined} data-contact-phase={contact?.phase} data-contact-issue={contact?.issue} data-intention={direction?.intention} data-performance-profile={personality} data-classroom-identity={identity} data-angle={view.angle} data-acting-style={actingStyle} data-turn={yaw} data-listening={listeningState} data-idle-paused={idlePaused||reduced||!!activity||!!response||!!prop&&prop!=='none'||undefined} data-experiment={experiment||'current'} data-finish={finish||'flat'} role="img" aria-label={`${character.name} — ${emotion}${talking?', speaking':''}`} data-response={response} data-activity={activity?.kind} data-activity-paused={activityPaused||reduced||undefined} data-eyes={eyeStyle} data-age={appearance.age||'teen'} data-hair={hairstyle} data-outfit={appearance.outfit||'uniform'} data-face={appearance.face||'default'} className={`puppet-actor cartoon-actor ${reduced?'puppet-still':''} ${talking?'puppet-speaking':''}`}>
 {finish&&<defs>
 <linearGradient id={`${gradientId}-skin`} gradientUnits="userSpaceOnUse" x1="78" y1="0" x2="162" y2="0"><stop stopColor={shade(skinBase,-.12)}/><stop offset=".3" stopColor={shade(skinBase,.18)}/><stop offset=".65" stopColor={skinBase}/><stop offset="1" stopColor={shade(skinBase,-.24)}/></linearGradient>
 <linearGradient id={`${gradientId}-hair`} x1="0" y1="0" x2=".8" y2="1"><stop stopColor={shade(hairBase,.14)}/><stop offset=".5" stopColor={hairBase}/><stop offset="1" stopColor={shade(hairBase,-.4)}/></linearGradient>
 <linearGradient id={`${gradientId}-shirt`} x1="0" y1="0" x2="1" y2=".3"><stop stopColor={shade(shirtBase,kevin?-.15:-.22)}/><WindowPaintStop offset=".38" base={shade(shirtBase,.2)} edge="left"/><stop offset=".52" stopColor={shade(shirtBase,.1)}/><WindowPaintStop offset=".7" base={shirtBase} edge="right"/><stop offset="1" stopColor={shade(shirtBase,kevin?-.2:-.3)}/></linearGradient>
 {(['left','right'] as const).map(side=>{const g=armGeometry(side,pose[side+'UpperArm']||0,pose[side+'Forearm']||0);return <linearGradient key={side} id={`${gradientId}-${side}-limb-skin`} gradientUnits="userSpaceOnUse" x1={Math.min(g.x,g.ex,g.wx)-10} y1={g.y} x2={Math.max(g.x,g.ex,g.wx)+10} y2={g.y}><stop stopColor={shade(skinBase,-.16)}/><stop offset=".28" stopColor={shade(skinBase,.2)}/><stop offset=".62" stopColor={skinBase}/><stop offset="1" stopColor={shade(skinBase,-.28)}/></linearGradient>;})}
 <radialGradient id={`${gradientId}-hand-skin`} gradientUnits="userSpaceOnUse" cx="-3" cy="3" r="25"><stop stopColor={shade(skinBase,.2)}/><stop offset=".55" stopColor={skinBase}/><stop offset="1" stopColor={shade(skinBase,-.24)}/></radialGradient>
 <linearGradient id={`${gradientId}-trousers`} gradientUnits="userSpaceOnUse" x1="76" y1="0" x2="164" y2="0"><stop stopColor={shade(trouserBase,-.3)}/><stop offset=".18" stopColor={shade(trouserBase,.14)}/><stop offset=".43" stopColor={trouserBase}/><stop offset=".5" stopColor={shade(trouserBase,-.28)}/><stop offset=".7" stopColor={shade(trouserBase,.1)}/><stop offset="1" stopColor={shade(trouserBase,-.32)}/></linearGradient>
 <linearGradient id={`${gradientId}-shoes`} x1="0" y1="0" x2=".2" y2="1"><stop stopColor={shade(shoeBase,.16)}/><stop offset=".5" stopColor={shoeBase}/><stop offset="1" stopColor={shade(shoeBase,-.32)}/></linearGradient>
 <radialGradient id={`${gradientId}-ground`}><stop stopColor="#233b42" stopOpacity=".3"/><stop offset="1" stopColor="#233b42" stopOpacity="0"/></radialGradient>
 <linearGradient id={`${gradientId}-beard`} x1="0" y1="0" x2=".8" y2="1"><stop stopColor={shade(palette.beard||hairBase,.12)}/><stop offset=".48" stopColor={palette.beard||hairBase}/><stop offset="1" stopColor={shade(palette.beard||hairBase,-.35)}/></linearGradient>
 </defs>}
 {seated&&<g data-furniture="stool" stroke="#352d29" strokeWidth="4"><path d="M 76 464 L 66 580 M 162 464 L 175 580 M 68 554 H 171"/><rect x="62" y="449" width="116" height="18" rx="7" fill="#8d6648"/></g>}
 {recumbent&&<g data-furniture="daybed" stroke="#352d29" strokeWidth="4"><path d="M -125 535 V 580 M 405 535 V 580"/><rect x="-140" y="516" width="560" height="26" rx="9" fill="#8d6648"/><rect x="-135" y="502" width="550" height="20" rx="10" fill="#c4b395"/><ellipse cx="370" cy="493" rx="44" ry="15" fill="#e7d8b5"/></g>}
 <g data-rest-body={rest} transform={recumbent?`translate(0 ${rest==='lying'?112:90}) rotate(${rest==='lying'?90:72} 120 348)`:undefined}>
 {!rider&&!recumbent&&<ellipse cx="120" cy="582" rx="48" ry={finish?8:5} fill={finish?`url(#${gradientId}-ground)`:'#233b42'} opacity={finish?1:.13}/>}
 {seat&&chair&&<ChairLegs frame={seat} overlay={chair.overlay} cloth={trousers} shoes={shoes} ink={ink} highlight={shade(trouserBase,.46)}/>}
 {!seat&&!rider&&<g data-angle-legs={view.angle} transform={`translate(120 0) scale(${1-view.amount*bodyCompression} 1) translate(-120 0)`}>{(low||view.amount>.8)?<g data-lowered-body={acting||rest} stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
 {(['left','right'] as const).map(side=>{const g=legGeometry(side,legDrop,pose[side+'FootX']||0,pose[side+'Bend']??action[side+'Bend']??(side==='left'?-1:1),pose[side+'FootLift']||0,hipX);return <g key={side} data-leg={side} transform={`translate(${(side==='left'?1:-1)*view.amount*15} 0)`}>
 <path d={g.path} fill="none" stroke={ink} strokeWidth="31" strokeLinecap="round"/>
 <path d={g.path} fill="none" stroke={trousers} strokeWidth="26" strokeLinecap="round"/>{finish&&!historical&&<path d={g.path} fill="none" stroke={shade(trouserBase,.25)} opacity=".3" strokeWidth="1.2" strokeLinecap="round"/>}
 <path d={`M ${g.fx-13} ${g.fy-8} L ${g.fx+13} ${g.fy-8} L ${g.fx+20} ${g.fy+4} Q ${g.fx+24} ${g.fy+13} ${g.fx+14} ${g.fy+13} L ${g.fx-18} ${g.fy+13} L ${g.fx-18} ${g.fy+3} Z`} fill={shoes}/>
 {historical&&<path d={`M ${g.fx-13} ${g.fy-4} H ${g.fx+13} M ${g.fx-15} ${g.fy+8} H ${g.fx+18}`} stroke="#84664b" strokeWidth="3"/>}</g>;})}
 <path transform={hipX?`translate(${hipX} 0)`:undefined} d={`M 78 ${335+legDrop} Q 120 ${326+legDrop} 162 ${335+legDrop} L 158 ${365+legDrop} Q 120 ${377+legDrop} 82 ${365+legDrop} Z`} fill={trousers}/>
 </g>:<> <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round"><path d="M 79 335 Q 120 326 161 335 C 164 383 155 421 156 458 Q 158 518 153 566 Q 140 572 128 566 C 125 516 129 462 124 417 Q 121 397 118 417 C 113 462 117 516 112 566 Q 98 572 85 566 C 81 518 83 481 83 458 C 84 421 76 383 79 335 Z" fill={trousers}/>{finish&&!historical&&<g data-tailoring="trousers" fill="none" strokeLinecap="round"><path d="M 91 363 Q 96 393 94 438 L 94 539 M 145 364 Q 139 395 143 440 L 144 539" stroke={shade(trouserBase,.3)} opacity=".38" strokeWidth="1.4"/><path d="M 83 349 Q 88 360 103 362 M 157 349 Q 152 360 138 362 M 109 385 L 116 394 M 130 396 L 137 387 M 89 548 L 109 545 M 132 545 L 151 548" stroke={shade(trouserBase,-.4)} opacity=".55" strokeWidth="1.4"/></g>}<path d="M 84 556 L 113 556 L 112 579 L 72 579 Q 68 571 84 564 Z M 127 556 L 155 556 L 166 572 Q 172 579 163 579 L 128 579 Z" fill={shoes}/><path d="M 79 574 L 110 574 M 132 574 L 162 574" stroke={historical?'#84664b':'#8b969a'}/>{historical&&<path d="M 85 558 L 112 558 M 128 558 L 154 558 M 80 569 L 112 569 M 129 569 L 163 569" stroke="#84664b" strokeWidth="4"/>}</g></>}</g>}

 <g className="conversation-torso" style={animal?{transform:'none'}:seat?{transform:`scaleX(${seat.width})`,transformOrigin:'120px 348px'}:turnStyle(0,view.amount*bodyCompression,460)}><g className="conversation-breath" style={{animation:seat||animal?'none':undefined,animationDelay:`-${phase%6100}ms`,animationDuration:`${5.2+(phase%13)/10}s`}}><g data-body-drop={drop} transform={`translate(${sway} ${drop}) rotate(${(pose.torso||0)*.55} 120 348)`}>
 {view.amount>0&&!(seat&&seat.support>.08)&&arm(farSide)}<path d="M 106 161 L 105 194 Q 120 206 135 194 L 134 161" fill={skin} stroke={ink} strokeWidth="2"/>{finish&&<path data-contact-shadow="neck" d="M 106 169 Q 120 177 134 169 L 134 180 Q 120 190 106 181 Z" fill={shade(skinBase,-.4)} opacity=".35"/>}
 {tailored?<g className={reduced?'':'cartoon-chest'} style={{animationDelay:`-${phase%5800}ms`}} data-costume={appearance.outfit}>
 <path d="M 105 187 C 91 188 78 193 73 204 C 74 225 81 242 83 260 C 86 291 79 322 80 345 Q 120 356 160 345 C 161 322 154 291 157 260 C 159 242 166 225 167 204 C 162 193 149 188 135 187 Q 120 202 105 187 Z" fill={shirt} stroke={ink} strokeWidth="2.3"/>
 {suit?<><path d="M 104 189 L 120 198 L 136 189 L 132 242 L 120 268 L 108 242 Z" fill={palette.trim||'#e9e4d7'} stroke={ink} strokeWidth="1.2"/><path d="M 100 188 L 90 217 L 103 224 L 96 238 L 120 274 L 110 223 Z M 140 188 L 150 217 L 137 224 L 144 238 L 120 274 L 130 223 Z" fill={shade(shirtBase,.09)} stroke={ink} strokeWidth="1.5"/>{narrow&&<path d="M 117 201 L 123 201 L 126 208 L 122 215 L 126 252 L 120 264 L 114 252 L 118 215 L 114 208 Z" fill={shade(shirtBase,-.3)}/>}<path d="M 137 246 L 152 244 M 88 303 L 107 305 M 135 305 L 154 303 M 120 276 L 120 344" fill="none" stroke={shade(shirtBase,-.45)} strokeWidth="1.7"/><circle cx="123" cy="292" r="2" fill={palette.trim||'#aeb9b9'}/><circle cx="123" cy="322" r="2" fill={palette.trim||'#aeb9b9'}/></>:cardigan?<><path d="M 102 188 L 120 199 L 138 188 L 131 271 L 109 271 Z" fill={palette.trim||'#eee3cf'} stroke={ink} strokeWidth="1.1"/><path d="M 103 189 Q 100 227 115 266 L 116 347 M 137 189 Q 140 227 125 266 L 124 347" fill="none" stroke={shade(shirtBase,-.27)} strokeWidth="4"/>{[276,297,318,339].map(y=><circle key={y} cx="121" cy={y} r="2" fill={palette.trim||'#eee3cf'}/>)}<path d="M 88 302 L 106 302 L 105 323 Q 95 327 87 322 Z M 135 302 L 153 302 L 154 322 Q 145 327 135 323 Z" fill="none" stroke={shade(shirtBase,-.3)} strokeWidth="1.5"/></>:<><path d="M 105 188 L 120 198 L 135 188 L 129 211 L 120 234 L 111 211 Z" fill={palette.trim||'#cec9b6'} stroke={ink} strokeWidth="1.3"/><path d="M 104 187 L 109 208 L 119 236 L 119 347 M 136 187 L 131 212 L 124 233 L 124 347" stroke={shade(shirtBase,-.35)} strokeWidth="2" fill="none"/>{[247,277,310,336].map(y=><circle key={y} cx="121" cy={y} r="1.8" fill={palette.trim||'#bcb7a3'}/>)}<path d="M 136 243 L 153 242 L 151 264 Q 143 269 137 264 Z M 138 247 L 150 246" fill="none" stroke={shade(shirtBase,-.35)} strokeWidth="1.5"/><path d="M 84 246 L 99 255 M 151 284 L 139 291 M 88 329 L 104 333" fill="none" stroke={shade(shirtBase,.2)} strokeWidth="1.4"/></>}
 <path d="M 82 267 Q 95 303 88 345 L 100 348 Q 99 306 91 271 Z M 151 269 Q 146 307 149 348 L 160 345 Z" fill={shade(shirtBase,-.5)} opacity=".2"/>
 </g>:historical?<g className={reduced?'':'cartoon-chest'} style={{animationDelay:`-${phase%5800}ms`}} data-costume={appearance.outfit}>
 <path d={robe?`M 105 187 Q 84 187 73 204 L 85 259 L 68 ${hem} Q 120 ${hem+15} 172 ${hem} L 155 259 L 167 204 Q 155 187 135 187 L 120 199 Z`:`M 105 187 Q 84 187 73 204 L 85 259 L 74 ${hem} Q 120 ${hem+13} 166 ${hem} L 155 259 L 167 204 Q 155 187 135 187 L 120 199 Z`} fill={shirt} stroke={ink} strokeWidth="2.5"/>
 <path d="M 104 187 Q 120 215 136 187 M 85 296 Q 120 303 155 296" fill="none" stroke={palette.trim||'#b19a63'} strokeWidth="5"/>
 {robe?<path d={`M 103 198 Q 112 300 146 ${Math.min(412,hem)} M 94 312 L 85 ${hem-5} M 141 ${Math.min(425,hem-15)} L 153 ${hem-1} M 116 313 L 116 ${hem+2}`} fill="none" stroke={ink} strokeWidth="1.6" opacity=".25"/>:<path d={`M 96 311 L 90 ${hem-4} M 142 313 L 151 ${hem-2} M 119 315 L 119 ${hem+3}`} fill="none" stroke={ink} strokeWidth="1.6" opacity=".25"/>}
 </g>:<><g className={reduced?'':'cartoon-chest'} style={{animationDelay:`-${phase%5800}ms`}}><path d="M 105 187 C 92 187 78 193 73 204 C 74 225 82 244 83 264 C 85 295 78 321 80 345 Q 120 358 160 345 C 162 321 155 295 157 264 C 158 244 166 225 167 204 C 162 193 148 187 135 187 Q 120 204 105 187 Z" fill={shirt} stroke={ink} strokeWidth="2.5"/><path d="M 105 187 L 120 199 L 110 216 L 98 191 M 135 187 L 120 199 L 130 216 L 142 191" fill={teacher?'#e6eee6':finish?shade(shirtBase,.24):'#d4595b'} stroke={ink} strokeWidth="1.8"/><path d="M 120 200 L 120 236" stroke={teacher?'#2c5059':appearance.face==='kevin'?'#c4c0b7':'#8f3039'} strokeWidth="2"/><circle cx="123" cy="219" r="1.5" fill="#f8e4da"/>{!teacher&&<path d="M 138 222 L 148 222 L 148 232 Q 143 239 138 232 Z" fill={appearance.face==='kevin'?'#bd3543':'#f9e7dd'}/>}<path d="M 90 338 Q 120 344 150 338" stroke={teacher?'#2c5059':appearance.face==='kevin'?'#c4c0b7':'#8f3039'} strokeWidth="1.4" fill="none"/></g>
 {manga&&<g fill={teacher?'#1d3846':appearance.face==='kevin'?'#9c988e':'#792d3e'} opacity=".17"><path d="M 82 256 Q 88 299 84 342 L 100 347 Q 90 305 94 281 Z"/><path d="M 151 265 L 158 269 L 162 347 L 144 349 Q 158 317 151 265 Z"/></g>}</>}

 {(kevin||identity)&&<g data-kevin-fabric="option-a" strokeLinecap="round"><path d="M 89 231 Q 99 258 95 280 Q 90 261 86 250 Z M 151 269 Q 140 293 147 317 L 154 336 Q 139 324 139 308 Q 138 286 151 269 Z M 93 327 Q 118 339 144 331 Q 121 345 93 335 Z" fill="#a69b8c" opacity=".17" stroke="none"/><path d="M 92 236 Q 100 249 100 264 M 145 285 Q 139 304 147 322 M 100 334 Q 121 342 140 336" fill="none" stroke="#fffdf5" strokeWidth="1.6" opacity=".8"/>{kevin&&<path d="M 143 224 V 232 M 140 227 H 146" stroke="#fff9ed" strokeWidth="1.2"/>}</g>}
 {finish&&<g data-fabric-detail="true" fill="none" strokeLinecap="round" pointerEvents="none">
 <path d="M 94 219 Q 88 241 91 258 M 147 270 Q 153 298 148 323 M 91 333 Q 104 338 113 337" stroke={shade(shirtBase,.45)} strokeWidth="1.3" opacity=".42"/>
 <path d="M 86 239 L 96 249 M 153 241 L 145 250 M 91 278 L 99 283 M 147 307 L 138 316 M 108 341 L 116 343" stroke={shade(shirtBase,-.42)} strokeWidth="1.4" opacity=".4"/>
 </g>}
 {behindHair(napeSide)&&arm(napeSide)}
 <g className="conversation-head" style={{...turnStyle(0,0,280),transform:`scaleX(${identity||kevin?1/(1-Math.abs(yaw)*view.amount*bodyCompression):1})`}}><g ref={faceRef} data-emotion-face={emotion} transform={`translate(${(facePose?.lean||0)*3*partner} ${-(facePose?.chin||0)*4}) rotate(${tilt*.6} 120 176) translate(120 176) scale(1 ${1+(facePose?.chin||0)*.024}) translate(-120 -176)`}>
 <g fill="none" pointerEvents="none" aria-hidden="true"><rect data-film-anchor="face" x="54" y="30" width="130" height="157"/><rect data-film-anchor="eye" x="91" y="95" width="31" height="22"/><rect data-film-anchor="eyes" x="88" y="94" width="66" height="27"/><rect data-film-anchor="mouth" x="103" y="138" width="37" height="27"/></g>
 {view.angle!=='front'?<AngleFace facePose={facePose} laughing={kevin||identity?laughing:undefined} startled={kevin||identity?startled:undefined} firm={kevin||identity?(firm||skeptical):undefined} worried={kevin||identity?worried:undefined} design={angleDesigns?.[view.angle]||(identity?classroomDesign(identity,view.angle,character):undefined)} character={character} angle={view.angle} direction={view.direction} emotion={emotion} blink={blink} mouth={mouth} gazeX={gazeX} gazeY={gazeY}/>:<>{identity?<AngleFace facePose={facePose} laughing={laughing} character={character} angle="front" design={classroomDesign(identity,'front',character)} emotion={emotion} blink={blink} mouth={mouth} gazeX={gazeX} gazeY={gazeY} startled={startled} firm={firm||skeptical} worried={worried}/>:kevin?<KevinFace facePose={facePose} skin={skinBase} hair={hairBase} emotion={emotion} blink={blink} mouth={mouth} startled={startled} firm={firm} worried={worried} gazeX={gazeX} gazeY={gazeY}/>:refined?<RefinedFace facePose={facePose} turn={yaw} gazeX={gazeX} gazeY={gazeY} face={appearance.face} hairStyle={hairstyle} skin={skin} hair={hair} skinBase={skinBase} hairBase={hairBase} id={gradientId} emotion={emotion} blink={blink} mouth={mouth} startled={startled} laughing={laughing} firm={firm} worried={worried} reduced={reduced} tilt={tilt}/>:<>{illustrated?<image href={headSource} x={headFrame[0]} y={headFrame[1]} width={headFrame[2]} height={headFrame[3]} preserveAspectRatio="none" onError={()=>setFailedHead(headSource)} data-illustrated-head="true"/>:<>{hairstyle==='bun'&&<g fill={hair} stroke={ink} strokeWidth="2"><ellipse cx="158" cy="146" rx="19" ry="23"/><path d="M 149 128 Q 171 132 166 151 M 147 137 Q 163 141 158 162" fill="none" stroke={shade(hairBase,-.25)}/></g>}{hairstyle==='long'&&<path d="M 87 74 Q 55 102 66 175 Q 64 195 55 208 Q 92 210 98 169 L 151 169 Q 160 192 175 197 Q 163 159 168 118 Q 167 69 138 61 Z" fill={hair} stroke={ink} strokeWidth="2.5"/>}
 {hairstyle==='bob'&&<path d="M 84 69 Q 63 90 70 148 L 66 164 Q 88 178 110 164 L 143 164 Q 162 172 174 158 Q 164 138 168 107 Q 166 64 138 57 Z" fill={hair} stroke={ink} strokeWidth="2.5"/>}
 <path d={hairstyle==='tousled'?"M 78 120 Q 71 110 74 99 L 68 101 Q 68 89 78 80 L 70 79 Q 77 68 92 65 L 87 58 Q 108 61 118 48 Q 127 52 130 58 L 142 52 Q 151 60 151 66 L 163 65 L 161 76 Q 171 83 166 96 L 171 106 L 162 105 L 157 130 L 84 132 Z":['bun','swept'].includes(hairstyle)?"M 78 122 Q 68 96 80 78 Q 94 55 123 57 Q 148 53 163 76 Q 171 98 160 125 L 151 144 L 87 143 Z":hairstyle==='cropped'?"M 78 115 Q 70 78 89 67 Q 112 52 141 61 Q 164 66 163 108 L 155 128 L 85 128 Z":manga?"M 79 110 L 72 101 L 75 84 L 69 90 Q 72 62 92 55 L 87 49 Q 112 48 121 41 Q 143 43 154 58 L 163 55 L 162 68 Q 175 83 162 122 L 157 140 L 151 132 L 91 137 L 82 129 Z":"M 79 103 Q 67 61 100 48 Q 125 35 148 54 Q 173 66 162 112 L 151 153 L 87 151 Z"} fill={hair} stroke={ink} strokeWidth="2.5"/>
 <ellipse cx="81" cy="121" rx="7" ry="11" fill={skin} stroke={ink} strokeWidth="2"/><ellipse cx="159" cy="121" rx="7" ry="11" fill={skin} stroke={ink} strokeWidth="2"/>
 <path d={FACE_PATHS[appearance.face]||(adult?"M 80 88 Q 120 63 160 88 L 158 137 L 143 166 Q 120 182 98 166 L 82 138 Z":"M 82 88 Q 120 62 158 88 L 156 133 Q 150 157 128 171 Q 120 177 112 171 Q 90 158 84 137 Z")} fill={skin} stroke={ink} strokeWidth="2.5"/>
 {manga&&<><path d="M 84 103 Q 93 119 90 141 Q 97 159 118 173 Q 96 167 86 142 Z" fill="#c88f79" opacity=".22"/><path d="M 109 174 L 130 174 L 134 187 Q 119 193 106 184 Z" fill="#c88f79" opacity=".3"/></>}
 <path d={hairstyle==='tousled'?"M 78 120 L 74 102 L 73 86 Q 83 67 102 62 L 118 51 Q 144 53 156 69 L 166 72 L 159 88 L 163 111 L 155 124 L 151 99 L 143 85 Q 137 104 124 109 L 132 88 Q 121 106 111 111 L 117 87 Q 104 104 92 108 L 101 84 Q 88 96 84 119 Z":hairstyle==='bun'?"M 77 126 Q 66 91 84 71 Q 102 53 125 58 Q 158 51 169 85 Q 175 107 160 129 L 151 108 Q 141 97 130 80 Q 108 85 96 106 Q 91 114 80 121 L 92 94 Q 81 106 77 126 Z":hairstyle==='swept'?"M 78 120 Q 68 101 74 83 Q 84 57 108 55 Q 126 47 143 60 Q 168 60 167 90 L 159 118 L 151 105 L 150 86 Q 131 81 113 91 Q 97 98 86 108 L 84 124 Z":hairstyle==='cropped'?"M 79 116 L 76 91 Q 76 72 96 66 Q 122 57 145 66 Q 162 72 162 94 L 157 116 L 151 101 L 149 85 Q 123 92 97 84 L 86 96 L 85 116 Z":hairstyle==='side-part'?"M 78 112 Q 69 81 89 65 Q 116 43 145 57 Q 169 66 162 110 L 153 104 L 150 83 Q 128 97 101 94 L 127 75 Q 100 83 88 104 L 85 114 Z":hairstyle==='long'?"M 77 121 Q 68 79 95 59 Q 125 40 150 63 Q 169 78 160 123 L 151 112 L 145 83 Q 125 106 96 108 L 114 82 Q 94 95 84 122 Z":hairstyle==='bob'?"M 78 122 Q 68 77 99 59 Q 128 44 151 65 Q 171 83 160 123 L 150 112 L 147 92 L 132 105 L 134 87 L 117 103 L 117 86 L 100 105 L 98 91 L 86 116 Z":manga?"M 78 119 Q 72 94 81 76 Q 90 55 120 50 Q 149 48 160 76 Q 165 96 157 120 L 149 106 L 149 84 Q 143 99 135 104 L 138 83 Q 129 100 116 105 L 124 78 Q 112 94 102 99 L 109 78 Q 96 86 87 108 L 85 91 Z":"M 79 111 Q 73 75 96 61 Q 128 41 151 63 Q 170 77 160 112 L 150 86 L 145 104 L 131 80 L 123 98 L 112 82 L 99 103 L 99 82 Z"} fill={hair} stroke={ink} strokeWidth="2" strokeLinejoin="round"/>
 {['tousled','bun','swept'].includes(hairstyle)&&<g fill="none" stroke={shade(hairBase,.24)} strokeWidth="1.1" opacity=".8" strokeLinecap="round"><path d={hairstyle==='tousled'?'M 80 87 Q 94 65 114 63 M 95 89 Q 109 70 129 63 M 126 79 Q 137 66 146 70 M 147 77 L 157 90':hairstyle==='bun'?'M 77 103 Q 87 66 116 65 M 84 111 Q 99 83 122 76 M 135 65 Q 161 71 163 100 M 136 75 Q 145 91 157 100 M 155 136 Q 164 146 155 156':'M 79 91 Q 99 63 128 65 M 91 93 Q 116 71 143 72 M 142 64 Q 158 70 161 87'}/></g>}
 {manga&&!['tousled','bun','swept'].includes(hairstyle)&&<g fill="none" stroke="#53606a" strokeWidth="1.5" opacity=".65" strokeLinecap="round"><path d="M 87 77 Q 100 59 121 56 M 126 57 Q 145 61 151 80 M 97 77 Q 105 67 115 63"/><path d="M 79 92 Q 82 80 87 75"/></g>}

 </>}
 {finish&&!illustrated&&!['tousled','bun','swept'].includes(hairstyle)&&<g fill="none" strokeLinecap="round"><path d="M 88 80 Q 95 64 116 58 M 100 85 Q 110 67 131 60 M 135 65 Q 150 73 154 89" stroke="#8d98a1" strokeWidth="1.2" opacity=".55"/><path d="M 87 139 Q 97 158 113 166 M 144 151 Q 137 162 128 167" stroke="#e3a180" strokeWidth="2" opacity=".55"/></g>}
 {bearded&&<g style={featureStyle} data-facial-hair="full" fill={finish?`url(#${gradientId}-beard)`:palette.beard||hair} stroke={ink} strokeWidth="1.5" strokeLinejoin="round"><path d="M 83 128 Q 90 140 102 137 Q 110 134 119 139 Q 128 134 140 137 Q 152 137 157 128 L 153 159 Q 150 174 136 181 L 127 185 L 121 183 L 115 186 Q 94 181 86 160 Z"/><path d="M 108 144 Q 120 140 132 144 L 132 154 Q 120 161 108 154 Z" fill={skin} stroke="none"/><path d="M 102 143 Q 108 136 120 140 Q 132 136 138 143 L 131 147 Q 124 145 120 143 Q 113 147 103 147 Z" stroke="none"/><g stroke="#a49485" opacity=".55" strokeWidth="1" fill="none"><path d="M 93 153 Q 96 167 108 175 M 103 160 L 112 179 M 118 163 L 121 180 M 135 159 Q 137 169 130 178 M 146 150 Q 148 161 140 169"/></g></g>}
 {appearance.face==='lean'&&<g fill={shade(skinBase,-.18)} opacity=".28"><path d="M 87 127 L 95 134 L 102 136 L 96 141 L 94 151 Z M 153 127 L 145 134 L 138 136 L 144 141 L 146 151 Z"/></g>}
 <g className="puppet-face" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round">
 <g style={featureStyle}>{brows.split(' M ').map((path,i)=><path key={i} transform={browTransform(i?138:102,110,i?'right':'left',facePose)} d={i?'M '+path:path}/>)}</g>
 {[102,138].map(x=><g key={x} style={{transform:`translateX(${yaw*5}px) scaleX(${(x<120)===(yaw>0)?1-Math.abs(yaw)*.22:1})`,transformOrigin:`${x}px 122px`,transition:reduced?'none':'transform 280ms ease-out'}}><g transform={eyelidTransform(x,121,facePose)}>{blink||!facePose&&laughing?<path d={`M ${x-(manga?8:5)} 122 Q ${x} 126 ${x+(manga?8:5)} 122`}/>:detailedEyes?<><path d={eyePath(x)} fill="#fff7e9" strokeWidth="1.1"/><ellipse style={gazeStyle} data-gaze-pupil="true" cx={x+(keen?1.5:0)} cy="122" rx={startled?3.7:3.2} ry={startled?5.5:3.4} fill={narrow?'#584333':'#765637'} stroke="none"/><ellipse style={gazeStyle} data-gaze-pupil="true" cx={x+(keen?1.5:0)} cy="121.6" rx="1.8" ry={startled?4.5:2.8} fill="#262c2b" stroke="none"/><circle style={gazeStyle} data-gaze-pupil="true" cx={x-.5} cy="119.5" r="1.2" fill="#ffffff" stroke="none"/><path d={startled?`M ${x-9} 121 Q ${x} 107 ${x+9} 120`:firm?`M ${x-9} 119 L ${x+9} 121`:gentle?`M ${x-9} 121 Q ${x} 113 ${x+9} 121`:`M ${x-9} 119 Q ${x} 114 ${x+9} 121`} strokeWidth={narrow?2.4:1.8}/><path d={`M ${x-7} 132 Q ${x} 134 ${x+6} 131`} stroke={shade(skinBase,-.28)} opacity=".6" strokeWidth=".8"/></>:manga?<><path d={firm?`M ${x-9} 119 Q ${x} 116 ${x+9} 120 Q ${x} 131 ${x-9} 119`:`M ${x-9} 121 Q ${x} 110 ${x+9} 120 Q ${x} 132 ${x-9} 121`} fill="#fff9f1" strokeWidth="1.2"/><ellipse style={gazeStyle} data-gaze-pupil="true" cx={x+1} cy="122" rx={adult?3.8:4.6} ry={skeptical?3.5:adult?4.5:firm?4.5:startled?6.8:6.1} fill="#725442" stroke="none"/><ellipse style={gazeStyle} data-gaze-pupil="true" cx={x+1} cy="121" rx="2.3" ry="4" fill="#263139" stroke="none"/><circle style={gazeStyle} data-gaze-pupil="true" cx={x-1} cy="118.5" r="1.8" fill="white" stroke="none"/><circle style={gazeStyle} data-gaze-pupil="true" cx={x+3} cy="124.5" r=".9" fill="#efd3a6" stroke="none"/><path d={firm?`M ${x-9} 119 Q ${x} 116 ${x+9} 120`:`M ${x-9} 121 Q ${x} 110 ${x+9} 120`} strokeWidth="2.2"/></>:<><path d={`M ${x-6} 120 Q ${x} 115 ${x+6} 120`} strokeWidth="1.6"/><ellipse style={gazeStyle} data-gaze-pupil="true" cx={x+1} cy="121" rx="2.5" ry={firm?3:4} fill={ink} stroke="none"/></>}</g></g>)}
 {glasses&&<g style={featureStyle} data-glasses="round" stroke={palette.glasses||'#35424a'} strokeWidth="2.3"><rect x="89" y="114" width="27" height="20" rx="6"/><rect x="124" y="114" width="27" height="20" rx="6"/><path d="M 116 120 Q 120 118 124 120 M 89 119 L 81 115 M 151 119 L 159 115"/></g>}
 {elder&&<g data-age-lines="true" stroke={shade(skinBase,-.32)} strokeWidth=".9" opacity=".8"><path d="M 98 95 Q 120 90 141 95 M 102 100 Q 120 97 137 100 M 90 121 L 87 119 M 91 125 L 86 128 M 149 121 L 153 118 M 149 125 L 154 128 M 93 139 Q 97 142 102 139 M 137 139 Q 143 143 149 139 M 109 141 Q 102 148 107 157 M 131 141 Q 138 148 133 157 M 113 160 Q 120 164 127 160"/></g>}
 {adult&&<g opacity=".4" strokeWidth="1"><path d="M 91 135 L 97 137 M 143 137 L 149 135 M 104 147 L 102 153 M 136 147 L 138 153"/></g>}
 {manga&&<g stroke="#c78b7e" strokeWidth=".8" opacity={emotion==='embarrassed'?.65:.25}><path d="M 94 137 L 96 140 M 98 137 L 100 140 M 140 137 L 142 140 M 144 136 L 146 139"/></g>}
 {finish&&<g strokeWidth=".7" opacity=".55"><path d="M 94 132 Q 102 135 109 132 M 131 132 Q 138 135 146 132" stroke="#b98771"/><path d="M 118 138 Q 120 139 123 137" stroke="#c18b74"/></g>}
 <path style={featureStyle} d="M 119 125 L 117 135 L 121 135" stroke="#bb8d72" strokeWidth="1.5"/>
 <g style={featureStyle} data-mouth={mouth}>{facePose?<PerformanceMouth x={120} y={148} voice={mouth} face={facePose}/>:laughing?<path d="M 109 144 Q 120 150 131 144 Q 129 162 120 162 Q 111 162 109 144 Z" fill="#815250"/>:!mouth&&startled?<ellipse cx="120" cy="148" rx="7" ry="9" fill="#815250" strokeWidth="1"/>:mouth===1?<path d="M 112 147 Q 120 145 128 147 Q 120 153 112 147 Z" fill="#815250" strokeWidth="1"/>:mouth===2?<path d="M 114 146 Q 120 144 126 146 L 124 151 Q 120 153 116 151 Z" fill="#815250" strokeWidth="1"/>:<path d={smile?'M 111 146 Q 120 154 129 146':emotion==='embarrassed'?'M 113 149 Q 120 151 127 148':emotion==='disappointed'?'M 111 151 Q 120 147 129 152':worried?'M 113 150 Q 120 146 127 150':emotion==='confused'?'M 114 148 L 126 146':keen&&!firm?'M 110 147 Q 120 151 131 144':gentle&&!firm?'M 111 147 Q 120 151 129 146':narrow&&firm?'M 110 149 Q 120 146 130 149':narrow?'M 110 148 Q 120 146 130 148':'M 113 147 Q 120 149 127 147'} strokeWidth="1.7"/>}</g>
 </g></>}</>}</g></g>{seat&&view.amount>0&&seat.support>.08&&arm(farSide)}{view.amount>0?!behindHair(nearSide)&&arm(nearSide):<>{!behindHair('left')&&arm('left')}{!behindHair('right')&&arm('right')}</>}{meal&&<g data-meal="rice" stroke={ink} strokeWidth="2" strokeLinejoin="round">
 <g data-bowl="true" transform={`translate(${mealLeft.wx-103} ${mealLeft.wy-281})`}><path d="M 75 260 Q 78 285 106 286 Q 134 285 137 260 Z" fill="#b8794e"/><ellipse cx="106" cy="260" rx="31" ry="9" fill="#f4ead2"/>{[85,96,108,120].map((x,i)=><path key={x} d={`M ${x} ${257+i%2*4} l 6 1`} stroke="#d8ccaa" strokeWidth="2"/>)}<path d="M 84 276 Q 106 285 129 276" fill="none" stroke="#e4b17a"/></g>
 <g data-spoon="true" transform={`translate(${mealWrist.wx-meal.wx} ${mealWrist.wy-meal.wy})`}><path d={`M ${meal.wx} ${meal.wy} L ${meal.tipX+5} ${meal.tipY+3}`} stroke="#aa8661" strokeWidth="5" strokeLinecap="round"/><ellipse cx={meal.tipX} cy={meal.tipY} rx="9" ry="4" fill="#d9b889"/>{meal.rice&&<ellipse cx={meal.tipX} cy={meal.tipY-2} rx="6" ry="3" fill="#fff4d6" stroke="none"/>}</g>
 </g>}{acting==='check-time'&&<g opacity={pose.watch||0} transform={`translate(${mealLeft.wx} ${mealLeft.wy}) rotate(${mealLeft.b*180/Math.PI})`}><rect x="-11" y="-13" width="22" height="10" rx="2" fill="#4e3f38"/><circle cy="-8" r="7" fill="#fff6da" stroke="#263843" strokeWidth="2"/><path d="M0 -13 V-8 H4" stroke="#263843" strokeWidth="1.6" fill="none"/></g>}
 {studyAction&&<g data-study={studyAction} data-held-item={studyItem?prop:undefined} opacity={studyOpacity} stroke="#303d4c" strokeWidth="1.8" strokeLinejoin="round">
 {studyAction==='closed-book'?<g transform={`translate(${mealLeft.wx+24} ${mealLeft.wy-4}) rotate(-7)`}><rect x="-24" y="-25" width="49" height="43" rx="3" fill="#445f6e"/><path d="M-17 -24V17 M-12 13H19" stroke="#e6c788"/></g>:studyAction==='read-book'||studyAction==='hold-book'?<g transform={`translate(${(mealLeft.wx+mealWrist.wx)/2} ${(mealLeft.wy+mealWrist.wy)/2})`}>
  <path d="M-39 -24 L0 -17 L39 -24 V19 L0 27 L-39 19Z" fill={studyItem&&studyItem[2]==='notebook'?'#536d80':'#256063'}/>
  <path d="M-38 -25 Q-16 -28 0 -20 Q16 -28 38 -25 L38 -20 L0 -13 L-38 -20Z" fill="#f9efd5"/>
  <path d="M0 -13 V26 M-31 -10 L-9 -6 M-31 -4 L-9 0" stroke="#e2c171"/>
 </g>:<>
  <g transform={`translate(${mealLeft.wx+28} ${mealLeft.wy}) rotate(5)`}>
   <rect x="-28" y="-18" width="57" height="44" rx="3" fill="#4b626d"/>
   <rect x="-25" y="-21" width="53" height="42" rx="2" fill="#fff7df"/>
   <path d="M-19 -12 H21 M-19 -4 H21 M-19 4 H21 M-19 12 H21" stroke="#91a9b5" strokeWidth="1"/>
   <path d="M-18 -13 l5 -2 4 1 7 -1 M-18 -6 l3 -1 6 1 4 -2" fill="none"/>
  </g>
  {studyAction==='take-notes'&&<g transform={`translate(${mealWrist.wx} ${mealWrist.wy}) rotate(44)`}>
   <path d="M-2 -24 H2 V15 L0 21 L-2 15Z" fill="#edb340"/><path d="M-2 -20 H2" stroke="#fff"/>
  </g>}
 </>}
 <g fill={handSkin} stroke={ink} strokeWidth="1.55">
  <g transform={`translate(${mealLeft.wx} ${mealLeft.wy})`}><path d="M-6 -7 Q-4 -13 0 -11 L11 -13 Q15 -11 12 -7 L6 -5 Q19 -7 13 -1 Q18 2 12 5 Q14 10 4 10 L-5 8Z"/><path d="M6 -5 L0 -4 M13 -1 L2 0 M12 5 L2 5" fill="none"/></g>
  <g transform={`translate(${mealWrist.wx} ${mealWrist.wy}) scale(-1 1)`}>
   {studyAction==='take-notes'?<>
    <path d="M-7 -5 Q-3 -12 2 -10 L11 -6 Q15 -3 11 0 L4 -2 Q7 3 5 6 Q8 8 4 11 Q0 13 -6 8 L-10 5Z"/>
    <path d="M3 -3 Q9 -1 10 3 Q9 6 5 4 L1 1 M4 6 L0 4" fill="none"/>
   </>:<><path d="M-6 -7 Q-4 -13 0 -11 L11 -13 Q15 -11 12 -7 L6 -5 Q19 -7 13 -1 Q18 2 12 5 Q14 10 4 10 L-5 8Z"/><path d="M6 -5 L0 -4 M13 -1 L2 0 M12 5 L2 5" fill="none"/></>}
  </g>
 </g>
 </g>}</g></g></g></g></svg>;
}
