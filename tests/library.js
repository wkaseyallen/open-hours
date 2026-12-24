// node tests/library.js [tries] : the trained mind works on every country, every US state and the world, one after the other, and keeps its best plan for each. Writes data/plans.json
const fs = require('fs'), E = require('../engine/engine.js'), M = require('../engine/mind.js'), J = f => JSON.parse(fs.readFileSync(__dirname + '/../data/' + f)), core = J('core2025.json'), ST = E.states(core, J('states.json')), L0 = E.PLANS.open.L, N = +process.argv[2] || 60, C = core.slice(), m = M.create(E, C, () => { }, { seed: 11, lock: { debt: 1 } }), R = {};
const S = J('mind.json'); S.S = {}; m.load(S); const t0 = Date.now(), list = [['WLD', N]].concat(core.slice().sort((a, b) => b.pop[0] - a.pop[0]).map(c => [c.id, N]), ST.map(s => [s.id, Math.round(N / 3)])); let n = 0, all = 0;
const save = () => fs.writeFileSync(__dirname + '/../data/plans.json', JSON.stringify({ note: 'tests/library.js: the best plan the mind found for each place. x: the 17 dials in the order of LEVERS, 0 to 100. a: before (year of the goal, score), b: after. n: tries', tries: all, places: R }));
for (const [id, k] of list) {
  C.length = core.length; const s = ST.find(q => q.id === id); if (s) C.push(s); const st = m.begin(id, L0); if (s && R.USA) m.tip(id, R.USA.x.map(v => v / 100)); for (let i = 0; i < k; i++) m.attempt(st, m.genes, true); all += k;
  const f = q => [q.eta == null ? null : +q.eta.toFixed(1), +q.score.toFixed(1)]; R[id] = { x: st.x.map(v => Math.round(v * 100)), a: f(st.first), b: f(st.best), n: k }; if (++n % 5 === 0) { save(); console.log(n, id, JSON.stringify(R[id].a), JSON.stringify(R[id].b), (st.best.J - st.J0).toFixed(2), Math.round((Date.now() - t0) / 1000) + ' s'); }
}
save();
