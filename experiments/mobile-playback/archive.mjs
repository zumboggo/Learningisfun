// Save a compact review and lossless compressed interval observations.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
const [runDir,archiveDir]=process.argv.slice(2);
if(!runDir||!archiveDir)throw Error('Use archive.mjs RUN_DIR OUTPUT_DIR');
const run=resolve(runDir),out=resolve(archiveDir),read=name=>readFile(join(run,name),'utf8');
const m=JSON.parse(await read('metrics.json')),currentOnly=!m.build.versions.old;
const s=currentOnly?[]:JSON.parse(await read('startup.json'));
if(m.errors.length||m.runs.length!==(currentOnly?4:8)||m.runs.some(r=>r.jobs.length!==6)||(!currentOnly&&s.length!==24))throw Error('Measurements incomplete.');
await mkdir(out,{recursive:true});
const meta={measuredUTC:m.startedUTC,machine:m.machine,viewport:m.viewport,episode:currentOnly?'supportive-32':'supportive-31',...(currentOnly?{}:{episodeCommit:'c409071c67afb0cf0b02f1a4dfc40dea69dfd90d'}),build:m.build,
 browsers:Object.fromEntries(m.runs.map(r=>[r.engine,r.browser]))};
await writeFile(join(out,'provenance.json'),JSON.stringify(meta,null,2)+'\n');
const median=v=>[...v].sort((a,b)=>a-b)[Math.floor(v.length/2)];
const rows=m.runs.map(r=>{
 const starts=s.filter(a=>a.engine===r.engine&&a.tag===r.tag&&a.mode===r.mode);
 return {engine:r.engine,tag:r.tag,mode:r.mode,pooled:r.pooled,startup:currentOnly?r.startup:{
   firstStageMsMedian:median(starts.map(a=>a.firstStageMs)),firstStageMs:starts.map(a=>a.firstStageMs),
   platesMsMedian:r.tag==='new'?median(starts.map(a=>a.platesMs)):null,
   chromiumUsedJSHeapMedian:r.engine==='chromium'?median(starts.map(a=>a.heap.usedSize)):null,
   rendererReportedStartJSHeap:r.startup.heap,rendererReportedEndJSHeap:r.heapAfter},
  cases:r.jobs.map(({rawMs,...summary})=>summary)};
});
await writeFile(join(out,'outcomes.json'),JSON.stringify(rows,null,2)+'\n');
if(!currentOnly)await writeFile(join(out,'startup.json'),JSON.stringify(s,null,2)+'\n');
await writeFile(join(out,'intervals.json.gz'),gzipSync(Buffer.from(JSON.stringify(m.runs.map(r=>({engine:r.engine,tag:r.tag,mode:r.mode,jobs:r.jobs.map(j=>[j.purpose,j.rawMs])}))))));
