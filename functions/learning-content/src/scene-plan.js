// Authoring only. Materialise each decision as ordinary, editable Story 2 source.
import {compileStory,initialStoryState,settleStory,advanceStory} from './story-engine.js';
import {actingDirection,INTENTIONS} from './facial-performance.js';
import {dramaticDirections,DRAMATIC} from './dramatic-direction.js';

export const CHOREOGRAPHY={
 'unexpected-entry':{face:'sudden-realization',listener:'lean-in',shot:'two',reason:'Keep the arrival and the interrupted task in one frame.'},
 'conceal':{face:'feign-innocence',listener:'polite-disbelief',gaze:'object',reason:'Look at the evidence before trying to look innocent.'},
 'notice':{face:'sudden-realization',listener:'deadpan',gaze:'object',shot:'medium',reason:'Stay with the person who first registers the evidence.'},
 'reluctant-share':{face:'reluctant-agreement',listener:'lean-in',gaze:'partner',shot:'two',reason:'Both hands need to stay inside the frame.'},
 'yield':{face:'embarrassed-pride',listener:'polite-disbelief',gaze:'partner',shot:'two',reason:'Keep the geography of the two offers visible.'},
 'interruption':{face:'try-to-interrupt',listener:'deadpan',reason:'The listener starts to answer, then holds back.'},
 'discover':{face:'sudden-realization',gaze:'object',shot:'medium',reason:'Follow the change of attention to the object.'},
 'admission':{face:'recover-composure',listener:'lean-in',gaze:'down',reason:'Let the admission land before the listener answers.'},
 'apology':{face:'recover-composure',listener:'quiet-disappointment',gaze:'partner',reason:'Hold long enough to see the other person take it in.'},
 'acceptance':{face:'reluctant-agreement',listener:'recover-composure',gaze:'partner',reason:'Resolve the exchange in a held pose.'},
 'shared-glance':{face:'suppress-laugh',listener:'suppress-laugh',gaze:'partner',shot:'two',reason:'End on the look the two actors exchange.'},
 'wait':{face:'deadpan',listener:'lean-in',reason:'Hold the existing shot through the silence.'},
};
// The second authoring pass is opt-in. Previously published plans keep their exact cues.
const physicalAct=/\b(?:I|she|he|they) (?:pick(?:s)? up|lift(?:s)?|open(?:s)?|clos(?:e|es))\b|(?:我|她|他)(?:轻轻|慢慢)?(?:把|拿起|打开|合上|放回)/i;
const actions=[
 ['pickup',/\bpick(?:s)? up\b|\blift(?:s)?\b|拿起|拿了起来|捡起|拾起/i],
 ['open',/\bopens?\b|打开|翻开/i],['close',/\bcloses?\b|合上|关上/i],['return',/\bputs? .+ back\b|放回/i]
];
const objectWords={book:/\bbook\b|(?:那|一|这)本书|把书|书本/i,notebook:/\bnotebook\b|笔记本|本子/i,
 note:/\b(?:note|slip|folded paper)\b|纸条|字条|便条/i,pencil:/\bpencil\b|铅笔/i,door:/\bdoor\b|门把|门/i};
const readingRecipes={
 'avoid-attention':{face:'feign-innocence',gaze:'down',reason:'A lowered gaze keeps the attempted escape small.'},
 'mistake':{face:'instant-regret',gaze:'object',shot:'medium',reason:'Hold the discovery on the face that registers it.'},
 'pretend-understanding':{face:'pretend-understanding',listener:'polite-disbelief',gaze:'partner',reason:'Let the listener notice the performance.'},
 'stay-calm':{face:'recover-composure',reason:'Let the actor collect themself before the next line.'},
 'quiet-help':{face:'nervous-smile',listener:'lean-in',reason:'Keep the small offer and its recipient visible.'},
 'wait-for-answer':{face:'deadpan',gaze:'partner',reason:'Stay in the current frame while the listener waits.'},
 'hide-excitement':{face:'suppress-laugh',reason:'Hold back the smile until the next beat.'},
 'reconsider':{face:'reluctant-agreement',listener:'lean-in',reason:'Let the change of mind unfold before the reply.'},
 'suspect':{face:'growing-suspicion',gaze:'partner',reason:'The listener studies the speaker before answering.'},
 'belief':{face:'sudden-realization',reason:'The new evidence is visible in the listener’s eyes.'},
 'shared-response':{face:'recover-composure',listener:'lean-in',gaze:'partner',reason:'The answer is also an offer. Give both faces room when the geography allows it.'}
};
const meaning=[
 ['mistake',/\b(?:my mistake|made a mistake|got it wrong|the wrong (?:name|page|number)|mixed (?:it|them) up)\b|弄错|搞错|看错|写反|记错/i,8],
 ['pretend-understanding',/pretend(?:s|ed)? to understand|nod(?:s|ded)? as (?:if|though)|假装(?:听懂|明白)|装懂/i,6],
 ['avoid-attention',/hop(?:e|ing) (?:nobody|no one) (?:sees|notices)|slip(?:s)? out|悄悄(?:走|溜)|别让.+看见/i,4],
 ['stay-calm',/steady (?:my|his|her) breathing|keep (?:my|her|his) voice steady|让自己冷静|装作没事/i,5],
 ['quiet-help',/left (?:it|this) .{0,18}for you|saved .{0,15}(?:for you|your place)|给你留|替你(?:留|占)|给她留的/i,6],
 ['wait-for-answer',/can wait|waiting for .{0,20}apolog|等[他她]道歉|等.*开口|停在半空/i,4],
 ['hide-excitement',/trying not to grin|hold back a grin|忍住笑|藏不住.{0,4}高兴/i,4],
 ['reconsider',/changed (?:my|her|his) mind|on second thought|又想了想|改主意/i,6],
 ['suspect',/something doesn.t add up|doesn.t sound right|不太对劲|有点可疑/i,6],
 ['belief',/you were right|telling the truth|原来.{0,10}(没骗|是真的)|你说得对/i,7],
 ['admission',/afraid to|scared to|never (?:told|asked)|couldn.t (?:tell|ask|go)|don.t know (?:if|what happens)|我不敢|没敢|一直没说/i,7],
 ['discover',/原来|竟然|才明白|turns out|only then .{0,10}underst/i,7],
 ['shared-response',/^\s*(?:neither (?:do|can|have|did) I|so (?:do|did|am|have) I|me too|we can .+ together|I.ll (?:come|go|stay) with you)\b|^(?:我也|咱们一起|我陪你)/i,4]
];
function interpret(n){
 const match=meaning.find(([,re])=>re.test(n.text));
 if(match)return match;
 // A name for an activity, an object cover and a polite promise to wait carry
 // different meanings from a confession, an attempt to hide, or an interruption.
 if(/\bkeep it (?:here|there|on|under|in)\b|\bI took (?:attendance|notes|part|care|a (?:bus|walk|seat|look))\b|\b(?:the|its|book.s) cover\b|\b(?:can|could|will) wait\b/i.test(n.text))return;
 return patterns.find(([,re])=>re.test(n.text));
}
function narratedAction(n,set,lead,available){
 if(n.actor!=='I'||!physicalAct.test(n.text)||/[“「『"]/.test(n.text))return;
 for(const clause of n.text.split(/[。；，,.!！?？]/)){
  if(/(?:didn.t|doesn.t|couldn.t|不|没|想|要|想要|try to|tries to|want to)/i.test(clause))continue;
  const action=actions.find(([,re])=>re.test(clause))?.[0];if(!action)continue;
  const matches=Object.entries(set?.objects||{}).filter(([id,obj])=>objectWords[obj.kind]?.test(clause)||clause.toLowerCase().includes(id.toLowerCase()));
  if(matches.length!==1)continue;
  const first=/^\s*(?:I\b|我)/i.test(clause),third=/^\s*(?:she\b|he\b|她|他)/i.test(clause);
  const actor=first?lead:third&&available.length===2?available.find(id=>id!==lead):undefined;
  if(actor)return {actor,action,object:matches[0][0]};
 }
}
function separateOpening(set,actors,lead,partner){
 const a=actors[lead],b=actors[partner],mark=set?.marks?.[a?.mark],other=set?.marks?.[b?.mark];
 if(!mark||!other||b.rest||b.activity||Math.abs(mark.x-other.x)>6||Math.abs(mark.y-other.y)>12)return;
 const alternatives=Object.entries(set.marks).filter(([id,m])=>id!==a.mark&&m.scale>=.55&&m.y>=66&&m.y<=94&&Math.abs(m.x-mark.x)>=15&&Math.abs(m.x-mark.x)<=40);
 const distance=([,m])=>Math.abs(Math.abs(m.x-mark.x)-24)+Math.abs(m.y-mark.y);
 alternatives.sort((a,b)=>distance(a)-distance(b));return alternatives[0]?.[0];
}
// Literal evidence is deliberately conservative. An event with an explicit intent wins.
const patterns=[
 ['apology',/\b(sorry|forgive|apologi[sz]e|my fault)\b|对不起|抱歉/i,8],
 ['admission',/\b(actually|truth is|i lied|i hid|i didn.t (finish|write)|i was wrong|it was me|i tore|i took|i wrote it (twice|three|four|five|six|seven) times)\b|其实|是我/i,9],
 ['discover',/\b(found|missing|noticed|there it is|caught|your (name|handwriting)|my (name|handwriting)|slip(s|ped)?|catch it)\b|发现|原来/i,7],
 ['conceal',/\b(hid(e|ing)?|nothing|cover(ed)?|don.t look|private)\b|别看|藏/i,4],
 ['yield',/\b(after you|go first|you first|be my guest)\b|您先|你先/i,3],
 ['reluctant-share',/\b(take it|have it|here you go|keep it)\b|拿去/i,5],
 ['acceptance',/\b(thank(s| you)|i understand|all right|together)\b|谢谢|一起/i,3],
 ['unexpected-entry',/\b(you.re early|what are you doing here|didn.t hear you|just walked in)\b|你怎么来了/i,4],
 ['interruption',/\b(wait|hang on|hold on|excuse me)\b|等一下/i,3],
 ['notice',/\b(whose|is that|what.s that|isn.t that|is that why)\b|那是什么/i,6]
];
const staging=/^(?:camera|walk|look|react|express|orient|rest|object|place|perform|activity|environment|show|hide|layer|lighting|scenery|furniture)\s|^# (?:acting|gesture)\s/;
function checked(source,pack){
 const result=compileStory(source,pack.assets);
 if(result.errors.length)throw Error(result.errors.map(e=>'Line '+e.line+' · '+e.message).slice(0,5).join('\n'));
 return result.story;
}
function contexts(pack,lines,sourceLine){
 const story=checked(lines,pack),states=[],seen=new Set(),queue=[];
 const seeds=story.nodes.some(n=>n.type==='chance')?[1,37,874,65001]:[1];
 for(const seed of seeds)queue.push(settleStory(story,initialStoryState(story,seed)));
 for(let i=0;i<queue.length;i++){
  const state=queue[i];if(state.ended)continue;
  const n=story.nodes[state.cursor];
  const key=JSON.stringify([state.cursor,state.variables,state.stage,seeds.length>1?state.seed:0]);
  if(seen.has(key))continue;
  seen.add(key);if(seen.size>12000)throw Error('Direct a shorter scene. Route review exceeded 12,000 distinct states.');
  if(n.line===sourceLine){states.push(state);continue;}
  for(const opt of n.type==='choice'?n.options.map(o=>o.id):[null])queue.push(advanceStory(story,state,opt));
 }
 return states;
}
function physical(event,actor,partner,set){
 if(!event?.action)return [];
 const {action,object,mark}=event;
 const obj=set?.objects?.[object];
 if(action==='approach'){
  if(!set?.marks?.[mark])throw Error('Unknown destination '+mark);
  return ['walk '+actor+' to '+mark];
 }
 if(!obj)throw Error('Choose a set with the object '+object);
 const prefix='object '+object+' ';
 switch(action){
  case 'pickup':return [prefix+'pickup '+actor+(event.hand?' '+event.hand:'')];
  case 'examine':case 'return':case 'withdraw':return [prefix+action];
  case 'place':return [prefix+'place '+mark];
  case 'slide':return [prefix+'slide '+actor+' to '+mark];
  case 'offer':case 'give':return [prefix+action+' '+partner];
  case 'open':case 'close':return [obj.kind==='door'?prefix+'operate '+actor+' '+(action==='open'?'open':'closed'):prefix+(action==='open'?'open':'closed')];
  default:throw Error('Unknown physical action '+action);
 }
}
function renderScript(lines,insertions){
 return lines.flatMap((line,i)=>[...(insertions.get(i+1)||[]),line]).join('\n');
}
export function directScene(pack,plan={}){
 if(plan.version!==undefined&&![1,2].includes(plan.version))throw Error('Unsupported scene plan version');
 const prose=plan.version===2;
 const basic=pack.script.replace(/\r/g,''),lines=basic.split('\n'),story=checked(basic,pack);
 const narration=story.nodes.filter(n=>n.type==='say');
 const roles=plan.roles||{},events=plan.events||[],refinements=plan.refinements||{};
 const auto=new Map(),refined=new Map(),decisions=[],warnings=[],corrections=[];
 function lineOf(at){
  const hits=narration.filter(n=>typeof at==='number'?n.line===at:n.text===at);
  if(hits.length!==1)throw Error('Expected one readable beat for '+JSON.stringify(at)+'; use the numeric source line for repeated dialogue.');
  return hits[0].line;
 }
 const mapped=new Map();
 for(const id of Object.values(roles))if(!Object.hasOwn(pack.assets.characters,id))throw Error('Unknown cast member '+id);
 for(const event of events){
  if(event.hand&&!['left','right'].includes(event.hand))throw Error('Use a left or right hand.');
  if(event.mark&&!/^[A-Za-z][A-Za-z0-9_-]*$/.test(event.mark))throw Error('Use a named mark.');
  if(event.shot&&!['wide','two','medium','close','listener','shoulder','extreme','push','pullback','track'].includes(event.shot))throw Error('Unknown actor composition '+event.shot);
 }
 for(const event of events){const line=lineOf(event.at);if(mapped.has(line))throw Error('Combine the directions for line '+line+' into one event.');mapped.set(line,event);}
 const candidates=narration.map(n=>{
  const event=mapped.get(n.line),match=prose?interpret(n):patterns.find(([,re])=>re.test(n.text));
  const intent=event?.intent||match?.[0];
  return {n,event,intent,score:(event?.turn?100:match?.[2]||0)};
 });
 const turn=candidates.filter(c=>c.intent&&c.score>=5).sort((a,b)=>b.score-a.score||a.n.line-b.n.line)[0];
 for(const [index,{n,event,intent}] of candidates.entries()){
  // Most lines need only the shot, props and posture from the preceding beat.
  if(!intent&&!event&&!(!index&&(roles.lead||prose))&&!(prose&&n.actor==='I'&&physicalAct.test(n.text)))continue;
  if(intent&&!Object.hasOwn(CHOREOGRAPHY,intent)&&!Object.hasOwn(DRAMATIC,intent)&&!Object.hasOwn(INTENTIONS,intent)&&!(prose&&Object.hasOwn(readingRecipes,intent)))throw Error('Unknown dramatic intention '+intent);
  const prior=renderScript(lines,auto);
  const offset=[...auto].filter(([k])=>k<n.line).reduce((sum,[,a])=>sum+a.length,0);
  const variants=contexts(pack,prior,n.line+offset);
  if(!variants.length){warnings.push({line:n.line,message:'No sampled route reaches this beat.'});continue;}
  const state=variants[0],available=Object.keys(state.stage.actors).filter(id=>variants.every(v=>v.stage.actors[id])&&pack.assets.characters[id]?.rig?.preset==='cartoon-v1');
  const set=pack.assets.backgrounds[state.stage.background]?.stage;
  const inferred=prose&&!event?.action?narratedAction(n,set,roles.lead||available[0],available):undefined;
  const actor=event?.actor||(available.includes(n.actor)?n.actor:available.includes(roles.lead)?roles.lead:available[0]);
  if(!available.includes(actor)){warnings.push({line:n.line,message:'Actor unavailable on at least one incoming route.'});continue;}
  const partner=event?.partner||[roles.partner,roles.lead,...available].find(id=>id!==actor&&available.includes(id));
  if(event?.partner&&(!available.includes(partner)||partner===actor))throw Error('Unavailable scene partner at line '+n.line);
  const recipe=CHOREOGRAPHY[intent]||(prose?readingRecipes[intent]:undefined),commands=[];
  const separation=prose&&!index&&partner?separateOpening(set,state.stage.actors,actor,partner):undefined;
  if(separation)commands.push('place '+partner+' at '+separation);
  const target=event?.object||inferred?.object||Object.keys(set?.objects||{}).find(k=>n.text.toLowerCase().includes(k.toLowerCase()));
  const strength=event?.intensity||((plan.purpose==='reconciliation'||turn?.n.line!==n.line)?'subtle':'normal');
  if(!['subtle','normal','strong'].includes(strength))throw Error('Invalid performance intensity at line '+n.line);
  const camera=state.stage.camera,explicit=variants.some(v=>v.cues?.some(c=>c.type==='camera'));
  const last=index?candidates[index-1]:undefined;
  const contiguous=last&&lines.slice(last.n.line,n.line-1).every(l=>!l.trim()||staging.test(l.trim())||l.trim().startsWith('#'));
  const followsReveal=prose&&contiguous&&intent==='shared-response'&&last&&['admission','discover','mistake','belief'].includes(last.intent)&&
   last.n.actor!==n.actor&&partner&&['medium','close','listener','extreme'].includes(camera?.shot)&&
   Math.abs((set?.marks?.[state.stage.actors[actor].mark]?.x??0)-(set?.marks?.[state.stage.actors[partner].mark]?.x??0))>=12;
  const shot=event?.shot||(followsReveal?'two':!index&&partner?'two':recipe?.shot);
  if(shot&&!explicit){
   const both=shot==='two'||shot==='shoulder',focus=shot==='listener'?partner:actor;
   const physicalBeat=!!(event?.action||inferred?.action);
   const framing=physicalBeat&&partner?'two':shot;
   const needsPair=framing==='two'||framing==='shoulder';
   if((!needsPair||partner)&&(!both||partner)&&focus&&(camera?.shot!==framing||camera.actor!==(needsPair?actor:focus))){
    commands.push('camera '+framing+(framing==='wide'?'':needsPair?' '+actor+' '+partner:' '+focus)+(framing==='medium'?' over 0.5':' cut'));
   }
  }
  try{commands.push(...physical(event?.action?event:inferred,event?.action?actor:inferred?.actor||actor,partner,set));}
  catch(e){if(!inferred)throw e;warnings.push({line:n.line,message:e.message});}
  if(prose&&n.actor==='I'&&/(?:hand|fingers?) (?:hangs?|stops?) (?:there|midair|in midair)|手停在半空/i.test(n.text)&&!inferred)commands.push('react '+actor+' reach');
  if(recipe){
   if(recipe.gaze==='object'&&target&&set?.objects?.[target])commands.push('look '+actor+' at '+target);
   else if(recipe.gaze==='partner'&&partner)commands.push('look '+actor+' '+partner);
   else if(recipe.gaze==='down')commands.push('look '+actor+' down');
   commands.push(actingDirection(actor,recipe.face,strength));
   if(partner&&recipe.listener)commands.push(actingDirection(partner,recipe.listener,'subtle'));
  }else if(intent){
   commands.push(...dramaticDirections({pack,state,key:intent,lead:actor,partner,intensity:strength,object:target}).split('\n'));
  }
  const existing=new Set();
  for(let i=n.line-2;i>=0;i--){
   const priorLine=lines[i].trim();
   if(priorLine&&!staging.test(priorLine)&&!priorLine.startsWith('#'))break;
   existing.add(priorLine);
  }
  const cues=commands.filter(c=>c&&!existing.has(c));
  if(!cues.length)continue;
  auto.set(n.line,cues);
  try{checked(renderScript(lines,auto),pack);}
  catch(e){auto.delete(n.line);warnings.push({line:n.line,message:e.message,omitted:cues});continue;}
  decisions.push({line:n.line,text:n.text,actor,partner,intent:intent||(inferred?'physical action':'establish'),basis:event?'author event':inferred?'narrated action':intent?'dialogue':'initial placement',reason:recipe?.reason||'Establish or sustain the character’s attention.',cues});
 }
 for(const [k,v] of auto)refined.set(k,v);
 for(const [at,cues] of Object.entries(refinements)){
  const line=lineOf(/^\d+$/.test(at)?Number(at):at);
  if(!Array.isArray(cues)||cues.some(c=>typeof c!=='string'||c.includes('\n')||!staging.test(c)))throw Error('Refinements must contain individual staging instructions at '+at);
  if(JSON.stringify(refined.get(line)||[])!==JSON.stringify(cues))corrections.push({line,before:refined.get(line)||[],after:cues});
  refined.set(line,[...cues]);
 }
 const automatic=renderScript(lines,auto),cut=renderScript(lines,refined);
 const signature=s=>JSON.stringify(s.nodes.filter(n=>['say','act','choice','chance','if','goto','label','end'].includes(n.type)).map(n=>JSON.parse(JSON.stringify(n,(k,v)=>k==='line'?undefined:v))));
 const expected=signature(story);
 for(const version of [automatic,cut])if(signature(checked(version,pack))!==expected)throw Error('Direction must preserve text, choices and outcomes.');
 return {basic,automatic,refined:cut,report:{version:prose?2:1,purpose:plan.purpose||'scene',sourceBeats:narration.length,events:events.length,
  generatedDirections:decisions.reduce((sum,d)=>sum+d.cues.length,0),correctedBeats:corrections.length,
  turningPoint:turn?{line:turn.n.line,text:turn.n.text,intent:turn.intent,basis:turn.event?.turn?'author event':'dialogue'}:null,decisions,corrections,warnings}};
}

// Authors can also supply a short linear scene before there is any Story 2 source.
// Branching scripts use directScene above, which preserves their existing control flow.
export function prepareScene(assets,plan){
 if(!Array.isArray(plan.beats)||!plan.beats.length)throw Error('A scene needs at least one spoken or silent beat.');
 if(plan.beats.some(beat=>typeof beat?.text!=='string'||!beat.text.trim()||/[\r\n]/.test(beat.text)))throw Error('Each beat needs a single nonempty line.');
 const roles=plan.roles||{};
 const actors=[...new Set(Object.values(roles))];
 if(!actors.length||actors.some(id=>!Object.hasOwn(assets.characters,id)))throw Error('Choose cast members from the available rigs.');
 const required=[...new Set((plan.events||[]).map(e=>e.object).filter(Boolean))];
 const places=Object.entries(assets.backgrounds).filter(([id,value])=>value.stage&&(!plan.location||plan.location===id)
  &&required.every(object=>Object.hasOwn(value.stage.objects||{},object))&&Object.keys(value.stage.marks).length>=actors.length);
 const requested=Object.values(plan.positions||{});
 const selected=places.filter(([,room])=>requested.every(mark=>Object.hasOwn(room.stage.marks,mark))).sort(([a,av],[b,bv])=>{
  const score=room=>Object.keys(room.stage.objects||{}).filter(id=>plan.beats.some(beat=>beat.text.toLowerCase().includes(id.toLowerCase()))).length;
  return score(bv)-score(av)||a.localeCompare(b);
 })[0];
 if(!selected)throw Error('No available location has the requested marks and objects.');
 const [location,room]=selected,positions={},used=new Set();
 for(const [i,id] of actors.entries()){
  const explicit=plan.positions?.[id];const anchor=required[0]&&room.stage.objects[required[0]]?.mark;
  const entries=Object.entries(room.stage.marks);
  const first=room.stage.marks[positions[actors[0]]];
  const score=([k,m])=>(k===anchor&&!i?500:0)-Math.abs(m.y-85)-Math.abs(m.x-(first?first.x+14:46))*1.2+(m.scale>.55?30:0);
  const found=explicit||entries.filter(([key])=>!used.has(key)&&!requested.includes(key)).sort((a,b)=>score(b)-score(a))[0]?.[0];
  if(!found||used.has(found))throw Error('Give each actor a separate stage mark.');
  used.add(found);positions[id]=found;
 }
 const lines=['story 2','scene '+location,...actors.map(id=>'show '+id+' neutral at '+positions[id])];
 for(const beat of plan.beats){
  if(beat.actor!=='I'&&!actors.includes(beat.actor))throw Error('Unknown speaker '+beat.actor);
  lines.push(beat.actor+': '+beat.text);
 }
 lines.push('end');
 const pack={format:2,assessmentMode:'none',profile:'standalone',title:plan.title||'Scene rehearsal',description:'',quiz:[],assets,script:lines.join('\n')};
 const result=directScene(pack,plan);
 return {...result,pack:{...pack,script:result.refined},location,positions};
}
