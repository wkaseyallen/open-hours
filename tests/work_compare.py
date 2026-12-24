"""Runs engine/work.js and python/work.py side by side. Two separately written versions should agree on every job, year and service."""
import json, os, subprocess, sys
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'python')); import openhours as oh, work
JS = """const E=require('../engine/engine.js'),W=require('../engine/work.js'),c=require('../data/core2025.json');const o={};
for(const [n,L,P,opt] of JSON.parse(process.argv[1])){const r=W.run(E.run(c,L,P),'USA',opt),f=a=>Array.from(a),j=a=>{const x=[];for(const t of [0,1,2,5,12,22,36,55])for(let i=0;i<r.n;i++)x.push(a[t*r.n+i]);return x};
o[n]={k:f(r.k),low:f(r.low),W:j(r.W),body:j(r.body),soft:j(r.soft),week:j(r.tw),need:j(r.need),have:j(r.have),long:j(r.long),gap:j(r.gap),services:f(r.sv.need),missing:f(r.sv.miss),lack:f(r.sv.lack),date:r.date,plan:r.plan,few:W.pareto(r).few.map(q=>q.i)}}console.log(JSON.stringify(o))"""
P = oh.PLANS; cases = [('plan', P['open'], {}, {}), ('train', P['open'], {}, dict(fix=dict(train=1))), ('long', P['open'], {}, dict(fix=dict(long=1))), ('first', P['open'], {}, dict(fix=dict(first=1))), ('all', P['open'], {}, dict(fix=dict(train=1, long=1, first=1))), ('own', P['open'], {}, dict(count='jobs')), ('own train', P['open'], {}, dict(count='jobs', fix=dict(train=1), A=dict(push=.03))),
                       ('today', {}, {}, {}), ('half', P['half'], {}, {}), ('late', P['open'], {'bots': 900, 'ai': .012}, {'from': 2035, 'fix': dict(train=1), 'A': dict(price=.9, tools=1.3)}), ('slow', P['open'], {'pace': .02, 'mu': 1}, dict(A=dict(spill=0, enter=.05)))]
js = json.loads(subprocess.run(['node', '-e', JS, json.dumps(cases)], cwd=H, capture_output=True, text=True, check=True, env=dict(os.environ, NODE_OPTIONS='--max-old-space-size=2000')).stdout); n = 0; worst = (0, ''); bad = []
for name, L, Q, o in cases:
    r = work.run(oh.run(oh.load(), L, Q), L, Q, fix=o.get('fix'), count=o.get('count', 'plan'), assume=o.get('A'), begin=o.get('from')); j = js[name]; T = [0, 1, 2, 5, 12, 22, 36, 55]
    for k in ('k', 'low', 'W', 'body', 'soft', 'week', 'need', 'have', 'long', 'gap', 'services', 'missing', 'lack'):
        a = np.array(j[k], float); b = np.asarray(r[k]); b = b[T].ravel() if k in ('W', 'body', 'soft', 'week', 'need', 'have', 'long', 'gap') else b.ravel(); d = np.abs(a - b) / np.maximum(1e-3, np.maximum(abs(a), abs(b))); n += len(a); i = int(d.argmax()); worst = max(worst, (float(d[i]), f'{name} {k} {i}: {a[i]} against {b[i]}'))
        if d[i] > 1e-5: bad.append(f'{name} {k} {d[i]:.1e}')
    for k in ('date', 'plan'): n += 1; bad += [f'{name} {k}: {j[k]} against {r[k]}'] if j[k] != r[k] else []
    n += 1; bad += [f'{name} few'] if [i for i, _ in work.few(r)] != j['few'] else []
    print(f"{name:10} last homes {r['date']}  plan {r['plan']}  jobs that make 80% of the gap {len(j['few'])}")
print(f'{n:,} numbers compared. Largest difference: {worst[0]:.1e} ({worst[1]})', bad[:12]); sys.exit(bool(bad))
