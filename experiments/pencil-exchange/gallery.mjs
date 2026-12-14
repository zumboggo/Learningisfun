// The gallery displays synchronized screenshots recorded by the independent browser review.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import sharp from 'sharp';
const [evidence,site,mode]=process.argv.slice(2);
if(!evidence||!site)throw Error('Usage: node gallery.mjs EVIDENCE_DIRECTORY SITE_DIRECTORY');
await mkdir(join(site,'frames'),{recursive:true});
for(const cast of ['primary','recast'])for(const engine of ['native','anime','rive']){
 for(const time of [3600,5200,6400,15300,16300,16310,16700,19000]){
  await sharp(join(evidence,engine,cast,'desktop','frame-'+time+'.png'))
   .webp({quality:84}).toFile(join(site,'frames',cast+'-'+engine+'-'+time+'.webp'));
 }
}

// The local evidence gallery can also show captures from the CLI-authored project.
// That timeline runs at 30 fps, so 16.31 s displays its 16.30 s frame.
if(mode==='--with-authoring'){
 for(const cast of ['primary','recast'])for(const time of [3600,5200,6400,15300,16300,16310,16700,19000]){
  await sharp(join(evidence,'rive-cli',cast,'frame-'+(time===16310?16300:time)+'.png'))
   .webp({quality:84}).toFile(join(site,'frames',cast+'-authored-'+time+'.webp'));
 }
 const template=await readFile(new URL('../../public/stories/shared/pencil-exchange-trial/index.html',import.meta.url),'utf8');
 const fourth='<figure data-engine="authored"><div class="still"><img alt="Frame from the authored Rive timeline"></div><figcaption><h2>Authored Rive rig</h2><a href="Rive authoring/Watch the Rive takes.html">Watch the take</a></figcaption></figure>';
 const local=template.replace('<figure data-engine="rive">',fourth+'\n<figure data-engine="rive">')
  .replace('repeat(3,minmax(0,1fr))','repeat(2,minmax(0,1fr))').replace('780px','720px')
  .replace('in three renderers','across the three renderers')
  .replace('The stills come from the three live players.','The three browser columns show live player captures. The authored Rive column shows the official 30 fps CLI capture, with its 16.30 s frame displayed at 16.31 s.')
  .replace('https://github.com/zumboggo/Learningisfun/blob/master/docs/episode-renderer-results.md','Playback comparison.html')
  .replace("f.querySelector('a').href=r+", "if(r!=='authored')f.querySelector('a').href=r+");
 await writeFile(join(site,'index.html'),local);
}
