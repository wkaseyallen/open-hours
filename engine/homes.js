/*
  Open Hours: homes. 120,772 made-up homes that together add up to the real United States, county by county.
  Each stands for about 1,000 real homes. The spread of incomes, the ages, the jobs and the share of people at work in each county come from the
  census (data/places.json). The totals follow the country model, so the homes and the nation always tell the same story.
  MIT licence. No dependencies.
*/
(function homes(root) {
  'use strict';
  const J = [                                                          // within each group from lower to higher pay (BLS)
    ['teaching assistant', 'pharmacy technician', 'social worker', 'school teacher', 'business analyst', 'marketing specialist', 'accountant', 'nurse', 'project manager', 'operations manager', 'software developer', 'lawyer'],
    ['fast food worker', 'waiter', 'childcare worker', 'home care aide', 'cook', 'cleaner', 'hairdresser', 'nursing assistant', 'security guard', 'medical assistant', 'firefighter', 'police officer'],
    ['cashier', 'shop assistant', 'receptionist', 'office clerk', 'customer service agent', 'shipping clerk', 'secretary', 'bookkeeper', 'store supervisor', 'mail carrier', 'insurance agent', 'sales rep'],
    ['farm worker', 'painter', 'construction worker', 'maintenance worker', 'roofer', 'car mechanic', 'carpenter', 'heating and cooling technician', 'plumber', 'electrician', 'site supervisor', 'power line worker'],
    ['packer', 'baker', 'stocker', 'warehouse worker', 'assembler', 'delivery driver', 'school bus driver', 'forklift driver', 'quality inspector', 'machinist', 'welder', 'truck driver']
  ];
  const POOR19 = [0, 13011, 16521, 20335, 26172, 31021, 35129];     // 2019 poverty line by size of home (Census)
  const LOW = 1.355;                                                    // the lower half is spread wider, by one number set so that the national poverty rate comes out right
  function rand(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const un16 = b => { if (typeof b !== 'string') return b; const s = typeof atob === 'function' ? atob(b) : Buffer.from(b, 'base64').toString('binary'), n = s.length / 2, a = new Uint16Array(n); for (let i = 0; i < n; i++) a[i] = s.charCodeAt(i * 2) | s.charCodeAt(i * 2 + 1) << 8; return a; };
  function make(P, E, base) {
    const c = P.c, C = c.id.length, n = P.us.n, N = n.reduce((a, b) => a + b, 0), r = rand(20270101), z = () => E.ninv(Math.min(.9995, Math.max(.0005, r())));
    const H = { N, C, cty: new Uint16Array(N), lon: new Float32Array(N), lat: new Float32Array(N), z: new Float32Array(N), h0: new Float32Array(N), size: new Uint8Array(N), ad: new Uint8Array(N), old: new Uint8Array(N), g1: new Uint8Array(N), g2: new Uint8Array(N), job: new Uint8Array(N), turn: new Float32Array(N), inc: new Float32Array(N), from: new Uint32Array(C + 1), rank: null };
    const lon = un16(P.us.lon), lat = un16(P.us.lat); for (let i = 0; i < N; i++) { H.lon[i] = lon[i] / 65535 * 360 - 180; H.lat[i] = lat[i] / 65535 * 180 - 90; }
    const tot = c.pop.reduce((a, b) => a + b, 0), avg = k => { let a = 0; for (let i = 0; i < C; i++) a += c[k][i] * c.pop[i]; return a / tot; }, wa = i => 100 - c.old[i] - c.kid[i], eN = avg('emp') / (100 - avg('old') - avg('kid'));
    let k = 0; for (let i = 0; i < C; i++) {
      H.from[i] = k; const sig = Math.sqrt(2 * Math.log(Math.min(2, Math.max(1.09, c.mean[i] / c.med[i])))), e0 = Math.min(.93, Math.max(.4, base.e * (c.emp[i] / wa(i)) / eN)), pOld = Math.min(.72, c.old[i] / 100 * 1.6), pKid = Math.min(.75, c.kid[i] / 22.4 * .42), js = [c.j0[i], c.j1[i], c.j2[i], c.j3[i], c.j4[i]], jt = js.reduce((a, b) => a + b, 0) || 1;
      for (let q = 0; q < n[i]; q++, k++) {
        const x = z(), old = r() < pOld ? 1 : 0, two = r() < (old ? .45 : .68 + .14 * Math.max(-1.5, Math.min(1.5, x))) ? 1 : 0, more = !old && two && r() < .38 ? 1 + (r() < .26 ? 1 : 0) : 0, ad = 1 + two + more, kid = !old && r() < pKid * (two ? 1.2 : .62) ? 1 + (r() < .58 ? 1 : 0) + (r() < .2 ? 1 : 0) : 0;
        H.cty[k] = i; H.old[k] = old; H.ad[k] = ad; H.size[k] = ad + kid; H.inc[k] = c.med[i] * Math.exp(sig * x * (x < 0 ? LOW : 1)) * (old ? .8 : 1.06) * (two ? 1.12 : .74);
        const pick = () => { let u = r() * jt, g = 0; const tilt = x; const w = js.map((v, a) => v * Math.exp((a === 0 ? .95 : a === 1 ? -.8 : a === 4 ? -.45 : a === 3 ? -.2 : -.05) * tilt)); u = r() * w.reduce((a, b) => a + b, 0); while (g < 4 && (u -= w[g]) > 0) g++; return g; };
        H.g1[k] = pick(); H.g2[k] = pick(); { const one = () => Math.max(0, Math.min(11, Math.floor((E.ncdf(x) * .75 + r() * .25) * 12 + (r() - .5) * 2.4))); H.job[k] = one() * 16 + one(); }
        let h = 0; const e = old ? .16 : Math.min(.97, Math.max(.08, e0 + .13 * x)); for (let a = 0; a < ad; a++) if (r() < e) { const u = r(); h += u < .17 ? 10 + r() * 18 : u < .74 ? 36 + r() * 7 : 43 + r() * 20; } H.h0[k] = h; H.turn[k] = r();
      }
    } H.from[C] = k;
    // make the hours add up to the country's hours for homes of working age
    let hs = 0, as = 0; for (let i = 0; i < N; i++) if (!H.old[i]) { hs += H.h0[i]; as += H.ad[i]; } const f = base.h * base.e * as / hs; for (let i = 0; i < N; i++) H.h0[i] *= f; H.scale = f; H.adults = as;
    // place in the national line, by income for each person in the home
    const o = new Uint32Array(N).map((_, i) => i), eq = i => H.inc[i] / Math.pow(H.size[i], .62); o.sort((a, b) => eq(a) - eq(b)); let cum = 0, all = 0; for (let i = 0; i < N; i++) all += H.size[i]; for (const i of o) { H.z[i] = E.ninv(Math.min(.9995, Math.max(.0005, (cum + H.size[i] / 2) / all))); cum += H.size[i]; }
    let q1 = 0, q2 = 0; for (let i = 0; i < N; i++) { q1 += H.size[i]; q2 += Math.pow(H.size[i], .62); } H.k = q1 / q2;            // bigger homes share, so their spending rises less than their size
    H.sorted = Float32Array.from(H.h0).filter((_, i) => !H.old[i]).sort();
    return H;
  }
  // Shorter weeks spread from home to home, the way they spread from firm to firm. The share of homes that have made the change, given the
  // country's average for two adults now and then, and what the average is once nobody works more than 20 hours.
  const share = (home0, home, goal) => Math.min(1, Math.max(0, (home0 - home) / (home0 - goal)));
  const hoursOf = (H, i, D) => H.turn[i] < D.share ? Math.min(H.h0[i], 20) : H.h0[i] * D.r;
  // The other way to do it, as a law: the longest weeks are shortened first. Given the average for two adults, find the longest week that is still worked.
  function cap(H, home) {
    const s = H.sorted, n = s.length; if (!H.sum) { H.sum = new Float64Array(n + 1); for (let i = 0; i < n; i++) H.sum[i + 1] = H.sum[i] + s[i]; } const want = home * H.adults / 2, tot = H.sum[n]; if (want >= tot * .9999) return { cap: 200, r: want / tot };
    let a = 0, b = n; while (a < b) { const m = a + b >> 1; if (H.sum[m] + s[m] * (n - m) < want) a = m + 1; else b = m; } const k = Math.min(a, n - 1); return { cap: (want - H.sum[k]) / (n - k), r: 1 };        // k homes stay as they are, the rest work the limit
  }
  // The average for two adults once no home works more than x hours.
  function average(H, x) { let q = 0; for (const v of H.sorted) q += v < x ? v : x; return q * 2 / H.adults; }
  const under = (H, cp, r, x) => { let n = 0; for (const v of H.sorted) if (Math.min(v * r, cp) <= x) n++; return n / H.sorted.length; };
  // Spending a person a day at place z in the line, in one year of one run of the country model.
  function dist(E, run, id, t) { const O = run.S.find(s => s.c.id === id).out, b = O.b[t] / 100, sg = E.sigmaOf(O.gini[t] / (1 - b)); return { m: O.m[t], b, sg }; }
  const spend = (d, z) => d.m * (d.b + (1 - d.b) * Math.exp(d.sg * z - d.sg * d.sg / 2));
  // Everything about one group of homes (a county, a state, the country) in one year: now, on today's path, and with the plan.
  function group(H, test, D, step) {
    const o = { n: 0, w: 0, h: 0, h0: 0, free: 0, free0: 0, up: 0, more: 0, now: [], plan: [], path: [], people: 0, bots: 0, ai: 0 };
    for (let i = test[0]; i < test[1]; i += step || 1) {
      const s = H.size[i], a = spend(D.now, H.z[i]), b = spend(D.plan, H.z[i]), c = spend(D.path, H.z[i]); o.n++; o.people += s; o.now.push([a, s]); o.plan.push([b, s]); o.path.push([c, s]); if (b >= a * .995) o.up += s; if (b >= c * .995) o.more += s;
      if (!H.old[i]) { const h = hoursOf(H, i, D); o.w++; o.h += h; o.h0 += H.h0[i]; if (h <= 20.05) o.free++; if (H.h0[i] <= 20.05) o.free0++; }
    }
    const med = a => { a.sort((x, y) => x[0] - y[0]); let q = 0; const half = o.people / 2; for (const [v, s] of a) if ((q += s) >= half) return v; return 0; }; o.now = med(o.now); o.plan = med(o.plan); o.path = med(o.path);
    const w = Math.max(1, o.w); o.h /= w; o.h0 /= w; o.free /= w; o.free0 /= w; o.up /= o.people || 1; o.more /= o.people || 1; return o;
  }
  // How well do the made-up homes match something they were not built from? The census poverty rate of each county.
  function check(H, P, min) {
    const real = [], mine = [], w = []; for (let i = 0; i < H.C; i++) { let a = 0, b = 0; for (let k = H.from[i]; k < H.from[i + 1]; k++) { b += H.size[k]; if (H.inc[k] < POOR19[Math.min(6, H.size[k])]) a += H.size[k]; } if (H.from[i + 1] - H.from[i] < (min || 40)) continue; real.push(P.c.pov[i]); mine.push(a / b * 100); w.push(P.c.pop[i]); }
    const n = real.length, m = a => a.reduce((x, y) => x + y, 0) / n, A = m(real), B = m(mine); let ab = 0, aa = 0, bb = 0, e = 0; for (let i = 0; i < n; i++) { ab += (real[i] - A) * (mine[i] - B); aa += (real[i] - A) ** 2; bb += (mine[i] - B) ** 2; e += Math.abs(real[i] - mine[i]); } return { pts: real.map((v, i) => [v, mine[i], w[i]]), counties: n, r: ab / Math.sqrt(aa * bb), miss: e / n, real: A, mine: B };
  }
  const api = { make, share, hoursOf, cap, average, under, dist, spend, group, check, un16, JOBS: J };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OpenHomes = api;
})(typeof self !== 'undefined' ? self : this);
