"""python tests/compare_page.py [http://localhost:8250] : walks through the compare page, its files and the card for other websites, in a real browser.
Needs: a server on dist/, playwright, openpyxl. LibreOffice (soffice) is used when it is there. Saved files are run again with tests/api.mjs."""
import json, os, re, shutil, subprocess, sys, tempfile, warnings
import openpyxl
from playwright.sync_api import sync_playwright
warnings.filterwarnings('ignore'); H = os.path.dirname(os.path.abspath(__file__)); URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8250'; T = tempfile.mkdtemp(); n = bad = 0; errors = []
def ok(t, what):
    global n, bad; n += 1
    if not t: bad += 1; print('WRONG:', what)
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
PLACES = {'USA': "OHA.S.place='USA'", 'KEN': "OHA.S.place='KEN'", 'IND': "OHA.S.place='IND'", 'US-IN': "OHA.S.place='US-IN'", 'WLD': "OHA.S.place='WLD'", 'county': "(()=>{const i=OHPlaces.c.id.indexOf('18081');OHA.S.cty=OHPlaces.asPlace(i);OHA.S.place='my-18081'})()"}
RESET = "Object.assign(OHA.S,{plan:'open',L:Object.assign({},OHA.E.PLANS.open.L),P:{},act:[1,1,1,1],goal:20,keep:1,guard:0});"
def page(b, w, h, url='/index.html', **k):
    c = b.new_context(viewport=dict(width=w, height=h), reduced_motion='reduce', accept_downloads=True, **k); g = c.new_page()
    g.on('pageerror', lambda e: errors.append(str(e)[:300])); g.on('console', lambda m: m.type == 'error' and errors.append(m.text[:300])); g.goto(url if '://' in url else URL + url); return g
def opened(b, w, h):
    g = page(b, w, h); g.wait_for_function('window.OHA&&OHA.plan', timeout=60000); g.wait_for_timeout(1500); g.evaluate("OHA.closeHello&&OHA.closeHello();location.hash='compare'"); g.wait_for_function("OHA.view==='compare'&&document.querySelectorAll('#cmT tbody tr').length>5", timeout=60000); g.wait_for_timeout(600); return g
def go(g, k): g.evaluate(RESET + PLACES[k] + ';OHA.places();OHA.redo()'); g.wait_for_timeout(2600)
text = lambda g: g.evaluate("document.getElementById('v-compare').innerText"); names = lambda g: g.evaluate("[...document.querySelectorAll('#cmL .nm b')].map(q=>q.textContent)")
wide = lambda g: g.evaluate('document.documentElement.scrollWidth<=innerWidth')
with sync_playwright() as p:
    b = p.chromium.launch(args=GL); g = opened(b, 1440, 810); files = []
    for k in PLACES:
        go(g, k); t = text(g); ok(not re.search(r'NaN|undefined|null|Infinity|\[object', t), f'{k}: a broken word on the page'); ok(len(names(g)) == 3, f'{k}: three plans to begin with'); ok(wide(g), f'{k}: no sideways scroll'); ok(t.startswith('In 2047'), f'{k}: a finding first')
        q = g.evaluate("""()=>{const A=OHA,C=A.compare,J=C.pack(),i=J.plans.findIndex(p=>p.dials.time===1),v=J.plans[i].results,t=22,out=[];for(const [a,k,f] of [['hours_per_home','home',1],['life_expectancy','le',1],['co2_tonnes','co2pc',1]])out.push(Math.abs(v[a][t]-A.at(A.plan,k,2047)*f)/v[a][t]);out.push(Math.abs(v.middle_spending_usd[t]-A.mid(2047,A.plan))/v.middle_spending_usd[t]);out.push(Math.abs(v.homes_at_20_pct[t]-A.freeAt(2047,A.plan)*100));out.push(Math.abs(v.same_money_or_more_pct[7]-A.up(2032,A.plan)));return out}""")
        ok(max(q) < 1e-6, f'{k}: the same numbers as the rest of the app {q}')
        for e in ('xlsx', 'csv', 'json'):
            with g.expect_download() as d: g.click(f'[data-cm={e}]')
            d.value.save_as(f'{T}/{k}.{e}')
        w = openpyxl.load_workbook(f'{T}/{k}.xlsx'); v = openpyxl.load_workbook(f'{T}/{k}.xlsx', data_only=True); J = json.load(open(f'{T}/{k}.json')); files.append(f'{T}/{k}.json')
        ok({'Summary', 'Every year', 'Dials', 'Assumptions', 'Sources'} <= set(w.sheetnames), f'{k}: the sheets'); s = v['Every year']; head = [c.value for c in s[1]]; diff = cells = 0
        for r in s.iter_rows(min_row=2, values_only=True):
            for a, x in zip(head[2:], r[2:]): cells += 1; diff += next(q for q in J['plans'] if q['name'] == r[0])['results'][a][r[1] - 2025] != x
        ok(diff == 0 and cells > 3000, f'{k}: Excel and JSON hold the same {cells} numbers, {diff} differ'); ok(any(isinstance(c, str) and c.startswith('=') for r in w['Summary'].iter_rows(values_only=True) for c in r), f'{k}: the differences are formulas'); L = [l for l in open(f'{T}/{k}.csv', encoding='utf-8') if l[0] != '#']; ok(len(L) == 1 + 56 * len(J['plans']) and len({l.count(',') for l in L if '"' not in l}) == 1, f'{k}: the CSV')
    if shutil.which('soffice'):
        subprocess.run(['soffice', '--headless', '--convert-to', 'xlsx', '--outdir', T + '/lo', T + '/USA.xlsx'], capture_output=True, timeout=240); a, c = (openpyxl.load_workbook(f, data_only=True)['Summary'] for f in (T + '/lo/USA.xlsx', T + '/USA.xlsx')); m = max(abs(x - y) / max(1, abs(y)) for r, z in zip(a.iter_rows(values_only=True), c.iter_rows(values_only=True)) for x, y in zip(r, z) if isinstance(y, (int, float))); ok(m < 1e-9, f'LibreOffice works out the same numbers, {m}')
    # plans: add, take away, save, paste, open a file
    go(g, 'USA'); g.select_option('#cmO', 'ai'); g.wait_for_timeout(900); ok(len(names(g)) == 4 and g.is_disabled('#cmO'), 'four plans, and no more'); g.click('[data-cmx="ai"]'); g.wait_for_timeout(600); ok(len(names(g)) == 3, 'take one away')
    g.click('[data-cm=name]'); g.fill('#cmF [name=n]', 'My <b>plan'); g.click('#cmF .btn'); ok('Use letters' in g.inner_text('#cmN'), 'a name with signs is refused'); g.fill('#cmF [name=n]', "Mayor's plan"); g.click('#cmF .btn'); g.wait_for_timeout(900); ok("Mayor's plan" in names(g), 'save the open plan'); a, c = g.evaluate("(()=>{const J=OHA.compare.pack();return [J.plans.find(p=>p.name===\"Mayor's plan\"),J.plans.find(p=>p.name==='20-hour home')].map(p=>JSON.stringify(p.results))})()"); ok(a == c, 'a saved plan gives the same numbers as the open one')
    g.click('[data-cmd]'); g.wait_for_timeout(600); g.click('[data-cm=link]'); g.fill('#cmF [name=u]', 'https://example.org'); g.fill('#cmF [name=n]', 'Linked'); g.click('#cmF .btn'); ok('not a link' in g.inner_text('#cmN'), 'a wrong link is refused'); g.fill('#cmF [name=u]', 'https://x.org/index.html#plan~KEN-a0k0k0k0k0k0k0k0k!pace=0.02!ai=0.01'); g.click('#cmF .btn'); g.wait_for_timeout(900); q = g.evaluate("OHA.compare.pack().plans.find(p=>p.name==='Linked')"); ok(q and q['dials']['time'] == .5 and q['pace'] == .02 and 'assumptions' in g.inner_text('#cmN'), 'paste a link'); g.click('[data-cmd]'); g.wait_for_timeout(600)
    g.set_input_files('#cmI', files[0]); g.wait_for_timeout(1500); ok(len(names(g)) == 4 and 'Added' in g.inner_text('#cmN'), 'open a file'); json.dump({'plans': 5}, open(T + '/no.json', 'w')); g.set_input_files('#cmI', T + '/no.json'); g.wait_for_timeout(500); ok('no plan' in g.inner_text('#cmN'), 'a wrong file is refused'); g.evaluate("localStorage.removeItem('openhours.compare')"); g.close(); g = opened(b, 1440, 810)
    g.evaluate("OHA.S.plan='own';OHA.S.L={};OHA.redo()"); g.wait_for_timeout(1500); ok(names(g) == ["Today's rules", '20-hour home', 'Half time, half money'] and '#USA-kkf' in g.input_value('#cmZ'), 'nothing decided yet: the ready-made plans stand in'); g.evaluate("OHA.S.L={time:1,floor:.333,health:.667};OHA.S.P={pace:.027,ai:.002};OHA.redo()"); g.wait_for_timeout(1500); ok(names(g)[1] == 'Your plan' and 'd_floor=0.333!d_health=0.667!pace=0.027!ai=0.002' in g.input_value('#cmZ'), 'an own plan keeps its exact dials in the card'); own = re.search(r'embed\.html(#[^"]+)', g.input_value('#cmZ'))[1]; mine = g.evaluate("[OHA.fx(OHA.at(OHA.plan,'home',2047)),OHA.usd(OHA.mid(2047,OHA.plan))]"); go(g, 'USA')
    # year, difference, order
    g.click('[data-cmy="2032"]'); g.wait_for_timeout(300); ok(g.inner_text('#cmH').startswith('In 2032'), 'the year buttons'); g.evaluate("const r=document.getElementById('cmY');r.value=2052;r.dispatchEvent(new Event('input',{bubbles:true}))"); g.wait_for_timeout(300); ok(g.inner_text('#cmH').startswith('In 2052') and '!y=2052' in g.input_value('#cmZ'), 'the slider'); g.click('[data-cmy="2047"]')
    g.click('[data-cmm="1"]'); g.wait_for_timeout(400); ok('−23.6' in g.inner_text('#cmT') and 'pts' in g.inner_text('#cmT') and "than under today's rules" in g.inner_text('#cmW'), "difference from today's rules"); g.click('[data-cmm="0"]'); g.click('[data-cms=hours_per_home]'); g.wait_for_timeout(500); ok(names(g)[0] == '20-hour home', 'the best plan first'); g.click('[data-cms=middle_spending_usd]'); g.wait_for_timeout(500); ok(names(g)[0] == "Today's rules", 'another order'); g.click('[data-cms=middle_spending_usd]')
    # random worlds: the page must stay awake
    g.evaluate("window._slow=0;let t=performance.now();const f=()=>{const q=performance.now();_slow=Math.max(_slow,q-t);t=q;window._r=setTimeout(f,10)};f()"); g.click('[data-cm=sure]'); g.wait_for_function('OHA.compare.me.sure', timeout=400000); s = g.evaluate('clearTimeout(_r),_slow'); ok(s < 1500, f'the page sleeps {s:.0f} ms at most while the worlds run'); print(f'longest pause while the random worlds run: {s:.0f} ms'); g.wait_for_timeout(300); t = g.inner_text('#cmD'); ok('60 of 60' in t and ' to ' in g.inner_text('#cmT'), 'ranges and worlds'); one = g.evaluate("[...document.querySelectorAll('#cmD b')].map(q=>q.textContent)"); g.select_option('[data-cmv=a]', 'today'); g.wait_for_timeout(300); print('20-hour home better than today\'s rules in 2047:', one)
    with g.expect_download() as d: g.click('[data-cm=json]')
    d.value.save_as(T + '/worlds.json'); files.append(T + '/worlds.json')
    with g.expect_download() as d: g.click('[data-cm=xlsx]')
    d.value.save_as(T + '/worlds.xlsx'); ok('Ranges' in openpyxl.load_workbook(T + '/worlds.xlsx').sheetnames, 'ranges in Excel')
    g.click('[data-cm=sure]'); g.select_option('#cmO', 'ai'); g.wait_for_timeout(900)
    for f in ('Letter', 'A4'): g.pdf(path=f'{T}/p.pdf', format=f); k = len(re.findall(rb'/Type\s*/Page[^s]', open(T + '/p.pdf', 'rb').read())); ok(k == 1, f'four plans print on one page of {f}, not {k}')
    g.close()
    for w, h in ((1280, 720), (390, 844)):
        g = opened(b, w, h)
        for k in PLACES: go(g, k); ok(wide(g), f'{k} at {w}: no sideways scroll')
        g.close()
    # the card
    SIZE = "(()=>{const r=document.getElementById('oh-card').shadowRoot,c=r.querySelector('.c');return [r.querySelector('.n b').textContent,r.querySelector('.m').textContent,c.scrollHeight<=c.clientHeight+1&&c.scrollWidth<=c.clientWidth+1,r.querySelector('.p').clientHeight,c.innerText]})()"
    code = json.load(open(files[0]))['cite'].split('~')[1].split(' ')[0]; g = opened(b, 1440, 810); go(g, 'county'); cty = g.input_value('#cmZ'); cty = re.search(r'embed\.html(#[^"]+)', cty)[1].replace('&#39;', "'"); want = g.evaluate("[OHA.fx(OHA.at(OHA.plan,'home',2047)),OHA.usd(OHA.mid(2047,OHA.plan))]"); prev = g.evaluate("document.getElementById('cmV').shadowRoot.querySelector('.m').textContent"); ok(prev == want[1], 'the preview'); g.close()
    for name, h, v in (('USA', '#' + code, ['28', '$31,300']), ('nothing', '', ['28', '$31,300']), ('county', cty, want), ('own plan', own, mine), ('Kenya', '#' + code.replace('USA', 'KEN'), None), ('world', '#' + code.replace('USA', 'WLD'), None), ('long name', '#my-1-' + code.split('-')[1] + '!c=GBR_0.2_50000_1.1_0.7_0_1_4!n=Royal%20Borough%20of%20Kensington%20and%20Chelsea', None), ('bad name', '#' + code + '!n=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E!y=9999!z=abc', ['28', '$31,300'])):
        for w in (300, 480, 800):
            g = page(b, w, 500, '/embed.html' + h); g.wait_for_function("document.getElementById('oh-card')"); g.wait_for_timeout(250); q = g.evaluate(SIZE); ok(q[2] and q[3] > 70, f'card {name} at {w}: everything fits, picture {q[3]} high'); ok(v is None or q[:2] == v, f'card {name}: {q[:2]} against {v}'); ok(not re.search('NaN|undefined|<img', q[4]), f'card {name}: clean'); g.close()
    for u in ('/index.html?embed=1#' + code, '/index.html#embed~' + code): g = page(b, 480, 500, u); g.wait_for_timeout(2500); ok('embed.html' in g.url, f'{u} opens the light card'); g.close()
    f = os.path.join(H, '..', 'Open Hours.html'); g = page(b, 480, 500, 'file://' + os.path.abspath(f) + '#embed~' + code); g.wait_for_function("document.getElementById('oh-card')", timeout=90000); ok(g.evaluate(SIZE)[0] == '28', 'the card in the offline file'); g.close(); b.close()
r = subprocess.run(['node', os.path.join(H, 'api.mjs'), *files], capture_output=True, text=True); print(r.stdout); ok(r.returncode == 0, 'saved files run again outside the browser ' + r.stderr[:300]); ok(not errors, f'errors on the pages: {errors[:4]}'); shutil.rmtree(T); print(f'{n} checks, {bad} wrong'); sys.exit(bad > 0)
