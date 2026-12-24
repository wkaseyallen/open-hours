/*
  Open Hours engine, version 2.0
  A small, open, country-by-country model of how work, output, fairness, health and nature move together.
  MIT licence. No dependencies. Runs in a browser, a web worker or Node.

  Plain summary of one year in one country:
    1. Knowledge grows (frontier research + AI + catching up with the leader).
    2. Output = tools ^ a  x  (knowledge x (people working x hours^mu + robots at work)) ^ (1 - a).
    3. A chosen share of the yearly gain is taken as time instead of more output.
    4. The plan's costs are paid for. Whatever is not covered becomes a flat surtax, and that surtax discourages work.
    5. What is left is shared out. Equal shares narrow the gap between rich and poor.
    6. Health, happiness, emissions and temperature respond.
  Every number in PARAMS has a low and a high value, and the uncertainty runs draw from that range.
*/
(function engine(root) {
  'use strict';

  // ---- Levers -------------------------------------------------------------------------------------------
  // Each lever runs from 0 (today) to 1 (the most that evidence supports). ramp = years to phase in.
  const LEVERS = [
    { id: 'time',      group: 'Time',      name: 'Take progress as time',      ramp: 3 },
    { id: 'jobs',      group: 'Time',      name: 'Share the work',             ramp: 6 },
    { id: 'floor',     group: 'Floor',     name: 'Yearly dividend',           ramp: 10 },
    { id: 'health',    group: 'Floor',     name: 'Health care for all',        ramp: 10 },
    { id: 'services',  group: 'Floor',     name: 'Childcare, care and schools', ramp: 8 },
    { id: 'fund',      group: 'Ownership', name: 'Own the robots together',    ramp: 3 },
    { id: 'land',      group: 'Ownership', name: 'Tax land, not work',         ramp: 12 },
    { id: 'debt',      group: 'Ownership', name: 'Balance the budget',         ramp: 10 },
    { id: 'homes',     group: 'Abundance', name: 'Build homes near jobs',      ramp: 15 },
    { id: 'clean',     group: 'Abundance', name: 'Clean energy everywhere',    ramp: 10 },
    { id: 'science',   group: 'Abundance', name: 'Bigger science',             ramp: 8 },
    { id: 'markets',   group: 'Abundance', name: 'Open, simple markets',       ramp: 15 },
    { id: 'bots',      group: 'Machines',  name: 'Put robots on hard work',    ramp: 8 },
    { id: 'local',     group: 'Nearby',    name: 'Make the essentials nearby', ramp: 12 },
    { id: 'world',     group: 'World',     name: 'World fund',                 ramp: 6 },
    { id: 'share',     group: 'World',     name: 'Share the know-how',         ramp: 8 },
    { id: 'community', group: 'Meaning',   name: 'Community and learning',     ramp: 6 }
  ];

  // ---- Assumptions: [central, low, high, group, plain description, source key] -----------------------------
  const PARAMS = {
    tfp:      [0.008, 0.004, 0.012, 'Growth',  'Yearly gain in know-how at the frontier, before AI', 'jpm'],
    ai:       [0.0045, 0.0007, 0.015, 'Growth', 'Extra yearly gain from AI as software', 'ai'],
    alpha:    [0.35, 0.30, 0.42, 'Growth',     'Share of output earned by tools and buildings', 'pwt'],
    delta:    [0.05, 0.04, 0.06, 'Growth',     'Share of tools that wear out each year', 'pwt'],
    beta:     [0.010, 0.004, 0.016, 'Growth',  'Yearly catch-up with the frontier', 'conv'],
    ideas:    [0.6, 0.2, 1.0, 'Growth',        'How strongly more research speeds up know-how', 'rd'],
    own:      [0, 0, 0.5, 'Growth',           "Extra weight on a country's own recent record (the forecast already counts part of it)", 'learn'],
    fast:     [0.036, 0.022, 0.052, 'Growth',  'Growth a poorer country can reach with full support', 'own15'],
    mu:       [0.8, 0.4, 1.0, 'Work',          'Output lost when hours are cut (1 = fully in step)', 'hours'],
    pace:     [0.04, 0.013, 0.05, 'Work',     'Fastest yearly fall in hours. No country has kept up more than 1.3% for 20 years since 1950', 'pace'],
    etaH:     [0.04, 0.01, 0.12, 'Work',       'Share of gains people already take as time', 'bk'],
    taxResp:  [0.25, 0.10, 0.60, 'Work',       'How much people cut work when take-home pay falls', 'chetty'],
    incResp:  [0.10, 0.03, 0.20, 'Work',       'How much a dividend by itself cuts work', 'orus'],
    aiGini:   [1.5, 0.0, 5.0, 'Fairness',      'Extra inequality by 2047 if nothing is done', 'ai'],
    fundRet:  [0.045, 0.030, 0.060, 'Money',   'Real yearly return on the shared fund', 'fund'],
    landRent: [0.06, 0.035, 0.09, 'Money',     'Land rent as a share of the economy', 'land'],
    waste:    [0.45, 0.20, 0.75, 'Money',      'Share of extra US health spending that can be saved', 'health'],
    leak:     [0.20, 0.10, 0.40, 'Money',      'Share of world fund money lost on the way', 'world'],
    reach:    [0.80, 0.60, 0.95, 'Money',      'Share of the poor that payments really reach in the poorest countries', 'judge'],
    absorb:   [0.20, 0.10, 0.35, 'Money',      'Largest world fund payment a country can use (share of its economy)', 'egger'],
    homesY:   [0.02, 0.00, 0.06, 'Money',      'Output gain from homes near good jobs', 'homes'],
    marketsY: [0.03, 0.00, 0.06, 'Money',      'Output gain from open, simple markets', 'markets'],
    careY:    [0.0020, 0.0005, 0.0040, 'Growth', 'Yearly gain in skills from childcare and schools', 'perry'],
    healthK:  [0.020, 0.008, 0.032, 'Wellbeing', 'Speed of closing the life expectancy gap', 'own'],
    lsY:      [0.35, 0.15, 0.60, 'Wellbeing',  'Happiness from higher living standards', 'whr'],
    lsH:      [0.020, 0.000, 0.045, 'Wellbeing', 'Happiness from each weekly hour freed', 'whr'],
    lsC:      [0.25, 0.05, 0.45, 'Wellbeing',  'Happiness from community and learning', 'whr'],
    tcre:     [0.00045, 0.00030, 0.00065, 'Nature', 'Warming per billion tonnes of CO2 (°C)', 'ipcc'],
    damage:   [0.0075, 0.002, 0.025, 'Nature', 'Output lost per degree squared', 'howard'],
    cleanBase: [0.030, 0.018, 0.040, 'Nature', 'Yearly cut in CO2 per dollar already under way', 'own'],
    cleanMax: [0.045, 0.025, 0.060, 'Nature',  'Extra yearly cut in CO2 per dollar', 'own'],
    bots:     [300, 30, 1000, 'Machines',      'Humanoid robots at work in the world in 2050 (millions)', 'bots'],
    botQ:     [0.5, 0.25, 0.9, 'Machines',     'What a robot gets done in an hour, against a person', 'botq'],
    phys:     [0.40, 0.25, 0.55, 'Machines',   'Share of all work that a robot body could do', 'phys'],
    botCost:  [10000, 5000, 20000, 'Machines', 'What one robot costs a year, with power and repair ($)', 'botq'],
    botFast:  [0.5, 0.0, 1.0, 'Machines',      'How many more robots a full robot dial brings', 'judge'],
    botGini:  [8, 3, 15, 'Fairness',           'Extra inequality if robots did all the work and few owned them', 'ai'],
    localY:   [0.010, 0.0, 0.030, 'Money',     'Output lost by making more of the essentials nearby', 'oecd'],
    slip:     [0.25, 0.00, 0.50, 'Work',       'How much reforms slip when everything happens at once', 'judge']
  };
  const P0 = {}; for (const k in PARAMS) P0[k] = PARAMS[k][0];

  // ---- Plans you can load ---------------------------------------------------------------------------------
  const PLANS = {
    open:    { name: '20-hour home', note: 'Every home works 20 hours a week or less, as soon as the person in the middle can live as well as today.', L: { time: 1, jobs: 1, floor: .75, health: 1, services: 1, fund: 1, land: 1, debt: 1, homes: 1, clean: 1, science: 1, markets: 1, bots: 1, local: .5, world: .5, share: 1, community: 1 } },
    half:    { name: 'Half time, half money', note: 'The same reforms, with the gains split between shorter hours and higher spending.', L: { time: .35, jobs: 1, floor: .75, health: 1, services: 1, fund: 1, land: 1, debt: 1, homes: 1, clean: 1, science: 1, markets: 1, bots: 1, local: .5, world: .5, share: 1, community: 1 } },
    today:   { name: "Today's path", note: 'Nothing changes. Current rules carry on.', L: {} },
    growth:  { name: 'Growth first', note: 'Open markets, more science and homes, low taxes. No dividend, no hours rule.', L: { markets: 1, science: .6, homes: 1, bots: 1, share: .4 } },
    nordic:  { name: 'Nordic mix', note: 'Strong services and health care, paid with taxes. Some time off.', L: { time: .2, jobs: .7, floor: .15, health: 1, services: 1, clean: .6, science: .4, markets: .5, world: .35, community: .5 } },
    basic:   { name: 'Basic income only', note: 'A large dividend for everyone, and little else.', L: { floor: 1 } },
    near:    { name: 'As local as possible', note: 'The same reforms, with as much as possible made close to home.', L: { time: 1, jobs: 1, floor: .75, health: 1, services: 1, fund: 1, land: 1, debt: 1, homes: 1, clean: 1, science: 1, markets: .5, bots: 1, local: 1, world: .5, share: 1, community: 1 } },
    week:    { name: 'Shorter week only', note: 'All progress is taken as time, with no other change.', L: { time: 1 } }
  };

  // ---- Small maths ----------------------------------------------------------------------------------------
  function ncdf(x) { // normal distribution, Abramowitz & Stegun 26.2.17, error below 1e-7
    const t = 1 / (1 + .2316419 * Math.abs(x)), d = .3989422804014327 * Math.exp(-x * x / 2);
    const p = d * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return x > 0 ? 1 - p : p;
  }
  function ninv(p) { // Acklam
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
      b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
      c = [-.007784894002430293, -.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
      d = [.007784695709041462, .3224671290700398, 2.445134137142996, 3.754408661907416];
    let q, r;
    if (p < .02425) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > .97575) return -ninv(1 - p);
    q = p - .5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const sigmaOf = g => Math.SQRT2 * ninv((clamp(g, 5, 80) / 100 + 1) / 2);        // Gini -> spread of a lognormal
  const giniOf = s => 100 * (2 * ncdf(s / Math.SQRT2) - 1);
  // Share of people below line z when mean is m, a share b of m is handed out equally, and the rest is lognormal.
  function below(z, m, b, sig) {
    const x = (z / m - b) / (1 - b); if (x <= 0) return 0;
    return ncdf((Math.log(x) + sig * sig / 2) / sig);
  }

  // Hours actually felt in output: hours^mu, with a growing penalty for very short weeks (handovers, meetings, training).
  function effHours(h, h0, mu) { const s = h < 20 ? 1 - .5 * Math.pow((20 - h) / 20, 2) : 1; return Math.pow(h / h0, mu) * s; }

  const UNPAID = { high_income: 21, upper_middle_income: 21, lower_middle_income: 22, low_income: 25 };

  // ---- One full run -----------------------------------------------------------------------------------------
  // core: list of countries (data/core2025.json). levers: {id: 0..1}. params: overrides. opt: {start, years, scope, base}
  // A home here means two working-age adults, so "20 hours a home" is one person at 20 or two people at 10.
  const HOME = 2, TOGETHER = .05;
  // A decent living: $28 a day for the person in the middle, the World Bank's line for prosperity.
  const DECENT = 28;
  // Full time dial: hours may fall by up to 4% a year. They only fall as far as the typical person's spending allows.
  const PACE = .04, HMIN = 15;                             // without a law, hours do not drift below 15 a week

  // Shocks for the stress test. y = output level, u = unemployment points, g = inequality points, le = years of life, a = extra yearly know-how,
  // share = know-how sharing and world fund lost. One number per year after the shock; a list marked hold keeps its last value.
  const SHOCKS = [
    { id: 'crash', name: 'A crash like 2008', note: 'The fall in output and jobs that the United States had from 2008 to 2016, everywhere at once.', y: [-.016, -.039, -.034, -.028, -.023, -.018, -.015, -.010, -.005, 0], u: [1.2, 4.7, 5, 4.3, 3.5, 2.8, 1.6, .7, 0] },
    { id: 'virus', name: 'A new pandemic', note: 'The same loss of life, output and jobs as the United States had from 2020 to 2023.', y: [-.012, -.004, 0], u: [4.4, 1.6, 0], le: [-1.8, -2.5, -1.4, -.4, 0] },
    { id: 'robots', name: 'AI takes jobs fast', note: 'A made-up scenario: 12 in 100 workers lose their job within five years. Output per hour rises 1.2% a year faster for ten years, and more of the gain goes to owners.', u: [2, 5, 8, 11, 12, 11, 10, 8.5, 7, 5.5, 4, 2.5, 1, 0], g: [1, 2, 3.5, 5, 6, 7, 8], a: [.012, .012, .012, .012, .012, .012, .012, .012, .012, .012, 0], hold: true, rich: true },
    { id: 'split', name: 'The world splits into blocs', note: 'Trade walls go up and stay up. Output falls 5%, and half of the shared know-how and world fund stops.', y: [-.02, -.035, -.05], share: [.25, .5, .5], hold: true },
    { id: 'cut', name: 'Supply lines snap', note: 'A made-up scenario: for three years, imports are late, short or missing. Places that buy more from far away lose more.', y: [-.05, -.03, -.012, 0], far: true },
    { id: 'cancel', name: 'The next government cancels it', note: 'Every reform ends that year. What was built stays, but nothing is paid for any more.', stop: true }
  ];
  function jolt(list, yr) {
    const o = { y: 0, far: 0, u: 0, uRich: 0, g: 0, le: 0, a: 0, share: 0, d: 0, stop: false };
    for (const q of list || []) {
      const d = SHOCKS.find(x => x.id === q.id), k = yr - q.year, z = q.size == null ? 1 : q.size; if (!d || k < 0) continue; if (d.stop) { o.stop = true; continue; }
      const v = n => { const a = d[n]; return !a ? 0 : (k < a.length ? a[k] : d.hold ? a[a.length - 1] : 0) * z; };
      o[d.far ? 'far' : 'y'] += v('y'); o.d += v('y') * (d.hold ? Math.max(0, 1 - k / 8) : 1); o[d.rich ? 'uRich' : 'u'] += v('u'); o.g += v('g'); o.le += v('le'); o.a += v('a'); o.share = Math.min(1, o.share + v('share'));
    }
    return o;
  }

  function run(core, levers, params, opt) {
    const p = Object.assign({ pace: PACE }, P0, params || {}), o = Object.assign({ base: 2025, start: 2027, end: 2080, scope: 'world', temp0: 1.37, total0: 38.2, target: 20, keep: 1, guard: 0 }, opt || {}); o.end = Math.min(o.end, o.base + core[0].pop.length - 1);
    const L = {}; for (const l of LEVERS) L[l.id] = clamp(+(levers && levers[l.id]) || 0, 0, 1);
    // Doing everything at once means some of it slips. Sharing know-how and paying into the world fund do not load a country's own builders and offices. The time and budget dials are rules, so they do not slip.
    let load = 0, dom = 0; for (const l of LEVERS) if (l.group !== 'World') { load += L[l.id]; dom++; } const slip = 1 - p.slip * load / dom;
    const T = o.end - o.base + 1, iUS = core.findIndex(c => c.id === 'USA');
    const S = core.map((c, i) => {
      const pop = c.pop[0], N = pop * c.wa[0] * c.e, ypc = c.Y * 1e3 / pop;                 // $ per person
      const K = c.ky * c.Y, Al = Math.pow(c.Y / Math.pow(K, p.alpha), 1 / (1 - p.alpha)) / N; // output per worker at today's hours
      return {
        c, i, K, A: Al, lnA0: 0, h: c.h, h0: c.h, e: c.e, F: 0, x: 0, S0: c.S, sig: sigmaOf(c.G), y0: ypc,
        m0: c.sm, ci: c.ci, debt: c.id === 'USA' ? .994 : null, uPrev: 0, skill: 0, lvl: 0,
        join: o.scope === 'world' || c.id === o.scope || c.par === o.scope || Array.isArray(o.scope) && o.scope.includes(c.par || c.id), us: i === iUS || c.par === 'USA', med0: 0, med: 0, useP: 0, v: 0, gr: .02, bot: 0, de: c.de || 0, inst: clamp(.35 + .65 * ncdf((c.pv + 1.1) / .6), .35, 1),
        unpaid0: UNPAID[c.g] || 21, sh0: 0, scale3: 1, scale8: 1, out: null
      };
    });
    // Productivity per hour level used for catch-up is measured against the United States.
    const AF0 = S[iUS].A / Math.pow(S[iUS].h, p.mu);
    for (const s of S) {
      s.A = s.A / Math.pow(s.h, p.mu);                         // know-how x skill per effective hour
      s.gap0 = Math.log(AF0 / s.A);
      const unc = s.c.gu;                                        // what countries at this income, with these institutions, achieved
      const own = s.c.gp == null ? unc : clamp(s.c.gp, -.02, .07);
      s.g0 = p.own * own + (1 - p.own) * unc;                                // blend of its own record and the average record
      // Mean daily spending that reproduces the measured poverty rate (surveys and national accounts often disagree).
      const line = s.c.p3 > 3 && s.c.p3 < 97 ? [3, s.c.p3] : s.c.p8 > 3 && s.c.p8 < 97 ? [8.3, s.c.p8] : null;
      if (line) s.m0 = line[0] / Math.exp(s.sig * ninv(line[1] / 100) - s.sig * s.sig / 2);
      s.m3 = below(3, s.m0, 0, s.sig) * 100; s.m8 = below(8.3, s.m0, 0, s.sig) * 100;
      s.half0 = s.m0 * Math.exp(-s.sig * s.sig / 2) / 2;          // half of today's median
      s.mh = below(s.half0, s.m0, 0, s.sig) * 100;
      s.consShare = null;
    }
    const gF0 = p.tfp / (1 - p.alpha);
    // Luck: how far growth may turn out above or below the forecast, sized by the misses this rule made since 1985. Part of it is shared by all countries.
    const zi = i => { if (!p.zs) return 0; let x = (p.zs * 7919 + i * 104729 + 13) % 2147483647; for (let k = 0; k < 4; k++) x = (x * 48271) % 2147483647; return ninv(clamp(x / 2147483647, .003, .997)); };
    for (const s of S) s.luck = p.zs == null && p.zw == null ? 0 : (s.gap0 < .7 ? .0150 : s.gap0 < 2 ? .0250 : .0336) * (Math.sqrt(TOGETHER) * (p.zw || 0) + Math.sqrt(1 - TOGETHER) * zi(s.us ? iUS : s.i));
    for (const s of S) s.phi = s.us ? 0 : s.g0 - gF0 - p.beta * Math.max(0, s.gap0) * 1;  // fixed country difference
    let rdW0 = 0; for (const s of S) if (!s.c.sub) rdW0 += s.c.Y * s.c.rd; let AF = AF0, techIdx = 1;
    let temp = o.temp0, cum = 0, base = null, pool = 0;
    const world = { year: [], temp: [], co2: [], tech: [], gF: [], pool: [], take: 1 };
    const keys = ['Y', 'ypc', 'h', 'e', 'u', 'cons', 'm', 'gini', 'p3', 'p8', 'half', 'le', 'S', 'free', 'unpaid', 'work', 'co2', 'co2pc', 'surtax', 'divd', 'fundpc', 'debt', 'hourly', 'b', 'net', 'annual', 'landrev', 'carbon', 'payout', 'saved', 'cost', 'inv', 'lnm', 'med', 'home', 'bot', 'mach', 'self', 'same', 'svc', 'rob'];
    for (const s of S) { s.out = {}; for (const k of keys) s.out[k] = new Float64Array(T); }

    const c0 = s => s.yOut || s.c.Y;
    for (let t = 0; t < T; t++) {
      const yr = o.base + t, J = jolt(o.shocks, yr), on = yr >= o.start && !J.stop;
      const r = {}; for (const l of LEVERS) r[l.id] = on ? L[l.id] * (l.group === 'World' || l.id === 'time' || l.id === 'debt' ? 1 : slip) * Math.min(1, (yr - o.start + 1) / l.ramp) * (l.id === 'share' ? 1 - J.share : 1) : 0;
      const aiRamp = clamp((yr - 2024) / 5, 0, 1), aiT = clamp((yr - 2025) / 22, 0, 1);
      const alphaT = p.alpha;                                     // technology share stays fixed; income share shift handled in fairness
      const dmgF = 1 - p.damage * (temp * temp - o.temp0 * o.temp0);

      // World fund: rich countries pay in, poor countries receive. Uses last year's incomes.
      let need = 0; const poolNow = pool * (1 - p.leak) * (1 - J.share); pool = 0;
      for (const s of S) { const y = s.yLast || s.y0; s.need = y < 12000 && !s.c.sub && (s.join || !Array.isArray(o.scope)) ? s.c.pop[t] * Math.max(0, Math.log(12000 / y)) * (y < 4000 ? 2 : 1) : 0; need += s.need; }
      // What a country cannot put to use goes to the others by need. If nobody can use it, the rich pay in less the year after.
      { const f = s => (s.c.px / 1.13) / ((s.yLast || s.y0) * s.c.pop[t] / 1e3); let left = poolNow, act = S.filter(s => s.need > 0), room = 0; for (const s of S) s.w = 0; for (const s of act) room += p.absorb / f(s);
        for (let k = 0; k < 30 && act.length && left > 1e-9; k++) { let n = 0; for (const s of act) n += s.need; const all = left, more = []; for (const s of act) { const q = all * s.need / n, r = p.absorb / f(s) - s.w; if (q < r) { s.w += q; left -= q; more.push(s); } else { s.w += r; left -= r; } } act = more; }
        for (const s of S) if (s.need > 0) s.w *= f(s); for (const s of S) if (s.c.sub) { const q = S.find(x => x.c.id === s.c.par); s.w = q ? q.w : 0; } if (poolNow > 0) world.take = clamp(world.take * room / poolNow, .05, 1); }
      // Robots: the world fleet follows the path between today's few and the 2050 figure. Places that produce more get more of them.
      const kB = yr - 2026, fleet = kB < 0 ? 0 : .1 * Math.pow(p.bots / .1, 1.2197 * (1 - Math.exp(-kB / 14)));                 // millions
      let wB = 0; for (const s of S) { const y = s.yLast || s.y0; s.wB = c0(s) * clamp((y - 4000) / 30000, .01, 1); if (!s.c.sub) wB += s.wB; }
      let rdW = 0, co2W = 0;

      for (const s of S) {
        const c = s.c, j = s.join ? 1 : 0, pop = c.pop[t], wa = c.wa[t];
        const R = {}; for (const k in r) R[k] = r[k] * j;
        // poorer states can run smaller programmes, so the size of paid programmes grows with income
        const cap = clamp((Math.log(s.yLast || s.y0) - Math.log(2500)) / (Math.log(40000) - Math.log(2500)), .2, 1);
        for (const k of ['floor', 'services', 'fund', 'community', 'jobs', 'land']) R[k] *= cap;
        // money received from the world fund, in local buying power, capped at what a country can put to use
        const yl = s.yLast || s.y0;
        const wIn = s.w;

        // --- know-how -------------------------------------------------------------------------------------------
        const gap = Math.log(AF / s.A);
        if (t > 0) {
          let g;
          if (s.us) g = world.gF[t - 1];
          else {
            g = world.gF[t - 1] + s.phi + p.beta * Math.max(0, gap);
            const target = p.fast * clamp(gap / 1.6, 0, 1) + world.gF[t - 1] * (1 - clamp(gap / 1.6, 0, 1));
            const push = R.share * (.6 + .4 * Math.min(1, wIn / .04)) * s.inst;
            if (target > g) g += push * (target - g);
          }
          g += (s.c.ad && s.c.ad[t] || 0) + s.luck; g += R.services * p.careY * (t > 6 ? 1 : t / 6) - .02 * Math.max(0, s.tauLast || 0);   // skills up; high surtax dulls effort
          s.A *= Math.exp(g);
        }
        const lvl = -R.local * p.localY * Math.min(2, (c.im == null ? .3 : c.im) / .3) + R.homes * p.homesY + R.markets * p.marketsY * (.6 + .4 * (1 - s.inst) / .65);

        // --- who works ------------------------------------------------------------------------------------------
        const richJ = clamp((Math.log(yl) - Math.log(10000)) / (Math.log(50000) - Math.log(10000)), .05, 1), du = J.u + J.uRich * richJ;   // jobs lost in a shock
        const u1 = c.u + du, uT = u1 - R.jobs * .6 * Math.max(0, u1 - 2.5), hit = 1 + (J.y + J.far * Math.min(2, (c.im == null ? .3 : c.im) / .3) * (1 - .4 * R.local)) * (1 - .2 * R.floor - .1 * R.jobs);            // steady incomes soften a slump
        const divd = R.floor * .15;                               // dividend as a share of income per person
        const women = R.services * .30 * Math.max(0, .95 - c.fe) * .5 * c.e;          // more women able to take paid work
        const tau = s.tauLast || 0;
        const resp = Math.pow(clamp((.70 - tau) / .70, .2, 1), p.taxResp) * (1 - p.incResp * divd / .4 * 1.0);
        const e = clamp((c.e + women + c.wa[0] * 0 + (c.u - uT) / 100 * c.e) * resp, .2, .95);
        const Npeople = pop * wa * e;

        // --- robots: each works 100 hours a week. They only do bodily work, so their help levels off as that work runs out ------------------
        const bots = wB > 0 ? fleet * s.wB / wB * (1 + p.botFast * R.bots) : 0, rawB = bots * 100 * p.botQ / s.h0, QH = h => { const k = p.phys / (1 - p.phys) * Npeople * effHours(h, s.h0, p.mu); return rawB > 0 ? k * rawB / (rawB + k) : 0; }; let Q = 0;   // millions of full-time people's worth. When people work less, robots may not take a bigger share than the bodily part

        // --- hours: how much of this year's gain is taken as time ---------------------------------------------------
        const make = h => Math.pow(s.K, alphaT) * Math.pow(s.A * Math.pow(s.h0, p.mu) * (Npeople * effHours(h, s.h0, p.mu) + QH(h)), 1 - alphaT) * (1 + lvl) * dmgF * hit;
        const w = s.us || c.hx > 12.5 ? R.health * p.waste * Math.max(0, (c.hx - 11.5) / 100) : 0;       // health waste removed
        const keep = Y => Y * (1 + w);
        if (t > 0) {
          const gpot = Math.log(keep(make(s.h)) / Npeople) - s.uPrev;                                               // gain per worker if hours stay
          const rich = clamp((Math.log(yl) - Math.log(10000)) / (Math.log(50000) - Math.log(10000)), .05, 1);
          const whole = Math.max(0, gpot) / ((1 - alphaT) * p.mu);                                                 // fall in hours that would use up the whole gain
          let dh = whole * p.etaH * (s.h > 28 ? 1 : .5), low = HMIN;                                               // the slow drift seen across countries
          if (R.time > 0) {                                                                                         // a law that lets hours fall as fast as people can afford it
            low = Math.min(HMIN, o.target * every(c.e) / (HOME * c.e)); const most = R.time * rich * p.pace, ok = h => s.med * keep(make(h)) / pop / s.useP >= o.keep * 1.02 * s.med0;                                    // 2% in hand, so that the person in the middle never drops below today
            let want = 0; if (ok(s.h * Math.exp(-most))) want = most; else if (ok(s.h)) { let a = 0, b = most; for (let k = 0; k < 9; k++) { const x = (a + b) / 2; if (ok(s.h * Math.exp(-x))) a = x; else b = x; } want = .6 * a; }
            s.v += .3 * (want - s.v); dh = Math.max(dh, s.v);                                                             // laws move in small steps, not in jumps
          }
          s.h = Math.max(Math.min(low, s.h), s.h * Math.exp(-dh));
        }
        Q = QH(s.h); const Y = make(s.h), ypc = Y * 1e3 / pop, Yuse = keep(Y); s.useP = Yuse / pop;
        s.uPrev = Math.log(Yuse / Npeople); s.yLast = ypc; s.yOut = Y;

        // --- paying for it (shares of the economy) -------------------------------------------------------------------
        const richPay = clamp((ypc - 25000) / 30000, 0, 1);
        const rdX = R.science * .025 * clamp(ypc / 45000, .15, 1);
        const cost = {
          dividend: divd * .70,                                                                                  // 30% replaces cash help that exists today
          services: R.services * .03, health: s.us ? R.health * .007 : R.health * Math.max(0, Math.min(.03, .07 - c.hg / 100)),                    // US: cover the 7.9% without insurance
          jobs: R.jobs * .004, homes: R.homes * .004, clean: R.clean * .010, science: rdX, community: R.community * .007, bots: R.bots * .003, local: R.local * .005,
          fund: R.fund * .03, world: R.world * .02 * richPay * world.take,
          debt: s.debt != null && t > 0 ? R.debt * clamp(s.debt * (1.018 * Math.exp(-(s.gr += .25 * (Math.log(Y / s.dY) - s.gr))) - 1) + .0185, 0, .06) : 0       // enough to stop debt growing faster than the economy, judged by smoothed growth (United States only in v1)
        };
        let spend = 0; for (const k in cost) spend += cost[k];
        const co2 = Y * s.ci / 1e3;                                                                              // Gt (Y in $bn, ci in kg per $)
        const inc = {
          land: R.land * .6 * p.landRent, carbon: Math.min(.02, R.clean * 80 * co2 / Y),                         // $80 a tonne
          fund: s.F * .04, health: w * .55
        };
        let have = 0; for (const k in inc) have += inc[k];
        const tax = Math.max(0, spend - have), extra = Math.max(0, have - spend); s.tauLast = tax;                        // money left over pays down debt in the US and goes back to people elsewhere
        s.F = (s.F * (1 + p.fundRet) + cost.fund - inc.fund) * (s.yPrev ? s.yPrev / Y : 1); s.yPrev = Y;
        if (s.debt != null) { if (t > 0) s.debt = Math.max(0, s.debt * 1.018 * s.dY / Y + .0185 - .5 * (J.d - (1 - p.alpha) * du / 100) - cost.debt - extra); s.dY = Y; }

        // --- what people get to use ----------------------------------------------------------------------------------
        const inkind = cost.services + cost.health + cost.community;                                               // free services. They help, but they are not money to spend, so they are counted on their own
        const save = c.s + .5 * cost.fund + .5 * cost.debt + .25 * wIn;                                            // half of public saving becomes new investment
        const notUsed = save + bots * p.botCost / 1e3 / Y + cost.local + rdX + cost.clean + cost.world + cost.homes + cost.jobs + .5 * cost.debt + inkind + (s.debt != null ? extra : 0);
        if (s.consShare == null) s.consShare = 1 - c.s;
        const cons = Yuse * (1 - notUsed) + Y * wIn * .75, consPc = cons * 1e3 / pop;
        if (!s.c0) s.c0 = consPc;
        const m = s.m0 * consPc / s.c0;                                                                          // $ a day per person, survey basis
        const consY = cons / Y, sv = s.m0 * .8 * inkind * ypc / s.c0;                                             // free services count for living standards and happiness, at 80% of what they cost, but not as money
        const equal = clamp((divd * .70 + (s.debt != null ? 0 : extra) + wIn * .65) / consY, 0, .6);
        const Gm = clamp(c.G + p.aiGini * aiT * (p.ai / P0.ai) ** .5 * (1 - .8 * R.fund) + J.g * richJ * (1 - .8 * R.fund) + p.botGini * (Q > 0 ? Q / (Q + Npeople * effHours(s.h, s.h0, p.mu)) : 0) * (1 - .8 * R.fund) - R.markets * 1.0 - R.land * 1.2 - R.homes * .6 - R.jobs * .5, 15, 75);
        const sig = sigmaOf(Gm), gini = Gm * (1 - equal);
        s.med = m * (equal + (1 - equal) * Math.exp(sig * o.guard - sig * sig / 2)); if (t === 0) s.med0 = s.med;                 // what the protected person can spend: the one in the middle unless guard says otherwise
        const f3 = s.m3 > .05 ? Math.min(1.5, c.p3 / s.m3) : 1;
        const cv = p.reach + (.98 - p.reach) * cap, part = z => cv * below(z, m * (1 - equal) + m * equal / cv, equal / cv / (1 - equal + equal / cv), sig) + (1 - cv) * below(z, m * (1 - equal), 0, sig);      // some of the poor are missed
        const p3 = clamp(c.p3 < 4 && s.m3 < .5 ? c.p3 * (1 - cv * Math.min(1, equal / .08)) : part(3) * 100 * (s.m3 > .05 ? clamp(f3, .5, 2) : 1), 0, 100);
        const p8 = clamp(s.m8 < .5 ? c.p8 * (1 - cv * Math.min(1, equal / .10)) : part(8.3) * 100 * clamp(c.p8 / s.m8, .5, 1.6), 0, 100);
        const half = clamp(below(s.half0, m, equal, sig) * 100 * clamp(c.ph / s.mh, .5, 1.6) + .6 * (du ? uT - c.u + R.jobs * .6 * Math.max(0, c.u - 2.5) : 0) * (1 - Math.min(1, equal / .15)), 0, 100);

        // --- time ----------------------------------------------------------------------------------------------------
        const commute = s.h / 8 * .9 * (1 - .20 * R.homes);
        const unpaid = s.unpaid0 * (1 - .10 * R.services - (ypc < 12000 ? .10 * R.clean + .5 * wIn : 0));
        const care = 10.7 * 7;                                                                                    // sleep, eating, washing
        const free = 168 - care - s.h - commute - unpaid;

        // --- health --------------------------------------------------------------------------------------------------
        const leB = c.le[t], front = 84.6 + .12 * t;
        const eff = (.55 * R.health + .15 * Math.min(1, equal / .15) + .10 * R.clean + .10 * clamp((s.h0 - s.h) / 10, 0, 1) + .10 * R.community) * s.inst;
        if (t > 0) s.x += p.healthK * eff * Math.max(0, front - leB - s.x) + (wIn > 0 ? .15 * Math.min(1, wIn / .05) * s.inst * .3 : 0);
        const le = Math.min(front + .5, leB + s.x) + J.le * (1 - .25 * R.health);                                  // cover for everyone saves about a quarter of the lives

        // --- happiness -----------------------------------------------------------------------------------------------
        const dh = Math.min(20, s.h0 - s.h);
        const LS = clamp(c.S + p.lsY * Math.log((m + sv) / s.m0) + p.lsH * dh + p.lsC * R.community + .036 * (le - c.le[0]) * .5
          + .044 * (c.u - uT) + .006 * (c.ph - half) , 0, 9);

        // --- nature --------------------------------------------------------------------------------------------------
        const trend = .4 * c.ti - .6 * p.cleanBase;
        if (t > 0) s.ci *= Math.exp(Math.max(-.085, trend - R.clean * p.cleanMax));
        if (!c.sub) { co2W += co2; rdW += Y * (c.rd + rdX * 100); pool += cost.world * Y * 1.13 / c.px; }                     // cities and states are already inside their country
        s.K = (1 - p.delta) * s.K + (save) * Y;

        // --- what would still arrive if imports stopped: food, energy and factory goods -----------------------------------------------
        if (t > 0) s.de *= 1 - .015 - .06 * R.clean;                                                              // sun and wind are home-made
        const self = 100 - 100 * (.4 * (c.df || 0) * (1 - .35 * R.local) + .35 * s.de * (1 - .15 * R.local) + .25 * (c.dg || 0) * (1 - .3 * R.local));

        if (o.detail === c.id) (s.detail = s.detail || []).push({ cost, inc, tax, save: c.s, extra: save - c.s });
        const O = s.out;
        O.Y[t] = Y; O.ypc[t] = ypc; O.h[t] = s.h; O.e[t] = e; O.u[t] = uT; O.cons[t] = consPc; O.m[t] = m; O.med[t] = s.med; O.home[t] = HOME * e * s.h; O.same[t] = HOME * c.e * s.h; O.svc[t] = inkind * ypc; O.rob[t] = Q > 0 ? 100 * Q / (Q + Npeople * effHours(s.h, s.h0, p.mu)) : 0; O.lnm[t] = Math.log(Math.max(1.2, m + sv)); O.gini[t] = gini; O.p3[t] = p3; O.p8[t] = p8; O.half[t] = half;
        O.le[t] = le; O.S[t] = LS; O.free[t] = free; O.unpaid[t] = unpaid; O.work[t] = s.h + commute; O.co2[t] = co2; O.co2pc[t] = co2 * 1e3 / pop; O.surtax[t] = tax * 100;
        O.divd[t] = divd * ypc; O.fundpc[t] = s.F * ypc; O.debt[t] = s.debt == null ? NaN : s.debt * 100; O.hourly[t] = Y * 1e3 / (Npeople * s.h * 52); O.b[t] = equal * 100; O.net[t] = Npeople;
        O.annual[t] = s.h * 52; O.landrev[t] = inc.land * 100; O.carbon[t] = inc.carbon * 100; O.payout[t] = inc.fund * 100; O.bot[t] = bots * 1e3 / pop; O.mach[t] = Q * s.h0 / (pop * wa / HOME); O.self[t] = self; O.saved[t] = inc.health * 100; O.cost[t] = spend * 100; O.inv[t] = wIn * 100;
      }

      // --- the world as a whole ----------------------------------------------------------------------------------------
      const scale = o.total0 / (base == null ? (base = co2W, co2W) : base);                                              // match the 2026 global total
      const fossil = co2W * scale, landuse = 5.1 * (1 - .6 * r.clean * (o.scope === 'world' ? 1 : .05));
      cum += fossil + landuse; if (t > 0) temp += p.tcre * (fossil + landuse) + .004 * (1 - .7 * r.clean * (o.scope === 'world' ? 1 : .15));
      const effort = Math.pow(rdW / rdW0 / techIdx, p.ideas);                                                        // the more is known, the more research it takes to find the next thing
      const gF = (p.tfp * effort + p.ai * aiRamp * (.5 + .5 * effort) + J.a) / (1 - p.alpha);
      world.year.push(yr); world.temp.push(temp); world.co2.push(fossil + landuse); world.gF.push(gF); world.tech.push(techIdx); world.pool.push(pool);
      techIdx *= Math.exp(gF); AF *= Math.exp(gF);
    }
    return { world, S, T, base: o.base, L, p, opt: o };
  }

  // ---- Reading results --------------------------------------------------------------------------------------------------
  const WEIGHT = { h: 'net', annual: 'net', work: 'net', hourly: 'hrs' };
  function pick(res, id, key, t) { // id: country code, 'WLD', or a function(country) -> bool
    if (id !== 'WLD' && typeof id !== 'function') { const s = res.S.find(q => q.c.id === id); return s ? s.out[key][t] : NaN; }
    let a = 0, b = 0;
    for (const s of res.S) {
      if (typeof id === 'function' ? !id(s.c) : s.c.sub) continue;
      if (key === 'Y' || key === 'co2') { a += s.out[key][t]; b = 1; continue; }
      const w = key === 'home' || key === 'same' ? s.c.pop[t] * s.c.wa[t] : WEIGHT[key] ? s.out.net[t] : s.c.pop[t], v = s.out[key][t]; if (v === v) { a += v * w; b += w; }
    }
    if (key === 'S') return a / b;
    return a / b;
  }
  function series(res, id, key) { const o = []; for (let t = 0; t < res.T; t++) o.push(pick(res, id, key, t)); return o; }

  // Eight goals, each scored 0 to 100. 100 is about the best any country has done today, and scores can go a little past it.
  const GOALS = [
    { id: 'time', name: 'Free time', scale: '5 to 60 free hours a week' }, { id: 'health', name: 'Long, healthy life', scale: 'Life expectancy of 55 to 85' },
    { id: 'living', name: 'Living standard', scale: 'Spending of $4 to $130 a day, each doubling worth the same' }, { id: 'fair', name: 'Fairness', scale: 'Half inequality (Gini 60 to 25), half poverty' },
    { id: 'happy', name: 'Happiness', scale: 'Life satisfaction of 2.5 to 7.7' }, { id: 'ideas', name: 'New ideas', scale: 'Know-how growing 0 to 2.4% a year' },
    { id: 'nature', name: 'Nature', scale: 'Half warming (2.4 to 1.4 °C), half CO2 per person (16 to 1 tonnes)' }, { id: 'secure', name: 'Security', scale: 'Jobs, the shared floor, the shared fund, essentials made at home and, in the US, debt' }
  ];
  function goals(res, id, t) {
    const g = k => pick(res, id, k, t), z = (x, a, b) => clamp(100 * (x - a) / (b - a), 0, 100);
    const temp = res.world.temp[t], lead = Math.log(res.world.tech[t]) / Math.max(1, t);
    return {
      time: z(g('free'), 5, 60), health: z(g('le'), 55, 85), living: z(g('lnm'), Math.log(4), Math.log(130)),
      fair: id === 'WLD' ? .3 * z(-g('gini'), -60, -25) + .35 * z(-g('p8'), -80, 0) + .35 * z(-g('p3'), -20, 0) : .5 * z(-g('gini'), -60, -25) + .5 * z(-g('half'), -25, -4),
      happy: z(g('S'), 2.5, 7.7), ideas: z(lead, 0, .024), nature: .5 * z(-temp, -2.4, -1.4) + .5 * z(-g('co2pc'), -16, -1),
      secure: (.25 * z(-g('u'), -12, -2.5) + .25 * z(g('b'), 0, 18) + .15 * z(Math.log(1 + g('fundpc') / 1000), 0, Math.log(41)) + .2 * z(g('self'), 50, 100) + (id === 'USA' ? .15 * z(-g('debt'), -200, -40) : 0)) / (id === 'USA' ? 1 : .85)
    };
  }
  function score(res, id, w, t) { const g = goals(res, id, t); let a = 0, b = 0; for (const k in g) { const q = w && w[k] != null ? w[k] : 1; a += q * g[k]; b += q; } return a / b; }
  // The number the optimizer raises: the average of years 5, 10, 15 and 20, minus a charge for very high surtaxes.
  function objective(res, id, w) {
    const at = [7, 12, 17, 22].filter(t => t < res.T); let s = 0; for (const t of at) s += score(res, id, w, t);
    let worst = 0; for (const t of at) worst = Math.max(worst, pick(res, id === 'WLD' ? c => c.g === 'high_income' : id, 'surtax', t));
    return s / at.length - .6 * Math.max(0, worst - 12);
  }

  // Coordinate search with shrinking steps and random restarts. Small, clear, and good enough for 14 dials.
  function optimize(core, id, w, o) {
    o = Object.assign({ params: null, opt: null, starts: 3, seed: 7, lock: {}, onStep: null, rounds: [.25, .12, .06, .03] }, o || {});
    let seed = o.seed; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const ids = LEVERS.map(l => l.id), f = L => objective(run(core, L, o.params, o.opt), id, w);
    let best = null, bv = -1e9, n = 0; const total = o.starts * o.rounds.length;
    for (let k = 0; k < o.starts; k++) {
      let x = {}; for (const i of ids) x[i] = o.lock[i] != null ? o.lock[i] : k === 0 ? .5 : rnd(); let v = f(x);
      for (const st of o.rounds) {
        for (let pass = 0; pass < 3; pass++) {
          let moved = false;
          for (const i of ids) { if (o.lock[i] != null) continue;
            for (const d of [st, -st]) { const y = Object.assign({}, x, { [i]: clamp(x[i] + d, 0, 1) }); if (y[i] === x[i]) continue; const q = f(y); if (q > v + 1e-6) { x = y; v = q; moved = true; break; } } }
          if (!moved) break;
        }
        n++; if (o.onStep) o.onStep(n / total, v > bv ? x : best, Math.max(v, bv));
      }
      if (v > bv) { bv = v; best = x; }
    }
    for (const i of ids) best[i] = Math.round(best[i] * 100) / 100;
    return { L: best, value: bv };
  }

  // A state, city or any other part of a country, made from its country's record and a few local numbers. It never counts twice in the world totals.
  function place(core, par, q) {
    const P = core.find(c => c.id === par), k = q.pop / P.pop[0], y0 = P.Y * 1e3 / P.pop[0], y = q.y || y0, rel = q.pov == null ? 1 : q.pov;
    return Object.assign({}, P, { id: q.id, n: q.n, par, sub: 1, pop: P.pop.map(x => x * k), Y: y * q.pop / 1e3, sm: P.sm * Math.sqrt(y / y0), h: q.h || P.h, e: q.e || P.e, u: q.u == null ? P.u : q.u, le: q.le ? P.le.map(x => x + q.le) : P.le, ci: q.co2 ? P.ci * q.co2 * y0 / y : P.ci,
      ph: clamp(P.ph * rel, .5, 95), p3: clamp(P.p3 * rel, 0, 97), p8: clamp(P.p8 * rel, 0, 97) });
  }
  // The 50 US states, from a table of [code, name, millions of people, output per person, poverty rate, years of life in 2021, share at work, tonnes of CO2 a person in 2024]. Scaled so that together they match the nation.
  function states(core, q) {
    const us = core.find(c => c.id === 'USA'), n = q.reduce((a, s) => a + s[2], 0), av = i => q.reduce((a, s) => a + s[2] * s[i], 0) / n, k = us.Y * 1e3 / us.pop[0] / av(3), v = av(4), l = av(5), g = av(7);
    return q.map(s => place(core, 'USA', { id: 'US-' + s[0], n: s[1], pop: s[2], y: s[3] * k, pov: s[4] / v, le: +(s[5] - l).toFixed(2), e: s[6], co2: s[7] / g }));
  }
  // Who can turn each dial under United States law today: city or county, state, nation, and countries together. Shares of the dial, our judgement.
  const WHO = { time: [0, .25, .75, 0], jobs: [.2, .5, .3, 0], floor: [0, .15, .85, 0], health: [0, .3, .7, 0], services: [.3, .4, .3, 0], fund: [0, .3, .7, 0], land: [.5, .5, 0, 0], debt: [0, 0, 1, 0], homes: [.6, .35, .05, 0], clean: [.1, .35, .55, 0], science: [0, .1, .9, 0], markets: [.1, .35, .55, 0], world: [0, 0, .5, .5], share: [0, 0, .3, .7], community: [.7, .2, .1, 0], bots: [.1, .3, .6, 0], local: [.6, .3, .1, 0] };
  // The part of a plan that is left if only some levels of government act. on: [city, state, nation, world], each 0 or 1.
  function acting(L, on) { const o = {}; for (const k in L) o[k] = L[k] * (WHO[k] || [0, 0, 1, 0]).reduce((a, w, i) => a + w * on[i], 0); return o; }

  // The average for two adults once no home works more than 20 hours, as a share of 20. It is below 1 because some homes work less than the limit. From the 120,772 homes in homes.js.
  const every = q => { const e = clamp(q, .3, .95); return .635 + .8 * (e - .45) - .6375 * (e - .45) * (e - .65); };

  // The year from which no home in a place works more than a number of hours, while the person in the middle has a decent living. null if not before the model ends.
  function arrive(res, id, hours) {
    const v = series(res, id, 'same'), w = series(res, id, 'med'), e = series(res, id, 'e'), k = hours == null ? 20 : hours, g = k * every(e[0]); for (let t = 1; t < v.length; t++) { if (v[t] <= g * 1.0005 && w[t] >= DECENT) return res.base + t - 1 + (v[t - 1] <= g ? 1 : (v[t - 1] - g) / Math.max(1e-9, v[t - 1] - v[t])); } return null;
  }

  // The same, but measured by letting hours fall on past the goal, so that small differences show up. `far` is returned if it never happens.
  function eta(core, L, id, params, opt, hours) { const g = hours == null ? 20 : hours; return arrive(run(core, L, params, Object.assign({}, opt, { target: g * .55 })), id, g); }
  // The soonest year at any speed. Faster is not always sooner: cut hours too fast and the country is too poor to go on. Tries speeds from 3% to 12% a year, then looks closer around the best.
  function soonest(core, L, id, params, opt) {
    const at = {}, f = v => { v = Math.round(v * 1000) / 1000; if (!(v in at)) at[v] = arrive(run(core, L, Object.assign({}, params, { pace: v }), opt), id, (opt && opt.target) || 20); return at[v]; }, S = [.03, .04, .05, .06, .08, .12]; let b = null;
    for (const v of S) { const y = f(v); if (y != null && (b == null || y < at[b] - 1e-6)) b = v; } if (b == null) return null; const i = S.indexOf(b); for (const v of [((S[i - 1] || .025) + b) / 2, (b + (S[i + 1] || .14)) / 2]) { const y = f(v), k = Math.round(v * 1000) / 1000; if (y != null && y < at[b] - 1e-6) b = k; }
    return { year: at[b], pace: b };
  }
  // What the mind tries to raise: an earlier date, plus a better score on the eight goals in 2047. Seven points of score count as much as one year.
  function mission(core, L, id, params, opt) {
    const r = run(core, L, params, Object.assign({}, opt, { target: 11 })), a = arrive(r, id, 20), end = pick(r, id, 'home', r.T - 1), when = a == null ? r.base + r.T + Math.max(0, end - 17) : a, z = goals(r, id === 'WLD' ? 'WLD' : id, 22); let sum = 0; for (const g of GOALS) sum += z[g.id] / GOALS.length;
    return { eta: a, when, score: sum, J: 2100 - when + sum / 7, home: pick(r, id, 'home', 22), res: r };
  }

  // Random draw of all assumptions: triangular between low and high with the peak at the central value.
  function draw(rnd, luck) {
    const q = {}; if (luck !== false) { q.zw = ninv(clamp(rnd(), .003, .997)); q.zs = 1 + Math.floor(rnd() * 1e6); } for (const k in PARAMS) { const [m, a, b] = PARAMS[k], u = rnd(), c = (m - a) / (b - a); q[k] = u < c ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m)); }
    return q;
  }
  function rng(seed) { let s = seed || 1; return () => (s = (s * 48271) % 2147483647) / 2147483647; }

  // Change in spending power for each tenth of the population, compared with today's path (in %).
  function deciles(res, ref, id, t) {
    const A = res.S.find(s => s.c.id === id), B = ref.S.find(s => s.c.id === id), out = [];
    const f = (s, d) => { const O = s.out, b = O.b[t] / 100, G = O.gini[t] / (1 - b), sg = sigmaOf(G), z = ninv((d + .5) / 10); return O.m[t] * (b + (1 - b) * Math.exp(sg * z - sg * sg / 2)); };
    for (let d = 0; d < 10; d++) { const a = f(A, d), b = f(B, d), now = A.m0 * Math.exp(A.sig * ninv((d + .5) / 10) - A.sig * A.sig / 2); out.push({ plan: a, path: b, now }); }
    return out;
  }

  const api = { version: '5.0', LEVERS, PARAMS, P0, PLANS, GOALS, run, pick, series, goals, score, objective, optimize, arrive, eta, soonest, mission, place, states, WHO, acting, HOME, every, DECENT, SHOCKS, PACE, draw, rng, deciles, ncdf, ninv, sigmaOf, giniOf, below, clamp };
  api.source = '(' + engine.toString() + ')(self)';                // lets the app start a copy in a background worker
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OpenHours = api;
})(typeof self !== 'undefined' ? self : this);
