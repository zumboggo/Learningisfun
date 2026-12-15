import {useEffect, useMemo, useRef, useState} from 'react'
import type {StoryPackage} from '../../../functions/learning-content/src/story-engine.js'
import {ACTIONS,everydayAt} from '../../../functions/learning-content/src/acting-library.js'
import {reviewEpisode, directLines, directPerformance, performanceCatalogue, catalogue, type Frame} from './episode-director'
import {playSceneMotion} from './scene-motion'
import StoryStage from './StoryStage'
import ScenePlanEditor from './ScenePlanEditor'
import './story-player.css'
import './director-board.css'

function Shot({pack,frame,onJump,onStage}:Props&{frame:Frame,onStage?:()=>void}) {
  const {current,state,notes,line,shot}=frame
  const root=useRef<HTMLDivElement>(null)
  const [phase,setPhase]=useState<'still'|'setup'|'playing'>('still')
  const playing=phase==='playing'
  const setup=phase==='setup'?frame.incoming:undefined
  // Each rehearsal starts its local history at the incoming frame and advances once.
  const entryState=useMemo(()=>frame.incoming?{...frame.incoming.state,history:[]}:undefined,[frame.incoming])
  useEffect(()=>{
    if(phase!=='setup')return
    const timer=requestAnimationFrame(()=>setPhase('playing'))
    return ()=>cancelAnimationFrame(timer)
  },[phase])
  const [responses,setResponses]=useState<Record<string,string>>({})
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useEffect(()=>{
    if(!playing||!root.current)return
    const controller=new AbortController()
    const stop=()=>{if(!controller.signal.aborted)setPhase('still')}
    const timer=setTimeout(stop,8000)
    void playSceneMotion(root.current,state.cues||[],current,false,setResponses,controller.signal).catch(stop)
    return ()=>{controller.abort();clearTimeout(timer)}
  },[playing,state,current])
  const poses:Record<string,string>={}
  const names:Record<string,string>={}
  for(const cue of [...state.cues||[],current]){
    if(cue.type==='react'){
      poses[cue.actor]=cue.action
      names[cue.actor]=everydayAt?.(pack.script.split('\n'),cue)||cue.action
    }
    if(['perform','act'].includes(cue.type)){
      const action=ACTIONS[cue.action]
      if(action)poses[cue.actor]=action.actor
      if(action?.target)poses[cue.targetActor]=action.target
    }
  }
  const {camera,actors}=state.stage
  const focus=[camera?.actor,camera?.otherActor,camera?.object].filter(Boolean).join(' + ')
  return <article className="director-shot">
    <header><b>{onJump?<button type="button" onClick={()=>onJump(line)}>Line {line}</button>:'Line '+line}</b>
      <span>{shot} {focus}</span>
      {!reduced&&<button type="button" onClick={()=>{setResponses({});setPhase(phase==='still'?'setup':'still')}}>{phase==='still'?'Rehearse':'Stop'}</button>}
    </header>
    <div ref={root} className="animated-story story-modern director-screen">
      <StoryStage key={phase==='still'?'still':'rehearsal'} pack={pack} state={setup&&entryState?entryState:state} current={setup?.current || current}
        reduced={!playing} speaking={playing&&current.type==='say'&&current.actor!=='I'}
        hideMotionControl responses={phase==='still'?poses:responses}/>
    </div>
    <div className="director-caption">
      <strong>{current.type==='choice'?'Choice · '+current.id:current.actor==='I'?'Narration':current.actor}</strong>
      <p>{current.text||current.options?.map((o:{text:string})=>o.text).join(' / ')}</p>
      {notes.map(note=><p className="director-note" key={note}>{note}</p>)}
      {onStage&&current.type==='say'&&!current.beat&&<button type="button" onClick={onStage}>Direct this line</button>}
      <details><summary>{frame.label||state.stage.background||'Opening'} · stage and route</summary>
        {Object.entries(actors).map(([id,a])=><p key={id}>{id} · {[a.mark || a.position,a.expression,a.rest,a.activity?.kind,a.prop,(a.gazeMark || a.gaze) && 'looking '+(a.gazeMark || a.gaze),names[id]||poses[id]].filter(Boolean).join(' · ')}</p>)}
        {Object.entries(state.stage.objects || {}).map(([id,object])=>
          <p key={'object-'+id}>{id} · {object.state} · {object.holder?'held by '+object.holder:'at '+object.mark}</p>)}
        <p>Seed {frame.seed} · {frame.route||'Opening path'}</p>
      </details>
    </div>
  </article>
}

function StageEditor({pack,frame,onApply,onClose}:{pack:StoryPackage,frame:Frame,onApply:(script:string)=>void,onClose:()=>void}){
  const ids=Object.keys(frame.state.stage.actors)
  const [lead,setLead]=useState(ids.includes(frame.current.actor)?frame.current.actor:ids[0])
  const [partner,setPartner]=useState(ids.find(id=>id!==lead)||'')
  const [cue,setCue]=useState('raise-hand')
  const [studioId]=useState(()=>typeof BroadcastChannel==='function' && typeof crypto.randomUUID==='function'?crypto.randomUUID():'')
  const [studioNotice,setStudioNotice]=useState('')
  const [inscription,setInscription]=useState('')
  useEffect(()=>{
    if(!studioId)return
    const channel=new BroadcastChannel('episode-rehearsal-'+studioId)
    channel.onmessage=({data})=>{
      if(typeof data?.key!=='string')return
      const k=data.key
      if(!(/^chair:[A-Za-z][\w-]*:(cycle|sit|hesitate|lean|stand):(relaxed|confident|nervous|exhausted):(left|right):(auto|kevin|mei|hepting|neutral)$/.test(k)||k.startsWith('face:')&&Object.hasOwn(performanceCatalogue.faces,k.slice(5))||Object.hasOwn(performanceCatalogue.dramatic,k)||Object.hasOwn(cues.everyday,k)||
        /^object:[A-Za-z][\w-]*:(?:(?:offer|withdraw|give|poised|write|turn|examine|return)|pickup(?::(?:left|right))?|operate:(?:open|closed)(?::(?:left|right))?|slide:[A-Za-z][\w-]*)$/.test(k)))return
      setCue(k);setPlaying(false)
      if(['normal','subtle','strong'].includes(data.intensity))setIntensity(data.intensity)
      setStudioNotice('Studio selection received. Review it with this line’s cast before applying.')
    }
    return ()=>channel.close()
  },[studioId])
  const [playing,setPlaying]=useState(false)
  const cues=useMemo(()=>catalogue(),[])
  const advanced=cue.startsWith('face:')||Object.hasOwn(performanceCatalogue.dramatic,cue)||cue.startsWith('object:')||cue.startsWith('chair:')
  const pair=Object.hasOwn(cues.sequences,cue)||(advanced&&!cue.startsWith('chair:'))
  const [intensity,setIntensity]=useState<'normal'|'subtle'|'strong'>('normal')
  const held=Object.entries(frame.state.stage.objects||{}).filter(([,o])=>o.holder===lead)
  const objectOptions=held.flatMap(([id,o])=>{
    const definition=pack.assets.backgrounds[frame.state.stage.background||'']?.stage?.objects?.[id]
    const actions=o.offeredTo?['give','withdraw']:['offer','give']
    if(o.state==='open' && ['notebook','book'].includes(definition?.kind))actions.push('turn')
    if(o.state==='open' && definition?.kind==='notebook')actions.push('poised','write')
    if(definition?.surface)actions.push('examine','return')
    return actions.map(action=>({key:'object:'+id+':'+action,label:action+' '+id}))
  })
  for(const [id,obj] of Object.entries(frame.state.stage.objects||{})){
    const def=pack.assets.backgrounds[frame.state.stage.background||'']?.stage?.objects?.[id];
    if(obj.holder||!def)continue;
    if(def.furniture)objectOptions.push({key:'chair:'+id+':sit:relaxed:left:auto',label:'Sit in '+id});
    if(def.surface&&!['chair','door'].includes(def.kind))objectOptions.push({key:'object:'+id+':pickup',label:'Pick up '+id});
    if(def.kind==='door')for(const value of ['open','closed'])objectOptions.push({key:'object:'+id+':operate:'+value,label:'Move '+id+' '+value});
  }
  const next=useMemo(()=>{
    try {
      const change=advanced?directPerformance(pack,frame,lead,partner,cue.startsWith('face:')?cue.slice(5):cue,intensity,inscription):directLines(pack,frame,lead,partner,cue)
      const candidate={...pack,script:change.script}
      const count=change.groups.reduce((n,g)=>n+g.split('\n').length+1,0)
      const shots=reviewEpisode(candidate).frames.filter(f=>f.line>=frame.line&&f.line<frame.line+count&&f.route===frame.route&&f.seed===frame.seed)
      return {change,candidate,shots}
    }catch(error){return {error:(error as Error).message}}
  },[pack,frame,lead,partner,cue,intensity,advanced,inscription])
  return <section className="director-edit" aria-label="Stage selected lines">
    <h3>Direct line {frame.line}</h3>
    {studioId&&<a href={'#/game/performance-studio?draft='+studioId} target="_blank" rel="noopener noreferrer">Choose in performance studio ↗</a>}
    {studioNotice&&<p role="status">{studioNotice}</p>}
    <div className="director-controls">
      <label>Performance<select value={cue} onChange={e=>{setPlaying(false);setCue(e.target.value)}}>
        <optgroup label="Dramatic direction">{Object.entries(performanceCatalogue.dramatic).map(([key,r])=><option key={key} value={key}>{r.label}</option>)}</optgroup>
        <optgroup label="Facial acting and listening">{Object.entries(performanceCatalogue.faces).map(([key,r])=><option key={key} value={'face:'+key}>{r.label}</option>)}</optgroup>
        {objectOptions.length>0&&<optgroup label="Object contact">{objectOptions.map(o=><option key={o.key} value={o.key}>{o.label}</option>)}</optgroup>}
        {(cue.startsWith('object:')||cue.startsWith('chair:'))&&!objectOptions.some(o=>o.key===cue)&&<option value={cue}>{cue.split(':').slice(1).join(' · ')} (studio)</option>}
        <optgroup label="Everyday gestures">{Object.keys(cues.everyday).map(k=><option key={k} value={k}>{k.replaceAll('-',' ')}</option>)}</optgroup>
        <optgroup label="Four-line sequences">{Object.keys(cues.sequences).map(k=><option key={k}>{k}</option>)}</optgroup>
      </select></label>
      <label>Lead<select value={lead} onChange={e=>{setLead(e.target.value);if(e.target.value===partner)setPartner(lead)}}>{ids.map(id=><option key={id}>{id}</option>)}</select></label>
      {advanced&&!cue.startsWith('object:')&&!cue.startsWith('chair:')&&<label>Intensity<select value={intensity} onChange={e=>setIntensity(e.target.value as typeof intensity)}>
        {['subtle','normal','strong'].map(v=><option key={v}>{v}</option>)}</select></label>}
      {pair&&ids.length>1&&<label>Partner<select value={partner} onChange={e=>setPartner(e.target.value)}>{ids.filter(id=>id!==lead).map(id=><option key={id}>{id}</option>)}</select></label>}
    </div>
    {cue.endsWith(':write')&&<label>Words on the page<input maxLength={42} value={inscription} onChange={e=>setInscription(e.target.value)}/></label>}
    <p>{cues.everyday[cue]?.description}</p>
    {next.error?<p role="alert">{next.error}</p>:<>
      <pre>{next.change?.preview}</pre>
      <button type="button" onClick={()=>setPlaying(!playing)}>{playing?'Hide preview':'Preview staging'}</button>
      {playing&&next.candidate&&<div className="director-grid" data-phone="true">{next.shots?.map(f=>
        <Shot key={f.line+cue+lead+partner} frame={f} pack={next.candidate!}/>)}</div>}
      <button type="button" onClick={()=>next.change&&onApply(next.change.script)}>Apply to draft</button>
    </>}
    <button type="button" onClick={onClose}>Cancel</button>
  </section>
}

function Sheet({pack,onJump,onApply}:Props) {
  const [selected,select]=useState<Frame|null>(null)
  const [undo,setUndo]=useState<{before:string,after:string}|null>(null)
  const editor=useRef<HTMLDivElement>(null)
  const result=useMemo(()=>reviewEpisode(pack),[pack])
  const cues=useMemo(()=>catalogue(),[])
  const [onlyNotes,setOnlyNotes]=useState(false)
  const [search,setSearch]=useState('')
  const [page,setPage]=useState(0)
  const [phone,setPhone]=useState(true)
  const frames=result.frames.filter(f=>(!onlyNotes||f.notes.length)&&
    [f.label,f.line,f.current.text,f.current.actor,f.route,...f.notes].join(' ').toLowerCase().includes(search.toLowerCase().trim()))
  const pages=Math.ceil(frames.length/6)
  const index=Math.min(page,Math.max(0,pages-1))
  if(result.errors.length)return <p role="alert">Line {result.errors[0].line} · {result.errors[0].message}</p>
  return <>
    <p>{result.frames.length} staged moments · {result.frames.filter(f=>f.notes.length).length} with review notes. Each frame shows one example path. Check timing in the full preview.</p>
    {result.chance&&<p className="director-note">Chance events sampled with four seeds. Some outcomes may be missing.</p>}
    {result.truncated&&<p className="director-note">Partial review. The exploration limit was reached. Check the remaining paths in playback.</p>}
    {undo&&undo.after===pack.script&&onApply&&<button type="button" onClick={()=>{onApply(undo.before);setUndo(null);select(null)}}>Undo staging</button>}
    <div ref={editor}>{selected&&result.frames.includes(selected)&&onApply&&<StageEditor key={selected.line+selected.route} frame={selected} pack={pack}
      onClose={()=>select(null)} onApply={script=>{setUndo({before:pack.script,after:script});select(null);onApply(script)}}/>}</div>
    {onApply&&<ScenePlanEditor pack={pack} apply={script=>{setUndo({before:pack.script,after:script});select(null);onApply(script)}}/>}
    <div className="director-controls">
      <input type="search" aria-label="Find a shot" placeholder="Find a line, actor or branch" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}}/>
      <button type="button" aria-pressed={onlyNotes} onClick={()=>{setOnlyNotes(!onlyNotes);setPage(0)}}>Notes only</button>
      <button type="button" aria-pressed={phone} onClick={()=>setPhone(!phone)}>{phone?'Phone framing':'Wide framing'}</button>
      <button type="button" disabled={!index} onClick={()=>setPage(index-1)}>Previous</button>
      <span aria-live="polite">{pages?index+1:0} / {pages}</span>
      <button type="button" disabled={index+1>=pages} onClick={()=>setPage(index+1)}>Next page</button>
    </div>
    {!frames.length&&<p>No matching shots.</p>}
    <div className="director-grid" data-phone={phone}>{frames.slice(index*6,index*6+6).map((frame,i)=>
      <Shot key={frame.line+'-'+frame.route+'-'+frame.seed+'-'+i} pack={pack} frame={frame} onJump={onJump}
        onStage={onApply?()=>{select(frame);requestAnimationFrame(()=>editor.current?.scrollIntoView?.({block:'start'}))}:undefined}/>)}</div>
    <details><summary>Reusable shot sequences</summary>
      <p>Replace A and B with staged actors. Use each group before its corresponding line. Restore any gaze or pose you want to release.</p>
      {Object.entries(cues.sequences).map(([name,steps])=><div key={name}><strong>{name}</strong><ol>{steps.map((step,i)=><li key={i}><code>{step}</code></li>)}</ol></div>)}
    </details>
    <details><summary>Available acting and camera cues</summary>
      {Object.entries({Expressions:cues.emotions,Speech:cues.talk,Reactions:cues.reactions,Poses:cues.rests,
        Moves:cues.moves,Props:cues.props,Shots:cues.shots,'Scene beats':Object.keys(cues.beats)}).map(([title,list])=>
        <p key={title}><strong>{title}</strong> · {list.join(', ')}</p>)}
      {Object.entries(cues.everyday).map(([id,clip])=><p key={id}><strong>{id}</strong> · {clip.description}</p>)}
      {Object.entries(cues.actions).map(([id,action])=><p key={id}><strong>{id}</strong> · {action.paired?'Pair':'Solo'} · {action.description}</p>)}
    </details>
  </>
}
type Props={pack:StoryPackage,onJump?:(line:number)=>void,expanded?:boolean,onApply?:(script:string)=>void}
export default function DirectorBoard(props:Props){
  const [open,setOpen]=useState(!!props.expanded)
  return <section className="director-board" aria-label="Directing review">
    <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>Storyboard &amp; continuity {open?'−':'+'}</button>
    {props.onApply&&<a className="director-studio-link" href="#/game/performance-studio" target="_blank" rel="noopener noreferrer">Open performance studio ↗</a>}
    {open&&<Sheet {...props}/>}
  </section>
}
