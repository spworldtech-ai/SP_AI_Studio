import {createHmac,randomBytes,timingSafeEqual,createHash} from 'node:crypto';
export const EMAIL='spworldtechtechnology@gmail.com';
if(process.env.AUTHORIZED_EMAIL&&process.env.AUTHORIZED_EMAIL.toLowerCase()!==EMAIL)throw Error('AUTHORIZED_EMAIL must match the fixed dashboard allowlist');
export const random=()=>randomBytes(32).toString('base64url');
export const challenge=v=>createHash('sha256').update(v).digest('base64url');
function secret(){const s=process.env.SESSION_SECRET;if(!s||s.length<32)throw Error('SESSION_SECRET must contain at least 32 characters');return s;}
export function origin(){const u=new URL(process.env.FRONTEND_URL);if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('FRONTEND_URL must be the production HTTPS origin');return u.origin;}
export function googleLoginCallback(){const expected=origin()+'/api/oauth/google';if(process.env.GOOGLE_REDIRECT_URI&&process.env.GOOGLE_REDIRECT_URI!==expected)throw Error('GOOGLE_REDIRECT_URI must equal '+expected);return expected;}
export function sign(payload){const data=Buffer.from(JSON.stringify(payload)).toString('base64url');return data+'.'+createHmac('sha256',secret()).update(data).digest('base64url');}
export function verify(value,kind){try{const [data,sig,extra]=String(value||'').split('.');if(extra!==undefined||!data||!sig)return null;const expected=createHmac('sha256',secret()).update(data).digest('base64url');if(sig.length!==expected.length||!timingSafeEqual(Buffer.from(sig),Buffer.from(expected)))return null;const p=JSON.parse(Buffer.from(data,'base64url'));return p.kind===kind&&Number.isSafeInteger(p.exp)&&p.exp>Date.now()?p:null;}catch{return null;}}
export function cookie(req,name){return String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1)||'';}
export const sessionCookie='__Host-sp_session';export const stateCookie='__Host-sp_oauth';
export function setCookie(res,name,value,maxAge){const old=res.getHeader?.('Set-Cookie');res.setHeader('Set-Cookie',[...(Array.isArray(old)?old:old?[old]:[]),`${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`]);}
export function verifiedIdentity(user){return user?.email_verified===true&&typeof user.sub==='string'&&user.sub.length>0&&typeof user.email==='string'&&/^[^@\s]+@[^@\s]+$/.test(user.email);}
export function userSession(req){const p=verify(cookie(req,sessionCookie),'session');if(!p||!p.sub||typeof p.email!=='string')return null;if(!['GET','HEAD'].includes(req.method)){try{if(req.headers.origin!==origin())return null;}catch{return null;}}return {...p,role:p.email===EMAIL?'admin':'user'};}
export function validIdentity(user){return user?.email_verified===true&&typeof user.sub==='string'&&user.sub.length>0&&user.email?.toLowerCase()===EMAIL;}
export function authorized(req){const p=verify(cookie(req,sessionCookie),'session');if(!p||p.email!==EMAIL||!p.sub)return false;if(!['GET','HEAD'].includes(req.method)){try{if(req.headers.origin!==origin())return false;}catch{return false;}}return true;}
export function redirect(res,url){res.statusCode=303;res.setHeader('Location',url);res.end();}
export async function jsonFetch(url,options={}){const r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Provider request failed: '+r.status);const j=await r.json();if(j.error)throw Error('Provider authorization rejected');return j;}
export const form=values=>new URLSearchParams(values);
export function googleURL(client,redirectUri,state,verifier,extra={}){const u=new URL('https://accounts.google.com/o/oauth2/v2/auth');u.search=form({client_id:client,redirect_uri:redirectUri,response_type:'code',scope:'openid email',state,code_challenge:challenge(verifier),code_challenge_method:'S256',prompt:'select_account',...extra});return u.href;}
export function begin(req,res,provider,portal,owner){const state=random(),verifier=random();setCookie(res,stateCookie,sign({kind:'state',provider,state,verifier,...(portal?{portal}:{}),...(owner?{owner}:{}),exp:Date.now()+600000}),600);return {state,verifier};}
export function finish(req,res,provider){const p=verify(cookie(req,stateCookie),'state');setCookie(res,stateCookie,'',0);if(!p||p.provider!==provider||typeof req.query.state!=='string'||p.state!==req.query.state||typeof req.query.code!=='string')throw Error('Invalid authorization state');return p;}
