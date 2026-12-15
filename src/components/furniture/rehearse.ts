import {compileStory,initialStoryState,settleStory,advanceStory,type StoryPackage} from '../../../functions/learning-content/src/story-engine.js';

import {CHAIR_ACTIONS,CHAIR_STYLES,type ChairAction,type ChairStyle} from '../../../functions/learning-content/src/chair-motion.js';
export {CHAIR_ACTIONS as chairActions,CHAIR_STYLES as chairMoods};
export type ChairMood=ChairStyle;
export interface ChairTake {actor:string;side:'left'|'right';action:ChairAction;mood:ChairMood;profile:string}
export function chairCommand({actor,side,action,mood,profile}:ChairTake,object='visitor_chair'){
 return 'chair '+actor+' '+object+' '+action+' '+mood+' from '+side+(profile==='auto'?'':' as '+profile);
}
export function rehearseChair(pack:StoryPackage,settings:ChairTake,legacy=false){
 const {actor,side,action}=settings,other=actor==='Hepting'?'Mei':'Hepting';
 const lines=['story 2','scene interview','show '+actor+' neutral at entry_'+side,'show '+other+' neutral at interviewer','look '+other+' '+actor,'camera wide cut','I: Ready.'];
 if(!legacy&&['lean','stand'].includes(action))lines.push(chairCommand({...settings,action:'sit'}),'I: Seated.');
 if(legacy)lines.push('place '+actor+' at chair','rest '+actor+' seated');else lines.push(chairCommand(settings));
 lines.push('I: Rehearsal.','end');
 const take={...pack,script:lines.join('\n')};
 if(legacy){
  const room=structuredClone(pack.assets.backgrounds.interview);delete room.stage.objects.visitor_chair;
  take.assets={...pack.assets,backgrounds:{interview:room}};
 }
 const {story,errors}=compileStory(take.script,take.assets);if(!story||errors.length)throw Error(errors[0]?.message||'The chair could not be staged.');
 let previous=settleStory(story,initialStoryState(story,1));
 if(!legacy&&['lean','stand'].includes(action))previous=advanceStory(story,previous,null);
 const state=advanceStory(story,previous,null);
 return {pack:take,previous,state,current:story.nodes[state.cursor]};
}
