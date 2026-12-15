import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validatePackage} from '../../../functions/learning-content/src/story-engine.js';
import {vectorActor} from '../living-world/build.mjs';

const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../../..'),out=resolve(root,'public/stories/shared/phase-five/the-interview.json');
const [script,room,characters]=await Promise.all([
 readFile(resolve(here,'episode.story'),'utf8'),readFile(resolve(root,'public/stories/animated/sets/interview-room/set.json'),'utf8').then(JSON.parse),
 Promise.all(['Kevin','Mei','Hepting'].map(async id=>[id,await vectorActor(id)])),
]);
const pack={format:2,title:'The Interview',description:'Kevin has twelve good seconds, one good idea and a chair he has started to think about.',
 notice:'An original student council comedy. Choose how Kevin rehearses and what he tells Mr. Hepting. You can take as long as you like at each line.',
 profile:'standalone',assessmentMode:'none',quiz:[],assets:{backgrounds:{interview:room},characters:Object.fromEntries(characters)},script};
const {errors}=validatePackage(pack);
if(errors.length)throw Error(JSON.stringify(errors));
const json=JSON.stringify(pack,null,2)+'\n';
if(process.argv.includes('--check')){if(await readFile(out,'utf8')!==json)throw Error('Rebuild The Interview');}
else{await mkdir(dirname(out),{recursive:true});await writeFile(out,json);}
console.log('The Interview · '+Buffer.byteLength(json)+' package bytes.');
