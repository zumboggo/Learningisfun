// The neutral plates register the illustration to each native arm's local axes.
// The host supplies an absolute-time reach target. Each adapter decides how to draw it.
import {solveWrist,activeContactCue} from '../../functions/learning-content/src/contact-motion.js';
import {OBJECT_RIGS} from '../../functions/learning-content/src/cinematic-stage.js';

const lerp=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)});
const place=(m,x,y)=>({x:m[0]*x+m[2]*y+m[4],y:m[1]*x+m[3]*y+m[5]});
function local(m,p){
 const det=m[0]*m[3]-m[1]*m[2],x=p.x-m[4],y=p.y-m[5];
 return {x:(m[3]*x-m[2]*y)/det,y:(m[0]*y-m[1]*x)/det};
}
function pose(actor,frame){
 const keys=actor.keys[frame.step],time=frame.poseTime;
 const a=keys.findLast(k=>k.t<=time)||keys[0],b=keys.find(k=>k.t>time)||a;
 const mix=b===a?0:(time-a.t)/(b.t-a.t);
 const matrix=a.matrix.map((v,i)=>lerp(v,b.matrix[i],mix));
 return {id:actor.id,hand:actor.hand,scale:Math.hypot(matrix[0],matrix[1]),matrix,
  shoulder:place(matrix,actor.hand==='right'?164:76,213),elbow:blend(a.elbow,b.elbow,mix),wrist:blend(a.wrist,b.wrist,mix),
  body:mix<.5?a.body:b.body,faceA:a.face,faceB:b.face,faceMix:mix,grip:frame.owner===actor.id};
}
function reach(actor,worldTarget,weight,carrying){
 const {matrix,hand}=actor;
 const aim=local(matrix,worldTarget);
 const t=blend({x:120+(hand==='right'?52:-52),y:carrying?267:317},aim,weight);
 t.y-=14*Math.sin(Math.PI*weight);
 const {wx,wy,upper}=solveWrist(hand,t);
 const rad=upper*Math.PI/180;
 actor.wrist=place(matrix,wx,wy);
 actor.elbow=place(matrix,(hand==='right'?164:76)-58*Math.sin(rad),213+58*Math.cos(rad));
}
export function sampleRig(frame,assets){
 const actors=assets.actors.map(a=>pose(a,frame)),[giver,receiver]=actors;
 const contact=frame.sample.contact,owner=frame.owner===giver.id?giver:receiver;
 const item=frame.sample.objects.pencil,grip=OBJECT_RIGS.pencil.grip;
 let axis,ownerSocket;
 const cue=activeContactCue(frame.beat.record.cues,frame.beat.record.stage.objects);
 if(contact&&cue){
  const sign=Math.sign(receiver.shoulder.x-giver.shoulder.x)||1;
  const share=giver.scale/(giver.scale+receiver.scale),center=blend(giver.shoulder,receiver.shoulder,share);
  center.y+=30*Math.min(giver.scale,receiver.scale);
  const scale=owner===giver?giver.scale:lerp(receiver.scale,giver.scale,contact.receiver);
  for(const [i,actor] of actors.entries()){
   reach(actor,{x:center.x+sign*(i?1:-1)*grip*scale,y:center.y},i?contact.receiver:contact.giver,owner===actor);
   actor.grip=owner===actor||contact.phase==='shared-contact';
  }
  const orient=cue.reverseGrip?-1:1;
  axis={x:sign*orient*scale,y:0};ownerSocket=(owner===giver?-grip:grip)*orient;
 }else{
  const orient=item.reverseGrip?-1:1,sign=owner.hand==='right'?1:-1;
  axis={x:owner.matrix[0]*sign*orient,y:owner.matrix[1]*sign*orient};
  ownerSocket=-grip*orient;
 }
 const point=x=>({x:owner.wrist.x+axis.x*(x-ownerSocket),y:owner.wrist.y+axis.y*(x-ownerSocket)});
 const other=point(-ownerSocket);
 return {timeMs:frame.timeMs,step:frame.step,phase:frame.phase,owner:frame.owner,actors,
  pencil:{center:point(0),tip:point(33),eraser:point(-32.5),giverSocket:owner===giver?owner.wrist:other,receiverSocket:owner===receiver?owner.wrist:other}};
}
