import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,renderHook} from '@testing-library/react';
import {walkingPose,WALK_PERIOD} from '../components/animated/activity-motion';
import {legGeometry} from '../components/animated/character-geometry';
import {EVERYDAY} from '../../functions/learning-content/src/acting-library.js';
import {performancePose,performanceDuration,useContinuousPose} from '../components/animated/acting-motion';
afterEach(()=>{cleanup();vi.useRealTimers();});
it('plants the stance foot at constant ground speed with fixed-length connected bones',()=>{
 for(const pace of Object.keys(WALK_PERIOD)){
  const period=WALK_PERIOD[pace];
  for(let t=0;t<period;t+=17){
   const pose=walkingPose(t,pace);
   expect(Math.min(pose.leftFootLift,pose.rightFootLift)).toBe(0);
   for(const side of ['left','right'] as const){
    const g=legGeometry(side,pose.bodyDrop,pose[`${side}FootX`],1,pose[`${side}FootLift`]);
    expect(Math.hypot(g.kx-g.x,g.ky-g.y)).toBeCloseTo(109,6);
    expect(Math.hypot(g.fx-g.kx,g.fy-g.ky)).toBeCloseTo(109,6);
    expect(g.fy).toBeLessThanOrEqual(566);
   }
  }
  const a=walkingPose(period*.6,pace),b=walkingPose(period*.7,pace);
  expect(a.leftFootLift).toBe(0);expect(b.leftFootLift).toBe(0);
  expect(b.leftFootX-a.leftFootX).toBeCloseTo(-9.6);
 }
});
it('keeps each shoe planted while a low surface reach shifts the hips',()=>{
 for(const side of ['left','right'] as const){
  const standing=legGeometry(side,0);
  for(const shift of [-28,19]){
   const lowered=legGeometry(side,144,0,side==='left'?-1:1,0,shift);
   expect([lowered.fx,lowered.fy]).toEqual([standing.fx,standing.fy]);
   expect(lowered.x-standing.x).toBe(shift);
   expect(Math.hypot(lowered.kx-lowered.x,lowered.ky-lowered.y)).toBeCloseTo(109,6);
   expect(Math.hypot(lowered.fx-lowered.kx,lowered.fy-lowered.ky)).toBeCloseTo(109,6);
  }
 }
});
it('keeps a planted ankle reachable even when the requested stance is too wide',()=>{
 const g=legGeometry('left',0,60);
 expect(g.fy).toBe(566);
 expect(Math.hypot(g.kx-g.x,g.ky-g.y)).toBeCloseTo(109);
 expect(Math.hypot(g.fx-g.kx,g.fy-g.ky)).toBeCloseTo(109);
});
it('interrupts an activity from its displayed pose and converges without blocking the reader',()=>{
 vi.useFakeTimers();
 const {result,rerender}=renderHook(({target,id,paused,reduced})=>useContinuousPose(target,id,reduced,paused),{initialProps:{target:{leftFootX:24,bodyDrop:8},id:'walk',paused:false,reduced:false}});
 rerender({target:{leftFootX:0,bodyDrop:0},id:'rest',paused:false,reduced:false});
 expect(result.current.leftFootX).toBe(24);
 act(()=>vi.advanceTimersByTime(200));
 expect(result.current.leftFootX).toBeGreaterThan(0);expect(result.current.leftFootX).toBeLessThan(24);
 const midway=result.current.leftFootX;
 rerender({target:{leftFootX:-24,bodyDrop:5},id:'react',paused:false,reduced:false});
 expect(result.current.leftFootX).toBe(midway);
 act(()=>vi.advanceTimersByTime(500));expect(result.current.leftFootX).toBe(-24);
 rerender({target:{leftFootX:12,bodyDrop:4},id:'walk',paused:true,reduced:false});
 act(()=>vi.advanceTimersByTime(500));expect(result.current.leftFootX).toBe(-24);
 rerender({target:{leftFootX:0,bodyDrop:0},id:'rest',paused:false,reduced:true});
 expect(result.current.leftFootX).toBe(0);
});

it('keeps the shoes planted throughout the weight-shift and recovery clips',()=>{
 for(const cue of ['find-footing','catch-breath']){
  const extent=performanceDuration(cue);
  const hips=[];
  for(let elapsed=0;elapsed<=extent;elapsed+=19){
   const pose=performancePose(cue,elapsed,{},{},EVERYDAY[cue].pose,1);
   hips.push(pose.pelvisX||0);
   for(const side of ['left','right'] as const){
    const leg=legGeometry(side,pose.bodyDrop||0,0,1,0,pose.pelvisX||0);
    const standing=legGeometry(side,0);
    expect([leg.fx,leg.fy]).toEqual([standing.fx,standing.fy]);
   }
  }
  expect(Math.max(...hips)).toBeGreaterThan(2);
  if(cue==='find-footing')expect(Math.min(...hips)).toBeLessThan(-5);
 }
});
