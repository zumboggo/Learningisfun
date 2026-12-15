import {compileStory,replayStory,advanceStory,type StoryPackage,type StoryState} from '../../functions/learning-content/src/story-engine.js';
import {chairDuration} from '../../functions/learning-content/src/chair-motion.js';

export interface Probe {id:string;label:string;seconds:number;pack:StoryPackage;story:ReturnType<typeof compileStory>['story'];steps:(string|null)[];state:StoryState}
export function makeProbes(assets:StoryPackage['assets']){
 const opening=['scene alcove','show Kevin neutral at entry_left','show Hepting neutral at interviewer','camera wide cut'];
 const hand=['scene reading','show Mei neutral at writer','show Kevin curious at reader','object pencil hold Mei','camera two Mei Kevin cut'];
 const group=['scene hall','object door open','show Mei neutral at right_jamb','show Kevin neutral at left_jamb','show Hepting neutral at right_approach','camera wide cut'];
 const script=(stage:string[],actions:string[])=>['story 2',...stage,'I: Ready.',...actions,'I: Hold.','end'].join('\n');
 const drafts=[
  {id:'walk',label:'Walking through the doorway',seconds:4,script:script(group,['walk Hepting to inside'])},
  {id:'chair',label:'Continuous chair performance',seconds:chairDuration('cycle')/1000,script:script(opening,['chair Kevin visitor_chair cycle relaxed from left'])},
  {id:'handoff',label:'Pencil handoff',seconds:3,script:script(hand,['object pencil give Kevin'])},
  {id:'face',label:'Facial reaction in close-up',seconds:3,script:script(opening,['camera extreme Kevin cut','# acting Kevin instant-regret subtle'])},
  {id:'three',label:'Three actors with window light',seconds:4,script:script(group,['look Kevin Mei','look Mei Hepting','# acting Hepting suppress-laugh subtle'])},
  {id:'rapid',label:'Rapid advance and restore',seconds:3,script:[...['story 2',...group],...Array.from({length:14},(_,i)=>(i%2?'Mei':'Kevin')+': '+(i+1)+'.'),'end'].join('\n')},
  {id:'pause',label:'Pause and resume a reach',seconds:4,script:script(hand,['object pencil give Kevin'])},
  {id:'hold',label:'Reading hold with environmental motion',seconds:8,script:script(group,['look Mei Kevin'])},
 ];
 return drafts.map(d=>{
  const pack:StoryPackage={format:2,title:d.label,description:'',profile:'standalone',assessmentMode:'none',quiz:[],assets,script:d.script};
  const {story,errors}=compileStory(d.script,assets);if(errors.length||!story)throw Error(d.label+' · '+errors[0]?.message);
  const steps=[null],state=advanceStory(story,replayStory(story,[],5),null);return {...d,pack,story,steps,state};
 });
}
export function frameSummary(values:number[]){
 const ordered=[...values].sort((a,b)=>a-b),round=(n:number)=>Number(n.toFixed(2)),at=(p:number)=>ordered.length?round(ordered[Math.floor((ordered.length-1)*p)]):null;
 return {frames:ordered.length,medianMs:at(.5),p95Ms:at(.95),p99Ms:at(.99),worstMs:at(1),over50ms:ordered.filter(n=>n>50).length};
}
