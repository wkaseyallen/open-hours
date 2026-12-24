// Fits each country's starting growth to two outside sources: the IMF's October 2026 forecasts for 2026-2031, then the rule learned from 1950-2025 (learn_growth.py).
const fs = require('fs'), E = require('../engine/engine.js'), D = __dirname + '/../data/', rd = f => JSON.parse(fs.readFileSync(D + f));
const L = rd('growth_test.json'), M = Object.fromEntries(fs.readFileSync(__dirname + '/imf_weo_oct2026.txt', 'utf8').split('\n').filter(l => l && l[0] !== '#').join(';').split(';').filter(Boolean).map(x => x.split(' ')).map(x => [x[0], x.slice(1).map(Number)]));
const wap = (c, t) => Math.log(c.pop[t] * c.wa[t]);
function solve(core, use, opt, imf) {
  for (const c of core) { c.gu = use[c.id]; c.ad = []; }
  const today = () => E.run(core, {}, opt.p, opt), path = s => s.out.Y;
  for (let k = 0; k < 14; k++) { const R = today(); for (const s of R.S) { if (s.c.id === 'USA') continue; const Y = path(s), g = (Math.log(Y[20] / Y[0]) - wap(s.c, 20) + wap(s.c, 0)) / 20; s.c.gu = Math.max(-.03, Math.min(.09, s.c.gu + .9 * (use[s.c.id] - g))); } }
  if (imf) {
    // growth asked for in each of the first ten years: the IMF's figure, then fading into the learned rule
    const N = 10, want = {}; const R0 = today();
    for (const s of R0.S) { const m = M[s.c.id], a = [0]; for (let t = 1; t <= N; t++) { const own = Math.log(s.out.Y[t] / s.out.Y[t - 1]); let v = own; if (m && isFinite(m[0])) { const m5 = isFinite(m[2]) ? m[2] : m[1], q = t === 1 ? m[0] : m[1] + (m5 - m[1]) * Math.min(1, (t - 2) / 4), w = t <= 2 ? 1 : 1 - (t - 2) / (N - 1); v = w * Math.log(1 + q / 100) + (1 - w) * own; } a.push(v); } want[s.c.id] = a; s.c.ad = Array(N + 1).fill(0); }
    for (let k = 0; k < 25; k++) { const R = today(); for (const s of R.S) for (let t = 1; t <= N; t++) s.c.ad[t] += .8 * (want[s.c.id][t] - Math.log(s.out.Y[t] / s.out.Y[t - 1])) / .65; }
    const R = today(); let e = 0; for (const s of R.S) for (let t = 1; t <= N; t++) e = Math.max(e, Math.abs(want[s.c.id][t] - Math.log(s.out.Y[t] / s.out.Y[t - 1]))); console.log('largest miss against the asked path', e.toFixed(5));
    for (const c of core) c.ad = c.ad.map(x => +x.toFixed(5));
  }
  for (const c of core) c.gu = +c.gu.toFixed(5);
}
const c25 = rd('core2025.json'), c05 = rd('core2005.json');
solve(c25, L.use2025, {}, true); solve(c05, L.use2005, { base: 2005, start: 2100, end: 2025, temp0: .95, total0: 29.6, p: { ai: 0, cleanBase: .012 } }, false); for (const c of c05) delete c.ad;
fs.writeFileSync(D + 'core2025.json', JSON.stringify(c25)); fs.writeFileSync(D + 'core2005.json', JSON.stringify(c05));
const R = E.run(c25, {}), y = k => R.S.reduce((a, s) => a + s.out.Y[k], 0), u = R.S.find(s => s.c.id === 'USA').out;
console.log('world growth', [1, 2, 3, 4, 5, 6, 10, 20, 30, 40].map(k => (2025 + k) + ' ' + ((y(k) / y(k - 1) - 1) * 100).toFixed(2)).join(' | ')); console.log('US', [1, 2, 3, 4, 6, 11, 20, 30].map(k => (2025 + k) + ' ' + ((u.Y[k] / u.Y[k - 1] - 1) * 100).toFixed(2)).join(' | '), 'debt', u.debt[11].toFixed(0));
