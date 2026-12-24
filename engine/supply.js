/*
  Open Hours supply, version 2.0. Who does the work a home needs, how far away it happens, and which few moves bring the most of it close.
  MIT licence. Needs engine.js results. Every number typed here is our judgement unless a source is named; all of it can be changed.

  First principles used:
    1. A thing can be made nearby once enough people live nearby to keep one efficient producer busy. That number is the scale S.
       Share made within a circle of P people = 1 - exp(-(P / S)^0.6).
    2. Making less in one place costs more. Each time the scale halves, cost rises about 7% (cost ~ scale^-0.1, the usual engineering rule).
    3. What crosses the border follows the measured import shares of the engine (food, energy, factory goods).
*/
(function supply(root) {
  'use strict';
  // k: ILO industry. s0: people one producer serves today. s1: the same with today's best small-scale tools. phys, cog: share of the work that is
  // bodily or thinking work a machine could learn. ess: weight in "what a person cannot go without for a month" (adds to 1). d: which import share applies.
  const NEEDS = [
    { k: 'a',    n: 'Food',              s0: 60,   s1: 1.5,  phys: .75, cog: .10, ess: .26, d: 'df' },
    { k: 'de',   n: 'Power and water',   s0: 3,    s1: .1,   phys: .45, cog: .40, ess: .20, d: 'de' },
    { k: 'q',    n: 'Health and care',   s0: .3,   s1: .1,   phys: .35, cog: .30, ess: .19 },
    { k: 'f',    n: 'Building',          s0: .05,  s1: .03,  phys: .75, cog: .10, ess: .06 },
    { k: 'c',    n: 'Making things',     s0: 150,  s1: 15,   phys: .60, cog: .25, ess: .10, d: 'dg' },
    { k: 'hj',   n: 'Moving and links',  s0: 2,    s1: .8,   phys: .50, cog: .35, ess: .07 },
    { k: 'p',    n: 'Teaching',          s0: .05,  s1: .04,  phys: .05, cog: .45, ess: .02 },
    { k: 'o',    n: 'Safety and rules',  s0: .5,   s1: .3,   phys: .25, cog: .50, ess: .05 },
    { k: 'g',    n: 'Shops and repair',  s0: .04,  s1: .03,  phys: .45, cog: .35, ess: .03 },
    { k: 'i',    n: 'Eating out, travel', s0: .03, s1: .02,  phys: .60, cog: .10, ess: 0 },
    { k: 'rstu', n: 'Arts and services', s0: .1,   s1: .05,  phys: .40, cog: .20, ess: 0 },
    { k: 'lmn',  n: 'Business services', s0: 4,    s1: 1.5,  phys: .25, cog: .50, ess: 0 },
    { k: 'k',    n: 'Money services',    s0: 8,    s1: 3,    phys: .03, cog: .75, ess: .01 },
    { k: 'b',    n: 'Mines and materials', s0: 200, s1: 60,  phys: .65, cog: .20, ess: .01, d: 'dg' }
  ];
  const RINGS = [{ id: 'near', n: 'Nearby', note: 'your city and about 50 miles around it' }, { id: 'region', n: 'State or region', note: 'the rest of your state or region' }, { id: 'nation', n: 'Country', note: 'the rest of your country' }, { id: 'world', n: 'Abroad', note: 'other countries' }];
  const LAND = 4;                                              // half the land within 50 miles, as farmland, feeds about 4 million people
  const cover = (P, S) => 1 - Math.exp(-Math.pow(P / S, .6));

  // hours: {k: share of all work hours today}. o: {near, region, nation: people in millions, imp: {df, de, dg}, local: 0..1 or {k: 0..1}, lq: {k: how concentrated the industry is here, 1 = average}}
  function rings(o) {
    return NEEDS.map(q => {
      const x = typeof o.local === 'object' ? o.local[q.k] || 0 : o.local || 0, S = Math.exp(Math.log(q.s0) * (1 - x) + Math.log(q.s1) * x), im = Math.min(.95, q.d ? o.imp[q.d] || 0 : .02), lq = o.lq && o.lq[q.k] != null ? o.lq[q.k] : 1;
      const near = Math.min(1, cover(o.near, S) * lq, q.k === 'a' ? LAND / o.near : 1), reg = Math.max(near, Math.min(1, cover(Math.max(o.near, o.region), S))), away = im * (1 - near * .6 * x);
      return { k: q.k, n: q.n, near: near * (1 - away), region: (reg - near) * (1 - away), nation: (1 - reg) * (1 - away), world: away, S };
    });
  }
  // Share of a month's essentials that would still arrive if everything from outside the ring stopped.
  function holds(R, ring) { let a = 0, b = 0; NEEDS.forEach((q, i) => { a += q.ess * (R[i].near + (ring > 0 ? R[i].region : 0) + (ring > 1 ? R[i].nation : 0)); b += q.ess; }); return 100 * a / b; }

  // How the hours a home needs shrink and shift between needs. share: hours share today, home0/home: hours a home then and now, mach: robot hours a home, soft: 0..1 how far software has got.
  function needs(share, home, mach, soft) {
    const m = mach / Math.max(1, mach + home), w = NEEDS.map(q => (share[q.k] || 0) * Math.exp(-2.2 * q.phys * m - 1.1 * q.cog * soft)), W = w.reduce((a, b) => a + b, 0), pm = NEEDS.map(q => (share[q.k] || 0) * q.phys), PM = pm.reduce((a, b) => a + b, 0);
    return NEEDS.map((q, i) => ({ k: q.k, n: q.n, now: share[q.k] || 0, h: home * w[i] / W, m: mach * pm[i] / PM }));
  }

  // The local plan, one need at a time: what each move adds to a month without the outside world, and what it costs in work.
  function moves(share, o) {
    const base = holds(rings(Object.assign({}, o, { local: 0 })), 0);
    return NEEDS.map(q => {
      const R0 = rings(Object.assign({}, o, { local: 0 })), R = rings(Object.assign({}, o, { local: { [q.k]: 1 } })), i = NEEDS.indexOf(q), gain = holds(R, 0) - base, moved = R[i].near - R0[i].near, dear = Math.pow(q.s0 / q.s1, .1) - 1, cost = (share[q.k] || 0) * moved * dear * 100;
      return { k: q.k, n: q.n, gain, cost, moved, dear };
    }).filter(q => q.gain > .05).sort((a, b) => b.gain / (b.cost + .02) - a.gain / (a.cost + .02));
  }

  // ---- Pareto: the few that do most ---------------------------------------------------------------------------------
  // items: [{n, v}]. Returns them sorted, how many it takes to reach `at` (80%) of the total, and the few inside the few.
  function pareto(items, at) {
    const goal = at || .8, s = items.filter(q => q.v > 0).sort((a, b) => b.v - a.v), T = s.reduce((a, q) => a + q.v, 0); if (!s.length) return { all: [], few: 0, of: items.length, share: 0, deep: 0, deepShare: 0 };
    let c = 0, few = 0; for (; few < s.length; few++) { c += s[few].v; if (c >= goal * T - 1e-9) { few++; break; } }
    let d = 0, deep = 0; for (; deep < few; deep++) { d += s[deep].v; if (d >= goal * goal * T - 1e-9) { deep++; break; } }
    let run = 0; return { all: s.map(q => (run += q.v, Object.assign({}, q, { part: q.v / T, cum: run / T }))), few, of: items.length, share: c / T, deep, deepShare: d / T, total: T };
  }

  const api = { NEEDS, RINGS, cover, rings, holds, needs, moves, pareto };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OpenSupply = api;
})(typeof self !== 'undefined' ? self : this);
