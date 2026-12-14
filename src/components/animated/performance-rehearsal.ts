import {advanceStory, compileStory, initialStoryState, settleStory, type StoryPackage} from '../../../functions/learning-content/src/story-engine.js';
import {INTENTIONS, type Intensity} from '../../../functions/learning-content/src/facial-performance.js';
import {DRAMATIC, dramaticDirections} from '../../../functions/learning-content/src/dramatic-direction.js';
import {EVERYDAY, everydayCommand} from '../../../functions/learning-content/src/acting-library.js';
import type {StageSet} from '../../../functions/learning-content/src/cinematic-stage.js';

export const repertoire = [
  {key:'exchange',label:'Offer, withdraw and pass',category:'Object contact'},
  {key:'give',label:'Pass an object',category:'Object contact'},
  {key:'write-page',label:'Write and turn the page',category:'Object contact'},
  ...Object.entries(DRAMATIC).map(([key,v])=>({key,label:v.label,category:'Dramatic direction'})),
  ...Object.entries(INTENTIONS).map(([key,v])=>({key:'face:'+key,label:v.label,category:v.category==='Listening'?'Active listening':'Facial acting'})),
  ...Object.keys(EVERYDAY).map(key=>({key,label:key.replaceAll('-',' '),category:'Everyday gestures'})),
];

export function makeRehearsal(room:StoryPackage['assets']['backgrounds'][string], characters:StoryPackage['assets']['characters'],
  lead:string, partner:string, key:string, shot:string, intensity:Intensity, object:string) {
  const set:StageSet=room.stage;
  const contact=key==='exchange'||key==='give';
  if(contact && (!object || !set.objects?.[object] || set.objects[object].kind==='door'))
    throw Error('Choose a location with a pencil, book or notebook for this interaction.');
  const writing=key==='write-page';
  const findKind=(kind:string)=>Object.entries(set.objects||{}).find(([,o])=>o.kind===kind)?.[0];
  const notebook=findKind('notebook'),pencil=findKind('pencil');
  if(writing && (!notebook || !pencil))throw Error('Writing needs a set with a notebook and a pencil.');
  const source=set.marks.reader || set.marks.student_desk_left || set.marks.room_center;
  // A matched pair of freestanding rehearsal marks is available in every set.
  // Actual episode insertion always validates the author's own blocking and ownership.
  const marks={...set.marks, rehearsal_a:{...source,x:source.x+6.5,y:88,scale:.8,depth:71},
    rehearsal_b:{...source,x:source.x-6.5,y:88,scale:.8,depth:70}};
  const pack:StoryPackage={format:2,title:'Performance rehearsal',description:'',profile:'standalone',quiz:[],assessmentMode:'none',
    assets:{backgrounds:{room:{...room,stage:{...set,marks}}},characters},script:''};
  const base=['story 2','label rehearsal','scene room','show '+lead+' neutral at rehearsal_a','show '+partner+' neutral at rehearsal_b',
    'look '+lead+' '+partner,'look '+partner+' '+lead];
  if(contact)base.push('object '+object+' hold '+lead);
  if(writing)base.push('place '+lead+' at '+set.objects![notebook!].mark,'rest '+lead+' seated','object '+pencil+' hold '+lead,
    'object '+notebook+' hold '+lead,'object '+notebook+' open','look '+lead+' down');
  const camera=shot==='automatic'?(writing?'insert':contact?'two':'medium'):shot;
  base.push('camera '+(camera==='wide'?'wide':camera==='insert'?'insert '+notebook:camera==='two'||camera==='shoulder'?camera+' '+lead+' '+partner:camera+' '+lead)+' cut','I: Ready.');
  function compile(lines:string[]) {
    const {story,errors}=compileStory([...lines,'end'].join('\n'),pack.assets);
    if(errors.length || !story)throw Error(errors[0]?.message || 'This rehearsal could not be staged.');
    return story;
  }
  const setup=compile(base);
  const initial=settleStory(setup,initialStoryState(setup,1));
  let groups:{cue:string;caption:string}[];
  if(contact){
    const choices=key==='exchange'?['offer','withdraw','give']:['give'];
    groups=choices.map(action=>({cue:'object '+object+' '+action+(action==='withdraw'?'':' '+partner),
      caption:action==='offer'?lead+' offers the '+object+'.':action==='withdraw'?lead+' pulls it back.':partner+' takes the '+object+'.'}));
  }else if(writing){
    groups=[{cue:'object '+notebook+' poised',caption:'The pencil touches the page.'},
      {cue:'object '+notebook+' write "One more thought."',caption:lead+' writes a reminder.'},
      {cue:'object '+notebook+' turn',caption:lead+' turns to a clean page.'}];
  }else if(Object.hasOwn(EVERYDAY,key)){
    groups=[{cue:everydayCommand(lead,key),caption:EVERYDAY[key].description}];
  }else{
    const intention=key.startsWith('face:')?key.slice(5):key;
    const directions=dramaticDirections({pack,state:initial,key:intention,lead,partner,intensity});
    groups=[{cue:shot==='automatic'?directions:directions.split('\n').filter(l=>!l.startsWith('camera ')).join('\n'),
      caption:INTENTIONS[intention]?.description || DRAMATIC[intention].label}];
  }
  const lines=[...base,...groups.flatMap(g=>[g.cue,'I: '+g.caption])];
  pack.script=[...lines,'end'].join('\n');
  const story=compile(lines);
  let state=settleStory(story,initialStoryState(story,1));
  const steps=groups.map(g=>{
    const previous=state;
    state=advanceStory(story,state,null);
    return {...g,state,previous,current:story.nodes[state.cursor],previousNode:story.nodes[previous.cursor]};
  });
  return {pack,steps};
}
