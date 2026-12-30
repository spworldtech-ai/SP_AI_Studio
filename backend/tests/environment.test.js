import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {applyBackendEnv} from '../shared/local-env.js';
import {parseEnv} from 'node:util';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('production shared backend env and Docker port agree',()=>{
 const e=parseEnv(read('../.env.sample'));
 assert.equal(e.PORT,'10000'); assert.equal(e.NODE_ENV,'production');
 assert.equal(e.WORKER_GENERATE,'true'); assert.equal(e.WORKER_DAILY_SCHEDULE,'true'); assert.equal(e.AUTO_PUBLISH,'true'); assert.equal(e.AUTO_GENERATE,'true');
 assert.match(read('../worker/server.js'),/process\.env\.PORT\|\|10000/);
 assert.match(read('../worker/Dockerfile'),/ENV NODE_ENV=production DATA_DIR=\/data PORT=10000\r?\nEXPOSE 10000/);
});
test('serverless and frontend env stay separate; nested secrets excluded',()=>{
 const backend=parseEnv(read('../.env.sample')); const front=parseEnv(read('../../frontend/.env.sample'));
 assert.equal(backend.NODE_ENV,'production'); assert.equal(backend.PORT,'10000'); assert.equal(backend.AUTHORIZED_EMAIL,'spworldtechtechnology@gmail.com'); for(const k of ['MONGODB_URI','GOOGLE_REDIRECT_URI','CONNECTION_ENCRYPTION_SECRET','PERSONAL_GENERATE'])assert.ok(Object.hasOwn(backend,k));
 for(const k of ['FACEBOOK_PAGE_ID','FACEBOOK_PAGE_ACCESS_TOKEN','INSTAGRAM_ACCOUNT_ID','INSTAGRAM_ACCESS_TOKEN','YOUTUBE_REFRESH_TOKEN','TIKTOK_REFRESH_TOKEN'])assert.ok(!Object.hasOwn(backend,k));
 assert.deepEqual(Object.keys(front).sort(),['BACKEND_URL','FRONTEND_URL','NODE_ENV','PAYSTACK_MODE','PAYSTACK_PUBLIC_KEY','WORKER_URL']);
 for(const file of ['../.dockerignore','../.vercelignore']) assert.ok(read(file).includes('**/.env'));
});

test('single backend environment with hosted overrides and no duplicate templates',()=>{
 for(const p of ['../../.env.sample','../../.env','../worker/.env','../worker/.env.sample','../env.sample'])assert.equal(existsSync(new URL(p,import.meta.url)),false,p);
 const sample=parseEnv(read('../.env.sample'));
 for(const [key,value] of Object.entries(sample))if(/(?:TOKEN|SECRET|KEY|PASSWORD|MONGODB_URI|CLIENT_ID|APP_ID)$/.test(key))assert.ok(value==='',`Private value must be empty in sample: ${key}`);
 const env={WORKER_TOKEN:'host-token',AUTO_PUBLISH:''};
 assert.deepEqual(applyBackendEnv({WORKER_TOKEN:'local-token',AUTO_PUBLISH:'true',GEMINI_API_KEY:'local-key',CONNECTION_SECRET:'existing-key'},env),{WORKER_TOKEN:'host-token',AUTO_PUBLISH:'',GEMINI_API_KEY:'local-key',CONNECTION_SECRET:'existing-key',CONNECTION_ENCRYPTION_SECRET:'existing-key'});
});
