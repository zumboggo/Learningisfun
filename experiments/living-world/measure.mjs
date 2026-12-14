// Measure the self-contained release readers through their real controls.
// PLAYWRIGHT_MODULE can point at an existing installation outside this repository.
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {compileStory,advanceStory,settleStory,initialStoryState} from '../../functions/learning-content/src/story-engine.js';
import {compactScenery,expandScenery} from '../../scripts/offline-scenery.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const [folder,output]=process.argv.slice(2);
if(!folder||!output)throw Error('Use measure.mjs DIRECTORY_WITH_OFFLINE_EDITIONS OUTPUT.json');
const repeats=Number(process.env.PHASE4_RUNS||3);
const targets={'the-emergency':'What kind of emergency?','after-you':'Lovely. Thank you both.','empty-chair':'I fold it on the old line.'};
const sizes={desktop:[1280,720],tablet:[1024,768],phone:[390,844]};
const temp=await mkdtemp(join(tmpdir(),'native-world-measure-'));
const results=[];
function before(pack,text){
 const {story,errors}=compileStory(pack.script,pack.assets);if(errors.length)throw Error(JSON.stringify(errors));
 let s=settleStory(story,initialStoryState(story,1)),steps=[];
 while(!s.ended){const n=story.nodes[s.cursor];if(n.text===text)return steps.slice(0,-1);
  const option=n.type==='choice'?n.options[0].id:null;s=advanceStory(story,s,option);steps.push(option);}
 throw Error('Missing probe line '+text);
}
try{
 for(const [id,line] of Object.entries(targets)){
  const file=resolve(folder,id+'.html'),html=await readFile(file,'utf8'),match=html.match(/<script type="application\/json" id="episode">([\s\S]+?)<\/script>/);
  if(!match)throw Error('Missing embedded package in '+id);
  const pack=expandScenery(JSON.parse(match[1])),steps=before(pack,line),versions=[{name:'authored',file}];
  if(id==='the-emergency'&&process.env.PHASE3_READER)versions.unshift({name:'phase 3 release',file:resolve(process.env.PHASE3_READER)});
  if(id==='after-you'){
   const still=structuredClone(pack);for(const bg of Object.values(still.assets.backgrounds))if(bg.stage?.atmosphere)bg.stage.atmosphere.ambient=[];
   const copy=join(temp,'without-ambient.html');await writeFile(copy,html.replace(match[0],()=>'<script type="application/json" id="episode">'+JSON.stringify(compactScenery(still)).replaceAll('<','\\u003c')+'</script>'));
   versions.push({name:'ambient off',file:copy});
  }
  for(const version of versions)for(const [viewport,[width,height]] of Object.entries(sizes)){
   if(process.env.PHASE4_ONLY==='baseline'&&version.name!=='phase 3 release')continue;
   if(process.env.PHASE4_ONLY==='ambient-off'&&version.name!=='ambient off')continue;
   const bytes=await readFile(version.file),sha256=createHash('sha256').update(bytes).digest('hex');
   for(let run=1;run<=repeats;run++){
    const b=await chromium.launch({args:['--enable-precise-memory-info']});
    try{
     const ctx=await b.newContext({offline:true,viewport:{width,height},deviceScaleFactor:1});
     const p=await ctx.newPage(),errors=[],network=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
     await p.addInitScript(()=>{const start=new MutationObserver(()=>{
      const button=document.querySelector('.story-disclaimer button');if(button&&!button.dataset.probeStarted){button.dataset.probeStarted='true';button.click();}
      if(document.querySelector('.story-stage')&&!button){start.disconnect();requestAnimationFrame(()=>requestAnimationFrame(()=>window.__sceneReady=performance.now()));}
     });start.observe(document,{subtree:true,childList:true});});
     await p.goto(pathToFileURL(version.file).href);await p.locator('.story-stage').waitFor();
     await p.waitForFunction(()=>Number.isFinite(window.__sceneReady));const readyMs=await p.evaluate(()=>window.__sceneReady);
     await p.evaluate(({id,steps})=>localStorage.setItem('lif-'+id+'-v1',JSON.stringify({steps,quizzes:[],seed:1})),{id,steps});
     await p.reload();await p.locator('[data-next]').first().waitFor();
     await p.locator('[data-next]').first().click();
     await p.waitForFunction(t=>document.querySelector('.story-dialogue')?.textContent.includes(t),line);
     const sample=await p.evaluate(async()=>{
      const values=[];await new Promise(ok=>{let start,prev;function frame(t){start??=t;if(prev!==undefined)values.push(t-prev);prev=t;if(t-start<2200)requestAnimationFrame(frame);else ok();}requestAnimationFrame(frame);});
      values.sort((a,b)=>a-b);
      const stage=document.querySelector('.story-stage');
      return {frames:values.length,p95:values[Math.floor((values.length-1)*.95)],over50:values.filter(t=>t>50).length,worst:values.at(-1),actors:stage.querySelectorAll('[data-actor]').length,ambient:stage.querySelectorAll('.location-ambient').length};
     });
     if(id==='after-you'&&(sample.actors!==3||sample.ambient!==(version.name==='authored'?1:0)))throw Error('Expected three actors and the selected environmental effect.');
     const cdp=await ctx.newCDPSession(p);await cdp.send('HeapProfiler.collectGarbage');const heap=await cdp.send('Runtime.getHeapUsage');
     let held;
     if(run===1&&viewport==='desktop'){
      const snap=()=>p.evaluate(()=>({line:document.querySelector('.story-dialogue')?.textContent,actors:[...document.querySelectorAll('.story-stage [data-actor]')].map(a=>[a.dataset.actor,a.dataset.mark]),props:[...document.querySelectorAll('.story-stage [data-stage-object],.story-stage [data-contact-object]')].map(o=>[o.dataset.stageObject||o.dataset.contactObject,o.closest('[data-actor]')?.dataset.actor||'surface']).sort()}));
      const old=await snap();await p.waitForTimeout(10000);held=JSON.stringify(old)===JSON.stringify(await snap());if(!held)throw Error('Reading hold changed ownership or position.');
     }
     if(errors.length||network.length)throw Error(JSON.stringify({errors,network}));
     results.push({id,mode:version.name,viewport,width,height,run,bytes:bytes.length,sha256,readyMs,...sample,heap:heap.usedSize,backing:heap.backingStorageSize,held,browser:b.version()});
     await writeFile(output,JSON.stringify(results,null,2)+'\n');
    }finally{await b.close();}
   }
   console.log(id,version.name,viewport,'complete');
  }
 }
}finally{await rm(temp,{recursive:true,force:true});}
