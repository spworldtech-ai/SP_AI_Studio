import {independentMode} from './local-brief.js';
// A single persistent worker owns the daily queue. No provider calls here.
export function scheduledDate(now,env,accounts){
 if(env.WORKER_DAILY_SCHEDULE!=='true'||env.WORKER_GENERATE!=='true'||(!independentMode(env)&&!env.GEMINI_API_KEY)||!Object.values(accounts||{}).some(Boolean))return null;
 const raw=env.DAILY_UTC_HOUR??'8';if(!/^\d{1,2}$/.test(raw)||Number(raw)>23)throw Error('DAILY_UTC_HOUR must be an integer 0–23');
 return now.getUTCHours()>=Number(raw)?now.toISOString().slice(0,10):null;
}
