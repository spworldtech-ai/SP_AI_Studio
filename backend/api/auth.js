import {deletionRequest} from '../lib/deletion.js';
import {EMAIL,origin,googleLoginCallback,googleLoginConfiguration,verifiedIdentity,userSession,sign,sessionCookie,setCookie,redirect,begin,finish,googleURL,jsonFetch,form} from '../lib/auth.js';

// Only fixed diagnostic codes and environment variable names are exposed. Never log
// provider response bodies, authorization codes, cookies or credentials.
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 const action=req.query?.action;
 let stage='request';
 let portal=req.query?.portal==='admin'?'admin':'creator';
 try{
  if(['deletion-request','deletion-admin','deletion-complete'].includes(action))return await deletionRequest(req,res);
  if(action==='session'&&req.method==='GET'){const user=userSession(req);return user?res.json({email:user.email,role:user.role}):res.status(401).json({error:'Sign-in required'});}
  if(action==='logout'&&req.method==='POST'){if(!userSession(req))return res.status(401).json({error:'Unauthorized'});setCookie(res,sessionCookie,'',0);return res.json({ok:true});}
  if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
  if(!['start','callback'].includes(action))return res.status(404).json({error:'Not found'});
  stage='configuration';
  const {site,callback,client,secret}=googleLoginConfiguration();
  if(action==='start'){
   stage='start';
   const {state,verifier}=begin(req,res,'login',portal);
   return redirect(res,googleURL(client,callback,state,verifier));
  }
  stage='state';
  const p=finish(req,res,'login');portal=p.portal==='admin'?'admin':'creator';
  stage='exchange';
  const token=await jsonFetch('https://oauth2.googleapis.com/token',{method:'POST',body:form({client_id:client,client_secret:secret,code:req.query.code,grant_type:'authorization_code',redirect_uri:callback,code_verifier:p.verifier})});
  if(typeof token.access_token!=='string'||!token.access_token)throw Error('Missing provider token');
  stage='identity';
  const user=await jsonFetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+token.access_token}});
  if(!verifiedIdentity(user)){setCookie(res,sessionCookie,'',0);return redirect(res,site+(portal==='admin'?'/admin.html?error=denied':'/login.html?error=denied'));}
  if(portal==='admin'&&user.email.toLowerCase()!==EMAIL){setCookie(res,sessionCookie,'',0);return redirect(res,site+'/admin.html?error=admin-denied');}
  setCookie(res,sessionCookie,sign({kind:'session',email:user.email.toLowerCase(),sub:user.sub,exp:Date.now()+8*3600000}),8*3600);
  return redirect(res,site+(user.email.toLowerCase()===EMAIL?'/admin.html':'/dashboard.html'));
 }catch(e){
  const config=stage==='configuration';
  const code=config?'oauth-config':stage==='state'?'oauth-state':stage==='exchange'?'oauth-exchange':stage==='identity'?'oauth-identity':'oauth-failed';
  const issues=config&&Array.isArray(e?.issues)?e.issues:[];
  console.warn('[google-auth]',code,...issues);
  const message=config?'Google sign-in configuration is incomplete. Check the backend production environment variables.':stage==='state'?'Google sign-in expired or the authorization state was invalid. Start again.':stage==='exchange'?'Google rejected the token exchange. Check the OAuth client and registered redirect URI.':'Google sign-in failed. Restart sign-in.';
  // Browser navigations return to the portal, while CLI/API callers get diagnostics.
  if(action==='start'||action==='callback'){
   if(String(req.headers?.accept||'').includes('text/html')){
    try{const target=new URL(portal==='admin'?'/admin.html':'/login.html',origin());target.searchParams.set('error',code);return redirect(res,target.href);}catch{/* no trusted frontend origin */}
   }
  }
  return res.status(config?503:400).json({error:message,code,...(issues.length?{configuration:issues}:{})});
 }
}
