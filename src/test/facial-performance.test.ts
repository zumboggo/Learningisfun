import {describe,expect,it} from 'vitest';
import {actingAt,actingDirection,FACE_REST,INTENTIONS,PERFORMANCE_PROFILES,sampleIntention,suggestListening} from '../../functions/learning-content/src/facial-performance.js';

describe('reader-controlled facial performances',()=>{
 it('scopes concurrent directions to one readable line and leaves old scripts playable',()=>{
  const source=['story 2','# acting Kevin polite-disbelief','# ordinary comment',
   '# acting Mei deadpan','# acting Kevin search-memory strong','I: The pencil stopped.',
   'I: A second passed.','# acting Mei unknown','Mei: Yes?'];
  expect(actingAt(source,{line:6,type:'say'})).toEqual({
   Kevin:{intention:'search-memory',intensity:'strong'},Mei:{intention:'deadpan',intensity:'normal'},
  });
  expect(actingAt(source,{line:7,type:'say'})).toEqual({});
  expect(actingAt(source,{line:9,type:'say'})).toEqual({});
  expect(actingDirection('Kevin','search-memory','strong')).toBe(source[4]);
  expect(actingDirection('Kevin\nI: Leap','deadpan')).toBe('');
 });
 it('keeps every profile, intensity and staged drawing inside its control range on long holds',()=>{
  for(const profile of Object.values(PERFORMANCE_PROFILES))for(const [intention,clip] of Object.entries(INTENTIONS)){
   const cue={intention,intensity:'strong' as const};
   expect(sampleIntention(cue,0,profile)).toEqual(FACE_REST);
   for(const stage of clip.stages){
    const pose=sampleIntention(cue,stage.at*profile.tempo,profile);
    expect(Object.values(pose).every(n=>Number.isFinite(n)&&Math.abs(n)<=1)).toBe(true);
   }
   const end=clip.stages.at(-1)!.at*profile.tempo;
   expect(sampleIntention(cue,end,profile)).toEqual(sampleIntention(cue,end+300_000,profile));
  }
 });
 it('lets the same joke surface through different limbs at different times',()=>{
  const cue={intention:'dry-amusement',intensity:'normal' as const};
  const young=sampleIntention(cue,560,PERFORMANCE_PROFILES['quick-thinking']);
  const still=sampleIntention(cue,560,PERFORMANCE_PROFILES.deliberate);
  expect(young.raise).toBeGreaterThan(.65);
  expect(still.raise).toBe(0);
  expect(still.look).toBeGreaterThan(.7);
  expect(still.smile).toBeLessThan(young.smile);
  expect(sampleIntention(cue,1650,PERFORMANCE_PROFILES.deliberate).smile).toBeGreaterThan(.3);
 });
 it('preserves a full deliberate blink and schedules different deliveries of the same thought',()=>{
  const cue={intention:'deadpan',intensity:'subtle' as const};
  for(const profile of Object.values(PERFORMANCE_PROFILES)){
   expect(sampleIntention(cue,848*profile.tempo,profile).lids).toBe(-1);
   expect(sampleIntention(cue,1500,profile).lids).toBeGreaterThan(-.8);
  }
  expect(sampleIntention({intention:'polite-disbelief',intensity:'normal'},800,PERFORMANCE_PROFILES.mei))
   .not.toEqual(sampleIntention({intention:'polite-disbelief',intensity:'normal'},800,PERFORMANCE_PROFILES.kevin));
  expect(suggestListening('neutral')).toBeUndefined();
 });
});
