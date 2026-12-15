import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {CONVERSATION_SEQUENCES,directConversation} from './conversation-director.js';
import {compileStory,replayStory} from './story-engine.js';
import {actingAt,INTENTIONS} from './facial-performance.js';
const {assets}=JSON.parse(await readFile(new URL('../../../public/stories/shared/phase-four/directing-basic.json',import.meta.url),'utf8'));
const opening='story 2\nscene library\nshow Kevin neutral at writer\nshow Mei neutral at reader\n';
const pack=(text,staging='camera wide cut')=>({assets,script:opening+staging+'\n'+text+'\nend\n'});
const plan=beats=>({conversation:{beats}});
const at=(cut,text)=>cut.report.decisions.find(d=>d.text===text);
const compiled=(script)=>compileStory(script,assets).story;

test('reader sees the same turn and route; physical contradiction can be performed below a spoken assurance',()=>{
 const text='Kevin: Everything is fine.\nMei: Can we come back tomorrow?';
 const p=pack(text),b={at:'Everything is fine.',sequence:'suppressed-reaction',thought:'He expects judgment.',behavior:'He guards his sleeve.',wants:'Make his friend comfortable.',performance:'trust-through-fear',timing:'during',duration:2};
 const cut=directConversation(p,plan([b])),decision=at(cut,b.at);
 assert.deepEqual(cut,directConversation(p,plan([b])));
 assert.equal(decision.reacting,'Kevin');assert.equal(decision.framing,'hold');
 assert.equal(decision.evidence.behavior,b.behavior);
 const story=compiled(cut.refined),line=story.nodes.find(n=>n.text===b.at);
 assert.equal(actingAt(cut.refined.split('\n'),line).Kevin.intention,b.performance);
 assert.equal(decision.delayMs,280);
 const visible=s=>s.nodes.filter(n=>n.type==='say').map(({text,actor})=>[text,actor]);
 assert.deepEqual(visible(story),visible(compiled(p.script)));
 assert.deepEqual(replayStory(story,[null],1).history,replayStory(compiled(p.script),[null],1).history);
});
test('a native identity reply earns the reaction on that line; late information cannot advance its onset',()=>{
 const p=pack('Kevin: 哪位？\nMei: 是你啊。\nKevin: 原来如此。\nMei: 我们走吧。');
 const cut=directConversation(p),decision=at(cut,'是你啊。');
 assert.equal(decision.sequence,'delayed-realization');assert.equal(decision.reacting,'Kevin');
 assert.match(cut.refined,/Kevin: 哪位？\ncamera listener Kevin cut\n# acting Kevin sudden-realization subtle after \d+\nMei: 是你啊。/);
 assert.equal(at(cut,'哪位？').cues.length,0);assert.equal(at(cut,'原来如此。').cues.length,0);
});
test('a registered object can be inserted; a missing reference never fabricates either an insert or a pickup',()=>{
 for(const object of ['notebook','missing']){
  const cut=directConversation(pack('Kevin: Here.\nMei: Understood.\nKevin: All quiet.'),plan([
   {at:'Understood.',relation:'salience',object,timing:'anticipate'},
   {at:'All quiet.',relation:'anticlimax'}]));
  if(object==='notebook'){
   assert.match(cut.refined,/camera insert notebook cut/);assert.equal(at(cut,'All quiet.').cues[0],'camera wide cut');
  }else{
   assert.doesNotMatch(cut.refined,/camera insert/);assert.ok(cut.report.warnings.some(w=>w.message.includes('absent')));
  }
  assert.doesNotMatch(cut.refined,/^object /m);assert.equal(at(cut,'Understood.').delayMs,0);
 }
});
test('manual camera and character-specific comments survive materialization; cuts do not interrupt a comment cluster',()=>{
 const base=pack('Kevin: Who?\n# acting Kevin deadpan subtle\n# note for rehearsal\nMei: It was you.\nKevin: Fine.\ncamera wide cut\nMei: No, not really.');
 const cut=directConversation(base);
 assert.match(cut.refined,/camera listener Kevin cut\n# acting Kevin deadpan subtle\n# note for rehearsal\nMei: It was you\./);
 assert.equal(at(cut,'It was you.').cues.filter(c=>c.startsWith('#')).length,0);
 assert.equal(at(cut,'No, not really.').cues.filter(c=>c.startsWith('camera ')).length,0);
 assert.equal(directConversation({...base,script:cut.refined}).refined,cut.refined);
});
test('a route-specific assumption cannot supply an expectation or missing face at a join',()=>{
 const text='Kevin: Now?\nchoice go\noption stay "Stay" -> one\noption leave "Leave" -> two\nlabel one\nKevin: Who is there?\ngoto join\nlabel two\nmove Kevin exit\nMei: It is late.\ngoto join\nlabel join\nMei: The one by the door.';
 const cut=directConversation(pack(text));
 assert.equal(at(cut,'The one by the door.').previous,null);
 const authored=directConversation(pack(text),plan([{at:'The one by the door.',listener:'Kevin',relation:'correction'}]));
 assert.equal(at(authored,'The one by the door.').cues.length,0);
 assert.match(authored.report.warnings.at(-1).message,/every incoming route/);
});
test('an established shared composition can return following an insert; ordinary seated dialogue holds indefinitely',()=>{
 const p=pack('Kevin: Look.\nMei: Agreed.\nKevin: Again.','rest Kevin seated\nrest Mei seated\ncamera medium-two Mei Kevin cut');
 const cut=directConversation(p,plan([{at:'Agreed.',sequence:'significant-object',object:'notebook'},{at:'Again.',sequence:'anticipation-release'}]));
 assert.match(cut.refined,/camera medium-two Mei Kevin cut\n# acting Mei release-breath/);
 const still=directConversation(pack('Kevin: Today is Tuesday.\nMei: The clock says ten.','rest Kevin seated\nrest Mei seated\ncamera wide cut'));
 assert.equal(still.report.generatedDirections,0);
 assert.ok(Object.values(CONVERSATION_SEQUENCES).every(s=>Object.hasOwn(INTENTIONS,s.face)));
});
test('explicit low confidence, duplicate text and invalid customizations stay visible to authors',()=>{
 const p=pack('Kevin: Again.\nMei: Again.');
 assert.throws(()=>directConversation(p,plan([{at:'Again.',relation:'solidarity'}])),/unique numeric/);
 assert.throws(()=>directConversation(p,plan([{at:7,sequence:'guessed'}])),/Unknown conversation sequence/);
 assert.throws(()=>directConversation(p,plan([{at:7,sequence:'connection',duration:-1}])),/reaction window/);
 const cut=directConversation(p,plan([{at:7,relation:'disclosure',confidence:'uncertain'}]));
 assert.equal(cut.report.generatedDirections,0);assert.equal(cut.report.warnings.length,1);
});
