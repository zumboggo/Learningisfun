// The fourth script is opened only AFTER candidate-lock.json is verified.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {directScene} from '../../functions/learning-content/src/scene-plan.js';
import {productionPack} from '../../scripts/episode-production/materialize.mjs';
const root=resolve(import.meta.dirname,'../..'),here=import.meta.dirname,src=join(root,'stories/animated/fresh-scenes');
const hash=t=>createHash('sha256').update(t).digest('hex');
const read=path=>readFile(path,'utf8');
const lock=JSON.parse(await read(join(here,'candidate-lock.json')));
for(const [name,digest] of Object.entries(lock.hashes))if(hash(await read(join(root,name)))!==digest)throw Error('Candidate or review changed: '+name);
const cases={};
for(const id of ['attendance','bookmark','mandarin','unseen']){
 const held=id==='unseen',lines=await read(held?join(here,'unseen-scene.txt'):join(src,'source',id+'.story'));
 if(held&&hash(lines)!=='e89dd08fcf733d9a2c0b32322bac86ee02982734c725e3fe58dc04ea0fc34282')throw Error('The reviewer’s text changed.');
 const source=held?'story 2\nscene class\nshow Mei neutral at friend_desk\nshow Kevin neutral at note_reader\ncamera wide cut\n'+lines.trim()+'\nend\n':lines;
 const brief=held?{set:'quiet-classroom',location:'class',cast:['Mei','Kevin'],title:'First Line',description:'An unread speech.'}:JSON.parse(await read(join(src,'source',id+'.json')));
 const pack=await productionPack(join(root,'public'),brief,source);
 const old=directScene(pack),candidate=directScene(pack,{version:2});
 cases[id]={sourceHash:hash(lines),before:old.report,candidate:candidate.report,script:candidate.automatic};
}
const dest=join(here,'candidate-results.json'),data=JSON.stringify(cases,null,2)+'\n';
if(process.argv.includes('--check')){if(await read(dest)!==data)throw Error('Candidate results drifted.');}
else await writeFile(dest,data,{flag:'wx'});
for(const [id,c] of Object.entries(cases))console.log(id,c.before.generatedDirections,c.candidate.generatedDirections,c.candidate.turningPoint?.text||'no turning point',c.candidate.warnings.length+' warnings');
