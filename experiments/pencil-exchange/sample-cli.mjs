import {readFile,writeFile} from 'node:fs/promises';
import {makeTake,sampleTake} from './fixture.mjs';
import {sampleRig} from './sample-rig.js';

const [ref,plates,cast,output]=process.argv.slice(2);
const html=await readFile(ref,'utf8');
const {stageAssets}=JSON.parse(html.match(/<script type="application\/json" id="take">(.*?)<\/script>/s)[1]);
const assets=JSON.parse(await readFile(plates,'utf8')),take=makeTake(stageAssets,cast);
const times=new Set([3600,5200,6400,15300,16300,16310,16700,19000,20000]);
for(let t=0;t<=20000;t+=1000/30)times.add(Math.round(t));
const frames=[...times].sort((a,b)=>a-b).map(ms=>sampleRig(sampleTake(take,ms),assets));
await writeFile(output,JSON.stringify(frames));
