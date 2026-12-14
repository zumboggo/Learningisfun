// Build an individual offline trial. Only the chosen adapter goes into its HTML.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import sharp from 'sharp';
import {pairs} from './fixture.mjs';

const dir=dirname(fileURLToPath(import.meta.url)),root=resolve(dir,'../..');
const [renderer='native',output,artDir]=process.argv.slice(2);
if(!['native','rive','anime'].includes(renderer)||!output)throw Error('Use node experiments/pencil-exchange/build.mjs native|rive|anime OUTPUT.html [ART_DIRECTORY]');
const read=path=>readFile(resolve(root,'public/stories/animated',path));
const room=JSON.parse(await read('sets/reading-room/set.json'));
const ink='data:image/webp;base64,';
for(const image of [room,...room.stage.layers]){
  image.src=renderer==='native'?ink+(await readFile(resolve(root,'public',image.src))).toString('base64'):'stories/animated/sets/reading-room/room.webp';
}
// Limit the test to one portable object. The paintings and blocking marks come from The Emergency.
room.stage.objects={pencil:room.stage.objects.pencil};
const characters={};
for(const id of Object.values(pairs).flat()){
  const c=JSON.parse(await read('rigs/'+id.toLowerCase()+'-cartoon.json'));
  characters[id]=renderer==='native'?c:{name:c.name,expressions:{neutral:{}},rig:{preset:'cartoon-v1'}};
}
const plates={},images=[],cache=new Map();
if(renderer!=='native'){
  if(!artDir)throw Error('Supply the unpacked calibration directory.');
  for(const cast of Object.keys(pairs)){
    const group=JSON.parse(await readFile(resolve(artDir,cast+'.json'),'utf8'));
    for(const plate of [group.background,group.foreground,...group.actors.flatMap(a=>[a.body,...Object.values(a.bodies||{}),...Object.values(a.faces)])]){
      if(!cache.has(plate.src)){
        const compressed=await sharp(Buffer.from(plate.src.split(',')[1],'base64')).webp({lossless:true}).toBuffer();
        cache.set(plate.src,images.length);images.push('data:image/webp;base64,'+compressed.toString('base64'));
      }
      plate.src=cache.get(plate.src);
    }
    plates[cast]=group;
  }
}
const stageAssets={characters,backgrounds:{library:room}};
const entry=resolve(dir,'host.js'),adapter=resolve(dir,renderer==='native'?'native.jsx':renderer+'/adapter.js');
const result=await build({root,publicDir:false,configFile:false,logLevel:'warn',resolve:{alias:{'exchange-adapter':adapter,'@':resolve(root,'src')}},
  define:{'process.env.NODE_ENV':'"production"'},build:{lib:{entry,formats:['iife'],name:'ExchangeTrial'},assetsInlineLimit:Infinity,write:false,minify:true}});
const files=(result[0]||result).output;
const css=files.filter(f=>f.fileName.endsWith('.css')).map(f=>f.source).join('\n');
const js=files.find(f=>f.type==='chunk'&&f.isEntry).code;
const title={native:'Native Story 2',anime:'animeStudio',rive:'Rive Canvas bridge'}[renderer];
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'${renderer==='rive'?" 'wasm-unsafe-eval'":''}; connect-src data: blob:; base-uri 'none'">
<title>Pencil exchange · ${title}</title><style>${css}</style><main><h1>Pencil exchange · ${title}</h1>
<div id="frame"><div id="exchange-stage" aria-label="The reading-room exchange"></div></div>
<p id="dialogue"></p><input id="timeline" aria-label="Time in take" type="range" min="0" max="20000" step="1">
<div class="controls"><button id="play">Play</button><button id="prev">Previous beat</button><button id="next">Next beat</button><output id="time"></output></div>
<div class="controls options"><label>Cast <select id="cast"><option value="primary">Mei and Kevin</option><option value="recast">Mr. Hepting and Lin</option></select></label>
<label><input id="hide" type="checkbox">Hide dialogue</label><label><input id="motion" type="checkbox">Reduced motion</label><button id="save">Bookmark</button><button id="restore">Restore</button></div>
<p role="status" id="status"></p></main><script type="application/json" id="take">${JSON.stringify({renderer,stageAssets,plates,images}).replaceAll('<','\\u003c')}</script><script>${js.replace(/<\/script/gi,'<\\/script')}</script></html>`;
await mkdir(dirname(resolve(output)),{recursive:true});await writeFile(output,html);
console.log(renderer,Buffer.byteLength(html),'bytes',output);
