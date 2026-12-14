// Rebuild the experimental browser runtime using an unmodified, pinned upstream checkout.
import {readFile,writeFile,copyFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';

const here=dirname(fileURLToPath(import.meta.url));
const [sourcePath,dependencyPath]=process.argv.slice(2);
if(!sourcePath||!dependencyPath)throw Error('Provide an animeStudio checkout and the node_modules directory containing its two dependencies.');
const source=resolve(sourcePath),dependencies=resolve(dependencyPath);
const pin='a0548fec54d554c952b9f416a4563aba92d525e0';
if(execFileSync('git',['-C',source,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==pin)throw Error('Incorrect animeStudio revision.');
if(execFileSync('git',['-C',source,'status','--porcelain','--','packages/core','LICENSE'],{encoding:'utf8'}).trim())throw Error('Use an unmodified upstream checkout.');
const root=join(source,'packages/core/src');
const expected={zod:'4.6.7','svg-pathdata':'9.0.0'};
for(const [name,version] of Object.entries(expected)){
 const pkg=JSON.parse(await readFile(join(dependencies,name,'package.json'),'utf8'));
 if(pkg.version!==version)throw Error('Expected '+name+' '+version);
}
const entry=join(here,'exchange-core-entry.ts');
const result=await build({configFile:false,publicDir:false,logLevel:'warn',
 resolve:{alias:[{find:/^zod$/,replacement:join(dependencies,'zod/index.js')},{find:/^svg-pathdata$/,replacement:join(dependencies,'svg-pathdata/dist/index.js')}]},
 plugins:[{name:'exchange-anime-core',
 resolveId(id){if(id===entry)return entry},
 load(id){if(id===entry)return [
  ['compileScene','scene/compile'],['evaluateScene','scene/evaluate'],['frameToSVG','render'],['ToonSchema, SceneSchema','format/schema'],
 ].map(([names,path])=>'export {'+names+'} from '+JSON.stringify(join(root,path+'.ts'))).join(';');}}],
 build:{write:false,target:'es2022',minify:true,lib:{entry,formats:['es']}},
});
const chunk=(Array.isArray(result)?result[0]:result).output.find(file=>file.type==='chunk'&&file.isEntry);
if(chunk.imports.length||chunk.dynamicImports.length)throw Error('The offline bundle must be self-contained.');
for(const [file,path] of [['LICENSE-animeStudio.txt',join(source,'LICENSE')],['LICENSE-zod.txt',join(dependencies,'zod/LICENSE')],['LICENSE-svg-pathdata.txt',join(dependencies,'svg-pathdata/LICENSE')]])await copyFile(path,join(here,'vendor',file));
const notices=await Promise.all(['animeStudio','zod','svg-pathdata'].map(async name=>name+'\n'+await readFile(join(here,'vendor/LICENSE-'+name+'.txt'),'utf8')));
await writeFile(join(here,'vendor/core.js'),'/*! animeStudio v0.6.2 at '+pin+'; MIT notices included below. */\n'+chunk.code+'\nexport const THIRD_PARTY_NOTICES='+JSON.stringify(notices.join('\n'))+';\n');
