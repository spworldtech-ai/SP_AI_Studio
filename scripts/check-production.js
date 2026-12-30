import {readFileSync,existsSync} from 'node:fs';import {parseEnv} from 'node:util';import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');const load=name=>{const p=resolve(root,name,'.env');return existsSync(p)?parseEnv(readFileSync(p,'utf8')):{}};
const b=load('backend'),f=load('frontend'),w=load('worker');let failures=0;
function check(name,condition){console.log(`${condition?'PASS':'ACTION REQUIRED'} ${name}`);if(!condition)failures++;}
const present=(e,k)=>typeof e[k]==='string'&&e[k].trim().length>0&&!/^['"]|['"]$/.test(e[k]);
const exact=(e,k,v)=>e[k]===v;
for(const [name,e] of [['backend',b],['frontend',f],['worker',w]]){check(name+' production payment mode',exact(e,'PAYSTACK_MODE','live'));check(name+' production NODE_ENV',exact(e,'NODE_ENV','production'));}
for(const [name,e,keys] of [['backend',b,['MONGODB_URI','GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','SESSION_SECRET','WORKER_TOKEN','CONNECTION_ENCRYPTION_SECRET','META_APP_ID','META_APP_SECRET','YOUTUBE_CLIENT_ID','YOUTUBE_CLIENT_SECRET','TIKTOK_CLIENT_KEY','TIKTOK_CLIENT_SECRET','CRON_SECRET','PAYSTACK_SECRET_KEY','PAYSTACK_PUBLIC_KEY']],['worker',w,['MONGODB_URI','GEMINI_API_KEY','GEMINI_MODEL','GEMINI_IMAGE_MODEL','WORKER_TOKEN','CONNECTION_ENCRYPTION_SECRET','YOUTUBE_CLIENT_ID','YOUTUBE_CLIENT_SECRET','TIKTOK_CLIENT_KEY','TIKTOK_CLIENT_SECRET']],['frontend',f,['PAYSTACK_PUBLIC_KEY']]])for(const k of keys)check(name+' '+k,present(e,k));
for(const k of ['MONGODB_URI','MONGODB_DB','WORKER_TOKEN','CONNECTION_ENCRYPTION_SECRET','YOUTUBE_CLIENT_ID','YOUTUBE_CLIENT_SECRET','TIKTOK_CLIENT_KEY','TIKTOK_CLIENT_SECRET'])check('backend/worker match '+k,present(b,k)&&b[k]===w[k]);
check('frontend/backend public payment key match',/^pk_live_[A-Za-z0-9]+$/.test(f.PAYSTACK_PUBLIC_KEY||'')&&f.PAYSTACK_PUBLIC_KEY===b.PAYSTACK_PUBLIC_KEY);
check('backend live secret key format',/^sk_live_[A-Za-z0-9]+$/.test(b.PAYSTACK_SECRET_KEY||''));
check('production worker uses MongoDB',w.STORAGE_MODE==='mongodb');check('production worker cloud media',w.WORKER_CLOUD==='true');check('personal generation enabled',w.PERSONAL_GENERATE==='true');
check('backend canonical callback',b.GOOGLE_REDIRECT_URI==='https://aistudio.spworldtech.com/api/oauth/google');check('backend worker origin',b.WORKER_URL==='https://worker.aistudio.spworldtech.com');
check('video provider explicitly configured',['omni','wan','local'].includes(w.VIDEO_AI_PROVIDER));if(w.VIDEO_AI_PROVIDER==='omni')check('paid model explicitly authorized',w.VIDEO_AI_ALLOW_PAID==='true');if(w.VIDEO_AI_PROVIDER==='wan')check('local Wan text-to-video model path configured',present(w,'WAN_T2V_MODEL_DIR'));
console.log(`Local configuration check: ${failures} outstanding. No secrets printed. This does not verify hosted settings, provider permissions, actual generation, or payments. Exchange rate may be set in admin settings.`);process.exitCode=failures?1:0;
