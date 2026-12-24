"""Past values for charts: 2005 to 2025 for every country, and the American work week since 1870."""
from load import *; import json
core=json.load(open('../data/core2025.json')); H={}
r=lambda x,d:None if not np.isfinite(x) else round(float(x),d)
S=dict(h=('how_2emp_sex_nb',1,1),ypc=('ny_gdp_pcap_pp_kd',0,1),le=('sp_dyn_le00_in',1,1),S=('ft_hapiscore_whr',2,.1),co2pc=('en_ghg_co2_pc_ce_ar5',2,1),p3=('si_pov_dday',1,1),gini=('si_pov_gini',1,1))
for c in core:
    i=c['id']; H[i]={}
    for k,(s,d,m) in S.items():
        if i in P[s]:
            v=P[s][i].reindex(range(2005,2026)); v=v.interpolate(limit_area='inside') if v.notna().sum()>2 else v
            if v.notna().sum()>2: H[i][k]=[r(x*m,d) for x in v]
pop=P['sp_pop_totl']; W={}
for k,(s,d,m) in S.items():
    x=P[s].reindex(range(2005,2026)).interpolate(limit_area='inside'); ok=[i for i in x if i in pop and x[i].notna().sum()>12]; x=x[ok].ffill().bfill(); w=pop[ok].reindex(x.index).ffill()
    if k=='h': w=w*P['sl_emp_totl_sp_zs'].reindex(columns=ok).reindex(x.index).ffill().bfill()
    W[k]=[r(v*m,d) for v in (x*w).sum(axis=1)/w.where(x.notna()).sum(axis=1)]
H['WLD']=W; W.pop('S',None); W.pop('gini',None)
json.dump(H,open('../data/history.json','w'),separators=(',',':'))
print({k:v[-3:] for k,v in W.items()}, H['USA']['h'][-3:], H['USA']['S'][-4:])
