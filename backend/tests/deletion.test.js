import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { sign, sessionCookie, EMAIL } from '../lib/auth.js';
import { deletionRequest } from '../lib/deletion.js';
const site='https://aistudio.spworldtech.com';
process.env.FRONTEND_URL=site;
process.env.SESSION_SECRET='test-secret-at-least-thirty-two-characters';
const headers=(email='creator@example.com',sub='creator-1',origin=site)=>({origin,cookie:sessionCookie+'='+sign({kind:'session',email,sub,exp:Date.now()+60000})});
const invoke=async(action,method,headers,body,db)=>{const res={status(n){this.code=n;return this},json(v){this.body=v;return this}};await deletionRequest({query:{action},method,headers,body},res,db);return res;};
const unavailable=async()=>{throw Error('DB must not be called');};
test('deletion request rejects anonymous, cross-origin, invalid method and unconfirmed requests',async()=>{
 for(const [method,h,b,status] of [['POST',{}, {},401],['POST',headers('creator@example.com','creator-1','https://wrong.example'),{scope:'account',confirm:true},401],['GET',headers(),{},405],['POST',headers(),{scope:'account'},400],['POST',headers(),{scope:'other',confirm:true},400]])assert.equal((await invoke('deletion-request',method,h,b,unavailable)).code,status);
 assert.equal((await invoke('deletion-admin','GET',headers(),{},unavailable)).code,403);
 assert.equal((await invoke('deletion-complete','POST',headers(),{},unavailable)).code,403);
});
test('deletion requests are deduplicated, bound to signed identity and administered only by the operator',async()=>{
 const rows=new Map();const collection={async updateOne(filter,update){if(!rows.has(filter._id))rows.set(filter._id,{_id:filter._id,...update.$setOnInsert});},async findOne(filter){return rows.get(filter._id)},find(){return {sort(){return this},limit(){return this},async toArray(){return [...rows.values()].map(({_id,...r})=>r)}}},async deleteOne(filter){for(const [id,r] of rows){if(r.reference===filter.reference&&r.state===filter.state){rows.delete(id);return {deletedCount:1}}}return {deletedCount:0}}};const db=async()=>({db:{collection(name){assert.equal(name,'studio_deletion_requests');return collection;}}});
 const a=await invoke('deletion-request','POST',headers(),{scope:'meta',confirm:true,owner:'another-user',email:'another@example.com'},db);assert.equal(a.code,200);assert.equal(a.body.state,'pending');
 const b=await invoke('deletion-request','POST',headers(),{scope:'meta',confirm:true},db);assert.equal(a.body.reference,b.body.reference);assert.equal(rows.size,1);
 const c=await invoke('deletion-admin','GET',headers(EMAIL,'admin'),{},db);assert.equal(c.body.requests[0].owner,'creator-1');assert.equal(c.body.requests[0].email,'creator@example.com');
 assert.equal((await invoke('deletion-complete','POST',headers(EMAIL,'admin'),{reference:a.body.reference,confirm:false},db)).code,400);
 assert.equal((await invoke('deletion-complete','POST',headers(EMAIL,'admin'),{reference:a.body.reference,confirm:true},db)).code,200);assert.equal(rows.size,0);
});
test('public deletion page and static Meta tag are included in canonical frontend',async()=>{const read=p=>readFile(new URL('../../frontend/'+p,import.meta.url),'utf8');const home=await read('index.html');assert.match(home.match(/<head>[\s\S]*?<\/head>/)[0],/<meta name="facebook-domain-verification" content="g4qyiqqqeg24eejf9kbr4650whco2v"\s*\/>/);assert.match(home,/href="\/data-deletion"/);const html=await read('data-deletion.html');assert.match(html,/mailto:spworldtechtechnology@gmail.com/);assert.match(html,/Requests are processed manually/);assert.match(html,/rel="canonical" href="https:\/\/aistudio.spworldtech.com\/data-deletion"/);const config=JSON.parse(await read('vercel.json'));assert.deepEqual(config.rewrites.find(r=>r.source==='/data-deletion'),{source:'/data-deletion',destination:'/data-deletion.html'});});
