"""How far off are forecasts made with this growth rule? Start it in many past years with only what was known then (Penn World Table 10.01, 1950-2019)."""
import pyreadr, numpy as np, pandas as pd, json, os, itertools
d=pyreadr.read_r('/tmp/d/pwt10/data/pwt10.01.rda'); d=d[list(d)[0]]; d['year']=d.year.astype(int)
d=d[(d['pop']>1)]; d['y']=np.log(d.rgdpna/d['pop']); P=d.pivot(index='year',columns='isocode',values='y'); PC=d.pivot(index='year',columns='isocode',values='rgdpo')/d.pivot(index='year',columns='isocode',values='pop')
pop=d.pivot(index='year',columns='isocode',values='pop'); LV=np.log(PC)              # comparable level for convergence
H=[5,10,15,20,25]
def one(T0,own,beta,shrink,back=20):
    a=P.loc[T0]-P.loc[max(T0-back,1950)]; n=T0-max(T0-back,1950); g=(a/n).dropna(); lv=LV.loc[T0].reindex(g.index).dropna(); g=g[lv.index]
    w=np.sqrt(pop.loc[T0,g.index]); us=g['USA']; X=np.c_[np.ones(len(g)),lv-lv['USA']]; b=np.linalg.lstsq(X*w.values[:,None]**.5,g*w**.5,rcond=None)[0]
    unc=pd.Series(X@b,g.index); g=g.clip(-.03,.08); g0=own*g+(1-own)*(shrink*unc+(1-shrink)*us); out={}
    for h in H:
        if T0+h>2019: continue
        # same shape as the engine: starting growth, plus catch-up that fades as the gap closes
        gap=(lv['USA']-lv).clip(lower=0); G=gap.copy(); p=pd.Series(0.,g.index); phi=g0-us-beta*gap
        for _ in range(h):
            s=us+phi+beta*G; p+=s; G=(G-(s-us)).clip(lower=0)
        r=P.loc[T0+h].reindex(g.index)-P.loc[T0].reindex(g.index); q=pd.DataFrame(dict(id=g.index,T0=T0,h=h,pred=p,real=r,trend=g*h,two=.02*h,us=us*h,inc=np.exp(lv),w=pop.loc[T0,g.index])).dropna(); out[h]=q
    return out
def allof(orig,**k): 
    r=[one(t,**k) for t in orig]; return pd.concat([q for o in r for q in o.values()])
if __name__=='__main__':
    early=range(1965,1986,5); late=range(1990,2010,1)
    best=None
    for own,beta,sh in itertools.product([0,.1,.2,.3,.4,.5,.7,1],[0,.005,.01,.015,.02,.03],[0,.5,1]):
        q=allof(early,own=own,beta=beta,shrink=sh); q=q[q.T0+q.h<=1995]; e=(q.pred-q.real).abs().groupby(q.h).mean().loc[[10,20]].mean()
        if best is None or e<best[0]: best=(e,own,beta,sh)
    print('tuned on 1965-1995:',best)
    for nm,k in [('engine now',dict(own=.4,beta=.01,shrink=1)),('tuned',dict(own=best[1],beta=best[2],shrink=best[3]))]:
        q=allof(late,**k); print(nm)
        for h in H: 
            z=q[q.h==h]; print(h,len(z),z.id.nunique(),'model %.3f  trend %.3f  2%% %.3f  us %.3f  nochange %.3f | bias %.3f'%tuple([(z[c]-z.real).abs().mean() for c in ('pred','trend','two','us')]+[z.real.abs().mean(),(z.pred-z.real).mean()]))
