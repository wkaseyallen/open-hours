/*
  Open Hours for programs: one import, plain objects back. Works in Node 18 or newer, in Deno and in browsers, without a build step.

    import { run, compare, places, plans } from './engine/index.mjs';
    run({ place: 'USA', plan: 'open' }).at(2047).hours_per_home;      // 28.4

  MIT licence. No dependencies. It needs engine.js beside it and three files from data/. All words and units: docs/API.md.
*/
import * as M from './engine.js';
const E = M.default && M.default.run ? M.default : globalThis.OpenHours;                    // Node reads engine.js as CommonJS, browsers and Deno as a script that sets a global
const load = async f => { const u = new URL('../data/' + f, import.meta.url); if (u.protocol !== 'file:') { const r = await fetch(u); if (!r.ok) throw new Error(`Open Hours could not load ${u}`); return r.json(); } const { readFile } = await import('node:fs/promises'); return JSON.parse(await readFile(u, 'utf8')); };
const [CORE, ST, BEST] = await Promise.all([load('core2025.json'), load('states.json'), load('plans.json').catch(() => ({ places: {} }))]), STATES = E.states(CORE, ST);

const Y0 = 2025, SEED = 2027, PLACES = CORE.concat(STATES), IDS = E.LEVERS.map(l => l.id), clamp = E.clamp;
// Homes of working age that already work 20 hours a week or less, in percent. From the 120,772 homes in homes.js (tests/api.mjs checks them). Other countries: 17, an assumption
const FIRST = Object.fromEntries('AK12.7 AL24.1 AR20.5 AZ18.8 CA19.2 CO15.4 CT13.1 DE16.0 FL19.5 GA21.0 HI17.9 IA13.6 ID15.8 IL16.6 IN16.7 KS16.1 KY20.6 LA21.6 MA14.8 MD15.2 ME18.1 MI19.3 MN12.5 MO17.1 MS25.1 MT14.7 NC19.2 ND13.5 NE11.6 NH13.9 NJ14.6 NM24.5 NV16.5 NY18.2 OH16.9 OK17.6 OR18.5 PA17.6 RI14.5 SC19.0 SD9.5 TN20.3 TX17.9 UT15.2 VA16.8 VT11.2 WA18.9 WI15.9 WV21.8 WY11.8'.split(' ').map(q => ['US-' + q.slice(0, 2), +q.slice(2)])); FIRST.USA = 17.9;

// name: [engine key, unit, better, factor]
const KEYS = {
  hours_per_home: ['home', 'hours of paid work a week, for two adults of working age', 'less'],
  homes_at_20_pct: [null, 'percent of homes of working age that work 20 hours a week or less', 'more'],
  middle_spending_usd: ['med', 'dollars a year for the person in the middle', 'more', 365],
  same_money_or_more_pct: [null, 'percent of people with at least as much money as in 2025. null for US states', 'more'],
  below_half_typical_pct: ['half', "percent of people below half of 2025's typical income", 'less'],
  below_3_usd_pct: ['p3', 'percent of people on less than $3 a day', 'less'],
  below_8_30_usd_pct: ['p8', 'percent of people on less than $8.30 a day', 'less'],
  life_expectancy: ['le', 'years', 'more'],
  co2_tonnes: ['co2pc', 'tonnes of CO2 a person a year', 'less'],
  extra_income_tax_pct: ['surtax', 'new taxes, percent of the economy', 'less'],
  debt_pct: ['debt', 'federal debt, percent of the economy. United States only', 'less'],
  hours_per_home_same_jobs: ['same', 'hours a week for two adults, if as many people had a job as in 2025. The date is judged on this', 'less'],
  hours_per_worker: ['h', 'hours a week for each person with a job', 'less'],
  share_employed: ['e', 'share of people of working age with a job, 0 to 1', 'more'],
  unemployment_pct: ['u', 'percent of people who want a job', 'less'],
  free_hours: ['free', 'free hours a week, person with a job', 'more'],
  robot_hours_per_home: ['mach', 'hours of work a week done by robots for each home', ''],
  free_services_usd: ['svc', 'dollars a year for each person in free services', 'more'],
  output_bn_usd: ['Y', 'billion dollars a year, the whole economy', 'more'],
  output_per_person_usd: ['ypc', 'dollars a year for each person', 'more'],
  gini: ['gini', 'gap between rich and poor, 0 to 100', 'less'],
  happiness: ['S', 'scale of 0 to 10', 'more'],
  plan_cost_pct: ['cost', 'cost of the plan, percent of the economy', ''],
  dividend_usd: ['divd', 'yearly dividend for each person in dollars, before the cash help it replaces', 'more'],
  shared_fund_usd: ['fundpc', 'dollars in the shared fund for each person', 'more']
};
const fail = t => { throw new Error('Open Hours: ' + t); };

export const version = E.version;
/** Every number that comes back, with its unit and which way is better. */
export const measures = () => Object.fromEntries(Object.entries(KEYS).map(([k, q]) => [k, { unit: q[1], better: q[2] || null }]));
/** Every assumption: the standard value, the low and high ends, and what it is. */
export const assumptions = () => Object.fromEntries(Object.entries(E.PARAMS).map(([k, v]) => [k, { standard: v[0], low: v[1], high: v[2], group: v[3], what: v[4] }]));
/** The world, 168 countries and 50 US states. places('ind') finds those with these letters in the name or the code. */
export function places(find) {
  const q = String(find || '').toLowerCase(), all = [{ id: 'WLD', name: 'The world', level: 'world', people_millions: +CORE.reduce((a, c) => a + c.pop[0], 0).toFixed(1) }].concat(PLACES.map(c => ({ id: c.id, name: c.n, level: c.par ? 'state' : 'country', people_millions: +c.pop[0].toPrecision(6) })));
  return q ? all.filter(c => c.id.toLowerCase() === q || c.name.toLowerCase().includes(q)) : all;
}
/** The ready-made plans. 'ai' is a ninth one: what the search found for one place. */
export const plans = () => Object.entries(E.PLANS).map(([id, p]) => ({ id, name: id === 'today' ? "Today's rules" : p.name, note: p.note, dials: dials(p.L) }));
const dials = L => Object.fromEntries(IDS.map(i => [i, (L && L[i]) || 0]));

/** Reads a link from the app, or the part after its #. Gives { place, plan, assumptions }. */
export function parse(link) {
  const m = new RegExp(`(?:^|[#~/])([A-Za-z][A-Za-z0-9-]{1,11})-([0-9a-k]{${IDS.length}})(?![0-9A-Za-z])((?:![^!#\\s]*)*)`).exec(String(link).trim()); if (!m) fail(`this is not a link to a plan: ${link}`);
  const plan = { dials: Object.fromEntries(IDS.map((k, i) => [k, parseInt(m[2][i], 36) / 20])), who_acts: [1, 1, 1, 1], options: {} }, more = {};
  for (const x of m[3].split('!').filter(Boolean)) { const [k, t] = x.split('='), v = parseFloat(t), r = E.PARAMS[k]; if (k === 'act' && /^[01]{4}$/.test(t)) plan.who_acts = [...t].map(Number); else if (k === 'goal') plan.options.target = clamp(v, 2, 40); else if (k === 'keep') plan.options.keep = clamp(v, .8, 2); else if (k === 'guard') plan.options.guard = clamp(v, 0, 2); else if (k === 'pace') plan.pace = v; else if (k.startsWith('d_') && IDS.includes(k.slice(2))) plan.dials[k.slice(2)] = clamp(v, 0, 1); else if (r && v === v) { const w = r[2] - r[1]; more[k] = clamp(v, Math.min(r[1], Math.max(0, r[1] - w)), r[2] + w); } }
  return { place: m[1], plan, assumptions: more };
}
/** The part of a link after the #. Dials are rounded to steps of 5%. */
export const link = (place, plan) => { const p = readPlan(plan, place); return `${place}-${IDS.map(k => Math.round(p.dials[k] * 20).toString(36)).join('')}${p.pace === E.PACE ? '' : '!pace=' + p.pace}`; };

function readPlan(q, place) {
  const std = { who_acts: [1, 1, 1, 1], options: { target: 20, keep: 1, guard: 0 }, pace: E.PACE };
  if (typeof q === 'string') {
    if (q === 'ai') { const b = BEST.places[place] || fail(`there is no AI plan for ${place}`); return Object.assign(std, { name: "The AI's plan", dials: Object.fromEntries(IDS.map((k, i) => [k, b.x[i] / 100])) }); }
    if (E.PLANS[q]) return Object.assign(std, { name: q === 'today' ? "Today's rules" : E.PLANS[q].name, dials: dials(E.PLANS[q].L) }); if (/-[0-9a-k]{17}/.test(q)) q = Object.assign({ name: 'From a link' }, parse(q).plan); else fail(`there is no plan called "${q}". Try ${Object.keys(E.PLANS).join(', ')}, ai, a link, or { dials: { time: 1 } }`);
  }
  if (!q || typeof q !== 'object' || !q.dials) fail('a plan needs dials, for example { name: "Mine", dials: { time: 1, health: 1 } }');
  for (const k in q.dials) if (!IDS.includes(k)) fail(`there is no dial called "${k}". The dials: ${IDS.join(', ')}`); else if (!(q.dials[k] >= 0 && q.dials[k] <= 1)) fail(`the dial "${k}" must be between 0 and 1`);
  return { name: q.name || 'My plan', dials: dials(q.dials), who_acts: q.who_acts || std.who_acts, options: Object.assign(std.options, q.options), pace: q.pace == null ? E.PACE : q.pace };
}
function readPlace(q) { // an id, a name, or your own: { name, in: 'USA', people: 80000, income: 1.1, poverty: .9 }, shares of the country's average
  if (typeof q === 'object' && q) { const par = CORE.find(c => c.id === (q.in || q.par)) || fail('your own place needs a country, for example { name: "Mytown", in: "KEN", people: 50000 }'), y0 = par.Y * 1e3 / par.pop[0], v = q.pop ? q : { pop: q.people / 1e6, y: y0 * (q.income || 1), pov: q.poverty }; if (!(v.pop > 0)) fail('your own place needs a number of people'); const id = q.id || 'my-place', c = E.place(CORE, par.id, Object.assign({}, v, { id, n: q.name || 'My place' })); return { id, name: c.n, core: CORE.concat([c]), us: par.id === 'USA', z: q.middle_z }; }
  const t = String(q == null ? 'USA' : q), c = t === 'WLD' ? null : PLACES.find(x => x.id === t.toUpperCase()) || PLACES.find(x => x.n.toLowerCase() === t.toLowerCase()) || (t.toUpperCase() === 'WLD' || /^the world$/i.test(t) ? null : fail(`there is no place called "${t}". places("${t.slice(0, 4)}") may find it`));
  return c ? { id: c.id, name: c.n, core: c.par ? CORE.concat([c]) : CORE, us: c.id === 'USA' || c.par === 'USA' } : { id: 'WLD', name: 'The world', core: CORE, us: false };
}
const readP = q => { for (const k in q || {}) if (!E.PARAMS[k] && k !== 'zs' && k !== 'zw') fail(`there is no assumption called "${k}"`); return Object.assign({}, q); };
const Z = {}, quant = n => Z[n] || (Z[n] = Array.from({ length: n }, (_, i) => E.ninv((i + .5) / n)));
// spending a day at place z in the line from poor to rich
const spend = (r, id, t) => { const O = r.S.find(s => s.c.id === id).out, b = O.b[t] / 100, g = E.sigmaOf(O.gini[t] / (1 - b)); return z => O.m[t] * (b + (1 - b) * Math.exp(g * z - g * g / 2)); };
function one(r, pl, frozen, key, t) {
  const q = KEYS[key], sid = pl.us ? 'USA' : pl.id; if (!q[0] && pl.us && (pl.z != null || key === 'same_money_or_more_pct' && /^US-/.test(pl.id))) return null;      // the app counts these home by home
  if (key === 'homes_at_20_pct') { const f = FIRST[pl.id] || (pl.us ? FIRST.USA : 17), a = E.pick(r, sid, 'same', 0), g = 20 * E.every(E.pick(r, sid, 'e', 0)); return f + (100 - f) * (frozen ? 0 : clamp((a - E.pick(r, sid, 'same', t)) / (a - g), 0, 1)); }
  if (key === 'same_money_or_more_pct') { const n = pl.id === 'WLD' ? 40 : 200, share = id => { const a = spend(r, id, 0), b = spend(r, id, t); return quant(n).filter(z => b(z) >= a(z) * .995).length / n * 100; }; if (pl.id !== 'WLD') return share(sid); let u = 0, w = 0; for (const c of CORE) { u += share(c.id) * c.pop[t]; w += c.pop[t]; } return u / w; }
  if (key === 'middle_spending_usd' && pl.z != null) return spend(r, 'USA', t)(pl.z) * 365; if (key === 'debt_pct' && pl.id !== 'USA') return null;
  const v = E.pick(r, pl.id, q[0], t) * (q[3] || 1); return v === v ? v : null;
}

/** One plan in one place, 2025 to 2080. shocks: [{ id: 'crash', year: 2030 }], see E.SHOCKS in engine.js. */
export function run({ place = 'USA', plan = 'open', assumptions: P = {}, shocks } = {}) {
  const pl = readPlace(place), p = readPlan(plan, pl.id), given = readP(P), r = E.run(pl.core, E.acting(p.dials, p.who_acts), Object.assign({ pace: p.pace }, given), Object.assign({}, p.options, shocks && { shocks })), frozen = !(p.dials.time > 0), years = r.world.year.slice(), T = y => { const t = y - Y0; return t >= 0 && t < r.T && t % 1 === 0 ? t : fail(`${y} is not a year from ${Y0} to ${Y0 + r.T - 1}`); }, eta = E.arrive(r, pl.id, 20); let all;
  return {
    place: { id: pl.id, name: pl.name }, plan: p, years, version,
    /** The first year in which no home works more than 20 hours, with a fraction. null: not by 2080. */
    every_home_at_20: eta,
    /** All numbers of one year. */
    at: y => { const t = T(y); return Object.fromEntries(Object.keys(KEYS).map(k => [k, one(r, pl, frozen, k, t)])); },
    /** All numbers of all years, as lists beside `years`. */
    get series() { return all || (all = Object.fromEntries(Object.keys(KEYS).map(k => [k, years.map((_, t) => one(r, pl, frozen, k, t))]))); },
    /** Money to spend a year for each tenth of the people, from the poorest to the richest. Not for the world. */
    by_tenth: y => pl.id === 'WLD' ? fail('the world has no list of incomes to sort. Take a country') : E.deciles(r, r, pl.id, T(y)).map(q => q.plan * 365),
    /** The engine's own result, for everything else. */
    raw: r
  };
}

/** Up to any number of plans in the same place. With worlds: 60, each plan also meets the same 60 random worlds (this takes about 0.1 seconds for each plan and world). */
export function compare({ place = 'USA', plans: list = ['today', 'open'], years = [2032, 2047], assumptions: P = {}, worlds = 0, seed = SEED, measures: want } = {}) {
  const pl = readPlace(place), keys = want || Object.keys(KEYS).slice(0, 11), R = list.map(q => run({ place, plan: q, assumptions: P })), base = run({ place, plan: 'today', assumptions: P }), rnd = E.rng(seed), W = R.map(() => []); keys.forEach(k => KEYS[k] || fail(`there is no measure called "${k}"`));
  const pickY = (r, y) => { const a = r.at(y); return Object.fromEntries(keys.map(k => [k, a[k]])); }, minus = (a, b) => Object.fromEntries(keys.map(k => [k, a[k] == null ? null : a[k] - b[k]]));
  for (let w = 0; w < worlds; w++) { const q = E.draw(rnd); R.forEach((r, i) => { const x = E.run(pl.core, E.acting(r.plan.dials, r.plan.who_acts), Object.assign({}, q, { pace: q.pace * r.plan.pace / E.PACE }), r.plan.options), f = !(r.plan.dials.time > 0); W[i].push({ eta: E.arrive(x, pl.id, 20) || 2081, y: Object.fromEntries(years.map(y => [y, Object.fromEntries(keys.map(k => [k, one(x, pl, f, k, y - Y0)]))])) }); }); }
  const three = L => { const a = L.slice().sort((x, y) => x - y), g = p => a[Math.floor(p * (a.length - 1))]; return { low: g(.1), middle: g(.5), high: g(.9) }; }, out = { place: R[0].place, years, worlds, seed: worlds ? seed : null, plans: R.map((r, i) => Object.assign({ name: r.plan.name, plan: r.plan, every_home_at_20: r.every_home_at_20, at: Object.fromEntries(years.map(y => [y, pickY(r, y)])), minus_today: Object.fromEntries(years.map(y => [y, minus(pickY(r, y), pickY(base, y))])) }, worlds ? { ranges: Object.assign({ every_home_at_20: three(W[i].map(q => q.eta)) }, Object.fromEntries(years.map(y => [y, Object.fromEntries(keys.map(k => [k, W[i][0].y[y][k] == null ? null : three(W[i].map(q => q.y[y][k]))]))]))) } : {})) };
  /** In how many worlds plan number a is better than plan number b. */
  if (worlds) out.wins = (a, b, key, year) => { const s = KEYS[key][2] === 'less' ? -1 : 1; return W[a].filter((q, i) => { const x = q.y[year][key], y = W[b][i].y[year][key]; return (x - y) * s > 5e-4 * Math.max(1, Math.abs(x)); }).length; }; return out;
}

/** Runs a JSON file from the compare page again and says how far the numbers are apart. Files hold 9 digits. In the app two rows of US places are counted in 120,772 homes: points_apart says how far the short rule here is from that count. */
export function rerun(file) {
  const J = typeof file === 'string' ? JSON.parse(file) : file; if (!J || J.what !== 'Open Hours comparison' || J.schema !== 1) fail('this is not a file from the compare page');
  const P = {}; for (const k in J.assumptions) if (J.assumptions[k].used !== E.P0[k]) P[k] = J.assumptions[k].used; const place = J.place.inputs ? Object.assign({ id: J.place.id, name: J.place.name, middle_z: J.place.middle_z }, J.place.inputs) : J.place.id;
  let n = 0, worst = 0, where = ''; const about = {}, skipped = new Set(), results = J.plans.map(p => { const r = run({ place, plan: p, assumptions: P }); for (const k in p.results) { if (!KEYS[k]) { skipped.add(k); continue; } if (r.series[k].every(v => v == null)) skipped.add(k); p.results[k].forEach((a, i) => { const b = r.series[k][i]; if (a == null || b == null) return; if (!KEYS[k][0]) { about[k] = Math.max(about[k] || 0, Math.abs(a - b)); return; } n++; const d = Math.abs(a - b) / Math.max(1e-3, Math.abs(a), Math.abs(b)); if (d > worst) { worst = d; where = `${p.name}, ${k}, ${J.years[i]}: ${a} against ${b}`; } }); } return r; });
  return { same: worst < 1e-6 && J.version === version, version: J.version, compared: n, largest_difference: worst, where, points_apart: about, not_checked: [...skipped], results };
}
