import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {scheduledDate} from '../worker/schedule.js';
const flags=['AUTO_GENERATE','AUTO_PUBLISH','WORKER_GENERATE','WORKER_DAILY_SCHEDULE','PERSONAL_GENERATE'];
const file=p=>new URL(p,import.meta.url);
const read=p=>parseEnv(readFileSync(file(p),'utf8'));
test('backend and GPU worker production templates have all automation enabled; private configs agree when present',()=>{
 for(const path of ['../.env.sample','../../worker/.env.sample','../.env','../../worker/.env']){
  if(!existsSync(file(path))){assert.ok(path.endsWith('/.env'));continue;}
  const e=read(path);for(const k of flags)assert.equal(e[k],'true',`${path}: ${k}`);
  assert.equal(e.DAILY_VIDEO_TARGET,'50');assert.equal(e.VIDEO_AI_PROVIDER,'local');assert.equal(e.VIDEO_AI_ALLOW_PAID,'false');
 }
});
test('worker schedules at configured UTC hour with authorized account; does not schedule without one',()=>{
 const e=read('../../worker/.env.sample');const before=new Date('2026-12-28T07:59:00Z'),after=new Date('2026-12-28T08:00:00Z');
 assert.equal(scheduledDate(before,e,{youtube:true}),null);assert.equal(scheduledDate(after,e,{}),null);assert.equal(scheduledDate(after,e,{youtube:true}),'2026-12-28');
});
test('GPU Compose loads worker env and does not override automation flags',()=>{
 const s=readFileSync(file('../../compose.gpu.yaml'),'utf8');assert.match(s,/env_file: worker\/\.env/);for(const k of flags)assert.doesNotMatch(s,new RegExp('^\\s*'+k+'\\s*:','m'));
 assert.equal(read('../../worker/.env.sample').LOCAL_REQUIRE_SMOKE,'true');
});
