import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { initEnv } from '../scripts/init-env.js';
const read = name => readFile(new URL('../'+name,import.meta.url),'utf8');
test('matching templates contain blank credentials and safe automation defaults',async()=>{
 const sample=await read('backend/.env.sample');
 // Compare schema, not private local values: tests also work on configured installs.
 const keys=text=>[...text.matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map(m=>m[1]);
 assert.equal(new Set(keys(sample)).size,keys(sample).length);
 for(const key of ['GEMINI_API_KEY','MONGODB_URI','FACEBOOK_PAGE_ACCESS_TOKEN','INSTAGRAM_ACCESS_TOKEN','YOUTUBE_REFRESH_TOKEN','TIKTOK_REFRESH_TOKEN','WORKER_TOKEN'])assert.match(sample,new RegExp('^'+key+'=$','m'));
 for(const key of ['AUTO_GENERATE','AUTO_PUBLISH','WORKER_GENERATE'])assert.match(sample,new RegExp('^'+key+'=false$','m'));
 assert.doesNotMatch(sample,/AYRSHARE|TWITTER|X_CLIENT/);
 for(const name of ['.gitignore','.vercelignore','.dockerignore']){const content=await read(name);assert.match(content,/^\.env$/m);assert.match(content,/^\.env\.\*$/m);}
});
test('environment initializer never overwrites existing settings',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'studio-env-'));
 try{
  const sample=await read('backend/.env.sample');await writeFile(join(dir,'.env.sample'),sample);
  assert.equal(await initEnv(dir),true);assert.equal(await readFile(join(dir,'.env'),'utf8'),sample);
  const existing='GEMINI_API_KEY=test-only\nCUSTOM_SETTING=keep\n';await writeFile(join(dir,'.env'),existing);
  assert.equal(await initEnv(dir),false);assert.equal(await readFile(join(dir,'.env'),'utf8'),existing);
 }finally{await rm(dir,{recursive:true,force:true});}
});
