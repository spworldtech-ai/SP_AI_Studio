const $=id=>document.getElementById(id);
function set(id,text,state){const e=$(id);if(!e)return;e.textContent=text;if(state)e.dataset.state=state;}
function flag(id,value){set(id,value===true?'Enabled':value===false?'Disabled':'Not verified',value===true?'good':value===false?'warn':'unknown');}
export function updateAdminStatus(data){
 set('ws-worker',data?'Connected':'Unavailable',data?'good':'warn');
 set('ws-video',data?.videoReady===true?'Ready':data?.videoReady===false?'Not ready':'Not verified',data?.videoReady===true?'good':data?.videoReady===false?'warn':'unknown');
 flag('ws-generate',data?.generateEnabled);flag('ws-schedule',data?.scheduleEnabled);flag('ws-publish',data?.publishEnabled);
 set('ws-target',Number.isFinite(data?.dailyTarget)?String(data.dailyTarget):'—');
 const detail=!data?'Worker could not be reached. Check deployment and credentials.':data.videoReady===true?`Verified generation capability reported by worker · Provider: ${data.videoProvider||'not reported'} · Limit: ${data.videoMaxSeconds||'not reported'} seconds.`:data.videoIssue||'The deployed worker has not reported a ready video model.';
 set('ws-detail',detail);
}
export function updateCreatorStatus(state){
 const g=state?.generation;const trial=state?.products?.map(p=>p.trial).find(t=>t?.status==='active')||state?.products?.map(p=>p.trial).find(t=>t?.status==='available');
 set('ws-creator-video',g?.video?'Ready':g?.ready===true?'Not ready':'Unavailable',g?.video?'good':'warn');
 set('ws-creator-image',g?.videoImageInput?'Ready':'Unavailable',g?.videoImageInput?'good':'warn');
 const access=state?.role==='admin'?'Admin · no charge':trial?.status==='active'?'3-day trial active':state?.subscription?'Weekly plan active':trial?.status==='available'?'3-day trial available':'Payment required';
 set('ws-creator-trial',access,state?.role==='admin'||trial?.status==='active'||state?.subscription?'good':'unknown');
 set('ws-creator-duration',g?.video&&g.videoMaxSeconds?`${g.videoMaxSeconds} seconds`:'—');
 set('ws-creator-detail',g?.video?`Generation worker ready · ${g.videoProvider||'configured model'}. Availability can change with capacity.`:g?.videoIssue||g?.reason||'A verified AI video model is not available. No placeholder video will be generated.');
}
export function initWorkspace(){
 const links=[...document.querySelectorAll('#sidebar nav a[href^="#"],.creator-nav a[href^="#"]')];
 const sync=()=>{const hash=location.hash|| (document.body.classList.contains('admin-portal')?'#dashboard':'#overview');let matched=false;for(const a of links){const active=!matched&&a.getAttribute('href')===hash&&!a.dataset.topic; if(active){matched=true;a.setAttribute('aria-current','location');}else a.removeAttribute('aria-current');}};
 addEventListener('hashchange',sync);sync();
 $('workspace-refresh')?.addEventListener('click',()=>$('refreshJobs')?.click());
 const menu=$('menu');const sidebar=$('sidebar');if(menu&&sidebar){menu.setAttribute('aria-controls','sidebar');const observer=new MutationObserver(()=>menu.setAttribute('aria-expanded',String(sidebar.classList.contains('open'))));observer.observe(sidebar,{attributes:true,attributeFilter:['class']});menu.setAttribute('aria-expanded','false');}
}
