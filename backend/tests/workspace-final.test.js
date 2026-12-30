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
test('workspace routes map to real panels; unknown hashes return to the portal overview',async()=>{
 const {workspaceRoutes,resolveWorkspaceRoute}=await import('../../frontend/workspace-status.js');
 for(const [kind,html] of [['creator',creator],['admin',admin]]){const isAdmin=kind==='admin';const views=[...html.matchAll(/data-view="([^"]+)"/g)].flatMap(m=>m[1].split(' '));for(const route of Object.keys(workspaceRoutes[kind])){assert.ok(views.includes(route),route);assert.equal(resolveWorkspaceRoute('#'+route,isAdmin),route);}assert.equal(resolveWorkspaceRoute('#unknown',isAdmin),isAdmin?'dashboard':'overview');}
 assert.match(creator,/id="creator-menu"/);assert.match(read('../../frontend/creator.js'),/Start free trial','trial-action'/);assert.match(read('../../frontend/workspace-pro.css'),/--ws-trial:#a7f3c5/);
 assert.doesNotMatch(read('../../frontend/user-dashboard.js'),/location\.replace\(/);assert.doesNotMatch(read('../../frontend/creator.js'),/location\.replace\('\/'\)/);assert.match(read('../../frontend/portal-session.js'),/showCreatorGate/);
});
test('route navigation switches panel visibility and selected nav without leaving dashboard',async()=>{
 const {initWorkspace}=await import('../../frontend/workspace-status.js');const old={document:globalThis.document,location:globalThis.location,history:globalThis.history,window:globalThis.window,addEventListener:globalThis.addEventListener};
 const panel=(view)=>({dataset:{view}});const panels=[panel('overview'),panel('products'),panel('create')];const link=(hash)=>({dataset:{},attrs:{},getAttribute:()=>hash,setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];}});const links=['#overview','#products','#create'].map(link);const title={dataset:{},textContent:''};const events={};let clicks;let scrolled=0;
 try{globalThis.location={hash:'#products',pathname:'/dashboard.html'};globalThis.history={pushState(a,b,hash){globalThis.location.hash=hash;}};globalThis.window={scrollTo(){scrolled++;}};globalThis.addEventListener=(k,fn)=>events[k]=fn;globalThis.document={body:{classList:{contains:()=>false}},querySelectorAll(q){return q.includes('[data-view]')?panels:q.includes('nav a')?links:[];},getElementById(id){return id==='workspace-page-title'?title:id==='portal-app'?{addEventListener(k,fn){clicks=fn;}}:null;}};
 initWorkspace();assert.deepEqual(panels.map(p=>p.dataset.workspaceHidden),['true','false','true']);assert.equal(links[1].attrs['aria-current'],'location');assert.equal(title.textContent,'Products & pricing');
 let prevented=false;clicks({target:{closest:()=>links[2]},button:0,preventDefault(){prevented=true;}});assert.ok(prevented);assert.equal(location.pathname,'/dashboard.html');assert.equal(location.hash,'#create');assert.equal(panels[2].dataset.workspaceHidden,'false');assert.equal(panels[1].dataset.workspaceHidden,'true');assert.equal(scrolled,1);location.hash='#products';events.popstate();assert.equal(panels[1].dataset.workspaceHidden,'false');
 }finally{for(const [k,v] of Object.entries(old)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
test('missing creator session keeps private UI hidden and offers a sign-in path',async()=>{
 const {showCreatorGate}=await import('../../frontend/portal-session.js');const old={document:globalThis.document,location:globalThis.location};const app={hidden:false},gate={hidden:true},status={},link={},retry={};try{globalThis.location={origin:'https://aistudio.spworldtech.com',pathname:'/dashboard.html'};globalThis.document={getElementById(id){return {'portal-app':app,'portal-access':gate,'portal-status':status,'portal-retry':retry}[id];},querySelector(){return link;}};showCreatorGate('Session expired');assert.equal(app.hidden,true);assert.equal(gate.hidden,false);assert.equal(status.textContent,'Session expired');assert.equal(link.href,'/login.html');assert.equal(location.pathname,'/dashboard.html');assert.equal(typeof retry.onclick,'function');}finally{for(const [k,v] of Object.entries(old)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
