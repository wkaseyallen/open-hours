"""Draws the country map as one small picture (grey level = country number) and places 830 markers of 10 million people each on real cities."""
import json, csv, cv2, numpy as np, pycountry, os, base64, math
H = os.path.dirname(os.path.abspath(__file__)); core = json.load(open(H + '/../data/core2025.json')); ids = [c['id'] for c in core]
W, HH = 4096, 2048; im = np.zeros((HH, W), np.uint8); shapes = json.load(open('/tmp/shapes.json')); fix = {'Kosovo': 'XKX', 'N. Cyprus': 'CYP', 'Somaliland': 'SOM'}; miss = []
xy = lambda r: np.round(np.array([[(x + 180) / 360 * W * 16, (90 - y) / 180 * HH * 16] for x, y in r])).astype(np.int32)
for f in shapes:
    if f['n'] == 'Antarctica': v = 254
    else:
        q = pycountry.countries.get(numeric=f['id']) if f.get('id') else None; a3 = fix.get(f['n']) or (q.alpha_3 if q else None); v = ids.index(a3) + 1 if a3 in ids else 250
        if v == 250: miss.append(f['n'])
    for poly in f['p']:
        R = []
        for r in poly:                                                    # follow the outline across the date line instead of jumping back
            o, add = [r[0]], 0
            for p, q in zip(r, r[1:]): add += -360 if q[0] - p[0] > 180 else 360 if q[0] - p[0] < -180 else 0; o.append([q[0] + add, q[1]])
            if abs(o[-1][0] - o[0][0]) > 300: o += [[o[-1][0], -90], [o[0][0], -90]]
            R.append(o)
        for k in ((0, 360, -360) if any(abs(x) > 180 for o in R for x, _ in o) or f['n'] == 'Antarctica' else (0,)): cv2.fillPoly(im, [xy([[x + k, y] for x, y in o]) for o in R], int(v), cv2.LINE_8, 4)
cv2.imwrite(H + '/../world/map.png', im, [cv2.IMWRITE_PNG_COMPRESSION, 9]); seen = set(np.unique(im)); print('map', os.path.getsize(H + '/../world/map.png') // 1024, 'KB; not on map:', [c for i, c in enumerate(ids) if i + 1 not in seen]); print('no data:', len(miss), miss[:60])
def wdi(n):
    o = {}
    for r in csv.DictReader(open(f'/tmp/d/wdi/{n}.csv')): 
        k = [x for x in r if x not in ('time', n)][0]; o[r[k].upper()] = float(r[n]) if r[n] else o.get(r[k].upper())
    return o
kids, old = wdi('sp_pop_0014_to_zs'), wdi('sp_pop_65up_to_zs') if os.path.exists('/tmp/d/wdi/sp_pop_65up_to_zs.csv') else {}
cities = json.load(open('/tmp/cities.json')); peg = []; total = sum(c['pop'][0] for c in core); extra = []
UN = 10.0; acc = []
for i, c in enumerate(core): acc.append([c['pop'][0] / UN, i])
n = [int(a[0]) for a in acc]; rest = sorted(range(len(acc)), key=lambda k: n[k] - acc[k][0]); need = round(total / UN) - sum(n)
for k in rest[:need]: n[k] += 1
def near(a, b): return math.hypot((a[0] - b[0]) * math.cos(math.radians(a[1])), a[1] - b[1])
for i, c in enumerate(core):
    a2 = {'XKX': 'XK'}.get(c['id']) or pycountry.countries.get(alpha_3=c['id']).alpha_2; cs = cities.get(a2, []); put = []; gap = 2.6
    while len(put) < n[i] and gap > .2:
        for x in cs:
            if len(put) >= n[i]: break
            if all(near(x, y) >= gap for y in put): put.append(x)
        gap *= .85
    ys, xs = np.where(im == i + 1); rng = np.random.default_rng(i)
    while len(put) < n[i] and len(ys): k = rng.integers(len(ys)); put.append([xs[k] / W * 360 - 180, 90 - ys[k] / HH * 180])
    peg += [[i, round(p[0], 1), round(p[1], 1)] for p in put]
cen = []
for i, c in enumerate(core):
    ys, xs = np.where(im == i + 1)
    if len(ys):
        lon, lat = xs / W * 2 * np.pi - np.pi, np.pi / 2 - ys / HH * np.pi; w = np.cos(lat); v = [np.sum(w * np.cos(lat) * np.cos(lon)), np.sum(w * np.cos(lat) * np.sin(lon)), np.sum(w * np.sin(lat))]
        a2 = {'XKX': 'XK'}.get(c['id']) or pycountry.countries.get(alpha_3=c['id']).alpha_2; big = (cities.get(a2) or [None])[0]
        cen.append([round(math.degrees(math.atan2(v[1], v[0])), 1), round(math.degrees(math.atan2(v[2], math.hypot(v[0], v[1]))), 1), len(ys)])
    else: cs = cities.get({'XKX': 'XK'}.get(c['id']) or pycountry.countries.get(alpha_3=c['id']).alpha_2); cen.append([cs[0][0], cs[0][1], 0] if cs else [0, 0, 0])
u = ids.index('USA'); cen[u][:2] = [-97.5, 38.8]
json.dump(dict(peg=peg, cen=cen, kids=[round(kids.get(k) or 25, 1) for k in ids], old=[round(old.get(k) or 10, 1) for k in ids], map='data:image/png;base64,' + base64.b64encode(open(H + '/../world/map.png', 'rb').read()).decode()), open(H + '/../data/world.json', 'w'), separators=(',', ':'))
print(len(peg), 'markers', kids.get('USA'), old.get('USA'), kids.get('NER'), os.path.getsize(H + '/../data/world.json') // 1024, 'KB', cen[ids.index('JPN')], total)
