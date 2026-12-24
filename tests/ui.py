"""Opens the app in a real browser, walks every page for several countries, and looks for errors, empty numbers and sideways scrolling."""
import sys, os
from playwright.sync_api import sync_playwright
P = 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'Open Hours.html')).replace(' ', '%20'); bad = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for w, h in ((1360, 850), (390, 844)):
        g = b.new_context(viewport=dict(width=w, height=h), reduced_motion='reduce').new_page(); g.set_default_timeout(180000); g.on('pageerror', lambda e: bad.append('error: ' + str(e)[:200])); g.on('console', lambda m: m.type == 'error' and bad.append('console: ' + m.text[:200])); g.goto(P); g.wait_for_timeout(2500); g.evaluate('(()=>{OHA.closeHello();OHA.room.v=[3,3,3,3,3,3,3,3];OHA.room.pro=true;OHA.room.mode();OHA.S.plan="open";OHA.S.L=Object.assign({},OHA.E.PLANS.open.L);OHA.sim();return 1})()')
        for c in ('USA', 'WLD', 'US-IN', 'IND', 'COD', 'CHN'):
            g.evaluate(f"(()=>{{OHA.S.place='{c}';document.getElementById('place').value='{c}';OHA.sim()}})()")
            for v in ('core', 'horizons', 'supply', 'machines', 'mind', 'plan', 'vote', 'money', 'lenses', 'stress', 'you', 'evidence', 'proof', 'method', 'brief', 'moves', 'together', 'jobs', 'papers', 'live', 'bank', 'compare'):
                g.evaluate(f"location.hash='{v}'"); g.wait_for_timeout(15000 if v in ('proof', 'lenses') and c in ('USA', 'US-IN') and w > 1000 else 300)
                if v == 'core':
                    for q in ('person', 'home', 'town', 'mind', 'web'):
                        for y in (2027, 2047, 2080): g.evaluate(f"OHA.level('{q}');OHA.year({y})"); g.wait_for_timeout(500)
                        t = g.inner_text('.head') + g.inner_text('#few') + g.inner_text('.hzw')
                        for x in ('NaN', 'undefined', 'Infinity', 'null', '[object'):
                            if x in t: bad.append(f'{w} {c} core {q}: {x} near "{t[max(0, t.index(x) - 40):t.index(x) + 20]}"')
                t = g.evaluate("document.querySelector('section:not([hidden])').innerText")
                for x in ('NaN', 'undefined', 'Infinity', 'null', '[object'):
                    if x in t: bad.append(f'{w} {c} {v}: {x} near "{t[max(0, t.index(x) - 40):t.index(x) + 20]}"')
                o = g.evaluate('document.documentElement.scrollWidth-innerWidth')
                if o > 1: bad.append(f'{w} {c} {v}: {o}px too wide')
        if w > 1000:
            g.evaluate("(()=>{OHA.S.place='USA';OHA.sim();location.hash='vote'})()"); g.wait_for_timeout(400)
            for k in ('time', 'time', 'fair'): g.click(f'[data-v={k}][data-d="1"]')
            g.click('#find'); g.wait_for_selector('#use', timeout=200000); print(g.inner_text('#found h2')); g.click('#use'); g.wait_for_timeout(600); print(g.inner_text('#kv').replace('\n', ' ')[:110])
            g.evaluate("location.hash='mind'"); g.wait_for_timeout(12000); print('mind:', g.inner_text('#mnH'), '|', g.inner_text('#mnN').replace('\n', ' ')[:200]); g.click('[data-mind=full]'); g.wait_for_timeout(4000); g.click('[data-mind=fence]'); g.wait_for_timeout(3000); g.click('[data-mind=toggle]'); g.wait_for_timeout(400); print('paused:', g.inner_text('#mindT'))
            g.select_option('#place', '+'); g.wait_for_timeout(200); g.fill('#owN', 'Riverside'); g.fill('#owP', '27000'); g.click('#own .btn:not(.q)'); g.wait_for_timeout(700); g.evaluate("location.hash='plan'"); g.wait_for_timeout(500); print('own place:', g.inner_text('#pH')); g.click('[data-a="2"]'); g.wait_for_timeout(500); print('without the nation:', g.inner_text('#pH')); g.click('[data-a="2"]'); g.wait_for_timeout(300); g.evaluate("location.hash='supply'"); g.wait_for_timeout(500); print('Franklin:', g.inner_text('#suH'), g.inner_text('#suN').replace('\n', ' ')[:120]); g.fill('[data-lq=a]', '3'); g.press('[data-lq=a]', 'Tab'); g.wait_for_timeout(300); print('three times the farm jobs:', g.inner_text('#suN').replace('\n', ' ')[:60])
            g.evaluate("location.hash='plan'"); g.wait_for_timeout(300); g.click('#plansB [data-p=open]'); g.wait_for_timeout(400); link = g.evaluate("OHA.S.place='DEU',OHA.sim(),OHA.code&&OHA.code()"); g.evaluate("location.hash='method'"); g.wait_for_timeout(200); g.fill('#p-ai', '99'); g.press('#p-ai', 'Tab'); g.wait_for_timeout(300); print('99 becomes', g.input_value('#p-ai'), '|', g.inner_text('#chg')); g.click('#reset2'); g.wait_for_timeout(200); print('bar hidden:', g.evaluate("document.getElementById('chg').hidden"))
            for q in ('Indiana in 10 years', 'few robots', '15 hours', 'the world', 'reset', 'Kenya in 2040', 'a crash'):
                g.evaluate("location.hash='core'"); g.wait_for_timeout(300); g.fill('#askI', q); g.press('#askI', 'Enter'); g.wait_for_timeout(1200); print(q, '->', g.inner_text('#askO'), '|', g.evaluate("location.hash+' '+OHA.S.place+' '+OHA.S.year"))
            for q in ('I am a nurse', 'truck driver', "I'm from Boulder, Colorado", 'memo'): print(q, '->', g.evaluate('q=>OHA.tell(q)', q)); g.wait_for_timeout(1500)
            g.evaluate("OHA.goFind(OHPlaces.find('Franklin, Indiana')[0])"); g.wait_for_timeout(1500); g.evaluate("(()=>{OHA.story.start('nurse');return 1})()"); g.wait_for_timeout(20000); print('film on:', g.evaluate('OHA.story.on'), g.evaluate('OHA.stage.now'), '|', g.inner_text('#stCap')); g.click('#stSkip'); g.wait_for_timeout(1500); print('film closed:', not g.evaluate('OHA.story.on'), g.evaluate('OHA.ui.view'))
    b.close()
print('\n'.join(sorted(set(bad))) or 'No problems found.'); sys.exit(bool(bad))
