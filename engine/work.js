/*
  Open Hours, the work inside the economy. 833 jobs, 28 services, every year to 2080.
  MIT licence. No dependencies. Needs one finished run of engine.js and data/work.json.

  One year, in plain words:
    1. How much of each service do people want? More old people, more children, more income, and what the plan adds.
    2. How many hours of work is that, if every service goes on getting better at its own speed since 1987?
    3. Robots take part of the bodily work, software part of the thinking. How much in all is what the engine says. Which jobs is worked out here.
    4. The total is compared with the engine's total. The ratio is printed (k). Then the total is set equal to the engine's, or left as it is (count: 'jobs').
    5. People leave each job, new ones are trained, others move. Training takes years and places grow slowly. What is missing is the gap.
  All equations, sources and assumptions: docs/WORK.md. The Python twin is python/work.py.
*/
(function (root) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports;
  let E = NODE ? require('./engine.js') : root.OpenHours, D = null;

  // name: [value, low, high, what it is]
  const ASSUME = {
    tools:  [1, .6, 1.4, 'Better tools and methods: each service keeps its own speed since 1987 (1 = the same speed)'],
    price:  [.5, 0, .9, 'When a service gets cheaper against the others, people buy more of it (by how much, for each 1%). Not for health, schools, food, water and safety'],
    reach:  [.95, .8, 1, 'Most of the bodily work in a job that robots can ever do'],
    soft:   [1, .8, 1, 'Most of the time that software can save on a task it helps with'],
    grow:   [.023, .01, .04, 'Training as usual: where people are missing, places grow as fast as the field did from 2001 to 2022, but never faster than this (all four-year degrees grew 2.3% a year, education degrees fell)'],
    push:   [.04, .03, .061, 'The training fix: how fast places may grow where people will be missing, planned ahead (health degrees grew 6.1% a year from 2001 to 2022, computing degrees 4.4%)'],
    enter:  [.1, .05, .2, 'How much a job without long training can grow in a year, beyond replacing those who leave'],
    open:   [.03, .02, .05, 'A service counts as open when at most this share of its work has nobody to do it'],
    first:  [4, 2, 8, 'How much sooner robots come to a job when it is put first'],
    place:  [30000, 15000, 50000, 'What one training place costs a year ($)'],
    care80: [.55, .4, .7, 'Share of care work that goes to people over 80 today'],
    spill:  [1, 0, 1, 'An hour gets more done in a short week, as the engine says, but only in work without people (1 = yes)']
  };
  const A0 = {}; for (const k in ASSUME) A0[k] = ASSUME[k][0];
  const HEALTH = [.461, .461, .8, 1, 2.105, 3.58];       // health spending per person by age against 25 to 64 (CMS 2020: children $4,217, working age $9,154, over 65 $22,356; the split at 80 is our judgement)
  const FIX = ['train', 'long', 'first'];                 // the three repairs: train more, keep longer weeks for longer, machines to these jobs first
  const C = { code: 0, title: 1, n: 2, pay: 3, b: 4, t: 5, p: 6, ai: 7, h: 8, edu: 9, yr: 10, lead: 11, exit: 12, leave: 13, open: 14, age: 15, old: 16, bls: 17, sv: 18, alt: 19 };
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

  // ---- The data, made ready once -------------------------------------------------------------------------------------------------
  let Z = null;
  function load(data, engine) { D = data; if (engine) E = engine; Z = null; return api; }
  function prep() {
    if (Z) return Z; if (!D) D = NODE ? require('../data/work.json') : root.OH_WORK; if (!E) E = root.OpenHours; if (!D) throw new Error('work.json is missing');
    const J = D.o, n = J.length, m = D.sv.length, z = { J, n, m, S: D.sv }; z.ppl = Float64Array.from(J, j => j[C.n]); for (const k of ['pay', 'b', 't', 'p', 'ai', 'h', 'lead', 'exit', 'leave', 'open']) z[k] = Float64Array.from(J, j => j[C[k]]);
    let H = 0, N = 0; for (let i = 0; i < n; i++) { H += z.ppl[i] * z.h[i]; N += z.ppl[i]; } z.N = N; z.mean = H / N; z.w = Float64Array.from(J, (j, i) => z.ppl[i] * z.h[i] / H);            // share of all work
    z.ix = new Int32Array(n + 1); const si = [], sx = []; J.forEach((j, i) => { const q = j[C.sv]; for (let k = 0; k < q.length; k += 2) { si.push(q[k]); sx.push(q[k + 1]); } z.ix[i + 1] = si.length; });
    z.si = Int32Array.from(si); z.sx = Float64Array.from(sx); for (let i = 0; i < n; i++) { let a = 0; for (let k = z.ix[i]; k < z.ix[i + 1]; k++) a += z.sx[k]; for (let k = z.ix[i]; k < z.ix[i + 1]; k++) z.sx[k] /= a; }
    let pt = 0, pn = 0; for (let i = 0; i < n; i++) if (z.pay[i]) { pt += z.pay[i] * z.w[i]; pn += z.w[i]; }
    { const F = D.grow.f, yrs = D.grow.years[1] - D.grow.years[0]; z.field = Float64Array.from(J, j => { const q = F[j[C.code].slice(0, 2)] || F.all; return Math.max(0, Math.pow(q[1] / q[0], 1 / yrs) - 1); }); }                  // how fast each field of study has grown
    z.v = new Float64Array(m); let vt = 0; for (let i = 0; i < n; i++) for (let k = z.ix[i]; k < z.ix[i + 1]; k++) { const x = z.w[i] * (z.pay[i] || pt / pn) * z.sx[k]; z.v[z.si[k]] += x; vt += x; } for (let s = 0; s < m; s++) z.v[s] /= vt;      // share of all pay
    z.vit = Float64Array.from(J, (j, i) => { let a = 0; for (let k = z.ix[i]; k < z.ix[i + 1]; k++) if (D.sv[z.si[k]][2]) a += z.sx[k]; return a; });                                  // how much of a job is in services we cannot do without
    return Z = z;
  }

  // ---- Which place ------------------------------------------------------------------------------------------------------------------
  function find1(res, id) { const s = res.S.find(q => q.c.id === id); if (!s) throw new Error('no such place in this run: ' + id); return s; }
  const american = s => s.c.id === 'USA' || s.c.par === 'USA';

  // How the wish for each kind of service moves with the number of people of each age.
  function wish(s, t, a) {
    const P = D.age.v, x = P[Math.min(t, P.length - 1)], y = P[0], pop = s.c.pop[t] / s.c.pop[0], loc = american(s) ? pop / (x.reduce((q, v) => q + v, 0) / y.reduce((q, v) => q + v, 0)) : pop, hl = q => q.reduce((r, v, i) => r + v * HEALTH[i], 0), r = (1 - a.care80) / 9;
    return { all: pop, health: loc * hl(x) / hl(y), care: loc * (a.care80 * x[5] / y[5] + 4 * r * x[4] / y[4] + 5 * r * x[3] / y[3]), small: loc * x[0] / y[0], pupils: loc * x[1] / y[1], student: loc * x[2] / y[2] };
  }

  // ---- Steps 1 to 4: hours of work by job and year -----------------------------------------------------------------------------------------
  function demand(res, s, a, o) {
    const z = prep(), { n, m, S } = z, O = s.out, T = O.h.length, p = res.p, L = res.L, base = res.base, start = res.opt.start, ramp = {}; let load = 0, dom = 0;
    for (const l of E.LEVERS) { ramp[l.id] = l; if (l.group !== 'World') { load += L[l.id]; dom++; } } const slip = 1 - p.slip * load / dom;
    const W = new Float64Array(T * n), Mb = new Float64Array(T * n), Ms = new Float64Array(T * n), Vol = new Float64Array(T * m), k = new Float64Array(T), raw = new Float64Array(T), low = new Float64Array(T).fill(1), q = new Float64Array(T), left = new Float64Array(T);
    const first = o.boost || null, ease = Float64Array.from(z.p, x => (1 - x) * (1 - x)), D0 = new Float64Array(m), Dx = new Float64Array(m), hu = new Float64Array(n), V = new Float64Array(n), sw = new Float64Array(n), mo = new Float64Array(n), Cs = new Float64Array(m), C0 = new Float64Array(m), cheap = new Float64Array(m).fill(1), D1 = new Float64Array(m).fill(1), sh = Float64Array.from(z.v); let Y1 = 1; let tools = 0, aiG = 0;
    const H0 = O.net[0] * O.h[0]; for (let i = 0; i < n; i++) for (let j = z.ix[i]; j < z.ix[i + 1]; j++) C0[z.si[j]] += z.w[i] * z.sx[j];
    for (let t = 0; t < T; t++) {
      const yr = base + t, ar = clamp((yr - 2025) / 5, 0, 1);
      if (t > 0) { const g = res.world.gF[t - 1] * (1 - p.alpha), ef = Math.max(0, (g - .5 * p.ai * ar) / (p.tfp + .5 * p.ai * ar)); tools += p.tfp * ef / E.PARAMS.tfp[0] * a.tools; aiG += p.ai * ar * (.5 + .5 * ef) / (1 - p.alpha); }      // years of progress at today's speed; gain from AI so far
      const N = wish(s, t, a), on = d => yr >= start ? L[d] * (ramp[d].group === 'World' || d === 'time' || d === 'debt' ? 1 : slip) * Math.min(1, (yr - start + 1) / ramp[d].ramp) : 0;
      for (let i = 0; i < m; i++) { let x = N[S[i][3]]; for (const d in S[i][5]) x *= 1 + S[i][5][d] * on(d); D0[i] = x * cheap[i]; }
      // All services together grow as fast as the engine's output, chained year by year as GDP is: a service that gets cheap also counts for less. Extra income goes more to some services than to others.
      const Yt = O.Y[t] / O.Y[0], fill = Y => { if (!t) { Dx.set(D0); return; } const go = Y / Y1; let lo = .02, hi = 50; for (let j = 0; j < 40; j++) { const x = Math.sqrt(lo * hi); let y = 0; for (let i = 0; i < m; i++) y += sh[i] * D0[i] * Math.pow(x, S[i][4]) / D1[i]; if (y > go) hi = x; else lo = x; } const x = Math.sqrt(lo * hi); for (let i = 0; i < m; i++) Dx[i] = D0[i] * Math.pow(x, S[i][4]); };
      fill(Yt); for (let i = 0; i < m; i++) Vol[t * m + i] = Dx[i];
      const tool = i => Math.exp(-Math.max(0, S[i][6]) / 100 * tools);
      // software: the engine's gain from AI, shared out by how far software can help each job, and never more than its thinking part
      const want = 1 - Math.exp(-aiG); let x0 = 0, x1 = a.soft; const sv = x => { let y = 0; for (let i = 0; i < n; i++) y += z.w[i] * Math.min(.9 * z.t[i], z.ai[i] * x); return y; }; for (let j = 0; j < 26; j++) { const x = (x0 + x1) / 2; if (sv(x) > want) x1 = x; else x0 = x; } q[t] = x0; for (let i = 0; i < n; i++) sw[i] = Math.min(.9 * z.t[i], z.ai[i] * x0);
      // robots: the engine says how much of all work they do. They come first where little of the job is with people.
      let VT = 0; for (let i = 0; i < n; i++) { let v = 0; for (let j = z.ix[i]; j < z.ix[i + 1]; j++) { const c = z.si[j]; v += z.sx[j] * Dx[c] * tool(c); } V[i] = v * z.w[i]; VT += V[i] * (1 - sw[i]); }
      const goal = O.rob[t] / 100 * VT, rb = x => { let y = 0; for (let i = 0; i < n; i++) y += V[i] * z.b[i] * a.reach * (1 - Math.exp(-x * ease[i] * (first ? first[i] : 1))); return y; }; let r0 = 0, r1 = 60; if (goal > 0) for (let j = 0; j < 34; j++) { const x = (r0 + r1) / 2; if (rb(x) > goal) r1 = x; else r0 = x; } left[t] = goal > 0 ? Math.max(0, goal - rb(r0)) / VT : 0;
      for (let i = 0; i < n; i++) mo[i] = z.b[i] * a.reach * (1 - Math.exp(-r0 * ease[i] * (first ? first[i] : 1)));
      const h = O.h[t], h0 = O.h[0], f = 1 + a.spill * (Math.pow(h / h0, p.mu) * (h < 20 ? 1 - .5 * Math.pow((20 - h) / 20, 2) : 1) / (h / h0) - 1);          // the engine's gain per hour in a short week. Work with people does not get it.
      for (let i = 0; i < n; i++) { hu[i] = (z.b[i] - mo[i] + z.t[i] - sw[i]) / f + z.p[i]; Mb[t * n + i] = mo[i]; Ms[t * n + i] = sw[i]; }
      Cs.fill(0); for (let i = 0; i < n; i++) for (let j = z.ix[i]; j < z.ix[i + 1]; j++) { const c = z.si[j]; Cs[c] += z.w[i] * z.sx[j] * hu[i] * tool(c); }
      { let u = 0, v = 0; for (let i = 0; i < m; i++) if (C0[i]) { v += z.v[i]; u += z.v[i] * Math.log(Cs[i] / C0[i]); } for (let i = 0; i < m; i++) if (C0[i] && S[i][7]) cheap[i] = Math.exp(-a.price * (Math.log(Cs[i] / C0[i]) - u / v)); }      // next year's prices: hours of work in one unit against the average
      const sum = () => { let y = 0; for (let i = 0; i < m; i++) y += Dx[i] * Cs[i]; return y; }, eng = O.net[t] * h / H0; raw[t] = sum(); k[t] = eng / raw[t];
      let mul = k[t], Ya = Yt;
      if (o.count === 'jobs') {           // our own count of the work. If it does not fit, people make do with less, but the person in the middle never drops below today plus 2%. What still does not fit makes the week longer.
        mul = 1; const lm = clamp(1.02 * O.med[0] / O.med[t], .2, 1); if (raw[t] > eng) { fill(Yt * lm); if (sum() > eng) { low[t] = lm; Ya = Yt * lm; } else { let lo = lm, hi = 1; for (let j = 0; j < 14; j++) { const x = (lo + hi) / 2; fill(Yt * x); if (sum() > eng) hi = x; else lo = x; } fill(Yt * lo); low[t] = lo; Ya = Yt * lo; } for (let i = 0; i < m; i++) Vol[t * m + i] = Dx[i]; }
      }
      Y1 = Ya; { let u = 0; for (let i = 0; i < m; i++) { D1[i] = Dx[i]; sh[i] = C0[i] ? z.v[i] * Dx[i] * Cs[i] / C0[i] : 0; u += sh[i]; } for (let i = 0; i < m; i++) sh[i] /= u; }          // what each service costs now, as a share of everything
      for (let i = 0; i < n; i++) { let v = 0; for (let j = z.ix[i]; j < z.ix[i + 1]; j++) { const c = z.si[j]; v += z.sx[j] * Dx[c] * tool(c); } W[t * n + i] = v * z.w[i] * hu[i] * mul * H0; }           // million people x hours a week
    }
    return { W, Mb, Ms, Vol, k, raw, low, q, left, T };
  }

  // ---- Step 5: people ------------------------------------------------------------------------------------------------------------------
  function people(res, s, a, o, Q) {
    const z = prep(), { n } = z, O = s.out, T = Q.T, W = Q.W, sc = O.net[0] / z.N, goalW = Math.min(res.opt.target * E.every(s.c.e) / (E.HOME * s.c.e), O.h[0]);
    const tw = new Float64Array(T * n), need = new Float64Array(T * n), X = new Float64Array(T * n), long = new Float64Array(T * n), week = new Float64Array(T), join = new Float64Array(T), seats = new Float64Array(T * n);
    // the week in each job: long weeks come down first, so that at the goal every job has the same short week
    for (let t = 0; t < T; t++) {
      const fi = clamp((O.h[t] - goalW) / Math.max(.01, O.h[0] - goalW), 0, 1); let c = 0; for (let i = 0; i < n; i++) { const r = 1 + (z.h[i] / z.mean - 1) * fi; tw[t * n + i] = r; c += W[t * n + i] / r; }
      c /= O.net[t]; week[t] = 0; for (let i = 0; i < n; i++) { tw[t * n + i] *= c; need[t * n + i] = W[t * n + i] / tw[t * n + i]; week[t] += W[t * n + i]; } week[t] /= O.net[t];
    }
    for (let i = 0; i < n; i++) X[i] = need[i];                                                                                    // 2025: every job is taken to be staffed
    const open0 = Float64Array.from(z.open, (x, i) => x * sc), stay = new Float64Array(n), give = new Float64Array(n), wnt = new Float64Array(n), from = o.from || res.opt.start;
    const vit = z.vit, trained = Float64Array.from(z.lead, x => x >= 1 ? 1 : 0), lead = Int32Array.from(z.lead, x => Math.round(x)); let extra = new Float64Array(T);
    for (let i = 0; i < n; i++) seats[i] = Math.max(open0[i], .001 * X[i]);
    for (let t = 1; t < T; t++) {
      const yr = res.base + t; let ns = 0, ask = 0;
      for (let i = 0; i < n; i++) {
        const x = X[(t - 1) * n + i], out = (z.exit[i] + z.leave[i]) / 100; stay[i] = x * (1 - out); ns += stay[i]; const w = Math.max(0, need[t * n + i] - stay[i]); wnt[i] = w;
        const cap = trained[i] ? seats[Math.max(0, t - lead[i]) * n + i] : x * (out + a.enter); give[i] = Math.min(w, cap); ask += give[i];
      }
      const pool = O.net[t] - ns; join[t] = pool;
      if (ask > pool) {                                                                                                          // not enough newcomers: services we cannot do without come first
        let v = 0; for (let i = 0; i < n; i++) v += give[i] * vit[i]; const fv = Math.min(1, pool / Math.max(1e-9, v)), fo = clamp((pool - v) / Math.max(1e-9, ask - v), 0, 1); for (let i = 0; i < n; i++) give[i] *= vit[i] * fv + (1 - vit[i]) * fo;
      }
      let done = 0, sl = 0; for (let i = 0; i < n; i++) { done += give[i]; if (wnt[i] <= give[i] + 1e-9) sl += stay[i]; }
      const rest = Math.max(0, pool - done);                                                                                      // nobody needs them elsewhere yet: they stay where they are, and there are too many of them
      for (let i = 0; i < n; i++) X[t * n + i] = stay[i] + give[i] + (wnt[i] <= give[i] + 1e-9 && sl > 0 ? rest * stay[i] / sl : 0);
      // training places: they grow where people are missing. The fix also looks ahead by the years it takes to train someone.
      for (let i = 0; i < n; i++) if (trained[i]) {
        const now = seats[(t - 1) * n + i]; let miss = wnt[i] > give[i] * 1.001;
        if (o.fix.train && yr >= from) { const u = Math.min(T - 1, t + lead[i] + 2), v = Math.min(T - 1, u + 3); if (v > u) { const out = (z.exit[i] + z.leave[i]) / 100, inn = (need[v * n + i] - need[u * n + i]) / (v - u) + need[u * n + i] * out; if (inn > now || need[u * n + i] > X[t * n + i] * 1.03 + Math.max(0, now - X[t * n + i] * out) * (u - t)) miss = true; } }
        seats[t * n + i] = miss ? now * (1 + (o.fix.train && yr >= from ? a.push : Math.min(a.grow, z.field[i]))) : now; extra[t] += Math.max(0, seats[t * n + i] - Math.max(open0[i], .001 * X[i]));
      }
    }
    // the second repair: where people are missing, the week stays longer, up to today's
    const hTop = i => z.h[i] / z.mean * O.h[0];
    for (let t = 0; t < T; t++) for (let i = 0; i < n; i++) { const j = t * n + i, w = tw[j]; long[j] = X[j] > 0 && need[j] > X[j] ? Math.min(Math.max(w, hTop(i)), w * need[j] / X[j]) : w; }
    return { tw, need, X, long, week, join, seats, extra, goalW };
  }

  // ---- A whole run ------------------------------------------------------------------------------------------------------------------------
  // res: a run of engine.js. id: USA, a US state, or a place inside the United States. opt: {fix: {train, long, first}, count: 'plan' | 'jobs', A: other assumptions, from: first year of the training fix}
  function run(res, id, opt) {
    const z = prep(), a = Object.assign({}, A0, opt && opt.A), o = Object.assign({ count: 'plan' }, opt, { fix: Object.assign({}, opt && opt.fix) }), s = find1(res, id || 'USA'); if (!american(s)) throw new Error('jobs are known only for the United States; use sectors() for ' + id);
    let Q = demand(res, s, a, o), R;
    if (o.fix.first) { const u = Object.assign({}, o, { fix: {} }); R = people(res, s, a, u, Q); const few = pareto(score(res, s, a, u, Q, R)); o.boost = new Float64Array(z.n).fill(1); for (const f of few.all) if (f.miss > 0) o.boost[f.i] = 1 + (a.first - 1) * Math.min(1, f.miss / few.edge); Q = demand(res, s, a, o); }
    R = people(res, s, a, o, Q); return score(res, s, a, o, Q, R);
  }

  function score(res, s, a, o, Q, R) {
    const z = prep(), { n, m } = z, T = Q.T, O = s.out, need = new Float64Array(T * m), miss = new Float64Array(T * m), many = new Float64Array(T * m), lng = new Float64Array(T * m), lack = new Float64Array(T * m), gap = new Float64Array(T * n), gap0 = new Float64Array(T * n);
    for (let j = 0; j < T * n; j++) { gap0[j] = Math.max(0, R.need[j] - R.X[j]); gap[j] = o.fix.long ? Math.max(0, Q.W[j] - R.X[j] * R.long[j]) / R.tw[j] : gap0[j]; }       // people missing at that year's week: before and after some keep longer weeks
    // a job's people are shared over its services in line with the work there that year
    for (let t = 0; t < T; t++) for (let i = 0; i < n; i++) {
      const j = t * n + i; let tot = 0; for (let k = z.ix[i]; k < z.ix[i + 1]; k++) tot += z.sx[k] * Q.Vol[t * m + z.si[k]];
      for (let k = z.ix[i]; k < z.ix[i + 1]; k++) { const c = t * m + z.si[k], f = tot > 0 ? z.sx[k] * Q.Vol[c] / tot : 0; need[c] += f * R.need[j]; miss[c] += f * gap[j]; lack[c] += f * gap0[j]; many[c] += f * Math.max(0, R.X[j] - R.need[j]); if (o.fix.long && R.long[j] > R.tw[j] * 1.02) lng[c] += f * R.X[j]; }
    }
    const base = res.base, goal = R.goalW, year = [], out = { T, n, m, base, count: o.count, fix: o.fix, a, z, id: s.c.id, k: Q.k, raw: Q.raw, low: Q.low, softTime: Q.q, unplaced: Q.left, W: Q.W, body: Q.Mb, soft: Q.Ms, tw: R.tw, long: R.long, need: R.need, have: R.X, gap, gap0, week: R.week, join: R.join, seats: R.seats, extra: R.extra, goalW: goal, tw0: O.h[0], sv: { need, miss, lack, many, long: lng } };
    for (let t = 0; t < T; t++) year.push(base + t); out.year = year;
    // when does everything stand? The engine's date, the date with enough hours, the date with enough people in every service we cannot do without
    let t0 = -1; for (let t = 0; t < T; t++) if (O.h[t] <= goal * 1.004) { t0 = t; break; }
    const good = t => { if (R.week[t] > goal * 1.01) return false; for (let c = 0; c < m; c++) if (z.S[c][2] && lacks(out, c, t) > a.open) return false; return true; };
    out.plan = t0 < 0 ? null : base + t0; let d = null; if (t0 >= 0) for (let t = t0; t < T; t++) { let all = true; for (let u = t; u < Math.min(T, t + 4); u++) if (!good(u)) { all = false; break; } if (all) { d = base + t; break; } }
    out.date = d; out.by = z.S.map((q, c) => { if (!q[2] || t0 < 0) return null; for (let t = t0; t < T; t++) { let all = true; for (let u = t; u < Math.min(T, t + 4); u++) if (lacks(out, c, u) > a.open) all = false; if (all) return base + t; } return Infinity; });
    return out;
  }
  // share of the work of service c in year t that nobody is there to do
  const lacks = (r, c, t) => { const x = r.sv.need[t * r.m + c]; return x > 0 ? r.sv.lack[t * r.m + c] / x : 0; };         // the same if everybody had the plan's short week
  const short = (r, c, t) => { const x = r.sv.need[t * r.m + c]; return x > 0 ? r.sv.miss[t * r.m + c] / x : 0; };

  // ---- Reading a run -----------------------------------------------------------------------------------------------------------------------
  // The vital few: which jobs make 80% of the missing work in services we cannot do without, from the start of the plan to the goal.
  function pareto(r, share, from, to) {
    const z = r.z, a = Math.max(2, (from || 2027) - r.base), b = Math.min(r.T - 1, (to || r.plan || 2061) - r.base), L = []; let all = 0;
    for (let i = 0; i < r.n; i++) { let x = 0, top = 0, ty = 0; for (let t = a; t <= b; t++) { const g = r.gap[t * r.n + i] * z.vit[i]; x += g; if (g > top) { top = g; ty = r.base + t; } } all += x; L.push({ i, name: name(i), miss: x, top, year: ty }); }
    L.sort((p, q) => q.miss - p.miss); let c = 0; const few = []; for (const q of L) { if (c >= (share || .8) * all || q.miss <= 0) break; c += q.miss; q.cum = c / all; few.push(q); }
    return { few, all: L, total: all, edge: few.length ? few[few.length - 1].miss : 1, years: b - a + 1 };
  }
  // The services: today, then, what is missing, the worst year.
  function services(r, from, to) {
    const a = Math.max(0, (from || 2027) - r.base), b = Math.min(r.T - 1, (to || r.plan || 2061) - r.base);
    return r.z.S.map((q, c) => { let w = 0, wy = r.base + a, s = 0; for (let t = a; t <= b; t++) { const x = short(r, c, t); s += x; if (x > w) { w = x; wy = r.base + t; } } return { id: q[0], name: q[1], vital: !!q[2], now: r.sv.need[c], then: r.sv.need[b * r.m + c], worst: w, year: wy, mean: s / (b - a + 1), date: r.by[c] }; });
  }
  // Who changes job: people a job loses beyond those who stop working, and where the others go.
  function moves(r, to) {
    const b = Math.min(r.T - 1, (to || r.plan || 2061) - r.base), z = r.z, N0 = r.need, S = z.S.map(() => 0); let down = 0, n0 = 0, n1 = 0; for (let i = 0; i < r.n; i++) { n0 += r.have[i]; n1 += r.have[b * r.n + i]; }
    const L = []; for (let i = 0; i < r.n; i++) { const d = r.have[b * r.n + i] - r.have[i] * n1 / n0; if (d < 0) down -= d; L.push({ i, name: name(i), d, now: r.have[i], then: r.have[b * r.n + i] }); let tot = 0; for (let k = z.ix[i]; k < z.ix[i + 1]; k++) tot += z.sx[k]; for (let k = z.ix[i]; k < z.ix[i + 1]; k++) S[z.si[k]] += d * z.sx[k] / tot; }
    L.sort((p, q) => p.d - q.d); const sv = z.S.map((q, c) => ({ id: q[0], name: q[1], d: S[c] })).sort((p, q) => p.d - q.d); let sd = 0; for (const q of sv) if (q.d < 0) sd -= q.d; let yr = 0; for (let t = 2; t <= b; t++) { let x = 0; for (let i = 0; i < r.n; i++) x += Math.max(0, r.have[(t - 1) * r.n + i] - r.have[t * r.n + i]); yr = Math.max(yr, x); }
    return { people: down, betweenServices: sd, share: down / n1, worstYear: yr, losing: L.slice(0, 12), gaining: L.slice(-12).reverse(), services: sv };
  }
  // The year in which the last home gets there if hospitals, schools, farms and the rest must stay open.
  function date(res, id, opt) { return run(res, id, opt).date; }
  // Training: new people a year in the jobs that need a year or more of school, in services we cannot do without. And what the extra places cost.
  function training(r, year) {
    const z = r.z, at = y => { const t = clamp(y - r.base, 1, r.T - 1); let used = 0, more = 0, pupils = 0; for (let i = 0; i < r.n; i++) if (z.lead[i] >= 1) { const o = z.open[i] * r.need[i] / z.ppl[i], s = r.seats[t * r.n + i]; used += s * z.vit[i]; more += Math.max(0, s - o) * z.vit[i]; pupils += Math.max(0, s - o) * z.vit[i] * z.lead[i]; } return { places: used, more, cost: pupils * r.a.place / 1e3 }; };   // million people a year, $bn a year
    const e = Math.round(year || Math.min(r.date || r.plan || 2061, r.plan || 2061)); let top = at(2027), ty = 2027; for (let y = 2028; y <= e; y++) { const q = at(y); if (q.more > top.more) { top = q; ty = y; } } return { now: at(2026).places, year: ty, places: top.places, more: top.more, cost: top.cost, at };
  }
  // Who keeps a longer week, in services we cannot do without: how many people, how many hours, until when.
  function longer(r) {
    const z = r.z, L = []; for (let t = 2; t < r.T; t++) { let p = 0, h = 0, w = 0; for (let i = 0; i < r.n; i++) { const j = t * r.n + i, q = r.need[j] / Math.max(1e-9, r.have[j]); if (q > 1.02 && z.vit[i] > .5) { const l = Math.min(Math.max(r.tw[j], z.h[i] / z.mean * r.tw0), r.tw[j] * q); p += r.have[j]; h += r.have[j] * l; w += r.have[j] * r.tw[j]; } } L.push({ year: r.base + t, people: p, hours: p ? h / p : 0, plan: p ? w / p : 0 }); }
    return L;
  }

  // ---- One job, for the page and for a story ----------------------------------------------------------------------------------------------------
  const SHORT = { '53-3032': 'Truck drivers', '53-3033': 'Delivery drivers', '31-1120': 'Home care aides', '53-7062': 'Warehouse and loading workers', '43-6014': 'Secretaries', '41-4012': 'Sales representatives', '13-1161': 'Marketing specialists', '25-2031': 'High school teachers', '25-2021': 'Elementary school teachers', '25-9045': 'Teaching assistants', '33-3051': 'Police officers', '53-7065': 'Stockers and order fillers', '35-3023': 'Fast food and counter workers', '37-2011': 'Janitors and cleaners', '43-3031': 'Bookkeepers', '29-2061': 'Practical nurses', '21-1018': 'Mental health counselors', '45-2092': 'Farm workers, crops', '49-3023': 'Car mechanics', '39-5012': 'Hairdressers', '43-9061': 'Office clerks', '47-2073': 'Construction machine operators', '51-2090': 'Factory assemblers', '11-9013': 'Farmers and farm managers', '43-6013': 'Medical secretaries', '35-1012': 'Food service supervisors', '43-1011': 'Office supervisors', '41-1011': 'Shop supervisors', '47-1011': 'Building site supervisors', '49-1011': 'Repair supervisors', '51-1011': 'Factory supervisors', '53-1047': 'Transport supervisors', '55-0000': 'Soldiers', '29-1229': 'Specialist doctors', '29-1216': 'General doctors', '29-1215': 'Family doctors', '25-2011': 'Preschool teachers', '53-3052': 'City bus drivers', '53-3051': 'School bus drivers', '29-2042': 'Emergency medical technicians', '21-1021': 'Family and school social workers', '25-2052': 'Special education teachers, elementary', '25-2058': 'Special education teachers, high school', '11-9031': 'Childcare managers', '11-9032': 'School principals', '27-1014': 'Animators and effects artists', '13-1082': 'Project managers', '17-2112': 'Industrial engineers', '41-3091': 'Sales representatives, services', '39-9031': 'Fitness trainers', '29-1171': 'Nurse practitioners', '43-4171': 'Receptionists', '47-2152': 'Plumbers', '51-4121': 'Welders', '49-9021': 'Heating and cooling mechanics', '49-3031': 'Bus and truck mechanics', '49-9071': 'Maintenance workers', '41-3031': 'Financial sales agents', '43-6011': 'Executive assistants', '11-9141': 'Property managers', '35-9031': 'Restaurant hosts', '35-9011': 'Dining room attendants', '21-1012': 'School and career counselors', '51-9061': 'Quality inspectors', '43-5071': 'Shipping and stock clerks', '11-3021': 'IT managers', '29-1249': 'Surgeons, other', '15-1244': 'Network administrators', '13-1031': 'Claims adjusters', '47-2141': 'Painters', '53-3054': 'Taxi and ride drivers', '37-3011': 'Gardeners and landscapers', '53-7051': 'Forklift drivers', '35-2014': 'Restaurant cooks', '35-2011': 'Fast food cooks', '35-2012': 'Cafeteria cooks', '29-1021': 'Dentists', '43-5052': 'Mail carriers', '53-3031': 'Drivers who sell', '27-1011': 'Art directors' };
  const name = i => { if (SHORT[Z.J[i][0]]) return SHORT[Z.J[i][0]]; const t = Z.J[i][1].replace(/,? except .*$/i, '').replace(/, all other$/i, ', other').replace(/ and (forestry|related) .*$/i, ''); return t; };
  function job(r, i, year) {
    const z = r.z, t = clamp(Math.round(year) - r.base, 0, r.T - 1), j = t * r.n + i, h = r.fix.long ? r.long[j] : r.tw[j], j1 = r.n + i, W0 = r.W[i] / r.have[i], human = z.J[i][C.p], m = r.body[j], s = r.soft[j];
    return { i, name: name(i), code: z.J[i][0], year: r.base + t, hours: h, hours0: r.tw[i], machine: m, software: s, human: 1 - m - s, folk: human, people: r.need[j] * 1e6, have: r.have[j] * 1e6, people0: r.need[i] * 1e6, missing: r.gap[j] * 1e6, over: Math.max(0, r.have[j] - r.need[j]) * 1e6, pay: z.J[i][C.pay], edu: D.edu[z.J[i][C.edu]], years: z.J[i][C.yr], age: z.J[i][C.age], old: z.J[i][C.old], services: servicesOf(i), load: r.W[j] / r.W[i], join: z.open[i] * 1e3, quit: z.exit[i] + z.leave[i] };
  }
  function servicesOf(i) { const z = prep(), L = []; for (let k = z.ix[i]; k < z.ix[i + 1]; k++) L.push([z.S[z.si[k]][1], z.sx[k], z.S[z.si[k]][0], z.S[z.si[k]][2]]); return L.sort((a, b) => b[1] - a[1]); }

  // ---- Finding a job from what people type ---------------------------------------------------------------------------------------------------------
  const COMMON = { 'truck driver': '53-3032', trucker: '53-3032', 'lorry driver': '53-3032', 'delivery driver': '53-3033', driver: '53-3032', 'uber driver': '53-3054', 'taxi driver': '53-3054', nurse: '29-1141', rn: '29-1141', doctor: '29-1216', physician: '29-1216', gp: '29-1215', teacher: '25-2021', 'school teacher': '25-2021', 'high school teacher': '25-2031', professor: '25-1199', waitress: '35-3031', waiter: '35-3031', server: '35-3031', programmer: '15-1252', coder: '15-1252', developer: '15-1252', 'software engineer': '15-1252', cook: '35-2014', chef: '35-1011', cashier: '41-2011', cleaner: '37-2011', janitor: '37-2011', maid: '37-2012', cop: '33-3051', police: '33-3051', 'police officer': '33-3051', firefighter: '33-2011', fireman: '33-2011', farmer: '11-9013', 'farm worker': '45-2092', builder: '47-2061', 'construction worker': '47-2061', carpenter: '47-2031', plumber: '47-2152', electrician: '47-2111', mechanic: '49-3023', lawyer: '23-1011', accountant: '13-2011', bookkeeper: '43-3031', secretary: '43-6014', receptionist: '43-4171', 'office worker': '43-9061', manager: '11-1021', ceo: '11-1011', boss: '11-1021', hairdresser: '39-5012', barber: '39-5011', barista: '35-3023', 'fast food': '35-3023', 'factory worker': '51-2090', 'warehouse worker': '53-7062', 'amazon warehouse': '53-7065', caregiver: '31-1120', carer: '31-1120', 'home aide': '31-1120', babysitter: '39-9011', nanny: '39-9011', 'daycare worker': '39-9011', designer: '27-1024', artist: '27-1013', musician: '27-2042', writer: '27-3043', journalist: '27-3023', soldier: '55-0000', army: '55-0000', military: '55-0000', veteran: '55-0000', pilot: '53-2011', dentist: '29-1021', vet: '29-1131', pharmacist: '29-1051', scientist: '19-1042', engineer: '17-2141', architect: '17-1011', 'real estate agent': '41-9022', realtor: '41-9022', salesman: '41-2031', 'shop assistant': '41-2031', retail: '41-2031', 'sales associate': '41-2031', banker: '13-2072', 'bank teller': '43-3071', 'social worker': '21-1021', therapist: '21-1018', pastor: '21-2011', priest: '21-2011', gardener: '37-3011', landscaper: '37-3011', 'security guard': '33-9032', postman: '43-5052', mailman: '43-5052', 'mail carrier': '43-5052', 'bus driver': '53-3052', paramedic: '29-2043', welder: '51-4121', roofer: '47-2181', miner: '47-5041', 'call center': '43-4051', 'customer service': '43-4051', 'data scientist': '15-2051', marketer: '13-1161', 'marketing manager': '11-2021', 'fitness trainer': '39-9031', 'personal trainer': '39-9031', 'gym owner': '39-9031', coach: '27-2022', actor: '27-2011', photographer: '27-4021', 'video editor': '27-4032', 'motion designer': '27-1014', animator: '27-1014', butcher: '51-3021', baker: '51-3011', 'grocery clerk': '53-7065', 'flight attendant': '53-2031', 'teaching assistant': '25-9045', librarian: '25-4022', judge: '23-1023', politician: '11-1031', mayor: '11-1031', 'nursing assistant': '31-1131', cna: '31-1131', surgeon: '29-1249', 'physical therapist': '29-1123', 'tractor driver': '45-2091', machinist: '51-4041', trainer: '39-9031', 'garbage collector': '53-7081', 'trash collector': '53-7081', 'tattoo artist': '27-1019', 'youtuber': '27-2099', influencer: '27-2099' };
  const NONE = [['Student', /^(students?|pupils?|college( student)?|university student|high school( student)?|i study.*|school kid|kid|child|teenager)$/], ['At home with children', /^((stay ?at ?home )?(mom|mum|mommy|mother|dad|father|parent)s?|stay(ing|s)?[ -]?(at[ -]?)?home.*|homemaker|house ?wife|house ?husband|at home)$/], ['Retired', /^(retired?\b.*|pensioner|grand(ma|pa|mother|father))$/], ['Looking for work', /^(unemployed|no job|jobless|looking for.*|between jobs|nothing|none|laid off)$/], ['Not able to work', /^(disabled|on disability|sick|ill|not able.*)$/]];
  let IXF = null;
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(), stem = w => w.length > 4 ? w.replace(/wives$/, 'wife').replace(/(ies)$/, 'y').replace(/(sses)$/, 'ss').replace(/([^s])s$/, '$1') : w;
  function find(text, max) {
    const z = prep(), q = norm(text); if (!q) return [];
    if (!IXF) IXF = z.J.map((j, i) => ({ i, t: norm(name(i)), a: (j[C.alt] || '').split('|').map(norm).filter(Boolean), n: j[C.n], w: norm(j[1]).split(' ').map(stem) }));
    const out = [], seen = new Set(), add = (i, as) => { if (seen.has(i)) return; seen.add(i); out.push({ i, name: name(i), as: as || '', code: z.J[i][0], people: z.J[i][C.n] * 1e3 }); };
    for (const [nm, re] of NONE) if (re.test(q) || q.length > 2 && norm(nm).startsWith(q)) out.push({ i: -1, name: nm, none: true, as: '', people: 0 });
    const at = c => z.J.findIndex(j => j[0] === c); if (COMMON[q]) add(at(COMMON[q]), q); else for (const k in COMMON) if (q.length > 2 && k.startsWith(q)) { add(at(COMMON[k]), k); if (out.length > 3) break; }
    const ws = q.split(' ').map(stem), L = []; for (const x of IXF) { let s = 0, as = ''; if (x.t === q) s = 100; else if (x.t.startsWith(q)) s = 60; else { const hit = ws.filter(w => x.w.some(v => v === w)).length, part = ws.filter(w => w.length > 2 && x.w.some(v => v.startsWith(w))).length; if (hit === ws.length) s = 45; else if (part === ws.length) s = 34; const al = x.a.find(b => b === q) || (q.length > 2 && x.a.find(b => b.startsWith(q) || b.split(' ').map(stem).join(' ') === ws.join(' '))); if (al && s < 50) { s = Math.max(s, al === q ? 50 : 36); as = al; } if (!s && ws.length > 1 && hit) s = 10 * hit / ws.length; } if (s) L.push([s + Math.log10(1 + x.n) * 3, x.i, as]); }
    L.sort((a, b) => b[0] - a[0]); for (const [, i, as] of L) { if (out.length >= (max || 8)) break; add(i, as); } return out.filter(q => q.i !== -1 || q.none).slice(0, max || 8);
  }

  // ---- Other countries: only 14 kinds of work are known (ILO). Hours by kind and year, no people trained or missing --------------------------------------
  // What each of the 14 kinds is made of comes from the American jobs in the matching services. sec: data/sectors.json.
  const ILO = { a: ['farm'], b: ['power'], c: ['make', 'food'], de: ['water', 'power'], f: ['build'], g: ['shopf', 'shopo', 'fix'], hj: ['truck', 'soft', 'art'], i: ['rest'], k: ['bank'], lmn: ['office', 'sci', 'rent', 'clean'], o: ['gov', 'safe', 'army'], p: ['school', 'uni'], q: ['hosp', 'doct', 'care', 'child'], rstu: ['art', 'club', 'fix'] };
  function sectors(res, id, sec, A) {
    const z = prep(), a = Object.assign({}, A0, A), s = find1(res, id), O = s.out, T = O.h.length, K = sec.k, sh = (sec.c[id] || sec.c[s.c.par] || sec.c.USA)[0], p = res.p, si = Object.fromEntries(z.S.map((q, i) => [q[0], i]));
    const mix = K.map(k => { const g = ILO[k].map(x => si[x]), r = { w: 0, b: 0, t: 0, p: 0, ai: 0, g: 0, el: 0 }; for (let i = 0; i < z.n; i++) for (let j = z.ix[i]; j < z.ix[i + 1]; j++) if (g.includes(z.si[j])) { const x = z.w[i] * z.sx[j], S = z.S[z.si[j]]; r.w += x; r.b += x * z.b[i]; r.t += x * z.t[i]; r.p += x * z.p[i]; r.ai += x * z.ai[i]; r.g += x * Math.max(0, S[6]); r.el += x * S[4]; } for (const q of ['b', 't', 'p', 'ai', 'g', 'el']) r[q] /= r.w; return r; });
    let tools = 0, aiG = 0; const H = K.map(() => new Float64Array(T)), k = new Float64Array(T), depend = t => { const w = s.c.wa[t]; return (1 - w) / w; };
    for (let t = 0; t < T; t++) {
      const yr = res.base + t, ar = clamp((yr - 2025) / 5, 0, 1); if (t > 0) { const g = Math.log(O.hourly[t] / O.hourly[t - 1]) * .5; tools += Math.max(0, g) / .016 * a.tools; aiG += p.ai * ar / (1 - p.alpha); }
      const pop = s.c.pop[t] / s.c.pop[0], Yt = O.Y[t] / O.Y[0], D0 = K.map(x => pop * (x === 'q' ? Math.pow(depend(t) / depend(0), .7) : 1)); let lo = .02, hi = 90; for (let j = 0; j < 44; j++) { const x = Math.sqrt(lo * hi); let y = 0; K.forEach((q, i) => { y += sh[i] * D0[i] * Math.pow(x, mix[i].el); }); if (y > Yt) hi = x; else lo = x; }
      const V = K.map((q, i) => sh[i] * D0[i] * Math.pow(lo, mix[i].el) * Math.exp(-mix[i].g / 100 * tools)), want = 1 - Math.exp(-aiG); let x0 = 0, x1 = a.soft; for (let j = 0; j < 24; j++) { const x = (x0 + x1) / 2; let y = 0; mix.forEach((m, i) => { y += sh[i] * Math.min(.9 * m.t, m.ai * x); }); if (y > want) x1 = x; else x0 = x; }
      const sw = mix.map(m => Math.min(.9 * m.t, m.ai * x0)), VT = V.reduce((q, v, i) => q + v * (1 - sw[i]), 0), goal = O.rob[t] / 100 * VT; let r0 = 0, r1 = 60; for (let j = 0; j < 30 && goal > 0; j++) { const x = (r0 + r1) / 2; let y = 0; mix.forEach((m, i) => { y += V[i] * m.b * a.reach * (1 - Math.exp(-x * (1 - m.p) * (1 - m.p))); }); if (y > goal) r1 = x; else r0 = x; }
      const h = V.map((v, i) => v * (1 - sw[i] - mix[i].b * a.reach * (1 - Math.exp(-r0 * (1 - mix[i].p) * (1 - mix[i].p))))), tot = h.reduce((q, v) => q + v, 0), eng = O.net[t] * O.h[t] / (O.net[0] * O.h[0]); k[t] = eng / tot; h.forEach((v, i) => { H[i][t] = v * k[t] * O.net[0] * O.h[0] / O.h[t]; });
    }
    return { k: K, need: H, factor: k, base: res.base, T, only14: true };             // need: million people at that year's week
  }

  const api = { version: '5.0', load, run, demand, date, short, pareto, services, moves, training, longer, lacks, job, find, sectors, name: i => { prep(); return name(i); }, prep, ASSUME, A0, FIX, C, get data() { prep(); return D; } };
  if (NODE) module.exports = api; else root.OpenWork = api;
})(typeof self !== 'undefined' ? self : this);
