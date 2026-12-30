import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {rename,chmod,mkdtemp,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {stageFont} from './media-platform.js';
const run=promisify(execFile);
// Only the branded export gets an app-added label. TikTok gets the clean original.
export async function brandVideo(input,output){
 const dir=await mkdtemp(join(tmpdir(),'sp-brand-font-'));
 const target=resolve(output),tmp=target+'.tmp.mp4';
 try {
 const font=await stageFont(dir,{bold:true});
 await run(process.env.FFMPEG_PATH||'ffmpeg',['-hide_banner','-loglevel','error','-y','-i',resolve(input),'-vf',`drawtext=fontfile=${font}:text='SP WORLD TECH':fontsize=h/35:fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=12:x=(w-tw)/2:y=h-th-h*0.035`,'-c:v','libx264','-threads','2','-preset','fast','-crf','23','-c:a','aac','-movflags','+faststart',tmp],{cwd:dir,timeout:7200000,maxBuffer:1024*1024});
 await chmod(tmp,0o600);await rename(tmp,target);
 }finally{await rm(dir,{recursive:true,force:true});await rm(tmp,{force:true});}
}
