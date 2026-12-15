import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const here=import.meta.dirname,baseline='33674eec21ed8142e0dd8e5c938545bb82ce0d52';
const hash=data=>createHash('sha256').update(data).digest('hex');
const id=process.argv[2];
if(!/^[a-z-]+$/.test(id||''))throw Error('Supply the scene ID.');
const sources={};
for(const name of [id+'.story',id+'.json','protocol.md'])sources[name]=hash(await readFile(resolve(here,'source',name)));
const engine={};
for(const name of ['scene-plan','story-engine','dramatic-direction','facial-performance','acting-library']){
 const path='functions/learning-content/src/'+name+'.js';
 engine[path]=hash(execFileSync('git',['show',baseline+':'+path],{cwd:here}));
}
const file=resolve(here,'frozen',id+'.receipt.json');
if(process.argv.includes('--check')){
 const record=JSON.parse(await readFile(file,'utf8'));
 if(record.commit!==baseline||JSON.stringify(record.sources)!==JSON.stringify(sources)||JSON.stringify(record.engine)!==JSON.stringify(engine))throw Error('Frozen source mismatch for '+id);
}else await writeFile(file,JSON.stringify({commit:baseline,frozenAt:new Date().toISOString(),sources,engine},null,2)+'\n',{flag:'wx'});
