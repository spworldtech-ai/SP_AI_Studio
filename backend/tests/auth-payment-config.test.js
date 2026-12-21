import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import auth from '../api/auth.js';
import {build,publicPaymentConfig} from '../../frontend/scripts/build.js';
const response=()=>({headers:{},setHeader(k,v){this.headers[k]=v},getHeader(k){return this.headers[k]},status(n){this.statusCode=n;return this},json(v){this.body=v;return this},end(){}});
const site='https://aistudio.spworldtech.com';
test('Google start diagnoses missing credentials without exposing values and returns to login in browser',async()=>{
 Object.assign(process.env,{FRONTEND_URL:site,GOOGLE_CLIENT_ID:'',GOOGLE_CLIENT_SECRET:'',SESSION_SECRET:''});
 const r=response();await auth({method:'GET',headers:{},query:{action:'start'}},r);
 assert.equal(r.statusCode,503);assert.equal(r.body.code,'oauth-config');assert.equal(r.body.configuration.length,3);assert.match(r.body.configuration.join(' '),/SESSION_SECRET/);
 const b=response();await auth({method:'GET',headers:{accept:'text/html'},query:{action:'start',portal:'admin'}},b);assert.equal(b.statusCode,303);assert.equal(b.headers.Location,site+'/admin.html?error=oauth-config');
});
test('legacy backend callback cannot break start or redirect to a different host',async()=>{
 Object.assign(process.env,{FRONTEND_URL:site,GOOGLE_REDIRECT_URI:'https://api.aistudio.spworldtech.com/api/auth/google/callback',GOOGLE_CLIENT_ID:'mock-client',GOOGLE_CLIENT_SECRET:'mock-secret',SESSION_SECRET:'mock-secret-at-least-32-characters'});
 const r=response();await auth({method:'GET',headers:{},query:{action:'start'}},r);assert.equal(r.statusCode,303);assert.equal(new URL(r.headers.Location).searchParams.get('redirect_uri'),site+'/api/oauth/google');
 assert.ok(r.headers['Set-Cookie'][0].includes('HttpOnly; SameSite=Lax'));
});
test('frontend config accepts public key only and blocks mismatched mode',()=>{
 assert.deepEqual(publicPaymentConfig({PAYSTACK_MODE:'test',PAYSTACK_PUBLIC_KEY:'pk_test_123',PAYSTACK_SECRET_KEY:'sk_test_neverpublish'}),{mode:'test',publicKey:'pk_test_123'});
 assert.throws(()=>publicPaymentConfig({PAYSTACK_MODE:'test',PAYSTACK_PUBLIC_KEY:'pk_live_123'}),/does not match/);
 assert.throws(()=>publicPaymentConfig({PAYSTACK_PUBLIC_KEY:'sk_test_secret'}),/public pk_/);
});
test('build writes only allowlisted payment settings and never the backend secret',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'sp-payment-config-'));const saved={...process.env};
 try{Object.assign(process.env,{PAYSTACK_MODE:'test',PAYSTACK_PUBLIC_KEY:'pk_test_example',PAYSTACK_SECRET_KEY:'sk_test_neverpublish'});await build(dir);const raw=await readFile(join(dir,'payment-config.json'),'utf8');assert.deepEqual(JSON.parse(raw),{mode:'test',publicKey:'pk_test_example'});assert.doesNotMatch(raw,/sk_test/);}finally{for(const k of ['PAYSTACK_MODE','PAYSTACK_PUBLIC_KEY','PAYSTACK_SECRET_KEY']){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k];}await rm(dir,{recursive:true,force:true});}
});
