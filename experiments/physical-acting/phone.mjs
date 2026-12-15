import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';

const [url,output]=process.argv.slice(2);
if(!url||!output)throw Error('Pass a locally served phone-check URL and an output JSON path.');
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch();
try{
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const report=async()=>JSON.parse(await page.locator('pre').textContent());
 async function ready(){
  await page.getByRole('heading',{name:'Phone rehearsal'}).waitFor();
  await page.waitForFunction(()=>{const data=document.querySelector('pre');return data&&JSON.parse(data.textContent).readyMs>0;});
 }
 await page.goto(url);
 await ready();
 await page.getByLabel('Device',{exact:true}).selectOption('Desktop / emulated viewport');
 await page.getByText('Offline and restart checks',{exact:true}).click();
 await page.getByRole('button',{name:'Prepare offline'}).click();
 await page.getByText(/Saved on this device/).waitFor();
 await page.getByRole('button',{name:'Run test'}).click();
 await page.getByRole('button',{name:'Tap to measure response'}).click();
 await page.getByText(/Finished\. Your results/).waitFor({timeout:120000});
 const cold=await report();
 assert.equal(cold.results.length,8);
 assert(cold.results.every(s=>s.frames>0)&&cold.touchToNextPaintMs.length>0);
 assert(cold.results.find(s=>s.scene==='rapid').restored);
 const pause=cold.results.find(s=>s.scene==='pause');
 assert(pause.pauseObserved&&pause.resumeObserved);
 await page.reload();await ready();
 const warm=await report();
 assert(warm.priorOpening&&warm.restoredOpening.readerSteps>0);
 await context.setOffline(true);
 await page.reload();await ready();
 const offline=await report();
 assert.equal(offline.onlineAtOpen,false);
 assert(offline.cachedNavigation&&offline.restoredOpening.readerSteps===warm.restoredOpening.readerSteps);
 assert.equal(await page.locator('.phone-stage [data-actor]').count(),3);
 assert.deepEqual(errors,[]);
 await writeFile(output,JSON.stringify({environment:'Desktop Chromium at 390 × 844 CSS pixels; local HTTP server',browser:browser.version(),cold,warm,offline},null,2)+'\n');
 console.log('Eight real stage probes, painted tap, pause/resume and saved offline reopening passed.');
}finally{await browser.close();}
