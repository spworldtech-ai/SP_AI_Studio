import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {build} from '../../frontend/scripts/build.js';
const front=new URL('../../frontend/',import.meta.url);
const read=name=>readFile(new URL(name,front),'utf8');
test('installable manifest, icons and controls are included in every frontend page and build',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'sp-pwa-'));
 try{
  await build(dir);
  const manifest=JSON.parse(await readFile(join(dir,'manifest.webmanifest'),'utf8'));
  assert.equal(manifest.start_url,'/');assert.equal(manifest.scope,'/');assert.equal(manifest.display,'standalone');assert.equal(manifest.id,'/');
  for(const icon of manifest.icons){const png=await readFile(join(dir,icon.src));const [width,height]=icon.sizes.split('x').map(Number);assert.equal(png.readUInt32BE(16),width);assert.equal(png.readUInt32BE(20),height);}
  for(const page of ['index','admin','dashboard','login','register','studio','privacy','terms']){
   const html=await readFile(join(dir,page+'.html'),'utf8');assert.match(html,/data-sp-install/);assert.match(html,/href="\.\/manifest.webmanifest"/);assert.match(html,/src="\.\/install-app.js"/);assert.match(html,/href="\.\/install-app.css"/);
  }
  assert.ok((await readFile(join(dir,'service-worker.js'))).length);
  const cfg=JSON.parse(await read('vercel.json'));assert.ok(cfg.headers.some(h=>h.source==='/service-worker.js'&&h.headers.some(x=>x.key==='Cache-Control'&&x.value==='no-cache')));
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('install button invokes the native prompt only on a click and hides in standalone mode',async()=>{
 const win={},doc={},button={hidden:false};let prompted=0,registered=0;
 const window={addEventListener:(n,f)=>win[n]=f,matchMedia:()=>({matches:false,addEventListener(){}}),isSecureContext:true};
 const document={querySelectorAll:()=>[button],addEventListener:(n,f)=>doc[n]=f};
 const navigator={serviceWorker:{register:async()=>{registered++}}};
 runInNewContext(await read('install-app.js'),{window,document,navigator,location:{protocol:'https:'}});
 assert.equal(registered,1);let prevented=false;
 win.beforeinstallprompt({preventDefault(){prevented=true},prompt:async()=>{prompted++},userChoice:Promise.resolve({outcome:'accepted'})});
 assert.ok(prevented);assert.equal(prompted,0);
 await doc.click({target:{closest:()=>button}});assert.equal(prompted,1);
 win.appinstalled();assert.equal(button.hidden,true);
});
test('service worker bypasses API requests, private pages and cross-origin requests',async()=>{
 const events={};const self={location:{origin:'https://aistudio.spworldtech.com'},addEventListener:(n,f)=>events[n]=f};
 runInNewContext(await read('service-worker.js'),{self,URL,Response,fetch:()=>Promise.reject(new Error('offline'))});
 for(const [path,method,mode] of [['/api/auth','GET','navigate'],['/admin.html','GET','navigate'],['/dashboard.html','GET','navigate'],['/','POST','navigate'],['/assets/icon-192.png','GET','cors'],['/?code=secret','GET','navigate'],['https://example.com/','GET','navigate']]){
  let intercepted=false;events.fetch({request:{url:new URL(path,self.location.origin).href,method,mode},respondWith(){intercepted=true}});assert.equal(intercepted,false,path);
 }
 let fallback;events.fetch({request:{url:self.location.origin+'/',method:'GET',mode:'navigate'},respondWith(p){fallback=p}});assert.equal((await fallback).status,503);
});
