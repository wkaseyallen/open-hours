"""Shares of all work hours in 14 industries, 2025 and 2005, for every country -> data/sectors.json. Run fetch_sectors.py first.

Share = (people working in the industry) x (its usual weekly hours). Hours are the latest figure ILO has for each industry; where a
country reports none, its average over the industries it does report. An industry that groups letters takes their plain average."""
import csv, json, os
H = os.path.dirname(os.path.abspath(__file__)); K = ['a', 'b', 'c', 'de', 'f', 'g', 'hj', 'i', 'k', 'lmn', 'o', 'p', 'q', 'rstu']

def read(k, i):
    f = f'/tmp/d/sec/{k}.{i}.csv'
    if not os.path.exists(f): return {}
    return {(r['classif1'].split('_')[-1], int(r['time'])): float(r[k]) for r in csv.DictReader(open(f)) if r['sex'] == 'sex_t' and r[k] and ('details' in r['classif1'] or 'isic4' in r['classif1'])}

def one(i, yr):
    e, h = read('emp_2emp_sex_eco_nb', i), read('how_temp_sex_eco_nb', i); y = min(yr, max(t for _, t in e)); w = []
    for k in K:
        q = [h[l, max(t for a, t in h if a == l)] for l in ('rs' if k == 'rstu' else k) if any(a == l for a, _ in h)]; w.append(sum(q) / len(q) if q else None)
    m = [x for x in w if x]; m = sum(m) / len(m) if m else 1; v = [e.get((k, y), 0) * (x or m) for k, x in zip(K, w)]; s = sum(v); return [round(x / s, 4) for x in v]

if __name__ == '__main__':
    out = {c['id']: [one('kos' if c['id'] == 'XKX' else c['id'].lower(), y) for y in (2025, 2005)] for c in json.load(open(H + '/../data/core2025.json'))}
    json.dump({'k': K, 'c': out}, open(H + '/../data/sectors.json', 'w'), separators=(',', ':')); print(len(out), out['USA'][0])
