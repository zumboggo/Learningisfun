// Isolated animeStudio trial. The hosting reader owns the clock, choices and canonical object state.
import {compileScene,evaluateScene,frameToSVG,SceneSchema,ToonSchema,THIRD_PARTY_NOTICES} from './vendor/core.js';

const NS='http://www.w3.org/2000/svg';
let instance=0;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const side=(a,b,c)=>Math.sign((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))||1;
const color=(s,fallback)=>/^#[\da-f]{6}$/i.test(s)?s:fallback;
const numeric=n=>Number(n.toFixed(4));

function shade(hex,amount){
 const target=amount<0?0:255,t=Math.abs(amount);
 return '#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-t)+target*t).toString(16).padStart(2,'0')).join('');
}

function inkedLine(length,width,paint,ink){
 return `<path d="M0 0H${length}" fill="none" stroke="${ink}" stroke-width="${width+2.5}" stroke-linecap="round"/><path d="M0 0H${length}" fill="none" stroke="${paint}" stroke-width="${width}" stroke-linecap="round"/>`;
}

function armDocument(actor,upper,lower,gripping,bend,fingers,flip){
 const skin=color(actor.skin,'#e6b28c'),shirt=color(actor.shirt,'#ddd4c0'),ink=color(actor.ink,'#433b39');
 const size=actor.scale;
 const draw=(id,bone,art,z)=>({id,type:'rigid',bone,art,space:'bone',z});
 const facing=(actor.hand==='right'?1:-1)*flip;
 const handPaint=path=>`<g transform="scale(${size*facing} ${size})"><path d="${path}" fill="${skin}" stroke="${ink}" stroke-linejoin="round" stroke-width="1.5"/></g>`;
 // Transfer the native hand contours into the hand's non-rotating socket.
 const palm=gripping?'M-8 -5C-6 -9 -3 -9 1 -8L8 -6Q12 -5 11 -2Q11 0 8 0L4 -1Q9 1 8 4Q7 6 5 5Q6 8 4 9Q2 10 0 8Q1 11 -2 11L-7 8Q-12 6 -11 2Z':
  'M-8 -6Q-3 -10 2 -8L7 -4L19 -2Q23 0 19 2L7 2L16 5Q20 7 17 9L6 7L13 10Q15 12 12 13L3 10Q6 15 1 14L-6 10Q-13 7 -10 1Z';
 const finger=gripping?'M-6 -4Q-3 -8 1 -6L8 -3Q11 0 8 2L1 0L-3 3Q-7 3 -6 -4Z':'M-3 -5L6 -4L19 -2Q23 0 19 2L5 2Q0 3 -3 0Z';
 const sleeve=`<g transform="scale(${size}) rotate(-90)"><path d="M-13 -14C-11 -24 8 -25 14 -13Q17 3 12 20Q0 26 -12 20Q-16 3 -13 -14Z" fill="url(#cloth)" stroke="${ink}" stroke-width="2"/><path d="M-12 17Q0 21 12 17" fill="none" stroke="#f5e7d9" stroke-width="2"/></g>`;
 const defs=`<linearGradient id="cloth"><stop stop-color="${shade(shirt,.18)}"/><stop offset=".48" stop-color="${shirt}"/><stop offset="1" stop-color="${shade(shirt,-.18)}"/></linearGradient><linearGradient id="limb" gradientUnits="userSpaceOnUse" x1="0" y1="-9" x2="0" y2="9"><stop stop-color="${shade(skin,.15)}"/><stop offset=".55" stop-color="${skin}"/><stop offset="1" stop-color="${shade(skin,-.16)}"/></linearGradient>`;
 return {format:'toon',version:1,name:actor.id+(fingers?' fingers':' arm'),defs,
  skeleton:[{id:'upper',x:0,y:0,length:upper},{id:'lower',parent:'upper',x:upper,y:0,length:lower},
   {id:'wrist',parent:'lower',x:lower,y:0,length:0,inheritRotation:false}],
  ik:[{id:'reach',bones:['upper','lower'],bend,mix:1}],
  parts:fingers?[draw('fingers','wrist',handPaint(finger),1)]:[
   draw('upper-arm','upper',`<g transform="scale(${size})">${inkedLine(upper/size,17,'url(#limb)',ink)}</g>`,0),
   draw('forearm','lower',`<g transform="scale(${size})">${inkedLine(lower/size,16,'url(#limb)',ink)}<circle cx="0" cy="0" r="8.1" fill="${skin}"/><path d="M3 -4Q16 -4 ${lower/size-8} -3" fill="none" stroke="#fff0d8" opacity=".32" stroke-width="2" stroke-linecap="round"/></g>`,1),
   draw('sleeve','upper',sleeve,2),
   draw('palm','wrist',`<g data-wrist="${actor.role}">${handPaint(palm)}</g>`,3),
  ],
 };
}

function pencilArt(length,scale){
 // One pointer-sized art object whose two ends have explicitly inspectable SVG coordinates.
 const body=2.1*scale,tip=Math.min(length*.18,7*scale),band=length-6*scale;
 return `<g data-anime-pencil="pencil"><path d="M0 0L${tip} ${-body}H${length}V${body}H${tip}Z" fill="#eabd4c" stroke="#65503a" stroke-width="${.9*scale}" stroke-linejoin="round"/><path d="M0 0L${tip} ${-body}V${body}Z" fill="#e7c49d"/><path d="M0 0L${tip*.45} ${-body*.5}V${body*.5}Z" fill="#323238"/><path d="M${band} ${-body}h${3*scale}v${2*body}h${-3*scale}Z" fill="#aab7bb"/><path d="M${band+3*scale} ${-body}H${length}V${body}H${band+3*scale}Z" fill="#cf8380"/><circle data-tip="" cx="0" cy="0" r="0"/><circle data-eraser="" cx="${length}" cy="0" r="0"/></g>`;
}

function plateLibrary(defs,assets){
 const loads=[],plates=new Map(),prefix='anime-exchange-'+ ++instance;
 const reference=plate=>{
  if(!plate)return '';
  if(plates.has(plate))return plates.get(plate);
  if(!/^data:image\/(?:png|webp);base64,/i.test(plate.src))throw Error('Expected an embedded image plate.');
  const key=prefix+'-'+plates.size,image=document.createElementNS(NS,'image');
  for(const attr of ['x','y','width','height'])image.setAttribute(attr,String(plate[attr]));
  loads.push(new Promise((ok,fail)=>{
   image.addEventListener('load',ok,{once:true});
   image.addEventListener('error',()=>fail(Error('Could not load the embedded '+key+' plate.')),{once:true});
  }));
  image.setAttribute('id',key);image.setAttribute('href',plate.src);
  image.setAttribute('preserveAspectRatio','none');defs.append(image);
  const ref=`<use href="#${key}"/>`;plates.set(plate,ref);
  return ref;
 };
 reference(assets.background);reference(assets.foreground);
 for(const actor of assets.actors){reference(actor.body);Object.values(actor.bodies||{}).forEach(reference);Object.values(actor.faces).forEach(reference);}
 return {reference,ready:Promise.all(loads)};
}

function documents(assets,sample,reference){
 const characters={},actors=[],layers=[],script=[];
 const layer=(id,plate,z,opacity=1)=>{if(plate&&opacity>0)layers.push({id,art:reference(plate),z,opacity})};
 layer('room',assets.background,-50);
 sample.actors.forEach((pose,i)=>{
  const actor=assets.actors.find(a=>a.id===pose.id);
  if(!actor)throw Error('Unknown cast member '+pose.id);
  const {shoulder,elbow,wrist}=pose,upper=distance(shoulder,elbow),lower=distance(elbow,wrist);
  const bend=side(shoulder,elbow,wrist),dx=wrist.x-shoulder.x-upper-lower,dy=wrist.y-shoulder.y;
  layer('body'+i,actor.bodies?.[pose.body]||actor.body,-30+i*3);
  const a=actor.faces[pose.faceA],b=actor.faces[pose.faceB];
  if(a===b||!b||pose.faceMix<=0){layer('face'+i,a,-29+i*3);}
  else if(!a||pose.faceMix>=1){layer('face'+i,b,-29+i*3);}
  else {
   // Add the premultiplied plates in an isolated group. Overlapping opaque
   // cheeks stay opaque while a moving hair silhouette dissolves at its edge.
   const mix=pose.faceMix;
   const art=`<g style="isolation:isolate"><g opacity="${1-mix}">${reference(a)}</g><g opacity="${mix}" style="mix-blend-mode:plus-lighter">${reference(b)}</g></g>`;
   layers.push({id:'face'+i,art,z:-29+i*3});
  }
  for(const fingers of [false,true]){
   const id=actor.id+(fingers?'-fingers':'');
   characters[id]=armDocument(actor,upper,lower,pose.grip,bend,fingers,Math.sign(pose.matrix?.[0])||1);
   actors.push({id,character:id,x:shoulder.x,y:shoulder.y,z:(fingers?11:2)+i,footLock:false});
   script.push({at:0,actor:id,action:'set',channel:'ik.reach.x',value:dx},
    {at:0,actor:id,action:'set',channel:'ik.reach.y',value:dy});
  }
 });
 const {tip,eraser}=sample.pencil,length=distance(tip,eraser);
 const angle=Math.atan2(eraser.y-tip.y,eraser.x-tip.x)*180/Math.PI;
 const size=assets.actors.find(a=>a.role==='giver').scale;
 const props=[{id:'pencil',art:pencilArt(length,size),x:tip.x,y:tip.y,rotation:angle,z:10}];
 layer('foreground',assets.foreground,30);
 const scene={format:'toon-scene',version:1,width:assets.width,height:assets.height,fps:60,
  duration:Math.max(1,sample.timeMs/1000+.1),characters:Object.fromEntries(Object.keys(characters).map(id=>[id,id+'.toon.json'])),
  actors,props,layers,script};
 return {scene,characters};
}

/** Portable snapshot documents include the approved drawn body and head in each Toon.
 * This folds the browser atlas references into the file so a separate engine can open it. */
export function exportDocuments(assets,sample){
 const embed=p=>`<image x="${p.x}" y="${p.y}" width="${p.width}" height="${p.height}" href="${p.src}" preserveAspectRatio="none"/>`;
 const docs=documents(assets,sample,embed);
 for(const [index,pose] of sample.actors.entries()){
  const toon=docs.characters[pose.id];
  const layers=docs.scene.layers.filter(l=>l.id==='body'+index||l.id==='face'+index);
  const prefix=`<g transform="translate(${-pose.shoulder.x} ${-pose.shoulder.y})">`;
  toon.skeleton.unshift({id:'plate',x:0,y:0,length:0});
  toon.skeleton.find(b=>b.id==='upper').parent='plate';
  toon.parts.unshift(...layers.map(l=>({id:l.id,bone:'plate',type:'rigid',space:'bone',art:prefix+l.art+'</g>',z:l.z})));
  docs.scene.layers=docs.scene.layers.filter(l=>!layers.includes(l));
 }
 for(const toon of Object.values(docs.characters))ToonSchema.parse(toon);
 SceneSchema.parse(docs.scene);
 // Also resolve every actor, art attachment, channel and IK reference at export.
 compileScene(docs.scene,{characters:docs.characters});
 return docs;
}

function localOrigin(svg,node,x=0,y=0){
 if(!node)return null;
 const root=svg.getScreenCTM(),target=node.getScreenCTM();
 if(!root||!target)return null;
 const point=new DOMPoint(x,y).matrixTransform(root.inverse().multiply(target));
 return {x:point.x,y:point.y};
}

export async function mount(container,assets){
 const root=document.createElementNS(NS,'svg');root.setAttribute('viewBox',`0 0 ${assets.width} ${assets.height}`);
 root.style.cssText='display:block;width:100%;height:100%';root.setAttribute('aria-label','animeStudio pencil exchange');
 const defs=document.createElementNS(NS,'defs'),drawing=document.createElementNS(NS,'g');
 const metadata=document.createElementNS(NS,'metadata');metadata.textContent=THIRD_PARTY_NOTICES;
 root.append(metadata,defs,drawing);container.replaceChildren(root);
 const {reference,ready}=plateLibrary(defs,assets);
 try {await ready;} catch(error){root.remove();throw error;}
 let last=null,validated=false,destroyed=false;
 return {
  draw(sample){
   if(destroyed)throw Error('The animeStudio adapter has been destroyed.');
   const docs=documents(assets,sample,reference);
   if(!validated){
    for(const toon of Object.values(docs.characters))ToonSchema.parse(toon);
    SceneSchema.parse(docs.scene);validated=true;
   }
   const scene=compileScene(docs.scene,{characters:docs.characters});
   const frame=evaluateScene(scene,sample.timeMs/1000);
   drawing.innerHTML=frameToSVG(frame);
   last=sample;
  },
  inspect(){
   const pencil=drawing.querySelector('[data-anime-pencil]'),tip=pencil&&localOrigin(root,pencil);
   const end=pencil?.querySelector('[data-eraser]'),eraser=end&&localOrigin(root,end,end.cx.baseVal.value);
   const errors={};let gripError=null;
   if(last&&tip&&eraser){
    for(const actor of assets.actors){
     const wrist=localOrigin(root,drawing.querySelector('[data-wrist="'+actor.role+'"]'));
     if(!wrist)continue;
     const pose=last.actors.find(p=>p.id===actor.id);
     errors[actor.id]=numeric(distance(wrist,pose.wrist));
     if(!pose.grip)continue;
     const socket=actor.role==='giver'?last.pencil.giverSocket:last.pencil.receiverSocket;
     const axis={x:last.pencil.eraser.x-last.pencil.tip.x,y:last.pencil.eraser.y-last.pencil.tip.y};
     const fraction=((socket.x-last.pencil.tip.x)*axis.x+(socket.y-last.pencil.tip.y)*axis.y)/(axis.x*axis.x+axis.y*axis.y||1);
     const actual={x:tip.x+(eraser.x-tip.x)*fraction,y:tip.y+(eraser.y-tip.y)*fraction};
     gripError=Math.max(gripError??0,distance(wrist,actual));
    }
   }
   return {count:drawing.querySelectorAll('[data-anime-pencil]').length,owner:last?.owner??null,phase:last?.phase??null,
    gripError:gripError===null?null:numeric(gripError),pencilLength:tip&&eraser?numeric(distance(tip,eraser)):null,
    wristErrors:errors,units:'960×540 scene pixels',source:'animeStudio SVG DOM matrices for rendered pencil endpoints and IK wrists; owner and phase from the reader'};
  },
  destroy(){destroyed=true;last=null;root.remove();}
 };
}
