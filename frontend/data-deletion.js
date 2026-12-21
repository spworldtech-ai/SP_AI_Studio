const $=id=>document.getElementById(id);
const api=async(action,body)=>{
 const r=await fetch('/api/auth?action='+action,{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(15000),...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 if(!r.ok){const j=await r.json().catch(()=>({}));throw Error(j.error||'Request unavailable. Use the support email.');}return r.json();
};
const text=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e;};
const scopes={account:'Studio account',meta:'Facebook or Instagram data',media:'Media and content'};
async function refresh(){
 $('deletion-admin-status').textContent='Loading requests…';
 try{const {requests}=await api('deletion-admin');const list=$('deletion-queue');list.replaceChildren();
 for(const r of requests){const row=text('article','');row.className='deletion-record';row.append(text('strong',scopes[r.scope]||'Deletion request'),text('p',r.email+' · '+r.reference),text('p','Account reference: '+r.owner+' · '+new Date(r.created).toLocaleString()));
 const check=document.createElement('input');check.type='checkbox';const label=text('label','');label.className='confirm';label.append(check,text('span','I verified ownership, processed eligible data and notified the requester.'));const b=text('button','Remove processed request');b.type='button';b.disabled=true;check.onchange=()=>b.disabled=!check.checked;b.onclick=async()=>{b.disabled=true;try{await api('deletion-complete',{reference:r.reference,confirm:true});await refresh();}catch(e){$('deletion-admin-status').textContent=e.message;b.disabled=false;}};row.append(label,b);list.append(row);}
 $('deletion-admin-status').textContent=requests.length?`${requests.length} pending request(s) shown.`:'No pending requests.';
 }catch(e){$('deletion-admin-status').textContent=e.message;}
}
async function start(){try{const session=await api('session');$('deletion-session').textContent='Signed in. You can request deletion of your own data.';$('deletion-login').hidden=true;$('deletion-form').hidden=false;if(session.role==='admin'){$('deletion-admin').hidden=false;$('deletion-refresh').onclick=refresh;await refresh();}}catch{$('deletion-session').textContent='Sign in to submit online, or use the email instructions below.';}}
$('deletion-form').addEventListener('submit',async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;$('deletion-status').textContent='Submitting request…';try{const r=await api('deletion-request',{scope:$('deletion-scope').value,confirm:$('deletion-confirm').checked});$('deletion-status').textContent='Request received for manual review. Reference: '+r.reference+'. Keep this reference for email follow-up.';e.target.reset();}catch(e){$('deletion-status').textContent=e.message;}finally{button.disabled=false;}});
if(location.protocol==='https:'||location.protocol==='http:')start();
