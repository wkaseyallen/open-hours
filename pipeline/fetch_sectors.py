"""Employment and weekly hours by industry for every country in the model (ILO, through the open-numbers copy on GitHub)."""
import json, urllib.request, os, concurrent.futures as cf
H = os.path.dirname(os.path.abspath(__file__)); ids = [c['id'].lower() for c in json.load(open(H + '/../data/core2025.json'))]; ids = ['kos' if i == 'xkx' else i for i in ids]; os.makedirs('/tmp/d/sec', exist_ok=True)
def get(a):
    k, i = a; f = f'/tmp/d/sec/{k}.{i}.csv'
    if os.path.exists(f): return 1
    u = f'https://raw.githubusercontent.com/open-numbers/ddf--ilo--ilostat/master/datapoints/ddf--datapoints--{k}--by--ref_area--sex--classif1--time/ddf--datapoints--{k}--by--ref_area-{i}--sex--classif1--time.csv'
    try: d = urllib.request.urlopen(u, timeout=40).read(); open(f, 'wb').write(d); return 1
    except Exception: return 0
if __name__ == '__main__':
    with cf.ThreadPoolExecutor(12) as x: r = list(x.map(get, [(k, i) for k in ('emp_2emp_sex_eco_nb', 'how_temp_sex_eco_nb') for i in ids]))
    print(sum(r[:len(ids)]), sum(r[len(ids):]), 'of', len(ids))
