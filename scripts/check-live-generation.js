import {readFileSync,existsSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {generationReadiness,productIssue} from '../backend/lib/generation-readiness.js';
const file=new URL('../backend/.env',import.meta.url);
const workerFile=new URL('../worker/.env',import.meta.url);const b=existsSync(file)?parseEnv(readFileSync(file,'utf8')):{},w=existsSync(workerFile)?parseEnv(readFileSync(workerFile,'utf8')):{};const env={...w,...b,...process.env};if(!env.WORKER_TOKEN)env.WORKER_TOKEN=w.WORKER_TOKEN;if(!env.WORKER_URL)env.WORKER_URL=w.WORKER_URL;if(b.WORKER_TOKEN&&w.WORKER_TOKEN&&b.WORKER_TOKEN!==w.WORKER_TOKEN){console.error('Backend and worker local tokens do not match.');process.exit(1);}
if(!env.WORKER_URL||!env.WORKER_TOKEN){console.error('Configure the authorized production worker URL and rotated token privately before checking.');process.exit(1);}
const state=await generationReadiness(env);
if(!state.ready){console.error('LIVE worker not ready:',state.reason);process.exit(1);}
console.log('Generative video provider:',state.videoProvider,'| maximum seconds:',state.videoMaxSeconds,'| image-to-video:',state.videoImageInput);let failed=false;
for(const [label,enabled] of [['Automatic generation',state.automaticGeneration],['Daily worker schedule',state.dailySchedule],['Approved publishing switch',state.approvedPublishing]]){console.log(label+': '+(enabled?'enabled':'not enabled'));if(!enabled)failed=true;}
if(!state.video&&state.videoIssue)console.log('Video blocker:',state.videoIssue);
for(const [label,product,media] of [['Gemini script','script',{}],['Gemini image','image',{}],['Reference image generation','image',{images:[true]}],['Voice MP3','voice',{}],['Robotic MP4','bible',{}],['Music MP4','music',{trialActivation:true}],['Drama MP4','drama',{trialActivation:true}],['Photo + voice MP4','photo-voice',{trialActivation:true}],['Long MP4','long',{}]]){
 const issue=productIssue(state,product,media);console.log(label+': '+(issue||'Worker reports ready'));if(issue)failed=true;
}
console.log('Readiness is not a successful generation; verify real output through an authorized creator trial. No credentials, media or payment data printed.');process.exitCode=failed?1:0;
