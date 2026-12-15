// Rehearse Phase 6 with the historical player, original inspector and registered cast.
// Subsequent directors can change without rewriting a frozen receipt.
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';

const revision='2b31d4753d0b90920f2d96f337436498fce09cf2';
const experiment='experiments/conversation-direction',root=resolve(import.meta.dirname,'../..');
const receipt=experiment+'/lock.json';
const fromGit=(args,options={})=>execFileSync('git',args,{cwd:root,maxBuffer:16*1024*1024,...options});
if(!fromGit(['show',revision+':'+receipt]).equals(await readFile(join(root,receipt))))throw Error('The published Phase 6 receipt changed.');
const paths=['package.json','functions/learning-content/src','scripts/episode-production/materialize.mjs',experiment];
const input=process.argv[2]&&resolve(process.argv[2]);
if(input){
 const {set,cast}=JSON.parse(await readFile(join(input,'brief.json'),'utf8'));
 if(!/^[a-z][a-z0-9-]*$/.test(set)||!Array.isArray(cast)||!cast.length||cast.some(id=>!/^[A-Za-z][A-Za-z0-9_-]*$/.test(id)))throw Error('Use an existing named set and cast.');
 paths.push('public/stories/animated/sets/'+set+'/set.json',...cast.map(id=>'public/stories/animated/rigs/'+id.toLowerCase()+'-cartoon.json'));
}
const scratch=await mkdtemp(join(tmpdir(),'episode-phase-six-'));
try{
 const archive=fromGit(['archive','--format=tar',revision,'--',...paths]);
 execFileSync('tar',['-xf','-','-C',scratch],{input:archive});
 execFileSync(process.execPath,[join(scratch,experiment,'inspect.mjs'),...(input?[input]:[])],{cwd:scratch,stdio:'inherit'});
}finally{await rm(scratch,{recursive:true,force:true});}
