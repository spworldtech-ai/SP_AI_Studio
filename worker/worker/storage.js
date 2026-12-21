import {existsSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';

const clone = value => JSON.parse(JSON.stringify(value));
function validate(job) {
  if (!job || !/^\d{4}-\d{2}-\d{2}-\d{2,13}$/.test(job.id)) throw Error('Invalid job ID');
}
export function mongoJobStore(collection, ping = async()=>{}, close = async()=>{}) {
  const document = job => {validate(job);return {...clone(job),_id:job.id};};
  return {
    mode:'mongodb', ping, close,
    async load(){return (await collection.find({}).sort({_id:1}).toArray()).map(({_id,...job})=>job);},
    async insert(jobs){if(!jobs.length)return 0;const result=await collection.bulkWrite(jobs.map(job=>({updateOne:{filter:{_id:job.id},update:{$setOnInsert:document(job)},upsert:true}})),{ordered:true});return result.upsertedCount;},
    async save(job){const result=await collection.replaceOne({_id:job.id},document(job));if(result.matchedCount!==1)throw Error('Job record missing');}
  };
}
export function fileJobStore(dir){
  const file=join(dir,'jobs.json');
  const load=()=>existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[];
  const save=jobs=>{writeFileSync(file+'.tmp',JSON.stringify(jobs,null,2),{mode:0o600});renameSync(file+'.tmp',file);};
  return {mode:'file',ping:async()=>{},close:async()=>{},load:async()=>load(),async insert(jobs){const all=load();let added=0;for(const j of jobs){validate(j);if(!all.some(x=>x.id===j.id)){all.push(clone(j));added++;}}save(all);return added;},async save(job){validate(job);const all=load();const i=all.findIndex(x=>x.id===job.id);if(i<0)throw Error('Job record missing');all[i]=clone(job);save(all);}};
}
export async function openStorage(env=process.env,dir){
  // Explicit local-development mode only; never silently fall back after an Atlas error.
  const mode=env.STORAGE_MODE||'mongodb';
  if(mode==='file'){if(env.NODE_ENV==='production')throw Error('File mode is not allowed in production');return fileJobStore(dir);}
  if(mode!=='mongodb')throw Error('Invalid STORAGE_MODE');
  if(!env.MONGODB_URI||!/^mongodb(?:\+srv)?:\/\//.test(env.MONGODB_URI))throw Error('MONGODB_URI is required');
  const name=env.MONGODB_DB||'sp_ai_studio';if(!/^[a-zA-Z0-9_-]{1,63}$/.test(name))throw Error('Invalid MONGODB_DB');
  const {MongoClient,ServerApiVersion}=await import('mongodb');
  const client=new MongoClient(env.MONGODB_URI,{serverApi:{version:ServerApiVersion.v1},serverSelectionTimeoutMS:8000,connectTimeoutMS:8000,socketTimeoutMS:15000,maxPoolSize:5,writeConcern:{w:'majority'}});
  try{await client.connect();const db=client.db(name);const ping=()=>db.command({ping:1});await ping();const collection=db.collection('video_jobs');await collection.createIndex({state:1});const store=mongoJobStore(collection,ping,()=>client.close());store.connections=db.collection('social_connections');store.db=db;store.client=client;
    if(env.MIGRATE_LEGACY_JOBS==='true'){const local=await fileJobStore(dir).load();await store.insert(local);}
    return store;
  }catch(e){await client.close().catch(()=>{});throw e;}
}
