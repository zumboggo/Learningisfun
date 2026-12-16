import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.LIF_PREVIEW||'http://127.0.0.1:4195/Learningisfun/';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined}),ctx=await browser.newContext();
const metrics={};let page=await ctx.newPage();
const button=name=>page.getByRole('button',{name,exact:true});
try{
 for(const slug of ['chengdu','china','context']){
   await page.goto(base+'#/practice/atlas/'+slug);await button('Reveal answer').waitFor();
   if(slug!=='context')await page.getByLabel('Zoom in on map').waitFor();
   const cold=await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/\.(webp|mp3)$/.test(r.name)).length);
   await button('Offline media').click();await page.getByLabel('Include example recordings').check();await button(slug==='context'?'Download remaining audio':'Download remaining media').click();await page.getByText('Download checked.',{exact:true}).waitFor({timeout:120000});
   metrics[slug]=await page.evaluate(cold=>{const rs=performance.getEntriesByType('resource').filter(r=>/\.(webp|mp3)$/.test(r.name));return {initialMediaRequests:cold,mediaRequests:rs.length,uniqueFiles:new Set(rs.map(r=>r.name)).size,mediaBodyBytes:rs.reduce((n,r)=>n+r.encodedBodySize,0)};},cold);
   await page.close();page=await ctx.newPage();
 }
 await ctx.setOffline(true);
 for(const slug of ['chengdu','china','context']){await page.goto(base+'#/practice/atlas/'+slug);await button('Reveal answer').click();await page.getByLabel('Play pronunciation',{exact:true}).click();await page.locator('.listen-icon[data-playing=true]').first().waitFor();await page.waitForFunction(()=>!document.querySelector('.listen-icon[data-playing=true]'));await button('Play example').click();await page.locator('.listen-icon[data-playing=true]').first().waitFor();await page.close();page=await ctx.newPage();}
 await ctx.setOffline(false);const corrupt=await browser.newContext();try{const test=await corrupt.newPage(),image='**/atlas/v1/china-southwest-bilingual.webp';
 await corrupt.route(image,r=>r.fulfill({contentType:'image/webp',body:'damaged'}));await test.goto(base+'#/practice/atlas/china');await test.getByText(/Image unavailable/).waitFor();
 await test.getByRole('button',{name:'Offline media',exact:true}).click();await test.getByRole('button',{name:'Download remaining media',exact:true}).click();await test.getByText(/Some files could not be saved/).waitFor();await test.getByText(/41 of 42 media files stored/).waitFor();
 await corrupt.unroute(image);await test.getByRole('button',{name:'Download remaining media',exact:true}).click();await test.getByText('Download checked.',{exact:true}).waitFor();await test.reload();await test.locator('.mask-active').waitFor();console.log('Corrupted image excluded from readiness and recovered on retry.');
 }finally{await corrupt.close();}
 assert(Object.values(metrics).every(m=>m.mediaRequests===m.uniqueFiles));console.log(JSON.stringify(metrics,null,2));console.log('All three packs reopened offline and played word and sentence clips.');
}finally{await ctx.close();await browser.close();}
