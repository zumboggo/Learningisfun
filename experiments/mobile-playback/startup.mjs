// Separate counterbalanced local startup observations from continuous playback.
import {writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [dir,entry]=process.argv.slice(2),folder=resolve(dir);
const {chromium,webkit}=await import(entry?pathToFileURL(resolve(entry)).href:'playwright');
const runs=[];
for(const [engine,api] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await api.launch();
 try{
  for(let attempt=0;attempt<3;attempt++)for(const mode of ['ordinary','rehearsal'])for(const tag of ((attempt+(engine==='webkit'?1:0))%2===0?['old','new']:['new','old'])){
   const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'no-preference'});
   if(tag==='new')await page.addInitScript(()=>{
    const observer=new MutationObserver(()=>{if(document.querySelector('[data-art-layer="chair-legs"][data-prepared="true"]')){window.platesPreparedMs=performance.now();observer.disconnect();}});
    observer.observe(document,{childList:true,subtree:true,attributes:true});
   });
   await page.goto(pathToFileURL(join(folder,tag+'.html')).href+'#'+mode);
   await page.waitForFunction(newCode=>window.stagePaintMs>0&&(!newCode||window.platesPreparedMs>0),tag==='new');
   let heap=null;
   if(engine==='chromium'){
    const cdp=await page.context().newCDPSession(page);heap=await cdp.send('Runtime.getHeapUsage');await cdp.detach();
   }
   runs.push({engine,tag,mode,attempt:attempt+1,heap,...await page.evaluate(()=>({firstStageMs:Math.round(window.stagePaintMs),platesMs:window.platesPreparedMs?Math.round(window.platesPreparedMs):null,rendererHeap:performance.memory?.usedJSHeapSize??null}))});
   await page.close();
  }
 }finally{await browser.close();}
}
await writeFile(join(folder,'startup.json'),JSON.stringify(runs,null,2)+'\n');
