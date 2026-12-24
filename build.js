// node build.js : makes dist/ (the website) and "Open Hours.html" (one file that works without the internet).
// The site comes in groups. "core" is all the first page needs, "more" (the other pages and the learning AI) follows when the page is idle, "film" when somebody plays a film.
const fs = require('fs'), p = require('path'), crypto = require('crypto'), at = (...a) => p.join(__dirname, ...a), has = f => fs.existsSync(at(f)), R = f => fs.readFileSync(at(f), 'utf8'), J = f => JSON.parse(R('data/' + f)), js = v => JSON.stringify(v);
let esb = null; try { esb = require('esbuild'); } catch (e) { console.log('esbuild is not installed: the files stay large'); }
const small = (s, loader) => esb ? esb.transformSync(s, { minify: true, target: 'es2020', loader: loader || 'js', charset: 'utf8', legalComments: 'none' }).code : s;
const VERSION = JSON.parse(R('package.json')).version, NAME = 'Open Hours', SITE = 'https://wkaseyallen.github.io/open-hours/';

// ---- the model's own test against the past, kept with the data
const { res, out } = require('./tests/backtest.js')(), K = R('pipeline/kappa.csv').split('\n').slice(1).filter(Boolean).map(l => l.split(',')), le = ['sp_dyn_le00_fe_in', 'sp_dyn_le00_ma_in'].map(i => K.find(r => r[0] === i)).map(r => [+r[6], +r[7]]), nm = Object.fromEntries(J('core2005.json').map(c => [c.id, c.n]));
const back = { gdp: [res.gdp20.mae, res.gdp20.naive], hours: [res.hours20.mae, res.hours20.naive], pov: [res.poverty20.mae, res.poverty20.naive], happy: [res.happy20.mae, res.happy20.naive], le: [(le[0][0] + le[1][0]) / 2, (le[0][1] + le[1][1]) / 2], usa: res.usa.gdp20, co2: res.co2_world2025, pts: out.gdp20.map(x => [nm[x.id], +x.pred.toFixed(3), +x.real.toFixed(3), +x.w.toFixed(1)]) };
fs.writeFileSync(at('data/backtest.json'), js(back));

// ---- data
const PK = ['franklin', 'new-york', 'paris', 'nairobi'].filter(k => has('data/packs/' + k + '.json')), packs = L => 'window.OH_PACK=' + js(L.map(k => ({ key: k, at: J('packs/' + k + '.json').at }))) + ';', packJs = k => '(window.OH_PK=window.OH_PK||{})[' + js(k) + ']=' + R('data/packs/' + k + '.json') + ';';
const PL = J('places.json'); PL.topo = J('us.topo.json'); PL.lines = J('world.lines.json'); delete PL.topo.objects.nation; for (const k in PL.topo.objects) for (const g of PL.topo.objects[k].geometries) delete g.properties;
const plans = has('data/plans.json') ? J('plans.json') : null, mind = J('mind.json'); mind.S = {}; if (plans) mind.tries += plans.tries;
const maybe = (n, f) => has('data/' + f) ? 'window.' + n + '=' + js(J(f)) + ';' : '';
const DATA = {
  core: 'window.OH_DATA=' + js({ core: J('core2025.json'), world: J('world.json'), states: J('states.json'), sec: J('sectors.json') }) + ';' + maybe('OH_WORK', 'work.json'),
  places: 'window.OH_PLACES=' + js(require('./app/pack.js').pack(PL)) + ';',
  more: 'Object.assign(window.OH_DATA,' + js({ metrics: J('metrics.json'), hist: J('history.json'), long: J('us_week_long.json'), back, exam: J('mind_exam.json'), mind }) + ');window.OH_WEB=' + js(J('web.json')) + ';window.OH_JOBS=' + js(J('jobs.json')) + ';window.OH_GROW=' + js((g => ({ h: g.h, n: g.n, last: g.last }))(J('growth_test.json'))) + ';' + (plans ? 'window.OH_BEST=' + js(plans) + ';' : '') + 'window.OH_LEDGER=' + js(Object.assign(J('ledger.json'), { print: crypto.createHash('sha256').update(R('data/ledger.json')).digest('hex') })) + ';window.OH_PACE=' + js(J('pace.json')) + ';' + maybe('OH_HOURS', 'hours.json') + maybe('OH_MONEY', 'money.json'),
};

// ---- code, in the order it runs
const GROUP = {
  core: ['app/content.js', 'engine/engine.js', 'engine/homes.js', 'engine/supply.js', 'engine/work.js', 'engine/money.js', 'engine/measures.js', 'app/pack.js', 'app/app.js', 'app/places.js', 'app/real.js', 'app/lang.js', 'app/core.js', 'app/decide.js', 'app/share.js', 'app/story.js', 'app/boot.js'],
  more: ['engine/mind.js', 'app/moves.js', 'app/mindlink.js', 'app/deep.js', 'app/lenses.js', 'app/more.js', 'app/checks.js', 'app/jobs.js', 'app/papers.js', 'app/live.js', 'app/bank.js', 'app/compare.js', 'app/embed.js', 'app/voice.js', 'app/claude.js'],
  film: ['app/story-voice.js'],
}, code = (g, pk) => (g === 'core' ? packs(pk) + '\n' : '') + GROUP[g].filter(has).map(f => small(R(f))).join('\n');
const css = small(['style', 'pages', 'jobs', 'papers', 'live', 'voice', 'real', 'story', 'decide', 'bank', 'compare', 'embed', 'share'].map(f => 'app/' + f + '.css').filter(has).map(R).join('\n'), 'css');
const html = R('app/index.src.html').replace(/<!--@([\w-]+)-->/g, (m, f) => has('app/' + f + '.html') ? R('app/' + f + '.html') : '').replace(/\{\{version\}\}/g, VERSION).replace(/\{\{site\}\}/g, SITE);

// ---- the website
const CODE = { core: code('core', PK), more: code('more'), film: code('film') };
const D = at('dist'); fs.rmSync(D, { recursive: true, force: true }); for (const d of ['fonts', 'img', 'icons']) fs.mkdirSync(D + '/' + d, { recursive: true });
const put = (f, s) => fs.writeFileSync(D + '/' + f, s), IMG = ['earth', 'earth-s', 'us', 'clouds', 'clouds-s', 'poster'].filter(f => has('world/img/' + f + '.webp')), FT = ['barlow-400', 'barlow-500', 'barlow-600', 'barlow-c500'];
for (const f of IMG) fs.copyFileSync(at('world/img/' + f + '.webp'), D + '/img/' + f + '.webp'); for (const f of FT) fs.copyFileSync(at('app/fonts/' + f + '.woff2'), D + '/fonts/' + f + '.woff2'); if (has('app/icons')) for (const f of fs.readdirSync(at('app/icons'))) fs.copyFileSync(at('app/icons/' + f), D + '/icons/' + f);
put('data.js', DATA.core); put('places.js', DATA.places); put('app.js', CODE.core); put('world3d.js', R('world/world3d.js') + '\nOHA.boot();'); put('more.js', DATA.more + '\n' + CODE.more); put('film.js', CODE.film); put('style.css', css); for (const k of PK) put('pack-' + k + '.js', packJs(k));
if (has('app/embed.html')) put('embed.html', R('app/embed.html')), put('embed.js', small(R('app/embed.js'))), put('embed-data.js', 'window.OH_DATA=' + js({ core: J('core2025.json'), states: J('states.json') }) + ';');
if (has('engine/index.mjs')) fs.mkdirSync(D + '/data'), ['core2025.json', 'states.json', 'plans.json'].filter(f => has('data/' + f)).forEach(f => fs.copyFileSync(at('data/' + f), D + '/data/' + f));
if (has('engine/index.mjs')) fs.mkdirSync(D + '/engine'), ['engine.js', 'homes.js', 'supply.js', 'measures.js', 'work.js', 'money.js', 'index.mjs'].filter(f => has('engine/' + f)).forEach(f => fs.copyFileSync(at('engine/' + f), D + '/engine/' + f));
const  print = crypto.createHash('sha256').update(DATA.core + DATA.places + DATA.more + css + html + CODE.core + CODE.more + CODE.film + PK.map(packJs).join('') + R('world/world3d.js')).digest('hex').slice(0, 10);
const v = f => f + '?v=' + print;   // the version is part of every address, so a new page never runs with old code from somebody's cache
const FIRST = ['data.js', 'places.js', 'app.js', 'world3d.js'].map(v);   // they come down at once, but run only after the first picture is on the screen
put('index.html', html.replace('href="style.css"', () => `href="${v('style.css')}"`).replace('<!--web-->', () => '<!--web-->' + FIRST.map(f => `<link rel="preload" as="script" href="${f}">`).join('')).replace('<!--scripts-->', () => `<script>window.OH_GROUPS={more:['${v('more.js')}'],film:['${v('film.js')}']};(function(){var d=0;function go(){if(d++)return;${js(FIRST)}.forEach(function(f){var s=document.createElement('script');s.src=f;s.async=false;document.body.appendChild(s)})}requestAnimationFrame(function(){requestAnimationFrame(function(){setTimeout(go,40)})});setTimeout(go,600)})()</script>`));
if (has('app/sw.js')) put('sw.js', R('app/sw.js').replace('{{print}}', print)); if (has('app/manifest.json')) put('manifest.json', R('app/manifest.json')); put('.nojekyll', ''); put('version.json', js({ name: NAME, version: VERSION, build: print })); put('404.html', '<!doctype html><meta charset="utf-8"><title>Open Hours</title><meta http-equiv="refresh" content="0;url=' + SITE + '">');

// ---- one file for a computer without the internet. It holds everything, with the real Franklin, Indiana as the example town
const b64 = f => fs.readFileSync(at(f)).toString('base64'), safe = s => s.replace(/<\/script/g, '<\\/script'), box = s => '<script>' + safe(s) + '</script>'; let one = css; for (const f of FT) one = one.replace(new RegExp('fonts/' + f + '\\.woff2'), 'data:font/woff2;base64,' + b64('app/fonts/' + f + '.woff2')); if (has('world/img/poster.webp')) one = one.replace(/img\/poster\.webp/g, 'data:image/webp;base64,' + b64('world/img/poster.webp'));
const pics = 'window.OH_PICS=' + js(Object.fromEntries(['earth', 'us', 'clouds'].map(f => [f, 'data:image/webp;base64,' + b64('world/img/' + f + '.webp')]))) + ';window.OH_ALL=1;', first = PK.slice(0, 1);
const file = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>' + one + '</style>').replace(/<!--web-->[\s\S]*?<!--\/web-->/g, '').replace('<!--scripts-->', () => [pics, DATA.core, DATA.places, DATA.more, first.map(packJs).join(''), code('core', first), CODE.more, CODE.film, R('world/world3d.js'), 'OHA.boot()'].map(box).join('\n'));
fs.writeFileSync(at('Open Hours.html'), file);
const gz = f => require('zlib').gzipSync(fs.readFileSync(D + '/' + f), { level: 9 }).length, kb = n => Math.round(n / 1024) + ' KB'; console.log(`built ${VERSION} ${print}: one file ${(file.length / 1e6).toFixed(2)} MB. Web, compressed: ` + ['index.html', 'style.css', 'data.js', 'places.js', 'app.js', 'world3d.js', 'more.js', 'film.js'].map(f => f + ' ' + kb(gz(f))).join(', '));
