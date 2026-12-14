// Compare the Rive runtime's computed world positions with the single pencil's
// two measured sockets. Neither quantity is taken from the host wrist target.
import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
const [dir,sampleFile]=process.argv.slice(2);
if(!sampleFile)throw Error('Use measure-readback.mjs CAPTURE_DIR SAMPLES.json');
const samples=JSON.parse(await readFile(sampleFile));
const results=[];
for(const file of (await readdir(dir)).filter(f=>/^frame-\d+\.png\.json$/.test(f))){
 const t=Number(file.match(/frame-(\d+)/)[1]),d=JSON.parse(await readFile(join(dir,file)));
 const sample=samples.reduce((a,b)=>Math.abs(a.timeMs-t)<=Math.abs(b.timeMs-t)?a:b);
 const values=Object.fromEntries(d.viewModel.properties.map(p=>[p.name,p.value]));
 const read=prefix=>({x:values[prefix+'X'],y:values[prefix+'Y']});
 const delta=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const wrists=sample.actors.map((a,i)=>({id:a.id,world:read('a'+i+'wristRead')}));
 const gaps=wrists.map((w,i)=>delta(w.world,read((i===0?'giver':'receiver')+'Read')));
 const tip=read('tipRead'),eraser=read('eraserRead'),length=delta(tip,eraser);
 if(!Number.isFinite(length)||length<=0)throw Error('Missing Rive pencil readback at '+t);
 results.push({timeMs:t,phase:sample.phase,ownerFromHost:sample.owner,postIKWrists:wrists,
  giverGap:gaps[0],receiverGap:gaps[1],tip,eraser,pencilLength:length,
  sharedErrorRatio:sample.phase==='shared-contact'?Math.max(...gaps)/length:null});
}
if(!results.length)throw Error('No Rive stage readbacks');
console.log(JSON.stringify(results.sort((a,b)=>a.timeMs-b.timeMs),null,2));
