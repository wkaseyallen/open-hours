"""Runs engine/money.js and python/money.py side by side, each on top of its own engine. Two separately written versions should agree on every quarter."""
import json, os, subprocess, sys
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'python')); import openhours as oh, money
JS = """const E=require('../engine/engine.js'),M=require('../engine/money.js'),c=require('../data/core2025.json'),o={};
for(const [n,L,P,opt] of JSON.parse(process.argv[1])){const r=M.run(E.run(c,L,P),'USA',opt),y={};for(const k in r)if(Array.isArray(r[k]))y[k]=r[k];o[n]={y,q:Object.fromEntries(Object.entries(r.q).map(([k,v])=>[k,Array.from(v)])),peak:r.peak}}console.log(JSON.stringify(o))"""
P = oh.PLANS; S = lambda id, year, size=1: dict(id=id, year=year, size=size); O = P['open']
cases = [('plan', O, {}, {}), ('today', {}, {}, {})] + [(k, P[k], {}, {}) for k in ('half', 'basic', 'nordic', 'growth', 'week')] + [('fix ' + k, O, {}, dict(fix={k: 1})) for k in ('pact', 'slow', 'first', 'buffer', 'early')] + [(f'{k} {y}', O, {}, dict(shock=[S(k, y)])) for k in ('oil', 'crash', 'virus', 'wave', 'strike', 'flight', 'gives') for y in (2026, 2030, 2047, 2079)] + \
        [('all at once', O, {}, dict(shock=[S('oil', 2031, .7), S('gives', 2030, .5), S('flight', 2045, 1.4)], fix=dict(pact=1, slow=1, first=1, buffer=1, early=1), A=dict(wr=.2, mult=1.7, hot=.25))), ('strong AI', O, dict(ai=.012, bots=900), dict(A=dict(cg=1, move=.6))), ('odd', dict(time=.4, floor=1, world=1, debt=.3), dict(mu=.5, pace=.02), dict(shock=[S('strike', 2028, 2), S('virus', 2060)], A=dict(dl=.04, inv=.2, half=1)))]
js = json.loads(subprocess.run(['node', '-e', JS, json.dumps(cases)], cwd=H, capture_output=True, text=True, check=True, env=dict(os.environ, NODE_OPTIONS='--max-old-space-size=2000')).stdout); n = 0; worst = (0, ''); core = oh.load()
for name, L, Q, o in cases:
    r = money.run(oh.run(core, L, Q), L, Q, shock=o.get('shock'), fix=o.get('fix'), assume=o.get('A')); j = js[name]
    for part, mine in (('y', r), ('q', r['q'])):
        for k, a in j[part].items():
            if k not in mine: continue
            a, b = np.array(a, float), np.asarray(mine[k], float); d = np.abs(a - b) / np.maximum(1, np.maximum(abs(a), abs(b))); n += len(a); i = int(d.argmax()); worst = max(worst, (float(d[i]), f'{name} {k} {i}: {a[i]} against {b[i]}'))
    n += 1; worst = max(worst, (abs(j['peak']['infl'] - r['peak']['infl']) + (j['peak']['year'] != r['peak']['year']), name + ' peak'))
print(f'{len(cases)} worlds, {n:,} numbers compared. Largest difference: {worst[0]:.1e} ({worst[1]})'); sys.exit(worst[0] > 1e-6)
