"""Runs the JavaScript and Python engines side by side. Two separately written versions should agree."""
import json, os, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'python')); import openhours as oh
JS = "const E=require('../engine/engine.js'),c=require('../data/core2025.json');const o={};for(const [n,L,P,H] of JSON.parse(process.argv[1])){const r=E.run(c,L,P,{shocks:H});o[n]={W:r.world,C:Object.fromEntries(r.S.map(s=>[s.c.id,Object.fromEntries(Object.entries(s.out).map(([k,v])=>[k,[v[0],v[7],v[22],v[40],v[55]]]))]))}}console.log(JSON.stringify(o))"
cases = [('open', oh.PLANS['open'], {}, []), ('luck', oh.PLANS['open'], {'zs': 4711, 'zw': -1.1, 'pace': .013}, []), ('cut', oh.PLANS['near'], {'bots': 900, 'localY': .02}, [dict(id='cut', year=2032, size=1.5)]), ('today', {}, {}, []), ('nordic', oh.PLANS['nordic'], {}, []), ('half', oh.PLANS['half'], {}, []),
         ('crash', oh.PLANS['open'], {}, [dict(id='crash', year=2030), dict(id='virus', year=2031)]), ('robots', oh.PLANS['open'], {}, [dict(id='robots', year=2029, size=.8), dict(id='split', year=2033)]), ('cancel', oh.PLANS['open'], {}, [dict(id='cancel', year=2034), dict(id='crash', year=2036, size=1.3)]), ('odd', dict(time=.4, floor=1, world=1, share=.6, clean=.3), dict(mu=.5, ai=.012, waste=.7, absorb=.3), [])]
js = json.loads(subprocess.run(['node', '-e', JS, json.dumps(cases)], cwd=H, capture_output=True, text=True, check=True).stdout); worst = (0, ''); n = 0; big = []
for name, L, P, H in cases:
    r = oh.run(oh.load(), L, P, shocks=H)
    for c in r.C:
        for k, v in js[name]['C'][c.d['id']].items():
            if k == 'lnm': continue
            for i, t in enumerate((0, 7, 22, 40, 55)):
                a, b = v[i], c.out[k][t]
                if a is None or b is None: continue
                n += 1; e = abs(a - b) / max(1e-6, abs(a), abs(b), 1e-3); big = big + [f'{name} {c.d["id"]} {k} {2025 + t}: {a} against {b}'] if e > 1e-5 else big; worst = max(worst, (abs(a - b) / max(1e-6, abs(a), abs(b), 1e-3), f"{name} {c.d['id']} {k} {2025 + t}: {a} against {b}"))
print(f'{n:,} numbers compared. Largest difference: {worst[0]:.2e} ({worst[1]})'); print(len(big), 'differ by more than 0.001%', big[:12]); sys.exit(worst[0] > 1e-5)
