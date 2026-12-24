/* Starts the app and brings in the rest of it: "more" when the page is idle or when somebody asks for it, "film" when a film is played. */
(function () {
  'use strict';
  const A = window.OHA, got = {}, G = window.OH_GROUPS || {}, late = A.late = A.late || [];
  const file = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(src)); }; document.head.appendChild(s); });
  A.load = g => got[g] || (got[g] = (window.OH_ALL ? Promise.resolve() : Promise.all((G[g] || []).map(file))).then(() => { if (g === 'more' && !A.more) { A.more = true; for (const f of late) f(); } }, e => { delete got[g]; throw e; }));
  if (window.OH_ALL) { A.more = true; }
  const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 600);
  const ask = document.getElementById('ask'); if (ask) ask.addEventListener('submit', e => { if (A.more) return; e.preventDefault(); A.load('more').then(() => ask.requestSubmit()); });
  A.boot = () => {
    if (A.more) for (const f of late) f(); A.start(); document.body.classList.add('ready');
    if (window.OH_Q) { document.body.classList.remove('wait'); document.getElementById('hiF').requestSubmit(); } const go = () => A.load('more').then(() => { setTimeout(() => A.mind && A.mind.start(), 1500); if (A.view === 'core' && A.hud) A.hud(true); }, () => setTimeout(go, 8000));
    const st = A.stage, wait = st && st.earth ? st.earth.loading : Promise.resolve(); Promise.race([wait, new Promise(r => setTimeout(r, 4000))]).then(() => { document.body.classList.add('lit'); if (A.look) A.look(60); idle(go); });
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude/.test(location.host) && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => { /* works without it */ });
  };
})();
