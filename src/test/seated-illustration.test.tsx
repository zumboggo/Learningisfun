import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,render} from '@testing-library/react';
import {compileStory,replayStory,type StoryPackage} from '../../functions/learning-content/src/story-engine.js';
import {CONTAINER_DURATIONS,containerEnd,containerError,illustrationError,sampleContainer,solveIllustratedArm,type ContainerAction,type ArmArt,type IllustrationDrawing,type XY} from '../../functions/learning-content/src/seated-illustration.js';
import StoryStage from '../components/animated/StoryStage';

const arm:ArmArt={shoulder:[165,173],elbow:[142,235],wrist:[138,319],upper:'M0 0L1 1Z',lower:'M1 1L2 2Z',originalHand:'M3 3L4 4Z',elbowSign:1};
const d={width:426.667,height:640,expression:'neutral',near:arm,far:{...arm,shoulder:[314,173],elbow:[312,262],wrist:[285,319],elbowSign:-1},head:'M0 0H50V50Z',torso:'M20 20V42Z',cutTether:'M40 40H42Z',repairs:[],pivot:[226,151],
 mouth:[216.3,104.1],mouthWidth:19.6,eyes:[{path:'M200 65L235 62L242 68Z',at:[231,65],size:1}],palette:{skin:'#877980',skinShadow:'#665966',nail:'#968899',cloth:'#514549',cuff:'#463b3e',ink:'#282328',tether:'#ffbb4e'},
 desk:{left:-130,right:393,back:306,front:345,wood:'#607279',rim:'#506369',shadow:'#30454a'},container:{id:'jar',width:26,height:37,home:[161,317],lidHome:[248,319],nearRest:[189,323],farRest:[260,315],sip:[216.3,104.1]},
 anchors:Object.fromEntries(['face','upper-body','eye','eyes','hands'].map(k=>[k,[110,40,60,35]]))} as IllustrationDrawing;
const art={name:'Seated visitor',expressions:{neutral:{src:'data:image/png;base64,AA=='}},rig:{version:1,preset:'seated-illustration-v1',drawing:d}};
const pack=(lines:string[]):StoryPackage=>({format:2,title:'Container rehearsal',description:'Test.',profile:'standalone',quiz:[],script:['story 2','scene room','show Visitor neutral at chair','camera wide cut','I: At the desk.',...lines,'end'].join('\n'),assets:{characters:{Visitor:art},backgrounds:{room:{name:'Room',stage:{marks:{chair:{x:62,y:91,scale:.8,depth:60}},objects:{jar:{kind:'jar',mark:'chair',x:56,y:56,depth:61}}}}}}});
const line=(a:string)=>'container Visitor jar '+a;
afterEach(()=>{cleanup();vi.useRealTimers();});

it('keeps sleeve lengths, cup and cap contacts, and the level returned glass through a continuous performance',()=>{
 expect(illustrationError(art.rig)).toBeNull();
 let prior={open:false,held:false};
 const dist=(a:XY,b:XY)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const path:ContainerAction[]=['indicate','take','open','sip','set-down'];
 for(const action of path){
  expect(containerError(action,prior)).toBeNull();
  for(let ms=0;ms<=CONTAINER_DURATIONS[action];ms+=13){
   const f=sampleContainer(d.container,prior,action,ms);
   for(const side of ['near','far'] as const){
    const limb=d[side],hand=f[side],shoulder:XY=side==='far'?[-6*f.lidGrip,4*f.lidGrip]:[0,0];
    const geometry=solveIllustratedArm(limb,hand.pin,hand.angle,27,shoulder);
    expect(dist(geometry.A,geometry.B)).toBeCloseTo(dist(limb.shoulder,limb.elbow),6);
    expect(dist(geometry.B,geometry.C)).toBeCloseTo(dist(limb.elbow,limb.wrist),6);
    if(hand.curl===1)expect(dist(geometry.pin,hand.pin)).toBeLessThan(.001);
   }
   if(action==='sip'&&f.drink===1){
    const w=d.container.width*.36,h=-d.container.height,r=f.tip*Math.PI/180;
    expect(f.jar[0]+w*Math.cos(r)-h*Math.sin(r)).toBeCloseTo(d.container.sip[0],6);
    expect(f.jar[1]+w*Math.sin(r)+h*Math.cos(r)).toBeCloseTo(d.container.sip[1],6);
    expect(f.lid).toEqual(d.container.lidHome);
   }
  }
  const final=sampleContainer(d.container,prior,action,CONTAINER_DURATIONS[action]);
  prior=containerEnd(action,prior);
  const held=sampleContainer(d.container,prior);
  expect(final.jar).toEqual(held.jar);expect(final.lid).toEqual(held.lid);expect(final.grip).toBe(held.grip);
  expect(final.near.pin[0]).toBeCloseTo(held.near.pin[0],6);
  expect(final.far.pin[1]).toBeCloseTo(held.far.pin[1],6);
 }
});

it('persists ownership and lid state across dialogue and restores the same committed state without replaying the opening',()=>{
 const p=pack([line('open'),'I: Lid off.','I: He watches.',line('sip'),'I: Sip.',line('set-down'),'I: Still.']);
 const {story,errors}=compileStory(p.script,p.assets);expect(errors).toEqual([]);
 const state=replayStory(story,[null],1),props={pack:p,state,current:story.nodes[state.cursor],speaking:false,reduced:false};
 expect(state.stage.objects?.jar).toMatchObject({state:'open',vessel:{actor:'Visitor',held:true}});
 vi.useFakeTimers();
 const view=render(<StoryStage {...props}/>);
 const drawing=()=>view.container.querySelector('[data-seated-illustration]')!;
 expect(drawing()).toHaveAttribute('data-container-ms','0');
 act(()=>vi.advanceTimersByTime(230));
 expect(Number(drawing().getAttribute('data-container-ms'))).toBeGreaterThan(100);
 view.rerender(<StoryStage {...props} motionPaused/>);
 const paused=drawing().getAttribute('data-container-ms');act(()=>vi.advanceTimersByTime(220));
 expect(drawing()).toHaveAttribute('data-container-ms',paused);
 view.rerender(<StoryStage {...props} restoreChair/>);
 expect(drawing()).toHaveAttribute('data-container-done','true');
 expect(drawing()).not.toHaveAttribute('data-container-action');
 const lid=view.container.querySelector('[data-container-lid]')?.getAttribute('transform');
 expect(view.container.querySelectorAll('[data-container-body]')).toHaveLength(1);
 for(const count of [2,3,4]){
  const s=replayStory(story,Array(count).fill(null),1);
  view.rerender(<StoryStage {...props} reduced state={s} current={story.nodes[s.cursor]}/>);
  expect(view.container.querySelector('[data-container-lid]')).toHaveAttribute('transform',lid);
 }
 expect(replayStory(story,Array(4).fill(null),1).stage.objects?.jar).toMatchObject({state:'open',vessel:{actor:'Visitor',held:false}});
});

it('requires a staged compatible performer, a reachable station and an open lid on every path',()=>{
 for(const lines of [[line('sip')],[line('set-down')],[line('open'),line('open')],['object jar open'],['container Visitor missing take'],['container Missing jar take']]){
  const p=pack(lines);expect(compileStory(p.script,p.assets).errors.length).toBeGreaterThan(0);
 }
 const p=pack(['choice choose','option a "A" -> a','option b "B" -> b','label a',line('open'),'I: Off.','goto meet','label b','I: Still closed.','label meet',line('sip'),'I: Sip.']);
 expect(compileStory(p.script,p.assets).errors.some(e=>e.message.includes('every path'))).toBe(true);
 expect(illustrationError({...art.rig,drawing:{...d,restraint:{bands:15,cord:false}}})).toBeTruthy();
});
