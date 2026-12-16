// Install the localhost build in a temporary Chrome profile and uninstall it after the check.
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.LIF_PREVIEW||'http://127.0.0.1:4194/Learningisfun/';
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Use an isolated local preview.');
const profile=await mkdtemp(join(tmpdir(),'lif-installed-'));
const ctx=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROME_PATH,headless:false});
const tab=ctx.pages()[0],cdp=await ctx.newCDPSession(tab);
const atlas=process.env.LIF_ATLAS_PWA==='1',route=atlas?'#/practice/atlas/china':'#/practice/pronunciation/zh';
const ready=p=>atlas?p.getByRole('heading',{name:/Discover China/}):p.getByRole('button',{name:'Study now',exact:true});
let installed=false;
try{
  await tab.goto(base+route);
  await ready(tab).waitFor();
  await tab.getByRole('button',{name:atlas?'Offline media':'Offline audio'}).click();
  await tab.getByRole('button',{name:atlas?'Download remaining media':'Download remaining audio'}).click();
  await tab.getByText(atlas?/42 of 42 media files stored/:/48 of 48 recordings stored/).waitFor({timeout:60000});
  await cdp.send('PWA.install',{manifestId:base,installUrlOrBundleUrl:base});installed=true;
  await cdp.send('PWA.changeAppUserSettings',{manifestId:base,displayMode:'standalone'});
  async function launch(){
    const next=ctx.waitForEvent('page',{timeout:15000});
    await cdp.send('PWA.launch',{manifestId:base,url:base+route});
    const app=await next;
    await ready(app).waitFor();
    assert(await app.evaluate(()=>matchMedia('(display-mode: standalone)').matches));
    return app;
  }
  let app=await launch();await app.close();await ctx.setOffline(true);app=await launch();
  if(!atlas)await app.getByRole('button',{name:'Use Mandarin controller setup'}).click();
  if(atlas){
    await app.locator('.mask-active').waitFor();await app.getByLabel('Practice mode').selectOption('locate');await app.getByRole('button',{name:'Location 1',exact:true}).press('Enter');await app.locator('.target-word').getByText('四川省').waitFor();
    await app.getByLabel('Play pronunciation',{exact:true}).click();await app.locator('.pronounce-controls [data-playing=true]').first().waitFor();await app.waitForFunction(()=>!document.querySelector('.pronounce-controls [data-playing=true]'));console.log('Installed desktop Chrome reopened the atlas offline in standalone mode, located Sichuan and played the downloaded name.');
  }else{
  await app.getByRole('button',{name:'Study now',exact:true}).click();
  await app.locator('.book-prompt').waitFor();await app.keyboard.press('Enter');
  await app.locator('.study-paper[data-back=true]').waitFor();
  await app.getByRole('button',{name:'Play pronunciation',exact:true}).click();
  await app.locator('.pronounce-controls [data-playing=true]').first().waitFor();
  await app.waitForFunction(()=>!document.querySelector('.pronounce-controls [data-playing=true]'));
  await app.keyboard.press('3');await app.locator('.study-paper[data-back=false]').waitFor();
  console.log('Installed Chrome PWA launched in standalone mode, closed, reopened offline, played a stored recording and accepted a controller rating.');
  }
}finally{if(installed)await cdp.send('PWA.uninstall',{manifestId:base}).catch(()=>{});await ctx.close();}
