/* Small numbers as text. build.js packs the big lists with this, the page unpacks them. Points are sorted along a Z-curve inside each area, so that neighbours differ little and the file gets small. */
(function (root) {
  'use strict';
  const A = []; for (let i = 35; i < 127; i++) if (i !== 92 && i !== 60) A.push(String.fromCharCode(i)); const B = 45, V = new Uint8Array(127); A.forEach((c, i) => { V[c.charCodeAt(0)] = i; });
  const enc = L => { let s = ''; for (let v of L) { while (v >= B) { s += A[B + v % B]; v = Math.floor(v / B); } s += A[v]; } return s; };
  const dec = s => { const o = []; let v = 0, m = 1; for (let i = 0; i < s.length; i++) { const d = V[s.charCodeAt(i)]; if (d >= B) { v += (d - B) * m; m *= B; } else { o.push(v + d * m); v = 0; m = 1; } } return o; };
  const zig = v => v < 0 ? -2 * v - 1 : 2 * v, zag = v => v & 1 ? -(v + 1) / 2 : v / 2;
  const spread = v => { v = (v | v << 8) & 0x00ff00ff; v = (v | v << 4) & 0x0f0f0f0f; v = (v | v << 2) & 0x33333333; return (v | v << 1) & 0x55555555; }, squash = v => { v &= 0x55555555; v = (v | v >>> 1) & 0x33333333; v = (v | v >>> 2) & 0x0f0f0f0f; v = (v | v >>> 4) & 0x00ff00ff; return (v | v >>> 8) & 0xffff; };
  const mort = (x, y) => (spread(x) | spread(y) << 1) >>> 0;
  // points in groups: n is how many each group has
  const encPts = (x, y, n) => { const o = []; let k = 0; for (const c of n) { const g = []; for (let i = 0; i < c; i++, k++) g.push(mort(x[k], y[k])); g.sort((a, b) => a - b); let p = 0; for (const v of g) { o.push(v - p); p = v; } } return enc(o); };
  const decPts = (s, n) => { const d = dec(s), N = d.length, x = new Uint16Array(N), y = new Uint16Array(N); let k = 0; for (const c of n) { let p = 0; for (let i = 0; i < c; i++, k++) { p += d[k]; x[k] = squash(p); y[k] = squash(p >>> 1); } } return [x, y]; };
  const un16 = b => { const s = typeof atob === 'function' ? atob(b) : Buffer.from(b, 'base64').toString('binary'), n = s.length / 2, a = new Uint16Array(n); for (let i = 0; i < n; i++) a[i] = s.charCodeAt(i * 2) | s.charCodeAt(i * 2 + 1) << 8; return a; };

  function pack(P) {
    const o = Object.assign({}, P, { v: 5 }); o.us = { n: P.us.n, p: encPts(un16(P.us.lon), un16(P.us.lat), P.us.n) }; o.world = { per: P.world.per, n: P.world.n, p: encPts(un16(P.world.lon), un16(P.world.lat), P.world.n) };
    { const Q = P.towns, nm = Q.name.split('|'), c = Buffer.from(Q.c, 'base64'), x = un16(Q.lon), y = un16(Q.lat), pop = un16(Q.pop), ct = un16(Q.cty), I = nm.map((_, i) => i).sort((a, b) => c[a] - c[b] || ct[a] - ct[b] || mort(x[a], y[a]) - mort(x[b], y[b]) || a - b), dc = [], dt = [], dm = []; let pc = 0, pt = 0, pm = 0; for (const i of I) { const q = ct[i] === 65535 ? 0 : ct[i] + 1, m = mort(x[i], y[i]); if (c[i] !== pc) { dc.push(c[i] - pc); pt = 0; pm = 0; } else dc.push(0); dt.push(zig(q - pt)); dm.push(zig(m - pm)); pc = c[i]; pt = q; pm = m; } o.towns = { name: I.map(i => nm[i]).join('|'), c: enc(dc), cty: enc(dt), p: enc(dm), pop: enc(I.map(i => pop[i])), at: enc(I) }; delete o.towns.at; }
    { const z = un16(P.zips.c), d = []; let p = 0; for (const v of z) { d.push(zig(v - p)); p = v; } o.zips = { gap: enc(un16(P.zips.gap)), c: enc(d) }; }
    { const T = P.topo, a = [], n = []; for (const r of T.arcs) { n.push(r.length); for (const q of r) a.push(zig(q[0]), zig(q[1])); } o.topo = { transform: T.transform, objects: T.objects, an: enc(n), arcs: enc(a) }; }
    { const a = [], n = []; for (const l of P.lines) { n.push(l.length); let x = 0, y = 0; for (const q of l) { const u = Math.round(q[0] * 100), v = Math.round(q[1] * 100); a.push(zig(u - x), zig(v - y)); x = u; y = v; } } o.lines = { n: enc(n), p: enc(a) }; }
    return o;
  }
  function unpack(P) {
    if (P.v !== 5) return P; { const [x, y] = decPts(P.us.p, P.us.n); P.us = { n: P.us.n, lon: x, lat: y }; } { const [x, y] = decPts(P.world.p, P.world.n); P.world = { per: P.world.per, n: P.world.n, lon: x, lat: y }; }
    { const Q = P.towns, nm = Q.name.split('|'), N = nm.length, dc = dec(Q.c), dt = dec(Q.cty), dm = dec(Q.p), pop = dec(Q.pop), c = new Uint8Array(N), t = new Uint16Array(N), x = new Uint16Array(N), y = new Uint16Array(N); let pc = 0, pt = 0, pm = 0; for (let i = 0; i < N; i++) { if (dc[i]) { pc += dc[i]; pt = 0; pm = 0; } pt += zag(dt[i]); const d = dm[i]; pm += d % 2 ? -(d + 1) / 2 : d / 2; c[i] = pc; t[i] = pt ? pt - 1 : 65535; x[i] = squash(pm); y[i] = squash(pm >>> 1); }
      const I = Array.from({ length: N }, (_, i) => i).sort((a, b) => pop[b] - pop[a] || a - b), P2 = (T, a) => T.from(I, i => a[i]); P.towns = { name: I.map(i => nm[i]), c: P2(Uint8Array, c), lon: P2(Uint16Array, x), lat: P2(Uint16Array, y), pop: P2(Uint16Array, pop), cty: P2(Uint16Array, t) }; }
    { const d = dec(P.zips.c); let p = 0; P.zips = { gap: Uint16Array.from(dec(P.zips.gap)), c: Uint16Array.from(d, v => p += zag(v)) }; }
    { const T = P.topo, n = dec(T.an), a = dec(T.arcs); let k = 0; T.arcs = n.map(c => { const r = []; for (let i = 0; i < c; i++, k += 2) r.push([zag(a[k]), zag(a[k + 1])]); return r; }); }
    { const n = dec(P.lines.n), a = dec(P.lines.p); let k = 0; P.lines = n.map(c => { const r = []; let x = 0, y = 0; for (let i = 0; i < c; i++, k += 2) { x += zag(a[k]); y += zag(a[k + 1]); r.push([x / 100, y / 100]); } return r; }); }
    return P;
  }
  const api = { enc, dec, encPts, decPts, un16, pack, unpack }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OHPack = api;
})(typeof self !== 'undefined' ? self : this);
