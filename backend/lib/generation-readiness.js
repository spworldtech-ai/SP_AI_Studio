import {workerEndpoint} from '../shared/worker-url.js';
import {paymentMode} from './commerce-mode.js';
export async function generationReadiness(env=process.env){
 if(!env.WORKER_URL||!env.WORKER_TOKEN)return {ready:false,reason:'Rendering worker is not configured'};
 try{const r=await fetch(workerEndpoint(env.WORKER_URL,'/health',env),{headers:{Authorization:'Bearer '+env.WORKER_TOKEN},cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!r.ok)return {ready:false,reason:r.status===401?'Worker authentication failed; contact the administrator':'Rendering worker unavailable; contact the administrator'};
 const h=await r.json();if(h.connected!==true||h.storage!=='mongodb')return {ready:false,reason:'Worker must be connected to MongoDB'};
 if(h.paymentMode!==paymentMode(env))return {ready:false,reason:'Backend and worker payment modes must match'};
 if(h.personalGenerate!==true)return {ready:false,reason:'Worker personal generation is disabled'};
 return {ready:true,text:h.textReady===true,image:h.imageReady===true,localImage:h.localImageReady===true,audioVideo:h.audioVideoReady===true,video:h.videoReady===true&&h.generativeVideoReady===true,videoProvider:h.videoProvider||'disabled',videoMaxSeconds:Number(h.videoMaxSeconds)||0,videoImageInput:h.videoImageInput===true,voice:h.voiceReady===true,automaticGeneration:h.automaticGeneration===true,dailySchedule:h.dailySchedule===true,approvedPublishing:h.approvedPublishing===true,videoIssue:h.videoIssue||null,checkedAt:new Date().toISOString()};
 }catch{return {ready:false,reason:'Worker health unavailable; retry shortly or contact the administrator'};}
}
export function productIssue(status,product,media={}){
 if(!status.ready)return status.reason;
 if(['text','script'].includes(product))return status.text?null:'Gemini text model unavailable; verify model access and credentials';
 if(product==='image'){
  if(media.imageMode==='robotic')return 'Programmed robot artwork has been retired; choose genuine AI image generation';
  return status.image?null:'Gemini image model unavailable; verify model access and credentials';
 }
 if(product==='voice')return status.voice?null:'Worker voice tools are not ready';
 if(!status.video)return 'Real generative video provider unavailable; contact the administrator. No placeholder video will be produced.';
 if(product==='long'&&status.videoMaxSeconds<91)return 'Long videos unavailable under the configured provider duration limit';
 if((media.images?.length||(['music','photo-voice','drama'].includes(product)&&media.trialActivation))&&!status.videoImageInput)return 'Real image-to-video generation unavailable; configure an image-capable video model';
 if(media.duration>status.videoMaxSeconds)return 'Video exceeds the configured provider duration limit ('+status.videoMaxSeconds+' seconds)';
 return null;
}
export function mediaIssue(status,media){return productIssue(status,media.product,media);}
