// Only permit plain HTTP for loopback during local development.
export function workerEndpoint(value,path,env=process.env){
 const u=new URL(value);
 const local=env.VERCEL_ENV==='development'||(!env.VERCEL_ENV&&env.NODE_ENV!=='production');
 const loopback=['localhost','127.0.0.1','[::1]'].includes(u.hostname);
 if(u.username||u.password||u.search||u.hash||!(u.protocol==='https:'||(local&&loopback&&u.protocol==='http:')))throw Error('Worker must use HTTPS in deployment; local HTTP is permitted only on loopback.');
 u.pathname=u.pathname.replace(/\/+$/,'').replace(/\/(jobs|health|approve)$/,'')+path;
 return u;
}
