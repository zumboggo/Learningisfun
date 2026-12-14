// node prepare-runtime.mjs [path-to-pinned-tarball]. No npm lifecycle scripts.
import {createHash} from 'node:crypto';
import {mkdtemp,readFile,writeFile,mkdir,copyFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const version='2.60.0';
const url='https://registry.npmjs.org/@rive-app/canvas-advanced/-/canvas-advanced-'+version+'.tgz';
const digest='dOwgfLgRl+TcDdcyv23OJ4Ot03V04aBOeKSxhXc9o6X1xmlZUvO74xkBPSt3fstirSlsmGCdiCjr3TYz7iCzpQ==';
const dir=await mkdtemp(join(tmpdir(),'pencil-rive-package-'));
try{
 let bytes;
 if(process.argv[2])bytes=await readFile(process.argv[2]);
 else{const r=await fetch(url);if(!r.ok)throw Error('Rive download failed '+r.status);bytes=Buffer.from(await r.arrayBuffer());}
 if(createHash('sha512').update(bytes).digest('base64')!==digest)throw Error('Pinned Rive runtime digest mismatch');
 const archive=join(dir,'runtime.tgz');await writeFile(archive,bytes);
 const files=['canvas_advanced.mjs','rive.wasm'];
 execFileSync('tar',['-xzf',archive,'-C',dir,...files.map(n=>'package/'+n)]);
 const vendor=fileURLToPath(new URL('vendor/',import.meta.url));await mkdir(vendor,{recursive:true});
 await copyFile(join(dir,'package',files[0]),join(vendor,files[0]));
 const wasm=await readFile(join(dir,'package','rive.wasm'));
 await writeFile(join(vendor,'binary.mjs'),"export default '"+wasm.toString('base64')+"';\n");
 console.log('Prepared @rive-app/canvas-advanced '+version+' in '+vendor);
}finally{await rm(dir,{recursive:true,force:true});}
