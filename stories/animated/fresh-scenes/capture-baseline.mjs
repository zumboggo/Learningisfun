// Capture once, before improving the director. Verify old outputs from the pinned tree with --check.
import {execFileSync} from 'node:child_process';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {productionPack} from '../../../scripts/episode-production/materialize.mjs';
const here=import.meta.dirname,root=resolve(here,'../../..'),id=process.argv[2],check=process.argv.includes('--check');
execFileSync(process.execPath,[join(here,'freeze.mjs'),id,'--check']);
const receipt=JSON.parse(await readFile(join(here,'frozen',id+'.receipt.json'),'utf8'));
const scratch=await mkdtemp(join(tmpdir(),'frozen-director-'));
try{
 const visited=new Set();
 async function extract(name){
  if(visited.has(name))return;visited.add(name);
  const file=execFileSync('git',['show',receipt.commit+':functions/learning-content/src/'+name],{cwd:root,encoding:'utf8'});
  await writeFile(join(scratch,name),file);
  const imports=[...file.matchAll(/from\s*['"]\.\/([\w-]+\.js)['"]/g)].map(m=>m[1]);
  await Promise.all(imports.map(extract));
 }
 await extract('scene-plan.js');
 await writeFile(join(scratch,'package.json'),'{"type":"module"}');
 const {directScene}=await import(pathToFileURL(join(scratch,'scene-plan.js')).href);
 const brief=JSON.parse(await readFile(join(here,'source',id+'.json'),'utf8'));
 // Reproduce the exact cast descriptors and layout from the recorded commit.
 const assets=['stories/animated/sets/'+brief.set+'/set.json',...brief.cast.map(id=>'stories/animated/rigs/'+id.toLowerCase()+'-cartoon.json')];
 for(const path of assets){
  const target=join(scratch,'public',path);await mkdir(dirname(target),{recursive:true});
  await writeFile(target,execFileSync('git',['show',receipt.commit+':public/'+path],{cwd:root}));
 }
 const script=await readFile(join(here,'source',id+'.story'),'utf8'),pack=await productionPack(join(scratch,'public'),brief,script);
 const solo=directScene(pack),intents=directScene(pack,{roles:{lead:brief.cast[0],partner:brief.cast[1]},purpose:brief.purpose,events:brief.events});
 const file=join(here,'frozen',id+'.cuts.json'),data=JSON.stringify({solo:{script:solo.automatic,report:solo.report},intents:{script:intents.automatic,report:intents.report}},null,2)+'\n';
 if(check){
  if(await readFile(file,'utf8')!==data)throw Error('Frozen director no longer matches its archived output.');
 }else await writeFile(file,data,{flag:'wx'});
 console.log(id,solo.report.generatedDirections,intents.report.generatedDirections);
}finally{await rm(scratch,{recursive:true,force:true});}
