// Compile the approved portrait plates and calibration into a real Rive
// authoring project. Only positions of the shoulder and wrist target drive
// IK. The recorded elbow selects bend direction and supplies segment lengths.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const n=v=>Number(v.toFixed(4));
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const radians=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const xml=v=>String(v).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const tag=(type,props={},children='')=>'<'+type+Object.entries(props).map(([k,v])=>' '+k+'="'+xml(v)+'"').join('')+(children?'>'+children+'</'+type+'>':'/>');
const fill=c=>tag('Fill',{},tag('SolidColor',{colorValue:'FF'+c.slice(1)}));
const outline=(ink,width)=>tag('Stroke',{thickness:n(width),cap:'round',join:'round'},tag('SolidColor',{colorValue:'FF'+ink.slice(1)}));
const shape=(name,geom,c,transform={})=>tag('Shape',{name,...transform},geom+fill(c));
const rectangle=(name,w,h,at,c,r=0)=>shape(name,tag('Rectangle',{width:n(w),height:n(h),cornerRadiusTL:n(r),linkCornerRadius:true}),c,at);
const points=(pts,closed=true)=>tag('PointsPath',{isClosed:closed},pts.map(([x,y])=>tag('StraightVertex',{x:n(x),y:n(y),radius:1})).join(''));
const polygon=(name,pts,c,ink=null)=>tag('Shape',{name},points(pts)+fill(c)+(ink?outline(ink,1.7):''));
const crease=(name,pts,ink)=>tag('Shape',{name},points(pts,false)+outline(ink,1.2));
function actorInputs(a,r){
 const cross=(r.wrist.x-r.shoulder.x)*(r.elbow.y-r.shoulder.y)-(r.wrist.y-r.shoulder.y)*(r.elbow.x-r.shoulder.x);
 return {shoulderX:r.shoulder.x,shoulderY:r.shoulder.y,targetX:r.wrist.x,targetY:r.wrist.y,
  upper:d(r.shoulder,r.elbow),lower:d(r.elbow,r.wrist),inverse:cross<0,grip:r.grip?1:0,open:r.grip?0:1,
  handRotation:-radians(r.elbow,r.wrist),handSign:Math.sign(r.wrist.x-r.shoulder.x)||1,
  ...Object.fromEntries(Object.keys(a.bodies??{}).map((key,i)=>['body'+i,r.body===key?1:0])),
  ...Object.fromEntries(Object.keys(a.faces).map((key,i)=>['face'+i,key===r.faceA?1:0])),
  ...Object.fromEntries(Object.keys(a.faces).map((key,i)=>['overlay'+i,key===r.faceB&&r.faceB!==r.faceA?r.faceMix:0]))};
}
export function valuesFor(assets,s){
 const values={};
 for(const [i,a] of assets.actors.entries()){
  const r=s.actors.find(v=>v.id===a.id);
  for(const [k,v] of Object.entries(actorInputs(a,r)))values['a'+i+k]=v;
 }
 const p=s.pencil,along=key=>((p[key].x-p.eraser.x)*(p.tip.x-p.eraser.x)+(p[key].y-p.eraser.y)*(p.tip.y-p.eraser.y))/d(p.eraser,p.tip)**2*64;
 Object.assign(values,{giverGrip:along('giverSocket'),receiverGrip:along('receiverSocket'),penX:p.eraser.x,penY:p.eraser.y,penAngle:radians(p.eraser,p.tip),penScale:d(p.eraser,p.tip)/64});
 return values;
}
export async function authorProject(assets,first,out){
 await mkdir(out,{recursive:true});
 const vars=valuesFor(assets,first),props=[],defaults=[],images=[],cache=new Map();let serial=100;
 const id=()=>'0:'+serial++,ids=new Map();
 function prop(name,key){
  if(!ids.has(name)){
   const value=vars[name]??0,field=id(),boolean=typeof value==='boolean';
   props.push(tag('ViewModelProperty'+(boolean?'Boolean':'Number'),{name,id:field}));
   defaults.push(tag('ViewModelInstance'+(boolean?'Boolean':'Number'),{viewModelPropertyId:field,propertyValue:boolean?value:n(value)}));ids.set(name,field);
  }
  return tag('DataBindContext',{sourcePathIds:'0:3-'+ids.get(name),propertyKey:key,...(name.endsWith('ReadX')||name.endsWith('ReadY')?{direction:true}:{})});
 }
 async function plate(p,key,opacity=''){
  if(!p)return '';
  const match=/^data:image\/png;base64,([\s\S]+)$/.exec(p.src);if(!match)throw Error('Expected PNG calibration plate '+key);
  const bytes=Buffer.from(match[1],'base64'),filename=key+'.png';
  let image=cache.get(p.src);
  if(!image){image=id();cache.set(p.src,image);await writeFile(join(out,filename),bytes);images.push(tag('ImageAsset',{name:key,file:filename,id:image}));}
  return tag('Image',{name:key,assetId:image,x:n(p.x),y:n(p.y),originX:0,originY:0,scaleX:n(p.width/bytes.readUInt32BE(16)),scaleY:n(p.height/bytes.readUInt32BE(20))},opacity?prop(opacity,18):'');
 }
 const armNodes=[],portraits=[];
 for(const [i,a] of assets.actors.entries()){
  const name='a'+i,get=(key,property)=>prop(name+key,property),r=first.actors.find(v=>v.id===a.id),v=actorInputs(a,r),k=a.scale;
  const goal=id(),cast=xml(a.id);
  const fingers=polygon('Closed grip',[[0,-8],[7,-6],[9,-3],[8,0],[4,-1],[8,3],[6,6],[3,8],[-3,9],[-8,6],[-9,-2]],a.skin,a.ink);
  const open=polygon('Waiting fingers',[[-8,-6],[-3,-8],[4,-5],[18,-2],[20,1],[7,2],[16,5],[16,8],[6,6],[11,11],[8,12],[0,9],[-7,7]],a.skin,a.ink);
  const offset=tag('Node',{name:cast+' solved wrist',x:n(v.lower)},get('lower',13)+get('wristReadX',808)+get('wristReadY',809)+get('handRotation',15)+get('handSign',16)+
   tag('Node',{name:'Grip silhouette',scaleX:k,scaleY:k},get('grip',18)+crease('Thumb crease',[[-5,-3],[-2,-5],[1,-5],[6,-2]],a.ink)+crease('Finger crease',[[1,2],[4,4]],a.ink)+fingers)+
   tag('Node',{name:'Waiting silhouette',scaleX:k,scaleY:k},get('open',18)+crease('Palm crease',[[-4,-3],[0,-3],[5,0]],a.ink)+open));
  const limb=(label,length,width,c)=>rectangle(label,length+width,width,{x:n(length/2)},c,width/2);
  const lower=tag('Bone',{name:cast+' forearm',length:n(v.lower)},get('lower',89)+
   tag('IKConstraint',{targetId:goal,parentBoneCount:1,invertDirection:v.inverse,name:'Two-bone wrist IK'},get('inverse',174))+
   offset+limb('Forearm',v.lower,16*k,a.skin)+limb('Forearm contour',v.lower,19*k,a.ink));
  const upper=tag('RootBone',{name:cast+' upper arm',x:n(v.shoulderX),y:n(v.shoulderY),length:n(v.upper)},get('shoulderX',90)+get('shoulderY',91)+get('upper',89)+lower+
   limb('Sleeve',v.upper*.32,24*k,a.shirt)+limb('Sleeve seam',v.upper*.32,27*k,a.ink)+limb('Upper arm',v.upper,16*k,a.skin)+limb('Upper arm contour',v.upper,19*k,a.ink));
  armNodes.push(upper,tag('Node',{name:cast+' wrist target',x:n(v.targetX),y:n(v.targetY),id:goal},get('targetX',13)+get('targetY',14)));
  for(const kind of ['overlay','face'])for(const [j,p] of Object.values(a.faces).entries())portraits.push(await plate(p,name+kind+j,name+kind+j));
  if(a.bodies&&Object.keys(a.bodies).length){
   for(const [j,p] of Object.values(a.bodies).entries())portraits.push(await plate(p,name+'body'+j,name+'body'+j));
  }else portraits.push(await plate(a.body,name+'body'));
 }
 const pencil=tag('Node',{name:'Single pencil'},prop('penX',13)+prop('penY',14)+prop('penAngle',15)+prop('penScale',16)+prop('penScale',17)+
  ['giver','receiver','tip','eraser'].map(key=>tag('Node',{name:key+' pencil socket',x:key==='tip'?64:0},
   (key==='giver'||key==='receiver'?prop(key+'Grip',13):'')+prop(key+'ReadX',808)+prop(key+'ReadY',809))).join('')+
  polygon('Graphite',[[60,-1.2],[64,0],[60,1.2]],'#34312e')+polygon('Wood',[[53,-2.65],[64,0],[53,2.65]],'#dfc398')+
  rectangle('Ferrule',5,5.4,{x:7.5},'#abb8b6')+rectangle('Eraser',5,5.4,{x:2.5},'#d68c85')+rectangle('Painted shaft',54,5.4,{x:27},'#edb848'));
 const machine=tag('StateMachine',{id:'0:7',name:'Exchange'},tag('StateMachineLayer',{name:'Host data'},tag('EntryState',{},tag('StateTransition',{stateToId:'0:8'}))+tag('AnimationState',{id:'0:8',animationId:'0:9'})+tag('AnyState')+tag('ExitState')));
 const art=tag('Artboard',{name:'Pencil exchange',id:'0:2',width:assets.width,height:assets.height,defaultStateMachineId:'0:7',viewModelId:'0:3',viewModelInstanceId:'0:4'},
  await plate(assets.foreground,'foreground')+armNodes.join('')+pencil+portraits.join('')+await plate(assets.background,'room')+machine+tag('LinearAnimation',{name:'Host clock',duration:1,id:'0:9'}));
 const model=tag('ViewModel',{name:'Exchange',id:'0:3',defaultInstanceId:'0:4'},props.join('')+tag('ViewModelInstance',{name:'Calibration',id:'0:4',exports:true},defaults.join('')));
 await writeFile(join(out,'scene.rml'),tag('Rive',{version:1,kind:'fragment'},[art,model,...images].join('\n')).replaceAll('><','>\n<')+'\n');
 await writeFile(join(out,'rive.yaml'),'name: PencilExchange\n');
}
export function capture(cli,out,assets,s,png){
 const flags=Object.entries(valuesFor(assets,s)).map(([k,v])=>'--data='+k+'='+(typeof v==='number'?n(v):v));
 const result=execFileSync(cli,[out,...flags,'--advance=2','--screenshot='+png,'--data-dump='+png+'.json'],{encoding:'utf8'});
 return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [assetsFile,samplesFile,out,cli,mode='timeline']=process.argv.slice(2);
 if(!out)throw Error('Use author-project.mjs ASSETS.json SAMPLES.json OUTPUT_DIRECTORY [pinned-rive-executable]');
 const assets=JSON.parse(await readFile(assetsFile)),samples=JSON.parse(await readFile(samplesFile));
 await authorProject(assets,samples[0],out);
 if(mode==='timeline'){
  const frames=new Map(samples.map(s=>[Math.round(s.timeMs*30/1000),Object.fromEntries(Object.entries(valuesFor(assets,s)).map(([k,v])=>[k,typeof v==='number'?n(v):v]))]));
  const data=join(out,'controls.json');await writeFile(data,JSON.stringify([...frames].map(([frame,values])=>({frame,values}))));
  execFileSync('python3',[fileURLToPath(new URL('./timeline.py',import.meta.url)),join(out,'scene.rml'),data]);
 }
 if(cli){
  execFileSync(cli,[out,'--verify'],{stdio:'inherit'});
  const captures=resolve(out+'-captures');await mkdir(captures,{recursive:true});
  const times=[0,3600,5200,6400,15300,16300,16700,19000];
  for(const t of times){
   const png=resolve(captures,'frame-'+t+'.png'),s=samples.reduce((a,b)=>Math.abs(a.timeMs-t)<=Math.abs(b.timeMs-t)?a:b);
   if(mode==='timeline')execFileSync(cli,[out,'--advance='+(Math.round(t*60/1000)+(t?1:0)),'--screenshot='+png,'--data-dump='+png+'.json'],{stdio:'inherit'});
   else console.log(capture(cli,out,assets,s,png));
  }
 }
}
