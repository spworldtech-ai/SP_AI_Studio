export const production='https://aistudio.spworldtech.com';
export const onProduction=()=>location.origin===production;
export const portalURL=path=>onProduction()?path:production+path;
export async function session(){if(!onProduction())return null;try{const r=await fetch('/api/auth?action=session',{cache:'no-store',signal:AbortSignal.timeout(10000)});if(r.status===401)return null;if(!r.ok)throw Error();const s=await r.json();if(!['admin','user'].includes(s.role))throw Error();return s;}catch{throw Error('Cannot verify your session. Check your connection and retry.');}}
export function setStatus(message){const e=document.getElementById('portal-status');if(e)e.textContent=message;}
export function setGoogleLinks(){for(const a of document.querySelectorAll('a[href^="/api/auth?action=start"]'))a.href=portalURL(a.getAttribute('href'));}
export function revealApp(){document.getElementById('portal-access').hidden=true;document.getElementById('portal-app').hidden=false;}
export function queryError(){const error=new URLSearchParams(location.search).get('error');return error==='oauth-config'?'Google sign-in is not configured on the server. Contact the administrator.':error==='oauth-state'?'Your sign-in session expired. Please try again.':error==='oauth-exchange'?'Google authorization could not be completed. Try again or contact the administrator.':error==='oauth-identity'||error==='oauth-failed'?'Google sign-in failed. Please try again.':error==='admin-denied'?'This Google account is not authorized for administration. Choose the designated administrator account.':error==='denied'?'Google account verification failed. Try again.':error==='login'?'Sign in to open your workspace.':'';}

// Keep protected pages closed on a missing/expired session. No homepage fallback.
export function showCreatorGate(message){document.getElementById('portal-app').hidden=true;document.getElementById('portal-access').hidden=false;setStatus(message);const link=document.querySelector('#portal-access .portal-google');if(link)link.href=portalURL('/login.html');const retry=document.getElementById('portal-retry');if(retry)retry.onclick=()=>location.reload();}
