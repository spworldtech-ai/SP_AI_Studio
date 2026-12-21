import {openStorage} from './storage.js';
import {mkdirSync} from 'node:fs';
const dir=process.env.DATA_DIR||'./worker-data';
let store;
try{mkdirSync(dir,{recursive:true});store=await openStorage({...process.env,STORAGE_MODE:'mongodb',MIGRATE_LEGACY_JOBS:'false'},dir);await store.ping();console.log('MongoDB connected; video_jobs collection ready.');}catch{console.error('MongoDB check failed. Verify npm install, MONGODB_URI, database-user permissions and Atlas IP access list.');process.exitCode=1;}finally{await store?.close();}
