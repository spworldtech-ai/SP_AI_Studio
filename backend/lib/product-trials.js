export const TRIAL_DAYS=3;
export const TRIAL_MS=TRIAL_DAYS*86400000;
export const FREE_TRIAL_LIMIT=-1;
export function trialStatus(user,id,now=new Date()) {
 const t=user.productTrials?.[id];
 if(!t)return {status:'available',limit:FREE_TRIAL_LIMIT};
 return {status:new Date(t.expiresAt)>now&&(t.remaining===-1||t.remaining>0)?'active':new Date(t.expiresAt)<=now?'expired':'used',expiresAt:t.expiresAt,remaining:t.remaining,limit:FREE_TRIAL_LIMIT};
}
export function trialRecord(now=new Date()){return {startedAt:now,expiresAt:new Date(+now+TRIAL_MS),remaining:FREE_TRIAL_LIMIT};}
export function trialAccess(user,id,price,now){if(user.suspended||!Number.isSafeInteger(price)||price<=0||trialStatus(user,id,now).status!=='active')throw Error('Free trial unavailable or exhausted; refresh before choosing another payment method');return {price:0,trialProduct:id};}
