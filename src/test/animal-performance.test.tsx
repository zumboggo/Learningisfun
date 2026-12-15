import {afterEach,expect,it} from 'vitest';
import {cleanup,render} from '@testing-library/react';
import StoryStage from '../components/animated/StoryStage';
import {compileStory,replayStory,type StoryPackage} from '../../functions/learning-content/src/story-engine.js';
import {ANIMAL_DURATIONS,ANIMAL_END,animalError,carrierReachPoint,sampleAnimal,type AnimalAction,type AnimalFrame,type AnimalPhase} from '../../functions/learning-content/src/animal-motion.js';
import visitor from '../../public/stories/animated/rigs/kevin-cartoon.json';
import companion from '../../public/stories/animated/rigs/victor-tabby.json';
import room from '../../public/stories/animated/sets/consulate-departure/set.json';

afterEach(cleanup);
const cast={Visitor:visitor,Victor:companion};
const stage={...room.stage,objects:{...room.stage.objects,book:{kind:'book',mark:'packing',x:30,y:91,depth:66}}};
const assets={characters:cast,backgrounds:{room:{...room,stage}}};
const actions:AnimalAction[]=['notice','brace','dodge','settle','discard','handle'];
const cue=(a:AnimalAction)=>'animal Visitor Victor carrier '+a;
const make=(lines:string[])=>['story 2','scene room','show Visitor neutral at packing','I: Ready.',...lines,'end'].join('\n');
const script=make(actions.flatMap(a=>[...(a==='handle'?['walk Visitor to door']:[]),cue(a),'I: '+a+'.']));
const pack:StoryPackage={format:2,title:'Departure',description:'Carrier test',profile:'standalone',script,quiz:[],assets};
const distance=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y);
const paw=(f:AnimalFrame,id:string)=>{
 const angle=f.cat.tilt*Math.PI/180,p=f.cat.paws[id];
 return {x:f.cat.x+p.x*Math.cos(angle)-p.y*Math.sin(angle),y:f.cat.y+p.x*Math.sin(angle)+p.y*Math.cos(angle)};
};

it('holds four planted feet through anticipation, releases in order, and sustains two separately solved supports',()=>{
 const initial=sampleAnimal(),firstLift:number[]=[];
 for(const id of ['foreNear','foreFar','hindNear','hindFar']){
  const floor=paw(initial,id);
  for(let ms=0;ms<=1960;ms+=28)expect(distance(paw(sampleAnimal({action:'brace',ms}),id),floor)).toBeLessThan(.001);
  for(let ms=1960;ms<3600;ms+=12)if(distance(paw(sampleAnimal({action:'brace',ms}),id),floor)>.5){firstLift.push(ms);break;}
 }
 expect(firstLift).toHaveLength(4);expect(firstLift).toEqual([...firstLift].sort((a,b)=>a-b));
 expect(new Set(firstLift).size).toBe(4);
 for(const action of actions)for(let ms=0;ms<=ANIMAL_DURATIONS[action];ms+=17){
  const f=sampleAnimal({action,ms});
  if(f.lockLeft>.999)expect(f.leftArm.gap).toBeLessThan(.001);
  if(f.lockRight>.999)expect(f.rightArm.gap).toBeLessThan(.001);
 }
 const supported=sampleAnimal({action:'brace',ms:3100});
 expect(supported.leftContact).toBe(1);expect(supported.rightContact).toBe(1);
 expect(distance(supported.leftArm.actual,supported.rightArm.actual)).toBeGreaterThan(48);
});

it('gives the reaching paw a narrow gap and pulls the taped hand clear before the recovery',()=>{
 const gap=(ms:number)=>{const f=sampleAnimal({action:'dodge',ms});return distance(paw(f,'foreNear'),f.leftArm.actual);};
 const least=Math.min(...Array.from({length:61},(_,i)=>gap(800+i*5)));
 expect(least).toBeGreaterThan(6);expect(least).toBeLessThan(21);
 expect(gap(1400)).toBeGreaterThan(125);
});

it('keeps cue endpoints identical to restored holds, the closed gate follows the lift, and the grounded lever stays fixed',()=>{
 let phase:AnimalPhase='free',discarded=false;
 for(const action of actions){
  expect(animalError(action,phase)).toBeNull();
  expect(sampleAnimal({action,ms:0,discarded})).toEqual(sampleAnimal({phase,discarded}));
  const f=sampleAnimal({action,ms:ANIMAL_DURATIONS[action],discarded});phase=ANIMAL_END[action];discarded ||= action==='discard';
  expect(f).toEqual(sampleAnimal({phase,discarded}));
  if(phase==='carried'||phase==='at-door'){
   expect(f.gate).toBe(1);expect(f.contained).toBe(true);expect(f.tin.visible).toBe(false);
   expect(distance(f.rightArm.actual,f.handle)).toBeLessThan(.001);
  }
  if(phase==='at-door')expect(distance(f.leftArm.actual,carrierReachPoint)).toBeLessThan(.001);
 }
 expect(sampleAnimal({action:'lift'})).toEqual(sampleAnimal({phase:'boxed'}));
 expect(sampleAnimal({action:'lift',ms:1600})).toEqual(sampleAnimal({phase:'carried'}));
 const tinA=sampleAnimal({action:'discard',ms:1170}).tin,tinB=sampleAnimal({action:'discard',ms:1400}).tin;
 expect(tinB.x).toBeLessThan(tinA.x);expect(tinB.y).toBeLessThan(tinA.y);
});

it('rejects a wrong station, loose animal, premature walk, skipped step or handler who has both hands occupied',()=>{
 expect(compileStory(script,assets).errors).toEqual([]);
 for(const lines of [[cue('brace')],['place Visitor at door',cue('notice')],['show Victor neutral at visitor',cue('notice')],[cue('notice'),'walk Visitor to door'],['object book hold Visitor',cue('notice')],[cue('notice'),'object book hold Visitor']]){
  expect(compileStory(make(lines),assets).errors.length).toBeGreaterThan(0);
 }
});

it('normal entry rehearses the new cue; bookmarks, skip-ahead and reduced motion show the committed gate and animal',()=>{
 const {story}=compileStory(script,assets);
 const state=replayStory(story,[null,null,null],1),props={pack,state,current:story.nodes[state.cursor],speaking:false,reduced:false};
 expect(state.stage.objects?.carrier.pet).toEqual({actor:'Visitor',animal:'Victor',phase:'startled',discarded:false});
 const view=render(<StoryStage {...props} rehearsalMs={940}/>);
 const op=()=>view.container.querySelector('[data-animal-operator]')!;
 expect(op().getAttribute('data-animal-ms')).toBe('940');
 view.rerender(<StoryStage {...props} restoreChair/>);
 expect(op().getAttribute('data-animal-action')).toBe(null);
 expect(view.container.querySelectorAll('[data-cat-drawing]')).toHaveLength(1);
 const end=replayStory(story,[null,null,null,null,null,null],1);
 const ended={...props,state:end,current:story.nodes[end.cursor]};
 view.rerender(<StoryStage {...ended} reduced/>);
 expect(op().getAttribute('data-animal-ms')).toBe('1350');expect(op().getAttribute('data-animal-phase')).toBe('at-door');
 view.rerender(<StoryStage {...ended} restoreChair/>);
 expect(op().getAttribute('data-animal-action')).toBe(null);
 expect(view.container.querySelector('[data-carrier-gate]')?.getAttribute('data-carrier-gate')).toBe('1.000');
 expect(view.container.querySelector('[data-tuna-tin]')).toBe(null);
 expect(view.container.querySelector('[data-exit-socket]')).toBeTruthy();
});
