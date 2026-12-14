import type { StoryPackage, StoryState } from '../../../functions/learning-content/src/story-engine.js'
import * as engine from '../../../functions/learning-content/src/story-engine.js'
import * as acting from '../../../functions/learning-content/src/acting-library.js'
import { SCENE_BEATS } from '../../../functions/learning-content/src/scene-beats.js'

export const passes = [
  'Write the desire, obstacle, choice and payoff. Keep established dialogue, facts and branches on a staging revision.',
  'Block the scene. Give the cast a physical task, an interruption and a changed response. Choose playable cues for important narrated actions.',
  'Direct the actors. Give recurring characters distinct habits. Show the affected listener and preserve intentional silence.',
  'Frame the turn. Hold the pair, cut to the reaction, let the reader control the aftermath, then widen. Check gaze, props and expressions at each rejoin.',
]

// Each group precedes an existing readable line, without adding a new saved step.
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
}

// The existing studio sends this optional direction through the 1,500-character brief.
// Keep teacher instructions, private source text and conversation history separate.
export function directingBrief(lib = acting, beats = SCENE_BEATS) {
  const actions = (paired:boolean) => Object.keys(lib.ACTIONS).filter(k => lib.ACTIONS[k].paired === paired).join(' ')
  return [...passes,
    'Use only compatible cues. Stage distinct actors first. For rigs, react A RESPONSE plays beneath the next line. move A MOVE. prop A PROP requires cartoon-v1.',
    'perform A SOLO repeat 1 steady or perform A PAIR B repeat 1 steady under a line. act A SOLO "Caption" adds a step. Keep actions wide.',
    'Solo '+actions(false), 'Pairs '+actions(true),
    'beat PRESET A B "Caption" resets the stage to a wide pair. '+Object.keys(beats).join(' '),
    'Moves '+lib.MOVES.join(' '), 'Props '+lib.PROPS.join(' '),
  ].join('\n')
}

export function catalogue(lib = acting, beats = SCENE_BEATS) {
  return {passes, sequences, emotions:lib.EMOTIONS, rests:lib.RESTS, talk:lib.TALKS,
    reactions:lib.RESPONSES, moves:lib.MOVES, props:lib.PROPS, shots:lib.CAMERAS,
    effects:lib.EFFECTS, actions:lib.ACTIONS, descriptions:lib.ACTING_DESCRIPTIONS,
    automatic:lib.AUTO_ACTING, poses:Object.keys(lib.POSES), beats}
}

export type Frame = {
  line:number, label:string, route:string, seed:number, state:StoryState,
  current:any, notes:string[], shot:string
}
export type Review = {
  frames:Frame[], errors:{line:number,message:string}[], truncated:boolean, chance:boolean
}

function inspect(frame:Frame, pack:StoryPackage) {
  const {current:n,state:{stage,cues=[]},notes}=frame
  const {actors,camera}=stage
  const seen=new Set<string>()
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
    if(seen.has(a.position)) notes.push('Two actors share the '+a.position+' mark.')
    seen.add(a.position)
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
export function reviewEpisode(pack:StoryPackage, runtime = engine, limit=12000):Review {
  const result:Review={frames:[],errors:[],truncated:false,chance:false}
  const {frames}=result
  if(!pack?.assets?.characters || !pack.assets.backgrounds || !/^story 2(?:\r?\n|$)/.test(pack.script)){
    result.errors.push({line:1,message:'Choose a Story 2 script with cast and backgrounds.'})
    return result
  }
  const {story,errors}=runtime.compileStory(pack.script,pack.assets)
  if(errors.length || !story) return {...result,errors}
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
  const queue:{state:StoryState,route:string,seed:number,previous:number}[]=[]
  function enqueue(state:StoryState,route:string,seed:number,previous:number){
    if(state.ended) return
    state.history=[]
    state.events=[]
    const relevant=[...future(state.cursor)].map(v=>v==='@seed'?seed:state.variables[v])
    const key=JSON.stringify([state.cursor,relevant,state.stage,state.cues])
    if(seen.has(key))return
    if(queue.length>=limit){result.truncated=true;return}
    seen.add(key)
    queue.push({state,route,seed,previous})
  }
  for(const seed of result.chance?[1,42,2026,314159]:[1])
    enqueue(runtime.settleStory(story,runtime.initialStoryState(story,seed)),'',seed,-1)
  const prior=new Map<number,number>()
  for(const {state,route,seed,previous} of queue){
    const n=story.nodes[state.cursor]
    const frame:Frame={line:n.line,label:labels[state.cursor],route,seed,state,current:n,notes:[],shot:state.stage.camera?.shot||'auto'}
    inspect(frame,pack)
    const other=arrivals.get(state.cursor)
    if(!other){
      arrivals.set(state.cursor,frame)
      prior.set(state.cursor,previous)
    } else if(prior.get(state.cursor)!==previous){
      const before=other.state.stage
      const differences=[...new Set([...Object.keys(before.actors),...Object.keys(state.stage.actors)])]
        .filter(id=>JSON.stringify(before.actors[id])!==JSON.stringify(state.stage.actors[id]))
      if(JSON.stringify(before.camera)!==JSON.stringify(state.stage.camera))differences.push('camera')
      if(before.background!==state.stage.background)differences.push('background')
      if(differences.length) {
        const message='Paths rejoin with different staging for '+differences.join(', ')+'. Keep intended differences or set a shared pose.'
        for(const item of [other,frame])if(!item.notes.includes(message))item.notes.push(message)
      }
    }
    frames.push(frame)
    if(n.type==='choice'){
      for(const option of n.options) enqueue(runtime.advanceStory(story,state,option.id),
        [route,n.id+'='+option.id].filter(Boolean).join(' / '),seed,state.cursor)
    }else enqueue(runtime.advanceStory(story,state,null),route,seed,state.cursor)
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
