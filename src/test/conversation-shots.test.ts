import {describe,expect,it} from 'vitest';
import {compileStory,initialStoryState,settleStory} from '../../functions/learning-content/src/story-engine.js';
import {actingAt,FACE_REST,PERFORMANCE_PROFILES,sampleIntention} from '../../functions/learning-content/src/facial-performance.js';
import {deskTouchAt,wristAngles} from '../components/animated/conversation-contact';

const assets={characters:{Visitor:{expressions:{neutral:{src:'a'}}},Host:{expressions:{neutral:{src:'b'}}}},backgrounds:{}};
const source=(camera:string)=>['story 2','show Visitor neutral left','show Host neutral right',camera,'I: Wait.','end'].join('\n');
describe('conversation framing and desk contact',()=>{
 it.each([['camera detail Host eye over 1.1',{anchor:'eye',duration:1.1}],['camera negative Visitor right cut',{space:'right',duration:0}],['camera medium-two Visitor Host cut',{otherActor:'Host'}]])('%s survives settling to its readable beat',(line,expected)=>{
  const {story,errors}=compileStory(source(String(line)),assets);expect(errors).toEqual([]);
  expect(settleStory(story!,initialStoryState(story!,1)).stage.camera).toMatchObject(expected as object);
 });
 it.each(['camera detail Host hands-down cut','camera negative Visitor middle','camera medium-two Visitor Visitor cut','camera detail Unknown eye'])('rejects invalid direction %s',line=>{
  expect(compileStory(source(line),assets).errors.length).toBeGreaterThan(0);
 });
 it('keeps contact line-local, tolerates old episodes and preserves anatomical side',()=>{
  const lines=['# touch Visitor right Host desk','# acting Visitor trust-through-fear','I: Wait.','Host: Yes.'];
  expect(deskTouchAt([],127)).toBeUndefined();expect(deskTouchAt(lines,3)).toEqual({actor:'Visitor',hand:'right',partner:'Host'});expect(deskTouchAt(lines,4)).toBeUndefined();
  const reach=wristAngles(126,268,'left'),radians=Math.PI/180;
  expect(76-58*Math.sin(reach.upper*radians)-57*Math.sin((reach.upper+reach.forearm)*radians)).toBeCloseTo(126);
  expect(wristAngles(900,0,'right').gap).toBeGreaterThan(0);
 });
 it('delays a reaction until the reader has reached its cue and holds the final pose',()=>{
  const cue=actingAt(['# acting Visitor wait-for-answer subtle after 350','Host: Just salsa.'],{type:'say',line:2}).Visitor;
  expect(sampleIntention(cue,340,PERFORMANCE_PROFILES.guarded)).toEqual(FACE_REST);
  expect(sampleIntention(cue,880)).not.toEqual(FACE_REST);
  expect(sampleIntention(cue,10000)).toEqual(sampleIntention(cue,60000));
 });
});
