// Render the real RML take once per authored video frame. The CLI stays open
// in local --commands mode so that all frames share one import and GPU context.
import {spawnSync} from 'node:child_process';
import {mkdtemp,mkdir,rm,writeFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
const [project,cli,ffmpeg,filename]=process.argv.slice(2);
if(!filename)throw Error('Use render-movie.mjs PROJECT RIVE_CLI FFMPEG OUTPUT.mp4');
const scratch=await mkdtemp(join(tmpdir(),'pencil-rive-frames-'));
function run(command,args){
 const p=spawnSync(command,args,{encoding:'utf8',maxBuffer:16*1024*1024});
 if(p.error||p.status!==0)throw Error(p.error?.message||p.stdout.slice(-1500)+p.stderr.slice(-1500));
}
try{
 const count=600,commands=['advance 1'];
 for(let i=0;i<count;i++){
  if(i)commands.push('advance 2');
  commands.push('screenshot '+join(scratch,'frame-'+String(i).padStart(3,'0')+'.png'));
 }
 commands.push('quit');
 const input=join(scratch,'commands.txt');await writeFile(input,commands.join('\n')+'\n');
 run(cli,[resolve(project),'--commands='+input]);
 if((await readdir(scratch)).filter(f=>f.endsWith('.png')).length!==count)throw Error('Incomplete Rive frame sequence');
 await mkdir(dirname(resolve(filename)),{recursive:true});
 run(ffmpeg,['-hide_banner','-loglevel','error','-n','-framerate','30','-i',join(scratch,'frame-%03d.png'),
  '-an','-c:v','libx264','-crf','16','-preset','medium','-pix_fmt','yuv420p','-movflags','+faststart',resolve(filename)]);
 console.log('Wrote '+filename+' (600 actual Rive frames at 30 fps).');
}finally{await rm(scratch,{recursive:true,force:true});}
