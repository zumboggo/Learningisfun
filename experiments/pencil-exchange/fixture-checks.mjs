import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeTake,sampleTake,pairs,starts} from './fixture.mjs';
import {sampleRig} from './sample-rig.js';

const library=JSON.parse(await readFile(new URL('../../public/stories/animated/sets/reading-room/set.json',import.meta.url)));
const idAssets={backgrounds:{library},characters:Object.fromEntries(Object.values(pairs).flat().map(id=>[id,{name:id,rig:{preset:'cartoon-v1'},expressions:{neutral:{}}}]))};
for(const [cast,[giver,receiver]] of Object.entries(pairs)){
 test(cast+' can replay every beat and rewind across release',()=>{
  const take=makeTake(idAssets,cast);
  assert.equal(take.beats.length,7);
  assert.deepEqual([19000,15300,16310,16700,5200,6400].map(t=>sampleTake(take,t).owner),[receiver,giver,giver,receiver,giver,giver]);
  for(const [step,time] of starts.entries()){
   const direct=sampleTake(take,time,true),restored=sampleTake(take,time,true,take.restore(step));
   assert.deepEqual(restored.sample,direct.sample);
  }
  assert.equal(sampleTake(take,15000,true).owner,receiver);
 });
 test(cast+' keeps both sockets on one pencil at arbitrary times during shared contact',()=>{
  const take=makeTake(idAssets,cast);
  const assets={actors:[giver,receiver].map((id,i)=>{
   const matrix=[1,0,0,1,i?200:370,10];
   return {id,hand:i?'right':'left',keys:starts.map(()=>[{t:0,matrix,body:'rest',face:'neutral',wrist:{x:0,y:0},elbow:{x:0,y:0}}])};
  })};
  for(const ms of [16224,16271,16310,16405]){
   const {actors,pencil,owner,phase}=sampleRig(sampleTake(take,ms),assets);
   assert.equal(phase,'shared-contact');assert.equal(owner,giver);
   for(const [i,key] of ['giverSocket','receiverSocket'].entries()){
    assert.equal(actors[i].grip,true);
    assert.ok(Math.hypot(actors[i].wrist.x-pencil[key].x,actors[i].wrist.y-pencil[key].y)<1e-8);
   }
  }
 });
}
