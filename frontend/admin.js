import {mountRevenue} from './revenue-ui.js';
import {session,onProduction,setStatus,setGoogleLinks,revealApp,queryError} from './portal-session.js';
setGoogleLinks();let user;
try{user=await session();}catch(e){setStatus(e.message);}
if(user?.role==='admin'){
 revealApp();
 const workspace=await import('./workspace-status.js');workspace.initWorkspace();
 mountRevenue();
 document.getElementById('signout').onclick=async()=>{try{const r=await fetch('/api/auth?action=logout',{method:'POST'});if(!r.ok)throw Error();}catch{alert('Sign out failed. Please retry.');return;}localStorage.removeItem('sp-drafts');sessionStorage.removeItem('sp-video-operation');location.replace('/admin.html');};
 const load=src=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.body.append(s);});
 try{await import('./global-ui.js');await load('/client-http.js');await load('/app.js');await load('/legal-links.js');await import('./daily-ui.js');await import('./admin-commerce.js');const social=await import('./social-buttons.js');social.mountSocialButtons(document.getElementById('channels'));await social.manageSocial(document.getElementById('admin-connection-list'),document.getElementById('admin-connection-status'));const status=new URLSearchParams(location.search).get('connection');if(status){document.getElementById('configStatus').textContent='See social account status above.';location.hash='social';}}catch(e){document.getElementById('admin-commerce-status').textContent='Some dashboard modules could not load. Refresh to retry.';}
}else{
 document.getElementById('sp-global-anchor').removeAttribute('id');document.getElementById('guest-global-anchor').id='sp-global-anchor';
 if(user?.role==='user')setStatus('Your current Google account does not have administrator access. Choose the designated administrator account.');else if(queryError())setStatus(queryError());else if(!onProduction())setStatus('Local preview. Google login opens the deployed HTTPS portal.');else if(user===null)setStatus('Administrator authentication required.');
 await import('./global-ui.js');
}
