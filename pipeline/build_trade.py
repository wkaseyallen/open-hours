"""How much of its food, energy and factory goods each country buys from abroad -> adds im, de, df, dg to core2025.json and core2005.json.
World Development Indicators, latest year up to the base year. Run after build_core.py.
  im  imports of goods and services, share of GDP (measured)
  de  net energy imports, share of energy used (measured; 0 for net exporters)
  df  food imports / food bought at the farm and factory gate (food imports measured, food demand estimated from income)
  dg  factory goods imported / factory goods used (imports and value added measured, turnover taken as 2.4 times value added)
Gaps are filled with the median of the income group."""
import csv, json, math, os, statistics as st, urllib.request
H = os.path.dirname(os.path.abspath(__file__)); D = '/tmp/d/wdi/'; os.makedirs(D, exist_ok=True)
U = 'https://raw.githubusercontent.com/open-numbers/ddf--open_numbers--world_development_indicators/master/datapoints/ddf--datapoints--%s--by--geo--time.csv'
def read(k):
    f = D + k + '.csv'
    if not os.path.exists(f): urllib.request.urlretrieve(U % k, f)
    o = {}
    for r in csv.DictReader(open(f)):
        if r[k]: o.setdefault(r['geo'], {})[int(r['time'])] = float(r[k])
    return o
V = {k: read(k) for k in ('ne_imp_gnfs_zs', 'eg_imp_cons_zs', 'tm_val_food_zs_un', 'tm_val_manf_zs_un', 'tm_val_mrch_cd_wt', 'nv_ind_manf_zs', 'ny_gdp_mktp_cd', 'ne_con_prvt_zs')}
def last(k, g, y, back=12):
    q = [t for t in V[k].get(g, {}) if y - back <= t <= y]; return V[k][g][max(q)] if q else None
def one(g, y, ypc):
    im, de, fs, ms, mm, va, gdp, c = (last(k, g, y) for k in V); poor = min(1, max(0, (math.log(60000) - math.log(ypc)) / (math.log(60000) - math.log(1500)))); o = {}
    if im is not None: o['im'] = min(1.2, im / 100)
    if de is not None: o['de'] = min(1, max(0, de / 100))
    if mm and gdp:
        if fs is not None: o['df'] = min(.95, mm * fs / 100 / (gdp * (c or 65) / 100 * (.13 + .42 * poor) * (.5 + .3 * poor)))
        if ms is not None and va: M = mm * ms / 100; o['dg'] = min(.95, M / (gdp * va / 100 * 2.4 + .8 * M))
    return o
for f, y in (('core2025', 2025), ('core2005', 2005)):
    p = H + f'/../data/{f}.json'; C = json.load(open(p)); R = {}
    for c in C: R[c['id']] = one({'XKX': 'xkx'}.get(c['id'], c['id'].lower()), y, c['Y'] * 1e3 / c['pop'][0])
    for k in ('im', 'de', 'df', 'dg'):
        M = {g: st.median([R[c['id']][k] for c in C if c['g'] == g and k in R[c['id']]] or [.3]) for g in {c['g'] for c in C}}; n = 0
        for c in C:
            n += k in R[c['id']]; c[k] = round(R[c['id']].get(k, M[c['g']]), 3)
        print(f, k, n, 'measured of', len(C), {i: next(c[k] for c in C if c['id'] == i) for i in ('USA', 'DEU', 'JPN', 'CHN', 'IND', 'NGA', 'SAU', 'NLD')})
    json.dump(C, open(p, 'w'), separators=(',', ':'))
