import {createHmac,timingSafeEqual,createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
const equal=(a,b)=>{const x=Buffer.from(a||''),y=Buffer.from(b||'');return x.length===y.length&&timingSafeEqual(x,y);};
export const authorized=(header,token=process.env.WORKER_TOKEN)=>Boolean(token&&token.length>=32&&equal(header,'Bearer '+token));
export function validPreview(id,exp,sig,max,token=process.env.WORKER_TOKEN,now=Math.floor(Date.now()/1000)){return Boolean(token&&Number.isSafeInteger(exp)&&exp>=now&&exp<=now+max&&/^[a-f0-9]{64}$/.test(sig||'')&&equal(sig,createHmac('sha256',token).update(`${id}:${exp}`).digest('hex')));}
const key=()=>{if(!process.env.WORKER_TOKEN||process.env.WORKER_TOKEN.length<32)throw Error('Worker token missing');return createHash('sha256').update('studio-bridge:'+process.env.WORKER_TOKEN).digest();};
export function seal(data){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key(),iv);const encrypted=Buffer.concat([c.update(JSON.stringify(data)),c.final()]);return {iv:iv.toString('base64'),tag:c.getAuthTag().toString('base64'),data:encrypted.toString('base64')};}
export function unseal(value){const d=createDecipheriv('aes-256-gcm',key(),Buffer.from(value.iv,'base64'));d.setAuthTag(Buffer.from(value.tag,'base64'));return JSON.parse(Buffer.concat([d.update(Buffer.from(value.data,'base64')),d.final()]).toString());}
export function allowed(method,path){return (method==='GET'&&['/health','/jobs','/revenue'].includes(path))||(method==='POST'&&['/jobs','/approve','/connections'].includes(path));}
