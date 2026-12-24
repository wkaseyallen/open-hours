/* Open Hours measures: 22 that come straight from the engine, plus 97 real-world statistics projected by how fast gaps have really closed. */
(function (root) {
  'use strict';
  const E = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.OpenHours;
  const DOMAINS = [['time', 'Time'], ['happy', 'Happiness'], ['health', 'Health'], ['money', 'Money and food'], ['work', 'Work'], ['home', 'Home and basics'], ['learning', 'Learning'], ['ideas', 'Ideas'], ['nature', 'Nature'], ['safety', 'Safety'], ['freedom', 'Freedom and voice']];
  // id, engine key, name, unit, direction, domain, decimals, best reference
  const CORE = [
    ['c_h', 'h', 'Average work week', 'hours', -1, 'time', 1], ['c_free', 'free', 'Free time', 'hours a week', 1, 'time', 1], ['c_work', 'work', 'Work and commuting', 'hours a week', -1, 'time', 1],
    ['c_annual', 'annual', 'Work in a year', 'hours', -1, 'time', 0], ['c_unpaid', 'unpaid', 'Chores and caring (estimate)', 'hours a week', -1, 'time', 1],
    ['c_S', 'S', 'Life satisfaction', 'score 0 to 10', 1, 'happy', 2],
    ['c_le', 'le', 'Life expectancy', 'years', 1, 'health', 1],
    ['c_m', 'm', 'Spending power per person', '$ a day', 1, 'money', 0], ['c_ypc', 'ypc', 'Output per person', '$ a year', 1, 'money', 0], ['c_gini', 'gini', 'Gap between rich and poor (Gini)', '0 equal, 100 unequal', -1, 'money', 1],
    ['c_p3', 'p3', 'People living on less than $3 a day', '%', -1, 'money', 1], ['c_p8', 'p8', 'People living on less than $8.30 a day', '%', -1, 'money', 1], ['c_half', 'half', 'People below half of 2025\'s typical income', '%', -1, 'money', 1],
    ['c_divd', 'divd', 'Yearly dividend per person', '$ a year', 1, 'money', 0], ['c_fund', 'fundpc', 'Shared fund per person', '$', 1, 'money', 0], ['c_tax', 'surtax', 'Extra tax needed', '% of economy', -1, 'money', 1], ['c_debt', 'debt', 'US federal debt', '% of economy', -1, 'money', 0],
    ['c_u', 'u', 'Unemployment', '%', -1, 'work', 1], ['c_e', 'e', 'Working-age people with a paid job', '%', 1, 'work', 0], ['c_hr', 'hourly', 'Output per hour worked', '$', 1, 'work', 0],
    ['c_co2', 'co2pc', 'Carbon dioxide per person', 'tonnes', -1, 'nature', 1], ['c_temp', 'temp', 'Global warming', '°C above 1850 to 1900', -1, 'nature', 2]
  ];
  // Move value v toward target F, closing share k of the gap each year for T years.
  function toward(v, F, kT, m) {
    if (m.k === 'log') { const f = Math.max(F * .7, .001); return v <= f ? v : f * Math.exp(Math.log(v / f) * Math.exp(-kT)); }
    return (F - v) * m.d <= 0 ? v : F - (F - v) * Math.exp(-kT);
  }
  // How hard the plan pushes on this measure in year t, 0 to 1.
  function effort(m, L, t, inst, rich) {
    let e = 0; for (const k in m.l) { const l = E.LEVERS.find(x => x.id === k); if (l) e += m.l[k] * (L[k] || 0) * Math.min(1, Math.max(0, t - 1) / l.ramp); }
    return e * inst * (rich ? 1 : .45 + .55 * Math.max(L.world || 0, 0)) * .8;                       // 0.8 = part of every programme slips
  }
  function metric(m, id, L, inst, rich, T) {
    const v0 = id === 'WLD' ? m.W : m.v[id]; if (v0 == null) return null;
    const out = [v0]; let kT = 0; for (let t = 1; t < T; t++) { const e = effort(m, L, t, inst, rich); kT += m.kb + e * Math.max(0, m.kf - m.kb); out.push(toward(v0, m.F, kT, m)); }
    return out;
  }
  // Measures the engine moves directly, so the two stay consistent.
  function direct(m, id, L, res, T) {
    const v0 = id === 'WLD' ? m.W : m.v[id]; if (v0 == null) return null; const out = [], l0 = E.pick(res, id, 'le', 0);
    for (let t = 0; t < T; t++) {
      if (/^sp_dyn_le00/.test(m.id)) { out.push(v0 + E.pick(res, id, 'le', t) - l0); continue; }                 // the same rise as the engine gives everyone
      const b = E.pick(res, id, 'b', t) / 100;
      if (m.id === 'si_dst_frst_20') out.push(.2 * 100 * b + (1 - b) * v0);
      else if (m.id === 'si_dst_10th_10') out.push(.1 * 100 * b + (1 - b) * v0);
      else out.push(v0 + 2.5 * (L.science || 0) * .78 * Math.min(1, Math.max(0, t - 1) / 8) * E.clamp(E.pick(res, id, 'ypc', t) / 45000, .15, 1));
    }
    return out;
  }
  // Cover and medical bills: the health dial moves them itself, on top of the usual pace. 0.8 = part of every programme slips.
  const BILLS = { sh_uhc_sci: .4, sh_uhc_fh40: .7, sh_uhc_fh40_impov: .7, sh_xpd_oopc_ch_zs: .5 };
  function bills(m, id, L, inst, rich, T) { const a = metric(m, id, L, inst, rich, T); return a && a.map((v, t) => { const k = BILLS[m.id] * (L.health || 0) * .8 * Math.min(1, Math.max(0, t - 1) / 8); return m.id === 'sh_uhc_sci' ? v + (100 - v) * k : v * (1 - k); }); }
  const DIRECT = { sp_dyn_le00_fe_in: 1, sp_dyn_le00_ma_in: 1, si_dst_frst_20: 1, si_dst_10th_10: 1, gb_xpd_rsdv_gd_zs: 1 };
  function all(m, id, L, inst, rich, T, res) { return DIRECT[m.id] ? direct(m, id, L, res, T) : BILLS[m.id] ? bills(m, id, L, inst, rich, T) : metric(m, id, L, inst, rich, T); }
  function core(res, c, id) {
    const s = c[1] === 'temp' ? res.world.temp.slice() : E.series(res, c[1] === 'debt' ? 'USA' : id, c[1]);
    return c[1] === 'e' ? s.map(x => x * 100) : s;
  }
  const api = { DOMAINS, CORE, metric: all, core, toward, effort };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Measures = api;
})(typeof self !== 'undefined' ? self : this);
