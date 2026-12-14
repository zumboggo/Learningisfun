import {compileStory,initialStoryState,settleStory,advanceStory,replayStory} from '../../functions/learning-content/src/story-engine.js';
import {captureRenderBeat,sampleRenderBeat} from '../../functions/learning-content/src/renderer-experiment.js';

export const starts=[0,3000,6000,9000,12000,15000,18000];
export const duration=20000;
export const pairs={primary:['Mei','Kevin'],recast:['Hepting','Lin']};
export function makeTake(assets,castName){
  const [giver,receiver]=pairs[castName];
  const lines=['story 2','scene library','show '+giver+' neutral at reader','rest '+giver+' seated','show '+receiver+' worried at table_end',
    'object pencil hold '+giver,'camera two '+receiver+' '+giver+' cut','look '+giver+' '+receiver,'look '+receiver+' at pencil',
    '# acting '+giver+' lean-in subtle','I: One pencil between them.',
    'object pencil offer '+receiver,'# acting '+receiver+' genuine-delight subtle','I: An empty hand opens.',
    'object pencil withdraw','# acting '+giver+' deadpan','# acting '+receiver+' fading-smile',giver+': What kind of emergency?',
    '# acting '+receiver+' nervous-smile','I: A moment to think.',
    'look '+receiver+' '+giver,'# acting '+receiver+' embarrassed-pride subtle',receiver+': I have to write it down before I forget.',
    'object pencil give '+receiver,'# acting '+giver+' reluctant-agreement',giver+': Take it.',
    'look '+receiver+' at pencil','I: This time the pencil changes hands.','end'];
  const pack={format:2,script:lines.join('\n'),assets,assessmentMode:'none',quiz:[],profile:'standalone',title:'The pencil exchange',description:''};
  const {story,errors}=compileStory(pack.script,assets);
  if(errors.length)throw Error(JSON.stringify(errors));
  let state=settleStory(story,initialStoryState(story,7));
  const beats=starts.map((_,i)=>{
    if(i)state=advanceStory(story,state,null);
    return {state,node:story.nodes[state.cursor],record:captureRenderBeat(story,state,lines)};
  });
  return {pack,story,beats,giver,receiver,restore(step){
    const restored=replayStory(story,Array(step).fill(null),7);
    return {state:restored,node:story.nodes[restored.cursor],record:captureRenderBeat(story,restored,lines)};
  }};
}
export function sampleTake(take,timeMs,settled=false,restored=null){
  const step=starts.findLastIndex(start=>timeMs>=start);
  const beat=restored || take.beats[step], local=timeMs-starts[step];
  const sample=sampleRenderBeat(beat.record,{elapsedMs:local,settled});
  return {timeMs,step,beat,local,poseTime:settled?6000:local,settled,sample,
    owner:sample.objects.pencil.holder,phase:sample.contact?.phase || 'held'};
}
