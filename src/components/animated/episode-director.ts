import type { StoryPackage, StoryState } from '../../../functions/learning-content/src/story-engine.js'
import * as engine from '../../../functions/learning-content/src/story-engine.js'
import {walkRoute} from '../../../functions/learning-content/src/stage-world.js'
import {allowsHeldGesture} from '../../../functions/learning-content/src/cinematic-stage.js'
import * as acting from '../../../functions/learning-content/src/acting-library.js'
import {DRAMATIC,dramaticDirections} from '../../../functions/learning-content/src/dramatic-direction.js'
import {INTENTIONS,actingAt,type Intensity} from '../../../functions/learning-content/src/facial-performance.js'
import { SCENE_BEATS } from '../../../functions/learning-content/src/scene-beats.js'

export const performanceCatalogue={faces:INTENTIONS,dramatic:DRAMATIC}

export const passes = [
  'Write the desire, obstacle, choice and payoff. Keep established dialogue, facts and branches on a staging revision.',
  'Block the scene. Give the cast a physical task, an interruption and a changed response. Choose playable cues for important narrated actions.',
  'Direct the actors. Give recurring characters distinct habits. Show the affected listener and preserve intentional silence.',
  'Frame the turn. Hold the pair, cut to the reaction, let the reader control the aftermath, then widen. Check gaze, props and expressions at each rejoin.',
]

// Each group precedes an existing readable line, without adding a new saved step.
const gesture=(id:string,key:string)=>acting.everydayCommand?.(id,key)??'# gesture '+key
export const sequences = {
  'A joke falls flat': [
    'camera two A B cut', 'camera listener B cut\nexpress B skeptical',
    'camera close A cut\nlook A down', 'look A auto\ncamera two A B cut',
  ],
  'An admission lands': [
    'camera two A B cut', 'camera listener B over 0.65\nexpress B surprised',
    'look B down', 'look B auto\ncamera two A B cut',
  ],
  'An interruption': [
    'camera two A B cut', 'look A B\nreact A recoil',
    'camera medium B cut', 'look A auto\ncamera two A B cut',
  ],
  'A reluctant volunteer': [
    'camera two A B cut\nlook A down', 'look A B\ncamera medium A cut\n'+gesture('A','raise-hand'),
    'camera listener B cut\nexpress B relieved', 'look A auto\ncamera two A B cut',
  ],
  'A clue in the book': [
    'camera medium A cut\n'+gesture('A','read-book'), 'camera close A cut\n'+gesture('A','double-take'),
    'camera two A B cut\nlook B auto', 'look B auto\n'+gesture('B','lean-in'),
  ],
  'A question interrupts the notes': [
    'camera medium A cut\n'+gesture('A','take-notes'), 'camera two A B cut\n'+gesture('B','raise-hand'),
    'camera listener A cut\nlook A B', 'look A auto\ncamera two A B cut',
  ],
  'A secret nearly slips out': [
    'camera two A B cut\n'+gesture('A','lean-in'), 'camera listener B cut\n'+gesture('B','stifle-laugh'),
    'camera close A cut\nexpress A skeptical', 'camera two A B cut\nlook B A',
  ],
  'The awkward wait': [
    'camera two A B cut\n'+gesture('A','fidget'), 'camera medium B cut\n'+gesture('B','check-time'),
    'camera listener A cut\n'+gesture('A','rub-neck'), 'camera two A B cut',
  ],
  'An idea takes shape': [
    'camera medium A cut\n'+gesture('A','think'), 'camera close A over 0.5\nexpress A excited',
    'camera two A B cut\nreact A point', 'camera listener B cut\nreact B nod',
  ],
  'A sincere thank you': [
    'camera two A B cut', 'camera medium A cut\n'+gesture('A','hand-on-heart'),
    'camera listener B cut\nexpress B relieved', 'camera two A B cut\nreact B nod',
  ],
  'The room approves': [
    'camera medium A cut\nreact A bow', 'camera two A B cut\n'+gesture('B','applaud'),
    'camera close A cut\nexpress A relieved', 'camera two A B cut',
  ],
}

// The existing studio sends this optional direction through the 1,500-character brief.
// Keep teacher instructions, private source text and conversation history separate.
export function directingBrief(lib = acting, beats = SCENE_BEATS) {
  const actions = (paired:boolean) => Object.keys(lib.ACTIONS).filter(k => lib.ACTIONS[k].paired === paired).join(' ')
  return [
    'Plan four passes silently. Write desire, obstacle, choice, payoff. Block a task and interruption. Act with individual habits and visible listener reactions. Frame the turn, hold the aftermath until Continue, then widen. Check props and gaze at joins.',
    'Stage actors first. react A RESPONSE plays under the next line. perform A SOLO repeat 1 steady or perform A PAIR B repeat 1 steady. Keep action wide.',
    'Solo '+actions(false), 'Pairs '+actions(true),
    'beat PRESET A B "Caption" resets to a wide pair. '+Object.keys(beats).join(' '),
    'Use the available named marks and objects for physical beats. Preserve dialogue and branches on staging revisions.',
  ].join('\n')
}

export function catalogue(lib = acting, beats = SCENE_BEATS) {
  // A destination may still have a pinned library with only the base reactions.
  const everyday=lib.EVERYDAY||{}
  const compatible=Object.fromEntries(Object.entries(sequences).filter(([,steps])=>steps.every(step=>
    [...step.matchAll(/^# gesture ([a-z-]+)$/gm)].every(([,key])=>Object.hasOwn(everyday,key))
  )))
  return {passes, sequences:compatible, everyday, emotions:lib.EMOTIONS, rests:lib.RESTS, talk:lib.TALKS,
    reactions:lib.RESPONSES, moves:lib.MOVES, props:lib.PROPS, shots:lib.CAMERAS,
    effects:lib.EFFECTS, actions:lib.ACTIONS, descriptions:lib.ACTING_DESCRIPTIONS,
    automatic:lib.AUTO_ACTING, poses:Object.keys(lib.POSES), beats}
}

export type Frame = {
  line:number, label:string, route:string, seed:number, state:StoryState,
  current:any, notes:string[], shot:string, incoming?:{state:StoryState,current:any}
}
export type Review = {
  frames:Frame[], errors:{line:number,message:string}[], truncated:boolean, chance:boolean
}

function canGesture(pack:StoryPackage, state:StoryState, actor:string, gestureKey:string) {
  const held=Object.entries(state.stage.objects||{}).find(([,o])=>o.holder===actor)
  if(!held)return true
  const [id,item]=held
  const kind=pack.assets.backgrounds[state.stage.background || '']?.stage?.objects?.[id]?.kind
  return allowsHeldGesture(item.state+'-'+kind,gestureKey)
}

function contactNote(frame:Frame,pack:StoryPackage,cue:any){
  const {stage}=frame.state, set=pack.assets.backgrounds[stage.background || '']?.stage
  const a=stage.actors[cue.from],b=stage.actors[cue.to]
  const ma=set?.marks?.[a?.mark || ''],mb=set?.marks?.[b?.mark || '']
  if(!a || !b || !ma || !mb)return 'Rehearse contact with two actors on named marks.'
  if([cue.from,cue.to].some(id=>pack.assets.characters[id]?.rig?.preset!=='cartoon-v1'))
    return 'Full hand contact needs two cartoon rigs. Check the destination fallback.'
  // Native 16:9 set space, 600-unit rigs. The most generous reach includes the shoulder offset.
  const separation=Math.hypot((ma.x-mb.x)*16/9,(ma.y-mb.y)-(ma.scale-mb.scale)*64+
    (a.rest==='seated'?ma.scale*15:0)-(b.rest==='seated'?mb.scale*15:0))
  if(separation>(ma.scale+mb.scale)*100*(113+44)/600)
    return 'Hands cannot meet at these marks. Move the actors closer and rehearse the exchange.'
}

function inspect(frame:Frame, pack:StoryPackage) {
  const {current:n,state:{stage,cues=[]},notes}=frame
  const {actors,camera}=stage
  const seen=new Set<string>()
  if(frame.incoming){
    const prior=frame.incoming.state
    if(cues.some(c=>c.type==='camera') && JSON.stringify(stage.camera)===JSON.stringify(prior.stage.camera))
      notes.push('This cut repeats the preceding composition. Keep it only if it changes the timing.')
    for(const cue of cues.filter(c=>c.type==='react')){
      if(prior.cues?.some(c=>c.type==='react' && c.actor===cue.actor && c.action===cue.action))
        notes.push(cue.actor+' repeats the same reaction on consecutive beats.')
    }
  }
  for(const cue of cues.filter(c=>c.type==='object' && c.from && c.to)){
    const note=contactNote(frame,pack,cue)
    if(note)notes.push(note)
  }
  const location=pack.assets.backgrounds[stage.background||'']?.stage
  if(location?.navigation){
    for(const cue of cues){
      if(cue.type==='blocked-walk')notes.push(cue.actor+' cannot reach '+cue.mark+'. Open the door or choose a connected lane before this beat.')
      const paths=cue.type==='walk'?[[cue.from,cue.mark]]:cue.type==='object'?[[cue.previousMark,cue.stance],[cue.stance,cue.finalStance]]:[]
      for(const [from,to] of paths){
        if(from&&to&&from!==to&&!walkRoute(location,from,to,[],stage.objects).length)
          notes.push('No authored walking lane from '+from+' to '+to+'. Connect the set or change the blocking.')
      }
      if(cue.type==='walk'){
        const other=Object.entries(actors).find(([id,a])=>id!==cue.actor&&a.mark===cue.mark)
        if(other)notes.push(cue.actor+' finishes the walk on '+other[0]+'’s mark.')
      }
    }
  }
  for(const cue of cues.filter(c=>c.type==='object'&&['pickup','return','place','slide','tuck','operate','catch'].includes(c.action))){
    const def=location?.objects?.[cue.object]
    if(!def)continue
    const layer=location.layers?.find((l:{hinge?:string;when?:{object:string}})=>l.hinge&&l.when?.object===cue.object)
    if(cue.action==='operate'&&layer?.depth>location.marks[cue.finalStance]?.depth)
      notes.push('Rehearse the handle with the leaf in front of the actor. Check the hand is visible.')
    if(cue.stance!==cue.previousMark&&cue.stance)
      notes.push(cue.actor+' moves to '+cue.stance+' before contact. Check the approach at quarter speed.')
    if(cues.some(c=>c!==cue&&c.type==='object'&&c.object===cue.object&&c.line>cue.line))
      notes.push('A later object direction supersedes '+cue.action+' before a readable beat.')
  }
  if(frame.incoming&&location?.atmosphere){
    const before=pack.assets.backgrounds[frame.incoming.state.stage.background||'']?.stage?.atmosphere
    if(before&&before.lighting!==location.atmosphere.lighting&&frame.incoming.state.stage.background!==stage.background)
      notes.push('Location lighting changes from '+before.lighting+' to '+location.atmosphere.lighting+'. Check the cut on the face.')
  }
  const performance=n.type==='act'||cues.some(c=>c.type==='perform')
  if (performance && !['wide','action','auto'].includes(frame.shot))
    notes.push('The performance widens this shot. Put the close reaction on the following line.')
  for(const id of [camera?.actor,camera?.otherActor]) {
    if(id && !actors[id]) notes.push('Camera target '+id+' is offstage.')
  }
  if(n.type==='say' && n.actor!=='I' && !actors[n.actor])
    notes.push(n.actor+' speaks offstage. Confirm that this is deliberate.')
  for(const cue of cues) {
    if(cue.type==='react' && !actors[cue.actor]) notes.push(cue.actor+' reacts offstage.')
  }
  for(const [id,a] of Object.entries(actors)) {
    const mark=a.mark || a.position
    if(seen.has(mark)) notes.push('Two actors share the '+mark+' mark.')
    seen.add(mark)
    if(a.gaze && !['front','down','away','auto'].includes(a.gaze) && !actors[a.gaze])
      notes.push(id+' is looking at an actor who has left.')
    const rig=pack.assets.characters[id]?.rig
    if(a.orientation && !['front','auto'].includes(a.orientation) &&
      (a.rest || a.activity || a.prop && a.prop!=='none' || !rig ||
       rig.finish==='hybrid' && !rig.views?.[a.orientation]))
      notes.push(id+' may face front here. Check the held pose and available views.')
    if(n.actor!=='I' || !n.text) continue
    // A small literal reminder, never a translation or an automatic edit.
    const names=[...new Set([id,pack.assets.characters[id]?.name].filter(Boolean))]
    for(const name of names){
      const start=n.text.split(/[.!?。！？]\s*/).find((s:string)=>s.startsWith(name+' ') || s.startsWith(name+'微笑') || s.startsWith(name+'笑') || s.startsWith(name+'低头'))
      if(!start) continue
      const phrase=start.slice(name.length).trim()
      const reacts=(action:string)=>cues.some(c=>c.actor===id && c.action===action) || n.beatResponses?.[id]===action
      if(/^(smiles?\b|笑了|微笑)/i.test(phrase) && !['happy','laughing','relieved','proud','excited'].includes(a.expression) && !reacts('laugh'))
        notes.push(id+' smiles in the text but is shown as '+a.expression+'. Check the expression.')
      if(/^(looks? down\b|低头)/i.test(phrase) && a.gaze!=='down' && a.rest!=='downcast')
        notes.push('Check the downward glance. Try “look '+id+' down” and restore auto afterwards.')
      if(/^bows?\b/i.test(phrase) && !reacts('bow')) notes.push('Check the narrated bow. Try “react '+id+' bow”.')
      break
    }
  }
}

// History and emitted events are output only. Keep one example of each visible variant.
export function reviewEpisode(pack:StoryPackage, runtime = engine, limit=12000, library = acting):Review {
  const result:Review={frames:[],errors:[],truncated:false,chance:false}
  const {frames}=result
  if(!pack?.assets?.characters || !pack.assets.backgrounds || !/^story 2(?:\r?\n|$)/.test(pack.script)){
    result.errors.push({line:1,message:'Choose a Story 2 script with cast and backgrounds.'})
    return result
  }
  const {story,errors}=runtime.compileStory(pack.script,pack.assets)
  if(errors.length || !story) return {...result,errors}
  const sourceLines=pack.script.split('\n')
  const labels:string[]=[]
  let label=''
  for(const node of story.nodes){
    if(node.type==='label') label=node.id
    labels.push(label)
    if(node.type==='chance') result.chance=true
  }
  // Only downstream conditions and chance can make otherwise equal paths diverge.
  const reads=new Map<number,Set<string>>()
  function future(i:number):Set<string>{
    const known=reads.get(i)
    if(known)return known
    const node=story.nodes[i]
    const keys=new Set<string>()
    if(node.type==='if')keys.add(node.variable)
    if(node.type==='chance')keys.add('@seed')
    const targets:number[]=node.type==='choice'?node.options.map((o:any)=>story.labels[o.target]):
      ['if','chance'].includes(node.type)?[story.labels[node.target],story.labels[node.otherwise]]:
      node.type==='goto'?[story.labels[node.target]]:node.type==='end'?[]:[i+1]
    for(const t of targets) for(const key of future(t))keys.add(key)
    reads.set(i,keys)
    return keys
  }
  const seen=new Set<string>()
  const arrivals=new Map<number,Frame>()
  const queue:{state:StoryState,route:string,seed:number,previous?:StoryState}[]=[]
  function enqueue(state:StoryState,route:string,seed:number,previous?:StoryState){
    if(state.ended) return
    // Keep one real incoming step for the storyboard rehearsal clock.
    state.history=state.history.slice(-1)
    state.events=[]
    const relevant=[...future(state.cursor)].map(v=>v==='@seed'?seed:state.variables[v])
    const key=JSON.stringify([state.cursor,relevant,state.stage,state.cues])
    if(seen.has(key))return
    if(queue.length>=limit){result.truncated=true;return}
    seen.add(key)
    queue.push({state,route,seed,previous})
  }
  for(const seed of result.chance?[1,42,2026,314159]:[1])
    enqueue(runtime.settleStory(story,runtime.initialStoryState(story,seed)),'',seed)
  for(const {state,route,seed,previous} of queue){
    const n=story.nodes[state.cursor]
    const frame:Frame={line:n.line,label:labels[state.cursor],route,seed,state,incoming:previous?{state:previous,current:story.nodes[previous.cursor]}:undefined,current:n,notes:[],shot:state.stage.camera?.shot||'auto'}
    inspect(frame,pack)
    for(const cue of state.cues||[]){
      if(cue.type!=='react')continue
      const marker=sourceLines[cue.line-2]?.trim()||''
      if(!marker.startsWith('# gesture '))continue
      const key=library.everydayAt?.(sourceLines,cue)
      const actor=state.stage.actors[cue.actor]
      if(!key)frame.notes.push('Check the gesture and its fallback at line '+cue.line+'.')
      else if(!actor||!canGesture(pack,state,cue.actor,key)||actor.activity||actor.prop&&actor.prop!=='none'||actor.rest&&['lying','reclining'].includes(actor.rest)||
        pack.assets.characters[cue.actor]?.rig?.preset!=='cartoon-v1')
        frame.notes.push('The '+key+' gesture needs a free cartoon actor. Check '+cue.actor+' on this path.')
    }
    const other=arrivals.get(state.cursor)
    if(!other){
      arrivals.set(state.cursor,frame)
    } else if(other.incoming?.state.cursor!==previous?.cursor ||
      JSON.stringify(other.incoming?.state.stage)===JSON.stringify(previous?.stage)){
      // Two options can change only the prop or camera, rejoining before either
      // route has spoken. Both arrivals then have the same preceding cursor.
      const before=other.state.stage
      const differences=[...new Set([...Object.keys(before.actors),...Object.keys(state.stage.actors)])]
        .filter(id=>JSON.stringify(before.actors[id])!==JSON.stringify(state.stage.actors[id]))
      if(JSON.stringify(before.camera)!==JSON.stringify(state.stage.camera))differences.push('camera')
      if(before.background!==state.stage.background)differences.push('background')
      for(const id of new Set([...Object.keys(before.objects||{}), ...Object.keys(state.stage.objects||{})])) {
        if(JSON.stringify(before.objects?.[id])!==JSON.stringify(state.stage.objects?.[id])) differences.push('object '+id)
      }
      if(differences.length) {
        const message='Paths rejoin with different staging for '+differences.join(', ')+'. Keep intended differences or set a shared pose.'
        for(const item of [other,frame])if(!item.notes.includes(message))item.notes.push(message)
      }
    }
    frames.push(frame)
    if(n.type==='choice'){
      for(const option of n.options) enqueue(runtime.advanceStory(story,state,option.id),
        [route,n.id+'='+option.id].filter(Boolean).join(' / '),seed,state)
    }else enqueue(runtime.advanceStory(story,state,null),route,seed,state)
  }
  const views=new Map<string,Frame>()
  for(const frame of frames){
    const key=JSON.stringify([frame.line,frame.state.stage,frame.state.cues])
    const existing=views.get(key)
    if(existing) existing.notes=[...new Set([...existing.notes,...frame.notes])]
    else views.set(key,frame)
  }
  result.frames=[...views.values()].sort((a,b)=>a.line-b.line)
  return result
}

// Insert directions only. Preserve all text and existing step identities. A sequence
// may span plain consecutive dialogue, never a branch boundary or another setup.
export function directLines(pack:StoryPackage,frame:Frame,lead:string,partner:string,key:string){
  const pair=Object.hasOwn(sequences,key)
  if(!Object.hasOwn(frame.state.stage.actors,lead)||pair&&
    (!Object.hasOwn(frame.state.stage.actors,partner)||lead===partner))throw Error('Choose the actors on this stage.')
  const ids=pair?[lead,partner]:[lead]
  const groups=pair?sequences[key as keyof typeof sequences].map(step=>step.replace(/\b(A|B)\b/g,m=>m==='A'?lead:partner)):
    [gesture(lead,key)]
  const lines=pack.script.split('\n')
  const start=frame.line-1
  const original=lines.slice(start,start+groups.length)
  if(original.length!==groups.length||original.some(line=>!/^\s*[A-Za-z][\w-]*(?: \[[^\]]+\])?: /.test(line)))
    throw Error('Choose '+groups.length+' uninterrupted dialogue or narration lines. A scene, choice or cue is in the way.')
  const review=reviewEpisode(pack)
  if(review.truncated)throw Error('Review the remaining paths before editing this script manually.')
  const variants=review.frames.filter(f=>f.line>=frame.line&&f.line<frame.line+groups.length)
  if(!variants.length||variants.some(f=>ids.some(id=>{
    const actor=f.state.stage.actors[id]
    const gestures=[...groups[f.line-frame.line].matchAll(/^# gesture ([\w-]+)\nreact ([\w-]+) /gm)]
    return !actor || gestures.some(([,key,target])=>target===id&&!canGesture(pack,f.state,id,key)) || actor.activity || actor.prop&&actor.prop!=='none' ||
      actor.rest&&['lying','reclining'].includes(actor.rest) ||
      pack.assets.characters[id]?.rig?.preset!=='cartoon-v1' ||
      f.state.cues?.some(c=>['react','perform'].includes(c.type)&&(c.actor===id||c.targetActor===id))
  })))throw Error('Use free, staged cartoon actors on every path. Finish earlier actions first.')
  const directed=groups.map((step,i)=>step+'\n'+original[i])
  lines.splice(start,groups.length,...directed)
  const script=lines.join('\n')
  const check=engine.compileStory(script,pack.assets)
  if(check.errors.length)throw Error(check.errors[0].message)
  return {script,preview:directed.join('\n'),groups}
}

// Stage one existing line against every branch that can reach it.
export function directPerformance(pack:StoryPackage,frame:Frame,lead:string,partner:string,key:string,intensity:Intensity='normal',inscription=''){
  const review=reviewEpisode(pack)
  if(review.truncated || review.errors.length)throw Error('Resolve the script review before applying this performance.')
  const lines=pack.script.split('\n')
  const groups=new Set<string>()
  for(const alternative of review.frames.filter(f=>f.line===frame.line)){
    if(alternative.current.type!=='say')throw Error('Choose a dialogue or narration line.')
    const [kind,id,action,parameter,hand]=key.split(':')
    if(kind==='chair'){
      const set=pack.assets.backgrounds[alternative.state.stage.background||'']?.stage;
      const stations=Object.entries(set?.objects||{}).filter(([,def])=>(def as {furniture?:unknown}).furniture);
      const object=stations.find(([name])=>name===id)?.[0]||(stations.length===1?stations[0][0]:'');
      if(!object||!alternative.state.stage.actors[lead])throw Error('Stage a compatible actor and chair station on every path.');
      if(alternative.state.cues?.some(c=>c.type==='chair'))throw Error('This beat already has a chair performance.');
      const profile=key.split(':')[5]||'auto';
      groups.add('chair '+lead+' '+object+' '+action+' '+parameter+' from '+hand+(profile==='auto'?'':' as '+profile));
    }else if(kind==='object'){
      const item=alternative.state.stage.objects?.[id]
      const set=pack.assets.backgrounds[alternative.state.stage.background||'']?.stage,def=set?.objects?.[id]
      if(!item||!def||!alternative.state.stage.actors[lead])throw Error('Choose an onstage actor and object on every path.')
      if(action==='pickup'||action==='slide'||action==='operate'){
        if(item.holder)throw Error('This action begins with the object in the set.')
        if(action==='pickup'){
          if(parameter&&!['left','right'].includes(parameter))throw Error('Choose a supported hand.')
          groups.add('object '+id+' pickup '+lead+(parameter?' '+parameter:''))
        }
        else if(action==='slide'){
          if(!parameter||!Object.hasOwn(set.marks,parameter))throw Error('Choose a slide destination in this set.')
          groups.add('object '+id+' slide '+lead+' to '+parameter)
        }else{
          if(!['open','closed'].includes(parameter))throw Error('Choose an open or closed door state.')
          if(hand&&!['left','right'].includes(hand))throw Error('Choose a supported hand.')
          groups.add('object '+id+' operate '+lead+' '+parameter+(hand?' '+hand:''))
        }
        continue
      }
      if(!item || item.holder!==lead || !alternative.state.stage.actors[lead])throw Error('The lead must hold this object on every path.')
      if(['poised','turn','write','examine','return'].includes(action)){
        if(action==='write' && !/^[^"\r\n]{1,42}$/.test(inscription.trim()))throw Error('Enter up to 42 characters for the page, without quotation marks or line breaks.')
        groups.add('object '+id+' '+action+(action==='write'?' "'+inscription.trim()+'"':''))
        continue
      }
      if(!['offer','give','withdraw'].includes(action))throw Error('Choose a supported object action.')
      if(action!=='withdraw' && (!partner || partner===lead || !alternative.state.stage.actors[partner]))throw Error('Stage a different receiver on every path.')
      const target=action==='withdraw'?item.offeredTo:partner
      if(!target)throw Error('Stage the offer before the withdrawal.')
      const warning=contactNote(alternative,pack,{from:lead,to:target})
      if(warning)throw Error(warning)
      groups.add('object '+id+' '+action+(action==='withdraw'?'':' '+partner))
    }else{
      const explicit=actingAt(lines,alternative.current)
      if(explicit[lead] || (DRAMATIC[key]?.listener && explicit[partner]))throw Error('This actor already has explicit facial direction on this line.')
      groups.add(dramaticDirections({pack,state:alternative.state,previous:alternative.incoming?.state,lead,partner,key,intensity}))
    }
  }
  if(groups.size!==1)throw Error('Branch-specific staging needs a direction on each incoming path.')
  const directions=[...groups][0]
  const dialogue=lines[frame.line-1]
  // Keep prior facial markers attached to their dialogue after adding camera or body cues.
  let index=frame.line-1
  while(index>0 && /^# acting /.test(lines[index-1].trim()))index--
  lines.splice(index,0,directions)
  const script=lines.join('\n')
  const result=engine.compileStory(script,pack.assets)
  if(result.errors.length)throw Error(result.errors[0].message)
  return {script,groups:[directions],preview:directions+'\n'+dialogue}
}
