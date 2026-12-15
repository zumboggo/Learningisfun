// Author-time conversation coverage. Only the materialized Story 2 instructions reach the player.
import {compileStory} from './story-engine.js';
import {actingDirection,INTENTIONS} from './facial-performance.js';

export const CONVERSATION_SEQUENCES = {
 'suppressed-reaction':{subject:'actor',face:'recover-composure',framing:'hold',timing:'during',reason:'Let the body qualify the public line without announcing the contradiction with a cut.'},
 'delayed-realization':{subject:'listener',face:'sudden-realization',framing:'listener',timing:'after',reason:'The information changes the listener. Give the audience a moment to hear it before the face answers.'},
 'significant-object':{subject:'listener',face:'quiet-appraisal',framing:'insert',timing:'during',reason:'Let the shared object occupy the frame while somebody decides what it means.'},
 'almost-spoken':{subject:'actor',face:'reconsider-question',framing:'hold',timing:'anticipate',reason:'Stay through the start of a question and the choice to keep it back.'},
 'anticipation-release':{subject:'listener',face:'release-breath',framing:'return',timing:'after',reason:'Return to the ordinary shared room as the expected event fails to arrive.'},
 deadpan:{subject:'listener',face:'quiet-appraisal',framing:'hold',timing:'after',reason:'Keep the setup readable, allow the reply to land, then let the listener register it.'},
 connection:{subject:'listener',face:'recover-composure',framing:'two',timing:'after',reason:'See the person who offers help and the person who receives it together.'},
};
const relationships={
 contradiction:'suppressed-reaction',correction:'delayed-realization',disclosure:'delayed-realization',salience:'significant-object',
 omission:'almost-spoken',anticlimax:'anticipation-release',understatement:'deadpan',solidarity:'connection'
};
const evidenceFields=['spoken','thought','behavior','wants','knows','expects','outcome','unspoken','shift'];
const timings=['anticipate','during','after'],framings=['hold','two','listener','insert','return'];
const question=t=>/[?？]/u.test(t)||/(?:吗|么|呢)[。！]?$/u.test(t);
const identityQuestion=t=>/\b(?:who|which (?:one|person)|whose|for whom)\b|谁|哪(?:一)?(?:个|位)/iu.test(t)&&question(t);
const expectation=t=>/\b(?:I (?:thought|assumed|expected|figured|was sure)|supposed to|must (?:have|be)|you mean|so you|is that why)\b|以为|本来|应该|肯定|你的意思是|难道/iu.test(t);
const help=t=>/\b(?:let me|we can|we could|I(?:'ll| will) (?:go|start|come|try|help|stay|read|speak|wait)|for (?:both of )?us|together)\b|让我来|我来吧|我帮你|我陪你|咱(?:们)?一起|我们一起/iu.test(t);
const disclose=t=>/\b(?:actually|the (?:truth|reason) is|I (?:only|just) wanted|I meant|it was (?:me|you)|because I|not .{1,48} but|for you)\b|其实|本来是|指的是|说的是|不是.{0,30}(?:是|而是)|是(?:我|你|您)(?:啊|呀|啦|[。！])/iu.test(t);
const correct=t=>/^(?:no\b[,!. ]*|not (?:exactly|quite|that)\b|I didn.t (?:mean|say)|不是|不对|哪有|才不是)|\b(?:instead|turns out|the other way (?:round|around))\b|搞反|弄反|看反|认错|搞错|误会|弄错/iu.test(t);
const held=t=>/\b(?:almost (?:asked|said|spoke)|wanted to ask|stopp?ed (?:myself|short)|never mind|forget (?:it|I asked)|what I meant to say)\b|话到嘴边|欲言又止|想问.{0,12}(?:没|又|却)|算了.{0,5}(?:不问|没事)|开了口.{0,8}(?:没|却)/iu.test(t);
const tension=t=>/\b(?:shak(?:e|ing)|trembl(?:e|ing)|clench(?:ed|ing)|flinch(?:ed|ing)|unsteady|knuckles? (?:are |were )?white)\b|发抖|手抖|握紧|攥紧|往后一缩|发颤/iu.test(t);
const assure=t=>/\b(?:fine|trust|sure|confident|all right|no problem|not (?:afraid|scared|nervous)|I can)\b|没事|不怕|我能|放心|有把握|相信|不紧张/iu.test(t);
const uneventful=t=>/\b(?:nothing (?:happens|happened|changed)|still (?:nothing|the same)|that was (?:it|all))\b|什么(?:事)?(?:也|都)没|什么也没发生|一点动静也没|什么变化也没/iu.test(t);

function inferred(sequence,reason,confidence='supported',extra={}){
 return {sequence,reason,confidence,...extra};
}

// Favor relationships between consecutive turns over free-standing mood words.
// A routine question/answer pair alone is insufficient evidence for a cut.
function interpret(n,previous){
 const t=n.text,last=previous?.text||'',reply=previous?.actor!==n.actor&&!!previous;
 const literalAnswer=/^(?:well,? )?(?:technically|strictly speaking|apparently|only if|at least|in (?:that|one) sense)\b|^(?:按.{1,7}(?:算|说)|严格来说|至少|那得看|照这么说)/iu;
 if(reply&&question(last)&&!question(t)&&literalAnswer.test(t))return inferred('deadpan','The reply treats the previous question as a technicality. A pause may carry the understatement.','possible');
 if(held(t))return inferred('almost-spoken','The current beat explicitly withdraws or redirects an intended utterance.');
 if(uneventful(t))return inferred('anticipation-release','The text explicitly reports an absent outcome.');
 if(assure(t)&&tension(t))return inferred('suppressed-reaction','The assurance and physical tension appear in the same readable beat.');
 if(tension(t)&&previous&&assure(last))return inferred('suppressed-reaction','A visible bodily signal contradicts the preceding assurance.','supported',
  // A listener can point out the previous speaker’s shaking.
  question(t)&&reply?{focusPrevious:true}:{});
 if(help(t)&&reply&&!help(last)&&!question(t))return inferred('connection','A speaker offers to act for or alongside their partner.','possible');
 if(reply&&!question(t)&&(correct(t)||disclose(t))&&(question(last)||expectation(last)||disclose(t)))return inferred('delayed-realization','The reply corrects a proposition or discloses a personal motive. The listener learns it on this line.');
 if(reply&&identityQuestion(last)&&/^(?:the (?:one|person|one who)|(?:it.s|that.s|it was) (?:me|you|her|him)|是|就(?:是|在)|我呀|你呀|您啊)/iu.test(t))return inferred('delayed-realization','An answer resolves the previous question about identity.');
 if(reply&&expectation(last)&&!question(t)&&/^(?:but|except|well[,，]|only|instead|可|但|倒是|只是|哪)/iu.test(t))return inferred('delayed-realization','A corrective reply changes the other speaker’s stated expectation.');
}

// Merge only facts true on every branch, including both arms of conditional and chance nodes.
// Reader pacing never enters this analysis; the previous turn comes from the story graph.
const empty=()=>({cast:{},background:null,previous:null,camera:null,home:null,cameraSet:false});
function merge(a,b){
 if(!a)return b;
 const cast={};
 for(const id of Object.keys(a.cast))if(Object.hasOwn(b.cast,id))cast[id]=a.cast[id]===b.cast[id]?a.cast[id]:null;
 const common=key=>a[key]===b[key]?a[key]:null;
 return {cast,background:common('background'),previous:common('previous'),camera:common('camera'),home:common('home'),cameraSet:a.cameraSet||b.cameraSet};
}
function links(story,index){
 const n=story.nodes[index];
 if(n.type==='end')return [];
 if(n.type==='choice')return n.options.map(o=>story.labels[o.target]);
 if(n.type==='if'||n.type==='chance')return [story.labels[n.target],story.labels[n.otherwise]];
 if(n.type==='goto')return [story.labels[n.target]];
 return [index+1];
}
function recordNode(ctx,n){
 const next={...ctx};
 if(n.type==='scene')return {...empty(),background:n.asset};
 if(n.type==='show'||n.type==='place'||n.type==='walk'||n.type==='move'){
  const mark=n.position||n.mark||n.action,cast={...ctx.cast};
  if(n.type==='move'&&mark==='exit')delete cast[n.actor];
  else if(n.type!=='move'||['far-left','left','center','right','far-right'].includes(mark)){
   if(n.type==='move'||n.type==='show')for(const [id,position] of Object.entries(cast))if(id!==n.actor&&position===mark)delete cast[id];
   cast[n.actor]=mark;
  }
  next.cast=cast;
 }
 if(n.type==='camera'){
  next.camera=[n.shot,n.actor,n.otherActor,n.object].filter(Boolean).join(' ');
  next.cameraSet=true;
  if(!next.home&&['wide','two','medium-two'].includes(n.shot))next.home=next.camera;
 }
 return next;
}
function compiled(script,assets){
 const {story,errors}=compileStory(script,assets);
 if(errors.length)throw Error(errors.slice(0,4).map(e=>'Line '+e.line+' · '+e.message).join('\n'));
 if(story.version!==2)throw Error('Conversation direction requires Story 2.');
 return story;
}

function planRows(beats,story){
 if(!Array.isArray(beats))throw Error('conversation.beats must be an array.');
 const rows=new Map(),turns=story.nodes.filter(n=>n.type==='say');
 for(const b of beats){
  const match=turns.filter(n=>typeof b?.at==='number'?n.line===b.at:n.text===b?.at);
  if(match.length!==1)throw Error('Use exact visible text or a unique numeric source line for '+JSON.stringify(b?.at));
  if(rows.has(match[0].line))throw Error('Combine the directions at line '+match[0].line);
  if(b.signal!==undefined&&!['eyes','mouth','hand','posture','pair','object','stillness'].includes(b.signal))throw Error('Choose a visible reaction signal.');
  if(b.sequence!==undefined&&!Object.hasOwn(CONVERSATION_SEQUENCES,b.sequence))throw Error('Unknown conversation sequence '+b.sequence);
  if(b.relation!==undefined&&!Object.hasOwn(relationships,b.relation))throw Error('Unknown evidence relationship '+b.relation);
  if(b.timing!==undefined&&!timings.includes(b.timing)||b.framing!==undefined&&!framings.includes(b.framing))throw Error('Unknown conversation timing or framing.');
  if(b.performance!==undefined&&!Object.hasOwn(INTENTIONS,b.performance))throw Error('Unknown acting performance '+b.performance);
  if(b.intensity!==undefined&&!['subtle','normal','strong'].includes(b.intensity))throw Error('Unknown conversation intensity.');
  if(b.focus!==undefined&&!['actor','listener'].includes(b.focus))throw Error('Use actor or listener for focus.');
  if(b.duration!==undefined&&(!Number.isFinite(b.duration)||b.duration<0.4||b.duration>6))throw Error('Use a finite 0.4–6 second reaction window.');
  if(b.confidence!==undefined&&!['supported','possible','uncertain'].includes(b.confidence))throw Error('Unknown confidence.');
  for(const key of evidenceFields)if(b[key]!==undefined&&(typeof b[key]!=='string'||!b[key].trim()))throw Error(key+' must be a nonempty evidence note.');
  rows.set(match[0].line,b);
 }
 return rows;
}
function wantedFraming(framing,ctx,actor,listener,object){
 if(framing==='two'&&listener){
  // Preserve the existing left/right relationship on either speaker’s turn.
  if(/^(?:two|medium-two) /.test(ctx.camera||'')&&[actor,listener].every(id=>ctx.camera.split(' ').includes(id)))return ctx.camera;
  return 'medium-two '+actor+' '+listener;
 }
 if(framing==='listener'&&listener)return 'listener '+listener;
 if(framing==='return')return ctx.home;
 if(framing==='insert'&&object)return 'insert '+object;
 return null;
}
function reactionDelay(timing,duration){
 if(timing==='anticipate')return 0;
 const ms=(duration??1.5)*1000;
 return timing==='during'?Math.min(300,Math.round(ms*.14)):Math.max(350,Math.min(900,Math.round(ms*.42)));
}

export function directConversation(pack,plan={}){
 const basic=pack.script.replace(/\r/g,''),lines=basic.split('\n'),story=compiled(basic,pack.assets);
 const settings=plan.conversation||{};
 if(typeof settings!=='object'||Array.isArray(settings))throw Error('conversation must contain a beat list.');
 const authored=planRows(settings.beats??[],story),decisions=[],warnings=[],insertions=new Map();
 for(const id of Object.values(plan.roles||{}))if(!Object.hasOwn(pack.assets.characters,id))throw Error('Unknown cast ID '+id);
 const readAt=new Map(story.nodes.filter(n=>n.type==='say').map(n=>[n.line,n]));
 function add(line,value){
  if(!insertions.has(line))insertions.set(line,[]);
  insertions.get(line).push(value);
 }
 function direct(ctx,n){
  const explicit=authored.get(n.line),previous=readAt.get(ctx.previous);
  const analysis=interpret(n,previous),sequence=explicit?.sequence||relationships[explicit?.relation]||analysis?.sequence;
  const confidence=explicit?.confidence||(explicit?.sequence||explicit?.relation?'supported':analysis?.confidence);
  const evidence=Object.fromEntries(evidenceFields.filter(k=>explicit?.[k]).map(k=>[k,explicit[k]]));
  const reason=explicit?.sequence||explicit?.relation?CONVERSATION_SEQUENCES[sequence].reason:analysis?.reason;
  const beat={line:n.line,text:n.text,previous:ctx.previous,sequence:sequence||null,basis:explicit?'author reading':'script alone',confidence:confidence||'uncertain',evidence,reason:reason||'The text supplies no reliable change of expectation.',cues:[]};
  decisions.push(beat);
  const warn=message=>warnings.push({line:n.line,message});
  if(!sequence||confidence==='uncertain'){
   beat.framing='hold';
   if(explicit||question(n.text)&&(!previous||previous.actor!==n.actor))warn('Hold. If the line changes a belief, annotate the person affected and what they learn.');
   return ctx;
  }
  const recipe=CONVERSATION_SEQUENCES[sequence],cast=Object.keys(ctx.cast);
  const actor=explicit?.actor||(n.actor==='I'?plan.roles?.lead:n.actor);
  const others=cast.filter(id=>id!==actor);
  const listener=explicit?.listener||(others.length===1?others[0]:undefined);
  if(!actor||!cast.includes(actor)||explicit?.listener&&(!cast.includes(listener)||listener===actor)){
   warn('Identify the visible actor and listener on every incoming route.');return ctx;
  }
  const subject=explicit?.focus||(!explicit&&analysis?.focusPrevious?'listener':recipe.subject);
  const target=subject==='actor'?actor:listener;
  if(!target){warn('More than one listener is possible. Supply listener in the beat.');return ctx;}
  beat.actor=actor;beat.listener=listener;beat.reacting=target;
  let framing=explicit?.framing||(confidence==='possible'?'hold':recipe.framing);
  const set=pack.assets.backgrounds[ctx.background]?.stage,object=explicit?.object;
  if(object&&!Object.hasOwn(set?.objects||{},object)){framing='hold';warn('The named object is absent on an incoming route. Holding the composition.');}
  let composition=wantedFraming(framing,ctx,actor,listener,object&&Object.hasOwn(set?.objects||{},object)?object:null);
  const signal=explicit?.signal;
  if(signal){
   beat.signal=signal;
   // Choose one composition for the whole change of mind. Hands and posture need
   // room to travel. Close coverage is reserved for genuinely facial evidence.
   if(!explicit.framing){
    if(signal==='eyes'||signal==='mouth')composition='close '+target;
    if(signal==='hand'||signal==='posture')composition='medium '+target;
    if(signal==='pair'&&listener)composition=wantedFraming('two',ctx,actor,listener);
    if(signal==='stillness')composition=ctx.camera||null;
    if(signal==='object'&&set?.objects?.[object])composition='insert '+object;
   }
   if(signal==='object'&&!set?.objects?.[object])warn('The visual evidence needs a registered object. Check the held composition.');
   beat.composition=composition||ctx.camera||'wide';
  }
  if(framing==='return'&&!composition)warn('No common earlier wide or pair composition survived all branches. Hold here.');
  if(framing==='insert'&&!object)warn('Register and name the significant object before requesting an insert.');
  const camera=!ctx.cameraSet&&composition&&ctx.camera!==composition?'camera '+composition+' cut':null;
  const timing=explicit?.timing||recipe.timing,delay=reactionDelay(timing,explicit?.duration);
  const cues=beat.cues;
  const performance=explicit?.performance||recipe.face;
  beat.performance=performance;
  let start=n.line-1;
  while(start>0&&(!lines[start-1].trim()||lines[start-1].trim().startsWith('#')))start--;
  if(camera){add(start+1,camera);cues.push(camera);}
  // Existing manually directed faces take precedence. All face comments stay adjacent to the readable line.
  const hasActing=lines.slice(start,n.line-1).some(l=>l.trim().split(/\s+/).slice(0,3).join(' ')==='# acting '+target);
  if(!hasActing){
   const face=actingDirection(target,performance,explicit?.intensity||(['posture','hand'].includes(signal)?'normal':'subtle'),delay);
   add(n.line,face);cues.push(face);
  }
  beat.timing=timing;beat.delayMs=delay;beat.framing=camera?framing:'hold';
  return camera?{...ctx,camera:composition,home:ctx.home||(['two','return'].includes(framing)?composition:null)}:ctx;
 }
 // Story 2 is acyclic. Process joins after every incoming path, including paths
 // selected by variables or chance, without enumerating branching combinations.
 const edges=story.nodes.map((_,i)=>links(story,i)),incoming=story.nodes.map(()=>0),contexts=[empty()],ready=[];
 for(const targets of edges)for(const to of targets)incoming[to]++;
 for(let i=0;i<incoming.length;i++)if(incoming[i]===0)ready.push(i);
 for(let k=0;k<ready.length;k++){
  const index=ready[k],n=story.nodes[index];let ctx=contexts[index];
  if(ctx){
   ctx=recordNode(ctx,n);
   if(n.type==='say'){ctx=direct(ctx,n);ctx={...ctx,previous:n.line,cameraSet:false};}
   else if(n.type==='choice'||n.type==='act')ctx={...ctx,previous:null,cameraSet:false};
  }
  for(const to of edges[index]){
   if(ctx)contexts[to]=merge(contexts[to],ctx);
   if(--incoming[to]===0)ready.push(to);
  }
 }
 if(!decisions.some(d=>d.sequence)&&!warnings.length)warnings.push({line:decisions[0]?.line||1,message:'No supported change of expectation. Supply an author-time reading of the pivot if ordinary stillness is insufficient.'});
 const script=lines.flatMap((line,i)=>[...(insertions.get(i+1)||[]),line]).join('\n');
 compiled(script,pack.assets);
 decisions.sort((a,b)=>a.line-b.line);warnings.sort((a,b)=>a.line-b.line);
 return {basic,automatic:script,refined:script,report:{version:1,sourceBeats:readAt.size,authoredBeats:authored.size,
  generatedDirections:decisions.reduce((sum,d)=>sum+d.cues.length,0),decisions,warnings}};
}
