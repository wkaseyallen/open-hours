/* One place on one small card, for a newspaper or a school page. Needs engine.js and the list of countries, nothing else.
   In a frame: embed.html#USA-<plan>. Inside the app: the preview on the compare page, and the whole window with #embed or ?embed=1. */
(function () {
  'use strict';
  const E = window.OpenHours, D = window.OH_DATA; if (!E || !D) return;
  const N = E.LEVERS.length, Y0 = 2025, Y1 = 2080, clamp = E.clamp, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const fx = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }), usd = v => '$' + fx(v >= 1e4 ? Math.round(v / 100) * 100 : v >= 1000 ? Math.round(v / 10) * 10 : v), yr = v => String(Math.ceil(v - .05));
  const words = s => { s = String(s || '').trim(); return /^[\p{L}\p{M}\p{N} .,'’()-]{1,60}$/u.test(s) ? s : ''; };

  // A plan in an address: PLACE-<one letter for each dial, in steps of 5%>!name=value!name=value
  const RE = new RegExp(`(?:^|[#~/])([A-Za-z][A-Za-z0-9-]{1,11})-([0-9a-k]{${N}})(?![0-9A-Za-z])((?:![^!#\\s]*)*)`);
  function parse(text) {
    const m = RE.exec(String(text || '').trim()); if (!m) return null; const q = { place: m[1], L: {}, P: {}, act: [1, 1, 1, 1], o: { target: 20, keep: 1, guard: 0 } }; E.LEVERS.forEach((l, i) => { q.L[l.id] = parseInt(m[2][i], 36) / 20; });
    for (const x of m[3].split('!')) {
      const i = x.indexOf('='); if (i < 1) continue; const n = x.slice(0, i); let t = x.slice(i + 1); try { t = decodeURIComponent(t); } catch (e) { continue; } const v = parseFloat(t), R = E.PARAMS[n];
      if (n === 'act') { if (/^[01]{4}$/.test(t)) q.act = [...t].map(Number); } else if (n === 'goal') { if (v >= 2 && v <= 40) q.o.target = v; } else if (n === 'keep') { if (v >= .8 && v <= 2) q.o.keep = v; } else if (n === 'guard') { if (v >= 0 && v <= 2) q.o.guard = v; } else if (n === 'y') { if (v >= Y0 && v <= Y1) q.y = Math.round(v); }
      else if (n.startsWith('d_')) { if (n.slice(2) in q.L && v >= 0 && v <= 1) q.L[n.slice(2)] = v; } else if (n === 'n') q.n = words(t); else if (n === 'z') { if (Math.abs(v) < 4) q.z = v; } else if (n === 'c') q.rec = record(t); else if (R && v === v) { const w = R[2] - R[1]; q.P[n] = clamp(v, Math.min(R[1], Math.max(0, R[1] - w)), R[2] + w); }
    }
    if (q.rec) q.rec.id = q.place; return q;
  }
  // a county, a city or a region is made from its country and seven numbers
  const REC = [['pop', 1e-4, 2e3], ['y', 100, 4e5], ['pov', .05, 5], ['e', .2, .95], ['le', -20, 20], ['co2', .02, 20], ['u', 0, 40]];
  function record(t) { const a = t.split('_'), r = { par: a[0] }; if (!D.core.some(c => c.id === r.par)) return null; REC.forEach(([k, lo, hi], i) => { const v = parseFloat(a[i + 1]); if (v >= lo && v <= hi) r[k] = v; }); return r.pop ? r : null; }
  const pack = (r, name, z) => `!c=${[r.par].concat(REC.map(q => r[q[0]] == null ? '' : +(+r[q[0]]).toPrecision(5))).join('_')}!n=${encodeURIComponent(words(name))}${z == null ? '' : '!z=' + z.toFixed(4)}`;

  function solve(q) {
    let c = D.core.find(x => x.id === q.place), core = D.core; if (!c && q.place !== 'WLD') { c = q.rec ? E.place(core, q.rec.par, q.rec) : E.states(core, D.states).find(x => x.id === q.place); if (c) core = core.concat([c]); else { c = core.find(x => x.id === 'USA'); q.place = 'USA'; } }
    return { name: q.n || (c ? c.n : 'The world') || 'This place', runs: [E.run(core, E.acting(q.L, q.act), q.P, q.o), E.run(core, {}, q.P)] };
  }

  const CSS = `:host{all:initial;display:block;height:100%}*{box-sizing:border-box;margin:0}
.w{container-type:size;height:100%;min-height:440px;background:#050708;color:#f1f5f6;font:400 16px/1.4 Barlow,"DIN Alternate","Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums}
.c{height:100%;padding:16px;display:grid;grid-template:auto auto minmax(90px,1fr) auto auto/minmax(0,1fr);gap:0}
.t{display:flex;justify-content:space-between;gap:12px;align-items:start}.t h1{font-weight:500;font-size:20px;line-height:1.15;text-wrap:balance}.t svg{width:26px;height:26px;flex:none}
.n{display:flex;align-items:center;gap:14px;margin:12px 0 0}.n b{font-weight:500;font-size:76px;line-height:.86;letter-spacing:-.045em;min-width:1.08em}.n b.am{color:#ffb020}.n span{font-size:16px;line-height:1.28;color:#dfe7ea}.n em{display:block;font-style:normal;color:#94a5ad}
.p{position:relative;margin-top:16px;min-height:0;display:flex;flex-direction:column}.p>span{font-size:14.5px;line-height:1.2;color:#dfe7ea;text-align:right;padding-bottom:5px}.p figure{position:relative;flex:1;min-height:0}.p svg{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:visible}
.p i{position:absolute;top:-4px;bottom:0;right:0;background:#0507088c;border-left:1.5px solid #fff;pointer-events:none}
.r{display:block;position:relative}input{appearance:none;display:block;width:calc(98.6% + 14px);height:34px;margin:0 0 0 calc(.7% - 7px);background:none;cursor:ew-resize}input::-webkit-slider-runnable-track{height:2px;background:#55666e}input::-moz-range-track{height:2px;background:#55666e}input::-webkit-slider-thumb{appearance:none;width:14px;height:26px;border-radius:3px;background:#fff;margin-top:-12px}input::-moz-range-thumb{width:14px;height:26px;border:0;border-radius:3px;background:#fff}input:focus-visible,a:focus-visible{outline:2px solid #fff;outline-offset:2px}
.a{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 12px;font-size:14px;color:#94a5ad;margin-top:-3px}.a span:nth-child(3){order:1;flex-basis:100%}
.k{display:grid;grid-template-columns:1fr 1fr;gap:12px;border-top:1px solid #ffffff2b;margin-top:9px;padding-top:9px;font-size:14px;line-height:1.28;color:#94a5ad}.k b{display:block;font-weight:500;font-size:21px;line-height:1.2;color:#fff}
.f{font-size:14px;line-height:1.3;color:#94a5ad;margin-top:10px;display:flex;justify-content:space-between;gap:4px 14px;flex-wrap:wrap}a{color:#fff;text-underline-offset:3px}
@container (min-width:420px){.a span:nth-child(3){order:0;flex-basis:auto}.a span:nth-child(2){order:1}.c{padding:20px 22px}.t h1{font-size:23px}.n b{font-size:96px}.n span{font-size:18px}.k b{font-size:25px}.k{font-size:15px}}
@container (min-width:680px){.c{padding:26px 30px;grid-template:auto minmax(0,1fr) auto auto auto/minmax(230px,34%) minmax(0,1fr);column-gap:38px}.t{grid-column:1/-1}.t h1{font-size:27px}.n{grid-area:2/1;flex-direction:column;align-items:start;justify-content:center;gap:18px;margin:0}.n b{font-size:150px}.n span{font-size:20px}.n em{margin-top:6px}.p{grid-area:2/2}.x{grid-area:3/2}.k{grid-area:4/1/5/3;margin-top:16px;padding-top:13px}.k b{font-size:28px}.f{grid-area:5/1/6/3}}`;
  const LOGO = '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12.2" fill="none" stroke="#fff" stroke-width="1.4"/><path d="M14 14V1.8A12.2 12.2 0 0 1 24.6 8z" fill="#ffb020"/></svg>';
  // white is the first 20 hours, amber is every hour above them. The line is today's rules
  function bars(h, now, top) { let a = '', b = ''; h.forEach((v, t) => { const w = Math.min(20, v); a += `M${t} ${top}v${-w}h.8v${w}z`; if (v > 20) b += `M${t} ${top - 20.7}v${20.7 - v}h.8v${v - 20.7}z`; }); return `<svg viewBox="0 0 ${h.length - .2} ${top}" preserveAspectRatio="none" aria-hidden="true"><path fill="#f1f5f6" d="${a}"/><path fill="#ffb020" d="${b}"/><path fill="none" stroke="#c3d0d6" stroke-width="2" vector-effect="non-scaling-stroke" d="M0 ${now.map((v, t) => (t ? `L${t + .4} ` : '') + (top - v).toFixed(2)).join('')}"/></svg>`; }

  // host: any element. code: the text after the # of a link. opt: {runs, name, link, play}
  function mount(host, code, opt) {
    opt = opt || {}; const q = parse(code) || parse('USA-' + E.LEVERS.map(l => Math.round((E.PLANS.open.L[l.id] || 0) * 20).toString(36)).join('')), s = opt.runs ? { name: q.n || opt.name, runs: opt.runs } : solve(q), id = q.place, T = s.runs[0].T, home = s.runs.map(r => E.series(r, id, 'home'));
    const mid = (r, t) => { if (q.z == null) return E.pick(r, id, 'med', t) * 365; const O = r.S.find(x => x.c.id === 'USA').out, b = O.b[t] / 100, g = E.sigmaOf(O.gini[t] / (1 - b)); return O.m[t] * (b + (1 - b) * Math.exp(g * q.z - g * g / 2)) * 365; };
    const eta = E.arrive(s.runs[0], id, 20), key = Object.keys(E.PLANS).find(k => E.LEVERS.every(l => Math.abs((E.PLANS[k].L[l.id] || 0) - q.L[l.id]) < .026)), plan = key === 'today' ? "today's rules" : key ? `the ${key === 'open' ? '20-hour home' : esc(E.PLANS[key].name.toLowerCase())} plan` : 'this plan', own = q.act.every(v => v) ? '' : ', if only some levels of government act';
    const top = Math.max(...home[0], ...home[1]) * 1.02, root = host.shadowRoot || host.attachShadow({ mode: 'open' }), link = (opt.link || 'index.html') + '#compare~' + String(code || '').replace(/^#?(\w+~)?/, '').split('!').filter(x => !/^[ycnz]=/.test(x)).join('!');
    root.innerHTML = `<style>${CSS}</style><div class="w"><article class="c"><header class="t"><h1>${esc(s.name)}, with ${plan}${own}</h1>${LOGO}</header><div class="n"><b></b><span><u style="text-decoration:none"></u><em></em></span></div><div class="p"><span>The line: today's rules</span><figure>${bars(home[0], home[1], top)}<i></i></figure></div>
<div class="x"><label class="r"><input type="range" min="${Y0}" max="${Y1}" step="1" aria-label="Year"></label><div class="a"><span>${Y0}</span><span>${Y1}</span><span>White: the first 20 hours. Amber: the rest</span></div></div><div class="k"><div><b class="m"></b><span class="mt"></span></div><div><b>${eta == null ? 'Not by 2080' : yr(eta)}</b>every home at 20 hours or less</div></div><footer class="f"><span>A model, not a forecast. Prices of 2021.</span><a target="_blank" rel="noopener" href="${esc(link)}">Compare it in Open Hours</a></footer></article></div>`;
    const $ = k => root.querySelector(k), inp = $('input'), big = $('.n b'); let y = 0;
    const set = v => { y = clamp(Math.round(v), Y0, Y1); const t = y - Y0, a = home[0][t], b = home[1][t]; inp.value = y; inp.setAttribute('aria-valuetext', `${y}: ${fx(a)} hours`); big.textContent = fx(a); big.className = a > 20.5 ? 'am' : ''; $('.n u').textContent = `hours of paid work a home, a week, in ${y}`; $('.n em').textContent = `Today's rules: ${fx(b)}`; $('.p i').style.left = (t + .8) / (T - .2) * 100 + '%'; $('.m').textContent = usd(mid(s.runs[0], t)); $('.mt').textContent = `a year for the middle person. Today's rules: ${usd(mid(s.runs[1], t))}`; };
    inp.addEventListener('input', () => { stop(); set(+inp.value); }); let raf = 0; const stop = () => { cancelAnimationFrame(raf); raf = 0; }, end = q.y || opt.year || 2047;
    set(end); if (opt.play && !matchMedia('(prefers-reduced-motion:reduce)').matches) { set(Y0); let t0 = 0; const go = n => { t0 = t0 || n; const k = clamp((n - t0 - 500) / 2600, 0, 1); set(Y0 + (end - Y0) * (1 - Math.pow(1 - k, 2))); if (k < 1) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); }
    return { set, get year() { return y; }, name: s.name };
  }
  window.OHEmbed = { mount, parse, pack, words };

  // ---- alone in a window or a frame
  const A = window.OHA, code = () => location.hash.replace(/^#?(embed~?)?/, '');
  if (A && !/[?&]embed=1\b/.test(location.search) && !/^#embed\b/.test(location.hash)) return;
  const start = () => { let el = document.getElementById('oh-card'); if (!el) { el = document.createElement('div'); el.id = 'oh-card'; el.style.cssText = 'position:fixed;inset:0;z-index:999;overflow:auto;background:#050708'; document.body.append(el); } const m = mount(el, code(), { play: true, link: A ? location.href.split(/[?#]/)[0] : 'index.html' }); document.title = `${m.name}: Open Hours`; };
  if (A) A.boot = start; else start(); addEventListener('hashchange', start);
})();
