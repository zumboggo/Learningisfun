// Author-time recipes. Only ordinary Story 2 directions reach the player.
import {everydayCommand} from './acting-library.js';
import {INTENTIONS, actingDirection} from './facial-performance.js';
import {allowsHeldGesture} from './cinematic-stage.js';

export const DRAMATIC = {
  'hide-nerves': {label:'Conceal nervousness',face:'nervous-smile',gesture:'smooth-collar',gaze:'partner'},
  'admit-it': {label:'Admit something reluctantly',face:'reluctant-agreement',listener:'lean-in',gaze:'down'},
  'impress': {label:'Try to impress someone',face:'embarrassed-pride',listener:'polite-disbelief',gesture:'count-on-fingers',gaze:'partner'},
  'failed-joke': {label:'Let a joke fall flat',face:'fading-smile',listener:'deadpan',shot:'listener',gaze:'partner'},
  'mistake': {label:'Realize a mistake',face:'sudden-realization',gesture:'double-take',shot:'medium',gaze:'object'},
  'challenge': {label:'Quietly challenge someone',face:'growing-suspicion',listener:'feign-innocence',gaze:'partner'},
  'private-joke': {label:'Share a private understanding',face:'suppress-laugh',listener:'suppress-laugh',gaze:'partner'},
  'second-thoughts': {label:'Change your mind',face:'instant-regret',shot:'medium',gaze:'away'},
  'good-news': {label:'Receive unexpected good news',face:'genuine-delight',gaze:'partner'},
  'lost-thought': {label:'Search for a lost thought',face:'search-memory',listener:'deadpan',gaze:'object'},
};

// A fixed cue list is safe to inspect, save, change or discard before publication.
export function dramaticDirections({pack, state, previous, key, lead, partner, intensity='normal', object}) {
  const {actors,objects={},camera} = state.stage;
  const actor = actors[lead], cast = pack.assets.characters;
  if(!actor || cast[lead]?.rig?.preset !== 'cartoon-v1') throw Error('Choose a staged cartoon actor for this performance.');
  const recipe = DRAMATIC[key];
  const face = recipe?.face || key;
  if(!Object.hasOwn(INTENTIONS,face)) throw Error('Choose a supported performance.');
  if(partner && (!actors[partner] || partner===lead)) throw Error('Choose a different onstage listener.');
  if(recipe?.shot==='listener' && !partner) throw Error('This performance needs a listener.');
  const lines = [];
  const set = pack.assets.backgrounds[state.stage.background]?.stage;
  const occupied = Object.entries(objects).filter(([,o])=>o.holder===lead);
  const target = object || occupied[0]?.[0];
  if(object && !Object.hasOwn(objects,object)) throw Error('The object is unavailable in this scene.');
  const gaze = recipe?.gaze==='partner' ? partner : recipe?.gaze==='object' ? (target ? 'at '+target : 'down') : recipe?.gaze;
  if(gaze && gaze!==actor.gaze && (!target || gaze!=='at '+actor.gazeMark)) lines.push('look '+lead+' '+gaze);
  const targetActor = recipe?.shot==='listener' ? partner : lead;
  if(recipe?.shot && !state.cues?.some(c=>c.type==='camera') &&
     (camera?.shot!==recipe.shot || camera.actor!==targetActor)) lines.push('camera '+recipe.shot+' '+targetActor+' cut');
  const gesture = recipe?.gesture;
  const recent = [...(previous?.cues||[]),...(state.cues||[])];
  const busy = recent.some(c=>['perform','react'].includes(c.type) && [c.actor,c.targetActor].includes(lead));
  // Don't ask a listener to mime with the hand holding an actual object.
  if(gesture && !busy && !actor.activity && (!actor.prop || actor.prop==='none') &&
     !['lying','reclining'].includes(actor.rest) &&
     occupied.every(([id,o])=>allowsHeldGesture(o.state+'-'+set?.objects?.[id]?.kind,gesture)))
    lines.push(everydayCommand(lead,gesture));
  lines.push(actingDirection(lead,face,intensity));
  if(recipe?.listener && partner && cast[partner]?.rig?.preset==='cartoon-v1')
    lines.push(actingDirection(partner,recipe.listener,'subtle'));
  return lines.join('\n');
}
