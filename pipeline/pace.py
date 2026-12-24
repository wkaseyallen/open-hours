"""The fastest that hours of work have ever fallen, country by country (Penn World Table 10.01)."""
import pyreadr, numpy as np, pandas as pd, json, os, warnings; warnings.filterwarnings('ignore')
d=pyreadr.read_r('/tmp/d/pwt10/data/pwt10.01.rda'); d=d[list(d)[0]]; d['year']=d.year.astype(int); d=d[d['pop']>1]; d.loc[d.avh<=0,'avh']=np.nan
d['hpp']=d.avh*d.emp/d['pop']; out={}
for nm,c in (('worker','avh'),('person','hpp')):
    L=np.log(d.pivot(index='year',columns='isocode',values=c)); out[nm]={}
    for n in (5,10,15,20,25,30):
        r=((L.shift(-n)-L)/n*100).stack().dropna(); m=r.groupby(level=1).min().sort_values(); top=[]
        for k in m.index[:6]: y=r.xs(k,level=1).idxmin(); top.append([k,round(float(m[k]),2),int(y),int(y+n)])
        out[nm][n]=dict(top=top,countries=len(m),spells=len(r),share1=round(float((r<-1).mean()),3),share2=round(float((r<-2).mean()),4),p05=round(float(r.quantile(.05)),2),p50=round(float(r.median()),2)); print(nm,n,out[nm][n])
json.dump(out,open(os.path.dirname(os.path.abspath(__file__))+'/../data/pace.json','w'))
