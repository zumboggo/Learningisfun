// Build all editions against one canonical player. The historical directing code
// comes from its deployed Git revision; its parser and stage are shared by every cut.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {compileStory,initialStoryState,settleStory,advanceStory} from '../../../functions/learning-content/src/story-engine.js';
import {directConversation} from '../../../functions/learning-content/src/conversation-director.js';
import {productionPack} from '../../../scripts/episode-production/materialize.mjs';

const root=resolve(import.meta.dirname,'../../..'),here=import.meta.dirname;
const baselineCommit='2b31d4753d0b90920f2d96f337436498fce09cf2',name='functions/learning-content/src/conversation-director.js';
const digest=x=>createHash('sha256').update(x).digest('hex'),read=p=>readFile(p,'utf8');
function requireDigest(text,expected,id){if(digest(text)!==expected)throw Error('Frozen material changed: '+id);}
const oldSource=execFileSync('git',['show',baselineCommit+':'+name],{cwd:root,encoding:'utf8'});
requireDigest(oldSource,'f1452a1c1054189c1bd202f491560db1b7847c77a6b064534747008fe6178a71','Phase 6 implementation');
for(const line of (await read(join(here,'../candidate.sha256'))).trim().split('\n')){
 const [sha,path]=line.split(/\s+/);requireDigest(await read(join(root,path)),sha,path);
}
const imports=oldSource.replace(/from '(\.\/[^']+)'/g,(_,relative)=>"from '"+pathToFileURL(join(root,'functions/learning-content/src',relative)).href+"'");
const {directConversation:baseline}=await import('data:text/javascript;base64,'+Buffer.from(imports).toString('base64'));
const seal=JSON.parse(await read(join(here,'seal.json'))).files;
const cards={english:'06f68e38074c5ee78394d7e810b55e05ce7536b016bfcf8454dbf9d0c642f3bc',mandarin:'93322410ee97f5688a8fbf897f4d54436ae51129c15f565008ecf0ba7f8956bf'};
const frozen=JSON.parse(await read(join(here,'automatic-receipt.json'))).semantic;
const manualFirst=JSON.parse(await read(join(here,'manual-first-receipt.json'))).hashes;
requireDigest(await read(join(here,'key.json')),seal['key.json'],'independent key');
function route(pack,script){
 const {story,errors}=compileStory(script,pack.assets);if(errors.length)throw Error(JSON.stringify(errors));
 let state=settleStory(story,initialStoryState(story,7));const turns=[];
 while(!state.ended){
  const n=story.nodes[state.cursor];if(n.type!=='say')throw Error('These independent cases must remain linear.');
  turns.push({actor:n.actor,text:n.text,stage:state.stage});
  state=advanceStory(story,state,null);
 }
 return turns;
}
for(const id of ['english','mandarin']){
 const folder=join(here,id),source=await read(join(folder,'source.story')),rawCards=await read(join(folder,'first-reading.json'));
 requireDigest(source,seal[id+'.story'],id+' source');requireDigest(rawCards,cards[id],id+' first reading');
 const given=JSON.parse(rawCards),brief=JSON.parse(await read(join(folder,'brief.json')));
 const pack=await productionPack(join(root,'public'),brief,source),original=route(pack,source);
 const expected=JSON.stringify(original.map(t=>[t.actor,t.text,t.stage.actors,t.stage.objects]));
 function cut(script,report){
  const sequence=route(pack,script);
  if(JSON.stringify(sequence.map(t=>[t.actor,t.text,t.stage.actors,t.stage.objects]))!==expected)throw Error(id+' lost words, seats or object state');
  return {script,sha256:digest(script),camera:sequence.map(t=>t.stage.camera),...(report?{report}:{})};
 }
 const automatic=(director,plan)=>{const result=director(pack,plan);return cut(result.refined,result.report);};
 const first=await read(join(folder,'manual-first.story'));requireDigest(first,manualFirst[id],id+' pre-screen manual');
 const results={sourceBeats:original.length,oldZero:automatic(baseline),zero:automatic(directConversation),old:automatic(baseline,given),candidate:automatic(directConversation,given),manualFirst:cut(first),manual:cut(await read(join(folder,'manual.story')))};
 for(const cut of ['oldZero','zero','old','candidate','manualFirst'])if(results[cut].sha256!==frozen[id][cut])throw Error('Pre-screen '+id+' '+cut+' changed.');
 const dest=join(folder,'result.json'),body=JSON.stringify(results,null,2)+'\n';
 if(process.argv.includes('--write'))await writeFile(dest,body);
 else if(await read(dest)!==body)throw Error(id+' results changed');
 console.log(id,Object.fromEntries(Object.entries(results).filter(([,v])=>v.sha256).map(([k,v])=>[k,v.sha256.slice(0,12)])));
}
