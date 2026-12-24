"""Open Hours, the money side: prices, interest rates and public debt of the United States around a finished engine run. Python twin of engine/money.js, written on its own.

    import openhours as oh, money
    L = oh.PLANS['open']; r = money.run(oh.run(oh.load(), L), L)
    r['peak'], r['debt'][22]                 # the worst year for prices, public debt in 2047 as a share of output

Every quarter from the middle of 2026: demand, prices, the central bank, the ten-year rate, the debt. Equations and sources: docs/MONEY.md.
"""
import json, math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(HERE, '..', 'data', 'money.json')
DATA = json.load(open(FILE, encoding='utf-8')) if os.path.exists(FILE) else {}
A0 = DATA.get('coef', {})
FIRST = ('div', 'kind', 'rest', 'world', 'fund', 'pay', 'extra', 'tax', 'land', 'carb')       # what the budget does, in % of output


def ramp(q0, up, hold, down, n):
    """0 to 1 over `up` quarters, stay `hold`, back to 0 over `down`."""
    k = np.arange(n) - q0 + 1.0
    return np.clip(np.minimum(k / up, (up + hold + down + 1 - k) / down if down else np.where(k > 0, 1, 0)), 0, 1)


def flows(c, L, p, start=2027, base=2025):
    """Yearly budget flows of the plan in % of output, read off the engine's results."""
    o = {k: np.asarray(v, float) for k, v in c.out.items()}; T = len(o['Y']); per = o['ypc']; pct = lambda k: 100 * o[k] / per
    f = dict(div=.7 * pct('divd'), kind=pct('svc'), tax=o['surtax'].copy(), land=o['landrev'].copy(), carb=o['carbon'].copy()); r = np.ones(T); r[1:] = o['Y'][1:] / o['Y'][:-1]
    F = pct('fundpc'); fund = np.zeros(T); fund[0] = F[0]; fund[1:] = F[1:] * r[1:] - F[:-1] * (1 + p['fundRet']); f['fund'] = np.maximum(0, fund + o['payout'])
    D = o['debt']; eff = np.zeros(T); eff[1:] = D[:-1] * 1.018 / r[1:] + 1.85 - D[1:]; f['extra'] = np.maximum(0, f['tax'] + f['land'] + f['carb'] + o['payout'] + o['saved'] - o['cost']); f['pay'] = eff - f['extra']
    left = np.maximum(0, o['cost'] - f['div'] - f['kind'] - f['fund'] - f['pay']); on = np.minimum(1, np.maximum(0, base + np.arange(T) - start + 1) / 6); f['world'] = np.minimum(left, 2 * L.get('world', 0) * on); f['rest'] = left - f['world']
    g = np.zeros(T); g[1:] = 100 * np.log(r[1:]); g[0] = g[1]; w = np.log(o['Y'] / o['net']); f['g'] = g; f['made'] = np.concatenate([[100 * (w[1] - w[0])], 100 * np.diff(w)]); f['u'] = o['u']
    return f


def fixes(f, fix, start=2027, base=2025):
    f = {k: v.copy() for k, v in f.items()}; T = len(f['g']); y = np.arange(T); s = start - base
    if fix.get('slow'):
        at = np.where(y >= s, s - 1 + (y - s + 1) / 2, y)
        for k in FIRST: f[k] = np.interp(at, y, f[k])
    if fix.get('first'):
        late = np.concatenate([np.zeros(2), f['div'][:-2]]); f['extra'] = f['extra'] + f['div'] - late; f['div'] = late
    return f


def sim(q, A, s0, n):
    """The model itself. q: arrays with one number a quarter. s0: where it starts. Returns arrays."""
    zero = np.zeros(n); get = lambda k: q[k] if k in q else zero
    g, G, I, N, div, eff, carb, th = (get(k) for k in ('g', 'G', 'I', 'N', 'div', 'eff', 'carb', 'th')); ed, ec, eh, et, dd, fx, weak, bond, flee, er = (get(k) for k in ('ed', 'ec', 'eh', 'et', 'dd', 'fx', 'weak', 'bond', 'flee', 'er'))
    gap, core = list(s0['gap']), list(s0['core']); R, T, An, rx, rs, ug, ge, asp, D, av, e10 = (s0[k] for k in ('R', 'T', 'A', 'rx', 'rs', 'ug', 'ge', 'asp', 'D', 'av', 'e10')); x1, x2 = gap[-1], gap[-2]; c = Nb = lost = fx1 = 0.; cap = A['cap0']; Tb = T; lift = A['al'] / (1 - A['al']) / A['uc'] * 100
    O = {k: np.zeros(n) for k in ('gap', 'core', 'infl', 'rate', 'ten', 'ug', 'A', 'debt', 'bill', 'sell', 'cap', 'lost', 'rx', 'push', 'f')}
    for t in range(n):
        # what can be made, and the neutral rate
        prem = flee[t] + (A['move'] * A['own'] * q['sur'][t] / 100 if 'sur' in q else 0.); dl = (lift * prem - lost) / 48; lost += dl; gt = g[t] - 4 * dl
        # demand
        x = A['c1'] * x1 + A['c2'] * x2 - A['s'] * (T - An - rs - A['tp0']) - A['s0'] * (R - An - rs) + A['v'] * (ge - gt) / 4 - A['tight'] * max(0, A['need'] - cap) - A['nx'] * fx1 + ed[t]; fx1 = fx[t]
        p4 = sum(core[-4:]) / 4; flex = -div[t] * min(.25, max(-.25, .125 * (gap[-1] + p4 - A['star']))) if q.get('buffer') else 0.
        Nt = N[t] + A['wd'] * flex; c += A['k'] * (A['mL'] * Nt - c) + A['m0'] * (Nt - Nb); Nb = Nt; f = A['mult'] * (A['mg'] * (G[t] + I[t]) + c); y = f + x; x2, x1 = x1, x
        # prices
        gb = sum(gap[-4:]) / 4; push = A['wr'] * (asp - th[t]) if 'th' in q else 0.; asp += (1 - A['keep']) * (th[t] - asp) if 'th' in q else 0.
        p = An + A['a1'] * (core[-1] - An) + A['a4'] * (p4 - An) + A['kap'] * gb + A['hot'] * max(0, gb) + push - A['nf'] * fx[t] + ec[t]
        An += A['th'] * (core[-1] - An) + A['psi'] * (1 - weak[t]) * (A['star'] - An); core.append(p); gap.append(y); p4 = sum(core[-4:]) / 4
        # the central bank, then the ten-year rate
        r0 = rs; ge += A['om'] * (gt - ge); rs = A['r0'] + A['cg'] * (ge - A['g0']) + A['dl'] * min(150, D - A['D0']); rx += rs - r0
        want = rx + p4 + A['fp'] * (p4 - A['star']) + A['fy'] * y - A['give'] * weak[t]; R = max(A['floor'], A['rho'] * R + (1 - A['rho']) * want) + er[t]; rx += A['phi'] * (R - An - rx) * (1 - weak[t])
        e10 *= A['fade']; T = A['w'] * R + (1 - A['w']) * (rx + An) + A['tp0'] + e10 + prem + bond[t] + et[t]
        # work, debt, banks
        ug = A['oa'] * ug + A['ob'] * y; infl = p + eh[t] + carb[t]; grow = (gt + 4 * (y - gap[-2]) + p) / 400
        bill = av * D / 100; av += A['roll'] * (A['wt'] * T + (1 - A['wt']) * R - av); lack = A['pd'] - eff[t] + flex + dd[t] - A['st'] * y; old = D; D = D * (1 + av / 400) / (1 + grow) + lack / 4
        Tb += .25 * (T - Tb); cap += -A['lb'] * max(0, ug) - A['bb'] * (T - Tb) / 4 - A['rb'] * (cap - A['cap0'])
        for k, v in zip(O, (y, p, infl, R, T, ug, An, D, bill, 4 * (D - old / (1 + grow)), cap, lost, rx, push, f)): O[k][t] = v
    return O


def shocks(q, list_, n, q0, A):
    """Adds named shocks. Each is a set of quarterly residuals from its own time in American history, or a stated size."""
    S = DATA['shock']
    for h in list_ or []:
        d, z, at = S[h['id']], h.get('size', 1), 4 * (h['year'] - 2025) - q0
        for k in ('ed', 'ec', 'eh', 'dd'):
            for i, v in enumerate(d.get(k, [])):
                if 0 <= at + i < n: q[k][at + i] += v * z
        if 'bond' in d: q['bond'] += z * d['bond'][0] * ramp(at, *d['bond'][1:], n)
        if 'flee' in d: q['flee'] += z * d['flee'][0] * ramp(at, *d['flee'][1:], n)
        if 'fx' in d: q['fx'] += z * d['fx'][0] * ramp(at, *d['fx'][1:], n)
        if 'weak' in d: q['weak'] = np.minimum(1, q['weak'] + z * ramp(at, 1, d['weak'][0], 0, n) * (np.arange(n) < at + d['weak'][0]))


def quarters(a, step=True):
    """Yearly figures to quarters. A level reaches its yearly figure in the last quarter of the year; a growth rate holds all year."""
    a = np.asarray(a, float)
    if not step: return np.repeat(a, 4)
    b = np.concatenate([[a[0]], a[:-1]]); return (b[:, None] + (a - b)[:, None] * np.array([.25, .5, .75, 1])).ravel()


def run(res, L, params=None, code='USA', shock=None, fix=None, assume=None, start=2027, extra=None):
    """res: a finished run of openhours.run for the same dials L. Returns yearly arrays from 2025."""
    c = next((x for x in res.C if x.d['id'] == code), None)
    if c is None or code != 'USA' and c.d.get('par') != 'USA': return None
    if code != 'USA': c = next(x for x in res.C if x.d['id'] == 'USA')
    import openhours as oh
    fix = fix or {}; A = {**A0, **(assume or {})}; p = {**oh.PARAMS, **(params or {})}; f = fixes(flows(c, L, p, start), fix, start); T = len(f['g']); H = DATA['start']; q0 = len(H['infl']); n = 4 * T - q0
    if fix.get('early'): A['fp'], A['rho'] = 1., .7
    if fix.get('pact'): A['wr'] *= .25
    Q = {k: quarters(f[k])[q0:] for k in FIRST}; z = np.zeros(n); q = dict(g=quarters(f['g'], False)[q0:], div=Q['div'], eff=Q['pay'] + Q['extra'], sur=Q['tax'])
    q['G'] = Q['kind'] + Q['rest'] + A['ws'] * Q['world']; q['I'] = A['inv'] * (Q['fund'] + Q['pay']); q['N'] = A['wd'] * Q['div'] - Q['tax'] - A['wl'] * Q['land'] - Q['carb']
    tax = quarters(f['tax']); q['th'] = quarters(f['made'], False)[q0:] + 400 * np.diff(np.log(1 - tax / 100))[q0 - 1:]; q['carb'] = 400 * np.diff(quarters(f['carb']))[q0 - 1:] / 100 / A['cons']
    for k in ('ed', 'ec', 'eh', 'dd', 'bond', 'flee', 'fx', 'weak'): q[k] = z.copy()
    shocks(q, shock, n, q0, A); q['buffer'] = fix.get('buffer', 0)
    for k, v in (extra or {}).items(): q[k] = q.get(k, z) + v
    s0 = {**DATA['state'], 'asp': A['asp0'], 'ge': A['g0'], 'rs': A['r0'], 'rx': A['r0'], 'e10': A['e10'], 'D': A['D0']}; o = sim(q, A, s0, n)
    un = 4.2 + A['half'] * (quarters(f['u'], False)[q0:] - 4.2); o['unemp'] = np.maximum(1, un + o['ug']); year = lambda k, h: np.concatenate([H[h], o[k]]).reshape(T, 4).mean(1); end = lambda k, h: np.concatenate([H[h], o[k]]).reshape(T, 4)[:, 3]
    r = dict(base=2025, infl=year('infl', 'infl'), rate=year('rate', 'rate'), ten=year('ten', 'ten'), unemp=year('unemp', 'unemp'), gap=year('gap', 'gap'), debt=end('debt', 'debt'), bill=year('bill', 'bill'), sell=year('sell', 'sell'), cap=year('cap', 'cap'), lost=year('lost', 'lost'), q=o); i = 2 + int(np.argmax(r['infl'][2:])); r['peak'] = dict(infl=float(r['infl'][i]), year=2025 + i); return r
