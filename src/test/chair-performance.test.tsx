import {readFileSync} from 'node:fs';
import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,render} from '@testing-library/react';
import {advanceStory,compileStory,replayStory,type StoryPackage,type StoryState} from '../../functions/learning-content/src/story-engine.js';
import {CHAIR_DEFAULTS,CHAIR_PHASES,CHAIR_STYLES,chairDuration,chairRigProfile,sampleChair} from '../../functions/learning-content/src/chair-motion.js';
import {legGeometry} from '../components/animated/character-geometry';
import StoryStage from '../components/animated/StoryStage';

const json=(path:string)=>JSON.parse(readFileSync(path,'utf8'));
const room=json('public/stories/animated/sets/interview-room/set.json');
const characters=Object.fromEntries(['Kevin','Mei','Hepting'].map(id=>[id,json('public/stories/animated/rigs/'+id.toLowerCase()+'-cartoon.json')]));
const cue=(action:string)=>'chair Kevin visitor_chair '+action;
const pack=(lines:string[],side='left'):StoryPackage=>({format:2,title:'Chair test',description:'Chair rehearsal.',profile:'standalone',quiz:[],
 assets:{characters,backgrounds:{room}},script:['story 2','scene room','show Kevin neutral at entry_'+side,'show Mei neutral at observer','I: Before.',...lines,'end'].join('\n')});
afterEach(()=>{cleanup();vi.useRealTimers();});

it('keeps at least one shoe on the ground and both bones attached across the furniture and intention range',()=>{
 for(const dimensions of [CHAIR_DEFAULTS,{seatHeight:115,seatDepth:86,backHeight:125,pullDistance:36,deskHeight:208},{seatHeight:141,seatDepth:116,backHeight:154,pullDistance:62,deskHeight:252}]){
  for(const style of CHAIR_STYLES){
   let prior=sampleChair({ms:0,style,furniture:dimensions});
   for(let ms=19;ms<=24600;ms+=19){
    const f=sampleChair({ms,style,furniture:dimensions});
    expect(Math.min(f.feet.left.lift,f.feet.right.lift)).toBe(0);
    for(const [i,side] of (['left','right'] as const).entries()){
     const foot=f.feet[side],offset=foot.x-f.root-(i?22:-22);
     const l=legGeometry(side,f.drop,offset,1,foot.lift);
     expect(Math.abs(Math.hypot(l.kx-l.x,l.ky-l.y)-109)).toBeLessThan(.00001);
     expect(Math.abs(Math.hypot(l.fx-l.kx,l.fy-l.ky)-109)).toBeLessThan(.00001);
     expect(Math.abs(f.root+l.fx-120-foot.x)).toBeLessThan(.00001);
     if(foot.lift===0&&prior.feet[side].lift===0)expect(foot.x).toBeCloseTo(prior.feet[side].x,7);
    }
    if(f.grip===1)expect(f.arms.right.error).toBeLessThan(.001);
    if(ms>=9600&&ms<15250)expect(f.drop+365).toBeCloseTo(f.seatY+f.compression,6);
    prior=f;
   }
  }
 }
 expect(CHAIR_PHASES).toHaveLength(21);
 const exit=sampleChair({ms:24600});
 expect(Math.abs(exit.chairX)).toBe(0);
 expect(exit).toMatchObject({root:-305,exitTurn:1});
},20000);

it('joins a held interruption, seat, lean and stand on matching body and sole positions',()=>{
 for(const profile of ['kevin','mei','hepting'] as const){
  const hover=sampleChair({ms:10700,action:'hesitate',style:'nervous',profile});
  const resume=sampleChair({ms:0,action:'sit',fromPhase:'ready',fromStyle:'nervous',style:'relaxed',profile});
  expect(hover.sitting).toBeGreaterThan(.2);
  expect(hover.drop+365).toBeLessThan(hover.seatY-16);
  for(const key of ['root','drop','head','tilt','sitting'] as const)expect(resume[key]).toBeCloseTo(hover[key],6);
  expect(resume.feet).toEqual(hover.feet);
  for(let ms=0;ms<620;ms+=19){
   const join=sampleChair({ms,action:'sit',fromPhase:'ready',fromStyle:'nervous',style:'relaxed',profile});
   expect(Math.min(join.feet.left.lift,join.feet.right.lift)).toBe(0);
   if(ms>0&&ms<292)expect(join.feet.left.lift).toBeGreaterThan(0);
  }
  const seated=sampleChair({ms:chairDuration('sit','ready'),action:'sit',fromPhase:'ready',profile});
  const lean=sampleChair({ms:0,action:'lean',fromPhase:'seated',profile});
  const back=sampleChair({ms:chairDuration('lean','seated'),action:'lean',fromPhase:'seated',profile});
  const stand=sampleChair({ms:0,action:'stand',fromPhase:'seated',profile});
  for(const key of ['root','drop','tilt','head'] as const){
   expect(lean[key]).toBeCloseTo(seated[key]);
   expect(stand[key]).toBeCloseTo(back[key]);
   expect(stand[key]).toBeCloseTo(seated[key]);
  }
 }
});

it('starts a genuine mount with a cue and restores the same saved state to its held pose',()=>{
 const p=pack([cue('hesitate nervous from right'),'I: Halfway.','I: Stay there.',cue('sit relaxed'),'I: Seated.',cue('stand'),'I: Away.'],'right');
 const {story,errors}=compileStory(p.script,p.assets);
 expect(errors).toEqual([]);
 let state=replayStory(story,[],7);
 expect(state.stage.objects?.visitor_chair.chairSide).toBe('right');
 state=advanceStory(story,state,null);
 const props=(s:StoryState)=>({pack:p,state:s,current:story.nodes[s.cursor],speaking:false,reduced:false});
 vi.useFakeTimers();
 const fresh=render(<StoryStage {...props(state)}/>);
 const stage=()=>fresh.container.querySelector('[data-chair-phase]')!;
 expect(stage()).toHaveAttribute('data-chair-ms','0');
 act(()=>vi.advanceTimersByTime(200));
 expect(Number(stage().getAttribute('data-chair-ms'))).toBeGreaterThan(50);
 fresh.unmount();
 const view=render(<StoryStage {...props(replayStory(story,[null],7))} restoreChair/>);
 const active=()=>view.container.querySelector('[data-chair-phase]');
 expect(active()).toHaveAttribute('data-chair-done','true');
 const hover=view.container.querySelector('[data-chair-pelvis]')?.getAttribute('cy');
 state=advanceStory(story,state,null);
 view.rerender(<StoryStage {...props(state)} rehearsalMs={0}/>);
 expect(view.container.querySelector('[data-chair-pelvis]')?.getAttribute('cy')).toBe(hover);
 state=advanceStory(story,state,null);
 view.rerender(<StoryStage {...props(state)} rehearsalMs={0}/>);
 expect(view.container.querySelector('[data-chair-pelvis]')?.getAttribute('cy')).toBe(hover);
 view.rerender(<StoryStage {...props(state)} reduced/>);
 expect(active()).toHaveAttribute('data-chair-done','true');
 expect(Number(view.container.querySelector('[data-chair-pelvis]')?.getAttribute('cy'))).toBeGreaterThan(Number(hover));
 state=advanceStory(story,state,null);
 view.rerender(<StoryStage {...props(state)} restoreChair/>);
 expect(active()).toBeNull();
 expect(view.container.querySelectorAll('[data-chair-furniture]')).toHaveLength(1);
 expect(view.container.querySelector('[data-actor="Kevin"]')).toHaveAttribute('data-mark','entry_right');
});
it('rejects incompatible station use and eliminates superseded cues within a single beat',()=>{
 for(const lines of [[cue('stand')],[cue('sit'),cue('sit')],[cue('sit'),'chair Mei visitor_chair sit'],[cue('cycle from left'),cue('cycle from right')]]){
  const p=pack(lines);expect(compileStory(p.script,p.assets).errors.length).toBeGreaterThan(0);
 }
 const p=pack([cue('cycle'),'chair Mei visitor_chair sit','I: One chair.']);
 const {story,errors}=compileStory(p.script,p.assets);expect(errors).toEqual([]);
 const s=replayStory(story,[null],1);
 expect(s.cues?.filter(c=>c.type==='chair')).toHaveLength(1);
 expect(s.stage.actors.Mei.chair?.phase).toBe('seated');
});

it('selects cast direction by identity, with explicit direction available for other rigs',()=>{
 expect(chairRigProfile('the_visitor',characters.Hepting)).toBe('hepting');
 expect(chairRigProfile('the_reader',characters.Mei)).toBe('mei');
 expect(chairRigProfile('Kevin',{name:'The visitor'})).toBe('kevin');
 expect(chairRigProfile('Rae',{...characters.Hepting,name:'Rae'})).toBe('neutral');
 expect(chairRigProfile('Lin',{...characters.Mei,name:'Lin'})).toBe('neutral');
 expect(chairRigProfile('Lin',{name:'Lin',rig:{chairProfile:'mei'}})).toBe('mei');
 const p=pack([cue('sit as hepting'),'I: Listen.']);
 const {story,errors}=compileStory(p.script,p.assets);
 expect(errors).toEqual([]);expect(replayStory(story,[null],1).stage.actors.Kevin.chair?.profile).toBe('hepting');
});
