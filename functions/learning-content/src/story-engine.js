import {ANIMAL_END,animalError} from './animal-motion.js';
import {containerEnd,containerError} from './seated-illustration.js';
import {chairEndPhase,chairRigProfile} from './chair-motion.js';
import {LIGHTING_PRESETS,walkRoute} from './stage-world.js';
import {initialStageObjects,STAGE_CAMERAS,OBJECT_RIGS,nearHand,stageErrors,stageX} from './cinematic-stage.js';
import {SCENE_BEATS,expandSceneBeat} from './scene-beats.js';
import {PROPS,ACTIONS,EMOTIONS,RESTS,TALKS,RESPONSES,CAMERAS,MOVES,EFFECTS,validateRig} from './acting-library.js';
/** Story 1/2: deliberately small, data-only language shared by browser and server. */
export const STORY_VERSION=2;
const id='[a-zA-Z][a-zA-Z0-9_-]*';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const value=s=>s==='true'?true:s==='false'?false:Number(s);
export function compileStory(source,assets={}) {
 const errors=[], nodes=[], variables={}, labels={}; let choice=null;
 const error=(line,message)=>errors.push({line,message});
 const add=(n,line)=>{nodes.push({...n,line});return nodes.at(-1);};
 if(typeof source!=='string'||source.length>150000)return {errors:[{line:1,message:'Script must be at most 150,000 characters.'}]};
 const lines=source.replace(/\r/g,'').split('\n');
 const version=lines[0]?.trim()==='story 2'?2:1;
 if(!['story 1','story 2'].includes(lines[0]?.trim()))error(1,'Begin with story 1 or story 2');
 for(let index=1;index<lines.length;index++){
  const line=index+1,s=lines[index].trim(); if(!s||s.startsWith('#'))continue;let m;
  if(s.startsWith('option ')){
   m=s.match(new RegExp(`^option (${id}) "(.+)" -> (${id})(?: ; (.+))?$`));
   if(!m||!choice){error(line,'Use option id "Text" -> label ; variable += 1 after a choice');continue;}
   const changes=[];for(const raw of (m[4]||'').split(',').filter(Boolean)){const op=raw.trim().match(new RegExp(`^(${id}) (=|\\+=|-=) (true|false|-?\\d+)$`));if(!op)error(line,'Invalid variable update');else changes.push({variable:op[1],op:op[2],value:value(op[3])});}
   choice.options.push({id:m[1],text:m[2],target:m[3],changes,line});continue;
  }
  choice=null;
  if((m=s.match(new RegExp(`^variable (${id}) = (true|false|-?\\d+)(?: range (-?\\d+) (-?\\d+))? (visible|hidden)$`)))){
   if(own(variables,m[1]))error(line,'Duplicate variable');variables[m[1]]={initial:value(m[2]),min:m[3]===undefined?0:Number(m[3]),max:m[4]===undefined?100:Number(m[4]),visible:m[5]==='visible'};
   const v=variables[m[1]];if(typeof v.initial==='number'&&(!m[3]||v.min>v.max||v.initial<v.min||v.initial>v.max))error(line,'Numeric variables require a valid range containing the initial value');continue;
  }
  if((m=s.match(new RegExp(`^label (${id})$`)))){if(own(labels,m[1]))error(line,'Duplicate label');labels[m[1]]=nodes.length;add({type:'label',id:m[1]},line);continue;}
  if((m=s.match(new RegExp(`^scene (${id})$`)))){if(!assets.backgrounds?.[m[1]])error(line,'Unknown background '+m[1]);add({type:'scene',asset:m[1]},line);continue;}
  if(version===2&&(m=s.match(new RegExp(`^show (${id}) (${id}) at (${id})$`)))){
   if(!assets.characters?.[m[1]]||!EMOTIONS.includes(m[2]))error(line,'Use a known character and expression');
   add({type:'show',actor:m[1],expression:m[2],position:m[3],mark:m[3]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^(walk|place|look) (${id}) (at|to) (${id})$`)))){
   if(!assets.characters?.[m[2]]||m[3]!== (m[1]==='walk'?'to':'at'))error(line,'Use walk Actor to mark, place Actor at mark, or look Actor at mark');
   add({type:m[1]==='look'?'lookAt':m[1],actor:m[2],mark:m[4]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^animal (${id}) (${id}) (${id}) (notice|brace|dodge|settle|discard|lift|handle)$`)))){
   add({type:'animal',actor:m[1],animal:m[2],object:m[3],action:m[4]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^container (${id}) (${id}) (indicate|take|open|sip|set-down)$`)))){
   add({type:'container',actor:m[1],object:m[2],action:m[3]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^chair (${id}) (${id}) (cycle|sit|hesitate|lean|stand)(?: (relaxed|confident|nervous|exhausted))?(?: from (left|right))?(?: as (neutral|kevin|mei|hepting))?$`)))){
   add({type:'chair',actor:m[1],object:m[2],action:m[3],style:m[4],side:m[5],profile:m[6]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^object (${id}) (pickup|catch) (${id})(?: (left|right))?$`)))){
   add({type:'object',object:m[1],action:m[2],actor:m[3],hand:m[4]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^object (${id}) (examine|return)$`)))){
   add({type:'object',object:m[1],action:m[2]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^object (${id}) (place|tuck) (${id})$`)))){
   add({type:'object',object:m[1],action:m[2],...(m[2]==='tuck'?{container:m[3]}:{mark:m[3]})},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^object (${id}) slide (${id}) to (${id})$`)))){
   add({type:'object',object:m[1],action:'slide',actor:m[2],mark:m[3]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^object (${id}) operate (${id}) (open|closed)(?: (left|right))?$`)))){
   add({type:'object',object:m[1],action:'operate',actor:m[2],value:m[3],hand:m[4]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^object (${id}) write "([^"]{1,42})"$`)))){
   add({type:'object',object:m[1],action:'write',text:m[2]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^object (${id}) (hold|give|offer|withdraw|put|open|closed|poised|turn)(?: (${id}))?$`)))){
   const [,object,action,target]=m;
   if(['hold','give','offer','put'].includes(action)!==!!target)error(line,'Use hold/give/offer Actor, put mark, or a standalone object state');
   add({type:'object',object,action,...(action==='put'?{mark:target}:target?{actor:target}:{})},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^beat (${id}) (${id}) (${id}) "([^"\\n]+)"$`)))){
   if(!Object.hasOwn(SCENE_BEATS,m[1]))error(line,'Unknown scene beat '+m[1]);
   else if(!assets.characters?.[m[2]]||!assets.characters?.[m[3]])error(line,'Unknown scene beat character');
   else if(m[2]===m[3])error(line,'A scene beat needs two different characters');
   else expandSceneBeat(m[1],m[2],m[3],m[4]).forEach(n=>add(n,line));
   continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^prop (${id}) (${id})$`)))){
   if(!assets.characters?.[m[1]])error(line,'Unknown prop character');
   else if(assets.characters[m[1]].rig?.preset!=='cartoon-v1')error(line,'Props require a polished or hybrid cartoon-v1 rig');
   if(!PROPS.includes(m[2]))error(line,'Unknown prop '+m[2]);
   add({type:'prop',actor:m[1],prop:m[2]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^(express|look|orient) (${id}) (${id})$`)))){
   if(!assets.characters?.[m[2]])error(line,'Unknown actor');
   if(m[1]==='express'&&!EMOTIONS.includes(m[3]))error(line,'Unknown emotion '+m[3]);
   if(m[1]==='orient'&&!['auto','front','three-quarter','profile','rear-three-quarter','back'].includes(m[3]))error(line,'Orientation must be auto/front/three-quarter/profile/rear-three-quarter/back');
   if(m[1]==='look'&&!['auto','front','away','down'].includes(m[3])&&(!assets.characters?.[m[3]]||m[2]===m[3]))error(line,'Look needs another character or auto/front/away/down');
   add({type:m[1],actor:m[2],value:m[3]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^activity (${id}) eat (steady|eager)$`)))){
   if(assets.characters?.[m[1]]?.rig?.preset!=='cartoon-v1')error(line,'Eating requires a cartoon-v1 rig');
   add({type:'activity',actor:m[1],kind:'eat',pace:m[2]},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^activity (${id}) (?:walk (left|right) (slow|steady|brisk)|train (${id}) (steady|tiring)|(pause|resume|stop))$`)))){
   const actor=m[1],kind=m[2]?'walk':m[4]?'train':m[6];
   if(!assets.characters?.[actor])error(line,'Unknown activity character');
   if(['walk','train'].includes(kind)&&assets.characters?.[actor]?.rig?.preset!=='cartoon-v1')error(line,'Activities require a cartoon-v1 rig');
   if(kind==='train'&&(!assets.characters?.[m[4]]||m[4]===actor||assets.characters[m[4]].impact!=='anchored'))error(line,'Training needs a distinct anchored practice target');
   add({type:'activity',actor,kind,...(kind==='walk'?{direction:m[2],pace:m[3]}:kind==='train'?{targetActor:m[4],pace:m[5]}:{})},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^scroll (none|${id})$`)))){
   if(m[1]!=='none'&&!assets.characters?.[m[1]])error(line,'Unknown scrolling actor');
   add({type:'scroll',actor:m[1]==='none'?undefined:m[1]},line);continue;
  }
  // A finite performance accompanies the next readable beat; it adds no saved step.
  if(version===2&&(m=s.match(new RegExp(`^perform (${id}) (${id})(?: (${id}))? repeat ([1-6])(?: (steady|tiring))?$`)))){
   const action=ACTIONS[m[2]];
   if(!action)error(line,'Unknown action '+m[2]);
   if(action?.prop&&assets.characters?.[m[1]]?.rig?.preset!=='cartoon-v1')error(line,'Prop actions require a polished or hybrid cartoon-v1 rig');
   if(!assets.characters?.[m[1]]||m[3]&&!assets.characters?.[m[3]])error(line,'Unknown action character');
   if(action?.paired!==!!m[3]||m[1]===m[3])error(line,'Action needs its distinct paired target, or no target for a solo action');
   add({type:'perform',actor:m[1],action:m[2],targetActor:m[3],repeat:+m[4],pace:m[5]||'steady'},line);continue;
  }
  if(version===2&&(m=s.match(new RegExp(`^act (${id}) (${id})(?: (${id}))? "([^"\\n]+)"$`)))){
   const action=ACTIONS[m[2]];
   if(!action)error(line,'Unknown action '+m[2]);
   if(action?.prop&&assets.characters?.[m[1]]?.rig?.preset!=='cartoon-v1')error(line,'Prop actions require a polished or hybrid cartoon-v1 rig');
   if(!assets.characters?.[m[1]]||m[3]&&!assets.characters?.[m[3]])error(line,'Unknown action character');
   if(action?.paired!==!!m[3])error(line,action?.paired?'This action needs a second character':'This action uses one character');
   if(m[1]===m[3])error(line,'An interaction needs two different characters');
   add({type:'act',actor:m[1],action:m[2],targetActor:m[3],text:m[4]},line);continue;
  }
  if(version===2&&s.startsWith('camera ')){
   const parts=s.split(/\s+/).slice(1),shot=parts.shift();let duration;
   if(parts.at(-1)==='cut'){duration=0;parts.pop();}
   else if(parts.at(-2)==='over'){const raw=parts.pop();parts.pop();duration=Number(raw);if(!/^(?:[0-3](?:\.\d{1,3})?)$/.test(raw)||duration>3)error(line,'Camera duration must be 0–3 seconds');}
   if(!CAMERAS.includes(shot))error(line,'Unknown camera shot');
   const pair=['two','action','shoulder','medium-two'].includes(shot);
   const detail=shot==='detail',negative=shot==='negative';
   const qualified=detail||negative;
   const validArgs=pair||qualified?parts.length===2:parts.length<=1&&
     (!['listener','track','extreme','push','insert','reveal'].includes(shot)||parts.length===1)&&(shot!=='pullback'||!parts.length);
   if(!validArgs)error(line,'Use the actors, object or feature required for this camera shot');
   if(detail&&!['face','eye','eyes','mouth','hands','right-hand','left-hand','jar','lid','desk','upper-body','animal','carrier','near-miss','tin','handle','packing','departure'].includes(parts[1]))error(line,'Choose a supported detail anchor');
   if(negative&&!['left','right'].includes(parts[1]))error(line,'Choose the side to leave open: left or right');
   const targets=pair?parts:parts.slice(0,1);
   if(shot!=='insert'&&targets.some(a=>!assets.characters?.[a])||pair&&parts[0]===parts[1])error(line,'Camera targets must be known distinct characters');
   add({type:'camera',shot,...(shot==='insert'?{object:parts[0]}:{actor:parts[0]}),
    ...(pair?{otherActor:parts[1]}:detail?{anchor:parts[1]}:negative?{space:parts[1]}:{}),
    ...(duration!==undefined?{duration}: {})},line);continue;
  }
  if(version===2&&(m=s.match(/^lighting ([a-z-]+)$/))){
   if(m[1]!=='location'&&!Object.hasOwn(LIGHTING_PRESETS,m[1]))error(line,'Unknown location lighting preset '+m[1]);
   add({type:'lighting',preset:m[1]},line);continue;
  }
  if(version===2&&(m=s.match(/^ambience (none|hall|wind|rain)$/))){add({type:'ambience',preset:m[1]},line);continue;}
  if(version===2&&(m=s.match(/^environment (none|dust|rain)$/))){add({type:'environment',preset:m[1]},line);continue;}
  if(version===2&&(m=s.match(/^sound (swish|straw|thud|clang|step|chime)$/))){add({type:'sound',preset:m[1]},line);continue;}

  if(version===2&&(m=s.match(new RegExp(`^(rest|react) (${id}) (${id})$`)))){if(!assets.characters?.[m[2]])error(line,'Unknown actor');if(!(m[1]==='rest'?RESTS:RESPONSES).includes(m[3]))error(line,'Unknown '+m[1]+' cue '+m[3]);add({type:m[1],actor:m[2],action:m[3]},line);continue;}
  if(version===2&&(m=s.match(new RegExp(String.raw`^(${id}) \[(${id})(?:, *(${id}))?\]: (.+)$`)))){if(!assets.characters?.[m[1]])error(line,'Unknown speaker');if(!EMOTIONS.includes(m[2]))error(line,'Unknown emotion '+m[2]);if(m[3]&&!TALKS.includes(m[3]))error(line,'Unknown talking animation '+m[3]);add({type:'say',actor:m[1],emotion:m[2],gesture:m[3],text:m[4]},line);continue;}
  if((m=s.match(new RegExp(`^show (${id})(?: (${id}))?(?: (far-left|left|center|right|far-right))?$`)))){if(!assets.characters?.[m[1]])error(line,'Unknown character '+m[1]);else if(m[2]&&(version===2?!EMOTIONS.includes(m[2]):!assets.characters[m[1]].expressions?.[m[2]]))error(line,'Unknown expression '+m[2]);add({type:'show',actor:m[1],expression:m[2]||'neutral',position:m[3]||'center'},line);continue;}
  if((m=s.match(new RegExp(`^move (${id}) (${MOVES.join('|')})$`)))){if(!assets.characters?.[m[1]])error(line,'Unknown character');add({type:'move',actor:m[1],action:m[2]},line);continue;}
  if((m=s.match(new RegExp(`^effect (${EFFECTS.join('|')})$`)))){add({type:'effect',action:m[1]},line);continue;}
  if((m=s.match(new RegExp(`^choice (${id})$`)))){choice=add({type:'choice',id:m[1],options:[]},line);continue;}
  if((m=s.match(new RegExp(`^goto (${id})$`)))){add({type:'goto',target:m[1]},line);continue;}
  if((m=s.match(new RegExp(`^if (${id}) (==|!=|>=|<=|>|<) (true|false|-?\\d+) -> (${id}) else (${id})$`)))){add({type:'if',variable:m[1],op:m[2],value:value(m[3]),target:m[4],otherwise:m[5]},line);continue;}
  if((m=s.match(new RegExp(`^chance (${id}) (\\d+) -> (${id}) else (${id})$`)))){if(+m[2]>100)error(line,'Chance must be 0–100');add({type:'chance',id:m[1],percent:+m[2],target:m[3],otherwise:m[4]},line);continue;}
  if(s==='end'){add({type:'end'},line);continue;}
  if((m=s.match(new RegExp(`^(I|${id}): (.+)$`)))){if(m[1]!=='I'&&!assets.characters?.[m[1]])error(line,'Unknown speaker');add({type:'say',actor:m[1],text:m[2]},line);continue;}
  error(line,'Unknown command');
 }
 if(Object.keys(variables).length>4)error(1,'Use at most four variables');
 const sets={};
 for(const [name,bg] of Object.entries(assets?.backgrounds||{})){
  if(bg?.stage===undefined)continue;
  const problems=stageErrors(bg.stage);
  problems.forEach(message=>error(1,name+': '+message));
  if(!problems.length)sets[name]=bg.stage;
 }
 const ids=new Set();for(const n of nodes){if(n.id&&n.type!=='label'){if(ids.has(n.id))error(n.line,'Choice/chance IDs must be unique');ids.add(n.id);}
  if(n.type==='choice'&&(n.options.length<2||n.options.length>6))error(n.line,'A choice needs 2–6 options');
  const options=n.options||[];if(new Set(options.map(o=>o.id)).size!==options.length)error(n.line,'Duplicate option ID');
  for(const target of [n.target,n.otherwise,...options.map(o=>o.target)].filter(Boolean))if(!own(labels,target))error(n.line,'Missing label '+target);
  for(const change of [...options.flatMap(o=>o.changes),...(n.type==='if'?[n]:[])]){const v=variables[change.variable];if(!v)error(n.line,'Unknown variable '+change.variable);else if(typeof v.initial!==typeof change.value||typeof v.initial==='boolean'&&!['=','==','!='].includes(change.op))error(n.line,'Variable type does not match operation');}
 }
 const edges=i=>{const n=nodes[i];return n.type==='end'?[]:n.type==='choice'?n.options.map(o=>labels[o.target]):['if','chance'].includes(n.type)?[labels[n.target],labels[n.otherwise]]:n.type==='goto'?[labels[n.target]]:[i+1];};
 if(!errors.length){const reached=new Set(),active=new Set();const visit=i=>{if(i>=nodes.length){error(lines.length,'A path falls off the script without end');return;}if(active.has(i)){error(nodes[i].line,'Loops are not supported; reconnect branches farther ahead');return;}if(reached.has(i))return;reached.add(i);active.add(i);edges(i).forEach(visit);active.delete(i);};if(nodes.length)visit(0);else error(1,'Add a story');nodes.forEach((n,i)=>{if(!reached.has(i))error(n.line,'Unreachable content');});}
 const staged=n=>['act','perform','prop','express','look','orient','activity','scroll','walk','place','lookAt','object','chair','container','animal'].includes(n.type)||n.type==='camera'&&['two','action','listener',...STAGE_CAMERAS].includes(n.shot);
 if(!errors.length&&nodes.some(n=>staged(n)||n.mark)){
  const incoming=nodes.map(()=>[]);nodes.forEach((_,i)=>edges(i).forEach(j=>incoming[j].push(i)));
  const cache=new Map();
  const after=i=>{if(cache.has(i))return cache.get(i);const parents=incoming[i].map(after);let visible=parents.length?new Map([...parents[0]].filter(([a,pos])=>parents.every(p=>p.get(a)===pos))):new Map();const n=nodes[i];
   for(const p of parents)for(const [key,holder] of p)if((key.startsWith('@object:')||key.startsWith('@state:')||key.startsWith('@chair:')||key.startsWith('@vessel:')||key.startsWith('@carrier:'))&&parents.some(other=>other.get(key)!==holder))visible.set(key,'@uncertain');
   if(staged(n)){for(const a of [n.actor,n.targetActor,n.otherActor,n.type==='look'&&!['auto','front','away','down'].includes(n.value)?n.value:null].filter(Boolean))if(!visible.has(a))error(n.line,'Show '+a+' in a distinct position on every path before this action');}
   const set=sets[visible.get('@background')],obj=set?.objects?.[n.object];
   if(n.mark&&!Object.hasOwn(set?.marks??{},n.mark)&&!(n.type==='lookAt'&&Object.hasOwn(set?.objects??{},n.mark)))error(n.line,'Unknown mark on this path: '+n.mark);
   if(n.object&&!Object.hasOwn(set?.objects??{},n.object))error(n.line,'Unknown object on this path: '+n.object);
   const carrierHeld=(actor)=>actor&&[...visible].some(([k,v])=>k.startsWith('@carrier:')&&v?.startsWith(actor+'/'));
   if(n.type==='show'&&Object.values(set?.objects||{}).some(o=>o.carrier?.animal===n.actor))error(n.line,'The carrier station already stages this animal');
   if(n.type==='show'&&carrierHeld(n.actor))error(n.line,'Move the existing carrier handler with walk');
   if(n.type==='animal'){
    const def=obj?.carrier,key='@carrier:'+n.object,history=visible.get(key);
    const [owner,phase='free']=String(history||'').split('/');
    if(obj?.kind!=='carrier'||!def||def.animal!==n.animal||assets.characters?.[n.animal]?.rig?.preset!=='cat-v1')error(n.line,'Register the companion cat and its carrier station');
    if(assets.characters?.[n.actor]?.rig?.preset!=='cartoon-v1')error(n.line,'Carrier handling requires a cartoon-v1 performer');
    if(visible.get(n.actor)!==(n.action==='handle'?def?.exit:obj?.mark))error(n.line,'Place the handler at the correct packing or exit mark');
    if([...visible].some(([k,v])=>
     k.startsWith('@object:')&&(v===n.actor||v==='@uncertain')||
     (k.startsWith('@chair:')||k.startsWith('@carrier:')&&k!==key)&&v?.startsWith(n.actor+'/')))error(n.line,'Free both hands before handling the animal and carrier');
    if(history==='@uncertain'||owner&&owner!==n.actor)error(n.line,'Keep the same handler and carrier state on every path');
    const invalid=animalError(n.action,phase);if(invalid)error(n.line,invalid);
    visible.set(key,[n.actor,ANIMAL_END[n.action]].join('/'));
   }
   if((n.type==='walk'||n.type==='place'||n.type==='move')&&[...visible].some(([k,v])=>k.startsWith('@carrier:')&&v?.startsWith(n.actor+'/')&&!v.endsWith('/carried')))error(n.line,'Finish packing and lift the carrier before moving its handler');
   if(n.type==='container'){
    const rig=assets.characters?.[n.actor]?.rig, key='@vessel:'+n.object,history=visible.get(key);
    if(obj?.kind!=='jar'||rig?.preset!=='seated-illustration-v1'||rig.drawing?.container?.id!==n.object)error(n.line,'Register the container and its seated performer at this station');
    if(obj?.mark&&visible.get(n.actor)!==obj.mark)error(n.line,'Place the seated performer at the container station');
    if(history==='@uncertain')error(n.line,'Resolve the lid and the grip on every path before this container action');
    const [owner,seal,grip]=String(history||'').split('/');
    if(owner&&owner!==n.actor)error(n.line,'Use the container at its registered performer');
    const prior={open:history?seal==='open':obj?.state==='open',held:grip==='held'};
    const invalid=containerError(n.action,prior);
    if(invalid)error(n.line,invalid);
    const end=containerEnd(n.action,prior);
    visible.set(key,[n.actor,end.open?'open':'closed',end.held?'held':'free'].join('/'));
   }
   if(n.type==='chair'){
    if(carrierHeld(n.actor))error(n.line,'Set the carrier aside before using a seat station');
    const scene=nodes[visible.get('@scene')];
    if(scene&&obj?.furniture){
     scene.chairLayouts??={};
     const earlier=scene.chairLayouts[n.object],layout=n.side||earlier||obj.furniture.side||'left';
     if(earlier&&earlier!==layout)error(n.line,'Start a new scene before reversing the chair and desk layout');
     else scene.chairLayouts[n.object]=layout;
    }
    if(!obj?.furniture||obj.kind!=='chair')error(n.line,'Choose a chair with a seat station and desk targets');
    if(assets.characters?.[n.actor]?.rig?.preset!=='cartoon-v1')error(n.line,'Chair acting requires a cartoon-v1 actor');
    const key='@chair:'+n.object,held=visible.get(key),[who,phase,side]=(held||'').split('/');
    if(held&&(who!==n.actor||held==='@uncertain'))error(n.line,'Free the chair on every path before using it');
    if([...visible].some(([k,v])=>(k.startsWith('@object:')&&(v===n.actor||v==='@uncertain'))||(k.startsWith('@chair:')&&k!==key&&v?.startsWith(n.actor+'/'))))error(n.line,'Free both hands and leave the previous chair first');
    if((['stand','lean'].includes(n.action))!==(phase==='seated'))error(n.line,'Sit before leaning or standing. Stand before starting another sit.');
    if(held&&n.side&&n.side!==side)error(n.line,'Keep the same chair side until the actor leaves');
    const end=chairEndPhase(n.action);
    if(end==='away')visible.delete(key);else visible.set(key,[n.actor,end,n.side||side||obj?.furniture?.side||'left'].join('/'));
   }
   if(n.type==='move'||n.type==='show'||n.type==='walk'||n.type==='place'||n.type==='rest'){
    for(const [k,v] of visible)if(k.startsWith('@chair:')&&v?.startsWith(n.actor+'/'))visible.delete(k);
   }
   if(n.type==='object'&&obj){
    if(carrierHeld(n.actor)||carrierHeld(visible.get('@object:'+n.object)))error(n.line,'Finish the carried interaction before using another prop');
    if(['carrier','door-handle','bin'].includes(obj.kind))error(n.line,'Use the registered animal interaction at this station');
    if(obj.kind==='jar')error(n.line,'Use container commands for a registered jar and lid');
    const key='@object:'+n.object,holder=visible.get(key);
    const rig=OBJECT_RIGS[obj.kind],offerKey='@offer:'+n.object;
    const heldIds=who=>[...visible].filter(([name,id])=>name.startsWith('@object:')&&id===who&&name!==key).map(([name])=>name.slice(8));
    const occupied=who=>heldIds(who).map(id=>set.objects[id]?.kind);
    if(['hold','pickup','give','offer','catch','operate','slide'].includes(n.action)){
     const held=heldIds(n.actor);
     const acquiring=!['operate','slide'].includes(n.action);
     const next=acquiring?[...held,n.object]:held;
     const occupiedHands=new Set(next.map(id=>next.includes(set.objects[id]?.on)?set.objects[id].on:id));
     if(occupiedHands.size>(acquiring?2:1))error(n.line,'Free a hand before this interaction');
    }
    if(['pickup','place','return','slide','examine','tuck'].includes(n.action)&&!obj.surface)error(n.line,'Surface choreography requires a surface anchor on '+n.object);
    if(n.action==='tuck'&&(obj.kind!=='note'||set.objects[n.container]?.kind!=='notebook'||visible.get('@object:'+n.container)|| (visible.get('@state:'+n.container)??set.objects[n.container]?.state)!=='open'))error(n.line,'Tuck a held note into an open notebook on a surface');
    if(n.action==='slide'&&(holder||!(rig.portable||obj.kind==='chair')))error(n.line,'Slide requires an object resting on a surface');
    if(n.action==='operate'&&(obj.kind!=='door'||!set.layers?.some(l=>l.hinge&&l.when.object===n.object)))error(n.line,'Operate requires a hinged door');
    if(['examine','return','place','tuck'].includes(n.action)&&(!holder||!visible.has(holder)))error(n.line,'This action requires a staged holder on every path');
    if(['operate','slide'].includes(n.action)&&assets.characters?.[n.actor]?.rig?.preset!=='cartoon-v1')error(n.line,'Surface contact requires a cartoon-v1 actor');
    if(['hold','give','pickup','catch','put','offer','withdraw','place','return','examine','tuck'].includes(n.action)&&!rig.portable)error(n.line,obj.kind==='door'?'A door stays attached to its mark':'A fixture stays attached to its mark');
    if(['hold','pickup','catch','give','offer'].includes(n.action)){
     if([...visible].some(([k,v])=>k.startsWith('@object:')&&v==='@uncertain'))error(n.line,'Resolve object ownership on every path before this interaction');
     if(assets.characters?.[n.actor]?.rig?.preset!=='cartoon-v1')error(n.line,'Holding an object requires a cartoon-v1 actor');
     if(!['hold','pickup'].includes(n.action)&&(!holder||!visible.has(holder)||holder===n.actor))error(n.line,'A handoff needs a staged holder and a different recipient on every path');
     if(['hold','pickup'].includes(n.action)&&holder)error(n.line,'Put the object down or give it to the new holder');
     if(occupied(n.actor).some(kind=>kind&&OBJECT_RIGS[kind].slot===rig.slot))error(n.line,'Put the other object down first');
     if(n.action==='offer')visible.set(offerKey,n.actor);
     else{visible.set(key,n.actor);visible.delete(offerKey);}
    }else if(n.action==='withdraw'){
     if(!holder||!visible.has(holder)||!visible.has(visible.get(offerKey)))error(n.line,'Withdraw requires a staged holder and an active offer on every path');
     visible.delete(offerKey);
    }else if(['put','return','place','tuck'].includes(n.action)){visible.delete(key);visible.delete(offerKey);}
    else if(n.action==='operate'){visible.set('@state:'+n.object,n.value);}
    else if(n.action==='open'||n.action==='closed'){
     if(obj.kind==='pencil')error(n.line,'A pencil has no open or closed state');
     visible.set('@state:'+n.object,n.action);
    }else if(n.action==='turn'){
     if(!['notebook','book'].includes(obj.kind)||!visible.has(holder)||(visible.get('@state:'+n.object)??obj.state??'closed')!=='open')
      error(n.line,'Turn a page in a held, open book or notebook');
    }else if(n.action==='write'||n.action==='poised'){
     if(obj.kind!=='notebook'||!holder||!visible.has(holder)||!occupied(holder).includes('pencil')||(visible.get('@state:'+n.object)??obj.state??'closed')!=='open')
      error(n.line,'Writing requires a staged actor holding an open notebook and pencil on every path');
    }
   }
   if(n.type==='scroll'&&n.actor&&assets.backgrounds?.[visible.get('@background')]?.loop!=='mirror')error(n.line,'Scrolling requires the current background to declare loop: mirror');
   if(n.type==='ensemble')visible=new Map([...visible].filter(([a])=>a.startsWith('@')||n.actors.includes(a)));
   if(n.type==='scene')visible=new Map([['@background',n.asset],['@scene',i]]);
   if(['walk','place'].includes(n.type))visible.set(n.actor,n.mark);
   if(n.type==='show'||n.type==='move'&&visible.has(n.actor)&&['far-left','left','center','right','far-right'].includes(n.action)){const position=n.position||n.action;for(const [a,p]of visible)if(!a.startsWith('@')&&p===position)visible.delete(a);visible.set(n.actor,position);}
   if(n.type==='move'&&n.action==='exit')visible.delete(n.actor);
   cache.set(i,visible);return visible;};nodes.forEach((_,i)=>after(i));
 }
 return {errors,story:errors.length?undefined:{version,nodes,labels,variables,...(nodes.some(n=>n.type==='chair')?{chairProfiles:Object.fromEntries(Object.entries(assets.characters||{}).map(([id,c])=>[id,chairRigProfile(id,c)]))}:{}),...(Object.keys(sets).length?{sets}: {})}};
}
export function initialStoryState(story,seed=1){return {cursor:0,variables:Object.fromEntries(Object.entries(story.variables).map(([k,v])=>[k,v.initial])),stage:{background:null,actors:{},...(story.version===2?{camera:{shot:'auto'}}:{})},history:[],events:[],seed:seed>>>0,ended:false};}
export function settleStory(story,state){const s=structuredClone(state);s.cues=[];let steps=0;while(!s.ended&&steps++<10000){const n=story.nodes[s.cursor];if(!n)throw Error('Invalid story position');if(['say','choice','act'].includes(n.type)){if(n.type==='act'){const a=s.stage.actors[n.actor],b=s.stage.actors[n.targetActor];if(!a||n.targetActor&&!b)throw Error('Action characters must be on stage');if(ACTIONS[n.action]?.prop){a.prop=ACTIONS[n.action].prop;if(a.activity?.kind==='eat'||a.activity?.kind==='train'&&a.prop!=='sword')delete a.activity;}if(b){const set=story.sets?.[s.stage.background];a.facing=stageX(a,set)<stageX(b,set)?1:-1;b.facing=-a.facing;}}if(story.version===2&&n.type==='say'&&s.stage.actors[n.actor]&&n.emotion)s.stage.actors[n.actor].expression=n.emotion;return s;}
 if(n.type==='end'){s.ended=true;return s;}
 if(['scene','show','move','effect','react','camera','perform','sound'].includes(n.type))s.cues.push(n);
 if(n.type==='scene'){s.stage={background:n.asset,actors:{},...(story.sets?.[n.asset]?{objects:initialStageObjects(story.sets[n.asset])}:{}),...(story.version===2?{camera:{shot:'auto'}}:{})};for(const [id,side] of Object.entries(n.chairLayouts||{}))s.stage.objects[id].chairSide=side;}
 if(n.type==='show'||n.type==='move'&&n.action==='exit'||n.type==='rest'||n.type==='prop'){for(const [id,a] of Object.entries(s.stage.actors))if(id===n.actor||a.activity?.targetActor===n.actor)delete a.activity;}
 if(n.type==='show'){for(const [id,a] of Object.entries(s.stage.actors))if(id!==n.actor&&a.position===n.position){delete s.stage.actors[id];s.cues.push({type:'move',actor:id,action:'exit'});}s.stage.actors[n.actor]={expression:n.expression,position:n.position,facing:1,...(n.mark?{mark:n.mark}:{})};}
 if(n.type==='ensemble')s.stage.actors=Object.fromEntries(Object.entries(s.stage.actors).filter(([id])=>n.actors.includes(id)));
 if(n.type==='face'&&s.stage.actors[n.actor])s.stage.actors[n.actor].facing=n.direction;
 if(n.type==='camera')s.stage.camera={shot:n.shot,actor:n.actor,...(n.anchor?{anchor:n.anchor}:{}),...(n.space?{space:n.space}:{}),...(n.object?{object:n.object}:{}),...(n.otherActor?{otherActor:n.otherActor}:{}),...(n.duration!==undefined?{duration:n.duration}:{})};
 if(n.type==='walk'||n.type==='place'){
  const a=s.stage.actors[n.actor],set=story.sets[s.stage.background];
  const dx=set.marks[n.mark].x-stageX(a,set);
  if(n.type==='walk'){
   let route;
   if(set.navigation&&a.mark){
    const occupied=Object.entries(s.stage.actors).filter(([id])=>id!==n.actor).map(([,other])=>set.marks[other.mark]).filter(Boolean);
    route=walkRoute(set,a.mark,n.mark,occupied,s.stage.objects);
    if(!route.length){
     s.cues.push({...n,type:'blocked-walk',from:a.mark,reason:'no-open-route'});
     s.cursor++;continue;
    }
   }
   s.cues.push({...n,from:a.mark,...(route?{route}:{})});
   if(dx)a.facing=Math.sign(dx);
   delete a.rest;
  }
  delete a.activity;
  a.mark=n.mark;a.position=n.mark;
 }
 if(n.type==='lookAt'){s.stage.actors[n.actor].gazeMark=n.mark;delete s.stage.actors[n.actor].gaze;}
 if(n.type==='animal'){
  const item=s.stage.objects[n.object],prior=item.pet;
  s.stage.actors[n.actor].carrier=n.object;
  item.pet={actor:n.actor,animal:n.animal,phase:ANIMAL_END[n.action],discarded:!!prior?.discarded||n.action==='discard'};
  item.state=['boxed','carried','at-door'].includes(item.pet.phase)?'closed':'open';
  s.cues=s.cues.filter(c=>c.type!=='animal'||c.object!==n.object);
  s.cues.push({...n,from:prior?.phase||'free',wasDiscarded:!!prior?.discarded});
 }
 if(n.type==='container'){
  const item=s.stage.objects[n.object],from={open:item.state==='open',held:!!item.vessel?.held};
  const end=containerEnd(n.action,from);
  item.state=end.open?'open':'closed';item.vessel={actor:n.actor,held:end.held};
  s.cues=s.cues.filter(c=>c.type!=='container'||c.object!==n.object);
  s.cues.push({...n,from});
 }
 if(n.type==='chair'){
  const a=s.stage.actors[n.actor],set=story.sets[s.stage.background],station=set.objects[n.object];
  const prior=a.chair?.object===n.object?a.chair:undefined,fromPhase=prior?.phase||'away';
  const side=n.side||prior?.side||s.stage.objects[n.object].chairSide||station.furniture.side||'left',entry=side==='left'?station.furniture.entryLeft:station.furniture.entryRight;
  const origin=fromPhase==='away'&&a.mark?a.mark:prior?.origin||entry;
  const phase=chairEndPhase(n.action),style=n.style||prior?.style||'relaxed';
  const profile=n.profile||prior?.profile||story.chairProfiles?.[n.actor]||'neutral';
  a.chair={object:n.object,phase,side,style,profile,origin};
  a.position=a.mark=phase==='away'?origin:station.mark;
  a.facing=side==='left'?1:-1;
  delete a.activity; delete a.rest;
  s.stage.objects[n.object].chairSide=side;
  s.cues=s.cues.filter(c=>c.type!=='chair'||c.actor!==n.actor&&c.object!==n.object);
  s.cues.push({...n,...a.chair,fromPhase,fromStyle:prior?.style});
 }
 if(['show','move','place','walk','rest'].includes(n.type)&&s.stage.actors[n.actor]){
  delete s.stage.actors[n.actor].chair;
  s.cues=s.cues.filter(c=>c.type!=='chair'||c.actor!==n.actor);
 }
 if(n.type==='object'){
  const item=s.stage.objects[n.object];
  const set=story.sets[s.stage.background],actors=s.stage.actors;
  const availableHand=(who,other)=>{
   const occupied=Object.entries(s.stage.objects).find(([id,o])=>id!==n.object&&o.holder===who);
   if(occupied)return occupied[1].hand==='left'?'right':'left';
   return other?nearHand(actors[who],other,set):'right';
  };
  const def=set.objects[n.object];
  if(['pickup','return','place','tuck','examine','operate','slide','catch'].includes(n.action)){
   const actor=n.actor??item.holder,a=actors[actor],from=item.holder;
   const fromMark=item.mark,toMark=n.action==='tuck'?s.stage.objects[n.container].mark:n.mark??fromMark;
   const towards=set.marks[n.action==='pickup'||n.action==='operate'?fromMark:toMark];
   const dx=(fromMark===toMark?def.x:towards.x)-stageX(a,set);
   const occupied=new Set(Object.entries(s.stage.objects).filter(([id,o])=>id!==n.object&&o.holder===actor).map(([,o])=>o.hand));
   const prefer=n.hand??(dx*(a.facing||1)<0?'left':'right');
   const free=occupied.has(prefer)?(prefer==='left'?'right':'left'):prefer;
   const hand=['return','place','tuck','examine'].includes(n.action)?item.hand??free:free;
   const socket=item.socket??((stageX(a,set)<def.x?-1:1)*OBJECT_RIGS[def.kind].grip);
   const previousMark=a.mark;
   const stance=['place','return','tuck'].includes(n.action)?toMark:fromMark;
   const src=set.marks[previousMark],dest=set.marks[stance];
   const approach=src&&dest&&Math.hypot((src.x-dest.x)*1.78,src.y-dest.y)>src.scale*28&&['pickup','return','place','tuck','operate','slide'].includes(n.action);
   const finalStance=n.action==='slide'?toMark:approach?stance:previousMark;
   if(finalStance&&finalStance!==previousMark){a.position=a.mark=finalStance;delete a.rest;}
   s.cues.push({...n,actor,from,hand,previousMark,stance:approach?stance:previousMark,finalStance,sourceHand:item.hand,fromMark,toMark,socket,previousState:item.state,fromContainer:item.container});
   if(n.action==='operate')item.state=n.value;
   if(['pickup','catch'].includes(n.action)){item.holder=actor;item.hand=hand;item.socket=socket;delete item.container;delete item.reverseGrip;}
   if(['return','place','slide','tuck'].includes(n.action)){item.mark=toMark;delete item.holder;delete item.hand;delete item.socket;delete item.reverseGrip;delete item.poised;if(n.action==='tuck')item.container=n.container;}
   delete item.offeredTo;
  }
  if(['offer','withdraw','give'].includes(n.action)){
   const from=item.holder,to=n.actor??item.offeredTo;
   const giver=actors[from],receiver=actors[to];
   if(giver&&receiver){
    const giverHand=item.hand??nearHand(giver,receiver,set),receiverHand=availableHand(to,giver);
    s.cues.push({...n,from,to,giverHand,receiverHand,reverseGrip:item.reverseGrip===true,extended:item.offeredTo===to});
    item.hand=n.action==='give'?receiverHand:giverHand;
    if(n.action==='give'){item.reverseGrip=!item.reverseGrip;delete item.socket;}
   }
   if(n.action==='offer')item.offeredTo=to;
   else delete item.offeredTo;
  }
  if(n.action==='hold'){
   const holder=actors[n.actor],other=Object.values(actors).find(a=>a!==holder);
   item.hand=def.on&&s.stage.objects[def.on]?.holder===n.actor?s.stage.objects[def.on].hand:availableHand(n.actor,other);
  }
  if(n.action==='hold'||n.action==='give')item.holder=n.actor;
  else if(n.action==='put'){
   item.mark=n.mark;delete item.container;delete item.socket;delete item.holder;delete item.hand;delete item.reverseGrip;delete item.offeredTo;delete item.poised;
  }else if(n.action==='open'||n.action==='closed'){
   if(def.kind==='note'&&item.holder&&item.state!==n.action)s.cues.push({...n,action:n.action==='open'?'unfold':'fold',actor:item.holder,hand:item.hand});
   item.state=n.action;delete item.poised;
  }
  else if(n.action==='turn'){
   s.cues.push({...n,actor:item.holder,previousInk:item.inscription??''});
   delete item.inscription;
  }else if(n.action==='poised'||n.action==='write'){
   item.poised=true;
   if(n.action==='write'){item.inscription=n.text;s.cues.push({...n,actor:item.holder});}
  }
 }
 if(n.type==='activity'){
  const a=s.stage.actors[n.actor];
  if(n.kind==='stop')delete a.activity;
  else if(n.kind==='pause'||n.kind==='resume'){if(a.activity)a.activity.paused=n.kind==='pause';}
  else{
   // One activity owns each body: starting a new one replaces conflicting work.
   const owners=[n.actor,n.targetActor].filter(Boolean);
   for(const [id,other] of Object.entries(s.stage.actors))if(owners.includes(id)||owners.includes(other.activity?.targetActor))delete other.activity;
   a.activity={kind:n.kind,pace:n.pace,...(n.targetActor?{targetActor:n.targetActor}:{}),...(n.direction?{direction:n.direction}:{}),paused:false};
   a.rest='relaxed';
   if(n.kind==='walk')a.facing=n.direction==='right'?1:-1;
   else if(n.kind==='eat')a.prop='none';
   else{a.prop='sword';const b=s.stage.actors[n.targetActor],set=story.sets?.[s.stage.background];a.facing=stageX(a,set)<stageX(b,set)?1:-1;b.facing=-a.facing;}
  }
 }
 if(n.type==='scroll'){if(n.actor)s.stage.scroll=n.actor;else delete s.stage.scroll;}
 if(n.type==='lighting'){if(n.preset==='location')delete s.stage.lighting;else s.stage.lighting=n.preset;}
 if(n.type==='ambience'||n.type==='environment')s.stage[n.type]=n.preset;
 if(n.type==='express'&&s.stage.actors[n.actor])s.stage.actors[n.actor].expression=n.value;
 if(n.type==='orient'&&s.stage.actors[n.actor])s.stage.actors[n.actor].orientation=n.value;
 if(n.type==='look'&&s.stage.actors[n.actor]){s.stage.actors[n.actor].gaze=n.value;delete s.stage.actors[n.actor].gazeMark;}
 if(n.type==='perform'){
  const a=s.stage.actors[n.actor],b=s.stage.actors[n.targetActor];
  if(ACTIONS[n.action]?.prop){a.prop=ACTIONS[n.action].prop;if(a.activity?.kind==='eat'||a.activity?.kind==='train'&&a.prop!=='sword')delete a.activity;}
  if(b){const set=story.sets?.[s.stage.background];a.facing=stageX(a,set)<stageX(b,set)?1:-1;b.facing=-a.facing;}
 }
 if(n.type==='prop'&&s.stage.actors[n.actor])s.stage.actors[n.actor].prop=n.prop;
 if(n.type==='rest'&&s.stage.actors[n.actor])s.stage.actors[n.actor].rest=n.action;
 if(n.type==='move'){const a=s.stage.actors[n.actor];if(n.action==='exit')delete s.stage.actors[n.actor];else if(a){if(['far-left','left','center','right','far-right'].includes(n.action)){a.position=n.action;delete a.mark;}if(n.action==='turn')a.facing*=-1;}}
 for(const a of Object.values(s.stage.actors))if(a.activity?.targetActor&&!s.stage.actors[a.activity.targetActor])delete a.activity;
 if(n.type==='goto'){s.cursor=story.labels[n.target];continue;}
 if(n.type==='if'){const a=s.variables[n.variable],b=n.value;const yes=n.op==='=='?a===b:n.op==='!='?a!==b:n.op==='>'?a>b:n.op==='<'?a<b:n.op==='>='?a>=b:a<=b;s.cursor=story.labels[yes?n.target:n.otherwise];continue;}
 if(n.type==='chance'){let x=s.seed;for(const c of n.id)x=Math.imul(x^c.charCodeAt(0),16777619)>>>0;const yes=x%100<n.percent;s.events.push({id:n.id,yes});s.cursor=story.labels[yes?n.target:n.otherwise];continue;}
 s.cursor++;}if(steps>=10000)throw Error('Story exceeded step limit');return s;}
export function advanceStory(story,state,option){const s=structuredClone(state),n=story.nodes[s.cursor];if(s.ended)throw Error('Story already ended');if(n.type==='say'||n.type==='act'){if(option!==null)throw Error('Expected dialogue advance');s.history.push({actor:n.type==='act'?'I':n.actor,text:n.text});s.cursor++;}else if(n.type==='choice'){const o=n.options.find(o=>o.id===option);if(!o)throw Error('Invalid choice');for(const c of o.changes){const v=story.variables[c.variable];s.variables[c.variable]=c.op==='='?c.value:c.op==='+='?s.variables[c.variable]+c.value:s.variables[c.variable]-c.value;if(typeof c.value==='number')s.variables[c.variable]=Math.max(v.min,Math.min(v.max,s.variables[c.variable]));}s.history.push({actor:'I',text:o.text,choice:{id:n.id,prompt:s.history.at(-1)?.text||'What do I do?',options:n.options.map(({id,text})=>({id,text})),selected:o.id}});s.cursor=story.labels[o.target];}else throw Error('Settle the story before advancing');return settleStory(story,s);}
export function replayStory(story,steps,seed){if(!Array.isArray(steps)||steps.length>5000)throw Error('Invalid attempt');return steps.reduce((s,step)=>advanceStory(story,s,step),settleStory(story,initialStoryState(story,seed)));}
export function validatePackage(pack,{requireEnglishCornerWriting=false,requireClassroomChinese=true}={}){const errors=[];if(pack?.assessmentMode!==undefined&&!['quiz','none'].includes(pack.assessmentMode))errors.push({line:1,message:'Assessment mode must be quiz or none'});if(pack?.authoring?.historical&&(!Array.isArray(pack.context)||pack.context.length!==2||pack.context.some(p=>typeof p!=='string'||!p.trim())))errors.push({line:1,message:'Historical episodes require two opening context paragraphs'});if(![1,2].includes(pack?.format)||typeof pack.title!=='string'||!pack.title.trim())errors.push({line:1,message:'A title and package format 1 or 2 are required'});if(pack?.profile==='english-corner'&&(pack.writing||requireEnglishCornerWriting)&&(!pack.writing||!Array.isArray(pack.writing.prompts)||pack.writing.prompts.length!==3))errors.push({line:1,message:'English Corner requires exactly three writing questions'});if(pack?.writing&&(!Array.isArray(pack.writing.prompts)||![1,3].includes(pack.writing.prompts.length)||pack.writing.prompts.some(p=>typeof p!=='string'||!p.trim()||p.length>800)||new Set(pack.writing.prompts).size!==pack.writing.prompts.length))errors.push({line:1,message:'Writing requires one legacy prompt or three distinct questions'});const result=compileStory(pack?.script,pack?.assets);errors.push(...result.errors);if(pack?.assessmentMode==='none' ? (!Array.isArray(pack.quiz)||pack.quiz.length!==0) : !Array.isArray(pack?.quiz)||pack.quiz.length!==4||pack.quiz.some(q=>!q.prompt||!Array.isArray(q.options)||q.options.length!==4||q.options.some(o=>typeof o!=='string'||!o.trim())||!Number.isInteger(q.answer)||q.answer<0||q.answer>3||!q.explanation))errors.push({line:1,message:'Add four questions, each with four answers, a correct answer and explanation'});if(result.story&&result.story.version!==pack.format)errors.push({line:1,message:'Package format must match the story header'});for(const [name,c]of Object.entries(pack?.assets?.characters||{})){if(c.rig){const message=validateRig(c.rig);if(message)errors.push({line:1,message:name+': '+message});if(pack.format!==2)errors.push({line:1,message:'Rigged characters require story 2'});}}if(requireClassroomChinese&&pack?.profile==='chinese'&&result.story){
 const lines=pack.chinese?.lines;
 for(const node of Object.values(result.story.nodes)){
 const texts=node.type==='choice'?node.options.map(o=>o.text):['say','act'].includes(node.type)?[node.text]:[];
 for(const text of texts){const line=lines?.[text];if(!line||typeof line.pinyin!=='string'||!line.pinyin.trim()||typeof line.english!=='string'||!line.english.trim()||!Array.isArray(line.interlinear)||!line.interlinear.length||line.interlinear.some(c=>typeof c.chinese!=='string'||typeof c.pinyin!=='string'||typeof c.gloss!=='string')||line.interlinear.map(c=>c.chinese).join('')!==text)errors.push({line:node.line||1,message:'Add Chinese phrase annotations for: '+text});}
 }
 }return {...result,errors};}
export function quizScore(quiz,answers){if(!Array.isArray(answers)||answers.length!==4||answers.some(a=>!Number.isInteger(a)||a<0||a>3))throw Error('Answer all four questions');return answers.reduce((n,a,i)=>n+(a===quiz[i].answer?25:0),0);}
