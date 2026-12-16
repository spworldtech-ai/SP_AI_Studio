import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mongoJobStore,fileJobStore,openStorage} from '../worker/storage.js';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const job={id:'2026-12-16-01',state:'queued',posts:{}};
test('MongoDB adapter inserts unique records, persists approval and loads across instances (mock collection)',async()=>{
 const docs=new Map();const collection={find:()=>({sort:()=>({toArray:async()=>structuredClone([...docs.values()])})}),async bulkWrite(ops){let upsertedCount=0;for(const {updateOne:o} of ops){assert.equal(o.upsert,true);if(!docs.has(o.filter._id)){docs.set(o.filter._id,structuredClone(o.update.$setOnInsert));upsertedCount++;}}return {upsertedCount};},async replaceOne(q,d){if(!docs.has(q._id))return {matchedCount:0};docs.set(q._id,structuredClone(d));return {matchedCount:1};}};
 const a=mongoJobStore(collection);assert.equal(await a.insert([job]),1);assert.equal(await a.insert([job]),0);const updated={...job,state:'submission-complete',posts:{youtube:{status:'submitted',id:'test'}}};await a.save(updated);const b=mongoJobStore(collection);assert.deepEqual(await b.load(),[updated]);assert.equal(await b.insert([job]),0);assert.deepEqual(await b.load(),[updated]);await assert.rejects(b.save({...job,id:'2026-12-16-02'}));
});
test('local disk store survives reopening; migration inserts never overwrite existing jobs',async()=>{const dir=await mkdtemp(join(tmpdir(),'studio-store-'));try{const a=fileJobStore(dir);await a.insert([job]);await a.save({...job,state:'review'});const b=fileJobStore(dir);assert.equal(await b.insert([job]),0);assert.equal((await b.load())[0].state,'review');}finally{await rm(dir,{recursive:true,force:true});}});
test('production defaults to MongoDB and rejects missing URI and file fallback',async()=>{await assert.rejects(openStorage({},'.'),/MONGODB_URI/);await assert.rejects(openStorage({STORAGE_MODE:'file',NODE_ENV:'production'},'.'),/not allowed/);await assert.rejects(openStorage({STORAGE_MODE:'wrong'},'.'),/Invalid STORAGE_MODE/);});
