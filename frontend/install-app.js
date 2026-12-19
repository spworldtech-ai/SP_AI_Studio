/* Native browser installation. No account access or payment changes. */
(function () {
  'use strict';
  let pending = null;
  let installedThisPage = false;
  const standalone = window.matchMedia('(display-mode: standalone)');
  const installed = () => installedThisPage || standalone.matches || navigator.standalone === true;
  function update() {
    document.querySelectorAll('[data-sp-install]').forEach(button => {
      button.hidden = installed();
    });
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    pending = event;
    update();
  });
  window.addEventListener('appinstalled', () => {
    installedThisPage = true;
    pending = null;
    document.querySelectorAll('[data-sp-install]').forEach(button => { button.hidden = true; });
  });
  standalone.addEventListener?.('change', update);
  function instructions() {
    const file = location.protocol === 'file:';
    const dialog = document.createElement('dialog');
    dialog.className = 'sp-install-dialog';
    dialog.setAttribute('aria-labelledby', 'sp-install-title');
    const heading = document.createElement('h2'); heading.id = 'sp-install-title'; heading.textContent = 'Install SP WorldTech AI Studio';
    const text = document.createElement('p');
    text.textContent = file ? 'Direct file previews cannot be installed. Open the secure website in Chrome or Edge first.' : 'Use the install icon at the right of your browser address bar, if available. In Chrome, open the three-dot menu and look for Install page as app or Cast, save and share. In Edge, open the three-dot menu, then Apps and Install this site as an app. Browser menu names may vary.';
    dialog.append(heading, text);
    if (file) { const a = document.createElement('a'); a.href = 'https://aistudio.spworldtech.com/'; a.textContent = 'Open official website'; dialog.append(a); }
    const close = document.createElement('button'); close.type = 'button'; close.className = 'sp-install'; close.textContent = 'Close'; close.addEventListener('click', () => dialog.close()); dialog.append(close);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog); dialog.showModal(); close.focus();
  }
  document.addEventListener('click', async event => {
    if (!event.target.closest('[data-sp-install]')) return;
    if (installed()) { update(); return; }
    if (!pending) { instructions(); return; }
    const prompt = pending; pending = null;
    try { await prompt.prompt(); await prompt.userChoice; } catch { instructions(); }
  });
  update();
  if (window.isSecureContext && /^(https?:)$/.test(location.protocol) && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js', {scope:'./', updateViaCache:'none'}).catch(() => { /* Browser installation can still be available without a worker. */ });
  }
})();
