// Run against a local production preview. The browser profile and practice decks are isolated.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.LIF_PREVIEW||'http://127.0.0.1:4194/Learningisfun/';
const out=process.env.LIF_CAPTURES||'/tmp/lif-s4-browser';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
const ctx=await browser.newContext({viewport:{width:412,height:915},reducedMotion:'reduce'});
const page=await ctx.newPage(),errors=[],requests=[];page.setDefaultTimeout(12000);
page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
const btn=name=>page.getByRole('button',{name,exact:true});
const label=name=>page.getByLabel(name).first();
const settings=async()=>{await btn('Study preferences').click();await page.getByText('Audio and recall',{exact:true}).click();};
const metrics={};
await ctx.addInitScript(()=>{
  sessionStorage.setItem('lif:recall-seed:lif-public-practice:sample-zh:'+new Date().toLocaleDateString(),'mandarin-controller-acceptance');
  const start=AudioBufferSourceNode.prototype.start;
  window.__ended=[];window.__started=[];
  AudioBufferSourceNode.prototype.start=function(...args){window.__started.push(performance.now());this.addEventListener('ended',()=>window.__ended.push(performance.now()),{once:true});return start.apply(this,args);};
  window.__timers=[];
  new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n instanceof Element&&(n.matches('.recall-timer')||n.querySelector('.recall-timer')))window.__timers.push(performance.now());}).observe(document,{subtree:true,childList:true});
});
try{
  await page.goto(base+'#/practice/pronunciation/zh');
  await btn('Study now').waitFor();
  metrics.mediaOnLanding=requests.filter(x=>x.endsWith('.mp3')).length;assert.equal(metrics.mediaOnLanding,0);
  await settings();await label('Language preset').selectOption({label:'Mandarin Balanced'});
  await label('Pronunciation source').selectOption('clip');
  await page.getByText('Focus and timing',{exact:true}).click();
  await label('Speed Focus').check();await label('Flow Mode').check();await label('Recall interval').selectOption('5');await label('When time is up').selectOption('reveal');
  await page.getByText('Flashcard controls',{exact:true}).click();await label('Show rating buttons').uncheck();await btn('Apply preferences').click();
  await btn('Offline audio').click();await label('Include example recordings').check();await btn('Download remaining audio').click();
  await page.getByText(/72 of 72 recordings stored/).waitFor({timeout:60000});
  metrics.packRequests=requests.filter(x=>x.endsWith('.mp3')).length;
  const pos=requests.length;
  await btn('Study now').click();
  const counts={standard:0,audio:0,reverse:0},margins=[];
  for(let i=0;i<30;i++){
    await page.locator('.study-paper[data-back=false]').waitFor();
    await page.waitForFunction(()=>document.querySelector('.book-prompt')&&!document.querySelector('.listen-label'));
    const audio=await page.locator('.listen-prompt').count()>0;
    const front=await page.locator('.book-prompt').innerText();
    const side=audio?'audio':/[\u3400-\u9fff]/.test(front)?'standard':'reverse';
    counts[side]++;
    if(counts[side]===1)await page.screenshot({path:out+'/'+side+'.png'});
    if(audio){
      await page.locator('.recall-timer').waitFor();
      if(counts.audio<=2){await page.keyboard.press('6');await page.waitForFunction(()=>!document.querySelector('.recall-timer'));await page.locator('.recall-timer').waitFor();}
      const timing=await page.evaluate(()=>({timer:window.__timers.at(-1),end:window.__ended.at(-1)}));
      assert(timing.timer>=timing.end-20,JSON.stringify(timing));margins.push(timing.timer-timing.end);
      await page.locator('.study-paper[data-back=true]').waitFor();
      assert((await page.evaluate(()=>performance.now()))-timing.end>=4980);
    }else await page.keyboard.press('Enter');
    await page.locator('.study-paper[data-back=true]').waitFor();
    if(i===0)await page.screenshot({path:out+'/answer.png'});
    await page.keyboard.press(String(i%4+1));
    if(i===1){
      await page.locator('.study-paper[data-back=false]').waitFor();await page.keyboard.press('z');
      await page.locator('.study-paper[data-back=true]').waitFor();await page.keyboard.press('3');
    }
  }
  await page.getByRole('heading',{name:'Practice complete'}).waitFor();assert(Object.values(counts).every(Boolean));
  await page.getByText('Review details',{exact:true}).click();
  assert.equal(await page.locator('.book-receipt details b').evaluateAll(e=>e.reduce((sum,n)=>sum+Number(n.textContent),0)),30);
  metrics.mixed=counts;metrics.timerAfterEndedMs=margins;metrics.cachedMediaRequests=requests.slice(pos).filter(x=>x.endsWith('.mp3')).length;assert.equal(metrics.cachedMediaRequests,0);
  await page.evaluate(()=>navigator.serviceWorker.ready);await ctx.setOffline(true);await page.reload();await btn('Study now').waitFor();
  await btn('Hands-free practice').click();await page.getByText('24 of 24 cards support this sequence.').waitFor();
  await page.getByText('Adjust listening sequence',{exact:true}).click();await label('Recall pause (seconds)').fill('1');
  await btn('Play').click();await page.keyboard.press('p');await page.getByText('Paused',{exact:true}).waitFor();
  await page.keyboard.press('p');await btn('Next').click();await btn('Previous').click();await btn('Replay').click();
  await page.getByText('Practice complete',{exact:true}).waitFor({timeout:180000});metrics.listeningItems=10;
  await btn('Exit listening').click();await page.reload();await btn('Study now').waitFor();await btn('Offline audio').click();
  await page.getByText(/48 of 48 recordings stored/).waitFor();
  metrics.offlineReopen=true;await ctx.setOffline(false);
  for(const [w,h,theme,size] of [[375,667,'book',100],[393,873,'midnight',100],[412,915,'oled',160],[768,1024,'sepia',70],[1024,768,'minimal',100],[1366,768,'lake',100],[1440,900,'forest',100],[390,844,'app',100]]){
    await page.setViewportSize({width:w,height:h});
    await page.evaluate(({theme,size})=>{
      const k='lif:study:v1:lif-public-practice',p=JSON.parse(localStorage.getItem(k));Object.assign(p,{theme,size,answerSize:size,focus:false,flow:false});p.audio.mode='reverse';localStorage.setItem(k,JSON.stringify(p));
    },{theme,size});await page.reload();await btn('Study now').click();
    await page.locator('.book-prompt').waitFor();await page.keyboard.press('Enter');await page.locator('.study-paper[data-back=true]').waitFor();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:out+'/'+theme+'-'+w+'.png'});
  }
  assert.deepEqual(errors,[]);metrics.viewports=8;console.log(JSON.stringify(metrics));
}finally{await writeFile(out+'/result.json',JSON.stringify({...metrics,errors},null,2));await browser.close();}
