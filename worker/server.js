import http from 'node:http';
import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {timingSafeEqual,createHmac} from 'node:crypto';
import {dailyPlan,platforms} from '../shared/plan.js';
import * as provider from './providers.js';
import {openStorage} from './storage.js';
if(!process.env.WORKER_TOKEN)throw Error('WORKER_TOKEN is required');
const dir=process.env.DATA_DIR||'./worker-data';mkdirSync(dir,{recursive:true});
let storage;let jobs;
try{storage=await openStorage(process.env,dir);jobs=await storage.load();}catch{console.error('Storage startup failed: verify driver installation, database credentials, Atlas network access and database permissions.');process.exit(1);}
// Stop on unconfirmed writes rather than risk duplicate provider requests.
async function durable(fn){try{return await fn();}catch{console.error('Storage operation failed; stopping worker to prevent duplicate submissions.');process.exit(1);}}
const persist=j=>durable(()=>storage.save(j));
// Never repeat a non-idempotent provider request after an uncertain interruption.
for(const j of jobs){const before=JSON.stringify(j);if(j.state==='starting')j.state='needs-attention';if(j.state==='local-only'||(j.state==='review'&&existsSync(join(dir,j.id+'.mp4'))))j.state='review';if(j.state==='approved'&&!j.selected)j.state='review';delete j.mediaUrl;j.platforms=[...platforms];j.posts||={};for(const p of Object.keys(j.posts))if(!platforms.includes(p))delete j.posts[p];for(const p of platforms)if(j.posts[p]?.status==='sending')j.posts[p]={status:'needs-attention',at:j.posts[p].at||Date.now()};if(j.state==='approved'&&j.selected?.every(p=>j.posts[p]))j.state='submission-complete';if(JSON.stringify(j)!==before)await persist(j);}
const tokenFile=join(dir,'tiktok-token.json');
const tokenStore={get:()=>existsSync(tokenFile)?JSON.parse(readFileSync(tokenFile,'utf8')).refreshToken:null,set:refreshToken=>{writeFileSync(tokenFile+'.tmp',JSON.stringify({refreshToken}),{mode:0o600});renameSync(tokenFile+'.tmp',tokenFile);}};
const enabled=()=>process.env.AUTO_PUBLISH==='true'&&Object.values(provider.readiness()).some(Boolean);
const videoPath=id=>join(dir,id+'.mp4');
const sign=(id,exp)=>createHmac('sha256',process.env.WORKER_TOKEN).update(`${id}:${exp}`).digest('hex');
function previewPath(j){if(!existsSync(videoPath(j.id)))return null;const exp=Math.floor(Date.now()/1000)+1800;return `/preview/${j.id}?exp=${exp}&sig=${sign(j.id,exp)}`;}
let running=false;const approving=new Set();
async function tick(){if(running)return;running=true;try{
 const j=process.env.WORKER_GENERATE==='true'&&jobs.find(j=>j.state==='queued'||j.state==='rendering'||j.state==='uploading');
 if(j){try{
 if(j.state==='queued'){j.brief=await provider.brief(j);j.state='starting';await persist(j);j.operation=await provider.start(j.brief);j.state='rendering';j.startedAt=Date.now();await persist(j);}
 if(j.state==='rendering'){if(Date.now()-j.startedAt>3600000)throw Error('Video operation exceeded one hour');const uri=await provider.poll(j.operation);if(uri){const bytes=await provider.download(uri);writeFileSync(join(dir,j.id+'.mp4'),bytes,{mode:0o600});j.state='uploading';await persist(j);}}
 if(j.state==='uploading'){j.state='review';await persist(j);}
 }catch(e){j.error=e.message;j.state=j.state==='starting'?'needs-attention':'failed';await persist(j);}}
 if(enabled()){const next=jobs.find(j=>j.state==='approved'&&(j.selected||[]).some(p=>platforms.includes(p)&&!j.posts[p]));if(next){const p=next.selected.find(p=>platforms.includes(p)&&!next.posts[p]);const at=Date.now();next.posts[p]={status:'sending',at};await persist(next);try{if(p==='tiktok'&&jobs.filter(j=>j!==next&&j.posts?.tiktok?.at>at-86400000).length>=5)throw Error('Local five-draft rolling daily safety cap reached; finish remaining videos manually');next.posts[p]={...await provider.publish(next,p,readFileSync(videoPath(next.id)),tokenStore),at};}catch(e){next.posts[p]={status:'needs-attention',error:e.message,at};}if(next.selected.every(p=>next.posts[p]))next.state='submission-complete';await persist(next);}}
 }finally{running=false;}}
function auth(req){const expected=Buffer.from('Bearer '+(process.env.WORKER_TOKEN||''));const got=Buffer.from(req.headers.authorization||'');return !!process.env.WORKER_TOKEN&&expected.length===got.length&&timingSafeEqual(expected,got);}
async function body(req){let s='';for await(const chunk of req){s+=chunk;if(s.length>16000)throw Error('Request too large');}return JSON.parse(s||'{}');}
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
const server=http.createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');const match=u.pathname.match(/^\/preview\/(\d{4}-\d{2}-\d{2}-\d{2})$/);if(match&&req.method==='GET'){const exp=Number(u.searchParams.get('exp'));const sig=u.searchParams.get('sig')||'';if(!Number.isSafeInteger(exp)||exp<Math.floor(Date.now()/1000)||exp>Math.floor(Date.now()/1000)+1800||!/^[a-f0-9]{64}$/.test(sig)||!timingSafeEqual(Buffer.from(sig),Buffer.from(sign(match[1],exp))))return send(res,403,{error:'Preview expired or invalid'});if(!existsSync(videoPath(match[1])))return send(res,404,{error:'Video unavailable'});const bytes=readFileSync(videoPath(match[1]));res.writeHead(200,{'Content-Type':'video/mp4','Content-Length':bytes.length,'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'});return res.end(bytes);}if(!auth(req))return send(res,401,{error:'Unauthorized'});try{
 if(req.url==='/health'&&req.method==='GET'){try{await storage.ping();return send(res,200,{storage:storage.mode,connected:true});}catch{return send(res,503,{storage:storage.mode,connected:false});}}
 if(req.url==='/jobs'&&req.method==='GET'){try{await storage.ping();}catch{return send(res,503,{error:'Job storage unavailable'});}return send(res,200,{storage:{mode:storage.mode,connected:true},jobs:jobs.slice(-100).reverse().map(({operation,startedAt,...j})=>({...j,previewPath:previewPath(j)})),generateEnabled:process.env.WORKER_GENERATE==='true',publishEnabled:enabled(),accounts:provider.readiness()});}
 if(req.url==='/jobs'&&req.method==='POST'){if(process.env.WORKER_GENERATE!=='true'||!process.env.GEMINI_API_KEY)return send(res,503,{error:'Worker generation disabled or Gemini missing'});const b=await body(req);if(b.date!==new Date().toISOString().slice(0,10))return send(res,400,{error:'Only current UTC date allowed'});const plan=dailyPlan(b.date).map(j=>({...j,state:'queued',posts:{}}));const added=await durable(()=>storage.insert(plan));for(const j of plan)if(!jobs.some(x=>x.id===j.id))jobs.push(j);return send(res,202,{accepted:true,added,target:10});}
 if(req.url==='/approve'&&req.method==='POST'){const b=await body(req);const j=jobs.find(j=>j.id===b.id);if(!j||!['review','submission-complete'].includes(j.state)||b.reviewed!==true)return send(res,409,{error:'Review required or job unavailable'});if(!enabled())return send(res,503,{error:'Publishing disabled'});const selected=Array.isArray(b.platforms)?[...new Set(b.platforms)]:[];if(!selected.length||selected.some(p=>!platforms.includes(p)||!provider.readiness()[p]||j.posts[p]))return send(res,400,{error:'Choose configured, not previously submitted accounts'});if(!existsSync(videoPath(j.id)))return send(res,409,{error:'Local video missing'});if(approving.has(j.id))return send(res,409,{error:'Approval in progress'});approving.add(j.id);try{const approved={...j,selected,state:'approved',approvedAt:new Date().toISOString()};await persist(approved);Object.assign(j,approved);}finally{approving.delete(j.id);}return send(res,202,{accepted:true});}
 return send(res,404,{error:'Not found'});
 }catch{return send(res,400,{error:'Invalid request'});}});
server.listen(Number(process.env.PORT||8080),'0.0.0.0',()=>console.log(`Worker ready; job storage: ${storage.mode}`));setInterval(()=>tick().catch(e=>console.error('Worker tick failed',e.message)),20000);
