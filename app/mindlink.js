/* The mind: starts with the app and keeps going. One quiet worker by default, all of the machine's spare cores at full power. */
(function () {
  'use strict';
  const A = window.OHA, { S, E, D, $, esc, fx } = A, M = window.OpenMind, base = A.base, KEY = 'openhours.mind3', nm = id => id === 'WLD' ? 'the world' : A.nameOf(id), lev = id => E.LEVERS.find(l => l.id === id).name.toLowerCase(), pct = v => Math.round(v * 100) + '%';
  const cores = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1));
  const LOOP = `;let mind,cfg,core,recs,focus,known=null,go=false,rest=0,n=0,list,rnd=OpenHours.rng(Date.now()%2147483000+7),L0,seed;
    const start=id=>{const s=mind.begin(id,L0),k=known&&known[id];if(k&&!s.tries){mind.tip(id,k);known[id]=null}return s};const set=id=>{core.length=${base.length};if(recs[id])core.push(recs[id]);return id};
    const say=m=>postMessage(m);
    function boot(){mind=OpenMind.create(OpenHours,core,say,{seed,P:cfg.P,opt:cfg.opt,lock:cfg.lock,fence:cfg.fence});if(cfg.state)mind.load(cfg.state)}
    function turn(){if(!go)return;const t0=Date.now();n++;
      if(n%90===45&&cfg.lead){const c=[0,0].map(()=>list[Math.floor(rnd()*list.length)]);if(c.every(q=>!recs[q]&&q!=='WLD')){core.length=${base.length};mind.race(c,L0,14)}}
      else{const id=rnd()<.6?focus:list[Math.floor(rnd()*list.length)];set(id);const st=start(id);if(st.tries%120===119){st.tries++;mind.attack(st)}else mind.attempt(st,mind.genes);}
      if(n%12===0)postMessage({k:'pulse',tries:mind.tries,runs:mind.runs,version:mind.version,err:mind.err,arms:mind.arms});
      setTimeout(turn,rest?Math.max(20,(Date.now()-t0)*rest):0)}
    onmessage=e=>{const m=e.data;if(m.core){core=m.core;recs=m.recs;list=m.list}if(m.cfg){cfg=m.cfg;L0=m.L0;seed=m.seed;known=m.known;boot()}if(m.rec)recs[m.rec.id]=m.rec;if(m.focus)focus=m.focus;if(m.rest!=null)rest=m.rest;if(m.tip&&mind)mind.tip(m.tip.id,m.tip.x);if(m.save)postMessage({k:'state',s:mind.state()});if(m.go!=null){const was=go;go=m.go;if(go&&!was)turn()}}`;
  let W = [], state = null, on = true, full = false, saver = 0, wake = 0; const Q = A.mind = { tries: 0, version: 1, runs: 0, err: null, hist: [], log: [], best: {}, arms: null, fence: true, pts: [], focus, net, get on() { return on; }, get full() { return full; }, cores };
  const count = []; const strip = q => q && Object.assign({}, q, { S: {} });
  try { state = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* optional */ } const born = D.mind; if (!state || state.v !== 2) state = born ? JSON.parse(JSON.stringify(born)) : null;
  if (state) { Q.tries = state.tries; Q.version = state.version; Q.err = state.eNow; Q.hist = (state.err || []).slice(); Q.arms = state.arms; }
  let base0 = Q.tries; const sig = () => JSON.stringify([S.P, S.goal, S.keep, S.guard, Q.fence, S.plan === 'own' ? S.L : S.plan]); let was = null;
  function spawn(i) {
    const w = new Worker(URL.createObjectURL(new Blob([E.source + ';' + M.source + LOOP], { type: 'text/javascript' }))), subs = A.subs(), recs = {}; for (const c of subs) recs[c.id] = c;
    const big = base.filter(c => c.pop[0] > 20).map(c => c.id), list = ['WLD', 'WLD', 'WLD'].concat(big, A.ST.map(c => c.id)); w.onmessage = e => got(e.data, i);
    w.postMessage({ core: base, recs, list }); w.postMessage({ cfg: { P: S.P, opt: A.opts(), lock: { debt: S.L.debt || 0 }, fence: Q.fence, state: Q.keep ? state : strip(state), lead: i === 0 }, L0: Object.assign({}, S.L), known: stock() ? Object.fromEntries(Object.entries(LIB.places).map(([k, v]) => [k, v.x.map(q => q / 100)])) : null, seed: (Date.now() + i * 7919) % 2147483000 + 1, focus: S.place, rest: full ? 0 : 2.2, go: true }); count[i] = Q.tries; return w;
  }
  // what it worked out before you came: one plan for every country, every US state and the world. Only used while the starting plan and the assumptions are untouched.
  const LIB = window.OH_BEST, stock = () => LIB && S.plan === 'open' && !Object.keys(S.P).length && S.goal === 20 && S.keep === 1 && !S.guard && S.act.every(v => v === 1);
  Q.ready = id => { const k = stock() && LIB.places[id || S.place]; if (!k || k.b[0] === k.a[0] && Math.abs(k.b[1] - k.a[1]) < .05) return null; return { x: Object.fromEntries(E.LEVERS.map((l, i) => [l.id, k.x[i] / 100])), a: k.a, b: k.b, n: k.n }; };
  function boot() { W.forEach(w => w.terminate()); W = []; Q.best = {}; Q.pts = []; was = sig(); const n = full ? cores : 1; for (let i = 0; i < n; i++) W.push(spawn(i)); }
  function start() { if (W.length || !window.Worker) return; try { boot(); } catch (e) { on = false; } }
  function focus(id) { if (!W.length) return; if (sig() !== was) return boot(); { const r = A.rec(); W.forEach(w => w.postMessage(r && r.par ? { focus: id, rec: r } : { focus: id })); } Q.pts = []; }
  function net() { return state && state.nets ? Float32Array.from(state.nets[0]) : null; }
  function power(f) { full = f; if (!on) return; if (W.length) { keepState(() => { const b = Q.best; boot(); Q.best = b; }); } ui(); }
  function toggle() { on = !on; if (on) { W.length ? W.forEach(w => w.postMessage({ go: true })) : start(); } else W.forEach(w => w.postMessage({ go: false })); ui(true); }
  let waiting = null; function keepState(f) { waiting = f || null; if (W[0]) W[0].postMessage({ save: 1 }); }
  const when = d => { const a = Math.abs(d); return a < 1 / 12 ? `${Math.max(1, Math.round(a * 365))} days` : a < 1 ? `${Math.round(a * 12)} months` : `${fx(a, 1)} years`; };
  const did = c => { const up = c.filter(q => q[2] > q[1]).sort((a, b) => (b[2] - b[1]) - (a[2] - a[1])), dn = c.filter(q => q[2] < q[1]).sort((a, b) => (a[2] - a[1]) - (b[2] - b[1])), o = []; if (up.length) o.push('Up: ' + up.slice(0, 2).map(q => lev(q[0])).join(', ')); if (dn.length) o.push('Down: ' + dn.slice(0, 2).map(q => lev(q[0])).join(', ')); return o.join('. '); };
  function say(t, hot) { Q.log.unshift([Q.tries, t, hot]); if (Q.log.length > 80) Q.log.pop(); }
  function got(m, i) {
    if (m.k === 'state') { state = m.s; state.tries = Math.max(state.tries, Q.tries); if (!Q.keep) state.S = {}; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* full or blocked */ } if (waiting) { const f = waiting; waiting = null; f(); } if (A.view === 'core' && A.ui.lv === 'mind') A.refreshMind && A.refreshMind(); return; }
    if (m.tries != null) { const d = m.tries - (count[i] == null ? m.tries : count[i]); if (d > 0 && d < 1e4) { Q.tries += d; Q.runs += d * 2; } count[i] = m.tries; }
    if (m.k === 'pulse') { if (i === 0) { Q.version = Math.max(Q.version, m.version); Q.err = m.err; Q.arms = m.arms; if (m.err != null) { Q.hist.push([Q.tries, m.err]); if (Q.hist.length > 500) Q.hist.splice(1, 1); } } return ui(); }
    if (m.k === 'race') { if (m.won) { Q.version = Math.max(Q.version, m.version); say(`It changed its own search settings and kept them. Version ${m.version} found ${m.old > .02 ? fx((m.now / m.old - 1) * 100) + '% more' : 'more'} than version ${m.version - 1} on practice places like ${esc(nm(m.id))}.`, 1); } return ui(true); }
    if (m.k === 'attack') { say(m.ok ? `${A.cap(esc(nm(m.id)))}: the best plan held up in a crash, a pandemic and a supply cut.` : `${A.cap(esc(nm(m.id)))}: the best plan did worse than the old one in a crash, a pandemic and a supply cut. Its changes are cut in half.`); Q.best[m.id] = { x: m.x, r: m.r, first: (Q.best[m.id] || {}).first || m.r }; return ui(true); }
    if (m.id === S.place && m.r) { Q.pts.push([m.r.eta, m.r.score, m.k === 'win', m.r.J]); if (Q.pts.length > 1500) Q.pts.splice(0, 200); }
    if (m.k === 'win') {
      const b = Q.best[m.id], better = !b || m.r.J > b.r.J; if (better) Q.best[m.id] = { x: m.x, r: m.r, first: b ? b.first : m.was }; if (W.length > 1 && better) W.forEach((w, j) => j !== i && w.postMessage({ tip: { id: m.id, x: E.LEVERS.map(l => m.x[l.id]) } }));
      const d = m.r.eta != null && m.was.eta != null ? m.was.eta - m.r.eta : 0, s = m.r.score - m.was.score, sx = d <= .02 && s < .05 ? (m.r.six && m.was.six && m.r.six[1] > m.was.six[1] + .01 && m.r.six[0] <= m.was.six[0] ? 'safer if AI and robots let us down' : 'a little better all round') : [Math.abs(d) > .02 ? `the goal ${when(d)} ${d > 0 ? 'sooner' : 'later'}` : '', Math.abs(s) > .04 ? `${s > 0 ? '+' : '−'}${fx(Math.abs(s), 1)} on the eight goals` : ''].filter(Boolean).join(', ');
      if (sx && m.c.length) say(`${A.cap(esc(nm(m.id)))}: ${sx}. ${esc(did(m.c))}.${m.way === 'borrow' ? ' The idea came from a similar place.' : m.way === 'dream' ? ' It guessed this one before the model tested it.' : ''}`, m.id === S.place); ui(true);
    }
  }
  let lastUi = 0; function ui(force) {
    const t = Date.now(); if (!force && t - lastUi < 400) return; lastUi = t; const b = $('mindT'); if (b) { $('mindB').setAttribute('aria-pressed', on); b.textContent = on ? `AI: ${fx(Q.tries)} plans tried` : 'Paused'; } if (A.view === 'core' && $('mindL')) { const q = Q.log.find(l => l[2]) || Q.log[0]; $('mindL').innerHTML = q ? q[1] : on ? 'Waking up. It starts with what it learned before.' : ''; } if (A.view === 'mind') A.views.mind(); }
  Q.start = start; Q.toggle = toggle; Q.power = power; Q.sync = focus; Q.dump = keepState; Q.setFence = v => { Q.fence = v; if (W.length) boot(); }; Q.when = when;
  Q.use = () => { const b = Q.best[S.place] || Q.ready(); if (!b) return; S.L = Object.assign({}, b.x); S.plan = 'own'; S.act = [1, 1, 1, 1]; A.redo(); A.keep(); was = null; focus(S.place); };
  Q.forget = () => { try { localStorage.removeItem(KEY); } catch (e) { /* fine */ } state = born ? JSON.parse(JSON.stringify(born)) : null; Q.tries = state ? state.tries : 0; Q.version = state ? state.version : 1; Q.log = []; Q.hist = state ? state.err.slice() : []; boot(); ui(true); };
  setInterval(() => { if (on && W.length) keepState(); }, 25000);
  document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'mindB') { if (!on) toggle(); if (A.view !== 'core') location.hash = 'core'; setTimeout(() => A.level('mind'), A.view === 'core' ? 0 : 60); } if (b.dataset.mind === 'toggle') toggle(); if (b.dataset.mind === 'full') power(!full); if (b.dataset.mind === 'fence') { Q.setFence(!Q.fence); ui(true); } if (b.dataset.mind === 'use') { Q.use(); if (A.view === 'core') A.level('nation'); } if (b.dataset.mind === 'forget') Q.forget(); });
})();
