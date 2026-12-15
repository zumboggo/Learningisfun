// Build a compact discovery result from the selected destination's real inventory.
import {readFile,readdir,stat} from 'node:fs/promises';
import {join} from 'node:path';

const words=value=>String(value||'').toLowerCase().replace(/[-_/]/g,' ').split(/\s+/).filter(Boolean);
export async function findProductionAssets({root,load,query,kind,destination='standalone',limit=8}){
 if(!Number.isInteger(limit)||limit<1||limit>40)throw Error('Choose a limit from 1 to 40.');
 if(!['classroom','standalone','chunky','pebble'].includes(destination))throw Error('Unknown production destination.');
 if(destination==='pebble')return {destination,results:[],fallback:'Use the separate native watch recipe catalogue.'};
 const [acting,facial,drama,stage]=await Promise.all(['acting-library','facial-performance','dramatic-direction','cinematic-stage'].map(load));
 const optional=name=>load(name).catch(e=>{if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;return {};});
 const [world,planner,conversation]=await Promise.all([optional('stage-world'),optional('scene-plan'),optional('conversation-director')]);
 const art=join(root,'public','stories','animated'),entries=[];
 function add(type,id,name,details={}){
  entries.push({kind:type,id,name,version:1,source:'Native Story 2',provenance:'Shared episode runtime library',assetBytes:0,requirements:[],fallback:'Keep the previous readable pose',
   destinations:[destination],...details});
 }
 const folders=await readdir(join(art,'sets'),{withFileTypes:true}).catch(e=>{if(e.code==='ENOENT')return [];throw e;});
 for(const f of folders.filter(f=>f.isDirectory())){
  const source='stories/animated/sets/'+f.name+'/set.json';
  const set=JSON.parse(await readFile(join(root,'public',source),'utf8')),data=set.stage;
  const files=[...new Set([set.src,...(data.layers||[]).map(l=>l.src)])];
  const sizes=await Promise.all([source,...files].map(path=>stat(join(root,'public',path)).then(s=>s.size)));
  add('location',f.name,set.name,{source,provenance:set.provenance||'Destination location pack',assetBytes:sizes.reduce((a,b)=>a+b,0),requirements:Object.keys(data.marks),example:'scene '+f.name,
   terms:[...Object.keys(data.objects||{}),...(data.atmosphere?[data.atmosphere.lighting]:[])]});
  for(const [id,object] of Object.entries(data.objects||{})){
   const fixture=['door','chair','drawer','shelf'].includes(object.kind);
   add(fixture?'furniture':'object',f.name+'/'+id,id,{source,provenance:'Object registered in the '+set.name+' location pack',requirements:[f.name,object.mark],
    constraints:{kind:object.kind,home:object.mark,depth:object.depth,surface:object.surface||null,...(object.furniture?{chairStation:object.furniture}:{})},
    terms:[object.kind,...(object.furniture?['sit','stand','weight','knees','seating','chair cycle','lean']:[]),...(object.surface?['surface','pickup','return','examine','reach']:[])],
    example:object.furniture?'chair ACTOR '+id+' cycle relaxed from left':object.kind==='door'?'object '+id+' open':object.surface?'object '+id+' pickup ACTOR':'look ACTOR at '+id});
  }
 }
 const rigDir=join(art,'rigs');
 const rigs=await readdir(rigDir).catch(e=>{if(e.code==='ENOENT')return [];throw e;});
 for(const file of rigs.filter(n=>n.endsWith('-cartoon.json'))){
  const buf=await readFile(join(rigDir,file)),c=JSON.parse(buf),rig=c.rig||{},id=file.replace('-cartoon.json','');
  const base={version:c.version||1,provenance:c.provenance||'Destination character library',source:'stories/animated/rigs/'+file,assetBytes:buf.length,requirements:[rig.preset||'illustrated'],example:'show '+c.name.split(' ').at(-1).replace(/[^a-z0-9_-]/gi,'')+' neutral at MARK'};
  add('character',id,c.name,{...base,terms:[rig.style,rig.appearance?.outfit,rig.appearance?.age]});
  if(rig.appearance?.outfit)add('outfit',id+'/'+rig.appearance.outfit,c.name+' · '+rig.appearance.outfit,{...base,assetBytes:0,fallback:'Use the approved costume in the character pack'});
  const authored=Object.keys(rig.views||{});
  const hasRear=rig.preset==='cartoon-v1'&&(rig.appearance?.face==='kevin'||['mei','hepting','yeyul','lin','jordan'].includes(id));
  const stagedViews=hasRear?['back','rear-three-quarter']:[];
  add('turnaround',id,c.name+' views',{...base,assetBytes:0,terms:[...authored,...stagedViews],requirements:[id],constraints:{embeddedViews:authored,sharedRearViews:stagedViews,contact:'Keep the working side visible during hand contact'},example:'orient ACTOR three-quarter',fallback:'Use the supported rig angle or the front view'});
 }
 for(const file of rigs.filter(n=>n.endsWith('.json')&&!n.endsWith('-cartoon.json'))){
  const buf=await readFile(join(rigDir,file)),animal=JSON.parse(buf);
  if(animal.rig?.preset==='cat-v1')add('character',file.slice(0,-5),animal.name,{version:animal.version,source:'stories/animated/rigs/'+file,assetBytes:buf.length,provenance:animal.provenance,requirements:['registered carrier and handler'],terms:['cat','animal','orange tabby','Victor'],example:'animal ACTOR CAT carrier notice'});
 }
 for(const [id,p] of Object.entries(facial.PERFORMANCE_PROFILES||{}))add('profile',id,p.label,{source:'facial-performance.js',terms:['character delivery',p.delivery,p.listener],requirements:['articulated character'],example:'rig.performanceProfile = '+JSON.stringify(id)});
 const actors=['staged cartoon-v1 actor'];
 for(const [id,p] of Object.entries(facial.INTENTIONS))add('expression',id,p.label,{terms:[p.category,p.description],requirements:actors,example:facial.actingDirection('ACTOR',id,'subtle'),source:'facial-performance.js'});
 for(const [id,p] of Object.entries(acting.EVERYDAY))add('gesture',id,id.replaceAll('-',' '),{terms:[p.description],requirements:actors,example:acting.everydayCommand('ACTOR',id),source:'acting-library.js'});
 for(const [id,p] of Object.entries(acting.ACTIONS))add(p.paired?'paired interaction':'activity',id,id.replaceAll('-',' '),{requirements:p.paired?[...actors,'staged partner']:actors,example:'perform ACTOR '+id+(p.paired?' PARTNER':'')+' repeat 1 steady',source:'acting-library.js'});
 for(const [id,p] of Object.entries({...drama.DRAMATIC,...planner.CHOREOGRAPHY}))add('dramatic performance',id,p.label||id.replaceAll('-',' '),{requirements:actors,terms:[p.face,p.listener,p.reason],example:JSON.stringify({at:'EXACT LINE',intent:id}),source:Object.hasOwn(planner.CHOREOGRAPHY||{},id)?'scene-plan.js':'dramatic-direction.js'});
 for(const [id,seq] of Object.entries(conversation.CONVERSATION_SEQUENCES||{}))add('conversation sequence',id,id.replaceAll('-',' '),{
  requirements:['visible actor and listener',...(seq.framing==='insert'?['registered set object']:[])],terms:[seq.face,seq.framing,seq.timing,seq.reason],
  example:JSON.stringify({conversation:{beats:[{at:'EXACT VISIBLE LINE',sequence:id,...(seq.framing==='insert'?{object:'OBJECT_ID'}:{})}]}}),
  provenance:'Shared author-time direction library',constraints:{reaction:seq.subject,framing:seq.framing,timing:seq.timing},source:'conversation-director.js',fallback:'Hold the existing composition and record ambiguity in the audit'});
 for(const id of [...new Set([...acting.CAMERAS,...stage.STAGE_CAMERAS])]){
  const targets=['auto','wide','speaker','pullback'].includes(id)?'':['two','action','shoulder','medium-two'].includes(id)?' ACTOR PARTNER':id==='insert'?' OBJECT':id==='detail'?' ACTOR eye':id==='negative'?' ACTOR left':' ACTOR';
  add('camera',id,id.replaceAll('-',' '),{example:'camera '+id+targets+' cut',source:'cinematic-stage.js'});
 }
 for(const id of Object.keys(world.LIGHTING_PRESETS||{}))add('lighting',id,id.replaceAll('-',' '),{source:'stage-world.js',example:'stage.atmosphere.lighting = '+JSON.stringify(id),fallback:'Use the original set illustration'});
 for(const id of world.AMBIENT_RECIPES||[])add('environmental effect',id,id.replaceAll('-',' '),{source:'stage-world.js',example:'stage.atmosphere.ambient[].recipe = '+JSON.stringify(id),fallback:'Hold the environmental artwork still'});
 for(const [id,extras] of Object.entries(world.EXTRA_REHEARSALS||{}))add('background activity',id,extras.map(e=>e.activity).join(' and '),{
  source:'stage-world.js',requirements:['layered set','stage.atmosphere'],terms:['background extras','reading','quiet work'],
  constraints:{backgroundPerformers:extras.length},example:'stage.atmosphere.extras = EXTRA_REHEARSALS.'+id,fallback:'Leave the background still'});
 const terms=words(query);
 const scored=entries.filter(e=>!kind||e.kind===kind).map(e=>{
  const name=words(e.id+' '+e.name).join(' '),extra=words([e.kind,...(e.terms||[]),...e.requirements,e.example].join(' ')).join(' ');
  const rank=terms.reduce((score,w)=>score+(name.includes(w)?5:extra.includes(w)?2:0),0);
  return {e,rank};
 }).filter(({rank})=>!terms.length||rank>0).sort((a,b)=>b.rank-a.rank||a.e.id.localeCompare(b.e.id));
 return {destination,matches:scored.length,results:scored.slice(0,limit).map(({e})=>e)};
}
