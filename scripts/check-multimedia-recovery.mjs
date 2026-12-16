// Synthetic quota and corrupt-recording faults on a local build, with real IndexedDB transactions.
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.LIF_PREVIEW||'http://127.0.0.1:4194/Learningisfun/';
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Use a local preview for fault injection.');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
const ctx=await browser.newContext({reducedMotion:'reduce'}),page=await ctx.newPage();
const btn=name=>page.getByRole('button',{name,exact:true});
await ctx.addInitScript(()=>{
  const write=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){
    if(this.name==='blobs'&&window.fixtureFull)throw new DOMException('Fixture storage full','QuotaExceededError');
    return write.apply(this,args);
  };
  if(window.speechSynthesis)Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[]});
});
try{
 await page.goto(base+'#/practice/pronunciation/zh');await btn('Study preferences').click();
 await page.getByText('Flashcard controls',{exact:true}).click();await page.getByText('Keyboard & controller',{exact:true}).click();
 const replay=page.getByLabel('Shortcut for replay');await replay.press('3');await page.getByText('Choose an unused letter, number, arrow, Space or Enter.').waitFor();
 await replay.press('r');await btn('Test a shortcut here').press('r');await page.getByText('r → replay',{exact:true}).waitFor();
 await btn('Apply preferences').click();await page.reload();await btn('Study preferences').click();await page.getByText('Flashcard controls',{exact:true}).click();
 await page.getByText('Keyboard & controller',{exact:true}).click();assert.equal(await replay.inputValue(),'r');await replay.press('Backspace');assert.equal(await replay.inputValue(),'');
 await btn('Restore default shortcuts').click();assert.equal(await replay.inputValue(),'6');await btn('Apply preferences').click();await btn('Offline audio').click();
 await page.evaluate(()=>{window.fixtureFull=true;});await btn('Download remaining audio').click();
 await page.getByText(/Some files could not be saved/).waitFor();await page.getByText(/0 of 48 recordings stored/).waitFor();
 await page.evaluate(()=>{window.fixtureFull=false;});
 let delay=true,bad='';
 await ctx.route('**/*.mp3',async route=>{
   if(delay)await new Promise(r=>setTimeout(r,120));
   if(bad===route.request().url())return route.fulfill({contentType:'audio/mpeg',body:'invalid recording'});
   return route.continue();
 });
 await btn('Download remaining audio').click();await page.getByText(/^[1-9]\d* \/ 48 checked/).waitFor();
 await btn('Pause download').click();await page.getByText(/Download paused/).waitFor();delay=false;
 await btn('Download remaining audio').click();await page.getByText(/48 of 48 recordings stored/).waitFor();
 await btn('Remove downloads').click();await page.getByText(/0 of 48 recordings stored/).waitFor();
 await page.evaluate(()=>{const k='lif:study:v1:lif-public-practice';localStorage.setItem(k,JSON.stringify({version:1,focus:false,audio:{mode:'listening',deviceFirst:false,repeats:1}}));});
 await ctx.setOffline(true);await page.reload();await btn('Study now').click();
 await page.getByText('No playable pronunciations in this deck. Choose another presentation.').waitFor();
 await page.getByText(/0 of 24 eligible for listening/).waitFor();
 await ctx.setOffline(false);bad=base+'pronunciation/v1/d17f23354cc59dcbd3acbccc.mp3';
 await btn('Study now').click();await page.getByText('Recording unavailable · visual recall').waitFor();await page.locator('.book-prompt').getByText('发现',{exact:true}).waitFor();
 await page.keyboard.press('Enter');await page.locator('.study-paper[data-back=true]').waitFor();
 await page.evaluate(()=>{window.dispatchEvent(new KeyboardEvent('keydown',{key:'3',repeat:true,bubbles:true}));});
 assert.equal(await page.locator('.study-paper[data-back=true]').count(),1);
 await page.keyboard.press('3');await page.locator('.study-paper[data-back=false]').waitFor();
 console.log('Quota failure rolled back binary writes. Interrupted pack resumed. Removing recordings retained all cards. Empty offline listening and corrupt audio recovered. Held rating key was ignored.');
}finally{await browser.close();}
