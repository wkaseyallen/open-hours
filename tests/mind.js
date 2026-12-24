// Does it really learn? Each version gets the same 5 places it has never seen, the same start and the same number of tries.
//   node tests/mind.js [practice tries] [tries per place]
const fs = require('fs'), E = require('../engine/engine.js'), M = require('../engine/mind.js'), core = JSON.parse(fs.readFileSync(__dirname + '/../data/core2025.json'));
const TRAIN = +process.argv[2] || 1500, N = +process.argv[3] || 100, L0 = E.PLANS.open.L, exam = ['ITA', 'KOR', 'BRA', 'POL', 'CAN'], school = core.filter(c => !exam.includes(c.id) && c.pop[0] > 5).map(c => c.id), t0 = Date.now();
const quiet = () => {}, best = {};
function sit(name, mind, ways) { let sum = 0, e25 = 0; const row = []; for (const id of exam) { const st = mind.begin(id, L0); for (let i = 0; i < N; i++) { mind.attempt(st, mind.genes, true); if (i === 24) e25 += st.best.J - st.J0; } row.push(+(st.best.J - st.J0).toFixed(2)); sum += st.best.J - st.J0; } console.log(name.padEnd(34), 'gain after 25', (e25 / exam.length).toFixed(3), 'after ' + N, (sum / exam.length).toFixed(3), 'guess error', mind.err && mind.err.toFixed(2), JSON.stringify(row), Math.round((Date.now() - t0) / 1000) + ' s'); return sum / exam.length; }
const mk = (seed, st, o) => { const m = M.create(E, core, quiet, Object.assign({ seed, lock: { debt: 1 } }, o)); if (st) m.load(JSON.parse(JSON.stringify(st))); return m; };
const T = M.create(E, core, m => { if (m.k === 'race') console.log('  race', m.races, m.won ? 'won, now version ' + m.version : 'lost', m.old.toFixed(2), m.now.toFixed(2)); }, { seed: 5, lock: { debt: 1 } }), rnd = E.rng(99);
if (process.argv[4]) { sit('one dial at a time', mk(7, null, { ways: ['nudge'] })); }
const fresh = [7, 8].map(s => sit('new mind, seed ' + s, mk(s)));
while (T.tries < TRAIN) { const id = school[Math.floor(rnd() * school.length)], st = T.begin(id, L0); for (let i = 0; i < 50; i++) T.attempt(st, T.genes, true); if (T.tries % 500 < 50) T.race([0, 0, 0].map(() => school[Math.floor(rnd() * school.length)]), L0, 25); }
const S = T.state(); fs.writeFileSync(__dirname + '/../data/mind.json', JSON.stringify(S)); console.log('practised', T.tries, 'tries, guess error', T.err.toFixed(2), 'version', T.version, JSON.stringify(T.genes), JSON.stringify(Object.fromEntries(Object.entries(T.arms).map(([k, a]) => [k, +a.v.toFixed(3)]))));
const old = [7, 8].map(s => sit('trained mind, seed ' + s, mk(s, S))); const a = (fresh[0] + fresh[1]) / 2, b = (old[0] + old[1]) / 2; console.log('new', a.toFixed(3), 'trained', b.toFixed(3), 'ratio', (b / a).toFixed(2));
