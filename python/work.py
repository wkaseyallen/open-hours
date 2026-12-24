"""Open Hours, the work inside the economy: 833 American jobs, 28 services, every year to 2080. Python twin of engine/work.js, written on its own with numpy.

    import openhours as oh, work
    res = oh.run(oh.load(), oh.PLANS['open']); r = work.run(res, oh.PLANS['open'])
    r['date'], r['k'][36], r['missing'].shape                       # the date with enough people in every vital service, the calibration factor in 2061, year x job
"""
import json, math, os
import numpy as np
import openhours as oh

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = json.load(open(os.path.join(HERE, '..', 'data', 'work.json'), encoding='utf-8'))
ASSUME = dict(tools=1, price=.5, reach=.95, soft=1, grow=.023, push=.04, enter=.1, open=.03, first=4, place=30000, care80=.55, spill=1)
HEALTH = np.array([.461, .461, .8, 1, 2.105, 3.58])
SMALL = 1e-9


class Jobs:
    """The data as arrays. S is job x service: which part of a job's work belongs to which service."""
    def __init__(self, d=DATA):
        o = d['o']; col = lambda i: np.array([float(r[i]) for r in o]); self.d = d; self.n, self.m = len(o), len(d['sv'])
        self.title = [r[1] for r in o]; self.people, self.pay, self.b, self.t, self.p, self.ai, self.h = (col(i) for i in (2, 3, 4, 5, 6, 7, 8)); self.lead, self.exit, self.leave, self.opened = (col(i) for i in (11, 12, 13, 14))
        self.S = np.zeros((self.n, self.m))
        for i, r in enumerate(o):
            for s, x in zip(r[18][::2], r[18][1::2]): self.S[i, s] += x
        self.S /= self.S.sum(1, keepdims=True); hours = self.people * self.h; self.w = hours / hours.sum(); self.mean = hours.sum() / self.people.sum()
        paid = self.pay > 0; pay = np.where(paid, self.pay, (self.pay * self.w)[paid].sum() / self.w[paid].sum()); self.v = (self.w * pay) @ self.S; self.v /= self.v.sum()
        sv = d['sv']; self.need = [q[3] for q in sv]; self.el = np.array([q[4] for q in sv]); self.lift = [q[5] for q in sv]; self.g = np.maximum(0, [q[6] for q in sv]); self.priced = np.array([q[7] for q in sv], bool); self.vital = np.array([q[2] for q in sv], bool)
        self.vit = self.S @ self.vital; f, y = d['grow']['f'], d['grow']['years']; self.field = np.array([max(0, (q[1] / q[0]) ** (1 / (y[1] - y[0])) - 1) for q in (f.get(r[0][:2], f['all']) for r in o)])


def bisect(f, lo, hi, goal, steps, geo=False):
    """f rises. The largest x with f(x) at or below the goal."""
    for _ in range(steps):
        x = math.sqrt(lo * hi) if geo else (lo + hi) / 2
        if f(x) > goal: hi = x
        else: lo = x
    return math.sqrt(lo * hi) if geo else lo


def wishes(J, c, t, a):
    P = np.array(J.d['age']['v'], float); x, y = P[min(t, len(P) - 1)], P[0]; pop = c.d['pop'][t] / c.d['pop'][0]; loc = pop / (x.sum() / y.sum()); r = (1 - a['care80']) / 9
    return dict(all=pop, health=loc * (x @ HEALTH) / (y @ HEALTH), care=loc * (a['care80'] * x[5] / y[5] + 4 * r * x[4] / y[4] + 5 * r * x[3] / y[3]), small=loc * x[0] / y[0], pupils=loc * x[1] / y[1], student=loc * x[2] / y[2])


def demand(J, res, c, L, p, a, count, boost, start=2027):
    O = {k: np.array(v, float) for k, v in c.out.items() if k in ('Y', 'net', 'h', 'rob', 'med')}; T = len(O['h']); al = p['alpha']; home = [k for k in oh.RAMP if oh.GROUP[k] != 'World']; slip = 1 - p['slip'] * sum(L.get(k, 0) for k in home) / len(home)
    W, body, soft = (np.zeros((T, J.n)) for _ in range(3)); vol = np.zeros((T, J.m)); k, raw = np.zeros(T), np.zeros(T); low = np.ones(T); ease = (1 - J.p) ** 2 * (1 if boost is None else boost)
    tools = gain = 0.; cheap = np.ones(J.m); before = np.ones(J.m); share = J.v.copy(); C0 = J.w @ J.S; made = 1.; H0 = O['net'][0] * O['h'][0]; has = C0 > 0
    for t in range(T):
        yr = res.base + t; ramp = oh.clamp((yr - 2025) / 5, 0, 1)
        if t: g = res.world['gF'][t - 1] * (1 - al); ef = max(0, (g - .5 * p['ai'] * ramp) / (p['tfp'] + .5 * p['ai'] * ramp)); tools += p['tfp'] * ef / .008 * a['tools']; gain += p['ai'] * ramp * (.5 + .5 * ef) / (1 - al)
        on = lambda q: L.get(q, 0) * (1 if oh.GROUP[q] == 'World' or q in ('time', 'debt') else slip) * min(1, (yr - start + 1) / oh.RAMP[q]) if yr >= start else 0
        wish = wishes(J, c, t, a); D0 = np.array([wish[J.need[s]] * math.prod(1 + x * on(q) for q, x in J.lift[s].items()) for s in range(J.m)]) * cheap; Y = O['Y'][t] / O['Y'][0]
        def fill(y): return D0.copy() if not t else D0 * bisect(lambda x: (share * D0 * x ** J.el / before).sum(), .02, 50, y / made, 40, True) ** J.el
        D = fill(Y); vol[t] = D; tool = np.exp(-J.g / 100 * tools); x = bisect(lambda q: (J.w * np.minimum(.9 * J.t, J.ai * q)).sum(), 0, a['soft'], 1 - math.exp(-gain), 26); sw = np.minimum(.9 * J.t, J.ai * x)
        V = J.S @ (D * tool) * J.w; goal = O['rob'][t] / 100 * (V * (1 - sw)).sum(); x = bisect(lambda q: (V * J.b * a['reach'] * (1 - np.exp(-q * ease))).sum(), 0, 60, goal, 34) if goal > 0 else 0; mo = J.b * a['reach'] * (1 - np.exp(-x * ease))
        h, h0 = O['h'][t], O['h'][0]; f = 1 + a['spill'] * ((h / h0) ** p['mu'] * (1 - .5 * ((20 - h) / 20) ** 2 if h < 20 else 1) / (h / h0) - 1); left = (J.b - mo + J.t - sw) / f + J.p; body[t], soft[t] = mo, sw
        unit = tool * ((J.w * left) @ J.S); price = np.log(unit[has] / C0[has]); mid = (J.v[has] * price).sum() / J.v[has].sum(); q = np.zeros(J.m); q[has] = price - mid; cheap = np.where(J.priced & has, np.exp(-a['price'] * q), 1)
        eng = O['net'][t] * h / H0; raw[t] = D @ unit; k[t] = eng / raw[t]; mul, ya = k[t], Y
        if count == 'jobs':
            mul = 1; least = oh.clamp(1.02 * O['med'][0] / O['med'][t], .2, 1)
            if raw[t] > eng:
                x = least if fill(Y * least) @ unit > eng else bisect(lambda q: fill(Y * q) @ unit, least, 1, eng, 14); low[t] = x; ya = Y * x; D = fill(ya); vol[t] = D
        made = ya; before = D; share = np.where(has, J.v * D * unit / np.where(has, C0, 1), 0); share = share / share.sum(); W[t] = J.S @ (D * tool) * J.w * left * mul * H0
    return dict(W=W, body=body, soft=soft, vol=vol, k=k, raw=raw, low=low, O=O, T=T)


def staff(J, res, c, a, fix, Q, target=20, start=2027, begin=None):
    O, T, W = Q['O'], Q['T'], Q['W']; scale = O['net'][0] / J.people.sum(); goal = min(target * oh.every(c.d['e']) / (2 * c.d['e']), O['h'][0]); begin = begin or start
    spread = np.clip((O['h'] - goal) / max(.01, O['h'][0] - goal), 0, 1)[:, None]; week = 1 + (J.h / J.mean - 1) * spread; week *= ((W / week).sum(1) / O['net'])[:, None]; need = W / week; mean = W.sum(1) / O['net']
    X = np.zeros_like(W); X[0] = need[0]; opened = J.opened * scale; seats = np.zeros_like(W); seats[0] = np.maximum(opened, .001 * X[0]); school = J.lead >= 1; lead = np.floor(J.lead + .5).astype(int); out = (J.exit + J.leave) / 100; idx = np.arange(J.n); usual = np.minimum(a['grow'], J.field)
    for t in range(1, T):
        yr = res.base + t; stay = X[t - 1] * (1 - out); want = np.maximum(0, need[t] - stay); room = np.where(school, seats[np.maximum(0, t - lead), idx], X[t - 1] * (out + a['enter'])); give = np.minimum(want, room); pool = O['net'][t] - stay.sum()
        if give.sum() > pool: v = (give * J.vit).sum(); give = give * (J.vit * min(1, pool / max(SMALL, v)) + (1 - J.vit) * oh.clamp((pool - v) / max(SMALL, give.sum() - v), 0, 1))
        full = want <= give + SMALL; base = stay[full].sum(); rest = max(0, pool - give.sum()); X[t] = stay + give + np.where(full & (base > 0), rest * stay / max(base, 1e-300), 0)
        now = seats[t - 1]; short = want > give * 1.001
        if fix.get('train') and yr >= begin:
            u = np.minimum(T - 1, t + lead + 2); v = np.minimum(T - 1, u + 3); ok = v > u; nu, nv = need[u, idx], need[v, idx]
            short |= ok & (((nv - nu) / np.maximum(1, v - u) + nu * out > now) | (nu > X[t] * 1.03 + np.maximum(0, now - X[t] * out) * (u - t)))
        seats[t] = np.where(school & short, now * (1 + (a['push'] if fix.get('train') and yr >= begin else usual)), now) * school
    top = J.h / J.mean * O['h'][0]; long = np.where((X > 0) & (need > X), np.minimum(np.maximum(week, top), week * need / np.maximum(X, 1e-300)), week)
    return dict(week=week, need=need, have=X, long=long, mean=mean, seats=seats, goal=goal)


def score(J, res, a, fix, Q, R):
    T, W = Q['T'], Q['W']; before = np.maximum(0, R['need'] - R['have']); after = np.maximum(0, W - R['have'] * R['long']) / R['week'] if fix.get('long') else before; part = J.S[None] * Q['vol'][:, None]; part = part / part.sum(2, keepdims=True); by = lambda x: np.einsum('tj,tjs->ts', x, part); need, lack, miss = by(R['need']), by(before), by(after)
    h = Q['O']['h']; there = np.nonzero(h <= R['goal'] * 1.004)[0]; first = int(there[0]) if len(there) else None; short = lack / np.where(need > 0, need, 1); good = (R['mean'] <= R['goal'] * 1.01) & (short[:, J.vital] <= a['open']).all(1); date = None
    if first is not None: date = next((res.base + t for t in range(first, T) if good[t:t + 4].all()), None)
    return dict(Q, **R, gap=after, gap0=before, services=need, lack=lack, missing=miss, plan=None if first is None else res.base + first, date=date, jobs=J)


def few(r, share=.8, first=2027, last=None):
    """The vital few: the jobs that make 80% of the missing work in services nobody can do without."""
    J = r['jobs']; m = (r['gap'][max(2, first - 2025):(last or r['plan'] or 2061) - 2025 + 1] * J.vit).sum(0); o = np.argsort(-m, kind='stable'); c = np.cumsum(m[o]); n = int((c - m[o] < share * c[-1]).sum()) if c[-1] > 0 else 0; return [(int(i), float(m[i])) for i in o[:n]]


def run(res, levers, params=None, place='USA', fix=None, count='plan', assume=None, begin=None):
    """res: a finished run of openhours.run with the same levers and params. fix: dict(train=, long=, first=). count: 'plan' sets the total to the engine's, 'jobs' leaves our own count."""
    J = Jobs(); a = dict(ASSUME, **(assume or {})); p = dict(oh.PARAMS, pace=oh.PACE); p.update(params or {}); fix = fix or {}; c = next(q for q in res.C if q.d['id'] == place); L = {k: oh.clamp(float(v), 0, 1) for k, v in (levers or {}).items()}; boost = None
    if fix.get('first'):
        Q = demand(J, res, c, L, p, a, count, None); r = score(J, res, a, {}, Q, staff(J, res, c, a, {}, Q)); m = (r['gap'][2:(r['plan'] or 2061) - 2025 + 1] * J.vit).sum(0); f = few(r); edge = f[-1][1] if f else 1; boost = np.where(m > 0, 1 + (a['first'] - 1) * np.minimum(1, m / edge), 1)
    Q = demand(J, res, c, L, p, a, count, boost); return score(J, res, a, fix, Q, staff(J, res, c, a, fix, Q, begin=begin))


if __name__ == '__main__':
    L = oh.PLANS['open']; res = oh.run(oh.load(), L)
    for name, f, how in (('training as usual', {}, 'plan'), ('train more', dict(train=1), 'plan'), ('train more, our own count of the work', dict(train=1), 'jobs')):
        r = run(res, L, fix=f, count=how); s = r['missing'][36] / r['services'][36]; print(f"{name:38} last homes {r['date']}   missing in 2061: schools {s[4]:.0%}, hospitals {s[0]:.0%}, trucks {s[10]:.0%}   factor {r['k'][36]:.2f}")
