import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build,publicFiles} from '../scripts/build.js';
import {workerEndpoint} from '../shared/worker-url.js';
import http from 'node:http';
import configHandler from '../api/config.js';

test('deployment build includes all public pages and dependencies, excludes private files',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'studio-build-'));
 try{await build(dir);const files=await readdir(dir,{recursive:true,withFileTypes:true});assert.equal(files.filter(f=>f.isFile()).length,publicFiles.length);for(const name of publicFiles)assert.ok((await readFile(join(dir,name))).length);assert.ok(!files.some(f=>['.env','.env.sample','worker','package.json','tests'].includes(f.name)));assert.equal(JSON.parse(await readFile(join(dir,'health.json'),'utf8')).status,'ok');const html=await readFile(join(dir,'index.html'),'utf8');assert.match(html,/Continue with Google/);assert.match(html,/\/api\/auth\?action=start/);assert.match(html,/auth-ui\.js/);assert.doesNotMatch(html,/id="signout"/);}finally{await rm(dir,{recursive:true,force:true});}
});
test('worker URL accepts local loopback only in development and requires HTTPS in deployment',()=>{
 assert.equal(workerEndpoint('http://localhost:8080','/jobs',{VERCEL_ENV:'development'}).href,'http://localhost:8080/jobs');
 assert.equal(workerEndpoint('https://worker.example/jobs','/approve',{VERCEL_ENV:'production'}).href,'https://worker.example/approve');
 for(const url of ['http://localhost:8080','http://worker.example','https://user:pass@worker.example'])assert.throws(()=>workerEndpoint(url,'/jobs',{VERCEL_ENV:'production'}));
 assert.throws(()=>workerEndpoint('http://worker.example','/jobs',{VERCEL_ENV:'development'}));
});
test('configuration API reaches local worker with bearer authorization',async()=>{
 const server=http.createServer((req,res)=>{assert.equal(req.url,'/jobs');assert.equal(req.headers.authorization,'Bearer test-worker');res.setHeader('Content-Type','application/json');res.end(JSON.stringify({storage:{mode:'mongodb',connected:true},accounts:{facebook:true},publishEnabled:false}));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const saved={...process.env};Object.assign(process.env,{VERCEL_ENV:'development',STUDIO_PASSWORD:'test-studio',WORKER_TOKEN:'test-worker',WORKER_URL:`http://127.0.0.1:${server.address().port}`});
 try{let result;const res={setHeader(){},status(n){this.code=n;return this;},json(j){result=j;return this;}};await configHandler({method:'GET',headers:{authorization:'Bearer test-studio'}},res);assert.equal(result.worker,true);assert.equal(result.storage.connected,true);assert.equal(result.accounts.facebook,true);await configHandler({method:'GET',headers:{}},res);assert.equal(res.code,401);}finally{for(const k of ['VERCEL_ENV','STUDIO_PASSWORD','WORKER_TOKEN','WORKER_URL']){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k];}await new Promise(r=>server.close(r));}
});
