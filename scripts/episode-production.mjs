// Local production desk. Creative reasoning happens in the authoring session, outside the reader.
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';
import {directConversation} from '../functions/learning-content/src/conversation-director.js';
import {directScene} from '../functions/learning-content/src/scene-plan.js';
import {validatePackage} from '../functions/learning-content/src/story-engine.js';
import {productionPack} from './episode-production/materialize.mjs';
import {findProductionAssets} from './production-library.mjs';

const root=resolve(import.meta.dirname,'..'),publicRoot=join(root,'public'),idPattern=/^[a-z][a-z0-9-]{0,47}$/;
const {values,positionals}=parseArgs({allowPositionals:true,options:{premise:{type:'string'},scene:{type:'string'},board:{type:'string'}}});
const [action,folder]=positionals;
const dir=resolve(folder||'.');
const read=path=>readFile(path,'utf8'),json=async path=>JSON.parse(await read(path)),pretty=o=>JSON.stringify(o,null,2)+'\n';
const digest=data=>createHash('sha256').update(data).digest('hex');

async function save(path,content){
 try{if(await read(path)===content)return;}catch(e){if(e.code!=='ENOENT')throw e;}
 await mkdir(dirname(path),{recursive:true});
 const temp=path+'.'+randomUUID()+'.tmp';await writeFile(temp,content);await rename(temp,path);
}
function stop(msg){throw Error(msg);}
async function start(){
 const premise=values.premise?.trim();
 if(!folder||!premise)stop('Use init NEW_DIRECTORY --premise "ordinary premise or learning objective".');
 const catalogue=await findProductionAssets({root,query:premise,destination:'standalone',limit:8,load:name=>import(pathToFileURL(join(root,'functions/learning-content/src',name+'.js')).href)});
 // Avoid merging a second creative brief into an existing production.
 await mkdir(dir);
 await mkdir(join(dir,'scenes'));
 await writeFile(join(dir,'premise.txt'),premise+'\n');
 await writeFile(join(dir,'discovery.json'),pretty(catalogue));
 await writeFile(join(dir,'production.json'),pretty({title:'',description:'',purpose:'',voice:'',castObjectives:{},scenes:[]}));
 await writeFile(join(dir,'authoring.md'),`# Author this premise

Read premise.txt and the current Create Episode guidance. Use Codex in this authoring session for story reasoning and visual review. All scripts below run locally. Start with discovery.json; search further with npm run episode:direct -- --find "WORDS".

1. Fill production.json with a title, description, purpose, voice, cast desires and an ordered list of scenes. Each scene has id, set, location (script alias), cast (asset IDs), and turn (the exact pivotal line). Different people need a reason to act and to listen.
2. In scenes/ID.story write ordinary Story 2 with concrete actions, stable choices and outcomes. Give each scene its own labels. Reuse the normal classroom or Mandarin requirements for the destination.
3. For new dialogue scenes use a plan containing conversation with an empty beats array to try script-alone direction. For subtext, describe the change of expectation on its exact readable beat, following docs/episode-conversation-direction.md. Retain the legacy director for staged movement scenes. In its scenes/ID.plan.json specify purpose, roles and any event that needs help identifying an actor, object, intention, mark or action. A JSON plan with no events is valid. A refinements object keyed by the exact dialogue or source line can replace a beat's proposed instructions after rehearsal.
4. Run build for the production directory, optionally with --scene ID to direct only that scene. The tool materializes editable scene scripts, per-line decisions, warnings and source digests under build/scenes. Inspect a real browser rehearsal with --board NEW_FILE.html on a single scene. Inspect the approach, grip, reader hold, listener and ending. Record changes and evidence in the scene plan or review notes.
5. Run package for the production directory. It rejects stale scene results and validates the combined story. The portable Story 2 package in build/episode.json can be imported or released through the destination's normal packaging and verification workflow. Student playback performs no inference.\n`);
}
async function sources(){
 if(!folder)stop('Supply the production directory.');
 const p=await json(join(dir,'production.json'));
 if(!p.title?.trim()||!p.purpose?.trim()||!Array.isArray(p.scenes)||!p.scenes.length)stop('Fill the title, purpose and ordered scenes in production.json.');
 const ids=p.scenes.map(s=>s.id);
 if(ids.some(id=>!idPattern.test(id))||new Set(ids).size!==ids.length)stop('Scene IDs must be distinct lowercase slugs.');
 return p;
}
async function loadScene(p,s){
 const story=await read(join(dir,'scenes',s.id+'.story')),plan=await json(join(dir,'scenes',s.id+'.plan.json'));
 const pack=await productionPack(publicRoot,{...s,title:p.title,description:p.description},story);
 const hash=digest(pretty([s,story,plan,pack.assets]));
 return {pack,plan,hash};
}
async function stage(p){
 const selected=values.scene?p.scenes.filter(s=>s.id===values.scene):p.scenes;
 if(!selected.length)stop('Unknown scene ID.');
 if(values.board&&selected.length!==1)stop('Choose one scene when exporting its visual rehearsal.');
 for(const s of selected){
  const {pack,plan,hash}=await loadScene(p,s);
  const result=Object.hasOwn(plan,'conversation')?directConversation(pack,plan):directScene(pack,{version:2,...plan});
  const built={...pack,script:result.refined};const {errors}=validatePackage(built);
  if(errors.length)stop(JSON.stringify(errors));
  const out=join(dir,'build','scenes',s.id);
  await save(out+'.story',result.refined);await save(out+'.audit.json',pretty({hash,scriptSHA256:digest(result.refined),report:result.report}));
  if(values.board){
   const file=out+'.package.json';await save(file,pretty(built));
   execFileSync(process.execPath,[join(root,'scripts/direct-episode.mjs'),file,'--board',resolve(values.board)],{cwd:root,stdio:'inherit'});
  }
  console.log(s.id,result.report.generatedDirections+' proposed directions',result.report.warnings.length+' warnings');
 }
}
async function publishable(p){
 const backgrounds={},characters={},blocks=[];
 for(const [index,s] of p.scenes.entries()){
  const {pack,hash}=await loadScene(p,s),out=join(dir,'build','scenes',s.id),audit=await json(out+'.audit.json'),source=await read(out+'.story');
  if(hash!==audit.hash||digest(source)!==audit.scriptSHA256)stop('Rebuild changed scene '+s.id+' before packaging.');
  for(const [id,room] of Object.entries(pack.assets.backgrounds)){
   if(backgrounds[id]&&JSON.stringify(backgrounds[id])!==JSON.stringify(room))stop('Two different sets share the alias '+id);
   backgrounds[id]=room;
  }
  Object.assign(characters,pack.assets.characters);
  const lines=source.trim().split('\n');if(lines.shift()?.trim()!=='story 2')stop('Each scene must begin with story 2.');
  // Each end advances to the next authored scene. All ordinary intra-scene paths stay intact.
  const next=p.scenes[index+1],entry='production_'+s.id.replaceAll('-','_');
  blocks.push('label '+entry,...lines.map(l=>next&&l.trim()==='end'?'goto production_'+next.id.replaceAll('-','_'):l));
 }
 const pack={format:2,profile:'standalone',assessmentMode:'none',title:p.title,description:p.description,notice:p.notice||p.description,quiz:[],assets:{backgrounds,characters},script:['story 2',...blocks].join('\n')+'\n'};
 const {errors}=validatePackage(pack);if(errors.length)stop(JSON.stringify(errors));
 const dest=join(dir,'build','episode.json');await save(dest,pretty(pack));console.log('Validated '+dest);
}
if(action==='init')await start();
else if(action==='build')await stage(await sources());
else if(action==='package')await publishable(await sources());
else stop('Use init NEW_DIRECTORY --premise TEXT, build DIRECTORY [--scene ID] [--board NEW.html], or package DIRECTORY.');
