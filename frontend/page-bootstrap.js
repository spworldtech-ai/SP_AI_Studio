/* Public shell bootstrap. Direct file previews never load private modules or call APIs. */
(function () {
  const script = document.currentScript;
  const modules = (script.dataset.modules || '').split(/\s+/).filter(Boolean);
  if (location.protocol !== 'file:') {
    // Keep native ES modules and their normal same-origin production behavior.
    for (const name of modules) {
      const tag = document.createElement('script');
      tag.type = 'module';
      tag.src = new URL(name, script.src).href;
      tag.onerror = () => {
        const status = document.getElementById('portal-status');
        if (status) status.textContent = 'Page scripts could not load. Refresh the page or check the server.';
      };
      document.body.append(tag);
    }
    return;
  }
  const production = 'https://aistudio.spworldtech.com';
  for (const a of document.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    if (href.startsWith('/api/')) a.href = production + href;
    else if (href === '/') a.href = './index.html';
    else if (/^\/[\w-]+\.html(?:[?#].*)?$/.test(href)) a.href = '.' + href;
  }
  const status = document.getElementById('portal-status');
  if (status) status.textContent = 'Offline design preview. Google sign-in opens the secure deployed website.';
  const app = document.getElementById('portal-app');
  if (app) app.hidden = true;
  const guest = document.getElementById('portal-access');
  if (guest) guest.hidden = false;
  const anchor = document.getElementById('guest-global-anchor') || document.getElementById('sp-global-anchor');
  const header = document.querySelector('header');
  if (!modules.some(m => ['admin.js','user-dashboard.js','global-ui.js'].includes(m))) return;
  const bar = document.createElement('section');
  bar.className = 'sp-global';
  bar.setAttribute('aria-label','Offline global preferences preview');
  bar.innerHTML = '<div class="sp-clock"><span class="sp-flag">NG</span><div><span>Nigeria time</span><strong></strong><span class="preview-date"></span></div></div><label>Language<select disabled><option>English</option></select></label><label>Currency<select disabled><option>USD — US Dollar</option></select></label><p class="sp-note">Offline preview · Translation and exchange rates require the deployed API.</p>';
  if (anchor) anchor.replaceWith(bar); else if (header) header.after(bar); else document.body.prepend(bar);
  function tick() {
    const now = new Date();
    bar.querySelector('strong').textContent = new Intl.DateTimeFormat('en-NG',{timeZone:'Africa/Lagos',timeStyle:'medium',hour12:true}).format(now);
    bar.querySelector('.preview-date').textContent = new Intl.DateTimeFormat('en-NG',{timeZone:'Africa/Lagos',dateStyle:'full'}).format(now);
  }
  tick(); setInterval(tick,1000);
})();
