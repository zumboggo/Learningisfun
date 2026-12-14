// Native-rig coordinates, independent of React, viewport size and camera framing.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);};
export const CONTACT_MS={offer:1220,withdraw:760,give:2080,write:1740,turn:850,pickup:2000,place:2000,return:2000,tuck:2150,examine:1850,slide:2400,operate:2100,catch:1570,unfold:1080,fold:940};
export function contactPhase(action,elapsed,extended=false){
 const t=clamp(elapsed/CONTACT_MS[action],0,1);
 if(action==='pickup'){
  return {reach:ease(.06,.39,t)-ease(.49,.93,t),attached:t>=.44,phase:t<.06?'prepare':t<.39?'reach':t<.49?'grip':t<.93?'lift':'held'};
 }
 if(['place','return','tuck'].includes(action)){
  return {reach:ease(.06,.57,t)-ease(.70,.98,t),attached:t<.65,phase:t<.06?'prepare':t<.57?'lower':t<.70?'release':t<.98?'withdraw':'placed'};
 }
 if(action==='slide'||action==='operate'){
  return {reach:ease(.02,.28,t)-ease(.78,.99,t),travel:ease(.32,.76,t),attached:t>=.28&&t<=.78,
   phase:t<.28?'reach':t<.32?'touch':t<.76?(action==='slide'?'slide':'swing'):t<.78?'release':'withdraw'};
 }
 if(action==='examine')return {inspection:ease(.05,.38,t)-ease(.70,.98,t),phase:t<.38?'raise':t<.7?'examine':'lower'};
 if(action==='catch')return {travel:ease(.08,.54,t),reach:ease(.09,.5,t)-ease(.59,.97,t),attached:t>=.54,
  phase:t<.08?'slip':t<.54?'fall':t<.59?'catch':t<.97?'recover':'held'};
 if(action==='unfold'||action==='fold')return {travel:action==='unfold'?ease(.14,.85,t):1-ease(.12,.86,t),phase:t>=1?'settled':action};
 if(action==='turn')return {turn:ease(.05,.93,t),phase:t>=1?'settled':'page-turn'};
 if(action==='write')return {write:ease(.12,.95,t),phase:t>=1?'settled':'writing'};
 if(action==='withdraw'){
  return {giver:1-ease(.02,.67,t),receiver:.83*(1-ease(.23,.93,t)),owner:'giver',phase:t<.23?'pull-back':t<.93?'miss':'settled'};
 }
 const give=action==='give',g=extended?1:ease(.12,.52,t)-.08*(ease(0,.08,t)-ease(.08,.18,t));
 const r=extended?.83+.17*ease(.1,.42,t):(give?1:.83)*ease(.32,give?.58:.95,t);
 const release=extended?.51:.68;
 return {giver:g*(give?1-ease(release,.95,t):1),receiver:r*(give?1-ease(release+.07,1,t):1),
  owner:give&&t>=release?'receiver':'giver',
  phase:give&&t>=1?'settled':give&&t>=release?'release':give&&t>=(extended?.42:.58)?'shared-contact':t<.12&&!extended?'prepare':t<.32&&!extended?'extend':give?'reach':'offer'};
}
// Elbows choose the down/outward branch. Bone lengths match armGeometry exactly.
export function solveWrist(side,target,elbowOut=false){
 const sx=side==='right'?164:76,sy=213,dx=target.x-sx,dy=target.y-sy;
 const length=Math.hypot(dx,dy),d=clamp(length,8,113);
 const along=Math.atan2(dy,dx);
 // Keep the elbow outside the rib cage when the hand folds across the chest.
 const bend=(side==='right'?1:-1)*(elbowOut?-1:1);
 const elbow=along+bend*Math.acos(clamp((58*58+d*d-57*57)/(2*58*d),-1,1));
 const ex=sx+58*Math.cos(elbow),ey=sy+58*Math.sin(elbow);
 const wx=sx+d*Math.cos(along),wy=sy+d*Math.sin(along);
 const lower=Math.atan2(wy-ey,wx-ex);
 return {upper:elbow*180/Math.PI-90,forearm:((lower-elbow)*180/Math.PI+540)%360-180,wx,wy,clamped:length>113.001};
}

// A single readable step may contain several staging commands. A later put,
// scene cut or fresh holder supersedes the earlier animation.
export function activeContactCue(cues,objects){
 return (cues??[]).filter(c=>{
  if(c.type!=='object'||!Object.hasOwn(CONTACT_MS,c.action))return false;
  const o=objects?.[c.object];
  if(!o)return false;
  if(c.action==='fold'||c.action==='unfold')return o.holder===c.actor&&o.state===(c.action==='unfold'?'open':'closed');
  if(['pickup','examine','catch'].includes(c.action))return o.holder===c.actor;
  if(['place','return','slide','tuck'].includes(c.action))return !o.holder&&o.mark===c.toMark;
  if(c.action==='operate')return o.state===c.value;
  if(c.action==='turn')return o.holder===c.actor&&o.state==='open'&&!o.inscription;
  if(c.action==='write')return o.holder===c.actor&&o.poised&&o.inscription===c.text;
  if(c.action==='give')return o.holder===c.to&&!o.offeredTo;
  if(c.action==='withdraw')return o.holder===c.from&&!o.offeredTo;
  return o.holder===c.from&&o.offeredTo===c.to;
 }).at(-1);
}
