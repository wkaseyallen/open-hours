/* Keeps the site on your device, so that it opens at once and works without the internet. Real towns still need the map services.
   The version is part of the address of every script, so the page and its code always belong together, also in the minutes after an update. */
const P = '{{print}}', V = 'open-hours-' + P, HERE = new URL('./', location.href).pathname, v = f => f + '?v=' + P;
const FILES = ['./', ...['style.css', 'data.js', 'places.js', 'app.js', 'world3d.js', 'more.js'].map(v), 'img/earth-s.webp', 'img/clouds-s.webp', 'img/poster.webp', 'fonts/barlow-400.woff2', 'fonts/barlow-500.woff2', 'fonts/barlow-600.woff2', 'fonts/barlow-c500.woff2', 'icons/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('open-hours-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), f = u.pathname.slice(HERE.length); if (r.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(HERE)) return;
  // the page itself: newest first, the kept one when there is no connection
  if (r.mode === 'navigate') { if (f === '' || f === 'index.html') e.respondWith(fetch(r).then(q => q.ok ? q : Promise.reject(q)).catch(() => caches.match('./', { cacheName: V }).then(k => k || fetch(r)))); return; }
  // its own code, pictures and letters: the kept one first. Everything else goes straight to the net
  if (u.search !== '?v=' + P && !/^(img|fonts|icons)\/|^pack-/.test(f)) return;
  e.respondWith(caches.match(r, { cacheName: V }).then(k => k || fetch(r).then(q => { if (q.ok && q.status === 200) { const c = q.clone(); caches.open(V).then(o => o.put(r, c)); } return q; })));
});
