/*
  Open Hours mind, version 2.0. The part that never stops. MIT licence. Runs in a web worker or in Node, on top of engine.js.

  What it does, over and over:
    1. Propose  Six ways of coming up with a new plan compete. The ways that work get used more.
    2. Predict  A small neural network (three copies, so it can tell when it is unsure) guesses the result first.
    3. Run      The real engine runs the plan for 168 countries to 2080.
    4. Learn    The network trains on the difference between its guess and the result, for every place it has ever tried.
    5. Attack   The best plan is thrown into random worlds, a crash and a supply cut. If it does not hold up, it is cut back.
    6. Improve  It changes its own search settings, races the new version against the old one on a practice place, and keeps the winner.
  It improves plans inside the model. It does not change the model, and it does not know the real economy.
*/
(function mindLib(root) {
  'use strict';
  function create(E, core, say, cfg) {
    cfg = cfg || {}; const ids = E.LEVERS.map(l => l.id), D = ids.length, seed = cfg.seed || (Date.now() % 2147483000) + 1, rnd = E.rng(seed), P0 = Object.assign({}, E.P0, cfg.P || {}), opt = cfg.opt || {}, clamp = E.clamp;
    for (let i = 0; i < 9; i++) rnd();
    const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());

    // ---- one plan, scored: 60% with normal AI and robots, 40% with little of either ------------------------------------
    const LITE = { ai: E.PARAMS.ai[1], bots: E.PARAMS.bots[1] }; let runs = 0;
    const poor = (r, id) => [id === 'WLD' ? 1 : E.deciles(r, r, id, 22)[0].plan, E.pick(r, 'WLD', 'p3', 22)];
    const S = {};                                                                                         // everything known about each place
    function site(id) { return S[id] || (S[id] = { id, line: [], tries: 0, best: null, x: null, from: null }); }
    const vec = L => ids.map(i => clamp(+L[i] || 0, 0, 1)), plan = x => { const o = {}; ids.forEach((k, i) => { o[k] = Math.round(x[i] * 100) / 100; }); return o; };
    function part(st, L, P, k) {
      const r = E.mission(core, L, st.id, Object.assign({}, P0, P || {}), opt), q = poor(r.res, st.id); runs++; if (!st.line[k]) st.line[k] = q;
      const a = Math.log(q[0] / st.line[k][0]), b = Math.log(Math.max(.05, q[1]) / Math.max(.05, st.line[k][1]));                        // the poorest here and in the world, against the starting plan
      return { eta: r.eta, score: r.score, raw: r.J, a, b, J: r.J - fine(a, b), home: r.home, p3: q[1] };
    }
    const fine = (a, b) => { if (cfg.fence === false) return 0; const c = Math.max(0, -a - .003) * 100 + Math.max(0, b - .003) * 100; return c > 0 ? 1 + c : 0; };
    const judge = (st, x) => { const L = plan(x), a = part(st, L, null, 0), z = part(st, L, LITE, 1); a.six = [a.raw, z.raw, a.a, z.a, a.b, z.b]; a.J = .6 * a.J + .4 * z.J; return a; };

    // ---- the network: three small nets, trained as it goes ----------------------------------------------------------------
    const F = 8, NI = D + F, H = 24, NO = 6, K = 3, W = NI * H + H + H * H + H + H * NO + NO;
    const feat = {}; function features(id) {
      if (feat[id]) return feat[id]; const c = core.find(s => s.id === id); let q = c; if (!c) { let a = {}, w = 0; for (const s of core) if (!s.sub) { const n = s.pop[0]; w += n; for (const k of ['h', 'e', 'G', 'u']) a[k] = (a[k] || 0) + s[k] * n; a.Y = (a.Y || 0) + s.Y; a.im = (a.im || 0) + (s.im || .3) * n; a.l = (a.l || 0) + s.le[0] * n; } for (const k in a) if (k !== 'Y') a[k] /= w; q = Object.assign(a, { pop: [w], le: [a.l] }); }
      return (feat[id] = [Math.log(q.Y * 1e3 / q.pop[0]) - 9.5, (q.h - 38) / 6, (q.e - .62) * 5, (q.G - 38) / 10, ((q.im || .3) - .35) * 2, (Math.log(q.pop[0]) - 2) / 2.5, (q.u - 6) / 5, (q.le[0] - 73) / 8].map(v => clamp(v, -2.5, 2.5)));
    }
    const nets = []; for (let n = 0; n < K; n++) { const w = new Float32Array(W); let i = 0; for (; i < NI * H; i++) w[i] = gauss() * .22; i += H; for (const z = i + H * H; i < z; i++) w[i] = gauss() * .2; i += H; for (const z = i + H * NO; i < z; i++) w[i] = gauss() * .05; nets.push({ w, m: new Float32Array(W), v: new Float32Array(W), t: 0 }); }
    const A1 = new Float32Array(H), A2 = new Float32Array(H), G1 = new Float32Array(H), G2 = new Float32Array(H), G = new Float32Array(W), out = new Float32Array(NO);
    function fwd(w, x) {
      let p = 0; const b1 = NI * H, o2 = b1 + H, b2 = o2 + H * H, o3 = b2 + H, b3 = o3 + H * NO;
      for (let j = 0; j < H; j++) { let a = w[b1 + j]; for (let i = 0; i < NI; i++) a += w[p++] * x[i]; A1[j] = Math.tanh(a); }
      p = o2; for (let j = 0; j < H; j++) { let a = w[b2 + j]; for (let i = 0; i < H; i++) a += w[p++] * A1[i]; A2[j] = Math.tanh(a); }
      p = o3; for (let j = 0; j < NO; j++) { let a = w[b3 + j]; for (let i = 0; i < H; i++) a += w[p++] * A2[i]; out[j] = a; } return out;
    }
    function step(net, batch, lr) {
      G.fill(0); const b1 = NI * H, o2 = b1 + H, b2 = o2 + H * H, o3 = b2 + H, b3 = o3 + H * NO, w = net.w;
      for (const { x, y } of batch) {
        fwd(w, x); G2.fill(0); G1.fill(0);
        for (let j = 0; j < NO; j++) { const e = clamp(out[j] - y[j], -2, 2) / batch.length; G[b3 + j] += e; for (let i = 0; i < H; i++) { G[o3 + j * H + i] += e * A2[i]; G2[i] += e * w[o3 + j * H + i]; } }
        for (let j = 0; j < H; j++) { const e = G2[j] * (1 - A2[j] * A2[j]); G[b2 + j] += e; for (let i = 0; i < H; i++) { G[o2 + j * H + i] += e * A1[i]; G1[i] += e * w[o2 + j * H + i]; } }
        for (let j = 0; j < H; j++) { const e = G1[j] * (1 - A1[j] * A1[j]); G[b1 + j] += e; for (let i = 0; i < NI; i++) G[j * NI + i] += e * x[i]; }
      }
      net.t++; const c1 = 1 - Math.pow(.9, net.t), c2 = 1 - Math.pow(.999, net.t); for (let i = 0; i < W; i++) { net.m[i] = .9 * net.m[i] + .1 * G[i]; net.v[i] = .999 * net.v[i] + .001 * G[i] * G[i]; w[i] -= lr * net.m[i] / c1 / (Math.sqrt(net.v[i] / c2) + 1e-7); }
    }
    // The nets guess six smooth things (date and goals with much and little AI, and four numbers about the poorest). The score follows from those.
    const SC = [4, 4, .15, .15, .25, .25], X = new Float32Array(NI);
    function guess(id, x) { const f = features(id); for (let i = 0; i < D; i++) X[i] = x[i] * 2 - 1; for (let i = 0; i < F; i++) X[D + i] = f[i]; let m = 0, q = 0; for (const n of nets) { fwd(n.w, X); const J = .6 * (out[0] * SC[0] - fine(out[2] * SC[2], out[4] * SC[4])) + .4 * (out[1] * SC[1] - fine(out[3] * SC[3], out[5] * SC[5])); m += J; q += J * J; } m /= K; return { J: m, unsure: Math.sqrt(Math.max(0, q / K - m * m)) }; }
    const mem = []; let seen = 0; function learn(st, x, r) { const id = st.id, z = st.first.six;
      const f = features(id), v = new Float32Array(NI); for (let i = 0; i < D; i++) v[i] = x[i] * 2 - 1; for (let i = 0; i < F; i++) v[D + i] = f[i]; const row = { x: v, y: r.six.map((v, i) => clamp((i < 2 ? v - z[i] : v) / SC[i], -4, 4)) }; if (mem.length < 5000) mem.push(row); else mem[Math.floor(rnd() * 5000)] = row; seen++;
      if (mem.length >= 24) for (const n of nets) for (let r = 0; r < 10; r++) { const b = [row]; for (let i = 0; i < 27; i++) b.push(mem[Math.floor(rnd() * mem.length)]); step(n, b, G0.lr); }
    }

    // ---- ways of proposing, and the settings it tunes by itself --------------------------------------------------------------
    let G0 = { step: .25, reach: 1.2, curious: .3, dreams: 260, lr: .003, prune: .15 }, version = 1;
    const WAYS = cfg.ways || ['nudge', 'swap', 'dream', 'borrow', 'prune', 'wild'], arms = {}; for (const w of WAYS) arms[w] = { n: 1, v: .3 };
    const free = i => !(cfg.lock && cfg.lock[ids[i]] != null), any = () => { let i; do i = Math.floor(rnd() * D); while (!free(i)); return i; };
    const near = id => { const f = features(id); let b = null, bd = 1e9; for (const k in S) { const s = S[k]; if (k === id || !s.best || s.practice || s.tries < 30) continue; const g = features(k); let d = .3 * rnd(); for (let i = 0; i < F; i++) d += (f[i] - g[i]) ** 2; if (d < bd) { bd = d; b = s; } } return b; };
    function propose(st, way, g) {
      const x = st.x.slice(), move = (y, k) => { for (let j = 0; j < k; j++) { const i = any(); y[i] = clamp(y[i] + gauss() * g.step, 0, 1); } return y; };
      if (way === 'nudge') return move(x, 1);
      if (way === 'swap') { const a = any(), b = any(), d = Math.abs(gauss()) * g.step; x[a] = clamp(x[a] + d, 0, 1); x[b] = clamp(x[b] - d, 0, 1); return x; }
      if (way === 'prune') { const on = ids.map((_, i) => i).filter(i => free(i) && x[i] > .05); if (on.length) { const i = on[Math.floor(rnd() * on.length)]; x[i] = rnd() < .5 ? 0 : x[i] / 2; } return x; }
      if (way === 'wild') { for (let i = 0; i < D; i++) if (free(i) && rnd() < .4) x[i] = rnd(); return x; }
      if (way === 'borrow') { const q = near(st.id); if (!q) return move(x, 2); for (let i = 0; i < D; i++) if (free(i) && rnd() < .5) x[i] = q.x[i]; return x; }
      // dream: climb inside the network's own picture of the world, but not further than it can be trusted
      const from = st.x, start = rnd() < .25 && st.x2 ? st.x2 : from; let b = start.slice(), q = guess(st.id, b), bv = q.J + g.curious * q.unsure; const lim = g.reach * (st.trust || 1);
      for (let c = 0; c < g.dreams; c++) { const y = b.slice(), i = any(); y[i] = rnd() < g.prune ? (rnd() < .5 ? 0 : 1) : clamp(y[i] + gauss() * g.step, 0, 1); let far = 0; for (let k = 0; k < D; k++) far += Math.abs(y[k] - from[k]); if (far > lim) continue; q = guess(st.id, y); const v = q.J + g.curious * q.unsure; if (v > bv) { bv = v; b = y; } } return b;
    }
    // What worked elsewhere is only a hint. Each new place starts with an open mind about which way of searching pays.
    function choose(st) { if (!st.arms) { let m = .01; for (const w of WAYS) m = Math.max(m, arms[w].v); st.arms = {}; for (const w of WAYS) st.arms[w] = { n: 1, v: .12 + .18 * arms[w].v / m }; } const arms0 = st.arms; let N = 0; for (const w of WAYS) N += arms0[w].n; let b = null, bv = -1; for (const w of WAYS) { const a = arms0[w], v = a.v + .35 * Math.sqrt(Math.log(N + 1) / a.n) + rnd() * .02; if (v > bv) { bv = v; b = w; } } return b; }

    // ---- one try ------------------------------------------------------------------------------------------------------------
    let tries = 0, wins = 0; const err = []; let eNow = null;
    function begin(id, from) { const st = site(id); if (!st.x) { st.from = vec(from); st.x = st.from.slice(); st.best = st.first = judge(st, st.x); st.J0 = st.best.J; } return st; }
    function attempt(st, g, quiet) {
      const hint = st.tips && st.tips.pop(), way = hint ? 'borrow' : choose(st), x = (hint || propose(st, way, g)).map((v, i) => free(i) ? Math.round(v * 100) / 100 : st.x[i]); if (x.every((v, i) => v === st.x[i])) return null;
      const q = guess(st.id, x), r = judge(st, x), was = st.best, dJ = r.J - st.J0; tries++; st.tries++;
      if (seen > 40) { const e = Math.min(15, Math.abs(q.J - dJ)); eNow = eNow == null ? e : eNow * .98 + e * .02; if (tries % 25 === 0) { err.push([tries, eNow]); if (err.length > 400) err.splice(1, 1); } }
      learn(st, x, r); if (way === 'dream') st.trust = clamp((st.trust || 1) * (r.J > was.J ? 1.35 : .88), .12, 3);
      const up = r.J > was.J + 5e-4, gain = up ? Math.min(1, .25 + (r.J - was.J)) : 0, a = arms[way]; a.n = Math.min(400, a.n + 1); a.v += (gain - a.v) / Math.min(60, a.n); if (st.arms) { const b = st.arms[way]; b.n = Math.min(400, b.n + 1); b.v += (gain - b.v) / Math.min(60, b.n); }
      const c = []; if (up) { x.forEach((v, i) => { if (v !== st.x[i]) c.push([ids[i], st.x[i], v]); }); st.x2 = st.x; st.x = x; st.best = r; wins++; }
      if (!quiet) say({ k: up ? 'win' : 'try', id: st.id, way, r, was, c, guess: q, x: plan(x), tries, err: eNow });
      return r;
    }
    // Throw the best plan into worlds it has not seen. If it does worse there than the plan it started from, halve the changes.
    function attack(st) {
      let a = 0, z = 0; const q = E.rng(1 + Math.floor(rnd() * 1e6)); for (let i = 0; i < 4; i++) { const d = E.draw(q), sh = { shocks: [[], [{ id: 'crash', year: 2031 }], [{ id: 'cut', year: 2034 }], [{ id: 'virus', year: 2029 }]][i] }, o = Object.assign({}, opt, sh); a += E.mission(core, plan(st.x), st.id, d, o).J; z += E.mission(core, plan(st.from), st.id, d, o).J; runs += 2; }
      const ok = a >= z - .1; if (!ok) { st.x = st.x.map((v, i) => Math.round((v + st.from[i]) * 50) / 100); st.best = judge(st, st.x); } say({ k: 'attack', id: st.id, ok, d: (a - z) / 4, x: plan(st.x), r: st.best, tries });
    }
    // Race a changed version of itself against the current one, on the same practice places, from the same start, with the same number of tries.
    let races = 0; function race(ids3, from, N) {
      const h = {}; for (const k in G0) h[k] = G0[k] * Math.exp(gauss() * .35); h.step = clamp(h.step, .03, .6); h.reach = clamp(h.reach, .2, 5); h.dreams = Math.round(clamp(h.dreams, 40, 600)); h.lr = clamp(h.lr, .0005, .01); h.prune = clamp(h.prune, .01, .5); h.curious = clamp(h.curious, 0, 3);
      const old = G0, res = []; for (const g of rnd() < .5 ? [old, h] : [h, old]) { let sum = 0; G0 = g; for (const id of ids3) { const st = { id, line: [], tries: 0, practice: true, from: vec(from) }; st.x = st.from.slice(); st.best = st.first = judge(st, st.x); st.J0 = st.best.J; for (let i = 0; i < N; i++) attempt(st, g, true); sum += st.best.J - st.J0; } res.push([g, sum / ids3.length]); }
      races++; const o = res.find(q => q[0] === old)[1], n = res.find(q => q[0] === h)[1], won = n > o * 1.12 + .02; /* luck alone should not promote a version */ G0 = won ? h : old; if (won) version++; say({ k: 'race', id: ids3[0], won, old: o, now: n, version, races, genes: G0, tries });
    }
    const state = () => ({ v: 2, nets: nets.map(n => Array.from(n.w, q => Math.round(q * 1e4) / 1e4)), G0, version, races, arms, tries, wins, runs, err, eNow, S: Object.fromEntries(Object.values(S).filter(s => s.x).map(s => [s.id, { x: s.x, from: s.from, tries: s.tries, J0: s.J0, best: s.best, first: s.first, line: s.line }])) });
    function load(q) { if (!q || q.v !== 2 || q.nets[0].length !== W) return false; q.nets.forEach((w, i) => nets[i].w.set(w)); G0 = q.G0; version = q.version; races = q.races; Object.assign(arms, q.arms); tries = q.tries; wins = q.wins; runs = q.runs || 0; eNow = q.eNow; err.push(...(q.err || [])); if (q.S) for (const k in q.S) if (q.S[k].x.length === D) S[k] = Object.assign({ id: k }, q.S[k]); seen = 100; return true; }
    const tip = (id, x) => { const st = S[id]; if (st && st.x) (st.tips = st.tips || []).push(x.slice()); };
    return { tip, begin, attempt, attack, race, state, load, site, guess, plan, vec, near, get genes() { return G0; }, get tries() { return tries; }, get runs() { return runs; }, get version() { return version; }, get err() { return eNow; }, arms, S };
  }
  const api = { create, source: '(' + mindLib.toString() + ')(typeof self!=="undefined"?self:this);' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OpenMind = api;
})(typeof self !== 'undefined' ? self : this);
