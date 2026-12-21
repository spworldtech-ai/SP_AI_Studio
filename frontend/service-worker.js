/* Network-only worker: never cache API data, private HTML, credentials or media. */
self.addEventListener('install', event => { event.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', event => { event.waitUntil(self.clients.claim()); });
const publicPages = new Set(['/', '/index.html', '/login.html', '/register.html', '/terms', '/terms.html', '/privacy', '/privacy.html', '/data-deletion', '/data-deletion.html']);
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate' || url.origin !== self.location.origin || !publicPages.has(url.pathname) || url.search) return;
  event.respondWith(fetch(event.request, {cache:'no-store'}).catch(() => new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SP WorldTech AI Studio — Offline</title><body style="margin:0;background:#071322;color:#eef6ff;font:16px system-ui;padding:32px"><h1>You are offline</h1><p>Connect to the internet and reopen SP WorldTech AI Studio. Sign-in, video generation, and account services require a connection.</p><a style="color:#8edfff" href="/">Try again</a></body></html>', {status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
