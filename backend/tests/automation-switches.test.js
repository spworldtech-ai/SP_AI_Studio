import test from 'node:test';
import assert from 'node:assert/strict';
import daily from '../api/daily.js';
import {scheduledDate} from '../worker/schedule.js';
const response=()=>({status(n){this.code=n;return this},json(x){this.body=x;return this}});
test('Vercel cron rejects unauthorized calls and false never contacts worker',async()=>{
 const old=global.fetch;global.fetch=async()=>{throw Error('must not contact worker')};
 Object.assign(process.env,{CRON_SECRET:'test-cron',AUTO_GENERATE:'false'});
 try{let r=response();await daily({method:'GET',headers:{}},r);assert.equal(r.code,401);r=response();await daily({method:'GET',headers:{authorization:'Bearer test-cron'}},r);assert.deepEqual(r.body,{accepted:false,reason:'Scheduling disabled'});}finally{global.fetch=old;}
});
test('worker scheduling disabled independently of generation and account readiness',()=>{
 const now=new Date('2026-12-21T09:00:00Z');const env={WORKER_GENERATE:'true',WORKER_DAILY_SCHEDULE:'false',GEMINI_API_KEY:'mock',DAILY_UTC_HOUR:'8'};
 assert.equal(scheduledDate(now,env,{youtube:true}),null);assert.equal(scheduledDate(now,{...env,WORKER_DAILY_SCHEDULE:'true',WORKER_GENERATE:'false'},{youtube:true}),null);
});
