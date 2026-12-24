/*
  Open Hours, the money side: prices, interest rates and public debt around a finished engine run. United States only for now.
  MIT licence. No dependencies. One run takes well under a millisecond. Equations, sources and tests: docs/MONEY.md. Independent twin: python/money.py.

  One quarter, in plain words:
    1. The plan's payments, services and taxes change what people buy. Short weeks and robots change what can be made. The difference is the gap.
    2. Prices follow what people expect, last year's prices, the gap, and pay that does not keep up with what people are used to.
    3. The central bank moves its rate with prices and the gap. The ten-year rate follows, and rises with public debt.
    4. Higher rates slow buying, and make the debt dearer.
  The demand side answers standard shocks the way the Federal Reserve's own model FRB/US does. The price side is estimated on 1965 to 2026.
*/
(function (root) {
  'use strict';
  // The next line is written by pipeline/money.py. Do not edit it by hand.
  const D = {"coef":{"c1":1.2195,"c2":-0.3204,"s":0.0915,"s0":0.0963,"k":0.0296,"m0":0.1444,"mL":1.3,"wd":1.0367,"mg":0.7526,"w":0.3188,"nx":0.0167,"nf":0.0017,"v":0.3,"om":0.08,"a1":0.5625,"a4":0.2698,"kap":0.0135,"hot":0.1471,"wr":0.04,"keep":0.9873,"asp0":1.8275,"cons":0.68,"th":0.05,"psi":0.05,"star":2.0,"rho":0.85,"fp":0.5,"fy":1.0,"floor":0.1,"phi":0.05,"give":3.405,"r0":1.2,"g0":2.2,"cg":0.5,"dl":0.02,"tp0":1.0,"e10":0.6402,"fade":0.9125,"move":0.2,"own":5.5,"uc":11.0,"al":0.35,"oa":0.5509,"ob":-0.2736,"half":0.5,"pd":1.85,"st":0.5,"roll":0.0811,"wt":0.5,"D0":100.1,"cap0":12.8,"lb":0.0514,"bb":0.5,"rb":0.06,"need":10.0,"tight":0.1,"mult":1.0,"inv":0.5,"ws":0.3,"wl":0.5},"start":{"infl":[3.118,2.37,2.558,2.669,4.095,4.888],"rate":[4.33,4.33,4.296,3.898,3.64,3.631],"ten":[4.489,4.407,4.29,4.144,4.246,4.483],"unemp":[4.215,4.246,4.379,4.513,4.336,4.274],"gap":[-0.355,-0.267,-0.284,-0.257,-0.228,-0.165],"debt":[99.4,99.4,99.4,99.5,99.8,100.1],"bill":[3.466,3.518,3.643,3.571,3.438,3.453],"sell":[6.07,5.83,5.48,5.02,5.2,5.02],"cap":[12.8,12.8,12.8,12.8,12.8,12.8],"lost":[0.0,0.0,0.0,0.0,0.0,0.0]},"state":{"gap":[-0.284,-0.257,-0.228,-0.165],"core":[2.614,2.459,3.861,3.26],"R":3.631,"T":4.483,"A":2.22,"ug":0.074,"av":3.45},"shock":{"oil":{"name":"Oil shock, as in 1973","ed":[0.53,-1.02,-0.31,-1.05,-1.47,-2.03],"ec":[0.21,1.12,3.14,2.6,-0.12,-1.18],"eh":[2.57,4.93,1.36,-0.62,0.39,-0.29],"dd":[-0.92,-1.52,-1.86,-2.73,-2.67,-2.45,0.91,-1.2,-0.95]},"crash":{"name":"Banking crash, as in 2008","ed":[-0.84,-0.83,-1.4,-2.67,-2.08,-1.31,-1.3,-0.78,-1.27,-0.82,-0.6,-1.16],"ec":[-0.62,-0.58,0.15,-2.4,-0.53,1.01,0.01,1.24,-0.65,-0.4,-0.69,0.28],"eh":[1.13,2.2,2.21,-6.12,-2.71,0.03,1.33,0.59,0.18,-0.46,0.16,1.29],"dd":[0.16,2.37,0.75,0.08,2.1,3.27,3.19,3.02,3.56,3.45,3.57,3.46,2.9,3.14,2.76,2.92,2.84,2.73,2.56,2.25]},"virus":{"name":"Pandemic, as in 2020","ed":[-2.72,-6.54,5.47,0.83,-0.82,0.34],"ec":[0.16,-2.53,2.85,-0.49],"eh":[-0.41,-0.89,0.17,0.24],"dd":[-1.43,16.74,7.89,2.81,12.61,8.87,4.34,1.81]},"wave":{"name":"Price wave, as in 2021","ec":[1.44,3.15,0.34,1.07,1.38,-0.4,0.8,-0.41,-0.09,-0.28],"eh":[1.21,0.28,0.69,1.55,1.52,2.38,-0.47,-0.5,-0.77,-1.03]},"strike":{"name":"Bond buyers want 2 points more","bond":[2,4,20,8]},"flight":{"name":"Money leaves the country","flee":[1,4,20,8],"fx":[-34.0,12,20,20]},"gives":{"name":"The central bank gives in","weak":[60]}}};/*DATA*/
  const A0 = D.coef, FIRST = ['div', 'kind', 'rest', 'world', 'fund', 'pay', 'extra', 'tax', 'land', 'carb'], RHO0 = 2025;
  // low and high value of what we do not know well. The fan draws from these.
  const RANGE = { wr: [0, .2], mult: [.8, 1.8], inv: [.2, .7], hot: [.05, .25], kap: [0, .06], dl: [.01, .04], cg: [0, 1], move: [0, .6], v: [.2, 1], th: [.02, .08], half: [0, 1], wl: [.2, .8], roll: [.06, .11], s: [.06, .14] };
  const FIX = {
    pact: { name: 'A pay deal', note: 'Shorter weeks in return for modest pay rises, as in the Netherlands in 1982' },
    slow: { name: 'Start slower', note: 'Payments and taxes take twice as long to build up. The work week follows its own path' },
    first: { name: 'Tax first, pay later', note: 'The dividend starts two years after the taxes. The money pays down debt' },
    buffer: { name: 'Buffer fund', note: 'Holds back up to a quarter of the dividend when prices run hot, and pays it out in a slump' },
    early: { name: 'Central bank acts early', note: 'It reacts twice as hard to prices, and sooner' }
  };
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, T0 = 2025;
  const isUS = (res, id) => { if (id === 'USA' || /^US-/.test(id)) return true; const s = res.S.find(q => q.c.id === id); return !!(s && s.c.par === 'USA'); };

  // ---- the plan's budget in % of output, read off the engine's yearly results
  function flows(res, s) {
    const o = s.out, n = o.Y.length, p = res.p, f = { g: [], made: [], u: [] }, start = res.opt.start; for (const k of FIRST) f[k] = new Float64Array(n); let F0 = 0, w0 = 0;
    for (let t = 0; t < n; t++) {
      const pc = 100 / o.ypc[t], up = t ? o.Y[t] / o.Y[t - 1] : 1, F = o.fundpc[t] * pc, w = Math.log(o.Y[t] / o.net[t]);
      f.div[t] = .7 * o.divd[t] * pc; f.kind[t] = o.svc[t] * pc; f.tax[t] = o.surtax[t]; f.land[t] = o.landrev[t]; f.carb[t] = o.carbon[t]; f.u.push(o.u[t]);
      f.fund[t] = Math.max(0, (t ? F * up - F0 * (1 + p.fundRet) : F) + o.payout[t]); F0 = F;
      const eff = t ? o.debt[t - 1] * 1.018 / up + 1.85 - o.debt[t] : 0; f.extra[t] = Math.max(0, o.surtax[t] + o.landrev[t] + o.carbon[t] + o.payout[t] + o.saved[t] - o.cost[t]); f.pay[t] = eff - f.extra[t];
      const left = Math.max(0, o.cost[t] - f.div[t] - f.kind[t] - f.fund[t] - f.pay[t]); f.world[t] = Math.min(left, 2 * (res.L.world || 0) * clamp((T0 + t - start + 1) / 6, 0, 1)); f.rest[t] = left - f.world[t];
      f.g.push(100 * Math.log(up)); f.made.push(t ? 100 * (w - w0) : 0); w0 = w;
    }
    f.g[0] = f.g[1]; f.made[0] = f.made[1]; return f;
  }
  function mend(f, fix, start) {
    const s = start - T0;
    if (fix.slow) for (const k of FIRST) { const a = f[k]; f[k] = a.map((v, y) => { if (y < s) return v; const x = s - 1 + (y - s + 1) / 2, i = Math.floor(x); return a[i] + (x - i) * ((i + 1 < a.length ? a[i + 1] : a[i]) - a[i]); }); }
    if (fix.first) { const a = f.div, late = a.map((v, y) => y < 2 ? 0 : a[y - 2]); f.extra = f.extra.map((v, y) => v + a[y] - late[y]); f.div = late; }
    return f;
  }
  // a level reaches its yearly figure in the last quarter of the year
  const lev = a => { const o = new Float64Array(a.length * 4); for (let y = 0; y < a.length; y++) for (let k = 0; k < 4; k++) { const b = y ? a[y - 1] : a[0]; o[4 * y + k] = b + (a[y] - b) * (k + 1) / 4; } return o; };
  const bump = (at, up, hold, down) => t => { const k = t - at + 1; if (k <= 0) return 0; return clamp(Math.min(k / up, down ? (up + hold + down + 1 - k) / down : 1), 0, 1); };

  // ---- the model. q: functions or arrays by quarter. s0: the state it starts from. n: quarters.
  const OUT = ['gap', 'core', 'infl', 'rate', 'ten', 'ug', 'A', 'debt', 'bill', 'sell', 'cap', 'lost', 'rx', 'push', 'f'];
  function sim(q, A, s0, n) {
    const O = {}; for (const k of OUT) O[k] = new Float64Array(n); const v = (k, t) => q[k] ? q[k][t] : 0, { al, s } = A, lift = al / (1 - al) / A.uc * 100;
    let [g4, g3, g2, g1] = s0.gap, [p4, p3, p2, p1] = s0.core, { R, T, A: X, rx, rs, ug, ge, asp, D: B, av, e10 } = s0, x1 = g1, x2 = g2, c = 0, N0 = 0, lost = 0, fx = 0, cap = A.cap0, Tb = T, rl = T - X - rs - A.tp0, rr = R - X - rs;
    for (let t = 0; t < n; t++) {
      const flee = v('flee', t) + (q.sur ? A.move * A.own * q.sur[t] / 100 : 0), dl = (lift * flee - lost) / 48; lost += dl; const g = q.g[t] - 4 * dl;
      // what is bought against what can be made
      const x = A.c1 * x1 + A.c2 * x2 - s * rl - A.s0 * rr + A.v * (ge - g) / 4 - A.tight * Math.max(0, A.need - cap) - A.nx * fx + v('ed', t); x2 = x1; x1 = x; const dfx = v('fx', t); fx = dfx;
      let py = (p1 + p2 + p3 + p4) / 4; const flex = q.buffer ? -v('div', t) * clamp(.125 * (g1 + py - A.star), -.25, .25) : 0, N = v('N', t) + A.wd * flex; c += A.k * (A.mL * N - c) + A.m0 * (N - N0); N0 = N;
      const f = A.mult * (A.mg * (v('G', t) + v('I', t)) + c), y = f + x, gb = (g1 + g2 + g3 + g4) / 4;
      // prices
      let push = 0; if (q.th) { push = A.wr * (asp - q.th[t]); asp += (1 - A.keep) * (q.th[t] - asp); }
      const p = X + A.a1 * (p1 - X) + A.a4 * (py - X) + A.kap * gb + A.hot * Math.max(0, gb) + push - A.nf * dfx + v('ec', t), weak = v('weak', t); X += A.th * (p1 - X) + A.psi * (1 - weak) * (A.star - X); p4 = p3; p3 = p2; p2 = p1; p1 = p; py = (p1 + p2 + p3 + p4) / 4;
      // the neutral rate, the central bank, the ten-year rate
      ge += A.om * (g - ge); const r0 = rs; rs = A.r0 + A.cg * (ge - A.g0) + A.dl * Math.min(150, B - A.D0); rx += rs - r0;
      R = Math.max(A.floor, A.rho * R + (1 - A.rho) * (rx + py + A.fp * (py - A.star) + A.fy * y - A.give * weak)) + v('er', t); rx += A.phi * (R - X - rx) * (1 - weak); e10 *= A.fade; T = A.w * R + (1 - A.w) * (rx + X) + A.tp0 + e10 + flee + v('bond', t) + v('et', t); rl = T - X - rs - A.tp0; rr = R - X - rs;
      // work, debt, banks
      ug = A.oa * ug + A.ob * y; const grow = 1 + (g + 4 * (y - g1) + p) / 400, bill = av * B / 100; av += A.roll * (A.wt * T + (1 - A.wt) * R - av); const old = B / grow; B = B * (1 + av / 400) / grow + (A.pd - v('eff', t) + flex + v('dd', t) - A.st * y) / 4;
      Tb += .25 * (T - Tb); cap += -A.lb * Math.max(0, ug) - A.bb * (T - Tb) / 4 - A.rb * (cap - A.cap0); g4 = g3; g3 = g2; g2 = g1; g1 = y;
      O.gap[t] = y; O.core[t] = p; O.infl[t] = p + v('eh', t) + v('carb', t); O.rate[t] = R; O.ten[t] = T; O.ug[t] = ug; O.A[t] = X; O.debt[t] = B; O.bill[t] = bill; O.sell[t] = 4 * (B - old); O.cap[t] = cap; O.lost[t] = lost; O.rx[t] = rx; O.push[t] = push; O.f[t] = f;
    }
    return O;
  }

  // ---- around a finished engine run. opt: { shock: [{ id, year, size }], fix: { pact: 1 }, A: { … }, off: { spend: 1 }, add: { ed: [...] } }
  function run(res, id, opt) {
    if (!res || !isUS(res, id)) return null; const s = res.S.find(q => q.c.id === 'USA'); if (!s) return null;
    const o = opt || {}, fix = o.fix || {}, off = o.off || {}, A = Object.assign({}, A0, o.A || {}), start = res.opt.start, f = mend(flows(res, s), fix, start), H = D.start, q0 = H.infl.length, n = 4 * f.g.length - q0; if (fix.early) { A.fp = 1; A.rho = .7; } if (fix.pact) A.wr *= .25;
    const Q = {}; for (const k of FIRST) Q[k] = lev(f[k]).subarray(q0 - 1);                                  // [0] is the quarter before the first one
    const arr = fn => { const a = new Float64Array(n); for (let i = 0; i < n; i++) a[i] = fn(i); return a; }, y = i => i + q0 >> 2, q = { g: arr(i => f.g[y(i)]), sur: arr(i => Q.tax[i + 1]), buffer: fix.buffer, div: arr(i => Q.div[i + 1]) };
    q.eff = arr(i => Q.pay[i + 1] + Q.extra[i + 1]); q.G = arr(i => off.spend ? 0 : Q.kind[i + 1] + Q.rest[i + 1] + A.ws * Q.world[i + 1]); q.I = arr(i => off.spend ? 0 : A.inv * (Q.fund[i + 1] + Q.pay[i + 1])); q.N = arr(i => off.spend ? 0 : A.wd * Q.div[i + 1] - Q.tax[i + 1] - A.wl * Q.land[i + 1] - Q.carb[i + 1]);
    if (!off.wish) q.th = arr(i => f.made[y(i)] + 400 * Math.log((1 - Q.tax[i + 1] / 100) / (1 - Q.tax[i] / 100))); q.carb = arr(i => off.carb ? 0 : 4 * (Q.carb[i + 1] - Q.carb[i]) / A.cons);
    for (const k of ['ed', 'ec', 'eh', 'dd', 'bond', 'flee', 'fx', 'weak']) q[k] = new Float64Array(n);
    for (const h of [].concat(o.shock || [])) {
      const d = D.shock[h.id], z = h.size == null ? 1 : h.size, at = 4 * (h.year - T0) - q0; if (!d) continue;
      for (const k of ['ed', 'ec', 'eh', 'dd']) (d[k] || []).forEach((v, i) => { if (at + i >= 0 && at + i < n) q[k][at + i] += v * z; });
      for (const k of ['bond', 'flee', 'fx']) if (d[k]) { const b = bump(at, d[k][1], d[k][2], d[k][3]); for (let i = 0; i < n; i++) q[k][i] += z * d[k][0] * b(i); }
      if (d.weak) for (let i = Math.max(0, at); i < Math.min(n, at + d.weak[0]); i++) q.weak[i] = Math.min(1, q.weak[i] + z);
    }
    for (const k in o.add || {}) { const a = o.add[k]; q[k] = q[k] ? q[k].map((v, i) => v + (a[i] || 0)) : a; }
    const S = Object.assign({}, D.state, { asp: A.asp0, ge: A.g0, rs: A.r0, rx: A.r0, e10: A.e10, D: A.D0 }), O = sim(q, A, S, n), T = f.g.length;
    O.unemp = arr(i => Math.max(1, 4.2 + A.half * (f.u[y(i)] - 4.2) + O.ug[i])); const all = (k, i) => i < q0 ? H[k][i] : O[k][i - q0], mean = k => { const a = new Array(T); for (let t = 0; t < T; t++) a[t] = (all(k, 4 * t) + all(k, 4 * t + 1) + all(k, 4 * t + 2) + all(k, 4 * t + 3)) / 4; return a; };
    const r = { base: T0 }; for (const k of ['infl', 'rate', 'ten', 'unemp', 'gap', 'bill', 'sell', 'cap', 'lost']) r[k] = mean(k); r.debt = r.infl.map((_, t) => all('debt', 4 * t + 3)); let i = 2; for (let t = 3; t < T; t++) if (r.infl[t] > r.infl[i]) i = t; r.peak = { infl: r.infl[i], year: T0 + i }; r.q = O; r.first = q0; return r;
  }

  // ---- one plain sentence each. Prices: watch above 3% a year, danger above 5%. Debt: watch when interest costs more than it ever did since 1965 (4.5% of output, 1991), danger at twice that, or 50 points more debt by 2055.
  const f1 = v => (Math.round(v * 10) / 10).toFixed(1), f0 = v => String(Math.round(v)), END = 2060 - T0;
  function say(r) {
    if (!r) return null; const p = r.peak.infl, y = r.peak.year, lp = p > 5 ? 2 : p > 3 ? 1 : 0, at = (a, sg) => { let b = 2; for (let t = 3; t <= END; t++) if (sg * a[t] > sg * a[b]) b = t; return b; }, b = at(r.bill, 1), d = 2055 - T0, up = r.debt[d] - r.debt[0], ld = r.bill[b] > 9 || up > 50 ? 2 : r.bill[b] > 4.5 || up > 15 ? 1 : 0, low = at(r.gap, -1), top = at(r.rate, 1);
    return { prices: { level: lp, text: `Prices rise ${f1(p)}% a year at worst, in ${y}` + (lp === 2 ? '. That hurts everyone on fixed pay.' : lp ? ': more than the 2% goal, far less than in the 1970s.' : ': close to the 2% goal.') },
      debt: { level: ld, text: `Public debt goes from ${f0(r.debt[0])}% to ${f0(r.debt[d])}% of a year's output by 2055.` }, bill: { most: r.bill[b], year: T0 + b }, rate: { most: r.rate[top], year: T0 + top }, slump: { level: r.gap[low] < -4 ? 2 : r.gap[low] < -2 ? 1 : 0, year: T0 + low, gap: r.gap[low] } };
  }
  // what pushes prices above today's rules in one year: each part taken out in turn
  function why(res, today, id, opt, year) {
    const o = opt || {}, r = run(res, id, o), z = run(today, id, { shock: o.shock, A: o.A }), t = (year || r.peak.year) - T0, w = off => r.infl[t] - run(res, id, Object.assign({}, o, { off })).infl[t], all = r.infl[t] - z.infl[t], a = { spend: w({ spend: 1 }), wish: w({ wish: 1 }), carb: w({ carb: 1 }) }; a.wish -= z.infl[t] - run(today, id, { shock: o.shock, A: o.A, off: { wish: 1 } }).infl[t]; a.rest = all - a.spend - a.wish - a.carb; return Object.assign({ year: T0 + t, all }, a);
  }
  // 8 in 10 of `n` tries: assumptions drawn from RANGE, and luck drawn in blocks of 2 years from what our equations missed between 1985 and 2026
  function fan(res, id, opt, luck, n) {
    const o = opt || {}, N = n || 160; let s = 20261224; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647, K = ['infl', 'rate', 'ten', 'debt', 'unemp'], all = {}; let T = 0, over = 0; for (const k of K) all[k] = [];
    for (let j = 0; j < N; j++) {
      const A = Object.assign({}, o.A); for (const k in RANGE) { const [a, b] = RANGE[k], m = clamp(A0[k], a, b), u = rnd(), c = (m - a) / (b - a); A[k] = u < c ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m)); }
      const add = {}, L = luck ? luck.ed.length : 0; if (luck) { for (const k in luck) add[k] = new Float64Array(240); for (let t = 0; t < 240; t += 8) { const at = Math.floor(rnd() * (L - 8)); for (const k in luck) for (let i = 0; i < 8; i++) add[k][t + i] = luck[k][at + i]; } let e = 0; for (let t = 0; t < 240; t++) { e = A0.fade * e + add.et[t]; add.et[t] = e; } }
      const r = run(res, id, Object.assign({}, o, { A, add })); for (const k of K) all[k].push(r[k]); T = r.infl.length; if (r.infl.some((v, t) => t > 1 && t <= 22 && v > 5)) over++;
    }
    const out = {}; for (const k of K) { out[k] = { lo: [], mid: [], hi: [] }; for (let t = 0; t < T; t++) { const v = all[k].map(a => a[t]).sort((a, b) => a - b); out[k].lo.push(v[Math.floor(.1 * N)]); out[k].mid.push(v[Math.floor(.5 * N)]); out[k].hi.push(v[Math.ceil(.9 * N) - 1]); } } out.n = N; out.over = over / N; return out;            // over: how often prices rise more than 5% in some year from 2027 to 2047
  }

  const api = { version: '5.0', run, say, why, fan, sim, flows, mend, A0, RANGE, FIX, SHOCK: D.shock, START: D.start, STATE: D.state };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OpenMoney = api;
})(typeof self !== 'undefined' ? self : this);
