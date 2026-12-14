// Recover portable, cropped character plates and rig calibration from our own native artwork.
// Run after building the reference HTML. The published readers never launch Chromium.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {starts,pairs} from './fixture.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const [ref,out]=process.argv.slice(2);
if(!ref||!out)throw Error('Usage: node calibrate.mjs NATIVE.html ART_DIRECTORY');
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1,reducedMotion:'no-preference'});
await mkdir(out,{recursive:true});
const show=s=>'#exchange-stage '+s+',#exchange-stage '+s+' *{visibility:visible!important}';
const hide=s=>'#exchange-stage '+s+',#exchange-stage '+s+' *{visibility:hidden!important}';
async function plate(css){
 await page.evaluate(css=>{document.getElementById('isolate').textContent='#exchange-stage *{visibility:hidden!important}'+css;},css);
 const png=await page.screenshot({omitBackground:true,clip:{x:0,y:0,width:960,height:540}});
 return page.evaluate(async src=>{
  const img=new Image();img.src=src;await img.decode();
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
  const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
  const rgba=ctx.getImageData(0,0,c.width,c.height).data;
  let x=c.width,y=c.height,right=-1,bottom=-1;
  for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++)if(rgba[(j*c.width+i)*4+3]){
   x=Math.min(x,i);right=Math.max(right,i);y=Math.min(y,j);bottom=Math.max(bottom,j);
  }
  if(right<0)throw Error('Empty calibration plate');
  const crop=document.createElement('canvas');crop.width=right-x+1;crop.height=bottom-y+1;
  crop.getContext('2d').drawImage(c,-x,-y);
  return {x,y,width:crop.width,height:crop.height,src:crop.toDataURL('image/png')};
 },'data:image/png;base64,'+png.toString('base64'));
}
async function seek(ms){await page.evaluate(ms=>{document.getElementById('isolate').textContent='';window.exchange.seek(ms);},ms);}
function geometry({id,hand}){
 const arm=document.querySelector('[data-actor="'+id+'"] [data-arm="'+hand+'"]');
 const m=arm.getScreenCTM(),d=arm.querySelector(':scope>path').getAttribute('d');
 const coords=d.match(/[-+]?\d*\.?\d+(?:e[-+]?\d+)?/gi).map(Number);
 const p=arm.querySelector('[data-hand]').getScreenCTM();
 return {matrix:[m.a,m.b,m.c,m.d,m.e,m.f],wrist:{x:p.e,y:p.f},
  elbow:{x:m.a*coords[4]+m.c*coords[5]+m.e,y:m.b*coords[4]+m.d*coords[5]+m.f}};
}
try{
 await page.goto(pathToFileURL(resolve(ref)).href);await page.evaluate(()=>window.exchange.ready);
 await page.addStyleTag({content:'html,body,main,#frame,#exchange-stage{background:transparent!important} main{margin:0!important;padding:0!important;width:960px!important;max-width:none!important}main>:not(#frame){display:none!important}#frame{height:540px!important;width:960px!important;border-radius:0!important}#exchange-stage{transform:none!important}'});
 await page.evaluate(()=>{const s=document.createElement('style');s.id='isolate';document.head.append(s);});
 for(const [cast,ids] of Object.entries(pairs)){
  const before=Date.now();
  await page.evaluate(name=>window.exchange.setCast(name),cast);
  await seek(16310);
  const metadata=await page.evaluate(ids=>ids.map(id=>{
   const arm=document.querySelector('[data-actor="'+id+'"] [data-contact-wrist]').closest('[data-arm]');
   const m=arm.getScreenCTM(),palette=JSON.parse(document.querySelector('#take').textContent).stageAssets.characters[id].rig.palette;
   return {id,hand:arm.dataset.arm,scale:Math.hypot(m.a,m.b),ink:arm.querySelector('path').getAttribute('stroke'),shirt:palette.shirt,skin:palette.skin};
  }),ids);
  await seek(0);
  const assets={width:960,height:540,background:await plate('#exchange-stage .story-world{visibility:visible!important}'),foreground:await plate(show('img[data-layer]')),actors:[]};
  for(const [i,actor] of metadata.entries()){
   const subject='[data-actor="'+actor.id+'"]',head=subject+' .conversation-head';
   Object.assign(actor,{role:i?'receiver':'giver',faces:{},bodies:{},keys:[]});
   const faceLookup=new Map(),bodyLookup=new Map();
   const bodyCSS=show(subject+' svg')+hide(head)+hide(subject+' [data-arm="'+actor.hand+'"]')+hide(subject+' [data-contact-object]');
   function remember(art,library,lookup,prefix){
    const hash=createHash('sha256').update(JSON.stringify(art)).digest('hex');
    if(!lookup.has(hash)){
     const id=prefix+lookup.size;
     library[id]=art;lookup.set(hash,id);
    }
    return lookup.get(hash);
   }
   for(const [step,start] of starts.entries()){
    const keys=[];
    for(const t of [0,550,1150,1900]){
     await seek(start+t);
     const pose=await page.evaluate(geometry,actor);
     const face=remember(await plate(show(head)),actor.faces,faceLookup,'face');
     const body=remember(await plate(bodyCSS),actor.bodies,bodyLookup,'body');
     keys.push({t,face,body,...pose});
    }
    actor.keys[step]=keys;
   }
   actor.body=actor.bodies.body0;
   assets.actors.push(actor);
   console.log(cast,actor.id,actor.hand,'body',actor.body.width,actor.body.height,'faces',faceLookup.size);
  }
  await writeFile(resolve(out,cast+'.json'),JSON.stringify(assets));
  console.log(cast,'calibrated in',((Date.now()-before)/1000).toFixed(1),'s');
 }
}finally{await browser.close();}
