import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,rm,rename,stat,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
const run=promisify(execFile);
const ff=process.env.FFMPEG_PATH||'ffmpeg';
import {stageFont,narrate} from './media-platform.js';
import {localSceneArt} from './scene-art.js';
import {robotScene,renderRobotLoop} from './robot-animation.js';
import {videoProfile} from '../shared/video-profile.js';
export async function wavDuration(path){const b=await readFile(path);let rate=0,bytes=0;for(let i=12;i+8<=b.length;){const type=b.toString('ascii',i,i+4),size=b.readUInt32LE(i+4);if(type==='fmt '&&size>=16&&i+24<=b.length)rate=b.readUInt32LE(i+16);if(type==='data'){bytes=Math.min(size,b.length-i-8);break;}i+=8+size+(size%2);}if(!rate||!bytes)throw Error('Invalid narration audio');return bytes/rate;}
function wrap(s,n=30){let lines=[''];for(const word of String(s).replace(/[\r\n]+/g,' ').split(/\s+/)){if(lines.at(-1).length+word.length>n)lines.push('');lines[lines.length-1]+=(lines.at(-1)?' ':'')+word;}return lines.join('\n');}
export async function renderVideo(brief,output,{duration=30,image,orientation='vertical',resolution='720p',preservePhoto=false}={}){
 const {duration:seconds,width:w,height:h}=videoProfile({duration,orientation,resolution});
 const scenes=brief.scenes;if(!Array.isArray(scenes)||!scenes.length||scenes.length>240)throw Error('Invalid scene plan');
 const dir=await mkdtemp(join(tmpdir(),'sp-render-'));try{
 const font=await stageFont(dir);
 let imagePath;if(image){if(!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(image)||image.length>2900000)throw Error('Use a PNG or JPEG within the service upload limit');imagePath=join(dir,'image');await writeFile(imagePath,Buffer.from(image.split(',')[1],'base64'));}
 const files=[];for(let i=0;i<scenes.length;i++){
 const scene=scenes[i];let sceneImage=imagePath,robotClip;const robotic=!sceneImage&&process.env.LOCAL_SCENE_STYLE!=='illustrated';if(robotic){robotClip=join(dir,'robot-'+i+'.mp4');await renderRobotLoop(robotScene([brief.title,scene.title,scene.narration].join(' ')),robotClip,{width:orientation==='vertical'?360:480,height:orientation==='vertical'?640:orientation==='square'?480:270});}if(!sceneImage&&!robotClip){const art=await localSceneArt([brief.title,scene.title,scene.narration].join(' '),i);if(art){sceneImage=join(dir,'art-'+i+'.jpg');await writeFile(sceneImage,Buffer.from(art.split(',')[1],'base64'));}}const span=(seconds/scenes.length).toFixed(3);const prefix=join(dir,String(i));
 await writeFile(prefix+'.title',wrap(scene.title,orientation==='landscape'?48:25));await writeFile(prefix+'.caption',wrap(preservePhoto?String(scene.narration).slice(0,180):scene.narration,preservePhoto?Math.max(26,Math.floor(w/12)):orientation==='landscape'?68:34));
 if(scene.narration.trim()){await narrate(scene.narration,prefix+'.wav');const seconds=await wavDuration(prefix+'.wav');if(seconds>Number(span)+0.75)throw Error('Narration exceeds the selected duration; shorten the script or increase the duration');}else await run(ff,['-v','error','-y','-f','lavfi','-i','anullsrc=r=22050:cl=mono','-t','1',prefix+'.wav'],{timeout:10000});
 const bg=robotClip?['-stream_loop','-1','-i',robotClip]:sceneImage?['-loop','1','-framerate','30','-i',sceneImage]:['-f','lavfi','-i',`color=c=0x14243d:s=${w}x${h}:r=30`];
 const filter=imagePath&&preservePhoto?`scale=${w}:${Math.floor(h*.72/2)*2}:force_original_aspect_ratio=decrease,pad=${w}:${Math.floor(h*.72/2)*2}:(ow-iw)/2:(oh-ih)/2:color=0x14243d,pad=${w}:${h}:0:0:color=0x14243d,setsar=1,drawtext=fontfile=${font}:textfile=${i}.caption:expansion=none:fontsize=${Math.max(16,Math.round(w/44))}:fontcolor=white:line_spacing=4:x=(w-tw)/2:y=h*0.73`:`scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:color=0x14243d,setsar=1,fps=30,drawbox=x=0:y=0:w=iw:h=ih*0.15:color=black@0.7:t=fill,drawtext=fontfile=${font}:textfile=${i}.title:expansion=none:fontsize=${Math.max(24,Math.round(w/23))}:fontcolor=white:x=(w-tw)/2:y=h*0.05,drawbox=x=0:y=ih*0.72:w=iw:h=ih*0.28:color=black@0.85:t=fill,drawtext=fontfile=${font}:textfile=${i}.caption:expansion=none:fontsize=${Math.max(17,Math.round(w/44))}:fontcolor=white:line_spacing=6:x=(w-tw)/2:y=h*0.75`;

 const transition=Number(span)>2?',fade=t=in:st=0:d=0.30,fade=t=out:st='+Math.max(0,Number(span)-0.30)+':d=0.30':'';
 const dest=prefix+'.mp4';await run(ff,['-hide_banner','-loglevel','error','-y',...bg,'-i',prefix+'.wav','-vf',filter+transition,'-af','apad','-t',span,'-c:v','libx264','-threads','2','-preset','ultrafast','-crf','25','-pix_fmt','yuv420p','-c:a','aac','-ar','44100','-ac','1',dest],{cwd:dir,timeout:Math.max(120000,Number(span)*10000),maxBuffer:1024*1024});files.push(`file '${i}.mp4'`);
 }
 await writeFile(join(dir,'list.txt'),files.join('\n'));const target=resolve(output);await run(ff,['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',join(dir,'list.txt'),'-c','copy','-movflags','+faststart',target+'.tmp.mp4'],{timeout:600000});if(!(await stat(target+'.tmp.mp4')).size)throw Error('Empty render');await rename(target+'.tmp.mp4',target);
 }finally{await rm(dir,{recursive:true,force:true});}
}
