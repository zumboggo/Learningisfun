// Capture original, dialogue-hidden native frames into a new local directory.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'vite';
import {productionPack} from '../../../scripts/episode-production/materialize.mjs';
import './reproduce.mjs';

const [folder,playwrightEntry]=process.argv.slice(2);
if(!folder)throw Error('Supply a new output directory and optionally the absolute Playwright entry module.');
const {chromium}=await import(playwrightEntry?pathToFileURL(resolve(playwrightEntry)).href:'playwright');
const here=import.meta.dirname,root=resolve(here,'../../..'),out=resolve(folder);
await mkdir(out);
const read=path=>readFile(path,'utf8'),json=async path=>JSON.parse(await read(path)),packs={},counts={};
const cuts=['zero','old','candidate','manual'];
for(const id of ['english','mandarin']){
 const dir=join(here,id),brief=await json(join(dir,'brief.json')),results=await json(join(dir,'result.json'));
 const pack=await productionPack(join(root,'public'),brief,await read(join(dir,'source.story')));
 for(const room of Object.values(pack.assets.backgrounds)){
  for(const image of [room,...room.stage.layers||[]])image.src='data:image/webp;base64,'+(await readFile(join(root,'public',image.src))).toString('base64');
 }
 counts[id]=results.sourceBeats;
 for(const cut of cuts)packs[id+'-'+cut]={...pack,script:results[cut].script};
}
const bundle=await build({root,publicDir:false,configFile:false,logLevel:'warn',define:{'process.env.NODE_ENV':'"production"'},
 resolve:{dedupe:['react','react-dom'],alias:{'@':join(root,'src')}},
 build:{lib:{entry:join(here,'screen.jsx'),formats:['iife'],name:'HoldoutStage'},write:false}});
const files=(bundle[0]||bundle).output,css=files.find(f=>f.fileName.endsWith('.css')).source,js=files.find(f=>f.type==='chunk'&&f.isEntry).code;
const shape='*{box-sizing:border-box}html,body{margin:0;padding:0}#stage,.animated-story,.story-stage{width:100vw!important;height:62.5vw!important;max-width:none!important;min-height:0!important;border:0!important;padding:0!important;border-radius:0!important}@media(max-width:720px){#stage,.animated-story,.story-stage{height:75vw!important}}.animated-story *{transition:none!important;animation:none!important}';
const html=join(out,'screen.html');
await writeFile(html,'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+shape+'</style><div id="stage"></div><script id="data" type="application/json">'+JSON.stringify(packs).replaceAll('<','\\u003c')+'</script><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
const browser=await chromium.launch(),measurements=[],errors=[];
try{
 for(const width of [390,960]){
  const page=await browser.newPage({viewport:{width,height:width===390?844:900}});
  page.on('pageerror',error=>errors.push(error.message));await page.goto(pathToFileURL(html).href);
  for(const [id,length] of Object.entries(counts)){
   const dir=join(out,id+'-'+width);await mkdir(dir);
   for(const cut of cuts)for(let turn=1;turn<=length;turn++)for(const ms of [0,750,1450]){
    const measured=await page.evaluate(async ([edition,ordinal,t])=>{
     const film=window.showTurn(edition,ordinal,t);
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
     const viewport=document.querySelector('.story-stage').getBoundingClientRect();
     const actors=[...document.querySelectorAll('.story-actor[data-actor]')].map(el=>{
      const face=el.querySelector('[data-film-anchor="face"]').getBoundingClientRect();
      return {id:el.dataset.actor,seated:el.querySelector('[data-rest-body]')?.getAttribute('data-rest-body')==='seated',
       stool:!!el.querySelector('[data-furniture="stool"]'),legs:el.querySelectorAll('[data-leg]').length,
       bodyDrop:Number(el.querySelector('[data-body-drop]')?.getAttribute('data-body-drop')),faceWidth:Math.round(face.width),
       actorVisible:getComputedStyle(el).visibility!=='hidden',faceIntersects:face.right>viewport.left&&face.left<viewport.right&&face.bottom>viewport.top&&face.top<viewport.bottom};
     });
     return {film,stage:[viewport.width,viewport.height],actors};
    },[id+'-'+cut,turn,ms]);
    measurements.push({id,cut,turn,ms,width,...measured});
    await page.locator('.story-stage').screenshot({path:join(dir,cut+'-'+turn+'-'+ms+'.jpg'),type:'jpeg',quality:83});
   }
  }
  await page.close();
 }
}finally{await browser.close();}
await writeFile(join(out,'measurements.json'),JSON.stringify({measurements,errors},null,2)+'\n');
if(errors.length)throw Error(errors.join('\n'));
console.log(measurements.length+' native frames saved in '+out);
