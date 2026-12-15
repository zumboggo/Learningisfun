// One station clock coordinates the handler, animal, gate, tin and carrier.
// Coordinates use the cartoon rig's native 240 × 600 space, floor at y=578.
export const ANIMAL_DURATIONS={notice:2100,brace:3600,dodge:2650,settle:3000,discard:3100,lift:1600,handle:1350};
export const ANIMAL_END={notice:'alert',brace:'braced',dodge:'startled',settle:'boxed',discard:'carried',lift:'carried',handle:'at-door'};
const bounds={notice:[0,2.1],brace:[2.1,5.7],dodge:[5.7,8.35],settle:[8.35,11.35],discard:[11.35,14.45],lift:[11.35,14.45],handle:[14.45,15.8]};
const endTime={free:0,alert:2.1,braced:5.7,startled:8.35,boxed:11.35,carried:14.45,'at-door':15.8};
const allowed={notice:['free'],brace:['alert'],dodge:['braced'],settle:['startled'],discard:['boxed'],lift:['boxed'],handle:['carried']};
export const carrierReachPoint={x:-17,y:280};
export function animalError(action,phase){return allowed[action]?.includes(phase)?null:'The carrier is '+phase+'; use the preceding animal action before '+action;}
export function catRigError(rig){
 const p=rig?.palette;return rig?.version===1&&p&&['fur','shadow','stripe','cream','ink','eye','nose'].every(k=>/^#[a-f0-9]{6}$/i.test(p[k]||''))?null:'Register the coat, stripe, muzzle and eye colours for the cat rig';
}
export function carrierError(set,o){
 const s=o?.carrier;
 return s&&typeof s.animal==='string'&&/^[A-Za-z][\w-]*$/.test(s.animal)&&set.marks?.[s.exit]&&set.objects?.[s.bin]?.kind==='bin'&&set.objects?.[s.handle]?.kind==='door-handle'&&set.objects[s.bin].mark===o.mark&&set.objects[s.handle].mark===s.exit?null:'Register the animal, packing mark, wastebasket and exit handle for the carrier';
}
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const mix=(a,b,u)=>a+(b-a)*u;
const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u);};
const blend=(a,b,u)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)});
const rad=Math.PI/180;
const rot=(x,y,a)=>({x:x*Math.cos(a*rad)-y*Math.sin(a*rad),y:x*Math.sin(a*rad)+y*Math.cos(a*rad)});
const plus=(p,q)=>({x:p.x+q.x,y:p.y+q.y});
const pt=(x,y)=>({x,y});
const pointKeys=(t,keys)=>{const [x,y]=curve(t,keys);return pt(x,y);};
function curve(t,keys){
 let old=keys[0];
 for(let i=1;i<keys.length;i++){
  const next=keys[i];if(t<=next[0]){const w=ease(old[0],next[0],t);return old.slice(1).map((v,k)=>mix(v,next[k+1],w));}old=next;
 }
 return old.slice(1);
}
const bodyKeys=[// seconds, hip shift, hip drop, torso degrees, head degrees
 [0,0,1,0,0],[.58,-3,6,-1,4],[1.28,4,14,7,9],[2.1,6,22,10,8],[2.75,-3,49,14,10],[3.42,8,118,24,11],[4.2,15,172,31,12],[4.57,8,182,27,11],[5.04,24,171,32,8],[5.7,7,159,26,7],[6.13,15,163,28,4],[6.49,13,166,26,7],[6.75,-4,145,17,-12],[7.1,-22,124,2,-14],[7.64,-13,132,8,-6],[8.35,0,153,19,6],[8.92,6,170,22,9],[9.65,-6,179,8,9],[10.19,-21,179,-14,8],[10.69,-28,164,-22,9],[11.04,-8,120,-13,3],[11.35,-4,92,-7,3],[11.79,-30,146,-25,8],[12.12,-43,161,-27,10],[12.55,-39,117,-19,1],[12.85,-24,135,-20,4],[13.23,-38,165,-28,7],[13.57,-23,137,-16,8],[13.98,-8,70,-6,1],[14.45,-6,3,-2,-2],[15.8,-8,3,-3,-3]];
const catKeys=[// centre of ribcage, pitch, squash; spring and recovery have their own timetables
 [0,200,529,0,0],[.52,200,529,0,0],[1.02,201,532,-2,.18],[1.63,210,538,-5,.5],[2.1,213,540,-6,.64],
 [2.67,217,540,-7,.70],[3.17,223,536,-3,.4],[3.73,219,537,-5,.50],[4.14,218,530,-9,.32],[4.58,224,520,-11,.21],[5.04,210,509,8,.2],[5.46,191,498,-7,.12],[5.7,190,501,-8,.14],
 [6.12,193,502,-4,.14],[6.47,197,508,3,.31],[6.75,198,493,-11,.24],[7.03,213,499,4,.12],[7.4,227,519,8,.22],[7.82,221,529,-1,.25],[8.35,214,522,-3,.18],
 [8.8,207,511,-4,.12],[9.16,175,505,-8,.14],[9.65,137,510,-10,.19],[10.06,102,522,-5,.24],[10.36,79,530,0,.26],[10.77,63,538,4,.44],[11.35,63,538,2,.4]];
const legs=['foreNear','foreFar','hindNear','hindFar'];
const ground={foreNear:169,foreFar:184,hindNear:233,hindFar:251};
const footLift={foreNear:0,foreFar:2,hindNear:2,hindFar:4};
function animalPaws(t,cat,swat){
 const paws={};
 for(const [i,leg] of legs.entries()){
  const fore=i<2,far=i%2===1,initial=ground[leg];
  const local=pt(fore?-31+(far?11:0):32+(far?12:0),far?30:36);
  const loose=plus(pt(cat.x,cat.y),rot(local.x,local.y,cat.tilt));
  const plant=pt(initial,575-footLift[leg]);
  // Each support stays behind as the ribcage moves. Release far/near paws
  // in succession; the far rear paw is the last to leave the ground.
  const release=ease(4.12+i*.13,4.70+i*.13,t);
  let p=blend(plant,loose,release);
  if(t>6&&t<8.5){const squash=ease(7.1,7.65,t)*(1-ease(8.0,8.48,t));p=blend(p,pt(initial+14,575-footLift[leg]),squash);}
  if(fore&&!far)p=plus(p,pt(-62*swat,-45*swat));
  if(t>9){const stepping=Math.sin((t-9)*8+i*1.75)*5*(1-ease(10.4,11,t));p.y-=Math.max(0,stepping);}
  const dx=p.x-cat.x,dy=p.y-cat.y;
  paws[leg]=rot(dx,dy,-cat.tilt);
 }
 return paws;
}
const leftRest=(t)=>pointKeys(t,[[0,75,326],[1.15,87,309],[2.1,105,333],[3.4,126,410],[5.7,148,465],[6.38,161,476],[6.64,117,483],[6.76,110,481],[7.04,89,394],[7.55,92,399],[8.35,123,436],[9.35,127,475],[10.5,87,480],[11.35,83,412],[11.97,31,480],[12.29,25,455],[12.65,-3,416],[12.96,39,414],[13.3,50,445],[14.45,69,326],[15.8,-17,280]]);
const rightRest=(t)=>pointKeys(t,[[0,168,326],[1.21,176,306],[2.1,184,330],[3.4,214,419],[5.7,218,488],[8.35,213,495],[10.3,102,500],[11.35,146,409],[12.4,109,421],[13.24,15,453],[14.45,188,328],[15.8,188,328]]);
function shoulder(side,hip,drop,angle){return plus(pt(120+hip,348+drop),rot(side==='left'?-44:44,-135,angle));}
function handSolve(side,goal,hip,drop,angle){
 const s=shoulder(side,hip,drop,angle),v=rot(goal.x-s.x,goal.y-s.y,-angle);
 const dist=Math.hypot(v.x,v.y),len=clamp(dist,10,124.99),tip=67;
 const pole=side==='left'?1:-1,theta=Math.atan2(v.y,v.x),upper=theta+pole*Math.acos(clamp((58**2+len**2-tip**2)/(116*len),-1,1));
 const ex=58*Math.cos(upper),ey=58*Math.sin(upper),lower=Math.atan2(v.y*len/(dist||1)-ey,v.x*len/(dist||1)-ex);
 const angles={upper:upper/rad-90,forearm:((lower-upper)/rad+540)%360-180};
 return {...angles,gap:Math.max(0,dist-len),actual:plus(s,rot(v.x*len/(dist||1),v.y*len/(dist||1),angle))};
}
export function sampleAnimal({action,phase='free',ms=0,discarded=false}={}){
 const range=bounds[action],t=range?mix(range[0],range[1],clamp(ms/ANIMAL_DURATIONS[action])):endTime[phase]??0;
 const directLift=action==='lift';
 const direct=ease(11.35,13.25,t);
 const body=directLift&&t<13.25?curve(11.35,bodyKeys).map((v,i)=>mix(v,curve(13.25,bodyKeys)[i],direct)):curve(t,bodyKeys);
 let [hip,drop,tilt,head]=body;
 const [x,y,pitch,squash]=curve(t,catKeys),swat=ease(6.44,6.68,t)*(1-ease(6.78,7.15,t));
 const cat={x,y,tilt:pitch,squash,swat,sit:1-ease(.65,1.7,t)+ease(10.48,11.3,t),
  ears:curve(t,[[0,0],[.39,0],[.69,16],[1.04,-16],[1.55,-27],[2.1,-21],[4.5,-32],[5.7,-25],[6.65,-38],[7.65,-22],[9.33,-19],[10.8,-13],[11.35,3]])[0],
  head:curve(t,[[0,8],[.6,8],[.95,-9],[1.55,2],[3.2,-10],[4.4,3],[5.7,-4],[6.47,-12],[6.71,17],[7.15,-13],[8.35,-8],[10.12,3],[10.82,-4],[11.35,1]])[0],
  tail:curve(t,[[0,0],[.85,6],[1.55,-9],[2.1,8],[4.05,25],[4.8,-29],[5.48,21],[6.21,1],[6.75,-30],[7.30,28],[8.35,-5],[9.4,12],[10.47,-18],[11.35,-8]])[0],
  turn:ease(10.03,11.08,t),mouth:ease(6.48,6.69,t)*(1-ease(6.86,7.17,t)),look:ease(.37,.98,t)*(1-ease(10.3,11.3,t))};
 cat.paws=animalPaws(t,cat,swat);
 const gate=ease(10.38,11.12,t),lift=ease(13.25,14.45,t);
 const carrier={x:173*lift,y:-125*lift,gate,lift};
 const handle=plus(pt(15,453),carrier),leftContact=ease(3.25,4.15,t)*(1-ease(6.36,6.64,t))+ease(8.28,8.74,t)*(1-ease(9.64,10.05,t));
 const rightContact=ease(3.32,4.16,t)*(1-ease(10.04,10.44,t));
 const chest=plus(pt(x,y),rot(-27,-8,pitch)),haunch=plus(pt(x,y),rot(27,-4,pitch));
 let left=blend(leftRest(t),chest,leftContact),right=blend(rightRest(t),haunch,rightContact);
 const latch=ease(10.02,10.53,t)*(1-ease(10.94,11.3,t));
 left=blend(left,pt(85,513),latch);
 const tinStart=pt(30,473),throwStart=pt(8,425),tinEnd=pt(-93,525);
 const pick=directLift?0:ease(11.61,12.04,t)*(1-ease(12.5,12.85,t));
 const tinGrasp=blend(tinStart,throwStart,ease(12.02,12.5,t));
 left=blend(left,tinGrasp,pick);
 const flying=ease(12.50,13.04,t),tin=blend(tinGrasp,tinEnd,flying);
 tin.y-=Math.sin(Math.PI*flying)*67;
 if(directLift&&t<13.25){
  left=blend(leftRest(11.35),leftRest(13.25),direct);
  right=blend(rightRest(11.35),handle,direct);
 }
 const lifting=directLift?direct:ease(12.75,13.24,t);
 right=blend(right,handle,lifting);
 const door=ease(14.66,15.62,t);
 left=blend(left,carrierReachPoint,door);
 // When a planted contact needs it, shift the whole pelvis, feet still fixed.
 // Resolve the two hands together rather than stretching an arm to the object.
 const lockLeft=Math.max(leftContact,latch,pick,door),lockRight=Math.max(rightContact,lifting);
 for(let i=0;i<5;i++)for(const [side,g,w] of [['left',left,lockLeft],['right',right,lockRight]]){
  const s=shoulder(side,hip,drop,tilt),dx=g.x-s.x,dy=g.y-s.y,dist=Math.hypot(dx,dy),adjust=w*Math.max(0,dist-123.9)/(dist||1);
  hip=clamp(hip+dx*adjust,-73,75);drop=clamp(drop+dy*adjust,1,203);
 }
 const leftArm=handSolve('left',left,hip,drop,tilt),rightArm=handSolve('right',right,hip,drop,tilt);
 const contained=t>=10.89;
 return {t,hip,drop,tilt,head,leftArm,rightArm,leftContact,rightContact,lockLeft,lockRight,cat,carrier,contained,
  tin:!discarded&&(directLift||t>=14.45&&action!=='discard')?{...plus(tinStart,carrier),spin:0,visible:true}:{...tin,spin:flying*205,visible:!discarded&&t<13.0},tinPicked:t>=12.04,
  door,handle,steady:t>=14.45,low:drop>45,lookY:t<14.25?Math.min(2.7,.5+drop/57):0,
  recoil:swat,lift,gate,picked:t>4.2};
}
