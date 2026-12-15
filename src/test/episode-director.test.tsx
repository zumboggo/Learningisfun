import {it,expect,afterEach} from 'vitest'
import {cleanup,fireEvent,render,screen} from '@testing-library/react'
import {readFileSync} from 'node:fs'
import {compileStory} from '../../functions/learning-content/src/story-engine.js'
import {reviewEpisode,directingBrief,sequences,catalogue,directPerformance} from '../components/animated/episode-director'
import DirectorBoard from '../components/animated/DirectorBoard'

const seven=JSON.parse(readFileSync('public/stories/animated/seven-days-to-make-someone-laugh/episode.json','utf8'))
const script=(lines:string)=>({...seven,script:'story 2\nscene library\nshow Kevin neutral left\nshow Nia neutral right\n'+lines+'\nend'})
afterEach(cleanup)

it('matches the published text on different paths without modifying any package fields',()=>{
  const before=JSON.stringify(seven)
  const r=reviewEpisode(seven)
  expect(r.errors).toEqual([])
  expect(r.truncated).toBe(false)
  const shots=r.frames.filter(f=>f.current.text?.startsWith('Nia smiles.'))
  expect(shots.some(f=>f.route.includes('nerves=short')&&f.notes.some(n=>n.includes('curious')))).toBe(true)
  expect(shots.some(f=>f.state.stage.actors.Nia.expression==='happy'&&!f.notes.length)).toBe(true)
  expect(JSON.stringify(seven)).toBe(before)
})

it('preserves variables through a visually identical join and follows the later callback',()=>{
  const r=reviewEpisode(script(`variable kept = false hidden
choice promise
option yes "Keep it" -> join ; kept = true
option no "Break it" -> join
label join
I: We wait.
if kept == true -> yes else no
label yes
look Nia down
goto answer
label no
look Nia Kevin
label answer
I: Nia looks down.`))
  expect(r.errors).toEqual([])
  expect(r.frames.filter(f=>f.label==='join')).toHaveLength(1)
  const variants=r.frames.filter(f=>f.label==='answer')
  expect(variants).toHaveLength(2)
  expect(variants.find(f=>f.route==='promise=no')?.notes.join(' ')).toContain('downward glance')
})

it('flags a different camera and pose at a rejoin even when dialogue is identical',()=>{
  const r=reviewEpisode(script(`choice test
option left "Left" -> a
option right "Right" -> b
label a
camera close Kevin
Kevin [worried]: Well?
goto join
label b
camera wide
Kevin [happy]: Well?
label join
Nia: Fine.`))
  const joined=r.frames.filter(f=>f.label==='join')
  expect(joined).toHaveLength(2)
  expect(joined.every(f=>f.notes.join().includes('Kevin, camera'))).toBe(true)
})

it('reports a prop state change when both options rejoin before any dialogue',()=>{
  const room=JSON.parse(readFileSync('public/stories/animated/sets/classroom-morning/set.json','utf8'))
  const pack={...seven,assets:{...seven.assets,backgrounds:{room}},script:`story 2
scene room
show Kevin neutral at student_desk_left
choice handling
option read "Read it" -> read
option skip "Leave it" -> skip
label read
object notebook open
goto answer
label skip
object notebook closed
label answer
I: The bell rings.
end`}
  const review=reviewEpisode(pack)
  expect(review.errors).toEqual([])
  const arrivals=review.frames.filter(f=>f.label==='answer')
  expect(arrivals).toHaveLength(2)
  expect(arrivals.every(f=>f.notes.some(note=>note.includes('object notebook')))).toBe(true)
})
it('marks sampled and capped reports and stops on invalid stage commands',()=>{
  expect(reviewEpisode(script('camera listener Unknown cut\nI: Wait.')).errors.length).toBeGreaterThan(0)
  expect(reviewEpisode(script('I: A.\nI: B.'),undefined,1).truncated).toBe(true)
  expect(reviewEpisode(script('chance turn 50 -> a else b\nlabel a\nI: A.\ngoto done\nlabel b\nI: B.\nlabel done')).chance).toBe(true)
})

it('keeps the studio brief within the server limit and every reusable sequence playable',()=>{
  expect(directingBrief().length).toBeLessThanOrEqual(1500)
  for(const action of Object.keys(catalogue().actions))expect(directingBrief().split(/\s/)).toContain(action)
  for(const steps of Object.values(sequences)){
    const pack=script(steps.map(step=>step.replace(/\bA\b/g,'Kevin').replace(/\bB\b/g,'Nia')+'\nI: Next.').join('\n'))
    expect(compileStory(pack.script,pack.assets).errors).toEqual([])
    expect(reviewEpisode(pack).frames).toHaveLength(steps.length)
  }
})

it('renders actual cast, filters the sheet and jumps to the script without saving',()=>{
  let line=0
  render(<DirectorBoard pack={seven} onJump={n=>{line=n}}/>)
  fireEvent.click(screen.getByRole('button',{name:/Storyboard/}))
  expect(document.querySelectorAll('.director-shot')).toHaveLength(6)
  expect(document.querySelector('[data-actor="Kevin"]')).toBeTruthy()
  fireEvent.click(screen.getByText('Next page'))
  fireEvent.change(screen.getByRole('searchbox'),{target:{value:'Nia smiles.'}})
  fireEvent.click(screen.getByText('Notes only'))
  expect(document.querySelectorAll('.director-shot')).toHaveLength(1)
  fireEvent.click(screen.getByText('Line 176'))
  expect(line).toBe(176)
  fireEvent.click(screen.getByText('Phone framing'))
  expect(screen.getByText('Wide framing')).toBeTruthy()
})

it('inserts a rehearsed chair into a compatible speaking beat and preserves the original line',()=>{
  const interview=JSON.parse(readFileSync('public/stories/shared/phase-five/the-interview.json','utf8'))
  const pack={...interview,script:['story 2','scene interview','show Kevin neutral at entry_left','I: Wait here.','end'].join('\n')}
  const frame=reviewEpisode(pack).frames[0]
  const result=directPerformance(pack,frame,'Kevin','','chair:visitor_chair:sit:nervous:left:auto')
  expect(result.script).toContain('chair Kevin visitor_chair sit nervous from left\nI: Wait here.')
  expect(reviewEpisode({...pack,script:result.script}).errors).toEqual([])
  expect(()=>directPerformance(pack,frame,'Kevin','','chair:visitor_chair:stand:nervous:left:auto')).toThrow()
})
