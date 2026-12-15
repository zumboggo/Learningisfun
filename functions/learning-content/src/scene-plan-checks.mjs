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
 assert.throws(()=>directScene(basic,{version:3}));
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

test('prose mode resolves native Mandarin actions and preserves grammatical ownership',()=>{
 const m={...basic,script:'story 2\nscene library\nshow Kevin neutral at writer\nshow Mei neutral at reader\nI: 她把笔记本拿了起来。原来，她在等我。\nI: 她把笔记本打开。\nend'};
 const r=directScene(m,{version:2,roles:{lead:'Kevin',partner:'Mei'}});
 assert.match(r.automatic,/object notebook pickup Mei/);
 assert.match(r.automatic,/object notebook open/);
 assert.match(r.automatic,/# acting Kevin sudden-realization/);
 const no=directScene({...m,script:m.script.replace('她把笔记本拿了起来。原来，她在等我。','她没有拿起笔记本。').replace('她把笔记本打开。','我不想打开笔记本。')},{version:2});
 assert.doesNotMatch(no.automatic,/object notebook (?:pickup|open)/);
});
test('an interested reply can restore a two-shot across visibly separated marks',()=>{
 const pack={...basic,script:'story 2\nscene library\nshow Kevin neutral at room_center\nshow Mei neutral at reader\ncamera medium Kevin cut\nKevin: I got the wrong number.\nMei: So did I.\nend'};
 const r=directScene(pack,{version:2});
 assert.match(r.automatic,/camera two Mei Kevin cut/);
 assert.doesNotMatch(directScene({...pack,script:pack.script.replace('So did I.','What number?')},{version:2}).automatic,/camera two Mei Kevin/);
});
