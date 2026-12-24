"""Makes data/money.json: American money history, the coefficients of engine/money.js, the size of each named shock, and the Federal Reserve's own model run on the same plan.

    python pipeline/money.py PATH_TO_us-frb-model            # git clone https://github.com/PolicyEngine/us-frb-model (holds the Fed's public FRB/US package, data of October 2026)

1. History 1965 to the middle of 2026: LONGBASE.TXT, Federal Reserve Board.
2. Prices, unemployment, ten-year rate: least squares on that history.
3. Demand: the few coefficients that make our small model answer a rate rise, more public spending, more payments, more taxes and a bond scare the way FRB/US does.
4. Shocks: what happened in 1973, 2008, 2020 and 2021 that our own equations cannot explain.
5. FRB/US with the 20-hour plan put in. The demand side is fitted to this path too.
"""
import json, os, subprocess, sys, warnings
import numpy as np, pandas as pd
from scipy.optimize import least_squares, brentq
warnings.filterwarnings('ignore'); H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'python'))
import money
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/v5/src/PolicyEngine_us-frb-model'); sys.path.insert(0, os.path.join(SRC, 'src')); from frbus import Frbus, load_data
FILE, MODEL = SRC + '/vendor/data_only_package/LONGBASE.TXT', SRC + '/vendor/pyfrbus_package/models/model.xml'; P = pd.Period; note = {}

# ---- 1. history ---------------------------------------------------------------------------------------------------
d = pd.read_csv(FILE); d.columns = [c.upper() for c in d.columns]; d.index = pd.PeriodIndex(d.OBS, freq='Q'); d = d.drop(columns='OBS').astype(float); LAST = P('2026Q2')
h = pd.DataFrame(dict(core=d.PICXFE, infl=d.PICNIA, unemp=d.LUR, un=d.LURNAT, gap=d.XGAP2, rate=d.RFF, ten=d.RG10, tp=d.RG10P, A=d.PTR, rs=d.RRTR, debt=100 * d.GFDBTNP / d.XGDPN, bill=100 * d.GFINTN / d.XGDPN, sur=100 * (d.GFSRPN + d.GFINTN) / d.XGDPN, av=100 * d.RGFINT,
                      gpot=400 * np.log(d.XGDPT).diff(), made=400 * np.log(d.XBO / d.LEP).diff(), oil=400 * np.log(d.POILR).diff(), dollar=d.FPXR)).loc['1962Q1':LAST]

# ---- 2. least squares ---------------------------------------------------------------------------------------------
def ols(y, X, a, b):
    q = pd.concat([y.rename('y')] + [v.rename(k) for k, v in X.items()], axis=1).loc[a:b].dropna(); x = q.drop(columns='y').values; k = np.linalg.solve(x.T @ x, x.T @ q.y.values); e = q.y.values - x @ k; s = e @ e / (len(e) - len(k)); se = np.sqrt(np.diag(s * np.linalg.inv(x.T @ x)))
    return dict(zip(X, k)), dict(zip(X, se)), float(np.sqrt(s)), len(e)
def keep(name, r, span): note[name] = dict(years=span, n=r[3], fit={k: [round(float(v), 3), round(float(r[1][k]), 3)] for k, v in r[0].items()}, miss=round(r[2], 2))
A1 = h.A.shift(1); g4 = h.gap.shift(1).rolling(4).mean(); X = dict(a1=h.core.shift(1) - A1, a4=h.core.shift(1).rolling(4).mean() - A1, kap=g4); hot = g4.clip(lower=0); y = h.core - A1
pc = ols(y, dict(X, hot=hot), '1965Q1', '2026Q2'); keep('prices', pc, '1965 to 2026'); keep('prices, one slope', ols(y, X, '1965Q1', '2026Q2'), '1965 to 2026'); keep('prices, early', ols(y, X, '1965Q1', '1984Q4'), '1965 to 1984'); keep('prices, late', ols(y, X, '1985Q1', '2026Q2'), '1985 to 2026')
asp = h.made.ewm(alpha=.05 / 4 * 1.0186, adjust=True, ignore_na=True).mean(); res = asp.shift(1) - h.made.rolling(8).mean().shift(1)            # what people have got used to, against what they get (Ball and Moffitt 2001)
wr = ols(y, dict(X, hot=hot, wr=res), '1965Q1', '2026Q2'); keep('pay wishes', wr, '1965 to 2026'); keep('pay wishes, to 2019', ols(y, dict(X, hot=hot, wr=res), '1965Q1', '2019Q4'), '1965 to 2019')
ug = h.unemp - h.un; ok = ols(ug, dict(oa=ug.shift(1), ob=h.gap), '1965Q1', '2019Q4'); keep('jobs', ok, '1965 to 2019'); p4 = h.core.rolling(4).mean(); one = pd.Series(1., h.index)
ten = ols(h.ten, dict(c=one, w=h.rate, A=h.A, rs=h.rs), '1965Q1', '2026Q2'); keep('ten-year rate', ten, '1965 to 2026'); dA = h.A.diff(); e4 = d.PIC4.shift(1).loc[h.index] - A1
for nm, a, b in (('anchor, 1968 to 1984', '1968Q1', '1984Q4'), ('anchor, since 1999', '1999Q1', '2026Q2')): keep(nm, ols(dA, dict(th=e4, psi=2 - A1), a, b), nm[8:])
keep('oil, 1965 to 1984', ols(h.infl - h.core, dict(oil=h.oil), '1965Q1', '1984Q4'), '1965 to 1984'); keep('oil, since 1985', ols(h.infl - h.core, dict(oil=h.oil), '1985Q1', '2026Q2'), '1985 to 2026')
keep('budget and the cycle', ols(h.sur, dict(c=one, gap=h.gap), '1965Q1', '2019Q4'), '1965 to 2019'); rule = h.rs + p4 + .5 * (p4 - 2) + h.gap; short = (rule - h.rate).loc['1965Q1':'1979Q3'].mean()

# ---- the coefficients. Those from FRB/US and from this file are filled in below; the rest is judgement (docs/MONEY.md says why) ----
C = dict(c1=1.2, c2=-.3, s=.1, s0=.1, k=.05, m0=.1, mL=1.1, wd=1.35, mg=.75, w=.3, nx=0., nf=0., v=.3, om=.08,                                             # demand, fitted to FRB/US
         a1=pc[0]['a1'], a4=pc[0]['a4'], kap=pc[0]['kap'], hot=pc[0]['hot'], wr=.04, keep=.95 ** .25, asp0=float(asp.loc[LAST]), cons=.68,                  # prices
         th=.05, psi=.05, star=2., rho=.85, fp=.5, fy=1., floor=.1, phi=.05, give=float(short),                                                          # long-run expectations and the central bank: FRB/US
         r0=1.2, g0=2.2, cg=.5, dl=.02, tp0=1., e10=0., fade=.9, move=.2, own=5.5, uc=11., al=.35,                                                         # neutral rate, premiums, capital that leaves
         oa=ok[0]['oa'], ob=ok[0]['ob'], half=.5, pd=1.85, st=.5, roll=.05, wt=.5, D0=100.3,                                                          # work and debt
         cap0=12.8, lb=.1, bb=.5, rb=.06, need=10., tight=.1, mult=1., inv=.5, ws=.3, wl=.5)

# ---- 3. the Federal Reserve's model ---------------------------------------------------------------------------------
def frb(end='2036Q4', free=()):
    x, m = load_data(FILE), Frbus(MODEL); a, b = P('2026Q3'), P(end); x.loc[a:b, ['dfpdbt', 'dfpsrp', 'drstar']] = 0; x.loc[a:b, 'dfpex'] = 1; x.loc[a:b, 'trptx'] = x.loc[a:b, 'trpt']; base = m.init_trac(a, b, x)
    if free: m.exogenize(list(free))
    return m, base, a, b
def diff(s, w, a, b): r = pd.DataFrame({n: (s[k] - w[k]).loc[a:b] for n, k in dict(gap='xgap2', core='picxfe', rate='rff', ten='rg10', unemp='lur').items()}); return r
def ask(name):
    m, w, a, b = frb(free=dict(spend=['egfe'], pay=['gtr']).get(name, ())); x = w.copy(); e = a + 7
    if name == 'rate': x.loc[a, 'rffintay_aerr'] += 1
    if name == 'spend': x.loc[a:e, 'egfe'] += .01 * w.loc[a:e, 'xgdp']
    if name == 'pay': x.loc[a:e, 'gtr'] += .01 * w.loc[a:e, 'xgdp']
    if name == 'tax': x.loc[a:e, 'trptx'] += (.01 * w.xgdpn / (w.ypn - w.gtn)).loc[a:e]
    if name == 'bond': x.loc[a:e, 'rg10_aerr'] += 1
    if name == 'dollar': x.loc[a:b, 'fpxr_aerr'] += np.log(.9)
    s = m.solve(a, b, x); r = diff(s, w, a, b); r['fx'] = 100 * np.log(s.fpxr / w.fpxr).loc[a:b]; return r
FED = {k: ask(k) for k in ('rate', 'spend', 'pay', 'tax', 'bond', 'dollar')}; n = len(FED['rate']); calm = dict(gap=[0.] * 4, core=[2.] * 4, R=3.2, T=4.2, A=2., rx=1.2, rs=1.2, ug=0., ge=2.2, asp=0., D=100., av=3.5, e10=0.)
one8 = np.r_[np.ones(8), np.zeros(n - 8)]
def ours(name, A):
    """The same shock in our model, with the Fed's flat price curve and no floor, so that only the demand side is compared."""
    A = {**A, **dict(hot=0., kap=.02, floor=-99., cg=0., dl=0., lb=0., bb=0.)}; q = {'g': np.full(n, 2.2)}
    if name == 'rate': q['er'] = np.r_[1., np.zeros(n - 1)]
    if name == 'spend': q['G'] = one8
    if name == 'pay': q['N'] = A['wd'] * one8
    if name == 'tax': q['N'] = -one8
    if name == 'bond': q['bond'] = one8
    if name == 'dollar': q['fx'] = FED['dollar'].fx.values
    return money.sim(q, A, dict(calm), n)
# ---- the whole plan inside FRB/US: hours, workers, know-how, taxes, payments and public spending as differences from today's rules, 2027 to 2046 ----
JS = "const E=require('../engine/engine.js'),c=require('../data/core2025.json'),o={};for(const k of ['open','today']){const s=E.run(c,E.PLANS[k].L).S.find(s=>s.c.id==='USA');o[k]=Object.fromEntries(['Y','h','net'].map(x=>[x,Array.from(s.out[x])]))}console.log(JSON.stringify(o))"
import openhours as oh
E = json.loads(subprocess.run(['node', '-e', JS], cwd=H, capture_output=True, text=True, check=True).stdout); L = oh.PLANS['open']; f = money.flows(next(c for c in oh.run(oh.load(), L).C if c.d['id'] == 'USA'), L, oh.PARAMS); ix = pd.period_range('2026Q3', '2046Q4', freq='Q'); at = lambda a, s=True: pd.Series(money.quarters(a, s)[6:6 + len(ix)], ix); QF = {k: at(f[k]).values for k in money.FIRST}
def plan(hours=1, learn=1):
    """hours=0: only the budget side. learn=1: the central bank finds out that the neutral rate has moved, FRB/US's own switch for long runs."""
    m, w, a, b = frb('2046Q4', ['hqlww', 'hqlfpr', 'hmfpt', 'egfe']); w.loc[a:b, 'drstar'] = learn; w = m.init_trac(a, b, w); lv = {k: hours * at(np.log(np.array(E['open'][k]) / np.array(E['today'][k]))) for k in E['open']}; more = pd.Series(0., ix)
    for _ in range(5):
        x = w.copy(); x.loc[ix, 'hqlww'] += 400 * lv['h'].diff().shift(-1).fillna(0); x.loc[ix, 'hqlfpr'] += lv['net'].diff().fillna(0); x.loc[ix, 'hmfpt'] += more; x.loc[ix, 'egfe'] += (QF['kind'] + QF['rest'] + C['ws'] * QF['world']) / 100 * w.loc[ix, 'xgdp']; x.loc[ix, 'gtrt'] += QF['div'] / 100
        x.loc[ix, 'trptx'] += (QF['tax'] + QF['land'] + QF['carb']) / 100 * (w.xgdpn / (w.ypn - w.gtn)).loc[ix]; s = m.solve(a, b, x); e = lv['Y'] - np.log(s.xgdpt / w.xgdpt).loc[ix]
        if e.abs().max() < .001: break
        more = more + 400 * e.diff().fillna(e.iloc[0])
    r = diff(s, w, a, b); r['infl'] = (s.picnia - w.picnia).loc[a:b]; return r
PLAN, BUDGET, FIXED = plan(), plan(0), plan(1, 0); dg = 4 * np.diff(np.r_[0, 100 * at(np.log(np.array(E['open']['Y']) / np.array(E['today']['Y']))).values])
def ourplan(A, hours=1):
    A = {**A, **dict(hot=0., kap=.02, floor=-99., cg=0., dl=0., lb=0., bb=0.)}; return money.sim({'g': 2.2 + hours * dg, 'G': QF['kind'] + QF['rest'] + C['ws'] * QF['world'], 'N': A['wd'] * QF['div'] - QF['tax'] - QF['land'] - QF['carb']}, A, dict(calm), len(ix))
NAMES = ['c1', 'c2', 's', 's0', 'k', 'm0', 'mL', 'wd', 'mg', 'w']; WT = dict(rate=2, spend=1, pay=1.5, tax=1.5, bond=1)
def miss(v):
    A = {**C, **dict(zip(NAMES, v))}; r = list(.35 * (ourplan(A)['gap'] - PLAN.gap.values)) + list(.35 * (ourplan(A, 0)['gap'] - BUDGET.gap.values))
    for k, z in WT.items(): o, q = ours(k, A), FED[k]; r += list(z * (o['gap'][:28] - q.gap.values[:28])) + list(.4 * z * (o['rate'][:28] - 3.2 - q.rate.values[:28])) + list(.5 * z * (o['ten'][:28] - 4.2 - q.ten.values[:28]))
    return np.array(r)
fit = least_squares(miss, [C[k] for k in NAMES], bounds=([.5, -.8, 0, 0, .02, 0, .5, 1, .6, .1], [1.7, .2, .6, .4, .4, .5, 1.3, 2.2, 1.2, .6])); C.update(dict(zip(NAMES, map(float, fit.x))))
def fxmiss(v): o = ours('dollar', {**C, 'nx': v[0], 'nf': v[1]}); f = FED['dollar']; return np.r_[o['gap'][:20] - f.gap.values[:20], 4 * (o['core'][:20] - 2 - f.core.values[:20])]
C['nx'], C['nf'] = map(float, least_squares(fxmiss, [.02, .005]).x); check = {}
for k in FED: o = ours(k, C); check[k] = dict(fed=[round(float(v), 3) for v in FED[k].gap.values[:24]], ours=[round(float(v), 3) for v in o['gap'][:24]], fedrate=[round(float(v), 3) for v in FED[k].rate.values[:24]], fedcore=[round(float(v), 3) for v in FED[k].core.values[:24]]); print(k, 'largest miss of the gap', round(float(np.abs(o['gap'][:28] - FED[k].gap.values[:28]).max()), 2))

# ---- debt: the speed at which old debt takes on new rates, so that 1.5 points more on every rate gives what CBO finds (October 2026): 12.9 points more debt in 2036 ----
def cbo(roll, up, years=10.25):
    D, a, E, b = 100.3, 3.5, 100.3, 3.5
    for t in range(int(years * 4)):
        a += roll * (4.0 - a); b += roll * (4.0 + up - b); gr = 1 + 4.2 / 400; D = D * (1 + a / 400) / gr + 2.2 / 4; E = E * (1 + b / 400) / gr + 2.2 / 4
    return E - D
C['roll'] = brentq(lambda r: cbo(r, 1.5) - 12.9, .005, .9); check['cbo'] = dict(up150=round(cbo(C['roll'], 1.5), 1), up50=round(cbo(C['roll'], .5), 1), theirs=[12.9, 4.2])
# ---- banks: jobless rate to 10% over six quarters, as in the Fed's test of June 2026: own money 12.8 to 11.2 of every 100 at risk ----
def low(lb):
    cap = m = 12.8
    for t in range(9): cap += -lb * min(5.7, 5.7 * (t + 1) / 6) - C['rb'] * (cap - 12.8); m = min(m, cap)
    return m
C['lb'] = brentq(lambda x: low(x) - 11.2, .001, 1)

# ---- 4. what our own equations cannot explain, quarter by quarter --------------------------------------------------------
rl, rr = h.ten - h.A - h.rs - C['tp0'], h.rate - h.A - h.rs; ed = h.gap - (C['c1'] * h.gap.shift(1) + C['c2'] * h.gap.shift(2) - C['s'] * rl.shift(1) - C['s0'] * rr.shift(1)); ec = y - sum(C[k] * X[k] for k in X) - C['hot'] * hot; eh = h.infl - h.core
lvl = h.ten - (C['w'] * h.rate + (1 - C['w']) * (h.rs + h.A) + C['tp0']); a0 = (lvl.shift(1) * lvl).loc['1985Q1':].sum() / (lvl.shift(1) ** 2).loc['1985Q1':].sum(); C['fade'] = float(min(.95, a0)); et = lvl - C['fade'] * lvl.shift(1); deficit = -h.sur
def cut(s, a, b, base=8): m = s.loc[P(a) - base:P(a) - 1].mean() if base else 0; return [round(float(v), 2) for v in s.loc[a:b] - m]
def owed(a, b): i = P(a); return [round(float(v), 2) for v in (deficit.loc[a:b] - deficit.loc[i - 4:i - 1].mean()) + C['st'] * (h.gap.loc[a:b] - h.gap.loc[i - 4:i - 1].mean())]
fall = 100 * np.log(h.dollar.loc['1987Q1':'1988Q4'].min() / h.dollar.loc['1984Q1':'1985Q4'].max()); SHOCK = dict(
    oil=dict(name='Oil shock, as in 1973', ed=cut(ed, '1973Q4', '1975Q1'), ec=cut(ec, '1973Q4', '1975Q1', 0), eh=cut(eh, '1973Q4', '1975Q1', 0), dd=owed('1973Q4', '1975Q4')),
    crash=dict(name='Banking crash, as in 2008', ed=cut(ed, '2008Q1', '2010Q4'), ec=cut(ec, '2008Q1', '2010Q4', 0), eh=cut(eh, '2008Q1', '2010Q4', 0), dd=owed('2008Q1', '2012Q4')),
    virus=dict(name='Pandemic, as in 2020', ed=cut(ed, '2020Q1', '2021Q2'), ec=cut(ec, '2020Q1', '2020Q4', 0), eh=cut(eh, '2020Q1', '2020Q4', 0), dd=owed('2020Q1', '2021Q4')),
    wave=dict(name='Price wave, as in 2021', ec=cut(ec, '2021Q1', '2023Q2', 0), eh=cut(eh, '2021Q1', '2023Q2', 0)),
    strike=dict(name='Bond buyers want 2 points more', bond=[2, 4, 20, 8]), flight=dict(name='Money leaves the country', flee=[1, 4, 20, 8], fx=[round(float(fall), 1), 12, 20, 20]), gives=dict(name='The central bank gives in', weak=[60]))
note['history'] = dict(premium_1979_1982=[round(float(h.tp.loc[k].mean()), 2) for k in ('1979', '1982')], dollar_fall=round(float(fall), 1), short_of_rule_1965_1979=round(float(short), 2), ten_1993_1994=[round(float(h.ten.loc[k]), 2) for k in ('1993Q4', '1994Q4')])
luck = {k: [round(float(v), 2) for v in (s - s.loc['1985Q1':].mean()).loc['1985Q1':]] for k, s in dict(ed=ed, ec=ec, eh=eh, et=et).items()}

# ---- where the run starts: June 2026. The ten-year rate stood at 5.2% on 1 October 2026 (CBO), above the Fed file's 4.5% ----
now = h.loc['2025Q1':LAST]; debt = np.interp(np.arange(6), [2.67, 6.67], [99.4, 100.6]); av = float(now.av.iloc[-1]); START = {k: [round(float(v), 3) for v in now[k]] for k in ('infl', 'rate', 'ten', 'unemp', 'gap')}
START.update(debt=[round(float(v), 2) for v in debt], bill=[round(float(a * b / 100), 3) for a, b in zip(now.av, debt)], sell=[round(float(-v + a * b / 100), 2) for v, a, b in zip(now.sur, now.av, debt)], cap=[12.8] * 6, lost=[0.] * 6)
last = h.loc[LAST]; STATE = dict(gap=[round(float(v), 3) for v in now.gap.iloc[-4:]], core=[round(float(v), 3) for v in now.core.iloc[-4:]], R=round(float(last.rate), 3), T=round(float(last.ten), 3), A=round(float(last.A), 3), ug=round(float(last.unemp - last.un), 3), av=round(av, 3)); C['D0'] = START['debt'][-1]
C = {k: round(float(v), 4) for k, v in C.items()}
def ten26(e): money.DATA.update(state=STATE); q = dict(g=np.full(2, 2.2)); o = money.sim(q, {**C, 'e10': e}, {**STATE, 'asp': 0, 'ge': C['g0'], 'rs': C['r0'], 'rx': C['r0'], 'e10': e, 'D': C['D0']}, 2); return o['ten'][1] - 5.2
C['e10'] = round(float(brentq(ten26, -5, 5)), 4)

# ---- 5. what FRB/US said about the plan, by year -----------------------------------------------------------------------------------
def years(r): r = r.loc['2027Q1':]; return {k: [round(float(v), 2) for v in r[k].groupby(r.index.year).mean()] for k in ('gap', 'infl', 'rate', 'ten')}
fed = dict(first=2027, **years(PLAN), fixed=years(FIXED)); mine = pd.Series(ourplan(C)['gap'], ix).loc['2027Q1':]; print('the plan, gap in FRB/US', fed['gap'], 'ours with its rules', [round(float(v), 2) for v in mine.groupby(mine.index.year).mean()])
r1 = lambda s, k=2: [round(float(v), k) for v in s]; hist = h.loc['1965Q1':]
out = dict(source='Federal Reserve Board, FRB/US data of October 2026 (LONGBASE), real to 2026 Q2; public copy: github.com/PolicyEngine/us-frb-model', coef=C, start=START, state=STATE, shock=SHOCK, note=note, check=check, fed=fed, luck=luck, hist=dict(first=1965, **{k: r1(hist[k]) for k in ('core', 'infl', 'unemp', 'un', 'gap', 'rate', 'ten', 'A', 'rs', 'debt', 'bill', 'sur', 'av', 'gpot')}))
json.dump(out, open(os.path.join(H, '..', 'data', 'money.json'), 'w'), separators=(',', ':')); JSF = os.path.join(H, '..', 'engine', 'money.js'); js = open(JSF, encoding='utf-8').read().split('\n'); i = next(k for k, x in enumerate(js) if x.rstrip().endswith('/*DATA*/')); js[i] = '  const D = ' + json.dumps(dict(coef=C, start=START, state=STATE, shock=SHOCK), separators=(',', ':')) + ';/*DATA*/'; open(JSF, 'w', encoding='utf-8').write('\n'.join(js))
print(json.dumps(C)); print(json.dumps(note, indent=0)[:3500]); print('bytes', os.path.getsize(os.path.join(H, '..', 'data', 'money.json'))); 
