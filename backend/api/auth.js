import {EMAIL,origin,authorized,validIdentity,sign,sessionCookie,setCookie,redirect,begin,finish,googleURL,jsonFetch,form} from '../lib/auth.js';
export default async function handler(req,res){res.setHeader('Cache-Control','no-store');const action=req.query?.action;try{
 if(action==='session'&&req.method==='GET')return authorized(req)?res.json({email:EMAIL}):res.status(401).json({error:'Sign-in required'});
 if(action==='logout'&&req.method==='POST'){if(!authorized(req))return res.status(401).json({error:'Unauthorized'});setCookie(res,sessionCookie,'',0);return res.json({ok:true});}
 if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
 const site=origin(),callback=site+'/api/oauth/google',client=process.env.GOOGLE_CLIENT_ID,secret=process.env.GOOGLE_CLIENT_SECRET;if(!client||!secret)throw Error('Google OAuth not configured');
 if(action==='start'){const {state,verifier}=begin(req,res,'login');return redirect(res,googleURL(client,callback,state,verifier,{login_hint:EMAIL}));}
 if(action==='callback'){const p=finish(req,res,'login');const token=await jsonFetch('https://oauth2.googleapis.com/token',{method:'POST',body:form({client_id:client,client_secret:secret,code:req.query.code,grant_type:'authorization_code',redirect_uri:callback,code_verifier:p.verifier})});const user=await jsonFetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+token.access_token}});if(!validIdentity(user)){setCookie(res,sessionCookie,'',0);return redirect(res,site+'/?error=denied');}setCookie(res,sessionCookie,sign({kind:'session',email:EMAIL,sub:user.sub,exp:Date.now()+8*3600000}),8*3600);return redirect(res,site+'/dashboard.html');}
 return res.status(404).json({error:'Not found'});
 }catch{return res.status(400).json({error:'Google sign-in failed. Check OAuth configuration or restart sign-in.'});}}
