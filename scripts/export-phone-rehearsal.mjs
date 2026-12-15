import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'vite';
import {loadExcusePackage,loadLocation} from '../src/components/animated/perfect-excuse.mjs';

const root=resolve(import.meta.dirname,'..'),dir=resolve(process.argv[2]||resolve(root,'dist/stories/shared/phase-five/phone-check'));
const io={readJson:async path=>JSON.parse(await readFile(resolve(root,'public',path),'utf8')),readText:path=>readFile(resolve(root,'public',path),'utf8'),
 imageUrl:async path=>'data:image/webp;base64,'+await readFile(resolve(root,'public',path),'base64')};
const [interview,comedy,reading]=await Promise.all([loadExcusePackage(io,'the-interview'),loadExcusePackage(io,'after-you'),loadLocation('reading-room',io)]);
const assets={characters:interview.assets.characters,backgrounds:{alcove:interview.assets.backgrounds.interview,hall:comedy.assets.backgrounds.entrance,reading}};
// Repeated visits to the library share one embedded painting.
const images=new Map();
for(const room of Object.values(assets.backgrounds))for(const art of [room,...room.stage.layers]){
 if(!images.has(art.src))images.set(art.src,images.size);
 art.src=images.get(art.src);
}
const result=await build({root,configFile:false,publicDir:false,logLevel:'warn',resolve:{alias:{'@':resolve(root,'src')}},
 define:{'process.env.NODE_ENV':'"production"','import.meta.env.VITE_APPWRITE_ENDPOINT':'""','import.meta.env.VITE_APPWRITE_PROJECT_ID':'""','import.meta.env.VITE_APPWRITE_DATABASE_ID':'""'},
 build:{write:false,minify:true,lib:{entry:resolve(root,'src/phone-rehearsal/Main.tsx'),name:'PhoneRehearsal',formats:['iife']}}});
const files=(Array.isArray(result)?result[0]:result).output;
const js=files.find(f=>f.type==='chunk'&&f.isEntry).code,css=files.filter(f=>f.fileName.endsWith('.css')).map(f=>f.source).join('\n');
const data=JSON.stringify({assets,images:[...images.keys()]}).replaceAll('<','\\u003c');
const template='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="diagnostic-bytes" content="0000000000"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; worker-src \'self\'; connect-src \'self\'; base-uri \'none\'"><title>Phone rehearsal · Story 2</title><style>'+css+'</style></head><body><div id="root"></div><script type="application/json" id="sets">'+data+'</script><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
const html=template.replace('name="diagnostic-bytes" content="0000000000"','name="diagnostic-bytes" content="'+String(Buffer.byteLength(template)).padStart(10,'0')+'"');
const hash=createHash('sha256').update(html).digest('hex').slice(0,16);
const sw=`const prefix='story2-phone-rehearsal-',name=prefix+'${hash}',file=new URL('index.html',self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{const cache=await caches.open(name);await cache.add(new Request(file,{cache:'reload'}));await self.skipWaiting();})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==name)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const url=new URL(e.request.url);if(e.request.mode==='navigate'&&[self.registration.scope,file].includes(url.origin+url.pathname))e.respondWith((async()=>{try{return await fetch(e.request);}catch{const cached=await caches.open(name);return await cached.match(file)||Response.error();}})());});`;
await mkdir(dir,{recursive:true});await writeFile(resolve(dir,'index.html'),html);await writeFile(resolve(dir,'offline.js'),sw);
console.log('Private phone rehearsal · '+Buffer.byteLength(html)+' bytes.');
