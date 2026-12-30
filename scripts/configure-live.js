// Configure production settings without printing credentials or changing hosted settings.
import {readFileSync,existsSync,writeFileSync,renameSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export const flags={NODE_ENV:'production',PAYSTACK_MODE:'live',STORAGE_MODE:'mongodb',PERSONAL_GENERATE:'true',AUTO_GENERATE:'true',WORKER_GENERATE:'true',WORKER_DAILY_SCHEDULE:'true',AUTO_PUBLISH:'true',VIDEO_GENERATION_MODE:'independent',VIDEO_AI_MAX_SECONDS:'600'};
export function replaceSettings(source,updates){
 const seen=new Set();const lines=source.split(/\r?\n/).filter(line=>{const key=line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/)?.[1];return !key||!Object.hasOwn(updates,key);});
 while(lines.at(-1)==='')lines.pop();
 for(const [key,value] of Object.entries(updates)){if(seen.has(key)||/[\r\n]/.test(value))throw Error('Invalid setting: '+key);seen.add(key);lines.push(`${key}=${JSON.stringify(value)}`);}
 return lines.join('\n')+'\n';
}
export function productionSettings(b,w,f){
 const provider=['wan','omni','local'].includes(w.VIDEO_AI_PROVIDER)?w.VIDEO_AI_PROVIDER:'wan';
 // Never authorize paid inference merely by enabling generation.
 const paid=provider==='omni'&&w.VIDEO_AI_ALLOW_PAID==='true'?'true':'false';
 const privateUpdates={...flags,VIDEO_AI_PROVIDER:provider,VIDEO_AI_ALLOW_PAID:paid};
 const liveKey=/^pk_live_[A-Za-z0-9]+$/;
 const key=liveKey.test(b.PAYSTACK_PUBLIC_KEY||'')?b.PAYSTACK_PUBLIC_KEY:liveKey.test(f.PAYSTACK_PUBLIC_KEY||'')?f.PAYSTACK_PUBLIC_KEY:'';
 if(!key&&[b.PAYSTACK_PUBLIC_KEY,f.PAYSTACK_PUBLIC_KEY].some(Boolean))throw Error('A valid matching live Paystack public key is required; no files changed.');
 return {backend:{...privateUpdates,...(key?{PAYSTACK_PUBLIC_KEY:key}:{})},worker:{...privateUpdates,WORKER_CLOUD:'true'},frontend:{NODE_ENV:'production',PAYSTACK_MODE:'live',...(key?{PAYSTACK_PUBLIC_KEY:key}:{})}};
}
export function configure(root,apply=false){
 const names=['backend','worker','frontend'];const files=Object.fromEntries(names.map(n=>[n,resolve(root,n,'.env')]));
 const text=Object.fromEntries(names.map(n=>[n,readFileSync(existsSync(files[n])?files[n]:resolve(root,n,'.env.sample'),'utf8')]));
 const b=parseEnv(text.backend),w=parseEnv(text.worker),f=parseEnv(text.frontend);const updates=productionSettings(b,w,f);
 const output=Object.fromEntries(names.map(n=>[n,replaceSettings(text[n],updates[n])]));
 if(apply){for(const n of names){const p=files[n];writeFileSync(p+'.configure-tmp',output[n],{mode:0o600});renameSync(p+'.configure-tmp',p);}}
 return {applied:apply,provider:updates.worker.VIDEO_AI_PROVIDER,paid:updates.worker.VIDEO_AI_ALLOW_PAID,hasLivePublicKey:!!updates.frontend.PAYSTACK_PUBLIC_KEY,hasGpuPaths:!!w.WAN_T2V_MODEL_DIR&&!!w.WAN_I2V_MODEL_DIR};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const result=configure(resolve(import.meta.dirname,'..'),process.argv.includes('--apply'));console.log(result.applied?'Production settings applied to private local .env files.':'Dry run; use --apply to write private local settings.');console.log('Generation and approved publishing enabled; video provider:',result.provider,'| paid permission:',result.paid);console.log('Live public payment key:',result.hasLivePublicKey?'configured':'missing');if(result.provider==='wan')console.log('Wan model paths:',result.hasGpuPaths?'configured (GPU still needs verification)':'missing; real generation cannot start until GPU models are installed');console.log('Hosted environment settings were not changed. No provider call, payment or publication performed.');}catch(e){console.error(e.message.startsWith('A valid matching')?e.message:'Configuration failed. Check file permissions and environment file format.');process.exitCode=1;}
}
