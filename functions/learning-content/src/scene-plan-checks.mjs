import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {directScene,prepareScene,CHOREOGRAPHY} from './scene-plan.js';
import {INTENTIONS} from './facial-performance.js';
const testFile=name=>new URL('../../../'+name,import.meta.url);
const read=async p=>JSON.parse(await readFile(testFile(p),'utf8'));
const basic=await read('public/stories/shared/phase-four/directing-basic.json');
const plan=await read('stories/animated/living-world/spare-page.plan.json');

test('automatic direction finds the dialogue admission and materialises reproducible ordinary instructions',()=>{
 const a=directScene(basic,plan),b=directScene(basic,plan);
 assert.deepEqual(a,b);assert.equal(a.report.turningPoint.basis,'dialogue');assert.match(a.report.turningPoint.text,/six times/);
 assert.equal(a.report.warnings.length,0);assert.ok(a.report.correctedBeats>0);
 assert.ok(a.report.decisions.every(d=>d.cues.length));
 for(const v of Object.values(CHOREOGRAPHY))for(const f of [v.face,v.listener].filter(Boolean))assert.ok(INTENTIONS[f],f);
 assert.throws(()=>directScene(basic,{version:2}));
 assert.throws(()=>directScene(basic,{events:[{at:'unwritten',intent:'notice'}]}));
 assert.throws(()=>directScene(basic,{refinements:{[a.report.turningPoint.text]:['goto ending']}}));
});
test('a compact intention plan chooses a physically equipped set, assigns separate marks, and preserves provided words',()=>{
 const result=prepareScene(basic.assets,{roles:{lead:'Kevin',partner:'Mei'},purpose:'concealment',
  beats:[{actor:'Kevin',text:'Nothing.'},{actor:'Mei',text:'Is that my notebook?'},{actor:'Kevin',text:'I hid the notebook.'}],
  events:[{at:'Nothing.',intent:'conceal',object:'notebook'}]});
 assert.equal(result.location,'library');assert.equal(new Set(Object.values(result.positions)).size,2);
 assert.match(result.automatic,/I hid the notebook\./);assert.ok(result.report.generatedDirections>0);
 assert.throws(()=>prepareScene(basic.assets,{roles:{lead:'Kevin'},beats:[{actor:'Kevin',text:'Look.'}],events:[{at:'Look.',object:'missing'}]}));
});
