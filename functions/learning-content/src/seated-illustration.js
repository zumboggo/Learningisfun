// Named landmarks are drawn in the coordinate system of the approved source
// illustration. All distances below scale with the registered jar dimensions.
export const CONTAINER_ACTIONS=['indicate','take','open','sip','set-down'];
export const CONTAINER_DURATIONS={indicate:1900,take:2000,open:2750,sip:3250,'set-down':1500};
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const mix=(a,b,t)=>a+(b-a)*t;
function ease(a,b,t){const x=clamp((t-a)/(b-a));return x*x*(3-2*x);}
function track(t,keys){
 let prior=keys[0];
 for(const next of keys.slice(1)){if(t<=next[0])return mix(prior[1],next[1],ease(prior[0],next[0],t));prior=next;}
 return prior[1];
}
const point=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
function rotated([x,y],a){const r=a*Math.PI/180;return [x*Math.cos(r)-y*Math.sin(r),x*Math.sin(r)+y*Math.cos(r)];}
const offset=(p,k)=>[p[0]+k[0],p[1]+k[1]];
export function containerEnd(action,prior={open:false,held:false}){
 if(action==='indicate')return {...prior};
 return {open:action==='open'||prior.open,held:action!=='set-down'};
}
export function containerError(action,prior){
 if(!CONTAINER_ACTIONS.includes(action))return 'Use a registered container action';
 if(action==='sip'&&!prior.open)return 'Open the container on every path before drinking';
 if(action==='open'&&prior.open)return 'The lid is already off the container';
 if(action==='set-down'&&!prior.held)return 'Grip the container before releasing it';
 if(action==='take'&&prior.held)return 'The character is already holding the container';
 return null;
}
export function illustrationError(rig){
 const d=rig?.drawing;
 if(!d||rig.version!==1||typeof d.expression!=='string'||!d.expression||![d.width,d.height].every(n=>Number.isFinite(n)&&n>0&&n<=4096))return 'Register the seated illustration and its source dimensions';
 const pt=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite);
 const path=x=>typeof x==='string'&&x.length<=4000&&/^[MmLlHhVvCcSsQqTtAaZzEe0-9.,+\s-]+$/.test(x);
 const color=x=>/^#[a-f0-9]{6}$/i.test(x);
 if(![d.pivot,d.mouth].every(pt)||!Number.isFinite(d.mouthWidth)||d.mouthWidth<=0||d.mouthWidth>80)return 'Register the head pivot and mouth';
 if(![d.head,d.torso,d.cutTether].every(path)||!Array.isArray(d.repairs)||d.repairs.length>12||d.repairs.some(p=>!path(p?.path)||!color(p.color)))return 'Use bounded native paths for articulated layers';
 for(const a of [d.near,d.far])if(!a||![a.shoulder,a.elbow,a.wrist].every(pt)||![a.upper,a.lower,a.originalHand].every(path)||![-1,1].includes(a.elbowSign))return 'Register both articulated arms and their joints';
 if(!Array.isArray(d.eyes)||d.eyes.length<1||d.eyes.length>4||d.eyes.some(e=>!pt(e?.at)||!path(e.path)||!Number.isFinite(e.size)||e.size<=0))return 'Register the illustrated eye apertures';
 if(d.restraint!==undefined&&(!Number.isInteger(d.restraint?.bands)||d.restraint.bands<0||d.restraint.bands>5||typeof d.restraint.cord!=='boolean'))return 'Choose a bounded number of restraint bands';
 if(!d.palette||!['skin','skinShadow','nail','ink','cloth','cuff','tether'].every(k=>color(d.palette[k])))return 'Register the drawing palette';
 if(!d.anchors||!['face','upper-body','eye','eyes','hands'].every(k=>Array.isArray(d.anchors[k])&&d.anchors[k].length===4&&d.anchors[k].every(Number.isFinite)&&d.anchors[k][2]>0&&d.anchors[k][3]>0))return 'Register the composition landmarks';
 if(!d.desk||!['left','right','back','front'].every(k=>Number.isFinite(d.desk[k]))||d.desk.left>=d.desk.right||d.desk.back>=d.desk.front||!['wood','rim','shadow'].every(k=>color(d.desk[k])))return 'Register the surface and its finish';
 const c=d.container;
 if(!c||!/^\w[\w-]*$/.test(c.id)||![c.home,c.lidHome,c.nearRest,c.farRest,c.sip].every(pt)||![c.width,c.height].every(n=>Number.isFinite(n)&&n>5&&n<160))return 'Register the container dimensions, surface and mouth targets';
 return null;
}
export function sampleContainer(c,prior={open:false,held:false},action,ms=0){
 const t=action?clamp(ms/CONTAINER_DURATIONS[action]):1;
 const {width:w,height:h,home,lidHome,nearRest,farRest,sip}=c;
 const move=(a,b)=>ease(a,b,t);
 const arc=(a,b,t,h)=>{const pos=point(a,b,t);pos[1]-=Math.sin(Math.PI*t)*h;return pos;};
 const drink=action==='sip'?track(t,[[0,0],[.12,0],[.49,1],[.66,1],[.93,0],[1,0]]):0;
 const tip=action==='sip'?track(t,[[0,0],[.43,0],[.55,39],[.66,39],[.82,0],[1,0]]):0;
 // The near edge of the glass stays registered to the lips throughout the sip.
 const rim=rotated([.36*w,-h],tip),atMouth=[sip[0]-rim[0],sip[1]-rim[1]];
 const jar=arc(home,atMouth,drink,h*.20);
 const open=prior.open||action==='open'&&t>=.58;
 const fitted=offset(jar,rotated([0,-h-1],tip));
 const lid=action==='open'&&!prior.open?arc(fitted,lidHome,move(.51,.86),h*.79):prior.open?lidHome:fitted;
 const lidTilt=action==='open'?track(t,[[0,0],[.51,0],[.62,-8],[.79,-4],[.86,0]]):0;
 const twist=action==='open'?track(t,[[0,0],[.29,0],[.39,-14],[.44,4],[.53,-21],[.70,-9],[.86,0]]):0;
 let grip=prior.held?1:0;
 if(['open','sip','take'].includes(action||''))grip=prior.held?1:move(.08,action==='take'?.75:.27);
 if(action==='set-down')grip=1-move(.15,.66);
 const nearPin=offset(jar,rotated([w*(.27-.55*drink),-h*.44],tip));
 const near=arc(nearRest,nearPin,grip,h*.29);
 const indicating=action==='indicate'?move(.04,.4)*(1-move(.66,.98)):0;
 const indicated=offset(home,[w*.82,-h*.78]);
 const nearPoint=prior.held?0:indicating;
 const pointer=arc(near,indicated,nearPoint,h*.3);
 const lidGrip=action==='open'?move(.08,.34)*(1-move(.86,1)):0;
 const capHand=arc(farRest,offset(lid,rotated([w*.14,-2],lidTilt)),lidGrip,h*.55);
 const farPoint=prior.held?indicating:0,far=arc(capHand,indicated,farPoint,h*.35);
 const handAngle=151+14*grip+drink*105+indicating*8;
 const farAngle=150+lidGrip*(5+twist*.35);
 return {jar,lid,tip,twist,lidTilt,open,grip,indicating,drink,lidGrip,phase:action||'rest',t,
  near:{pin:pointer,angle:handAngle,curl:grip,index:nearPoint},
  far:{pin:far,angle:farAngle,curl:lidGrip,index:farPoint}};
}
// Both sleeve sections rotate as rigid layers about their drawn joint centres.
// The hand target is a point on the object, not a translation of the entire arm.
export function solveIllustratedArm(a,pin,angle,palmLength,shoulderShift=[0,0]){
 const A=offset(a.shoulder,shoulderShift),wrist=offset(pin,rotated([-palmLength,0],angle));
 const len=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
 const ab=len(a.shoulder,a.elbow),bc=len(a.elbow,a.wrist),actual=len(A,wrist),d=clamp(actual,Math.abs(ab-bc)+.001,ab+bc-.001);
 const dx=(wrist[0]-A[0])/(actual||1),dy=(wrist[1]-A[1])/(actual||1);
 const along=(ab*ab+d*d-bc*bc)/(2*d),out=Math.sqrt(Math.max(0,ab*ab-along*along))*a.elbowSign;
 const B=[A[0]+dx*along-dy*out,A[1]+dy*along+dx*out],C=[A[0]+dx*d,A[1]+dy*d];
 const bearing=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI;
 return {A,B,C,pin:offset(C,rotated([palmLength,0],angle)),upper:bearing(A,B)-bearing(a.shoulder,a.elbow),lower:bearing(B,C)-bearing(a.elbow,a.wrist),error:Math.abs(actual-d)};
}
