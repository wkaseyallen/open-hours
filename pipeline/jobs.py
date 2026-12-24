"""Jobs: how many people do them (BLS, May 2021) and how much of each a language model with tools could speed up by half (Eloundou and others, 2023: people's ratings). -> data/jobs.json"""
import pandas as pd, numpy as np, json, re, os
D='/tmp/d/GPTs-are-GPTs/data/'; o=pd.read_csv(D+'national_May2021_dl.csv'); o=o[o.O_GROUP=='detailed'][['OCC_CODE','OCC_TITLE','TOT_EMP','A_MEAN']]; o=o[o.duplicated('OCC_CODE')==False]
num=lambda s:pd.to_numeric(s.astype(str).str.replace(',',''),errors='coerce'); o['n']=num(o.TOT_EMP); o['pay']=num(o.A_MEAN)
x=pd.read_csv(D+'occ_level.csv'); x['OCC_CODE']=x['O*NET-SOC Code'].str[:7]; x=x.groupby('OCC_CODE')[['human_rating_beta','human_rating_gamma','dv_rating_beta','dv_rating_gamma']].mean(); o=o.merge(x,left_on='OCC_CODE',right_index=True,how='left')
o['ai']=(o.human_rating_beta+o.dv_rating_beta)/2; o['rest']=1-(o.human_rating_gamma+o.dv_rating_gamma)/2; o=o.dropna(subset=['n']); m=o.OCC_CODE.str[:2].astype(int); g=np.select([m<=29,m<=39,m<=43,m<=49],[0,1,2,3],4); o['g']=g
o['ai']=o.ai.fillna(o.groupby('g').ai.transform('mean')); o['rest']=o.rest.fillna(o.groupby('g').rest.transform('mean')); w=lambda c:[round(float(np.average(q[c],weights=q.n)),3) for _,q in o.groupby('g')]
print('people',o.n.sum()/1e6,'ai',w('ai'),'rest',w('rest'),'pay',[round(v) for v in [np.average(q.pay.fillna(q.pay.mean()),weights=q.n) for _,q in o.groupby('g')]])
out=dict(g=['Professional and managing','Service and care','Office and sales','Building and repair','Making and moving'],ai=w('ai'),rest=w('rest'),share=[round(float(q.n.sum()/o.n.sum()),4) for _,q in o.groupby('g')],jobs=[[[t,int(n/1000),int(p) if p==p else 0,round(a,2),round(r,2)] for t,n,p,a,r in q.nlargest(26,'n')[['OCC_TITLE','n','pay','ai','rest']].values] for _,q in o.groupby('g')])
json.dump(out,open(os.path.dirname(os.path.abspath(__file__))+'/../data/jobs.json','w'),separators=(',',':'))
for q in out['jobs']: print([j[0] for j in q[:26]])
