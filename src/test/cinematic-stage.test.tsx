import {describe,expect,it} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {readFileSync} from 'node:fs'
import {compileStory,replayStory} from '../../functions/learning-content/src/story-engine.js'
import {packageAssetEntries,packageContentBytes} from '../../functions/learning-content/src/acting-library.js'
import StoryStage from '../components/animated/StoryStage'

const rig=(name:string)=>JSON.parse(readFileSync('public/stories/animated/rigs/'+name.toLowerCase()+'-cartoon.json','utf8'))
const image='data:image/webp;base64,UklGRg=='
const set={
 marks:{doorway:{x:79,y:79,scale:.65,depth:22},desk:{x:42,y:96,scale:.88,depth:44}},
 layers:[{id:'desk',src:image,x:20,y:73,width:45,height:22,depth:53}],
 objects:{notes:{kind:'notebook',mark:'desk',x:43,y:76,depth:56}}
}
const assets={backgrounds:{school:{src:image,stage:set}},characters:{Kevin:rig('Kevin'),Mei:rig('Mei')}}
const setup=['story 2','scene school','show Kevin proud at doorway','show Mei curious at desk']
const compile=(...lines:string[])=>compileStory([...setup,...lines,'end'].join('\n'),assets)
describe('layered Story 2 stage',()=>{
 it('replays walking, held objects, gaze and compositions on divergent paths without adding reading steps',()=>{
  const lines=['I: Here he comes.','walk Kevin to desk','object notes hold Kevin','object notes open','look Kevin at doorway',
   'camera insert notes','Kevin: The evidence.','choice answer','option offer "Offer" -> offer','option keep "Keep" -> keep',
   'label offer','object notes give Mei','Mei: May I?','goto finish','label keep','Kevin: Mine.','goto finish','label finish',
   'object notes put desk','object notes closed','camera shoulder Kevin Mei','Mei: Class starts.']
  const result=compile(...lines)
  expect(result.errors).toEqual([])
  const second=replayStory(result.story,[null],4)
  expect(second.stage.actors.Kevin).toMatchObject({mark:'desk',gazeMark:'doorway',facing:-1})
  expect(second.stage.objects?.notes).toMatchObject({state:'open',holder:'Kevin'})
  expect(second.stage.camera).toMatchObject({shot:'insert',object:'notes'})
  expect(replayStory(result.story,[null,null,'offer'],4).stage.objects?.notes?.holder).toBe('Mei')
  expect(replayStory(result.story,[null,null,'keep'],4).stage.objects?.notes?.holder).toBe('Kevin')
  const after=replayStory(result.story,[null,null,'offer',null],4)
  expect(after.stage).toEqual(replayStory(result.story,[null,null,'keep',null],4).stage)
  expect(after.stage.objects?.notes).toEqual({mark:'desk',state:'closed'})
  const pack={format:2,assets,script:[...setup,...lines,'end'].join('\n')} as any
  const markup=(state:typeof after)=>renderToStaticMarkup(<StoryStage pack={pack} state={state} current={result.story.nodes[state.cursor]} speaking={false} reduced/>)
  expect(markup(second)).toContain('data-held-item="open-notebook"')
  expect(markup(second)).not.toContain('data-stage-object="notes"')
  expect(markup(after)).toContain('data-layer="desk"')
  expect(markup(after)).toContain('data-shoulder=')
  expect(markup(after)).toContain('data-stage-object="notes"')
 })
 it('checks the current scene, visible cast and persistent object holder',()=>{
  for(const command of ['place Kevin at nowhere','object ghost hold Kevin','object notes give Mei','camera insert ghost','look Mei at nowhere']){
   expect(compile(command,'I: Here.').errors.length,command).toBeGreaterThan(0)
  }
  const remote=structuredClone(assets);remote.backgrounds.school.stage.layers[0].src='https://example.org/desk.webp';
  expect(compileStory(['story 2','scene school','I: Here.','end'].join('\n'),remote).errors.length).toBeGreaterThan(0)
  expect(compile('object notes hold Kevin','object notes give Mei','look Kevin at notes','camera track Kevin over 1.2','I: Here.').errors).toEqual([])
  const ambiguous=compile('choice route','option a "Give" -> hold','option b "Wait" -> wait','label hold','object notes hold Kevin','goto join','label wait','I: Wait.','label join','object notes give Mei','I: Here.')
  expect(ambiguous.errors.length).toBeGreaterThan(0)
 })
 it('includes independent artwork in export and decoded package size',()=>{
  const pack={assets}
  expect(packageAssetEntries(pack)).toContain(set.layers[0])
  const long=structuredClone(pack);long.assets.backgrounds.school.stage.layers[0].src='data:image/webp;base64,'+'AAAA'.repeat(2000)
  expect(packageContentBytes(long)-packageContentBytes(pack)).toBe(5996)
 })
})
