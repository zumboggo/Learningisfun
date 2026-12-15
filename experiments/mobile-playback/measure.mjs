// Collect real requestAnimationFrame intervals; do not use an artificial fixed clock for timing.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cpus,platform,release} from 'node:os';
const [dir,playwrightEntry,profile]=process.argv.slice(2);
if(profile!==undefined&&profile!=='episode32')throw Error('Use episode32 for the current flagship trial.');
const flagship=profile==='episode32';
if(!dir)throw Error('Supply the benchmark build directory and optional absolute Playwright module.');
const {chromium,webkit}=await import(playwrightEntry?pathToFileURL(resolve(playwrightEntry)).href:'playwright');
const out=resolve(dir),report={startedUTC:new Date().toISOString(),machine:{platform:platform(),release:release(),cpu:cpus()[0]?.model},viewport:[390,844],build:JSON.parse(await readFile(join(out,'build.json'),'utf8')),runs:[],errors:[]};
await mkdir(join(out,'pixels'),{recursive:true});
function summary(raw){
 const sorted=[...raw].sort((a,b)=>a-b);
 const q=p=>Number(sorted[Math.max(0,Math.ceil(p*sorted.length)-1)].toFixed(2));
 return {n:raw.length,p50:q(.5),p95:q(.95),p99:q(.99),over33_4:raw.filter(x=>x>33.4).length,over50:raw.filter(x=>x>50).length,over100:raw.filter(x=>x>100).length};
}
const jobs=flagship?[['conversation','just_that',2200],['head-scratch','head_scratch',2600],['notice','notice',2650],['near-miss','near_miss',2900],['door','handle',2660],['back-next-near-miss','near_miss',2850]]:[['conversation','almost_ask',2200],['eye','reflection',2200],['lid','lid_open',3260],['sip','sip',3660],['back-next-sip','sip',2850],['sip-replay','sip',3660]];
for(const [engine,api] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await api.launch();
 try{
  // Alternate build order between engines to reduce a fixed warm-cache advantage.
  for(const tag of (flagship?['new']:engine==='chromium'?['old','new']:['new','old']))for(const mode of ['ordinary','rehearsal']){
   const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'no-preference'});
   page.on('pageerror',e=>report.errors.push({engine,tag,mode,message:e.message}));
   if(tag==='new')await page.addInitScript(()=>{
    const observer=new MutationObserver(()=>{if(document.querySelector('[data-art-layer="chair-legs"][data-prepared="true"]')){window.platesPreparedMs=performance.now();observer.disconnect();}});
    observer.observe(document,{subtree:true,attributes:true,childList:true});
   });
   await page.goto(pathToFileURL(join(out,tag+'.html')).href+'#'+mode,{waitUntil:'load'});
   await page.waitForFunction(()=>window.stagePaintMs>0&&window.readyLabel());
   if(tag==='new')await page.waitForFunction(()=>document.querySelector('[data-art-layer="chair-legs"]')?.getAttribute('data-prepared')==='true',{},{timeout:12000});
   const startup=await page.evaluate(()=>({firstStageMs:window.stagePaintMs,platesPreparedMs:window.platesPreparedMs??null,heap:performance.memory?.usedJSHeapSize??null}));
   const data={engine,browser:browser.version(),tag,mode,startup,jobs:[]};
   if(flagship){
    // Warm each distinct cast and stage before sampling the stable episode.
    await page.evaluate(async ({labels,mode})=>{
     for(const label of labels){
      if(mode==='ordinary')window.go(label);
      else{const v=document.querySelector('select[aria-label="Select shot"]');const o=[...v.options].find(o=>o.text.toLowerCase()===label.replaceAll('_',' '));if(!o)throw Error('Missing warm-up shot '+label);v.value=o.value;v.dispatchEvent(new Event('change',{bubbles:true}));}
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
     }
    },{labels:[...new Set(jobs.map(j=>j[1]))],mode});
   }
   for(const [purpose,label,ms] of jobs){
    const frames=await page.evaluate(async ({label,ms,mode,repeat})=>{
     const next=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())));
     const names=t=>t.replace(/[_-]/g,' ').toLowerCase();
     const playButton=()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='Play film');
     const pause=()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='Pause')?.click();
     function select(id){
      if(mode==='ordinary'){window.go(id);return;}
      const v=document.querySelector('select[aria-label="Select shot"]');
      const o=[...v.options].find(o=>names(o.text)===names(id));if(!o)throw Error('Missing shot '+id);
      v.value=o.value;v.dispatchEvent(new Event('change',{bubbles:true}));
     }
     function step(delta){
      if(mode==='ordinary')return window.step(delta);
      document.querySelector('[aria-label="'+(delta<0?'Previous shot':'Next shot')+'"]').click();
     }
     pause();select(label==='sip'&&!repeat?'lid_open':'opening');await next();await next();
     let before=await next(),start=before,frames=[],commandIndex=0;
     select(label);
     const nav=[[-1,660],[1,880],[-1,1500],[1,1720],[-1,2240],[1,2460]];
     if(mode==='rehearsal'&&!repeat){await next();playButton()?.click();}
     while(before-start<ms){
      const t=await next();frames.push(t-before);before=t;
      if(repeat&&commandIndex<nav.length&&t-start>=nav[commandIndex][1]){
       const [delta]=nav[commandIndex++];step(delta);await Promise.resolve();
       if(mode==='rehearsal'&&delta>0)playButton()?.click();
      }
     }
     pause();return {frames,cmds:commandIndex};
    },{label,ms,mode,repeat:purpose.startsWith('back-next-')});
    if(purpose.startsWith('back-next-')&&frames.cmds!==6)throw Error('Missed a repeat navigation action.');
    data.jobs.push({purpose,label,requestedMs:ms,...summary(frames.frames),rawMs:frames.frames.map(t=>Number(t.toFixed(3)))});
    console.log(engine,tag,mode,purpose,JSON.stringify(summary(frames.frames)));
   }
   data.pooled=summary(data.jobs.flatMap(j=>j.rawMs));data.heapAfter=await page.evaluate(()=>performance.memory?.usedJSHeapSize??null);
   if(mode==='rehearsal'){
    for(const [label,ms] of (flagship?[['head_scratch',1250],['notice',1400],['near_miss',1450],['handle',1700]]:[['almost_ask',1250],['reflection',1400],['lid_open',1900],['sip',1900]])){
     await page.evaluate(async ([label,ms])=>{
      const frame=()=>new Promise(done=>requestAnimationFrame(done));
      const v=document.querySelector('select[aria-label="Select shot"]'),n=s=>s.replaceAll('_',' ').toLowerCase();
      v.value=[...v.options].find(o=>n(o.text)===n(label)).value;v.dispatchEvent(new Event('change',{bubbles:true}));await frame();
      const slider=document.querySelector('input[aria-label="Shot time"]');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(slider,String(ms));
      slider.dispatchEvent(new Event('input',{bubbles:true}));slider.dispatchEvent(new Event('change',{bubbles:true}));await frame();await frame();
      const got=Number(document.querySelector('.reel-time output').textContent.split('/')[0]);if(Math.abs(got-ms/1000)>.052)throw Error('Unmatched shot clock '+got+' vs '+ms/1000);
     },[label,ms]);
     await page.locator('.story-stage').screenshot({path:join(out,'pixels',[engine,tag,label,ms].join('-')+'.png')});
    }
   }
   report.runs.push(data);await page.close();
   await writeFile(join(out,'metrics.json'),JSON.stringify(report,null,2)+'\n');
  }
 }finally{await browser.close();}
}
if(report.errors.length)throw Error(JSON.stringify(report.errors));
