import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile,mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import callback from '../api/oauth/social.js';
import {sign,sessionCookie} from '../lib/auth.js';
import {build} from '../../frontend/scripts/build.js';
const read = async p => JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
const response=()=>({headers:{},setHeader(k,v){this.headers[k]=v},getHeader(k){return this.headers[k]},status(n){this.statusCode=n;return this},json(j){this.body=j;return this},end(){}});
test('Vercel backend fits 12-function limit, uses isolated static output and keeps all callback URLs',async()=>{
 const files=(await readdir(new URL('../api/',import.meta.url),{recursive:true})).filter(f=>/\.(?:js|mjs|cjs|ts)$/.test(f));
 assert.equal(files.length,12);
 for(const route of ['auth.js','commerce.js','config.js','connect.js','daily.js','dashboard.js','generate.js','jobs.js','localization.js','studio.js','oauth/google.js','oauth/social.js'])assert.ok(files.some(f=>f.split(String.fromCharCode(92)).join("/")===route),route);
 const b=await read('../vercel.json');assert.equal(b.framework,null);assert.equal(b.buildCommand,'');assert.equal(b.outputDirectory,'public');assert.deepEqual((await readdir(new URL('../public/',import.meta.url))).sort(),['health.json','index.html']);
 assert.equal(b.crons.length,1);assert.equal(b.crons[0].path,'/api/daily');
 for(const p of ['meta','tiktok','youtube'])assert.deepEqual(b.rewrites.find(r=>r.source==='/api/oauth/'+p),{source:'/api/oauth/'+p,destination:'/api/oauth/social?spProvider='+p});
 const root=await read('../../vercel.json');assert.ok(!root.crons);assert.equal(root.buildCommand,'npm run build');
});
test('shared OAuth entry rejects invalid, anonymous and incomplete creator callbacks',async()=>{
 process.env.SESSION_SECRET='mock-secret-at-least-thirty-two-characters';
 const cookie=sessionCookie+'='+sign({kind:'session',email:'creator@example.com',sub:'mock',exp:Date.now()+60000});
 for(const [method,spProvider,headers,status] of [['POST','meta',{},400],['GET','unknown',{},400],['GET',['meta','youtube'],{},400],['GET','meta',{},401],['GET','youtube',{cookie},400]]){
  const res=response();await callback({method,headers,query:{spProvider}},res);assert.equal(res.statusCode,status);assert.equal(res.headers['Cache-Control'],'no-store');
 }
});
test('Vercel frontend build validates committed API proxy without mutating deployment config',async()=>{
 const oldV=process.env.VERCEL,oldB=process.env.BACKEND_URL;
 const configURL=new URL('../../frontend/vercel.json',import.meta.url);const before=await readFile(configURL,'utf8');const c=JSON.parse(before);
 assert.equal(c.outputDirectory,'dist');assert.equal(c.buildCommand,'npm run build');assert.equal(c.rewrites.find(r=>r.source==='/api/:path*').destination,'https://api.aistudio.spworldtech.com/api/:path*');
 const dir=await mkdtemp(join(tmpdir(),'sp-vercel-'));
 try {process.env.VERCEL='1';process.env.BACKEND_URL='https://api.aistudio.spworldtech.com';await build(dir);assert.ok((await readdir(dir)).includes('admin.html'));assert.equal(await readFile(configURL,'utf8'),before);process.env.BACKEND_URL='https://wrong.example';await assert.rejects(build(dir),/differs from the committed/);}
 finally{if(oldV===undefined)delete process.env.VERCEL;else process.env.VERCEL=oldV;if(oldB===undefined)delete process.env.BACKEND_URL;else process.env.BACKEND_URL=oldB;await rm(dir,{recursive:true,force:true});}
});
