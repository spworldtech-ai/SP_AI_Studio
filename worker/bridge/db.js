let promise;
export async function database(){
 if(!promise)promise=(async()=>{if(!process.env.MONGODB_URI)throw Error('MongoDB not configured');const {MongoClient,GridFSBucket}=await import('mongodb');const client=new MongoClient(process.env.MONGODB_URI,{maxPoolSize:5,serverSelectionTimeoutMS:8000});await client.connect();const db=client.db(process.env.MONGODB_DB||'sp_ai_studio');return {client,db,bucket:new GridFSBucket(db,{bucketName:'studio_worker_media'})};})().catch(e=>{promise=undefined;throw e;});
 return promise;
}
