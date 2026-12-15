// Read-only receipt and deterministic cut reproduction for the conversation experiment.
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {directConversation} from '../../functions/learning-content/src/conversation-director.js';
import {directScene} from '../../functions/learning-content/src/scene-plan.js';
import {productionPack} from '../../scripts/episode-production/materialize.mjs';

const root=resolve(import.meta.dirname,'../..');
const read=path=>readFile(path,'utf8'),hash=text=>createHash('sha256').update(text).digest('hex');
const lock=JSON.parse(await read(join(import.meta.dirname,'lock.json')));
for(const [name,sum] of Object.entries(lock.hashes))if(hash(await read(join(root,name)))!==sum)throw Error('Locked input changed: '+name);
const [caseDir]=process.argv.slice(2);
if(caseDir){
 const folder=resolve(caseDir),source=await read(join(folder,'source.story')),brief=JSON.parse(await read(join(folder,'brief.json')));
 const cardFile=await read(join(folder,'reading.json')).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
 const pack=await productionPack(join(root,'public'),brief,source);
 const old=directScene(pack,{version:2}),local=directConversation(pack),readCut=cardFile?directConversation(pack,JSON.parse(cardFile)):null;
 const compact=cut=>({script:cut.refined,report:cut.report,sha256:hash(cut.refined)});
 console.log(JSON.stringify({sourceSHA256:hash(source),readingSHA256:cardFile&&hash(cardFile),phase5:compact(old),local:compact(local),reading:readCut&&compact(readCut)},null,2));
}else console.log('Conversation-director candidate and interpretation prompt match the recorded digests.');
