import {execFileSync} from 'node:child_process';
import {mkdir,mkdtemp,readFile,writeFile,rm,realpath} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {build} from 'vite';

const [output,sourcePath,mode]=process.argv.slice(2);
if(mode!==undefined&&mode!=='current')throw Error('For a current-only trial, pass current.');
if(!output||!sourcePath)throw Error('Use build.mjs NEW_OUTPUT_DIR PUBLIC_JSON [current].');
const root=resolve(import.meta.dirname,'../..'),out=resolve(output),source=await readFile(resolve(sourcePath));
await mkdir(out);
const revision='2b31d4753d0b90920f2d96f337436498fce09cf2',hash=x=>createHash('sha256').update(x).digest('hex');
const git=(args,opts={})=>execFileSync('git',args,{cwd:root,maxBuffer:64*1024*1024,...opts});
const scratch=await realpath(await mkdtemp(join(tmpdir(),'ep31-old-')));
const receipt={episode:{sha256:hash(source),bytes:source.length,gzipBytes:gzipSync(source).length},versions:{}};
try{
 if(mode!=='current'){
  const archive=git(['archive','--format=tar',revision,'--','src/components/animated','functions/learning-content/src']);
  execFileSync('tar',['-xf','-','-C',scratch],{input:archive});
 }
 const versions=mode==='current'?[['new',root]]:[['old',scratch],['new',root]];
 for(const [tag,tree] of versions){
  const touched=new Map();
  const b=await build({root,publicDir:false,configFile:false,logLevel:'warn',define:{'process.env.NODE_ENV':'"production"'},
   plugins:[{name:'record-stage-inputs',transform(code,id){const source=id.split('?')[0];if(source.startsWith(tree+'/src/components/animated/')||source.startsWith(tree+'/functions/learning-content/src/'))touched.set(source.slice(tree.length+1),source);}}],
   resolve:{alias:{'$engine':join(tree,'functions/learning-content/src/story-engine.js'),'$css':join(tree,'src/components/animated/story-player.css'),'$reel':join(tree,'src/components/animated/ConversationRehearsal.tsx'),'$stage':join(tree,'src/components/animated/StoryStage.tsx'),'@':join(tree,'src'),react:join(root,'node_modules/react'),'react-dom':join(root,'node_modules/react-dom')}},
   build:{lib:{entry:join(import.meta.dirname,'entry.jsx'),formats:['iife'],name:'EpisodeBench'},write:false,minify:true}});
  const files=(b[0]||b).output,css=files.filter(f=>f.fileName.endsWith('.css')).map(f=>f.source).join('\n'),js=files.find(f=>f.type==='chunk'&&f.isEntry).code;
  const data=source.toString().replaceAll('<','\\u003c'),html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'body{margin:0}#root>.reel-picture .story-stage{width:100%;height:75vw;max-height:540px}</style></head><body><div id="root"></div><script id="data" type="application/json">'+data+'</script><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
  await writeFile(join(out,tag+'.html'),html);
  const inputs={};for(const [name,path] of [...touched].sort(([a],[b])=>a.localeCompare(b)))inputs[name]=hash(await readFile(path));
  receipt.versions[tag]={revision:tag==='old'?revision:git(['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sourceTreeSHA256:hash(JSON.stringify(inputs)),sources:inputs,jsBytes:Buffer.byteLength(js),cssBytes:Buffer.byteLength(css),jsGzipBytes:gzipSync(js).length,htmlBytes:Buffer.byteLength(html),htmlGzipBytes:gzipSync(html).length};
 }
 await writeFile(join(out,'build.json'),JSON.stringify(receipt,null,2)+'\n');
}finally{await rm(scratch,{recursive:true,force:true});}
console.log('Built native playback, '+source.length+' bytes, in '+out);
