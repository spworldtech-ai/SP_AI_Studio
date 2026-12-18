import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('production worker env, fallback and Docker port agree',()=>{
 const e=parseEnv(read('../worker/.env.sample'));
 assert.equal(e.PORT,'10000'); assert.equal(e.NODE_ENV,'production');
 assert.equal(e.WORKER_GENERATE,'false'); assert.equal(e.WORKER_DAILY_SCHEDULE,'false'); assert.equal(e.AUTO_PUBLISH,'false');
 assert.match(read('../worker/server.js'),/process\.env\.PORT\|\|10000/);
 assert.match(read('../worker/Dockerfile'),/ENV NODE_ENV=production DATA_DIR=\/data PORT=10000\nEXPOSE 10000/);
});
test('serverless and frontend env stay separate; nested secrets excluded',()=>{
 const backend=parseEnv(read('../.env.sample')); const front=parseEnv(read('../../frontend/.env.sample'));
 assert.equal(backend.NODE_ENV,'production'); assert.equal(backend.PORT,'10000'); assert.equal(backend.AUTHORIZED_EMAIL,'spworldtechtechnology@gmail.com'); for(const k of ['MONGODB_URI','FACEBOOK_PAGE_ID','FACEBOOK_PAGE_ACCESS_TOKEN','INSTAGRAM_ACCOUNT_ID','INSTAGRAM_ACCESS_TOKEN','CONNECTION_ENCRYPTION_SECRET'])assert.ok(Object.hasOwn(backend,k));
 assert.deepEqual(Object.keys(front).sort(),['BACKEND_URL','FRONTEND_URL','NODE_ENV']);
 for(const file of ['../.dockerignore','../.vercelignore']) assert.ok(read(file).includes('**/.env'));
});
