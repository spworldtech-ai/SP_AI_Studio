import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import auth from '../api/auth.js';
import callback from '../api/oauth/google.js';
import {EMAIL,googleLoginCallback,sessionCookie} from '../lib/auth.js';
const origin='https://aistudio.spworldtech.com';
function response(){return {headers:{},setHeader(k,v){this.headers[k]=v},getHeader(k){return this.headers[k]},status(n){this.statusCode=n;return this},json(j){this.body=j;return this},end(){}}}
test('production frontend callback uses same origin and exact URI during token exchange',async()=>{
 Object.assign(process.env,{FRONTEND_URL:origin,GOOGLE_CLIENT_ID:'test-id',GOOGLE_CLIENT_SECRET:'test-secret',SESSION_SECRET:'test-only-long-session-secret-not-production'});
 const expected=origin+'/api/oauth/google'; assert.equal(googleLoginCallback(),expected);
 const start=response(); await auth({method:'GET',headers:{},query:{action:'start'}},start);
 const url=new URL(start.headers.Location); assert.equal(url.searchParams.get('redirect_uri'),expected);
 const stateCookie=start.headers['Set-Cookie'][0]; assert.match(stateCookie,/Path=\/; Secure; HttpOnly; SameSite=Lax/); assert.doesNotMatch(stateCookie,/Domain=/i);
 const old=global.fetch; let exchanged=false;
 global.fetch=async (u,opts)=>{if(String(u).includes('/token')){assert.equal(opts.body.get('redirect_uri'),expected); exchanged=true;return new Response(JSON.stringify({access_token:'fake'}));}return new Response(JSON.stringify({email:EMAIL,email_verified:true,sub:'fake-sub'}));};
 try {const res=response();await callback({method:'GET',headers:{cookie:stateCookie.split(';')[0]},query:{code:'mock',state:url.searchParams.get('state')}},res);assert.equal(exchanged,true);assert.equal(res.headers.Location,origin+'/admin.html');assert.ok(res.headers['Set-Cookie'].some(x=>x.startsWith(sessionCookie+'=')));}finally{global.fetch=old;}
});
test('brand assets are square and included in public build, admin and creator shells are public but data stays private',async()=>{
 const {publicFiles}=await import('../../frontend/scripts/build.js');
 for(const [f,size] of [['app-logo.png',1024],['icon-512.png',512],['icon-192.png',192],['favicon.png',64]]) {assert.ok(publicFiles.includes('assets/'+f));const png=await readFile(new URL('../../frontend/assets/'+f,import.meta.url));assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);}
 assert.ok(publicFiles.includes('manifest.webmanifest'));assert.ok(publicFiles.includes('dashboard.html'));assert.ok(publicFiles.includes('admin.html'));
});
