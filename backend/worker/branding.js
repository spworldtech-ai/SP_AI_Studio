import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {rename,chmod} from 'node:fs/promises';
const run=promisify(execFile);
// Only the branded export gets an app-added label. TikTok gets the clean original.
export async function brandVideo(input,output){const tmp=output+'.tmp.mp4';await run(process.env.FFMPEG_PATH||'ffmpeg',['-hide_banner','-loglevel','error','-y','-i',input,'-vf',"drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='SP WORLDTECH':fontsize=h/28:fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=12:x=(w-tw)/2:y=h*0.05",'-c:v','libx264','-preset','fast','-crf','23','-c:a','aac','-movflags','+faststart',tmp],{timeout:7200000,maxBuffer:1024*1024});await chmod(tmp,0o600);await rename(tmp,output);}
