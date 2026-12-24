/* Keeps the site on your device, so that it opens at once and works without the internet. Real towns still need the map services. */
const V = 'open-hours-{{print}}', FILES = ['./', 'style.css', 'data.js', 'places.js', 'app.js', 'world3d.js', 'more.js', 'img/earth-s.webp', 'img/clouds-s.webp', 'img/poster.webp', 'fonts/barlow-400.woff2', 'fonts/barlow-500.woff2', 'fonts/barlow-600.woff2', 'fonts/barlow-c500.woff2', 'icons/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('open-hours-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location.href).pathname)) return;
  // the page itself: newest first, the kept one when there is no connection. Everything else: the kept one first
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(q => { if (q.ok && /\/(index\.html)?$/.test(u.pathname)) { const c = q.clone(); caches.open(V).then(k => k.put('./', c)); } return q; }).catch(() => caches.match('./', { cacheName: V }))); return; }
  e.respondWith(caches.match(r, { cacheName: V, ignoreSearch: true }).then(k => k || fetch(r).then(q => { if (q.ok && q.status === 200) { const c = q.clone(); caches.open(V).then(o => o.put(r, c)); } return q; })));
});
