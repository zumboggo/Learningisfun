// Coordinates are in the native 240 × 600 character drawing space. Furniture
// dimensions are measured from the sole plane and scale with the actor's mark.
export const CHAIR_PHASES=[
 [0,'Approach'],[1.65,'Brake and turn'],[2.15,'Reach for the rail'],[2.85,'Grip'],
 [3.15,'Pull the chair'],[3.75,'Replant the trailing foot'],[4.36,'Release'],
 [4.85,'Step around and pivot'],[7.4,'Fold hips and knees'],[8.55,'Lower'],
 [9.6,'Seat contact'],[10.35,'Settle and adjust'],[11.5,'Rest arms on the desk'],
 [12.75,'Listen forward'],[14.05,'Lean back'],[15.25,'Prepare to stand'],
 [15.85,'Weight over feet'],[16.45,'Rise'],[17.65,'Turn back to the rail'],
 [19.75,'Push the chair home'],[21.85,'Release and walk away']
];
export const CHAIR_ACTIONS=['cycle','sit','hesitate','lean','stand'];
export const CHAIR_STYLES=['relaxed','confident','nervous','exhausted'];
export const CHAIR_PROFILES={
 neutral:{settle:2.4,attention:7,tempo:0},
 kevin:{settle:3.8,attention:11,tempo:.26},
 mei:{settle:1.4,attention:5,tempo:-.19},
 hepting:{settle:2.5,attention:6.5,tempo:-.08}
};
export const CHAIR_DEFAULTS={seatHeight:129,seatDepth:105,backHeight:145,pullDistance:54,deskHeight:222};
export function chairErrors(f,set){
 if(!f||typeof f!=='object')return ['A chair station needs furniture dimensions'];
 const ranges={seatHeight:[115,141],seatDepth:[86,116],backHeight:[125,154],pullDistance:[36,62],deskHeight:[208,252]};
 const bad=Object.entries(ranges).filter(([k,[min,max]])=>!Number.isFinite(f[k])||f[k]<min||f[k]>max).map(([k])=>'Unsupported chair dimension '+k);
 for(const k of ['entryLeft','entryRight'])if(!Object.hasOwn(set.marks||{},f[k]))bad.push('Choose an existing chair approach mark for '+k);
 if(f.entryLeft===f.entryRight)bad.push('Chair approach marks must be distinct');
 return bad;
}
export function chairEndPhase(action){return action==='sit'||action==='lean'?'seated':action==='hesitate'?'ready':'away';}
const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
const mix=(a,b,t)=>a+(b-a)*t;
function ease(a,b,t){const u=clamp((t-a)/(b-a));return u*u*(3-2*u);}
function track(t,keys){
 let p=keys[0];
 for(const n of keys.slice(1)){if(t<=n[0])return mix(p[1],n[1],ease(p[0],n[0],t));p=n;}
 return p[1];
}
function span(action,phase){
 if(action==='stand')return [15.25,24.6];
 if(action==='lean')return [12.75,15.25];
 if(action==='hesitate')return [phase==='ready'?8.59:0,10.7];
 return [phase==='ready'?8.59:0,action==='sit'?12.75:24.6];
}
export function chairDuration(action,fromPhase='away'){const [a,b]=span(action,fromPhase);return Math.round((b-a)*1000);}
export function chairRigProfile(id,character){
 const requested=character?.rig?.chairProfile;
 if(Object.hasOwn(CHAIR_PROFILES,requested))return requested;
 const castNames={kevin:'kevin',mei:'mei',hepting:'hepting','mr hepting':'hepting'};
 for(const name of [id,character?.name]){
  const key=String(name||'').toLowerCase().replaceAll('.','').trim();
  if(Object.hasOwn(castNames,key))return castNames[key];
 }
 return 'neutral';
}
function timeFor(action,fromPhase,ms){
 const [start,end]=span(action,fromPhase),t=clamp(start+ms/1000,start,end);
 if(action==='hesitate'&&t>8.9)return 8.9-.31*ease(9.35,10.7,t);
 return t;
}
// A foot stays at its last world-space plant until its own swing window opens.
// Each pair of steps completes at its new stance, independent of rendering fps.
function sole(t,side,start,events){
 let foot=start,lift=0;
 for(const [a,b,x,height] of events){
  if(t<=a)break;
  if(t>=b){foot=x;continue;}
  const u=clamp((t-a)/(b-a));
  lift=height*Math.sin(Math.PI*u)**2;foot=mix(foot,x,ease(0,1,u));break;
 }
 return {x:foot,y:566-lift,lift,side};
}
function walkSteps(a,b,from,to,n,spread,side){
 const moves=[],s=side==='left'?-1:1;
 for(let i=0;i<n;i++){
  const first=(i%2===0)===(side==='right');
  const end=Math.min(1,(i+(first?.49:1))/n);
  const start=(i+(first?0:.5))/n;
  moves.push([mix(a,b,start),mix(a,b,end),mix(from,to,(i+1)/n)+s*spread,12]);
 }
 return moves;
}
const rad=Math.PI/180;
function armTarget(side,root,drop,tilt,width,target,elbowForward){
 // Invert the torso's pelvis-pivot rotation before applying the wrist goal.
 const tx=(target.x-root)/width,ty=target.y-drop-348,angle=tilt*rad;
 const local={x:120+tx*Math.cos(angle)+ty*Math.sin(angle),y:348-tx*Math.sin(angle)+ty*Math.cos(angle)};
 const sx=side==='left'?76:164,sy=213,dx=local.x-sx,dy=local.y-sy;
 const dist=Math.hypot(dx,dy),len=clamp(dist,2,114.95),theta=Math.atan2(dy,dx);
 const upper=theta+(elbowForward?-1:1)*Math.acos(clamp((58**2+len**2-57**2)/(116*len),-1,1));
 const ex=sx+58*Math.cos(upper),ey=sy+58*Math.sin(upper);
 const angle2=Math.atan2(sy+dy*len/(dist||1)-ey,sx+dx*len/(dist||1)-ex);
 return {upper:upper/rad-90,forearm:((angle2-upper)/rad+540)%360-180,error:Math.abs(dist-len)};
}
function shoulder(side,root,drop,tilt,width){
 const x=side==='left'?-44:44,y=-135,r=tilt*rad;
 return {x:root+width*(x*Math.cos(r)-y*Math.sin(r)),y:348+drop+x*Math.sin(r)+y*Math.cos(r)};
}
function poseAt({action='cycle',fromPhase='away',ms=0,style='relaxed',profile='neutral',furniture=CHAIR_DEFAULTS,entry=-305}={}){
 const t=timeFor(action,fromPhase,ms),p=CHAIR_PROFILES[profile]||CHAIR_PROFILES.neutral;
 const {seatHeight,seatDepth,backHeight,pullDistance,deskHeight}=furniture;
 const seatY=579-seatHeight,deskY=579-deskHeight;
 const rail=-seatDepth*.43,gripY=seatY-backHeight+11;
 const pulled=-pullDistance,seat=pulled+11,gripStance=rail-35;
 const slide=ease(3.15,4.25,t)-ease(19.75,21.15,t),chairX=pulled*slide;
 const sx=seat+64,positioned=gripStance+pulled;
 const seatedDrop=seatY-365;
 // The hand finishes closing before the furniture begins its resisted travel.
 const grip=ease(2.15,2.85,t)*(1-ease(4.36,4.85,t))+ease(18.75,19.46,t)*(1-ease(21.35,21.85,t));
 const left=[],right=[];
 for(const [side,arr,s] of [['left',left,-1],['right',right,1]]){
  arr.push(...walkSteps(0,1.95,entry,gripStance,4,21,side));
  arr.push([s<0?3.13:3.77,s<0?3.76:4.31,positioned+s*21,9]);
  arr.push(...walkSteps(4.85,6.65,positioned,sx,3,21,side));
  arr.push([s<0?6.67:7.14,s<0?7.13:7.44,seat+(s<0?54:82)+(style==='nervous'?-13:style==='exhausted'?18:style==='confident'?s*13:0),10]);
  arr.push([s<0?15.36:15.80,s<0?15.80:16.20,seat+(s<0?36:62),7]);
  arr.push(...walkSteps(17.38,19.03,seat+49,positioned,3,21,side));
  arr.push([s<0?20.48:19.75,s<0?21.10:20.46,gripStance+s*21,8]);
  arr.push(...walkSteps(21.85,24.6,gripStance,entry,4,21,side));
 }
 const feet={left:sole(t,'left',entry-21,left),right:sole(t,'right',entry+21,right)};
 const base=(feet.left.x+feet.right.x)/2;
 let fold=ease(7.65+(style==='confident'?-.18:style==='nervous'?.2:0)-p.tempo*.25,9.6,t);
 if(style==='nervous')fold=track(t,[[7.55,0],[8.26,.46],[8.7,.46],[8.95,.37],[9.6,1]]);
 else if(style==='confident')fold=ease(7.52,9.43,t);
 else if(style==='exhausted')fold=track(t,[[7.5,0],[8.25,.17],[9.28,.93],[9.6,1]]);
 if(profile==='kevin')fold=1-(1-fold)**1.6;
 if(profile==='mei')fold=fold**1.45;
 const stand=ease(16,17.35,t),sitting=fold*(1-stand);
 const rocking=style==='nervous'?Math.sin(t*5)*2.6:0;
 const lean=ease(12.75,13.65,t)*(1-ease(14.05,15.25,t));
 const cushion=(p.settle+(style==='exhausted'?2.7:0))*Math.sin(Math.PI*clamp((t-9.6)/.72));
 const settle=1.8*ease(10.4,10.82,t)*(1-ease(10.82,11.35,t));
 const root=mix(base,seat+settle,sitting)+lean*2;
 const bow=track(t,[[0,0],[1.8,2],[2.85,7],[3.58,-2],[4.5,0],[7.4,0],[8.55,14],[9.6,7],[10.75,3],[12.75,6],[15.25,6],[16.18,20],[17.35,0],[18.8,6],[19.8,4],[20.7,10],[21.86,0],[24.6,0]]);
 const chanceToListen=ease(9.65,11.45,t)*(1-ease(15.25,16.15,t));
 const tilt=bow+p.attention*lean+sitting*(style==='confident'?-11:style==='exhausted'?13:style==='nervous'?-5:0)
  +(profile==='kevin'?4:profile==='mei'?-3:0)*chanceToListen;
 // Grounded strides use the minimum hip drop that keeps both legs reachable.
 const minDrop=Math.max(...['left','right'].map((s,i)=>{
  const dx=feet[s].x-(root+(i?22:-22));
  return feet[s].y-Math.sqrt(Math.max(1,218**2-dx**2))-348;
 }));
 let drop=Math.max(minDrop,1.6+Math.sin(t*8)**2*1.7*(1-sitting),seatedDrop*sitting+cushion);
 const support=ease(11.5,12.75,t)*(1-ease(15.28,15.94,t));
 const turn=ease(1.55,2.55,t)*(1-ease(4.55,5.75,t))+.9*ease(6.05,7.4,t)*(1-ease(17.15,18.95,t));
 const width=1-.14*turn;
 if(grip>0){
  // A lower rail needs a knee bend so the actor can keep fingers wrapped
  // without lengthening either arm segment. The planted ankles stay fixed.
  const arm=shoulder('right',root,drop,tilt,width),dx=(chairX+rail-arm.x)/width;
  const reach=Math.sqrt(Math.max(1,114**2-dx**2));
  drop+=grip*Math.max(0,gripY-5-arm.y-reach);
 }
 const arms={};
 for(const side of ['left','right']){
  const s=shoulder(side,root,drop,tilt,width),near=side==='right';
  const neutral={x:s.x+(near?7:-6)+(1-sitting)*7*Math.sin(t*7)*(near?1:-1),y:s.y+108};
  // Near and far elbows land on separate tabletop lanes. The supported
  // forearms lie along the plane; a slight diagonal keeps both hands visible.
  const targetElbowY=deskY+(near?8:-6)-6;
  const dy=clamp(targetElbowY-s.y,-53,55),elbowX=s.x+width*Math.sqrt(58**2-dy**2);
  const target={x:elbowX+width*Math.sqrt(57**2-(near?1:5)**2),y:s.y+dy+(near?1:5)};
  const railAmount=near?grip:0;
  const wrist={x:mix(mix(neutral.x,chairX+rail,railAmount),target.x,support),
   y:mix(mix(neutral.y,gripY-5,railAmount),target.y,support)};
  const bracing=ease(6.9,8.25,t)*(1-ease(9.55,10.45,t));
  if(style==='nervous'){wrist.x+=(near?-15:17)*bracing;wrist.y-=bracing*(near?24:31);}
  if(style==='confident'){wrist.x+=(near?18:-13)*bracing;wrist.y-=bracing*11;}
  if(!near&&sitting&&support<1){wrist.x+=sitting*(1-support)*14;wrist.y-=sitting*(1-support)*9;}
  const supported=armTarget(side,root,drop,tilt,width,wrist,false);
  const natural=armTarget(side,root,drop,tilt,width,wrist,near);
  // Change elbow pole while the hand is free, reaching the desk with its
  // forearm supported. During rail contact the elbow remains outside the ribs.
  const swing=(a,b)=>a+(((b-a+540)%360)-180)*support;
  arms[side]={upper:swing(natural.upper,supported.upper),forearm:swing(natural.forearm,supported.forearm),error:supported.error,shape:railAmount>.25?'rail':support>.3?'rest':'relaxed',grip:railAmount,support,target:wrist};
 }
 const idx=CHAIR_PHASES.findLastIndex(k=>k[0]<=t);
 return {t,phase:CHAIR_PHASES[idx][1],phaseIndex:idx,root,chairX,seatY,deskY,gripY,rail,feet,arms,tilt,drop,sitting,support,grip,seatContact:t>=9.6&&t<16.05,
  head:-tilt*.37-lean*2+rocking*sitting+(style==='exhausted'?21:style==='confident'?-11:style==='nervous'?10:0)*sitting
  +(profile==='mei'?5:profile==='kevin'?-3:0)*chanceToListen,lookY:(style==='nervous'?2.3:style==='exhausted'?2.1:style==='confident'?-1.4:0)*sitting+(style==='nervous'?2.6:profile==='mei'?1.7:1)*ease(6.5,8.2,t)*(1-ease(10,11.9,t)),
  exitTurn:ease(21.5,22.15,t),compression:cushion,turn,width,seatX:chairX+11};
}

// Join a held half-sit or conversation pose even when the author changes the
// emotional direction at the cut. Feet and hands then ease into the new style.
export function sampleChair(args={}){
 const frame=poseAt(args);
 if(args.fromPhase==='away'||!args.fromStyle||args.fromStyle===args.style||args.ms>=620)return frame;
 const old=poseAt({...args,style:args.fromStyle}),w=ease(0,620,args.ms||0);
 for(const key of ['root','drop','tilt','head','lookY','sitting'])frame[key]=mix(old[key],frame[key],w);
 for(const side of ['left','right']){
  const sole=frame.feet[side],previous=old.feet[side];
  if(Math.abs(previous.x-sole.x)>.01){
   // Restage one foot at a time when a new emotional direction changes stance.
   const footWeight=side==='left'?ease(0,292,args.ms||0):ease(310,620,args.ms||0);
   sole.x=mix(previous.x,sole.x,footWeight);
   const swingLift=footWeight>0&&footWeight<1?Math.sin(Math.PI*footWeight)**2*5:0;
   sole.lift=mix(previous.lift,sole.lift,footWeight)+swingLift;
   sole.y=566-sole.lift;
  }
  for(const key of ['upper','forearm'])frame.arms[side][key]=mix(old.arms[side][key],frame.arms[side][key],w);
 }
 return frame;
}
