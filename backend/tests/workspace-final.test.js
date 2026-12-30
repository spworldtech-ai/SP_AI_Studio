import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const admin=read('../../frontend/admin.html'), creator=read('../../frontend/dashboard.html');
const module=read('../../frontend/workspace-status.js');
test('both upgraded dashboards retain existing authentication shell and action controls',()=>{
 for(const html of [admin,creator]){assert.match(html,/id="portal-app" hidden/);assert.match(html,/workspace-pro\.css/);assert.match(html,/workspace-actions/);const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);}
 for(const id of ['startRender','queueDaily','refreshJobs','checkConfig','commercial-users','pricing-rows','ws-worker','ws-video','ws-generate','ws-schedule','ws-publish','ws-target'])assert.ok(admin.includes(`id="${id}"`),id);
 for(const id of ['render-form','wallet-generate','subscription-status','direct-checkout','job-list','ws-creator-video','ws-creator-trial'])assert.ok(creator.includes(`id="${id}"`),id);
});
test('status is derived from actual worker/creator results and served in the static build',()=>{
 assert.match(module,/data\?\.videoReady===true/);assert.match(module,/data\?\.generateEnabled/);assert.match(module,/data\?\.publishEnabled/);assert.match(module,/g\?\.video/);
 assert.match(read('../../frontend/daily-ui.js'),/updateAdminStatus\(j\)/);assert.match(read('../../frontend/creator.js'),/updateCreatorStatus\(state\)/);
 for(const p of ['../worker/server.js','../../worker/worker/server.js'])assert.match(read(p),/videoReady:capabilities\.videoReady&&capabilities\.generativeVideoReady/);
 assert.match(read('../../frontend/scripts/build.js'),/publicFiles=\['workspace-pro\.css','workspace-status\.js'/);
});
test('all requested automation switches are enabled in backend and worker samples',()=>{
 for(const p of ['../.env.sample','../../worker/.env.sample']){const env=parseEnv(read(p));for(const k of ['AUTO_GENERATE','AUTO_PUBLISH','WORKER_GENERATE','WORKER_DAILY_SCHEDULE','PERSONAL_GENERATE'])assert.equal(env[k],'true');assert.equal(env.VIDEO_AI_PROVIDER,'local');assert.equal(env.VIDEO_AI_ALLOW_PAID,'false');assert.equal(env.DAILY_VIDEO_TARGET,'50');}
});
test('status renderer distinguishes enabled automation from a missing model and handles unavailable worker',async()=>{
 const original=globalThis.document;const elements=new Map();globalThis.document={getElementById(id){if(!elements.has(id))elements.set(id,{dataset:{},textContent:''});return elements.get(id);}};
 try{const {updateAdminStatus,updateCreatorStatus}=await import('../../frontend/workspace-status.js');updateAdminStatus({videoReady:false,generateEnabled:true,scheduleEnabled:true,publishEnabled:true,dailyTarget:50});assert.equal(elements.get('ws-generate').textContent,'Enabled');assert.equal(elements.get('ws-video').textContent,'Not ready');assert.equal(elements.get('ws-target').textContent,'50');updateAdminStatus(null);assert.equal(elements.get('ws-worker').textContent,'Unavailable');assert.equal(elements.get('ws-generate').textContent,'Not verified');updateCreatorStatus({role:'user',products:[{trial:{status:'available'}}],generation:{ready:true,video:false}});assert.equal(elements.get('ws-creator-trial').textContent,'3-day trial available');assert.equal(elements.get('ws-creator-video').textContent,'Not ready');updateCreatorStatus({role:'admin',generation:{video:true,videoMaxSeconds:90}});assert.equal(elements.get('ws-creator-trial').textContent,'Admin · no charge');assert.equal(elements.get('ws-creator-duration').textContent,'90 seconds');}finally{globalThis.document=original;}
});
