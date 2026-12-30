import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {homedir} from 'node:os';
const registryBytes=readFileSync(new URL('./local-models.json',import.meta.url));
const registry=JSON.parse(registryBytes.toString('utf8'));
const digest=value=>createHash('sha256').update(value).digest('hex');
const registryHash=digest(registryBytes),adapterHash=digest(readFileSync(new URL('./local-video.py',import.meta.url)));
function usable(root,n,mode,env){
 const folder=join(root,registry[n][mode].replace('/','--'));
 if(!existsSync(join(folder,'model_index.json')))return false;
 if(env.LOCAL_REQUIRE_SMOKE!=='true')return true;
 try{const r=JSON.parse(readFileSync(join(folder,`.sp-video-${mode}-verified.json`),'utf8'));return r.model===n&&r.mode===mode&&r.repo===registry[n][mode]&&r.registrySha256===registryHash&&r.adapterSha256===adapterHash&&Number(r.duration)>=4.65&&/^[a-f0-9]{64}$/.test(r.footageSha256||'');}catch{return false;}
}
export function installedModels(mode,env=process.env){
 if(!['text','image'].includes(mode))return [];
 const root=env.LOCAL_MODEL_ROOT||join(homedir(),'SP_AI_Models');
 return [...new Set((env.LOCAL_MODEL_ORDER||'wan22,wan21,ltx,cogvideox').split(',').map(s=>s.trim()))].filter(n=>Object.hasOwn(registry,n)&&usable(root,n,mode,env));
}
