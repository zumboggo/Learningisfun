import {parseArgs} from 'node:util';
import {createRequire} from 'node:module';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {inspectStage} from './geometry.mjs';

const {values: {file, renderer, output, mode, cast: singleCast, viewport: singleViewport}} = parseArgs({options: {
  file: {type:'string'}, renderer:{type:'string'}, output:{type:'string'}, mode:{type:'string',default:'all'},
  cast:{type:'string'}, viewport:{type:'string'},
}});
if (!file || !output || !['native','anime','rive'].includes(renderer) || !['all','performance','playback','smoke'].includes(mode)) {
  throw Error('Pass --file EDITION.html --renderer native|anime|rive --output DIRECTORY [--mode playback|performance]');
}
const casts = singleCast ? [singleCast] : ['primary','recast'];
const viewports = {desktop:{width:1280,height:720},phone:{width:390,height:844},tablet:{width:1024,height:768}};
const sizes = singleViewport ? [singleViewport] : ['desktop','phone'];
if (casts.some(id => !['primary','recast'].includes(id)) || sizes.some(id => !Object.hasOwn(viewports,id))) throw Error('Unknown cast or viewport');
const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
// A rebuild may replace the candidate while a long run is still in progress.
// Bind every drill and every reported checksum to the same immutable bytes.
const archived = await readFile(file);
const bytes = archived.length;
const sha256 = createHash('sha256').update(archived).digest('hex');
const staging = await mkdtemp(path.join(tmpdir(),'pencil-exchange-review-'));
const frozenPath = path.join(staging,path.basename(file));
await writeFile(frozenPath,archived);
const url = pathToFileURL(frozenPath);
const times = [3600,5200,6400,15300,16300,16310,16700,19000];
const browser = await chromium.launch({args:['--enable-precise-memory-info']});
const identity = {renderer,bytes,sha256,browser:browser.version()};
const write = async (dir,name,obj) => writeFile(path.join(dir,name+'.json'),JSON.stringify(obj,null,2)+'\n');
const paint = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const invoke = (page,method,arg) => page.evaluate(async ({method,arg}) => {
  await window.exchange[method](arg);
}, {method,arg});
const inspect = page => page.evaluate(inspectStage);
async function seek(page,ms) {
  await invoke(page,'seek',ms);
  await paint(page);
  return inspect(page);
}

async function open(cast,size,reduced=false,engine=browser) {
  const context = await engine.newContext({offline:true,viewport:viewports[size],deviceScaleFactor:1,reducedMotion:reduced?'reduce':'no-preference'});
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const requests = [], errors = [];
  page.on('request', request => {if (/^https?:/.test(request.url())) requests.push(request.url());});
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    function watch() {
      if (!window.exchange?.ready) {requestAnimationFrame(watch); return;}
      Promise.resolve(window.exchange.ready).then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
        window.__reviewFirstDrawMs = performance.now();
      })));
    }
    watch();
  });
  try {
    const target = new URL(url); target.searchParams.set('cast',cast);
    await page.goto(target.href, {waitUntil:'load'});
    try {await page.waitForFunction(() => Number.isFinite(window.__reviewFirstDrawMs), null, {timeout:18000});}
    catch (error) {
      const status=await page.locator('#status').textContent({timeout:1000}).catch(()=>null);
      throw Error('Renderer did not draw its first scene. '+[status,...errors,error.message].filter(Boolean).join(' / '));
    }
    await page.locator('#exchange-stage').waitFor();
    const opening = await inspect(page);
    if (opening.renderer !== renderer || opening.cast !== cast) throw Error(`Wrong edition or cast on first draw: ${opening.renderer}/${opening.cast}`);
    return {context,page,errors,requests,firstDraw:await page.evaluate(() => window.__reviewFirstDrawMs)};
  } catch (error) {
    await context.close();
    throw error;
  }
}

async function benchmark(cast,size,dir) {
  const samples = [];
  for (let run=1;run<=3;run++) {
    // Each cold sample gets a fresh process and browser profile. The file
    // system cache and operating-system graphics services remain available.
    const coldBrowser = await chromium.launch({args:['--enable-precise-memory-info']});
    try {
      const {page,context,errors,requests,firstDraw} = await open(cast,size,false,coldBrowser);
      await invoke(page,'pause');
      await seek(page,15000);
      const intervals = await page.evaluate(async () => {
        const readings = [];
        await window.exchange.play();
        await new Promise(resolve => {
          let first,previous;
          function frame(time){
            first ??= time;
            if (previous !== undefined) readings.push(time-previous);
            previous=time;
            if (time-first<2200) requestAnimationFrame(frame); else resolve();
          }
          requestAnimationFrame(frame);
        });
        await window.exchange.pause();
        return readings.sort((a,b)=>a-b);
      });
      const end = await inspect(page);
      await seek(page,19000);
      const cdp = await context.newCDPSession(page);
      await cdp.send('HeapProfiler.collectGarbage');
      const heap = await cdp.send('Runtime.getHeapUsage');
      const quantile = p => intervals[Math.floor((intervals.length-1)*p)];
      samples.push({run,firstDrawMs:firstDraw,intervalCount:intervals.length,medianMs:quantile(.5),p95Ms:quantile(.95),
        worstMs:intervals.at(-1),over50:intervals.filter(value=>value>50).length,heap,advanceMs:end.timeMs-15000,requests,errors});
    } finally {await coldBrowser.close();}
  }
  await write(dir,'performance',{...identity,cast,viewport:viewports[size],samples});
}

async function playback(cast,size,dir) {
  const {context,page,requests,errors} = await open(cast,size);
  const evidence = { ...identity,cast,viewport:viewports[size],frames:[],checks:[],requests,errors};
  const check = (name,pass,detail) => evidence.checks.push({name,pass:Boolean(pass),detail});
  try {
    await page.locator('#hide').check();
    await invoke(page,'pause');
    const start=await seek(page,0),end=await seek(page,19000);
    check('The holder changes from giver to receiver',start.owner && end.owner && start.owner!==end.owner,{giver:start.owner,receiver:end.owner});
    for (const ms of times) {
      const shot = await seek(page,ms);
      evidence.frames.push(shot);
      const expected = ms<=16310 ? start.owner : end.owner;
      const measured = shot.domGeometry?.holder ?? shot.inspection?.owner;
      check('Ownership at '+ms,shot.owner===expected && measured===expected,{expected,logical:shot.owner,inspection:measured,source:shot.inspection?.source});
      check((shot.domGeometry?'Rendered SVG pencil count at ':'Adapter-reported pencil count at ')+ms,(shot.domGeometry?.count ?? shot.inspection?.count)===1);
      await page.locator('#exchange-stage').screenshot({path:path.join(dir,`frame-${ms}.png`)});
    }
    const shared = evidence.frames.find(shot=>shot.timeMs===16310);
    check('The two hands share contact at 16.310 s',shared?.phase==='shared-contact',shared?.phase);
    await invoke(page,'pause'); await page.waitForTimeout(500);
    const anchor = await seek(page,16310); await page.waitForTimeout(800); const held=await inspect(page);
    check('Pause freezes shared contact',held.timeMs===anchor.timeMs && held.owner===start.owner && held.phase===anchor.phase,held);
    await invoke(page,'play'); await page.waitForTimeout(550); await invoke(page,'pause'); await paint(page);
    const resumed = await inspect(page);
    check('Resume advances across release',resumed.timeMs>anchor.timeMs && resumed.owner===end.owner,resumed);
    await seek(page,15001);const bookmark=await page.evaluate(()=>window.exchange.save());
    await seek(page,3600);await invoke(page,'restore',bookmark);await paint(page);const restored=await inspect(page);
    check('Restore settles the give beat',restored.step===anchor.step && restored.owner===end.owner,restored);
    // Drive the actual local bookmark buttons and reload the standalone.
    await seek(page,15001);
    await page.locator('#save').click();
    await page.reload();
    await page.waitForFunction(() => Number.isFinite(window.__reviewFirstDrawMs));
    await page.locator('#restore').click();
    await paint(page);
    const reloaded=await inspect(page);
    check('Reloading the saved file restores a settled transfer',reloaded.step===anchor.step && reloaded.owner===end.owner && reloaded.inspection?.count===1,reloaded);
    await page.locator('#hide').check();
    await invoke(page,'back');await paint(page);const prev=await inspect(page);
    await invoke(page,'next');await paint(page);const forward=await inspect(page);
    check('Back and Next re-enter the give beat',prev.step!==anchor.step && forward.step===anchor.step && forward.owner===start.owner,{prev,forward});
    await seek(page,3650);await invoke(page,'next');await invoke(page,'next');await invoke(page,'next');await invoke(page,'next');await paint(page);
    const skipped=await inspect(page);await seek(page,19000);await page.waitForTimeout(700);const settled=await inspect(page);
    check('Fast advance cancels the interrupted offer',skipped.step===anchor.step && settled.owner===end.owner && settled.inspection?.count===1,{skipped,settled});
    const frozen=await seek(page,16310);const holdMs=(cast==='primary' && size==='phone')?30000:1200;
    await page.waitForTimeout(holdMs);const finalHold=await inspect(page);
    check(`Reading hold of ${holdMs} ms`,finalHold.timeMs===frozen.timeMs && finalHold.phase===frozen.phase && finalHold.owner===start.owner && finalHold.inspection?.count===1,finalHold);
    await invoke(page,'setReduced',true);const reduced=await seek(page,15020);
    check('Reduced motion resolves ownership on entry',reduced.reduced && reduced.owner===end.owner && reduced.inspection?.count===1,reduced);
    await invoke(page,'setReduced',false);
    await invoke(page,'setCast',cast==='primary'?'recast':'primary');
    await invoke(page,'restore',bookmark);await paint(page);
    const swapped=await inspect(page);
    check('A bookmark restores the original cast after a cast change',swapped.cast===cast && swapped.owner===end.owner && swapped.step===anchor.step,swapped);
    await seek(page,0);
    {
      await page.screencast.start({path:path.join(dir,'exchange.webm'),size:viewports[size]});
      try {
        evidence.live = await page.evaluate(async () => {
          const samples=[];
          let last=0;
          await window.exchange.play();
          await new Promise((resolve,reject) => {
            const deadline=performance.now()+45000;
            function frame(now){
              if(now>deadline){reject(Error('Timed playback did not finish'));return;}
              const s=window.exchange.snapshot();
              if(now-last>=160 || (s.timeMs>=15800 && s.timeMs<=16700)) {
                const {count,owner,gripError,pencilLength,source}=s.inspection;
                samples.push({timeMs:s.timeMs,phase:s.phase,owner:s.owner,drawnOwner:owner,count,
                  gripFraction: Number.isFinite(gripError) && pencilLength>0 ? gripError/pencilLength : null,source});
                last=now;
              }
              if(s.timeMs>=20000)resolve();else requestAnimationFrame(frame);
            }
            requestAnimationFrame(frame);
          });
          return samples;
        });
        const live=evidence.live;
        check('Live adapter reports one pencil across the exchange',live.every(s=>s.count===1));
        check('Live take includes measured shared-contact frames',live.some(s=>s.phase==='shared-contact'));
        check('Reported and scripted owner agree during live playback',live.every(s=>s.owner===s.drawnOwner));
      }
      finally {await page.screencast.stop();}
    }
    const reducedVisit=await open(cast,size,true);
    try {
      const initialReduced=await seek(reducedVisit.page,15001);
      const disabled=await reducedVisit.page.locator('#play').isDisabled();
      check('System motion preference opens the resolved pose',initialReduced.reduced && initialReduced.owner===end.owner && disabled,initialReduced);
    } finally {await reducedVisit.context.close();}
    check('Playback made no HTTP requests or uncaught exceptions',requests.length===0 && errors.length===0,{requests,errors});
  } finally {await write(dir,'playback',evidence);await context.close();}
}

try {
  for(const cast of casts) for(const size of sizes){
    const dir=path.join(path.resolve(output),renderer,cast,size);await mkdir(dir,{recursive:true});
    if(mode==='smoke') {
      const {page,context,requests,errors}=await open(cast,size);
      try {
        const frames=[];
        for(const ms of times){
          frames.push(await seek(page,ms));
          await page.locator('#exchange-stage').screenshot({path:path.join(dir,`frame-${ms}.png`)});
        }
        await page.locator('#prev').click();await page.locator('#next').click();await paint(page);
        await write(dir,'smoke',{...identity,cast,viewport:viewports[size],frames,requests,errors,returned:await inspect(page)});
      } finally {await context.close();}
    } else {
      if(mode!=='playback')await benchmark(cast,size,dir);
      if(mode!=='performance')await playback(cast,size,dir);
    }
    console.log(renderer,cast,size,mode);
  }
} finally {await browser.close();await rm(staging,{recursive:true,force:true});}
