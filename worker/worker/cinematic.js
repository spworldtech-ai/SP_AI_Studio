import {createHash} from 'node:crypto';
import {installedModels} from './local-model-router.js';
// Production video generation. Never calls the legacy procedural renderer.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';
import {videoProfile} from '../shared/video-profile.js';
import {stageFont,narrate} from './media-platform.js';
const run=promisify(execFile), root='https://generativelanguage.googleapis.com/v1beta';
const script=fileURLToPath(new URL('./wan-generate.py',import.meta.url));
const localScript=fileURLToPath(new URL('./local-video.py',import.meta.url));
const ff=()=>process.env.FFMPEG_PATH||'ffmpeg';
const probe=()=>process.env.FFPROBE_PATH||'ffprobe';
export function videoSettings(env=process.env){
 const provider=env.VIDEO_AI_PROVIDER||'disabled';
 const max=Number(env.VIDEO_AI_MAX_SECONDS||90);
 return {provider,maxSeconds:Number.isInteger(max)&&max>=15&&max<=600?max:90,
  model:env.GEMINI_VIDEO_MODEL||'gemini-omni-1.2-flash',
  enabled:provider==='local'?installedModels('text',env).length>0:provider==='omni'?env.VIDEO_AI_ALLOW_PAID==='true'&&!!env.GEMINI_API_KEY:provider==='wan'?!!env.WAN_T2V_MODEL_DIR&&existsSync(env.WAN_T2V_MODEL_DIR):false,
  imageInput:(provider==='local'&&installedModels('image',env).length>0)||provider==='omni'||(provider==='wan'&&!!env.WAN_I2V_MODEL_DIR&&existsSync(join(env.WAN_I2V_MODEL_DIR,'model_index.json'))),clipSeconds:['wan','local'].includes(provider)?5:15};
}
export async function videoCapability(env=process.env){
 const cfg=videoSettings(env);if(!cfg.enabled)return {...cfg,ready:false,reason:cfg.provider==='wan'?'Wan text-to-video model path is missing or not installed':cfg.provider==='omni'?'Omni credentials or explicit paid permission missing':'No real video provider configured'};
 try{if(cfg.provider==='local'){await run(env.LOCAL_VIDEO_PYTHON||'python3',[localScript,'--check','text'],{env,timeout:60000});if(cfg.imageInput){try{await run(env.LOCAL_VIDEO_PYTHON||'python3',[localScript,'--check','image'],{env,timeout:60000});}catch{cfg.imageInput=false;}}}
 else if(cfg.provider==='wan')await run(env.WAN_PYTHON||'python3',[script,'--check'],{env,timeout:20000});
 else {if(!/^gemini-omni-[a-zA-Z0-9.-]+$/.test(cfg.model))return {...cfg,ready:false};const r=await fetch(root+'/models/'+encodeURIComponent(cfg.model),{headers:{'x-goog-api-key':env.GEMINI_API_KEY},redirect:'error',signal:AbortSignal.timeout(8000)});if(!r.ok)return {...cfg,ready:false};}
 return {...cfg,ready:true};}catch{return {...cfg,ready:false,reason:cfg.provider==='local'?'Local CUDA GPU, model or Python dependencies unavailable':cfg.provider==='wan'?'Wan GPU or Python model dependencies unavailable':'Video provider metadata request failed'};}
}
export function scenePlan(job,clipSeconds=15){
 const duration=Number(job.duration), images=job.images||[], descriptions=job.sceneDescriptions||[];
 const lines=String(job.text||job.topic||'').split(/\n+/).map(x=>x.trim()).filter(Boolean);
 const count=Math.max(Math.ceil(duration/clipSeconds),images.length,Math.min(lines.length,Math.floor(duration/3)));
 if(!Number.isInteger(duration)||duration<15||!Number.isInteger(clipSeconds)||clipSeconds<3||count>Math.floor(duration/3))throw Error('Video request has too many scenes for its duration');
 return Array.from({length:count},(_,i)=>{const start=Math.floor(i*duration/count),end=Math.floor((i+1)*duration/count),idx=images.length?Math.min(images.length-1,Math.floor(i*images.length/count)):-1;const a=Math.floor(i*lines.length/count),b=Math.floor((i+1)*lines.length/count);const detail=idx>=0&&descriptions[idx]?descriptions[idx]:idx>=0&&job.product==='drama'&&lines.length===images.length?lines[idx]:lines.slice(a,Math.max(a+1,b)).join('\n')||lines.at(-1)||'Continue the story';return {duration:end-start,image:idx>=0?images[idx]:null,description:detail,number:i+1,count};});
}
export function roboticPrompt(job,scene){return [
 'Generate original cinematic moving footage, not a slideshow, static picture, title card or abstract block animation. All visible characters, including background characters, are sophisticated humanoid robots with articulated mechanical bodies, realistic materials and matching SP WORLDTECH insignia integrated into their chest plates or uniforms. Use consistent silver and dark navy metal, cyan accents, distinct roles and clothing, physically believable movement, expressive robotic faces, cinematic lighting and natural camera motion. No human performers. Keep action non-graphic and suitable for a general audience. Do not add unrelated lettering.',
 `Project type: ${job.product||job.category||'robotic video'}. Overall story: ${String(job.text||job.topic||'').slice(0,3000)}.`,
 `Shot ${scene.number} of ${scene.count}, ${scene.duration} seconds. ${scene.number===1?'Establish the story.':scene.number===scene.count?'Resolve the story naturally.':'Continue the story with distinct action.'} Scene action and dialogue: ${scene.description}. ${scene.image?'Use the authorized reference image as inspiration for character or setting, converting visible characters to branded robots.':''} ${job.audio?'Focus on visual performance and rhythm; supplied audio will be added separately.':'Include natural synchronized scene audio and dialogue if supported.'}`
 ].join('\n');}
function errorStatus(status){return Error(`Video provider HTTP ${status}; ${status===429?'quota or rate limit reached':status===402?'provider billing or credits unavailable':status===401||status===403?'credentials or provider access denied':'check video model access and request settings'}`);}
function content(j){return j.steps?.filter(s=>s.type==='model_output').flatMap(s=>s.content||[]).find(p=>p.type==='video')||j.output_video;}
async function bounded(r,max){const len=Number(r.headers.get('content-length'));if(len>max)throw Error('Video provider response too large');let n=0;const parts=[];for await(const c of r.body){n+=c.length;if(n>max)throw Error('Video provider response too large');parts.push(Buffer.from(c));}return Buffer.concat(parts);}
export async function omniClip({prompt,image,duration,orientation,resolution},env=process.env){
 const cfg=videoSettings(env);if(cfg.provider!=='omni'||!cfg.enabled)throw Error('Generative video provider unavailable');
 const input=image?[{type:'image',data:image.split(',')[1],mime_type:image.slice(5,image.indexOf(';'))},{type:'text',text:prompt}]:prompt;
 const headers={'x-goog-api-key':env.GEMINI_API_KEY,'Content-Type':'application/json'};
 const request={model:cfg.model,input,response_format:{type:'video',duration:duration+'s',aspect_ratio:orientation==='vertical'?'9:16':'16:9',resolution,delivery:'uri'},background:true,store:true};
 const json=async(url,opts={})=>{const r=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(120000),...opts});if(!r.ok)throw errorStatus(r.status);return JSON.parse((await bounded(r,50*1024*1024)).toString('utf8'));};
 let j=await json(root+'/interactions',{method:'POST',body:JSON.stringify(request)});
 const id=j.id;if(!/^[\w-]+$/.test(id||''))throw Error('Video provider returned an invalid job identifier');
 const deadline=Date.now()+20*60*1000;
 while(['in_progress','queued','pending'].includes(j.status)){if(Date.now()>deadline)throw Error('Video provider generation timed out');await sleep(5000);j=await json(root+'/interactions/'+encodeURIComponent(id));}
 if(j.status!=='completed')throw Error('Video provider did not complete generation');
 const v=content(j);if(v?.data){const data=Buffer.from(v.data,'base64');if(!data.length||data.length>40*1024*1024)throw Error('Video provider response too large');return data;}
 if(!v?.uri)throw Error('Video provider returned no video');
 const u=new URL(v.uri,root+'/');const m=u.pathname.match(/^\/v1beta\/files\/([A-Za-z0-9_-]+)(?::download)?$/);if(u.origin!=='https://generativelanguage.googleapis.com'||!m||u.username||u.password)throw Error('Video provider returned an invalid file URL');
 const file=root+'/files/'+m[1];let f=await json(file);while(f.state==='PROCESSING'){if(Date.now()>deadline)throw Error('Video provider file timed out');await sleep(5000);f=await json(file);}
 if(f.state!=='ACTIVE')throw Error('Video provider file unavailable');
 let r=await fetch(root+'/files/'+m[1]+':download?alt=media',{headers:{'x-goog-api-key':env.GEMINI_API_KEY},redirect:'manual',signal:AbortSignal.timeout(120000)});if([301,302,303,307,308].includes(r.status)){const target=new URL(r.headers.get('location')||'',root);if(target.protocol!=='https:'||target.username||target.password||!(target.hostname==='storage.googleapis.com'||target.hostname==='generativelanguage.googleapis.com'||target.hostname.endsWith('.googleusercontent.com')))throw Error('Video provider returned an invalid download redirect');r=await fetch(target,{redirect:'error',signal:AbortSignal.timeout(120000)});}if(!r.ok)throw errorStatus(r.status);return bounded(r,40*1024*1024);
}
async function wanClip(scene,prompt,job,dir,i){const input=join(dir,`wan-${i}.json`),output=join(dir,`wan-${i}.mp4`);await writeFile(input,JSON.stringify({prompt,image:scene.image,duration:scene.duration,orientation:job.orientation}),{mode:0o600});try{await run(process.env.WAN_PYTHON||'python3',[script,input,output],{timeout:30*60*1000,maxBuffer:1024*1024});return readFile(output);}catch{throw Error('Video provider Wan generation failed; check GPU worker logs and model files');}}
async function localClip(scene,prompt,job,dir,i){const input=join(dir,`local-${i}.json`),output=join(dir,`local-${i}.mp4`);await writeFile(input,JSON.stringify({prompt,image:scene.image,orientation:job.orientation}),{mode:0o600});const result=await run(process.env.LOCAL_VIDEO_PYTHON||'python3',[localScript,input,output],{timeout:60*60*1000,maxBuffer:1024*1024});const info=JSON.parse(result.stdout.trim().split(/\r?\n/).at(-1));return {bytes:await readFile(output),model:info.model};}
async function inspect(file){const r=await run(probe(),['-v','error','-show_streams','-show_format','-of','json',file],{timeout:30000});const j=JSON.parse(r.stdout);if(!j.streams.some(s=>s.codec_type==='video'&&Number(s.width)>0&&Number(s.height)>0)||!Number.isFinite(Number(j.format.duration)))throw Error('Video provider returned invalid footage');return {duration:Number(j.format.duration),audio:j.streams.some(s=>s.codec_type==='audio')};}
export async function renderCinematic(job,out,{branded=true}={}){
 const cfg=videoSettings();if(!cfg.enabled)throw Error('Generative video provider unavailable');const profile=videoProfile(job);
 if(profile.duration>cfg.maxSeconds)throw Error(`Video duration exceeds configured provider limit (${cfg.maxSeconds} seconds)`);
 if(job.images?.length&&!cfg.imageInput)throw Error('Video provider image-to-video model unavailable');
 const dir=await mkdtemp(join(tmpdir(),'sp-cinematic-'));try{const scenes=scenePlan(job,cfg.clipSeconds),segments=[],usedModels=new Set(),fingerprints=new Set();
 for(const [i,scene] of scenes.entries()){
 const prompt=roboticPrompt(job,scene),raw=join(dir,`raw-${i}.mp4`),normalized=join(dir,`scene-${i}.mp4`);
 const local=cfg.provider==='local'?await localClip(scene,prompt,profile,dir,i):null;if(local)usedModels.add(local.model);const bytes=local?local.bytes:cfg.provider==='omni'?await omniClip({prompt,image:scene.image,duration:scene.duration,orientation:profile.orientation,resolution:profile.resolution}):await wanClip(scene,prompt,profile,dir,i);await writeFile(raw,bytes,{mode:0o600});const meta=await inspect(raw);const frames=await run(ff(),['-v','error','-i',raw,'-vf','fps=1,scale=64:64,format=gray','-f','rawvideo','-'],{encoding:'buffer',timeout:30000,maxBuffer:1024*1024});const pixels=frames.stdout;const fingerprint=createHash('sha256').update(pixels).digest('hex');if(fingerprints.has(fingerprint))throw Error('Video provider returned duplicate scene footage');fingerprints.add(fingerprint);let motion=false;for(let offset=4096;offset+4096<=pixels.length;offset+=4096){let delta=0;for(let j=0;j<4096;j++)delta+=Math.abs(pixels[j]-pixels[offset+j]);if(delta/4096>0.5){motion=true;break;}}if(!motion)throw Error('Video provider returned static footage, not a moving video');if(meta.duration<scene.duration-0.35)throw Error('Video provider returned a shorter clip than requested');
 const filter=`scale=${profile.width}:${profile.height}:force_original_aspect_ratio=decrease,pad=${profile.width}:${profile.height}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24`;
 await run(ff(),['-v','error','-y','-i',raw,...(meta.audio?[]:['-f','lavfi','-i','anullsrc=r=48000:cl=stereo']),'-map','0:v:0','-map',meta.audio?'0:a:0':'1:a:0','-vf',filter,'-af','apad','-t',String(scene.duration),'-c:v','libx264','-threads','2','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-ar','48000','-ac','2',normalized],{timeout:180000});segments.push(`file 'scene-${i}.mp4'`);await rm(raw,{force:true});}
 await writeFile(join(dir,'list.txt'),segments.join('\n'));const combined=join(dir,'combined.mp4');await run(ff(),['-v','error','-y','-f','concat','-safe','0','-i',join(dir,'list.txt'),'-c','copy',combined],{timeout:180000});
 let audio=null;if(job.audio){audio=join(dir,'provided-audio');await writeFile(audio,Buffer.from(job.audio.split(',')[1],'base64'),{mode:0o600});}else if(['wan','local'].includes(cfg.provider)){audio=join(dir,'speech.wav');await narrate(String(job.text||job.topic||'').slice(0,3000),audio);}
 const font=branded?await stageFont(dir,{bold:true}):null;await run(ff(),['-v','error','-y','-i',combined,...(audio?['-i',audio,'-map','0:v:0','-map','1:a:0','-af','apad']:['-map','0:v:0','-map','0:a:0']),...(branded?['-vf',`drawtext=fontfile=${font}:text='SP WORLDTECH | AI GENERATED':fontsize=h/40:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=10:x=(w-tw)/2:y=h-th-h*0.035`]:[]),'-t',String(profile.duration),'-c:v','libx264','-threads','2','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',resolve(out)],{cwd:dir,timeout:600000});await inspect(resolve(out));
 return {fingerprint:createHash('sha256').update([...fingerprints].join(':')).digest('hex'),provider:cfg.provider,model:cfg.provider==='local'?[...usedModels].join(','):cfg.provider==='omni'?cfg.model:'Wan 2.1',clips:scenes.length};
 }finally{await rm(dir,{recursive:true,force:true});}
}
