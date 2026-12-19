import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm,access} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {build} from '../../frontend/scripts/build.js';
const front=fileURLToPath(new URL('../../frontend/',import.meta.url));
test('all public pages use existing relative local assets in source and build',async()=>{
 const dist=await mkdtemp(join(tmpdir(),'sp-preview-'));
 try{await build(dist);for(const root of [front,dist])for(const page of ['index.html','admin.html','login.html','register.html','dashboard.html','studio.html','terms.html','privacy.html']){
  const html=await readFile(join(root,page),'utf8');
  for(const [,path] of html.matchAll(/(?:href|src)="([^"<>]+)"/g)){
   if(!/^(?:\.?\/?assets\/[^$]+|[./\w-]+\.(?:css|js|webmanifest))$/.test(path))continue;
   assert.ok(!path.startsWith('/'),page+' has absolute asset '+path);
   await access(resolve(root,path));
  }
  const modules=html.match(/data-modules="([^"]+)"/);assert.ok(modules,page);
  for(const name of modules[1].split(' '))await access(join(root,name));
 }
 const admin=await readFile(join(dist,'admin.html'),'utf8');assert.match(admin,/id="portal-app" hidden/);assert.match(admin,/href="\.\/admin.css"/);assert.match(admin,/src="\.\/assets\/icon-192.png"/);
 const boot=await readFile(join(dist,'page-bootstrap.js'),'utf8');assert.match(boot,/location.protocol !== 'file:'/);assert.match(boot,/app.hidden = true/);
 }finally{await rm(dist,{recursive:true,force:true});}
});
