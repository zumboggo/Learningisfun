import {afterEach, it, expect} from 'vitest'
import {cleanup,fireEvent,render,screen} from '@testing-library/react'
import {readFileSync} from 'node:fs'
import {useState} from 'react'
import {compileStory} from '../../functions/learning-content/src/story-engine.js'
import {EVERYDAY,POSES,RESPONSES,everydayAt,everydayCommand} from '../../functions/learning-content/src/acting-library.js'
import {directLines,reviewEpisode,sequences} from '../components/animated/episode-director'
import {performanceDuration,performancePose} from '../components/animated/acting-motion'
import {armGeometry} from '../components/animated/character-geometry'
import DirectorBoard from '../components/animated/DirectorBoard'

const seven=JSON.parse(readFileSync('public/stories/animated/seven-days-to-make-someone-laugh/episode.json','utf8'))
const draft={...seven,script:['story 2','scene library','show Kevin neutral left','show Nia neutral right',
 'Kevin: Is it ready?', 'Nia: Almost.', 'I: We wait.', 'Kevin: Now?', 'end'].join('\n')}
const initial=reviewEpisode(draft).frames[0]
afterEach(cleanup)

it('uses existing compatible reactions and never adds reading steps',()=>{
  for(const [key,clip] of Object.entries(EVERYDAY)){
    expect(RESPONSES).toContain(clip.fallback)
    const {script}=directLines(draft,initial,'Kevin','Nia',key)
    const review=reviewEpisode({...draft,script})
    expect(review.errors).toEqual([])
    expect(review.frames).toHaveLength(4)
    const cue=review.frames[0].state.cues!.find(c=>c.type==='react')
    expect(everydayAt(script.split('\n'),cue)).toBe(key)
    expect(everydayAt(script.split('\n'),{...cue,action:'invalid'})).toBeUndefined()
    expect(compileStory(script.replace(/^# gesture .*$/gm,''),draft.assets).errors).toEqual([])
    expect(review.frames[1].state.cues).toEqual([])
  }
})

it('keeps both arms connected throughout all accents and settles back at rest',()=>{
  for(const [key,clip] of Object.entries(EVERYDAY)){
    const from={head:-2,torso:1},rest={head:4,torso:0}
    const pose=(t:number)=>performancePose(key,t*performanceDuration(key),from,rest,POSES[key],4)
    expect(pose(0)).toMatchObject(from)
    expect(pose(1)).toMatchObject(rest)
    expect(performanceDuration(key)).toBe(performanceDuration(clip.fallback))
    const phases=clip.accents.map(([at])=>at)
    expect(phases).toEqual([...new Set(phases)].sort((a,b)=>a-b))
    expect(phases[0]).toBeGreaterThan(0)
    expect(phases.at(-1)).toBeLessThan(1)
    for(let i=0;i<=40;i++){
      const p=pose(i/40)
      expect(Object.values(p).every(Number.isFinite)).toBe(true)
      for(const side of ['left','right'] as const){
        const g=armGeometry(side,p[side+'UpperArm']||0,p[side+'Forearm']||0)
        expect(Math.hypot(g.ex-g.x,g.ey-g.y)).toBeCloseTo(58)
        expect(Math.hypot(g.ex-g.wx,g.ey-g.wy)).toBeCloseTo(57)
      }
    }
  }
})

it('keeps contact targets and authored timing across distinct acting personalities',()=>{
  const key='smooth-collar', clip=EVERYDAY[key], duration=performanceDuration(key)
  const start={rightUpperArm:-11,rightForearm:17}, rest={...start,bodyDrop:105}
  const peak={...rest,...clip.pose}
  function pose(at:number,phrasing:number){
    return performancePose(key,at*duration,start,rest,peak,1,false,phrasing)
  }
  expect(pose(.2,.25).rightUpperArm).not.toBeCloseTo(pose(.2,-.22).rightUpperArm,1)
  for (const phrasing of [.25,-.22,0]){
    expect(pose(0,phrasing)).toMatchObject(start)
    expect(pose(1,phrasing)).toMatchObject(rest)
    // Find the time each actor arrives at the unchanged collar contact.
    const samples=Array.from({length:201},(_,i)=>pose(i/200,phrasing))
    expect(samples.some(p=>{
      const wrist=armGeometry('right',p.rightUpperArm,p.rightForearm)
      return Math.hypot(wrist.wx-135,wrist.wy-212)<.1 && p.bodyDrop===105
    })).toBe(true)
  }
})

it('stages each complete sequence and refuses to cross choices or overwrite held actions',()=>{
  for(const key of Object.keys(sequences)){
    const {script}=directLines(draft,initial,'Kevin','Nia',key)
    expect(reviewEpisode({...draft,script}).frames.map(f=>f.current.text)).toEqual(
      reviewEpisode(draft).frames.map(f=>f.current.text))
  }
  const split={...draft,script:draft.script.replace('Nia: Almost.','label next\nNia: Almost.')}
  expect(()=>directLines(split,initial,'Kevin','Nia','A reluctant volunteer')).toThrow(/uninterrupted/)
  const hands={...draft,script:draft.script.replace('Kevin: Is','prop Kevin phone\nKevin: Is')}
  expect(()=>directLines(hands,reviewEpisode(hands).frames[0],'Kevin','Nia','read-book')).toThrow(/free/)
  expect(()=>everydayCommand('Kevin','invented')).toThrow()
})

it('previews the prop with the actual cast, applies to draft only on request and supports undo',()=>{
  function Editor(){
    const [pack,setPack]=useState(draft)
    return <><DirectorBoard expanded pack={pack} onApply={script=>setPack({...pack,script})}/><output data-testid="draft">{pack.script}</output></>
  }
  render(<Editor/>)
  fireEvent.click(screen.getAllByText('Direct this line')[0])
  fireEvent.change(screen.getByLabelText('Performance'),{target:{value:'take-notes'}})
  fireEvent.click(screen.getByText('Preview staging'))
  const study=document.querySelector('[data-study="take-notes"]')
  expect(study).toBeTruthy()
  const hands=study?.closest('svg')?.querySelectorAll('[data-arm] [data-hand]')
  expect(hands).toHaveLength(2)
  for(const hand of hands!)expect(hand).toHaveAttribute('opacity','0')
  expect(screen.getByTestId('draft').textContent).toBe(draft.script)
  fireEvent.click(screen.getByText('Apply to draft'))
  expect(screen.getByTestId('draft').textContent).toContain('# gesture take-notes')
  fireEvent.click(screen.getByText('Undo staging'))
  expect(screen.getByTestId('draft').textContent).toBe(draft.script)
})
