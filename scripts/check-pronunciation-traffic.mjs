import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.LIF_PREVIEW||'http://127.0.0.1:4194/Learningisfun/';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
const ctx=await browser.newContext({reducedMotion:'reduce'}),page=await ctx.newPage();
const audio=[];let slow=true;
await ctx.route('**/*.mp3',async route=>{audio.push(route.request().url());if(slow)await new Promise(r=>setTimeout(r,180));await route.continue();});
await page.addInitScript(()=>{
  const k='lif:study:v1:lif-public-practice';localStorage.setItem(k,JSON.stringify({version:1,focus:false,flow:true,animation:'none',audio:{mode:'audio',repeats:1,speed:1.5,deviceFirst:false}}));
});
const study=()=>page.getByRole('button',{name:'Study now',exact:true}).click();
const start=async()=>{await page.goto(base+'#/practice/pronunciation/zh');await page.reload();await study();};
async function fifty(){
 for(let n=0;n<50;n++){
   if(n===30)await page.getByRole('button',{name:'Continue studying'}).click();
   await page.locator('.listen-prompt').waitFor();await page.getByText('Listen again',{exact:true}).waitFor();
   await page.keyboard.press('Enter');await page.locator('.study-paper[data-back=true]').waitFor();
   await page.keyboard.press('3');await page.locator('.study-paper[data-back=true]').waitFor({state:'detached'});
 }
}
try{
 await start();await fifty();const uncached=audio.length,unique=new Set(audio).size;
 assert.equal(uncached,24);assert.equal(unique,24);
 slow=false;await start();await fifty();const cached=audio.length-uncached;assert.equal(cached,0);
 console.log(JSON.stringify({presentationsPerPass:50,uniqueWords:24,uncachedDownloads:uncached,cachedDownloads:cached,artificialDelayMs:180}));
}finally{await browser.close();}
