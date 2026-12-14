import {describe,expect,it} from 'vitest';
import {advanceStory,compileStory,initialStoryState,replayStory,settleStory} from '../../functions/learning-content/src/story-engine.js';
import {activeContactCue,contactPhase,solveWrist} from '../../functions/learning-content/src/contact-motion.js';
import {armGeometry} from '../components/animated/character-geometry';

const a={x:54,y:85,scale:.8,depth:45},b={...a,x:66};
const pencil={kind:'pencil',mark:'b',x:66,y:64,depth:48};
const rig={rig:{preset:'cartoon-v1'}};
const assets={backgrounds:{room:{stage:{marks:{a,b},objects:{pencil,notes:{...pencil,kind:'notebook'},book:{...pencil,kind:'book'}}}}},characters:{Mei:rig,Kevin:rig}};
const script=(...commands:string[])=>compileStory(['story 2','scene room','show Kevin curious at a','show Mei neutral at b',...commands,'end'].join('\n'),assets);
describe('physical object interactions',()=>{
 it('reaches both hands with fixed bone lengths and clamps unreachable wrists',()=>{
  for(const hand of ['left','right'] as const){
   for(const point of [{x:120,y:274},{x:85,y:295},{x:180,y:260},{x:900,y:100}]){
    const solution=solveWrist(hand,point),arm=armGeometry(hand,solution.upper,solution.forearm);
    expect(Math.hypot(arm.ex-arm.x,arm.ey-arm.y)).toBeCloseTo(58);
    expect(Math.hypot(arm.ex-arm.wx,arm.ey-arm.wy)).toBeCloseTo(57);
    expect(Math.hypot(arm.wx-arm.x,arm.wy-arm.y)).toBeLessThanOrEqual(113.001);
    if(!solution.clamped){expect(arm.wx).toBeCloseTo(point.x);expect(arm.wy).toBeCloseTo(point.y);}
   }
  }
  const shared=contactPhase('give',1300);
  expect(shared).toMatchObject({giver:1,receiver:1,phase:'shared-contact',owner:'giver'});
  expect(contactPhase('give',1450).owner).toBe('receiver');
  expect(contactPhase('withdraw',760)).toMatchObject({owner:'giver',giver:0,receiver:0});
 });
 it('replays the feint, shared grip, inscription and clean page from a saved branch',()=>{
  const result=script('object pencil hold Mei','I: Ready.','object pencil offer Kevin','I: Here.','object pencil withdraw','I: Wait.',
   'object pencil give Kevin','I: All right.','object notes hold Kevin','object notes open','object notes poised','I: A moment.',
   'object notes write "Buy a pencil."','I: Finished.','object notes turn','I: Clean page.','object notes put a','I: Done.');
  expect(result.errors).toEqual([]);
  const story=result.story;
  let state=settleStory(story,initialStoryState(story));
  for(let i=0;i<8;i++){
   expect(replayStory(story,Array(i).fill(null),1)).toEqual(state);
   if(i===1)expect(state.stage.objects?.pencil).toMatchObject({holder:'Mei',offeredTo:'Kevin'});
   if(i===2)expect(state.stage.objects?.pencil.offeredTo).toBeUndefined();
   if(i===3)expect(activeContactCue(state.cues,state.stage.objects)).toMatchObject({action:'give',from:'Mei',to:'Kevin'});
   if(i===4)expect(state.stage.objects?.notes.poised).toBe(true);
   if(i===5)expect(state.stage.objects?.notes.inscription).toBe('Buy a pencil.');
   if(i===6)expect(state.stage.objects?.notes.inscription).toBeUndefined();
   if(i<7)state=advanceStory(story,state,null);
  }
  expect(state.stage.objects?.notes).toEqual({state:'open',mark:'a'});
 });
 it('validates both sides of an exchange and both tools for writing',()=>{
  for(const commands of [
    ['object pencil withdraw'],['object pencil offer Mei'],['object pencil hold Mei','object pencil give Mei'],
    ['object pencil open'],['object pencil hold Mei','object notes hold Mei','object notes write "No."'],
    ['object notes hold Mei','object notes open','object notes poised'],['object notes turn'],
    ['object notes hold Mei','object book hold Mei'],
    ['object pencil hold Mei','choice route','option a "Offer" -> a','option b "Keep" -> b','label a','object pencil offer Kevin','goto join','label b','I: Wait.','label join','object pencil withdraw']
   ])expect(script(...commands,'I: Here.').errors.length,commands.join('/')).toBeGreaterThan(0);
  const {story,errors}=script('object pencil hold Mei','I: Ready.','object pencil give Kevin','object pencil put a','I: On the desk.');
  expect(errors).toEqual([]);
  const final=replayStory(story,[null],1);
  expect(activeContactCue(final.cues,final.stage.objects)).toBeUndefined();
 });
});
