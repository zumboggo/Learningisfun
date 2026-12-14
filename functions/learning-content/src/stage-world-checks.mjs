import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planTravel,walkRoute,worldErrors,crossesObstacle} from './stage-world.js';
import {compileStory,initialStoryState,settleStory,advanceStory} from './story-engine.js';

const load=id=>JSON.parse(readFileSync(new URL('../../../public/stories/animated/sets/'+id+'/set.json',import.meta.url)));
for(const id of ['library-entrance','quiet-classroom']){
 test(id+' routes between every pair of marks without crossing a blocked floor area',()=>{
  const {stage}=load(id);assert.deepEqual(worldErrors(stage),[]);
  for(const start of Object.keys(stage.marks))for(const end of Object.keys(stage.marks)){
   const route=walkRoute(stage,start,end),marks=route.map(k=>stage.marks[k]);assert.equal(route[0],start);assert.equal(route.at(-1),end);
   marks.slice(1).forEach((mark,i)=>assert.ok(!stage.navigation.obstacles.some(r=>crossesObstacle(mark,marks[i],r))));
   const walk=planTravel(marks,960,540);
   for(const [time,expected] of [[0,marks[0]],[1,marks.at(-1)]])for(const key of ['x','y','scale','depth'])assert.ok(Math.abs(walk.sample(time)[key]-expected[key])<.0001);
  }
 });
}
test('bad nav and weather fail validation, and a missing path has no direct fallback',()=>{
 const {stage}=load('library-entrance');
 stage.navigation={links:[['handle','inside']],obstacles:[{x:39,y:59,width:10,height:3}]};
 assert.ok(worldErrors(stage).some(e=>e.includes('crosses scenery')));assert.deepEqual(walkRoute(stage,'handle','inside'),[]);
 stage.atmosphere.ambient=[{recipe:'unbounded',x:300}];assert.ok(worldErrors(stage).some(e=>e.includes('ambient')));
});
test('blocking another lane changes the route and old flat sets retain their direct walk',()=>{
 const point=(x,y)=>({x,y,depth:y,scale:1});
 const s={marks:{a:point(0,50),b:point(50,50),c:point(100,50),d:point(50,65)},navigation:{links:[['a','b'],['b','c'],['a','d'],['d','c']]}};
 assert.deepEqual(walkRoute(s,'a','c'),['a','b','c']);assert.deepEqual(walkRoute(s,'a','c',[s.marks.b]),['a','d','c']);
 assert.deepEqual(walkRoute({marks:s.marks},'a','c'),['a','c']);
});
test('explicit lighting lasts until the location default is requested again',()=>{
 const {story,errors}=compileStory('story 2\nscene room\nlighting rainy-afternoon\nI: Rain.\nlighting location\nI: Sun.\nend',{characters:{},backgrounds:{room:load('quiet-classroom')}});
 assert.deepEqual(errors,[]);const state=settleStory(story,initialStoryState(story,1));
 assert.equal(state.stage.lighting,'rainy-afternoon');assert.equal(advanceStory(story,state,null).stage.lighting,undefined);
});
test('a closed leaf holds the actor outside, then opening it permits the threshold crossing',()=>{
 const {story,errors}=compileStory('story 2\nscene room\nshow Kevin neutral at threshold\nwalk Kevin to inside\nI: Shut.\nobject door open\nwalk Kevin to inside\nI: Through.\nend',{characters:{Kevin:{name:'Kevin',rig:{preset:'cartoon-v1'},expressions:{neutral:{}}}},backgrounds:{room:load('library-entrance')}});
 assert.deepEqual(errors,[]);const shut=settleStory(story,initialStoryState(story,1));assert.equal(shut.stage.actors.Kevin.mark,'threshold');assert.equal(shut.cues.at(-1).type,'blocked-walk');
 const open=advanceStory(story,shut,null);assert.equal(open.stage.actors.Kevin.mark,'inside');
});

test('window-light exposure fades with distance and reaches zero at the set boundary',async()=>{
 const {windowExposure}=await import('./stage-world.js');
 const pool={x:10,y:60,width:60,height:40,side:'left'};
 assert.equal(windowExposure(pool,{x:40,y:80}),1);
 const feather=windowExposure(pool,{x:19,y:80});
 assert.ok(feather>0&&feather<1);
 assert.equal(windowExposure(pool,{x:10,y:80}),0);assert.equal(windowExposure(pool,{x:80,y:86}),0);
 assert.equal(windowExposure(undefined,{x:40,y:80}),0);
});
test('extra performers are bounded, validated and independent of story actors and props',async()=>{
 const {EXTRA_REHEARSALS}=await import('./stage-world.js');const {stage}=load('library-entrance');
 stage.atmosphere.extras=EXTRA_REHEARSALS.pair;assert.deepEqual(worldErrors(stage),[]);
 const {story,errors}=compileStory('story 2\nscene room\nI: Still.\nend',{characters:{},backgrounds:{room:{stage}}});assert.deepEqual(errors,[]);
 const state=settleStory(story,initialStoryState(story));assert.deepEqual(Object.keys(state.stage.actors),[]);
 assert.deepEqual(Object.keys(state.stage.objects).sort(),Object.keys(stage.objects).sort());
 for(const extras of [[null],[{...EXTRA_REHEARSALS.reading[0],scale:2}],[...EXTRA_REHEARSALS.pair,...EXTRA_REHEARSALS.reading],[EXTRA_REHEARSALS.reading[0],EXTRA_REHEARSALS.reading[0]]]){
  stage.atmosphere.extras=extras;assert.ok(worldErrors(stage).some(error=>error.includes('background performer')));
 }
});
