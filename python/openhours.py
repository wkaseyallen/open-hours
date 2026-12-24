"""Open Hours in Python: a second, separately written version of the engine.

    import openhours as oh
    r = oh.run(oh.load(), oh.PLANS['open'])
    r.pick('USA', 'h', 2047)      # hours a week

It exists for two reasons: economists can use it from a notebook, and it checks the JavaScript version.
tests/compare.py runs both and fails if any output differ by more than one part in a million.
Only the Python standard library is needed.
"""
import json, math, os, subprocess
from statistics import NormalDist
HERE = os.path.dirname(os.path.abspath(__file__))
exp, log = math.exp, math.log
clamp = lambda x, a, b: a if x < a else b if x > b else x


def ncdf(x):  # same approximation as the JavaScript version, so results match closely
    t = 1 / (1 + .2316419 * abs(x)); d = .3989422804014327 * exp(-x * x / 2)
    p = d * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
    return 1 - p if x > 0 else p


def ninv(p): return NormalDist().inv_cdf(p)
def sigma_of(gini): return math.sqrt(2) * ninv((clamp(gini, 5, 80) / 100 + 1) / 2)
def below(z, m, b, sig):
    x = (z / m - b) / (1 - b)
    return 0.0 if x <= 0 else ncdf((log(x) + sig * sig / 2) / sig)


def load(name='core2025'):
    with open(os.path.join(HERE, '..', 'data', name + '.json'), encoding='utf-8') as f: return json.load(f)


with open(os.path.join(HERE, '..', 'data', 'settings.json'), encoding='utf-8') as f: _S = json.load(f)
RAMP = {l['id']: l['ramp'] for l in _S['levers']}; GROUP = {l['id']: l['group'] for l in _S['levers']}
PARAMS = {k: v[0] for k, v in _S['params'].items()}; RANGES = {k: (v[1], v[2]) for k, v in _S['params'].items()}
PLANS = {k: v['L'] for k, v in _S['plans'].items()}; SHOCKS = {q['id']: q for q in _S['shocks']}; PACE = .04; HOME = 2
UNPAID = dict(high_income=21, upper_middle_income=21, lower_middle_income=22, low_income=25)
WORKERS = {'h', 'annual', 'work', 'hourly'}


class Country: pass


class Result:
    def __init__(self, countries, base, world): self.C, self.base, self.world = countries, base, world
    def pick(self, code, key, year):
        t = year - self.base
        if code != 'WLD': return next(c for c in self.C if c.d['id'] == code).out[key][t]
        if key in ('Y', 'co2'): return sum(c.out[key][t] for c in self.C if not c.d.get('sub'))
        a = b = 0.0
        for c in self.C:
            if c.d.get('sub'): continue
            v = c.out[key][t]; w = c.d['pop'][t] * c.d['wa'][t] if key == 'home' else c.out['net'][t] if key in WORKERS else c.d['pop'][t]
            if v is not None: a += v * w; b += w
        return a / b


def jolt(shocks, yr):
    o = dict(y=0.0, far=0.0, u=0.0, uRich=0.0, g=0.0, le=0.0, a=0.0, share=0.0, d=0.0, stop=False)
    for q in shocks or []:
        d = SHOCKS[q['id']]; k = yr - q['year']; z = q.get('size', 1)
        if k < 0: continue
        if d.get('stop'): o['stop'] = True; continue
        def v(n):
            a = d.get(n); return 0.0 if not a else (a[k] if k < len(a) else a[-1] if d.get('hold') else 0.0) * z
        o['far' if d.get('far') else 'y'] += v('y'); o['d'] += v('y') * (max(0, 1 - k / 8) if d.get('hold') else 1); o['uRich' if d.get('rich') else 'u'] += v('u'); o['g'] += v('g'); o['le'] += v('le'); o['a'] += v('a'); o['share'] = min(1, o['share'] + v('share'))
    return o


def every(e):
    """The average for two adults once no home works more than 20 hours, as a share of 20."""
    e = clamp(e, .3, .95); return .635 + .8 * (e - .45) - .6375 * (e - .45) * (e - .65)

def _zi(zs, i):
    if not zs: return 0.0
    x = (zs * 7919 + i * 104729 + 13) % 2147483647
    for _ in range(4): x = x * 48271 % 2147483647
    return ninv(clamp(x / 2147483647, .003, .997))

def run(core, levers=None, params=None, base=2025, start=2027, end=2080, scope='world', temp0=1.37, total0=38.2, shocks=None, target=20, keep=1.0, guard=0.0):
    end = min(end, base + len(core[0]['pop']) - 1); hours_goal = target
    p = dict(PARAMS, pace=PACE); p.update(params or {}); L = {k: clamp(float((levers or {}).get(k, 0)), 0, 1) for k in RAMP}
    home = [k for k in L if GROUP[k] != 'World']; slip = 1 - p['slip'] * sum(L[k] for k in home) / len(home)
    al = p['alpha']; mu = p['mu']; C = []
    n_us = next(i for i, d in enumerate(core) if d['id'] == 'USA')
    for n, d in enumerate(core):
        c = Country(); c.d = d; c.i = n; pop = d['pop'][0]; N = pop * d['wa'][0] * d['e']
        c.K = d['ky'] * d['Y']; c.A = (d['Y'] / c.K ** al) ** (1 / (1 - al)) / N / d['h'] ** mu
        c.h = c.h0 = d['h']; c.de = d.get('de', 0); c.im = min(2, d.get('im', .3) / .3); c.F = c.x = 0.0; c.sig = sigma_of(d['G']); c.y0 = d['Y'] * 1e3 / pop; c.m0 = d['sm']; c.ci = d['ci']
        c.debt = .994 if d['id'] == 'USA' else None; c.join = 1 if (d.get('par') or d['id']) in scope and not isinstance(scope, str) or isinstance(scope, str) and scope in ('world', d['id'], d.get('par')) else 0; c.us = d['id'] == 'USA' or d.get('par') == 'USA'; c.med = c.med0 = c.usep = c.v = 0.0; c.gr = .02
        c.inst = clamp(.35 + .65 * ncdf((d['pv'] + 1.1) / .6), .35, 1); c.unpaid0 = UNPAID.get(d['g'], 21); c.tau = 0.0; c.ylast = c.yprev = None; c.u_prev = 0.0; c.c0 = None; c.out = {}; C.append(c)
    us = next(c for c in C if c.d['id'] == 'USA'); AF = us.A; gF0 = p['tfp'] / (1 - al)
    for c in C:
        d = c.d; gap = log(AF / c.A); own = d['gu'] if d['gp'] is None else clamp(d['gp'], -.02, .07); g0 = p['own'] * own + (1 - p['own']) * d['gu']
        line = (3, d['p3']) if 3 < d['p3'] < 97 else (8.3, d['p8']) if 3 < d['p8'] < 97 else None
        if line: c.m0 = line[0] / exp(c.sig * ninv(line[1] / 100) - c.sig ** 2 / 2)
        c.m3 = below(3, c.m0, 0, c.sig) * 100; c.m8 = below(8.3, c.m0, 0, c.sig) * 100
        c.half0 = c.m0 * exp(-c.sig ** 2 / 2) / 2; c.mh = below(c.half0, c.m0, 0, c.sig) * 100
        c.luck = 0.0 if p.get('zs') is None and p.get('zw') is None else (.0150 if gap < .7 else .0250 if gap < 2 else .0336) * (.05 ** .5 * (p.get('zw') or 0) + .95 ** .5 * _zi(p.get('zs'), n_us if c.us else c.i))   # how far growth may land from the forecast, sized by past misses
        c.phi = 0 if c.us else g0 - gF0 - p['beta'] * max(0, gap)
    rd0 = sum(c.d['Y'] * c.d['rd'] for c in C if not c.d.get('sub')); temp = temp0; tech = 1.0; pool = 0.0; take = 1.0; first = None; gFs = []
    W = dict(year=[], temp=[], co2=[], gF=[], tech=[], pool=[])

    def eff(h, h0): return (h / h0) ** mu * (1 - .5 * ((20 - h) / 20) ** 2 if h < 20 else 1)

    for t in range(end - base + 1):
        yr = base + t; J = jolt(shocks, yr); on = yr >= start and not J['stop']; r = {k: L[k] * (1 if GROUP[k] == 'World' or k in ('time', 'debt') else slip) * min(1, (yr - start + 1) / RAMP[k]) * (1 - J['share'] if k == 'share' else 1) if on else 0.0 for k in L}
        ai_ramp = clamp((yr - 2024) / 5, 0, 1); ai_t = clamp((yr - 2025) / 22, 0, 1); dmg = 1 - p['damage'] * (temp ** 2 - temp0 ** 2)
        avail = pool * (1 - p['leak']) * (1 - J['share']); pool = 0.0
        for c in C:
            y = c.ylast or c.y0; c.need = c.d['pop'][t] * max(0, log(12000 / y)) * (2 if y < 4000 else 1) if y < 12000 and not c.d.get('sub') and (c.join or isinstance(scope, str)) else 0.0
        # what a country cannot put to use goes to the others by need; if nobody can use it, the rich pay in less the year after
        per = lambda c: c.d['px'] / 1.13 / ((c.ylast or c.y0) * c.d['pop'][t] / 1e3); act = [c for c in C if c.need > 0]; left = avail; space = sum(p['absorb'] / per(c) for c in act)
        for c in C: c.w = 0.0
        for _ in range(30):
            if not act or left <= 1e-9: break
            n = sum(c.need for c in act); whole = left; more = []
            for c in act:
                q = whole * c.need / n; r1 = p['absorb'] / per(c) - c.w
                if q < r1: c.w += q; left -= q; more.append(c)
                else: c.w += r1; left -= r1
            act = more
        for c in C:
            if c.need > 0: c.w *= per(c)
        for c in C:
            if c.d.get('sub'): c.w = next((x.w for x in C if x.d['id'] == c.d['par']), 0.0)
        if avail > 0: take = clamp(take * space / avail, .05, 1)
        k_b = yr - 2026; fleet = 0.0 if k_b < 0 else .1 * (p['bots'] / .1) ** (1.2197 * (1 - exp(-k_b / 14)))
        for c in C: c.wb = (c.yprev or c.d['Y']) * clamp(((c.ylast or c.y0) - 4000) / 30000, .01, 1)
        wb = sum(c.wb for c in C if not c.d.get('sub')); co2w = rdw = 0.0
        for c in C:
            d = c.d; pop = d['pop'][t]; wa = d['wa'][t]; yl = c.ylast or c.y0; R = {k: v * c.join for k, v in r.items()}
            size = clamp((log(yl) - log(2500)) / (log(40000) - log(2500)), .2, 1)
            for k in ('floor', 'services', 'fund', 'community', 'jobs', 'land'): R[k] *= size
            win = c.w
            gap = log(AF / c.A)
            if t:
                gf = gFs[-1]
                if c.us: g = gf
                else:
                    g = gf + c.phi + p['beta'] * max(0, gap); near = clamp(gap / 1.6, 0, 1); target = p['fast'] * near + gf * (1 - near)
                    if target > g: g += R['share'] * (.6 + .4 * min(1, win / .04)) * c.inst * (target - g)
                ad = d.get('ad'); c.A *= exp(g + (ad[t] if ad and t < len(ad) else 0) + c.luck + R['services'] * p['careY'] * (1 if t > 6 else t / 6) - .02 * max(0, c.tau))
            lvl = -R['local'] * p['localY'] * c.im + R['homes'] * p['homesY'] + R['markets'] * p['marketsY'] * (.6 + .4 * (1 - c.inst) / .65)
            rich = clamp((log(yl) - log(10000)) / (log(50000) - log(10000)), .05, 1); du = J['u'] + J['uRich'] * rich; hit = 1 + (J['y'] + J['far'] * c.im * (1 - .4 * R['local'])) * (1 - .2 * R['floor'] - .1 * R['jobs'])
            u1 = d['u'] + du; u = u1 - R['jobs'] * .6 * max(0, u1 - 2.5); divd = R['floor'] * .15
            women = R['services'] * .30 * max(0, .95 - d['fe']) * .5 * d['e']
            resp = clamp((.70 - c.tau) / .70, .2, 1) ** p['taxResp'] * (1 - p['incResp'] * divd / .4)
            e = clamp((d['e'] + women + (d['u'] - u) / 100 * d['e']) * resp, .2, .95); N = pop * wa * e
            waste = R['health'] * p['waste'] * max(0, (d['hx'] - 11.5) / 100) if c.us or d['hx'] > 12.5 else 0.0
            bots = fleet * c.wb / wb * (1 + p['botFast'] * R['bots']); raw = bots * 100 * p['botQ'] / c.h0

            def robots(h):
                room = p['phys'] / (1 - p['phys']) * N * eff(h, c.h0); return room * raw / (raw + room) if raw > 0 else 0.0
            make = lambda h: c.K ** al * (c.A * c.h0 ** mu * (N * eff(h, c.h0) + robots(h))) ** (1 - al) * (1 + lvl) * dmg * hit
            if t:
                gain = log(make(c.h) * (1 + waste) / N) - c.u_prev
                dh = max(0, gain) / ((1 - al) * mu) * p['etaH'] * (1 if c.h > 28 else .5); low = 15
                if R['time'] > 0:
                    low = min(15, hours_goal * every(d['e']) / (HOME * d['e'])); most = R['time'] * rich * p['pace']
                    ok = lambda x: c.med * make(c.h * exp(-x)) * (1 + waste) / pop / c.usep >= keep * 1.02 * c.med0
                    want = 0.0
                    if ok(most): want = most
                    elif ok(0):
                        lo, hi = 0.0, most
                        for _ in range(9):
                            x = (lo + hi) / 2
                            if ok(x): lo = x
                            else: hi = x
                        want = .6 * lo
                    c.v += .3 * (want - c.v); dh = max(dh, c.v)
                c.h = max(min(low, c.h), c.h * exp(-dh))
            Q = robots(c.h); Y = make(c.h); ypc = Y * 1e3 / pop; use = Y * (1 + waste); c.u_prev = log(use / N); c.ylast = ypc; c.usep = use / pop
            rdx = R['science'] * .025 * clamp(ypc / 45000, .15, 1)
            if c.debt is not None and t: c.gr += .25 * (log(Y / c.yprev) - c.gr)
            cost = dict(dividend=divd * .7, services=R['services'] * .03, health=R['health'] * (.007 if c.us else max(0, min(.03, .07 - d['hg'] / 100))), jobs=R['jobs'] * .004, homes=R['homes'] * .004, clean=R['clean'] * .01,
                        science=rdx, community=R['community'] * .007, bots=R['bots'] * .003, local=R['local'] * .005, fund=R['fund'] * .03, world=R['world'] * .02 * clamp((ypc - 25000) / 30000, 0, 1) * take, debt=R['debt'] * clamp(c.debt * (1.018 * exp(-c.gr) - 1) + .0185, 0, .06) if c.debt is not None and t else 0.0)
            spend = sum(cost.values()); co2 = Y * c.ci / 1e3
            inc = dict(land=R['land'] * .6 * p['landRent'], carbon=min(.02, R['clean'] * 80 * co2 / Y), fund=c.F * .04, health=waste * .55); have = sum(inc.values())
            tax = c.tau = max(0, spend - have); extra = max(0, have - spend); inkind = cost['services'] + cost['health'] + cost['community']; in_us = c.debt is not None
            c.F = (c.F * (1 + p['fundRet']) + cost['fund'] - inc['fund']) * (c.yprev / Y if c.yprev else 1)
            if c.debt is not None and t: c.debt = max(0, c.debt * 1.018 * c.yprev / Y + .0185 - .5 * (J['d'] - (1 - al) * du / 100) - cost['debt'] - extra)
            c.yprev = Y
            save = d['s'] + .5 * cost['fund'] + .5 * cost['debt'] + .25 * win; cons = use * (1 - (save + bots * p['botCost'] / 1e3 / Y + cost['local'] + rdx + cost['clean'] + cost['world'] + cost['homes'] + cost['jobs'] + .5 * cost['debt'] + inkind + (extra if in_us else 0))) + Y * win * .75; cpc = cons * 1e3 / pop
            c.c0 = c.c0 or cpc; m = c.m0 * cpc / c.c0; sv = c.m0 * .8 * inkind * ypc / c.c0
            b = clamp((divd * .7 + (0 if in_us else extra) + win * .65) / (cons / Y), 0, .6)
            Gm = clamp(d['G'] + p['aiGini'] * ai_t * (p['ai'] / PARAMS['ai']) ** .5 * (1 - .8 * R['fund']) + J['g'] * rich * (1 - .8 * R['fund']) + p['botGini'] * (Q / (Q + N * eff(c.h, c.h0)) if Q > 0 else 0) * (1 - .8 * R['fund']) - R['markets'] - R['land'] * 1.2 - R['homes'] * .6 - R['jobs'] * .5, 15, 75); sig = sigma_of(Gm)
            c.med = m * (b + (1 - b) * exp(sig * guard - sig * sig / 2)); c.med0 = c.med0 or c.med
            f3 = min(1.5, d['p3'] / c.m3) if c.m3 > .05 else 1
            cv = p['reach'] + (.98 - p['reach']) * size; part = lambda z: cv * below(z, m * (1 - b) + m * b / cv, b / cv / (1 - b + b / cv), sig) + (1 - cv) * below(z, m * (1 - b), 0, sig)
            p3 = clamp(d['p3'] * (1 - cv * min(1, b / .08)) if d['p3'] < 4 and c.m3 < .5 else part(3) * 100 * (clamp(f3, .5, 2) if c.m3 > .05 else 1), 0, 100)
            p8 = clamp(d['p8'] * (1 - cv * min(1, b / .10)) if c.m8 < .5 else part(8.3) * 100 * clamp(d['p8'] / c.m8, .5, 1.6), 0, 100)
            half = clamp(below(c.half0, m, b, sig) * 100 * clamp(d['ph'] / c.mh, .5, 1.6) + .6 * (u - d['u'] + R['jobs'] * .6 * max(0, d['u'] - 2.5) if du else 0) * (1 - min(1, b / .15)), 0, 100)
            commute = c.h / 8 * .9 * (1 - .2 * R['homes']); unpaid = c.unpaid0 * (1 - .1 * R['services'] - (.1 * R['clean'] + .5 * win if ypc < 12000 else 0)); front = 84.6 + .12 * t
            if t: c.x += p['healthK'] * (.55 * R['health'] + .15 * min(1, b / .15) + .1 * R['clean'] + .1 * clamp((c.h0 - c.h) / 10, 0, 1) + .1 * R['community']) * c.inst * max(0, front - d['le'][t] - c.x) + (.15 * min(1, win / .05) * c.inst * .3 if win > 0 else 0)
            le = min(front + .5, d['le'][t] + c.x) + J['le'] * (1 - .25 * R['health'])
            S = clamp(d['S'] + p['lsY'] * log((m + sv) / c.m0) + p['lsH'] * min(20, c.h0 - c.h) + p['lsC'] * R['community'] + .018 * (le - d['le'][0]) + .044 * (d['u'] - u) + .006 * (d['ph'] - half), 0, 9)
            if t: c.ci *= exp(max(-.085, .4 * d['ti'] - .6 * p['cleanBase'] - R['clean'] * p['cleanMax']))
            if not d.get('sub'): co2w += co2; rdw += Y * (d['rd'] + rdx * 100); pool += cost['world'] * Y * 1.13 / d['px']
            c.K = (1 - p['delta']) * c.K + save * Y
            if t: c.de *= 1 - .015 - .06 * R['clean']
            nearby = 100 - 100 * (.4 * d.get('df', 0) * (1 - .35 * R['local']) + .35 * c.de * (1 - .15 * R['local']) + .25 * d.get('dg', 0) * (1 - .3 * R['local']))
            row = dict(bot=bots * 1e3 / pop, mach=Q * c.h0 / (pop * wa / HOME), self=nearby, med=c.med, home=HOME * e * c.h, same=HOME * d['e'] * c.h, svc=inkind * ypc, rob=100 * Q / (Q + N * eff(c.h, c.h0)) if Q > 0 else 0.0, Y=Y, ypc=ypc, h=c.h, e=e, u=u, cons=cpc, m=m, gini=Gm * (1 - b), p3=p3, p8=p8, half=half, le=le, S=S, free=168 - 74.9 - c.h - commute - unpaid, unpaid=unpaid, work=c.h + commute, co2=co2, co2pc=co2 * 1e3 / pop, surtax=tax * 100, divd=divd * ypc,
                       fundpc=c.F * ypc, debt=None if c.debt is None else c.debt * 100, hourly=Y * 1e3 / (N * c.h * 52), b=b * 100, net=N, annual=c.h * 52, landrev=inc['land'] * 100, carbon=inc['carbon'] * 100, payout=inc['fund'] * 100, saved=inc['health'] * 100, cost=spend * 100, inv=win * 100)
            for k, v in row.items(): c.out.setdefault(k, []).append(v)
        first = first or co2w; everyone = scope == 'world'; land = 5.1 * (1 - .6 * r['clean'] * (1 if everyone else .05)); tot = co2w * total0 / first + land
        if t: temp += p['tcre'] * tot + .004 * (1 - .7 * r['clean'] * (1 if everyone else .15))
        eff_r = (rdw / rd0 / tech) ** p['ideas']; gf = (p['tfp'] * eff_r + p['ai'] * ai_ramp * (.5 + .5 * eff_r) + J['a']) / (1 - al); gFs.append(gf)
        for k, v in dict(year=yr, temp=temp, co2=tot, gF=gf, tech=tech, pool=pool).items(): W[k].append(v)
        tech *= exp(gf); AF *= exp(gf)
    return Result(C, base, W)


if __name__ == '__main__':
    a, b = run(load(), PLANS['open']), run(load())
    for k, n in dict(h='Work week', m='Spending power, $ a day', le='Life expectancy', S='Life satisfaction', surtax='Extra income tax, %').items():
        print(f"{n:26} now {a.pick('USA', k, 2025):7.1f}   plan 2047 {a.pick('USA', k, 2047):7.1f}   today's path {b.pick('USA', k, 2047):7.1f}")
