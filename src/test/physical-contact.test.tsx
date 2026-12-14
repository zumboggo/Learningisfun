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

describe('surface choreography and recovery',()=>{
 const props={
  pencil:{...pencil,surface:{angle:-8}},
  note:{...pencil,kind:'note',surface:{angle:0},inscription:'See you tomorrow.'},
  notebook:{...pencil,kind:'notebook',state:'open',surface:{angle:4}},
  stack:{...pencil,kind:'book-stack'},atlas:{...pencil,kind:'book',on:'stack'},
  chair:{...pencil,kind:'chair',surface:{angle:0}},
  door:{...pencil,kind:'door'}
 };
 const stage={marks:{a,b},objects:props,layers:[{id:'leaf',src:'door.webp',x:40,y:20,width:10,height:40,depth:48,hinge:'left',when:{object:'door',state:'closed'}}]};
 const run=(...lines:string[])=>compileStory(['story 2','scene room','show Kevin neutral at a','show Mei neutral at b',...lines,'end'].join('\n'),{characters:assets.characters,backgrounds:{room:{stage}}});
 it('preserves each committed endpoint through a seeded reader replay',()=>{
  const {story,errors}=run('I: Ready.','object pencil pickup Kevin left','I: Up.','object pencil examine','I: It is sharp.',
   'object pencil return','I: Down.','object note pickup Mei','I: Paper.','object note open','I: Message.','object note tuck notebook','I: Save it.',
   'object chair slide Kevin to b','I: Here.','object door operate Mei open','I: Come in.');
  expect(errors).toEqual([]);
  let state=settleStory(story,initialStoryState(story,11));
  for(let step=1;step<=8;step++){
   state=advanceStory(story,state,null);
   expect(replayStory(story,Array(step).fill(null),11)).toEqual(state);
   const c=activeContactCue(state.cues,state.stage.objects);
   expect(c).toBeDefined();
   if(step===1)expect(state.stage.objects?.pencil).toMatchObject({holder:'Kevin',hand:'left'});
   if(step===3)expect(state.stage.objects?.pencil).toEqual({mark:'b',state:'closed'});
   if(step===5)expect(c.action).toBe('unfold');
   if(step===6)expect(state.stage.objects?.note).toMatchObject({container:'notebook',inscription:'See you tomorrow.'});
   if(step===7)expect(state.stage.objects?.chair.mark).toBe('b');
   if(step===8)expect(state.stage.objects?.door.state).toBe('open');
  }
 });
 it('keeps a loaded stack together then commits only the slipping volume to the receiver',()=>{
  const {story,errors}=run('object stack hold Kevin','object atlas hold Kevin','I: Steady.','object atlas catch Mei','I: Got it.');
  expect(errors).toEqual([]);
  const loaded=settleStory(story,initialStoryState(story));
  expect(loaded.stage.objects?.stack.hand).toBe(loaded.stage.objects?.atlas.hand);
  const caught=advanceStory(story,loaded,null);
  expect(caught.stage.objects?.stack.holder).toBe('Kevin');
  expect(caught.stage.objects?.atlas.holder).toBe('Mei');
 });
 it('requires a free object and an appropriate attachment at compile time',()=>{
  for(const cmd of ['object chair pickup Kevin','object pencil examine','object note tuck notebook','object pencil operate Mei open','object atlas pickup Kevin']){
   expect(run(cmd,'I: Check.').errors.length).toBeGreaterThan(0);
  }
  expect(run('object pencil hold Mei','object notebook hold Mei','object door operate Mei open','I: Check.').errors.map(e=>e.message)).toContain('Free a hand before this interaction');
  expect(run('object stack hold Mei','object atlas hold Mei','object door operate Mei open','I: Check.').errors).toEqual([]);
  expect(contactPhase('pickup',875).attached).toBe(false);
  expect(contactPhase('pickup',880).attached).toBe(true);
  expect(contactPhase('return',1299).attached).toBe(true);
  expect(contactPhase('return',1300).attached).toBe(false);
 });
});
