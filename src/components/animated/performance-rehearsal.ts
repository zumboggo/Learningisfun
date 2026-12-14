import {advanceStory, compileStory, initialStoryState, settleStory, type StoryPackage} from '../../../functions/learning-content/src/story-engine.js';
import {INTENTIONS, type Intensity} from '../../../functions/learning-content/src/facial-performance.js';
import {DRAMATIC, dramaticDirections} from '../../../functions/learning-content/src/dramatic-direction.js';
import {EVERYDAY, everydayCommand} from '../../../functions/learning-content/src/acting-library.js';
import type {StageSet} from '../../../functions/learning-content/src/cinematic-stage.js';

export const repertoire = [
  {key:'surface-cycle',label:'Pick up, examine and return',category:'Furniture and surfaces'},
  {key:'door-handle',label:'Take the handle and open the door',category:'Furniture and surfaces'},
  {key:'slide',label:'Slide across a surface',category:'Furniture and surfaces'},
  {key:'exchange',label:'Offer, withdraw and pass',category:'Object contact'},
  {key:'give',label:'Pass an object',category:'Object contact'},
  {key:'write-page',label:'Write and turn the page',category:'Object contact'},
  ...Object.entries(DRAMATIC).map(([key,v])=>({key,label:v.label,category:'Dramatic direction'})),
  ...Object.entries(INTENTIONS).map(([key,v])=>({key:'face:'+key,label:v.label,category:v.category==='Listening'?'Active listening':'Facial acting'})),
  ...Object.keys(EVERYDAY).map(key=>({key,label:key.replaceAll('-',' '),category:'Everyday gestures'})),
];

export function makeRehearsal(room:StoryPackage['assets']['backgrounds'][string], characters:StoryPackage['assets']['characters'],
  lead:string, partner:string, key:string, shot:string, intensity:Intensity, object:string,
  options:{leadMark?:string;partnerMark?:string;observer?:string;observerMark?:string;hand?:string;destination?:string}={}) {
  const set:StageSet=room.stage;
  const surface=key==='surface-cycle',door=key==='door-handle',slide=key==='slide';
  const def=set.objects?.[object];
  if((surface||slide)&&!def?.surface)throw Error('Select an object with a surface anchor in this location.');
  if(door&&def?.kind!=='door')throw Error('Choose a location with a hinged door.');
  const contact=key==='exchange'||key==='give';
  if(contact && (!object || !set.objects?.[object] || set.objects[object].kind==='door'))
    throw Error('Choose a location with a pencil, book or notebook for this interaction.');
  const writing=key==='write-page';
  const findKind=(kind:string)=>Object.entries(set.objects||{}).find(([,o])=>o.kind===kind)?.[0];
  const notebook=findKind('notebook'),pencil=findKind('pencil');
  if(writing && (!notebook || !pencil))throw Error('Writing needs a set with a notebook and a pencil.');
  const source=set.marks.reader || set.marks.student_desk_left || set.marks.room_center || Object.values(set.marks)[0];
  // A matched pair of freestanding rehearsal marks is available in every set.
  // Actual episode insertion always validates the author's own blocking and ownership.
  const marks:StageSet['marks']={...set.marks, rehearsal_a:{...source,x:source.x+6.5,y:88,scale:.8,depth:71},
    rehearsal_b:{...source,x:source.x-6.5,y:88,scale:.8,depth:70}};
  const leadMark=options.leadMark||((surface||door||slide)&&def?def.mark:'rehearsal_a');
  // Give the working hand a clear silhouette. Keep the partner behind and away
  // from the actor for a surface action. Handoffs still use the matched close pair.
  const partnerStand=(surface||door||slide)&&Object.entries(set.marks)
    .filter(([name,m])=>name!==leadMark&&m.scale>=.5&&m.y>=65&&m.y<=90&&Math.abs(m.x-marks[leadMark].x)>=20)
    .sort(([,a],[,b])=>Math.abs(Math.abs(a.x-marks[leadMark].x)-30)-Math.abs(Math.abs(b.x-marks[leadMark].x)-30))[0]?.[0];
  const partnerMark=options.partnerMark||partnerStand||'rehearsal_b';
  const pair=!!partner;
  if(contact&&!pair)throw Error('Add a second actor to rehearse a handoff.');
  if(pair&&leadMark===partnerMark)throw Error('Choose separate marks for the two actors.');
  const pack:StoryPackage={format:2,title:'Performance rehearsal',description:'',profile:'standalone',quiz:[],assessmentMode:'none',
    assets:{backgrounds:{room:{...room,stage:{...set,marks}}},characters},script:''};
  const base=['story 2','label rehearsal','scene room','show '+lead+' neutral at '+leadMark];
  if(pair)base.push('show '+partner+' neutral at '+partnerMark,'look '+lead+' '+partner,'look '+partner+' '+lead);
  if(options.observer){
    const mark=options.observerMark||Object.keys(set.marks).find(m=>m!==leadMark&&m!==partnerMark);
    if(!mark||mark===leadMark||mark===partnerMark)throw Error('Choose an unoccupied mark for the third actor.');
    base.push('show '+options.observer+' neutral at '+mark,'look '+options.observer+' '+lead);
  }
  if(contact)base.push('object '+object+' hold '+lead);
  if(writing)base.push('place '+lead+' at '+set.objects![notebook!].mark,'rest '+lead+' seated','object '+pencil+' hold '+lead,
    'object '+notebook+' hold '+lead,'object '+notebook+' open','look '+lead+' down');
  const camera=shot==='automatic'?(writing?'insert':contact?'two':surface||door||slide?'wide':'medium'):shot;
  base.push('camera '+(camera==='wide'?'wide':camera==='insert'?'insert '+(object||notebook):camera==='two'||camera==='shoulder'?camera+' '+lead+' '+partner:camera+' '+lead)+' cut','I: Ready.');
  function compile(lines:string[]) {
    const {story,errors}=compileStory([...lines,'end'].join('\n'),pack.assets);
    if(errors.length || !story)throw Error(errors[0]?.message || 'This rehearsal could not be staged.');
    return story;
  }
  const setup=compile(base);
  const initial=settleStory(setup,initialStoryState(setup,1));
  let groups:{cue:string;caption:string}[];
  if(surface||door||slide){
    let operations:string[];
    const chosenHand=options.hand&&options.hand!=='auto'?' '+options.hand:'';
    if(surface)operations=['pickup '+lead+chosenHand,'examine','return'];
    else if(door)operations=['operate '+lead+' open'+chosenHand,'operate '+lead+' closed'+chosenHand];
    else{
      const destination=options.destination||Object.keys(set.marks).find(m=>m!==def?.mark);
      if(!destination||destination===def?.mark)throw Error('Select a different mark for the slide.');
      operations=['slide '+lead+' to '+destination];
    }
    const captions=surface?['Reach to the surface and lift.','Turn the object toward the eyes.','Release it at its original anchor.']:door?['Reach to the handle and open the door.','Bring the leaf back to its frame.']:['Keep the object on the surface as it moves.'];
    groups=operations.map((op,i)=>({cue:'object '+object+' '+op,caption:captions[i]}));
  }else if(contact){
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
    const directions=dramaticDirections({pack,state:initial,key:intention,lead,partner:partner||undefined,intensity});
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
