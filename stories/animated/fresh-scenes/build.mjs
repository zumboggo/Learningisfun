import {readFile,mkdir,mkdtemp,writeFile,cp,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {compileStory,initialStoryState,settleStory,advanceStory} from '../../../functions/learning-content/src/story-engine.js';
import {productionPack} from '../../../scripts/episode-production/materialize.mjs';
import {samples} from './sample.mjs';
const here=import.meta.dirname,root=resolve(here,'../../..'),dest=join(root,'public/stories/shared/fresh-scenes');
const json=async path=>JSON.parse(await readFile(path,'utf8'));
function routeEvidence(script,assets){
 const {errors,story}=compileStory(script,assets);if(errors.length||!story)throw Error(JSON.stringify(errors));
 const out=[],queue=[[settleStory(story,initialStoryState(story,42)),[]]];
 while(queue.length){
  const [s,path]=queue.pop();if(path.length>150)throw Error('Exceeded screening route length.');
  if(s.ended){out.push(path);continue;}
  const node=story.nodes[s.cursor];
  if(node.type==='choice'){
   for(const o of node.options)queue.push([advanceStory(story,s,o.id),[...path,[node.type,node.id,o.id,o.text]]]);
  }else queue.push([advanceStory(story,s,null),[...path,[node.type,node.actor,node.text]]]);
 }
 return JSON.stringify(out);
}
for(const id of Object.keys(samples)){
 const brief=await json(join(here,'source',id+'.json')),basic=await readFile(join(here,'source',id+'.story'),'utf8');
 const before=await json(join(here,'frozen',id+'.cuts.json'));
 const reviewed=await readFile(join(here,'reviewed',id+'.story'),'utf8');
 const pack=await productionPack(join(root,'public'),brief,basic),signature=routeEvidence(basic,pack.assets);
 const scripts={basic,solo:before.solo.script,intents:before.intents.script,reviewed};
 for(const script of Object.values(scripts))if(routeEvidence(script,pack.assets)!==signature)throw Error('The narrative changed in '+id);
 const groups=script=>{const result=new Map();let cues=[];for(const line of script.split('\n')){
  if(/^[\w-]+: /.test(line)){result.set(line,cues.join('\n'));cues=[];}else cues.push(line);}
  return result;};
 const old=groups(scripts.intents),edits=[...groups(scripts.reviewed)].filter(([line,cues])=>old.get(line)!==cues).length;
 const entry={id,title:brief.title,description:brief.description,language:id==='mandarin'?'zh':'en',set:brief.set,location:brief.location,cast:brief.cast,
  sample:samples[id],counts:{solo:before.solo.report.generatedDirections,intents:before.intents.report.generatedDirections,edits},scripts};
 const data=JSON.stringify(entry,null,2)+'\n',file=join(dest,id+'.json');
 if(process.argv.includes('--check')){
  if(await readFile(file,'utf8')!==data)throw Error('Published comparison drifted for '+id);
 }else{await mkdir(dest,{recursive:true});await writeFile(file,data);}
 console.log(id,JSON.parse(signature).length,'matched routes',edits,'reviewed beats');
}

// The premise experiment has its own production workflow and is screened separately.
const premiseDir=join(root,'stories/animated/friday-fee');
const scratch=await mkdtemp(join(tmpdir(),'premise-preview-'));
let portable;
try{
 await cp(join(premiseDir,'production.json'),join(scratch,'production.json'));
 await cp(join(premiseDir,'scenes'),join(scratch,'scenes'),{recursive:true});
 for(const command of ['build','package'])execFileSync(process.execPath,[join(root,'scripts/episode-production.mjs'),command,scratch]);
 const premiere=await json(join(scratch,'build/episode.json')),brief=await json(join(scratch,'production.json'));
 portable={title:premiere.title,description:premiere.description,notice:premiere.notice,script:premiere.script,
  premise:(await readFile(join(premiseDir,'premise.txt'),'utf8')).trim(),sets:Object.fromEntries(brief.scenes.map(s=>[s.location,s.set])),cast:Object.keys(premiere.assets.characters)};
}finally{await rm(scratch,{recursive:true,force:true});}
const out=join(dest,'friday-fee.json'),data=JSON.stringify(portable,null,2)+'\n';
if(process.argv.includes('--check')){
 if(await readFile(out,'utf8')!==data)throw Error('Premise experiment drifted.');
}else await writeFile(out,data);
