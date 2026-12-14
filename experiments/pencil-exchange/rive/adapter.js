// Browser bridge for an unsigned experiment. Rive's low-level canvas factory
// draws these paths; host coordinates supply the joint solution. The separate
// CLI project exercises Rive's bone constraint and returns evaluated wrists.
import license from './LICENSE-runtime.txt?raw';
import RiveCanvas from './vendor/canvas_advanced.mjs';
import wasm64 from './vendor/binary.mjs';

let engine;
function runtime(){
 return engine??=(async()=>{
  const bytes=Uint8Array.from(atob(wasm64),c=>c.charCodeAt(0));
  return RiveCanvas({wasmBinary:bytes,
   locateFile:name=>{if(name.endsWith('.wasm'))return 'data:application/wasm;base64,'+wasm64;throw Error('Unexpected external Rive asset '+name);}});
 })().catch(e=>{engine=undefined;throw e;});
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const color=hex=>(0xff000000|parseInt(hex.replace('#',''),16))>>>0;
const at=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const point=(x,y)=>({x,y});

export async function mount(container,assets){
 const R=await runtime();
 const actors=assets.actors;
 const plates=[assets.background,assets.foreground,...actors.flatMap(a=>[a.body,...Object.values(a.bodies??{}),...Object.values(a.faces)])].filter(Boolean);
 const images=new Map();
 await Promise.all([...new Set(plates.map(p=>p.src))].map(async src=>{
  const img=new Image();img.src=src;await img.decode();images.set(src,img);
 }));
 const canvas=document.createElement('canvas');
 canvas.width=assets.width;canvas.height=assets.height;
 canvas.style.cssText='display:block;width:100%;height:100%;object-fit:contain';
 canvas.dataset.runtimeLicense=license;
 canvas.setAttribute('aria-label','Rive canvas pencil exchange');
 container.append(canvas);
 const ctx=R.makeRenderer(canvas),paints=new Map();
 const paths=[];
 let latest={count:0,source:'submitted Rive draw paths; host IK'};
 const paint=(ink,thickness)=>{
  const key=ink+'/'+thickness;
  if(!paints.has(key)){
   const p=R.renderFactory.makeRenderPaint();p.color(color(ink));
   p.style(thickness?R.RenderPaintStyle.stroke:R.RenderPaintStyle.fill);
   if(thickness){p.thickness(thickness);p.join(R.StrokeJoin.round);p.cap(R.StrokeCap.round);}
   paints.set(key,p);
  }
  return paints.get(key);
 };
 function trace(points,closed,ink,width=0){
  const path=R.renderFactory.makeRenderPath();paths.push(path);path.moveTo(points[0].x,points[0].y);
  for(const p of points.slice(1))path.lineTo(p.x,p.y);
  if(closed)path.close();
  ctx.drawPath(path,paint(ink,width));
 }
 function plate(p,alpha=1){
  if(!p||alpha<=0)return;
  ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(images.get(p.src),p.x,p.y,p.width,p.height);ctx.restore();
 }
 function arm(a,s){
  const {shoulder,elbow,wrist}=s,k=a.scale;
  trace([shoulder,elbow,wrist],false,a.ink,21*k);
  trace([shoulder,elbow,wrist],false,a.skin,17*k);
  const end=at(shoulder,elbow,.34),start=at(shoulder,elbow,-.09);
  trace([start,end],false,a.ink,28*k);trace([start,end],false,a.shirt,24*k);
 }
 function hand(a,s){
  const k=a.scale,side=Math.sign(s.wrist.x-s.shoulder.x)||1;
  const relative=(x,y)=>point(s.wrist.x+x*k*side,s.wrist.y+y*k);
  const outline=s.grip?[[-8,-5],[-5,-8],[0,-8],[10,-5],[11,-2],[9,0],[5,-1],[8,3],[7,5],[4,6],[4,9],[1,10],[-5,8],[-9,5]]:
   [[-8,-6],[-3,-9],[3,-6],[8,-3],[18,-2],[20,0],[18,2],[7,2],[16,5],[17,7],[14,8],[6,6],[12,10],[10,12],[3,9],[-2,12],[-8,7],[-10,2]];
  const vertices=outline.map(([x,y])=>relative(x,y));trace(vertices,true,a.skin);trace(vertices,true,a.ink,1.65*k);
  trace(s.grip?[relative(-4,-4),relative(1,-5),relative(6,-2)]:[relative(-4,-3),relative(1,-3),relative(5,0)],false,a.ink,k);
 }
 function pencil(s){
  const a=s.eraser,b=s.tip,d=distance(a,b),r=Math.max(1.3,d*.042);
  const offset=(t,w)=>{const p=at(a,b,t);return point(p.x-(b.y-a.y)*w*r/d,p.y+(b.x-a.x)*w*r/d);};
  const hull=[offset(0,-1),offset(.84,-1),b,offset(.84,1),offset(0,1)];
  trace(hull,true,'#e9b849');trace(hull,true,'#55463d',Math.max(.6,r*.42));
  trace([offset(0,-.88),offset(.09,-.88),offset(.09,.88),offset(0,.88)],true,'#cf8982');
  trace([offset(.85,-.88),b,offset(.85,.88)],true,'#e1c5a0');
  trace([offset(.95,-.3),b,offset(.95,.3)],true,'#373532');
 }
 return {
  draw(s){
   ctx.clear();plate(assets.background);
   const layers=s.actors.map(r=>[actors.find(a=>a.id===r.id),r]);
   for(const [a,r] of layers){
    plate(a.bodies?.[r.body]??a.body);plate(a.faces[r.faceA]);if(r.faceB!==r.faceA)plate(a.faces[r.faceB],r.faceMix);
    arm(a,r);
   }
   pencil(s.pencil);
   for(const [a,r] of layers)hand(a,r);
   plate(assets.foreground);
   ctx.flush();R.resolveAnimationFrame();
   for(const path of paths.splice(0))path.delete?.();
   const gaps=layers.map(([a,r])=>distance(r.wrist,s.pencil[a.role==='giver'?'giverSocket':'receiverSocket']));
   latest={count:1,owner:s.owner,phase:s.phase,gripError:s.phase==='shared-contact'?Math.max(...gaps):null,
    pencilLength:distance(s.pencil.tip,s.pencil.eraser),wrists:Object.fromEntries(s.actors.map(r=>[r.id,r.wrist])),
    tip:s.pencil.tip,eraser:s.pencil.eraser,source:'submitted Rive draw paths; host IK'};
  },
  inspect(){return structuredClone(latest);},
  destroy(){for(const p of paints.values())p.delete?.();ctx.delete?.();canvas.remove();images.clear();}
 };
}
