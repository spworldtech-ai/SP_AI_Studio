import test from 'node:test';import assert from 'node:assert/strict';
import {scheduledDate} from '../worker/schedule.js';
const env={WORKER_DAILY_SCHEDULE:'true',WORKER_GENERATE:'true',GEMINI_API_KEY:'fake',DAILY_UTC_HOUR:'8'};
test('daily schedule waits for an authorized destination and configured generation',()=>{
 const t=new Date('2026-12-17T08:00:00Z');
 assert.equal(scheduledDate(t,env,{facebook:false,youtube:false}),null);
 assert.equal(scheduledDate(t,env,{facebook:true}),'2026-12-17');
 assert.equal(scheduledDate(t,{...env,GEMINI_API_KEY:''},{facebook:true}),null);
 assert.equal(scheduledDate(t,{...env,WORKER_DAILY_SCHEDULE:'false'},{facebook:true}),null);
 assert.equal(scheduledDate(new Date('2026-12-17T07:59:59Z'),env,{facebook:true}),null);
 assert.equal(scheduledDate(new Date('2026-12-18T09:00:00Z'),env,{instagram:true}),'2026-12-18');
 assert.throws(()=>scheduledDate(t,{...env,DAILY_UTC_HOUR:'24'},{facebook:true}));
});
