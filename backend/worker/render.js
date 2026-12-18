import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,rm,rename,stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
const run=promisify(execFile);
const ff=process.env.FFMPEG_PATH||'ffmpeg';
const font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
function wrap(s,n=30){let lines=[''];for(const word of String(s).replace(/[\r\n]+/g,' ').split(/\s+/)){if(lines.at(-1).length+word.length>n)lines.push('');lines[lines.length-1]+=(lines.at(-1)?' ':'')+word;}return lines.join('\n');}
export async function renderVideo(brief,output,{duration=30,image}={}){
 const seconds=Number(duration);if(!Number.isInteger(seconds)||seconds<15||seconds>7200)throw Error('Duration must be 15–7200 seconds');
 const scenes=brief.scenes;if(!Array.isArray(scenes)||!scenes.length||scenes.length>240)throw Error('Invalid scene plan');
 const dir=await mkdtemp(join(tmpdir(),'sp-render-'));try{
 let imagePath;if(image){if(!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(image)||image.length>1800000)throw Error('Use a PNG or JPEG under 1.3 MB');imagePath=join(dir,'image');await writeFile(imagePath,Buffer.from(image.split(',')[1],'base64'));}
 const files=[];for(let i=0;i<scenes.length;i++){
 const scene=scenes[i];const span=(seconds/scenes.length).toFixed(3);const prefix=join(dir,String(i));
 await writeFile(prefix+'.title',wrap(scene.title,25));await writeFile(prefix+'.caption',wrap(scene.narration,34));
 await run(process.env.TTS_PATH||'espeak',['-v','en','-s','155','-w',prefix+'.wav',String(scene.narration).slice(0,4000)],{timeout:60000});
 const bg=imagePath?['-loop','1','-framerate','24','-i',imagePath]:['-f','lavfi','-i',`color=c=0x14243d:s=720x1280:r=24`];
 const filter=`scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2:color=0x14243d,setsar=1,drawbox=x=0:y=0:w=iw:h=170:color=black@0.7:t=fill,drawtext=fontfile=${font}:textfile=${prefix}.title:expansion=none:fontsize=32:fontcolor=white:x=(w-tw)/2:y=55,drawbox=x=0:y=800:w=iw:h=480:color=black@0.8:t=fill,drawtext=fontfile=${font}:textfile=${prefix}.caption:expansion=none:fontsize=24:fontcolor=white:line_spacing=6:x=(w-tw)/2:y=850`;
 const dest=prefix+'.mp4';await run(ff,['-hide_banner','-loglevel','error','-y',...bg,'-i',prefix+'.wav','-vf',filter,'-af','apad','-t',span,'-c:v','libx264','-threads','2','-preset','ultrafast','-crf','25','-pix_fmt','yuv420p','-c:a','aac','-ar','44100','-ac','1',dest],{timeout:Math.max(120000,Number(span)*10000),maxBuffer:1024*1024});files.push(`file '${dest}'`);
 }
 await writeFile(join(dir,'list.txt'),files.join('\n'));const target=resolve(output);await run(ff,['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',join(dir,'list.txt'),'-c','copy','-movflags','+faststart',target+'.tmp.mp4'],{timeout:600000});if(!(await stat(target+'.tmp.mp4')).size)throw Error('Empty render');await rename(target+'.tmp.mp4',target);
 }finally{await rm(dir,{recursive:true,force:true});}
}
