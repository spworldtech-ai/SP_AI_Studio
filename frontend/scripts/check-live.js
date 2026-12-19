// Read-only production route check; does not sign in or print OAuth credentials/state.
const site='https://aistudio.spworldtech.com';
const expected=site+'/api/oauth/google';
try {
 const request=path=>fetch(site+path,{redirect:'manual',signal:AbortSignal.timeout(15000)});
 const health=await request('/health.json'); if(!health.ok)throw Error('Frontend health HTTP '+health.status);
 const session=await request('/api/auth?action=session'); if(session.status!==401)throw Error('Expected unauthenticated API session HTTP 401; got '+session.status);
 const start=await request('/api/auth?action=start'); if(![302,303,307,308].includes(start.status))throw Error('OAuth start HTTP '+start.status);
 const location=start.headers.get('location'); if(!location)throw Error('OAuth redirect is missing');
 const u=new URL(location); if(u.origin!=='https://accounts.google.com')throw Error('Unexpected OAuth provider redirect');
 console.log('OAuth redirect URI:',u.searchParams.get('redirect_uri'));
 if(u.searchParams.get('redirect_uri')!==expected)throw Error('Set production backend FRONTEND_URL to '+site+' and redeploy');
 const cookie=start.headers.get('set-cookie')||''; if(!cookie.includes('__Host-sp_oauth=')||!cookie.includes('Secure')||!cookie.includes('HttpOnly'))throw Error('OAuth state cookie missing or insecure');
 const icon=await request('/assets/icon-192.png'); if(!icon.ok)throw Error('Logo HTTP '+icon.status);
 for(const p of ['/admin.html','/dashboard.html','/login.html','/register.html']){const page=await request(p);if(!page.ok)throw Error('Portal unavailable: '+p);} const guard=await request('/api/commerce?action=admin');if(guard.status!==401)throw Error('Anonymous admin API must reject access');
 console.log('Frontend, same-origin API rewrite, OAuth start, logo, and portal shells and admin API guard passed. Google Cloud redirect registration and actual login still require manual verification.');
} catch(e){console.error('Live check failed:',e.message);process.exitCode=1;}
