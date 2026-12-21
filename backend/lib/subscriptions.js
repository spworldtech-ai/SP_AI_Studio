import {cents} from './commerce.js';
export const WEEK=7*24*60*60*1000;
export const categories=['text','image','voice','video','music'];
export const defaultPrices=Object.freeze({text:10,script:15,image:25,voice:30,narrated:99,advert:149,'photo-voice':149,bible:149,music:249,drama:299,long:499});
const plan=(id,name,price,limits)=>({id,name,price,limits:Object.fromEntries(categories.map((c,i)=>[c,limits[i]])),enabled:true});
export const defaultPlans=[plan('starter','Starter',499,[100,20,10,3,0]),plan('creator','Creator',999,[300,60,30,10,3]),plan('professional','Professional',1999,[1000,150,100,25,10]),plan('business','Business',3999,[3000,300,200,60,20])];
export function priceFor(id,record){return record?record.price??null:defaultPrices[id]??null;}
export function normalizePlan(id,b){const base=defaultPlans.find(p=>p.id===id);if(!base&&(!/^[a-z][a-z0-9-]{1,39}$/.test(id)||typeof b.name!=='string'||!b.name.trim()||b.name.length>50))throw Error('Invalid plan name or identifier');const price=cents(b.price);if(price<=0)throw Error('Invalid subscription price');const limits={};for(const c of categories){const n=b.limits?.[c];if(!Number.isSafeInteger(n)||n<0||n>10000)throw Error('Invalid subscription allowance');limits[c]=n;}if(!Object.values(limits).some(Boolean))throw Error('Invalid empty subscription');return {id,name:base?.name||b.name.trim(),price,limits,enabled:b.enabled===true};}
export function activeSubscription(sub,now=new Date()){return !!sub&&new Date(sub.expiresAt)>now;}
export function makeSubscription(p,id,now){return {id,plan:p.id,name:p.name,price:p.price,limits:{...p.limits},remaining:{...p.limits},startsAt:now,expiresAt:new Date(now.getTime()+WEEK)};}
export function quotaCategory(product){return ['text','script'].includes(product)?'text':product==='image'?'image':product==='voice'?'voice':product==='music'?'music':product==='long'?null:'video';}
export function entitlement(user,product,price,role,now){if(role==='admin')return {price:0};if(user.suspended)throw Error('Account suspended');if(!Number.isSafeInteger(price)||price<=0)throw Error('Product unavailable until priced');const cat=quotaCategory(product),sub=user.subscription;if(cat&&activeSubscription(sub,now)&&sub.remaining?.[cat]>0)return {price:0,subscriptionId:sub.id,quota:cat};return {price};}
