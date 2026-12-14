import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validatePackage,initialStoryState,settleStory,advanceStory,replayStory} from '../../../functions/learning-content/src/story-engine.js';

const out=new URL('../../../public/stories/shared/phase-four/',import.meta.url);
const pack=async id=>JSON.parse(await readFile(new URL(id+'.json',out),'utf8'));
function routes(p){
 const {errors,story}=validatePackage(p);assert.deepEqual(errors,[],p.title);
 const finished=[];
 function walk(state,steps,trace){
  assert.deepEqual(replayStory(story,steps,41),state);
  if(state.ended){finished.push({trace,steps,state});return;}
  const node=story.nodes[state.cursor];
  const next=node.type==='choice'?node.options.map(o=>o.id):[null];
  const detail={type:node.type,actor:node.actor,text:node.text,options:node.options?.map(({id,text})=>[id,text]),stage:state.stage};
  for(const pick of next)walk(advanceStory(story,state,pick),[...steps,pick],[...trace,detail]);
 }
 walk(settleStory(story,initialStoryState(story,41)),[],[]);
 return finished;
}
const storyRoutes=routes(await pack('after-you'));
assert.equal(storyRoutes.length,4);
for(const {state,trace} of storyRoutes){
 const catchBeat=trace.find(f=>f.text?.includes('Her hands get there'));
 assert.equal(catchBeat.stage.objects.atlas.holder,'Mei');
 assert.equal(catchBeat.stage.objects.stack.holder,'Kevin');
 assert.equal(state.stage.objects.door.state,'open');
 assert.equal(state.stage.actors.Hepting.mark,'inside');
 assert.equal(state.stage.actors.Kevin.mark,'left_jamb');
 assert.equal(state.stage.actors.Mei.mark,'right_jamb');
}
const quiet=routes(await pack('empty-chair'));assert.equal(quiet.length,1);
const {trace,state}=quiet[0];
assert.equal(trace[0].stage.objects.note,undefined);
assert.deepEqual(Object.keys(trace.find(f=>f.text?.includes('Her chair is empty')).stage.actors),['Kevin']);
assert.equal(trace.find(f=>f.text?.includes('the old line')).stage.objects.note.state,'closed');
assert.equal(trace.find(f=>f.text?.includes('only the dent')).stage.objects.note.state,'open');
assert.equal(state.stage.objects.note.container,'notebook');
assert.equal(state.stage.objects.chair.mark,'beside_friend');
assert.equal(state.stage.actors.Kevin.rest,'seated');
const outcomes=[];
for(const cut of ['basic','automatic','refined']){
 const list=routes(await pack('directing-'+cut));
 assert.equal(list.length,2);
 outcomes.push(list.map(({trace,steps,state})=>({steps,history:state.history,beats:trace.map(({stage,...n})=>n)})));
}
assert.deepEqual(outcomes[1],outcomes[0]);assert.deepEqual(outcomes[2],outcomes[0]);
const report=await pack('directing-report');
assert.deepEqual(report.warnings,[]);
assert.equal(report.turningPoint.intent,'admission');
assert.equal(report.turningPoint.basis,'dialogue');
assert.ok(report.correctedBeats>0);
console.log('After You: 4 routes. The Empty Chair: 1 route. The Spare Page: 2 identical routes in all 3 editions. Every readable beat and choice replays from seed and history. Story-specific end states verified.');
