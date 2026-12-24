"""One record per measure: latest value for every country, the best-ten-rich-countries target, and how fast gaps really closed."""
from kappa import *; import json
core=json.load(open('../data/core2025.json')); ids=[c['id'] for c in core]; pw={c['id']:c['pop'][0] for c in core}
K=pd.read_csv('kappa.csv').set_index('id'); SRC=pd.read_csv('/tmp/d/wdi_concepts.csv').set_index('concept').source.to_dict()
HAND={'sg_vaw_1549_zs':(.005,.02),'sh_sta_airp_p5':(.01,.03),'sh_sta_wash_p5':(.015,.04)}
SKIP={'sl_uem_totl_zs'}; out=[]
def sig(v): return float(f'{v:.4g}')
for m in MET:
    k=m['id']
    if k in SKIP: continue
    L=last(k,2025,2005); ly=lastyear(k); v={i:sig(L[i]) for i in ids if i in L and np.isfinite(L[i])}
    CAPS=('se_prm_cmpt_zs','se_sec_cmpt_lo_zs','se_pre_enrr','se_sec_enrr','se_ter_enrr')
    if k in CAPS: v={i:min(x,100) for i,x in v.items()}
    r=K.loc[k]; F=r.F
    if k in CAPS: F=min(F,99)
    kb,kf=(r.k50,r.k80) if np.isfinite(r.k50) else HAND[k]
    if np.isfinite(r.skill) and r.skill<0: kb=0.0
    kb=float(np.clip(kb,-.01,.08)); kf=float(np.clip(max(kf,kb+.004),.004,.12))
    ws=[i for i in v if i in pw]; W=sum(v[i]*pw[i] for i in ws)/sum(pw[i] for i in ws); cov=sum(pw[i] for i in ws)/sum(pw.values())
    out.append(dict(id=k,n=m['name'],u=m['unit'],d=m['dir'],g=m['dom'],l=m['lev'],k=m['kind'],p=m['dec'],F=sig(F),kb=round(kb,4),kf=round(kf,4),sk=None if not np.isfinite(r.skill) else round(float(r.skill),2),y=int(ly.reindex(ws).dropna().max()),yu=int(ly['USA']) if 'USA' in ly and np.isfinite(ly['USA']) else None,W=sig(W),cov=round(cov,2),v=v))
json.dump(out,open('../data/metrics.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(out),sum(len(o['v']) for o in out)); import os; print(os.path.getsize('../data/metrics.json'))
print([(o['n'],o['v'].get('USA'),o['F'],o['W']) for o in out][:100:4])
# history of the American work week
