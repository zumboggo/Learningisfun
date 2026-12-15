import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {directScene} from '../../../functions/learning-content/src/scene-plan.js';

const here=dirname(fileURLToPath(import.meta.url));
const publicRoot=resolve(here,'../../../public');
const destination=resolve(publicRoot,'stories/shared/phase-four');
const json=async path=>JSON.parse(await readFile(path,'utf8'));
const story=async file=>readFile(resolve(here,file+'.story'),'utf8');
const definition={
 'after-you':{title:'After You',description:'Two volunteers, one library door, and an atlas with somewhere to be.',
  notice:'Help Kevin get the returns inside. An original library comedy starring Kevin, Mei and Mr. Hepting.',
  set:'library-entrance',location:'entrance',cast:['Kevin','Mei','Hepting']},
 'empty-chair':{title:'The Empty Chair',description:'A square of paper is waiting where a friend usually sits.',
  notice:'An original classroom story about Kevin, Mei and a sentence that nearly fitted on the page.',
  set:'quiet-classroom',location:'classroom',cast:['Kevin','Mei']},
 'spare-page':{title:'The Spare Page',description:'Mei asks for a sheet of paper. Kevin has an excellent reason for saying no.',
  notice:'An original story in three editions. Each edition uses the same dialogue and decisions.',
  set:'reading-room',location:'library',cast:['Kevin','Mei']},
};
export async function vectorActor(id){
 const {name,version,rig}=await json(resolve(publicRoot,'stories/animated/rigs/'+id.toLowerCase()+'-cartoon.json'));
 // StoryStage's classroomIdentity() draws these three approved vector designs.
 // Leave out older photographic and hybrid fallbacks that this player never reads.
 const {head,views,...vector}=rig;
 return {name,version,rig:{...vector,finish:'polished'},expressions:{}};
}
export async function packFor(id){
 const d=definition[id],room=await json(resolve(publicRoot,'stories/animated/sets/'+d.set+'/set.json'));
 if(id==='after-you')room.stage.objects.atlas.on='stack';
 if(id==='empty-chair')room.stage.objects.note.inscription="Keep both verys. I'll make a bigger box. M";
 if(id==='spare-page'){
  room.stage.objects={notebook:{...room.stage.objects.notebook,state:'open',surface:{angle:-5}}};
 }
 const backgrounds={[d.location]:room};
 if(id==='empty-chair'){
  // Yesterday's desk has no note. Both scenes reuse the same cached illustrations.
  const {note,...priorObjects}=room.stage.objects;
  backgrounds.yesterday={...room,stage:{...room.stage,objects:priorObjects,atmosphere:{...room.stage.atmosphere,lighting:'bright-afternoon'}}};
 }
 const characters=Object.fromEntries(await Promise.all(d.cast.map(async id=>[id,await vectorActor(id)])));
 return {format:2,title:d.title,description:d.description,notice:d.notice,profile:'standalone',assessmentMode:'none',quiz:[],
  script:await story(id),assets:{backgrounds,characters}};
}
async function save(id,value){
 const file=resolve(destination,id+'.json');
 const data=JSON.stringify(value,null,2)+'\n';
 if(process.argv.includes('--check')){
  if(await readFile(file,'utf8')!==data)throw Error('Rebuild '+file);
 }else{await mkdir(destination,{recursive:true});await writeFile(file,data);}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 for(const id of ['after-you','empty-chair'])await save(id,await packFor(id));
 const basic=await packFor('spare-page'),plan=await json(resolve(here,'spare-page.plan.json'));
 const directed=directScene(basic,plan);
 for(const edition of ['basic','automatic','refined'])await save('directing-'+edition,{...basic,script:directed[edition]});
 await save('directing-report',directed.report);
 console.log((process.argv.includes('--check')?'Verified':'Built')+' two original stories and three synchronized editions of The Spare Page.');
}
