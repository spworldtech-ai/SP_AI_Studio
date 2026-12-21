import {applyBackendEnv} from '../shared/local-env.js';
import {randomUUID} from 'node:crypto';
import {database} from '../bridge/db.js';
import {allowed,unseal,seal} from '../bridge/security.js';
applyBackendEnv();process.env.WORKER_CLOUD='true';
if(!process.env.WORKER_TOKEN||process.env.WORKER_TOKEN.length<32)throw Error('Worker token required');
const {db,client}=await database();const lease=db.collection('studio_worker_lease'),requests=db.collection('studio_worker_rpc');const owner=randomUUID();const leaseMs=60000;
await requests.createIndex({expiresAt:1},{expireAfterSeconds:0});await requests.createIndex({state:1,created:1});
async function acquire(){try{return await lease.findOneAndUpdate({_id:'media-worker',$or:[{until:{$lte:new Date()}},{owner}]},{$set:{owner,until:new Date(Date.now()+leaseMs),heartbeat:new Date(),ready:false}},{upsert:true,returnDocument:'after'});}catch(e){if(e.code===11000)return null;throw e;}}
while(!await acquire())await new Promise(r=>setTimeout(r,5000));
let renewing=false;let healthReady=false;const heartbeat=setInterval(async()=>{if(renewing)return;renewing=true;try{const update={until:new Date(Date.now()+leaseMs),heartbeat:new Date()};if(healthReady){try{const h=await fetch(`http://127.0.0.1:${process.env.PORT||10000}/health`,{headers:{Authorization:'Bearer '+process.env.WORKER_TOKEN},signal:AbortSignal.timeout(3000)});if(!h.ok)throw Error('Worker health');const data=await h.json();update.ready=data.connected===true;update.capabilities=publicCapabilities(data);}catch{update.ready=false;}}const r=await lease.updateOne({_id:'media-worker',owner,until:{$gt:new Date()}},{$set:update});if(!r.matchedCount)process.exit(1);}catch{process.exit(1);}finally{renewing=false;}},10000);
await import('../worker/server.js');
let health;for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${process.env.PORT||10000}/health`,{headers:{Authorization:'Bearer '+process.env.WORKER_TOKEN},signal:AbortSignal.timeout(1000)});if(r.ok){health=await r.json();break;}if(i===39)throw Error('Worker HTTP health failed');}catch(e){if(i===39)throw e;}await new Promise(r=>setTimeout(r,250));}
function publicCapabilities(h){return {personalGenerate:h.personalGenerate===true,textReady:h.textReady===true,imageReady:h.imageReady===true,voiceReady:h.voiceReady===true,videoReady:h.videoReady===true,paymentMode:h.paymentMode};}
await lease.updateOne({_id:'media-worker',owner},{$set:{ready:true,capabilities:publicCapabilities(health)}});healthReady=true;
let stopping=false;for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{stopping=true;clearInterval(heartbeat);process.exit(0);});
console.log('Vercel worker daemon ready');
while(!stopping){try{const q=await requests.findOneAndUpdate({state:'queued',deadline:{$gt:new Date()}},{$set:{state:'running',startedAt:new Date()}},{sort:{created:1},returnDocument:'after'});if(!q){await new Promise(r=>setTimeout(r,350));continue;}let result;try{if(!allowed(q.method,q.path))throw Error('Invalid route');const payload=unseal(q.payload);const resp=await fetch(`http://127.0.0.1:${process.env.PORT||10000}${q.path}`,{method:q.method,headers:{Authorization:'Bearer '+process.env.WORKER_TOKEN,'Content-Type':'application/json'},...(q.method==='POST'?{body:JSON.stringify(payload)}:{}),signal:AbortSignal.timeout(8000)});result={status:resp.status,body:await resp.json()};}catch{result={status:503,body:{error:'Worker operation unavailable; inspect worker logs before retrying'}};}await requests.updateOne({_id:q._id,state:'running'},{$set:{state:'done',result:seal(result)},$unset:{payload:''}});}catch{await new Promise(r=>setTimeout(r,1000));}}
await client.close();
