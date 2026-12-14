import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {sampleRig} from '../sample-rig.js';
import {makeTake,sampleTake,duration} from '../fixture.mjs';
import {exportDocuments} from './adapter.js';

const [file,cast,ms,out]=process.argv.slice(2);
const time=Number(ms);
if(!file||!['primary','recast'].includes(cast)||!Number.isFinite(time)||time<0||time>duration||!out)
 throw Error('Use node export-frame.mjs PATH_TO_ANIME.html primary|recast TIME_MS OUTPUT_DIRECTORY');
const html=await readFile(file,'utf8');
const match=html.match(/<script type="application\/json" id="take">([\s\S]+?)<\/script>/);
if(!match)throw Error('Missing pencil-exchange fixture');
const {renderer,plates,images,stageAssets}=JSON.parse(match[1]);
if(renderer!=='anime')throw Error('Use the animeStudio edition for this snapshot.');
const assets=plates[cast];
for(const plate of [assets.background,assets.foreground,...assets.actors.flatMap(a=>[a.body,...Object.values(a.bodies||{}),...Object.values(a.faces)])])
 plate.src=images[plate.src];
const take=makeTake(stageAssets,cast),sample=sampleRig(sampleTake(take,time),assets);
const {scene,characters}=exportDocuments(assets,sample);
await mkdir(resolve(out),{recursive:true});
for(const [id,doc] of Object.entries(characters))
 await writeFile(join(out,scene.characters[id]),JSON.stringify(doc,null,2)+'\n');
await writeFile(join(out,'exchange.scene.json'),JSON.stringify(scene,null,2)+'\n');
console.log('Validated and exported '+cast+' at '+time+' ms with '+Object.keys(characters).length+' Toon documents.');
