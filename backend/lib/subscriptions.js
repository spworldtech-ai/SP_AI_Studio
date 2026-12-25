import {cents,quoteKobo} from './commerce.js';
export const DAY=24*60*60*1000;
export const WEEK=7*DAY;
export const categories=['text','image','voice','video','music','long'];
export const defaultPrices=Object.freeze({text:10,script:15,image:25,voice:30,narrated:99,advert:149,'photo-voice':149,bible:149,music:249,drama:299,long:499});
const plan=(id,name,price,limits)=>({id,name,price,limits:Object.fromEntries(categories.map((c,i)=>[c,limits[i]])),enabled:true});
export const defaultPlans=[plan('short-weekly','Short Video Weekly',1000,[0,0,0,-1,-1,0]),plan('long-weekly','Long Video Weekly',2000,[0,0,0,0,0,-1])];
// One-time, fixed NGN introductory pass. The wallet is USD-denominated.
export const TRIAL_ID='day-trial';
export const trialPlan=Object.freeze({id:TRIAL_ID,name:'24-hour introductory pass',priceKobo:50000,durationDays:1,limits:Object.freeze({text:10,image:2,voice:2,video:1,music:1}),enabled:false});
export function trialWalletCents(rate){if(!Number.isFinite(rate)||rate<=0||rate>1000000)throw Error('Set a valid NGN per USD rate');return Math.max(1,cents(Math.ceil(trialPlan.priceKobo/rate)));}
export function planQuote(p,rate){if(p.id===TRIAL_ID)return {usd:trialWalletCents(rate),kobo:trialPlan.priceKobo};return {usd:cents(p.price),kobo:quoteKobo(p.price,rate)};}
export function subscriptionIssue(user,p,now){if(user.suspended)return 'Account suspended';if(p.id===TRIAL_ID&&(user.trialUsedAt||user.subscription?.plan===TRIAL_ID))return 'Introductory pass already used';if(activeSubscription(user.subscription,now))return 'Active subscription; renew after expiry';return null;}
export function subscriptionUpdate(p,id,now){return {subscription:makeSubscription(p,id,now),...(p.id===TRIAL_ID?{trialUsedAt:now}:{})};}
export function subscriptionLabel(p){return p.id===TRIAL_ID?'24-hour introductory pass':'weekly subscription '+p.name;}
export function priceFor(id,record){return record?record.price??null:defaultPrices[id]??null;}
export function normalizePlan(id,b){const base=id===TRIAL_ID?trialPlan:defaultPlans.find(p=>p.id===id);if(!base&&(!/^[a-z][a-z0-9-]{1,39}$/.test(id)||typeof b.name!=='string'||!b.name.trim()||b.name.length>50))throw Error('Invalid plan name or identifier');const price=id===TRIAL_ID?null:cents(b.price);if(id!==TRIAL_ID&&price<=0)throw Error('Invalid subscription price');const limits={};for(const c of categories){const n=b.limits?.[c]??0;if(!Number.isSafeInteger(n)||n< -1||n>10000)throw Error('Invalid subscription allowance');limits[c]=n;}if(!Object.values(limits).some(Boolean))throw Error('Invalid empty subscription');return {id,name:base?.name||b.name.trim(),price,limits,enabled:b.enabled===true};}
export function activeSubscription(sub,now=new Date()){return !!sub&&new Date(sub.expiresAt)>now;}
export function makeSubscription(p,id,now){return {id,plan:p.id,name:p.name,price:p.price,limits:{...p.limits},remaining:{...p.limits},startsAt:now,expiresAt:new Date(now.getTime()+(p.id===TRIAL_ID?DAY:WEEK))};}
export const isVideoProduct=product=>!['text','script','image','voice'].includes(product);
export function quotaCategory(product,duration=0){if(isVideoProduct(product)&&(product==='long'||duration>90))return 'long';return ['text','script'].includes(product)?'text':product==='image'?'image':product==='voice'?'voice':product==='music'?'music':'video';}
export function entitlement(user,product,price,role,now,duration=0){if(role==='admin')return {price:0};if(user.suspended)throw Error('Account suspended');if(!Number.isSafeInteger(price)||price<=0)throw Error('Product unavailable until priced');const cat=quotaCategory(product,duration),sub=user.subscription;if(cat&&activeSubscription(sub,now)){if(sub.remaining?.[cat]===-1)return {price:0,subscriptionId:sub.id,unlimited:cat};if(sub.remaining?.[cat]>0)return {price:0,subscriptionId:sub.id,quota:cat};}if(isVideoProduct(product))throw Error('Active matching weekly video subscription required');return {price};}
