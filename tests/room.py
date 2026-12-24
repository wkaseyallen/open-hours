"""The front room, tested the way people use it: python tests/room.py [url]. Needs Playwright with Chromium and a server for dist/ (python -m http.server 8250 -d dist)."""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8250/index.html'
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
bad, done = [], [0]


def ok(name, v, note=''):
    done[0] += 1
    if not v: bad.append(f'{name} {note}'); print('FAILED', name, note)


def page(b, w, h, **k):
    c = b.new_context(viewport=dict(width=w, height=h), reduced_motion='reduce', **k); g = c.new_page()
    g.on('pageerror', lambda e: ok('no error on the page', False, str(e)[:200])); g.on('console', lambda m: m.type == 'error' and not any(x in m.text for x in ('net::', '404', 'CORS policy', 'WebGL')) and (m.location or {}).get('url', URL).startswith(URL.rsplit('/', 1)[0]) and ok('no error in the console', False, m.text[:200]))
    return c, g


def text(g, i): return g.evaluate(f"document.getElementById('{i}').textContent.trim()")
def fits(g): return g.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")


def free(g, w):  # every button and link that shows can be pressed: nothing lies over its middle
    L = g.evaluate('''() => [...document.querySelectorAll('.room button, .room a, .top button, .top a, .room input')].filter(b => { const r = b.getBoundingClientRect(), s = getComputedStyle(b); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.pointerEvents !== 'none' && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && !b.closest('[hidden]') }).map(b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && (b.contains(e) || e.contains(b) && e.closest('label')) ? '' : (b.id || b.dataset.hour || b.dataset.rm || b.textContent.trim().slice(0, 24)) + ' under ' + (e ? e.tagName + '#' + e.id + '.' + e.className : 'nothing') }).filter(Boolean)''')
    ok(f'nothing covers a button at {w}', not L, L[:4])


with sync_playwright() as p:
    b = p.chromium.launch(args=GL)
    # first visit: one question, then the room
    c, g = page(b, 1440, 810); g.goto(URL); g.wait_for_selector('#hiI', state='visible', timeout=90000); ok('first question is there', True)
    g.wait_for_function("document.body.classList.contains('ready')", timeout=90000); g.fill('#hiI', 'Franklin, Indiana'); g.wait_for_timeout(300); g.press('#hiI', 'Enter'); g.wait_for_selector('[data-tw=week]', state='visible', timeout=90000)
    ok('the place is named', 'Franklin' in text(g, 'rmP'), text(g, 'rmP')); ok("today's rules never get there", text(g, 'rmN') == 'Never', text(g, 'rmN')); ok('eight towers', g.locator('.tw').count() == 8)
    # hands: click the top floor, the arrows, a second click on the same floor
    g.evaluate("OHA.real.on && OHA.go('map', 1)"); g.click('[data-tw=week] [data-f="3"]'); g.wait_for_timeout(900); ok('three floors lit', g.evaluate("OHA.room.v[0]") == 3); ok('without teachers it is after 2080', text(g, 'rmN') == 'After 2080', text(g, 'rmN')); ok('it says why', 'schools' in text(g, 'rmS').lower(), text(g, 'rmS'))
    g.focus('[data-tw=people]'); [g.press('[data-tw=people]', 'ArrowUp') for _ in range(3)]; g.wait_for_timeout(900); d1 = text(g, 'rmN'); ok('with teachers there is a date', d1.isdigit() and 2060 <= int(d1) <= 2075, d1)
    g.click('[data-tw=people] [data-f="3"]'); g.wait_for_timeout(700); ok('a second click takes one floor away', g.evaluate("OHA.room.v[1]") == 2)
    g.click('[data-rm=full]'); g.wait_for_timeout(1200); ok('our plan: 2061', text(g, 'rmN') == '2061', text(g, 'rmN')); ok('same as the engine', g.evaluate("Math.ceil(OHA.eta - .05)") == 2061)
    ok('numbers on the board are the engine\'s', g.evaluate("(()=>{const A=OHA,y=A.S.year===2027?2047:A.S.year;return document.getElementById('rv-home').textContent===A.fx(A.at(A.plan,'home',y,A.S.place))+' h'&&document.getElementById('rv-med').textContent===A.usd(A.mid(y,A.plan))})()"))
    ok('nothing says NaN', 'NaN' not in g.evaluate("document.querySelector('.room').innerText") and 'undefined' not in g.evaluate("document.querySelector('.room').innerText"))
    # the years
    g.focus('#rmR'); g.press('#rmR', 'PageUp'); g.wait_for_timeout(300); y = g.evaluate('OHA.S.year'); ok('the year moves with the keys', y > 2027, y)
    # the link opens the same plan at the same place
    l = g.evaluate('OHA.room.link()'); ok('the link holds the plan', '#d=33333333&at=Franklin' in l, l); c2, g2 = page(b, 1280, 720); g2.goto(URL.split('#')[0] + '#' + l.split('#')[1].replace('33333333', '33001100')); g2.wait_for_function("window.OHA&&OHA.room&&OHA.room.now", timeout=90000); g2.wait_for_timeout(1500); ok('a link opens its own plan', g2.evaluate('OHA.room.v.join("")') == '33001100', g2.evaluate('OHA.room.v.join("")')); ok('at its own place', 'Franklin' in text(g2, 'rmP'), text(g2, 'rmP')); ok('fits 1280 by 720', fits(g2)); c2.close()
    # sharing, the menu, a page behind it, and back
    g.evaluate("window.OLD=1;location.hash='#d=33000000&at=Austin, Texas'"); g.wait_for_function("!window.OLD&&window.OHA&&OHA.room&&OHA.room.now", timeout=90000); g.wait_for_timeout(900); ok('a shared link over an open page opens its plan', 'Austin' in text(g, 'rmP') and g.evaluate("OHA.room.v.join('')") == '33000000', text(g, 'rmP'))
    g.click('[data-rm=share]'); g.wait_for_selector('#shD[open]', timeout=90000); g.wait_for_timeout(300); ok('a picture to share', g.evaluate("document.getElementById('shI').naturalWidth") == 1200); g.click('[data-sh=close]')
    g.click('[data-rm=none]'); g.wait_for_timeout(700); ok('start again', text(g, 'rmN') == 'Never'); g.evaluate("location.hash='money'"); g.wait_for_timeout(3000); ok('other pages lend a plan', g.evaluate("OHA.S.plan") == 'open'); g.evaluate("location.hash='core'"); g.wait_for_timeout(1500); ok('and give it back', text(g, 'rmN') == 'Never' and g.evaluate("Object.keys(OHA.S.L).length") == 0, text(g, 'rmN'))
    # every place in the list gives a sentence and numbers
    for q in ['Kenya', 'The world', 'France', 'Texas', 'Tokyo', 'Mumbai', 'Los Angeles, California', '10001']:
        g.evaluate("q=>{const r=OHPlaces.find(q)[0];OHA.goFind(r)}", q); g.wait_for_timeout(900); g.evaluate("OHA.room.all([3,3,3,3,3,3,3,3])"); g.wait_for_timeout(700); t = g.evaluate("document.querySelector('.room').innerText"); ok('numbers for ' + q, 'NaN' not in t and 'undefined' not in t and '\u2013' not in t.replace(' \u2013 ', ''), t[:200].replace('\n', ' | '))
    # languages
    for k in ['es', 'fr', 'pt', 'zh', 'hi', 'ar', 'sw', 'en']:
        g.evaluate("k=>OHA.setLang(k)", k); g.wait_for_timeout(250); u = text(g, 'rmU'); ok('language ' + k, (u.startswith('is when')) == (k == 'en'), u); ok('fits in ' + k, fits(g))
    ok('nobody is left at the wrong end', g.evaluate("document.documentElement.lang") == 'en'); c.close()
    # a phone
    c, g = page(b, 390, 844, has_touch=True, is_mobile=True); g.goto(URL + '#d=33000000&at=Austin, Texas'); g.wait_for_function("window.OHA&&OHA.room&&OHA.room.now", timeout=90000); g.wait_for_timeout(1500); ok('phone: no sideways scroll', fits(g)); g.tap('[data-tw=care] [data-f="2"]'); g.wait_for_timeout(700); ok('phone: a tap sets the floor', g.evaluate('OHA.room.v[2]') == 2, g.evaluate('OHA.room.v.join("")')); ok('phone: buttons are big enough', g.evaluate("Math.min(...[...document.querySelectorAll('.tw .fl b')].map(e=>e.getBoundingClientRect().height))") >= 30); c.close(); b.close()
    # every button can be pressed, over the real town, on wide, small and tall windows, by evening and by day
    b = p.chromium.launch(args=GL); c, g = page(b, 1440, 810); g.goto(URL + '#d=33333333&at=Franklin, Indiana'); g.wait_for_function("window.OHA&&OHA.real&&OHA.real.on&&OHA.room.now", timeout=90000); g.wait_for_timeout(2500)
    for w, h in [(1440, 810), (1024, 768), (1918, 1990)]: g.set_viewport_size(dict(width=w, height=h)); g.wait_for_timeout(2500); free(g, f'{w} x {h}')
    g.set_viewport_size(dict(width=1280, height=720)); g.wait_for_timeout(1500); g.click('#rmW button[data-hour]'); g.wait_for_timeout(1500); ok('daylight', g.evaluate('OHA.real.time') == 'day'); free(g, '1280 x 720 by day'); g.click('#rmW button[data-hour]'); g.wait_for_timeout(800); ok('and evening again', g.evaluate('OHA.real.time') == 'evening'); c.close(); b.close()
    # a computer without 3D
    b = p.chromium.launch(args=['--disable-gpu', '--disable-3d-apis']); c, g = page(b, 1280, 720); g.goto(URL); g.wait_for_function("document.body.classList.contains('ready')", timeout=90000); g.fill('#hiI', 'Boise, Idaho'); g.wait_for_timeout(300); g.press('#hiI', 'Enter'); g.wait_for_timeout(900); g.click('[data-rm=full]'); g.wait_for_timeout(900); ok('works without 3D', text(g, 'rmN').isdigit(), text(g, 'rmN')); g.evaluate("location.hash='moves'"); g.wait_for_timeout(2500); ok('and so do the pages', g.evaluate("!document.getElementById('v-moves').hidden")); b.close()
print(f'{done[0]} checks, {len(bad)} failed'); sys.exit(1 if bad else 0)
