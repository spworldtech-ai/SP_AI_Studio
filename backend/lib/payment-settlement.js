// The browser callback and signed provider webhook share one idempotent settlement path.
import {createHmac,timingSafeEqual} from 'node:crypto';
import {database,paystack,paymentKey,verifiedPayment} from './commerce.js';
import {commerceCollection,paymentMode} from './commerce-mode.js';
import {subscriptionIssue,subscriptionUpdate,subscriptionLabel} from './subscriptions.js';
export function validSignature(raw,signature,key){
 if(!Buffer.isBuffer(raw)||typeof signature!=='string'||! /^[a-f0-9]{128}$/i.test(signature)||!key)return false;
 return timingSafeEqual(Buffer.from(signature,'hex'),createHmac('sha512',key).update(raw).digest());
}
export async function settleVerifiedPayment({db,client,p,now=new Date()}){
 if(p.mode!==paymentMode())throw Error('Payment mode mismatch');
 const payments=commerceCollection(db,'payments'),users=commerceCollection(db,'users'),jobs=commerceCollection(db,'media_jobs'),ledger=commerceCollection(db,'ledger');
 const id=p._id,owner=p.owner;
 await client.withSession(s=>s.withTransaction(async()=>{
  const r=await payments.updateOne({_id:id,owner,state:'pending',mode:p.mode},{$set:{state:'credited',credited:now},$unset:{media:''}},{session:s});
  if(!r.modifiedCount)return;
  const fresh=await users.findOne({_id:owner},{session:s});if(!fresh)throw Error('Payment owner unavailable');
  if(p.kind==='checkout'&&!fresh.suspended){await jobs.insertOne({_id:id,owner,price:p.usd,state:'queued',created:now,...p.media},{session:s});await ledger.insertOne({_id:id,owner,amount:0,type:'direct checkout '+(p.usd/100).toFixed(2)+' USD',created:now},{session:s});}
  else if(p.kind==='social-checkout'&&!fresh.suspended&&!fresh.socialAccessPaidAt&&p.usd===5000){await users.updateOne({_id:owner},{$set:{socialAccessPaidAt:now}},{session:s});await ledger.insertOne({_id:id,owner,amount:0,type:'social account connection access (direct checkout)',created:now},{session:s});}
  else if(p.kind==='subscribe-checkout'&&!subscriptionIssue(fresh,p.plan,now)){await users.updateOne({_id:owner},{$set:subscriptionUpdate(p.plan,id,now)},{session:s});await ledger.insertOne({_id:id,owner,amount:0,type:subscriptionLabel(p.plan)+' (direct checkout)',created:now},{session:s});}
  else{await users.updateOne({_id:owner},{$inc:{balance:p.usd}},{session:s});await ledger.insertOne({_id:id,owner,amount:p.usd,type:p.kind==='deposit'?'deposit':'payment credited to wallet instead',created:now},{session:s});}
 }));
}
// Read the original incoming bytes before accessing Vercel's lazy req.body getter.
// Never reconstruct JSON for a signature; unavailable raw bytes fail closed.
export async function handlePaymentWebhook(req,res,deps={database,paystack,paymentKey}){
 if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
 const signature=req.headers?.['x-paystack-signature'];
 if(typeof signature!=='string'||! /^[a-f0-9]{128}$/i.test(signature))return res.status(401).json({error:'Invalid signature'});
 let raw;try{const chunks=[];let size=0;for await(const chunk of req){const bytes=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);size+=bytes.length;if(size>262144)return res.status(413).json({error:'Webhook too large'});chunks.push(bytes);}raw=Buffer.concat(chunks);}catch{return res.status(400).json({error:'Raw webhook body unavailable'});}
 try{
  if(!validSignature(raw,signature,deps.paymentKey()))return res.status(401).json({error:'Invalid signature'});
  let event;try{event=JSON.parse(raw.toString('utf8'));}catch{return res.status(400).json({error:'Invalid webhook JSON'});}
  if(event.event!=='charge.success')return res.status(200).json({received:true});
  const id=event.data?.reference;if(typeof id!=='string'||! /^[a-f0-9-]{36}$/.test(id))return res.status(200).json({received:true});
  const {db,client}=await deps.database();const p=await commerceCollection(db,'payments').findOne({_id:id});
  if(!p||p.state==='credited')return res.status(200).json({received:true});
  const data=await deps.paystack('/transaction/verify/'+encodeURIComponent(id));
  if(!verifiedPayment(data,p))return res.status(409).json({error:'Payment verification mismatch'});
  await settleVerifiedPayment({db,client,p});return res.status(200).json({received:true});
 }catch{return res.status(503).json({error:'Payment settlement unavailable; retry later'});}
}
