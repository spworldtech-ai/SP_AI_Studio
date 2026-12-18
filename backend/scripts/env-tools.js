import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {randomBytes} from 'node:crypto';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const paths=[resolve(root,'.env'),resolve(root,'worker/.env'),resolve(root,'../frontend/.env')];
const load=p=>existsSync(p)?parseEnv(readFileSync(p,'utf8')):{};
const [api,worker,front]=paths.map(load);
const shared=["AUTO_PUBLISH","DAILY_UTC_HOUR","DAILY_VIDEO_TARGET","FACEBOOK_PAGE_ACCESS_TOKEN","FACEBOOK_PAGE_ID","FFMPEG_PATH","GEMINI_API_KEY","GEMINI_MODEL","INSTAGRAM_ACCESS_TOKEN","INSTAGRAM_ACCOUNT_ID","META_GRAPH_VERSION","MIGRATE_LEGACY_JOBS","MONGODB_DB","MONGODB_URI","NODE_ENV","PORT","STORAGE_MODE","TIKTOK_ACCESS_TOKEN","TIKTOK_CLIENT_KEY","TIKTOK_CLIENT_SECRET","TIKTOK_REFRESH_TOKEN","TTS_PATH","WORKER_DAILY_SCHEDULE","WORKER_GENERATE","WORKER_TOKEN","YOUTUBE_CLIENT_ID","YOUTUBE_CLIENT_SECRET","YOUTUBE_MADE_FOR_KIDS","YOUTUBE_REFRESH_TOKEN","YOUTUBE_VISIBILITY","CONNECTION_ENCRYPTION_SECRET","CRON_SECRET"];
const random=()=>randomBytes(48).toString('hex');
if(process.argv.includes('--sync')){
 for(const key of shared){if(api[key]&&worker[key]&&api[key]!==worker[key])throw Error(`Conflicting ${key}: resolve locally before syncing`);}
 for(const key of shared){const value=api[key]||worker[key]||(key==='WORKER_TOKEN'?random():'');api[key]=worker[key]=value;}
 api.SESSION_SECRET||=random();api.CRON_SECRET||=random();worker.CONNECTION_ENCRYPTION_SECRET||=worker.CONNECTION_SECRET||random();api.CONNECTION_ENCRYPTION_SECRET=worker.CONNECTION_ENCRYPTION_SECRET;api.CONNECTION_SECRET=worker.CONNECTION_SECRET=worker.CONNECTION_ENCRYPTION_SECRET;
 if(api.GOOGLE_CLIENT_ID&&api.GOOGLE_CLIENT_ID===api.YOUTUBE_CLIENT_ID&&!api.YOUTUBE_CLIENT_SECRET&&api.GOOGLE_CLIENT_SECRET)api.YOUTUBE_CLIENT_SECRET=worker.YOUTUBE_CLIENT_SECRET=api.GOOGLE_CLIENT_SECRET;
 for(const [i,data] of [api,worker,front].entries()){
  const template=readFileSync(paths[i]+'.sample','utf8');const used=new Set();const out=template.replace(/^([A-Z][A-Z0-9_]*)=(.*)$/gm,(_,k,v)=>{used.add(k);return `${k}=${JSON.stringify(data[k]??parseEnv(template)[k]??v)}`;});
  const extra=Object.keys(data).filter(k=>!used.has(k)).map(k=>`${k}=${JSON.stringify(data[k])}`).join('\n');writeFileSync(paths[i],out+(extra?'\n# EXISTING ADDITIONAL SETTINGS\n'+extra+'\n':''),{mode:0o600});
 }
 console.log('Local configuration synchronized without printing credential values.');
}
const checks=[[api,['FRONTEND_URL','GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','SESSION_SECRET','GEMINI_API_KEY','META_APP_ID','META_APP_SECRET','YOUTUBE_CLIENT_ID','YOUTUBE_CLIENT_SECRET','TIKTOK_CLIENT_KEY','TIKTOK_CLIENT_SECRET','WORKER_URL','WORKER_TOKEN','CRON_SECRET']],[worker,['MONGODB_URI','MONGODB_DB','CONNECTION_SECRET','WORKER_TOKEN','GEMINI_API_KEY','YOUTUBE_CLIENT_ID','YOUTUBE_CLIENT_SECRET','TIKTOK_CLIENT_KEY','TIKTOK_CLIENT_SECRET']],[front,['BACKEND_URL']]];
let ready=true;for(const [i,[data,keys]] of checks.entries()){const missing=keys.filter(k=>!data[k]);if(missing.length)ready=false;console.log(`${['Backend','Worker','Frontend'][i]}: ${missing.length? 'missing '+missing.join(', '):'required values present'}`);}
for(const k of shared)if(api[k]&&worker[k]&&api[k]!==worker[k]){ready=false;console.log(`Mismatch: ${k}`);}
if(!ready&&!process.argv.includes('--sync'))process.exitCode=1;
