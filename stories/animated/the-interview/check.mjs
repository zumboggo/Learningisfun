import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileStory,initialStoryState,settleStory,advanceStory,replayStory} from '../../../functions/learning-content/src/story-engine.js';
const pack=JSON.parse(await readFile(new URL('../../../public/stories/shared/phase-five/the-interview.json',import.meta.url),'utf8'));
const {story,errors}=compileStory(pack.script,pack.assets);assert.deepEqual(errors,[]);
let routes=0,frames=0;
function walk(state,history,choices){
 assert.deepEqual(replayStory(story,history,9),state);
 if(state.ended){routes++;assert.equal(choices.length,2);assert.match(state.history.at(-1).text,/getting on so well/);return;}
 const n=story.nodes[state.cursor];frames++;
 if(n.type==='choice')for(const o of n.options)walk(advanceStory(story,state,o.id),[...history,o.id],[...choices,o.id]);
 else walk(advanceStory(story,state,null),[...history,null],choices);
}
walk(settleStory(story,initialStoryState(story,9)),[],[]);assert.equal(routes,4);
assert.ok(pack.script.includes('chair Kevin visitor_chair hesitate nervous'));
console.log('The Interview verified '+routes+' routes and '+frames+' readable states, each restored from seed and history.');
