import {existsSync,readFileSync,appendFileSync,copyFileSync,constants} from 'node:fs';
import {parseEnv} from 'node:util';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const paths=[resolve(root,'.env'),resolve(root,'../frontend/.env')];
const load=p=>existsSync(p)?parseEnv(readFileSync(p,'utf8')):{};
// Synchronize missing template fields only. Never rewrite existing values or generate new encryption keys.
if(process.argv.includes('--sync')){
 for(const file of paths){
  const template=file+'.sample';
  if(!existsSync(file)){copyFileSync(template,file,constants.COPYFILE_EXCL);continue;}
  const current=load(file),defaults=load(template);
  const missing=Object.entries(defaults).filter(([k])=>!Object.hasOwn(current,k));
  if(missing.length)appendFileSync(file,'\n# Missing template settings (existing values preserved)\n'+missing.map(([k,v])=>`${k}=${v}`).join('\n')+'\n');
 }
 console.log('Local templates synchronized; existing values and encryption keys preserved.');
}
const [backend,front]=paths.map(load);
const apiKeys=['FRONTEND_URL','GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','SESSION_SECRET','GEMINI_API_KEY','META_APP_ID','META_APP_SECRET','YOUTUBE_CLIENT_ID','YOUTUBE_CLIENT_SECRET','TIKTOK_CLIENT_KEY','TIKTOK_CLIENT_SECRET','WORKER_URL','WORKER_TOKEN','CRON_SECRET'];
const workerKeys=['MONGODB_URI','MONGODB_DB','WORKER_TOKEN','GEMINI_API_KEY','YOUTUBE_CLIENT_ID','YOUTUBE_CLIENT_SECRET','TIKTOK_CLIENT_KEY','TIKTOK_CLIENT_SECRET'];
let ready=true;
for(const [name,data,keys] of [['Backend API',backend,apiKeys],['Worker (shared backend configuration)',backend,workerKeys],['Frontend',front,['BACKEND_URL','FRONTEND_URL']]]){
 const missing=keys.filter(k=>!data[k]);if(name.startsWith('Worker')&&!(data.CONNECTION_ENCRYPTION_SECRET||data.CONNECTION_SECRET))missing.push('CONNECTION_ENCRYPTION_SECRET');
 if(missing.length)ready=false;console.log(`${name}: ${missing.length?'missing '+missing.join(', '):'required values present'}`);
}
if(backend.CONNECTION_ENCRYPTION_SECRET&&backend.CONNECTION_SECRET&&backend.CONNECTION_ENCRYPTION_SECRET!==backend.CONNECTION_SECRET){ready=false;console.log('Mismatch: connection encryption aliases; preserve the key used by existing records.');}
if(!ready&&!process.argv.includes('--sync'))process.exitCode=1;
