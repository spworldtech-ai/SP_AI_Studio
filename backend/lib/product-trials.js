export const TRIAL_DAYS=3;
export const TRIAL_MS=TRIAL_DAYS*86400000;
export const FREE_TRIAL_LIMIT=-1;
export function trialRecord(now=new Date()){return {startedAt:now,expiresAt:new Date(+now+TRIAL_MS),remaining:FREE_TRIAL_LIMIT};}
// Existing per-product trials migrate to the earliest activation, never restart.
export function legacyTrial(user){const times=Object.values(user.productTrials||{}).map(t=>+new Date(t.startedAt||(+new Date(t.expiresAt)-TRIAL_MS))).filter(Number.isFinite);return times.length?trialRecord(new Date(Math.min(...times))):null;}
export function accountTrial(user){return user.accountTrial||legacyTrial(user);}
export function trialStatus(user,id,now=new Date()) {const t=accountTrial(user);if(!t)return {status:'available',limit:FREE_TRIAL_LIMIT};return {status:+new Date(t.expiresAt)>+now?'active':'expired',expiresAt:t.expiresAt,remaining:-1,limit:-1};}
export function trialAccess(user,id,price,now){if(user.suspended||trialStatus(user,id,now).status!=='active')throw Error('Free trial unavailable or expired; choose a paid plan or wallet');return {price:0,trialProduct:id};}
