import {createReadStream,createWriteStream,existsSync,renameSync,unlinkSync} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {join} from 'node:path';
import {database} from './db.js';
const fileName=(id)=>id;
let names=new Set();
export async function initMedia(){if(process.env.WORKER_CLOUD!=='true')return;const {db}=await database();names=new Set((await db.collection('studio_worker_media.files').find({},{projection:{filename:1}}).toArray()).map(x=>x.filename));}
export function hasMedia(dir,id){return existsSync(join(dir,id))||(process.env.WORKER_CLOUD==='true'&&names.has(id));}
export async function saveMedia(dir,id){if(process.env.WORKER_CLOUD!=='true')return;const {bucket,db}=await database();const previous=await db.collection('studio_worker_media.files').find({filename:fileName(id)}).project({_id:1}).toArray();await pipeline(createReadStream(join(dir,id)),bucket.openUploadStream(fileName(id),{metadata:{contentType:id.endsWith('.png')?'image/png':id.endsWith('.mp3')?'audio/mpeg':'video/mp4'}}));names.add(id);for(const f of previous)await bucket.delete(f._id).catch(()=>{});}
export async function restoreMedia(dir,id){if(existsSync(join(dir,id)))return;if(process.env.WORKER_CLOUD!=='true')throw Error('Media missing');const {bucket}=await database();const tmp=join(dir,id+'.partial');try{await pipeline(bucket.openDownloadStreamByName(fileName(id)),createWriteStream(tmp));renameSync(tmp,join(dir,id));}catch(e){try{unlinkSync(tmp);}catch{}throw e;}}
