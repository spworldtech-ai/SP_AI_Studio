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
// One route per workspace view. Hashes remain shareable and browser history works.
export const workspaceRoutes={creator:{overview:'Overview',products:'Products & pricing',subscriptions:'Plans & free trial','revenue-dashboard':'Social media revenue',create:'Create project',connections:'Social accounts',wallet:'Wallet',jobs:'My projects',transactions:'Transaction history'},admin:{dashboard:'Admin overview','commercial-admin':'Products & users',create:'AI video studio',automation:'Jobs & publishing',social:'Social accounts',metrics:'Analytics','revenue-dashboard':'Social revenue',settings:'API management'}};
export function resolveWorkspaceRoute(hash,admin=false){const routes=workspaceRoutes[admin?'admin':'creator'];const key=String(hash||'').replace(/^#/,'');return Object.hasOwn(routes,key)?key:admin?'dashboard':'overview';}
export function initWorkspace(){
 const admin=document.body.classList.contains('admin-portal');const routes=workspaceRoutes[admin?'admin':'creator'];
 const links=[...document.querySelectorAll('#sidebar nav a[href^="#"],.creator-nav a[href^="#"],.bottom a[href^="#"]')];
 const panels=[...document.querySelectorAll('#portal-app [data-view]')];
 const menu=$('creator-menu');const creatorNav=$('creator-navigation');
 const closeMenu=()=>{creatorNav?.classList.remove('open');menu?.setAttribute('aria-expanded','false');};
 const sync=()=>{const route=resolveWorkspaceRoute(location.hash,admin);for(const panel of panels){panel.dataset.workspaceHidden=String(!panel.dataset.view.split(' ').includes(route));}for(const a of links){if(a.getAttribute('href')==='#'+route&&!a.dataset.topic)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}set('workspace-page-title',routes[route]);closeMenu();};
 const navigate=()=>{sync();window.scrollTo({top:0,behavior:'instant'});};
 addEventListener('hashchange',navigate);addEventListener('popstate',navigate);sync();
 // Handle anchor clicks before native anchor scrolling, without replacing the page.
 $('portal-app')?.addEventListener('click',event=>{const a=event.target.closest('a[href^="#"]');if(!a||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;const hash=a.getAttribute('href');if(!Object.hasOwn(routes,hash.slice(1)))return;event.preventDefault();if(location.hash!==hash)history.pushState(null,'',hash);navigate();});
 // Legal references open separately, so users keep their workspace and unsaved form.
 for(const a of document.querySelectorAll('#portal-app a[href="/terms.html"],#portal-app a[href="/privacy.html"],#portal-app a[href="/data-deletion"]')){a.target='_blank';a.rel='noopener noreferrer';}
 menu?.addEventListener('click',()=>{const open=creatorNav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
 $('workspace-refresh')?.addEventListener('click',()=>$('refreshJobs')?.click());
 const adminMenu=$('menu'),sidebar=$('sidebar');if(adminMenu&&sidebar){adminMenu.setAttribute('aria-controls','sidebar');const observer=new MutationObserver(()=>adminMenu.setAttribute('aria-expanded',String(sidebar.classList.contains('open'))));observer.observe(sidebar,{attributes:true,attributeFilter:['class']});adminMenu.setAttribute('aria-expanded','false');}
}
