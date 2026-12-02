import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {validatePackage,replayStory,advanceStory,quizScore} from '../../../functions/learning-content/src/story-engine.js';
const pack=JSON.parse(await readFile(new URL('../../../public/stories/animated/seven-days-to-make-someone-laugh/episode.json',import.meta.url),'utf8'));
const {story,errors}=validatePackage(pack,{requireEnglishCornerWriting:true});assert.deepEqual(errors,[]);
let routes=0,min=Infinity,max=0;const coverage=new Set(),samples=[];
function walk(steps=[],seen=[],choices=[]){let state=replayStory(story,steps,1);while(!state.ended){const n=story.nodes[state.cursor];if(n.type==='say'){if(n.actor!=='I')assert.ok(state.stage.actors[n.actor],`Unstaged ${n.actor}`);seen=[...seen,n.text];}if(n.type==='choice'){for(const o of n.options){coverage.add(n.id+':'+o.id);walk([...steps,o.id],seen,[...choices,o.id]);}return;}steps=[...steps,null];state=advanceStory(story,state,null);}
assert.equal(choices.length,6);assert.deepEqual(replayStory(story,steps,1),state);const text=seen.join(' ');
for(const s of ['I practice for five minutes after lunch','She does not laugh','Nia laughs again','The phrases I practiced fit this story','We put away the chairs together anyway','a conversation I wanted to have'])assert.ok(text.includes(s),s);
assert.equal(text.includes('I compare two recordings'),choices.includes('record'));
assert.equal(text.includes('which part needs explaining'),choices.includes('ask')||choices.includes('question'));
const words=text.split(/\s+/).length;min=Math.min(min,words);max=Math.max(max,words);routes++;
if(samples.length===0||choices.join(',')==='real,clarify,record,worry,invite,admit')samples.push({choices,steps});}
walk();assert.equal(routes,729);assert.equal(coverage.size,18);assert.equal(quizScore(pack.quiz,pack.quiz.map(q=>q.answer)),100);assert.equal(quizScore(pack.quiz,[0,0,0,0]),25);assert.equal(pack.writing.prompts.length,3);
const report={routes,optionsCovered:coverage.size,routeWords:[min,max],quiz:'4 × 25',stagedSpeakers:true,callbacks:true,replay:true};console.log(JSON.stringify(report));
if(process.env.SEVEN_DAYS_QA)await writeFile(process.env.SEVEN_DAYS_QA,JSON.stringify({report,samples},null,2));
