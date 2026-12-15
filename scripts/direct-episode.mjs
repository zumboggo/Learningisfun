import {readFile,readdir,realpath,writeFile} from 'node:fs/promises'
import {resolve,basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {findProductionAssets} from './production-library.mjs'
import {reviewEpisode,catalogue} from '../src/components/animated/episode-director.ts'

const root=resolve(import.meta.dirname,'..')
const {values,positionals}=parseArgs({allowPositionals:true,options:{
  catalogue:{type:'boolean'},conversation:{type:'boolean'},chunky:{type:'string'},board:{type:'string'},
  find:{type:'string'},kind:{type:'string'},limit:{type:'string'},plan:{type:'string'},output:{type:'string'},destination:{type:'string'},
  script:{type:'string'},json:{type:'boolean'},help:{type:'boolean'}
}})
const shared=values.chunky && resolve(values.chunky,'src/game/animation/shared')
const dir=shared?resolve(shared,'engine'):resolve(root,'functions/learning-content/src')
const load=name=>import(pathToFileURL(resolve(dir,name+'.js')).href)

async function run(){
  if(values.help){
    console.log('node scripts/direct-episode.mjs [--chunky APP_ROOT] --catalogue | --find WORDS [--kind TYPE] [--limit N] | PACKAGE.json [--conversation] [--plan PLAN.json] [--output NEW.story] | PACKAGE.json [--script DRAFT.story] [--board NEW.html] [--json]')
    return
  }
  const [runtime,acting,beats]=await Promise.all([load('story-engine'),load('acting-library'),load('scene-beats')])
  if(values.find!==undefined){
    const destination=values.destination||(shared?'chunky':'standalone');
    if(destination==='chunky'&&!shared)throw Error('Supply --chunky APP_ROOT to search its pinned assets.');
    const results=await findProductionAssets({root:values.chunky||root,load,query:values.find,kind:values.kind,limit:Number(values.limit||8),destination});
    console.log(JSON.stringify(results,null,2));return;
  }
  if(values.catalogue){
    const result=catalogue(acting,beats.SCENE_BEATS)
    const face=await load('facial-performance').catch(e=>{if(e.code!=='ERR_MODULE_NOT_FOUND')throw e})
    const drama=await load('dramatic-direction').catch(e=>{if(e.code!=='ERR_MODULE_NOT_FOUND')throw e})
    result.facialPerformances=face?.INTENTIONS||{}
    result.performanceProfiles=face?.PERFORMANCE_PROFILES||{}
    result.dramaticIntentions=drama?.DRAMATIC||{}
    const planner=await load('scene-plan').catch(e=>{if(e.code!=='ERR_MODULE_NOT_FOUND')throw e})
    result.choreography=planner?.CHOREOGRAPHY||{}
    const conversation=await load('conversation-director').catch(e=>{if(e.code!=='ERR_MODULE_NOT_FOUND')throw e})
    result.conversationSequences=conversation?.CONVERSATION_SEQUENCES||{}
    const setsPath=resolve(values.chunky || root,'public/stories/animated/sets')
    const folders=await readdir(setsPath,{withFileTypes:true}).catch(e=>{if(e.code==='ENOENT')return [];throw e})
    if(folders.length){
      const stage=await load('cinematic-stage')
      result.shots=[...new Set([...result.shots,...stage.STAGE_CAMERAS])]
      result.locations={}
      for(const folder of folders.filter(f=>f.isDirectory()).sort((a,b)=>a.name.localeCompare(b.name))){
        const set=JSON.parse(await readFile(resolve(setsPath,folder.name,'set.json'),'utf8'))
        result.locations[folder.name]={name:set.name,marks:Object.keys(set.stage.marks),objects:set.stage.objects||{},layers:set.stage.layers?.map(l=>l.id)}
      }
    }
    console.log(JSON.stringify(result,null,2))
    return
  }
  if(positionals.length!==1)throw Error('Supply one Story 2 package. See --help.')
  const pack=JSON.parse(await readFile(positionals[0],'utf8'))
  if(values.script)pack.script=await readFile(values.script,'utf8')
  if(values.plan||values.conversation){
    const plan=values.plan?JSON.parse(await readFile(values.plan,'utf8')):{};
    let result;
    if(values.conversation||Object.hasOwn(plan,'conversation')){
      const {directConversation}=await load('conversation-director');
      result=directConversation(pack,plan);
    }else{
      const planner=await load('scene-plan');
      result=Array.isArray(plan.beats)?planner.prepareScene(pack.assets,plan):planner.directScene(pack,plan);
    }
    if(values.output)await writeFile(values.output,result.refined,{flag:'wx'});
    console.log(JSON.stringify(values.json?result:result.report,null,2));return;
  }
  if(pack.chinese && !shared)console.error('Using the Learning is Fun engine. For Chunky Chinese supply --chunky APP_ROOT.')
  const {frames,errors,chance,truncated}=reviewEpisode(pack,runtime,undefined,acting)
  if(values.json){
    console.log(JSON.stringify({errors,chance,truncated,frames:frames.map(({line,label,shot,route,seed,state,notes})=>
      ({line,label,shot,route,seed,stage:state.stage,notes}))}))
  }else{
    console.log(pack.title+' • '+frames.length+' staged moments • '+frames.filter(f=>f.notes.length).length+' with notes')
    for(const e of errors)console.error('Line '+e.line+' • '+e.message)
    for(const f of frames)for(const note of f.notes)console.log('Line '+f.line+' ['+(f.label||'opening')+'] '+note+' ('+(f.route||'opening')+', seed '+f.seed+')')
    if(chance)console.log('Sampled four chance seeds. Verify additional outcomes in playback.')
    if(truncated)console.warn('Partial review. The 12,000 state limit was reached.')
  }
  if(errors.length){process.exitCode=1;return}
  if(values.board)await renderBoard(pack,values.board)
}

// Embed only artwork from the destination's public scenery library. Other URLs stay
// subject to the board's data-only CSP. Never resolve arbitrary package paths.
async function boardBackgrounds(backgrounds) {
  const publicRoot = resolve(values.chunky || root, 'public')
  const copies = structuredClone(backgrounds)
  const images = Object.values(copies).flatMap(bg => [bg, ...(bg.stage?.layers || [])])
  const cache = new Map()
  for (const image of images) {
    if (!/^stories\/(?:animated\/[\w/-]+|teaching-stone\/v1\/village)\.webp$/.test(image.src)) continue
    if (!cache.has(image.src)) {
      const path = resolve(publicRoot, image.src)
      if (await realpath(path) !== resolve(await realpath(publicRoot), image.src))
        throw Error('Storyboard scenery must be a regular library file: '+image.src)
      cache.set(image.src, 'data:image/webp;base64,'+await readFile(path, 'base64'))
    }
    image.src = cache.get(image.src)
  }
  return copies
}

// Build a private, portable contact sheet from the same React stage as the host.
// Package contents are data only. Never include teacher chat, quiz, audio or sources.
async function renderBoard(pack,path){
  if(!/\.html$/i.test(path))throw Error('Choose a new .html path for the storyboard.')
  const {build}=await import('vite')
  const preview={format:2,script:pack.script,assets:{
    backgrounds:await boardBackgrounds(pack.assets.backgrounds),
    characters:Object.fromEntries(Object.entries(pack.assets.characters).map(([id,c])=>
      [id,{name:c.name,rig:c.rig,expressions:c.expressions,impact:c.impact}]))
  }}
  const entry=resolve(root,'src/director-entry.tsx')
  const source=`
    import {createRoot} from 'react-dom/client'
    import Board from './components/animated/DirectorBoard'
    const pack=JSON.parse(document.getElementById("package").textContent)
    createRoot(document.getElementById("root")).render(<Board pack={pack} expanded />)
  `
  const result=await build({root,configFile:false,publicDir:false,logLevel:'error',
    resolve:{dedupe:['react','react-dom']},
    plugins:[{name:'director-preview',enforce:'pre',
      resolveId(id,importer){
        if(id===entry)return id
        if(!shared||!importer||!['DirectorBoard.tsx','episode-director.ts'].includes(basename(importer)))return
        // Direction-only checks also support pinned players that predate layered scenery.
        if(id.endsWith('/cinematic-stage.js'))return resolve(root,'functions/learning-content/src/cinematic-stage.js')
        if(id.includes('/learning-content/src/'))return resolve(dir,basename(id))
        if(['./StoryStage','./scene-motion','./story-player.css'].includes(id)){
          const ext=id==='./StoryStage'?'.tsx':id==='./scene-motion'?'.ts':''
          return resolve(shared,'components',id+ext)
        }
      },
      load(id){if(id===entry)return source}
    }],
    define:{'process.env.NODE_ENV':'"production"'},
    build:{write:false,lib:{entry,formats:['iife'],name:'DirectorPreview'}}})
  const files=(result[0]||result).output
  const css=files.filter(f=>f.fileName.endsWith('.css')).map(f=>f.source).join('\n')
  const js=files.find(f=>f.type==='chunk'&&f.isEntry).code
  const data=JSON.stringify(preview).replaceAll('<','\\u003c')
  const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'">
    <title>Episode storyboard</title><style>${css}body{max-width:1320px;margin:auto;padding:12px}*{box-sizing:border-box}</style>
    <main id="root"></main><script id="package" type="application/json">${data}</script>
    <script>${js.replace(/<\/script/gi,'<\\/script')}</script></html>`
  await writeFile(path,html,{flag:'wx',mode:0o600})
  console.error('Private storyboard saved to '+path+'. External media are blocked. Check the destination player before release.')
}

run().catch(error=>{console.error(error.message);process.exitCode=1})
