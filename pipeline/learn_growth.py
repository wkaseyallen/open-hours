"""Growth forecasts learned from 1950-2024 and tested in real time: at each start year the rule may only use what had already happened.
Output per person of working age. Data: Penn World Table 10.01, carried on from 2019 with the World Bank's growth rates."""
import pyreadr, numpy as np, pandas as pd, json, os, logging, warnings; warnings.filterwarnings('ignore'); logging.disable(50)
import country_converter as cc
HERE=os.path.dirname(os.path.abspath(__file__)); D='/tmp/d/'
d=pyreadr.read_r(D+'pwt10/data/pwt10.01.rda'); d=d[list(d)[0]]; d['year']=d.year.astype(int); d=d[d['pop']>.5]
piv=lambda c:d.pivot(index='year',columns='isocode',values=c)
def wdi(f,c): x=pd.read_csv(f); x['geo']=x.geo.str.upper(); return x.pivot(index='time',columns='geo',values=c)
P15=wdi(D+'wdi_sp_pop_1564_to.csv','sp_pop_1564_to'); PT=wdi(D+'wdi_sp_pop_totl.csv','sp_pop_totl'); G=wdi('/tmp/d/wdi/ny_gdp_mktp_pp_kd.csv','ny_gdp_mktp_pp_kd')
LAST=int(G['USA'].dropna().index.max()); yrs=range(1950,LAST+1)
gdp=np.log(piv('rgdpna')).reindex(yrs); up=np.log(G).reindex(yrs)
for t in range(2020,LAST+1): c=gdp.columns.intersection(up.columns); gdp.loc[t,c]=gdp.loc[2019,c]+up.loc[t,c]-up.loc[2019,c]
pop=piv('pop').reindex(yrs); ptm=PT.reindex(yrs)/1e6
for t in range(2020,LAST+1): c=pop.columns.intersection(ptm.columns); pop.loc[t,c]=pop.loc[2019,c]*ptm.loc[t,c]/ptm.loc[2019,c]
sh=(P15/PT).reindex(yrs); sh=sh.bfill(limit=12); wap=pop*sh.reindex(columns=pop.columns); ok=[c for c in wap.columns if wap[c].notna().sum()>40]
Y=(gdp-np.log(wap))[ok]; YP=(gdp-np.log(pop))[ok]
lv0=np.log(piv('rgdpo')/piv('pop')).reindex(yrs); 
for t in range(2020,LAST+1): lv0.loc[t]=lv0.loc[2019]+(gdp.loc[t]-gdp.loc[2019])-(np.log(pop.loc[t]/pop.loc[2019]))
LV=lv0[ok]; HC=piv('hc').reindex(yrs).ffill()[ok]; POP=pop[ok]
R=pd.Series(dict(zip(ok,cc.convert(ok,to='UNregion'))))
def feats(T):
    a=pd.DataFrame(index=ok); a['gap']=(LV.loc[T,'USA']-LV.loc[T]).clip(0,4); T2=max(T-20,1950); a['g20']=(Y.loc[T]-Y.loc[T2])/(T-T2); g10=(Y.loc[T]-Y.loc[T-10])/10; a['g20']=a.g20.fillna(g10).clip(-.05,.08); g10=g10.clip(-.05,.08)
    w=POP.loc[T]; k=g10.notna(); a['reg']=(g10*w)[k].groupby(R[k]).transform('sum')/w[k].groupby(R[k]).transform('sum'); a['hc']=HC.loc[T]-(3.6-.62*a.gap); a=a[a.gap.notna()&a.g20.notna()]; a['hc']=a.hc.fillna(0); return a.fillna(.02)
FE={T:feats(T) for T in range(1960,LAST+1)}
Z=lambda X:np.column_stack([X.g20-.02,X.reg-.02,X.gap,X.hc])
def sample(h,upto):
    q=[]
    for T in range(1960,upto-h+1): r=((Y.loc[T+h]-Y.loc[T])/h).reindex(FE[T].index); q.append(FE[T].assign(r=r,w=POP.loc[T,FE[T].index]**.25,T=T).dropna())
    return pd.concat(q)
def fit(h,upto): q=sample(h,upto); A=Z(q); W=(q.w/q.w.mean()).values[:,None]; return np.linalg.solve(A.T@(A*W),A.T@((q.r-.02).values*W[:,0]))
def realtime(h,first=1985):
    q=[]
    for T in range(first,LAST-h+1): b=fit(h,T); f=FE[T]; q.append(pd.DataFrame(dict(T=T,h=h,id=f.index,p=(.02+Z(f)@b).clip(-.015,.065),real=((Y.loc[T+h]-Y.loc[T])/h).reindex(f.index),own=f.g20,two=.02,gap=f.gap,w=POP.loc[T,f.index])).dropna())
    return pd.concat(q)
def ranges(q,h,tail=.1,gapbin=lambda g:np.digitize(g,[.7,2])):
    """80% ranges built only from misses that were already known at each start year; then count how often the truth fell inside."""
    q=q.assign(b=gapbin(q.gap),e=q.real-q.p); hit=[];n=[]
    for T in sorted(q['T'].unique()):
        old=q[q['T']+h<=T]
        if old['T'].nunique()<4: continue
        now=q[q['T']==T]
        for b in range(3):
            e=old[old.b==b].e; k=now[now.b==b]
            if len(e)<30 or not len(k): continue
            lo,hi=e.quantile(tail),e.quantile(1-tail); hit.append(((k.e>=lo)&(k.e<=hi)).sum()); n.append(len(k))
    return sum(hit)/sum(n) if n else None,sum(n)
if __name__=='__main__':
    print('data to',LAST,'countries',len(ok)); out=dict(last=LAST,n=len(ok),h={})
    for h in (5,10,15,20,25):
        q=realtime(h); e=lambda c:float((q[c]-q.real).abs().mean()*h); k=lambda c:float(((q[c]-q.real).abs()*q.w).sum()/q.w.sum()*h); cov=ranges(q,h) if h<=15 else (None,0); wide=[ranges(q,h,t)[0] for t in (.1,.075,.05,.025)] if h<=15 else None; b3=np.digitize(q.gap,[.7,2]); err=(q.real-q.p)
        out['h'][h]=dict(n=len(q),first=1985,lastStart=int(q['T'].max()),model=e('p'),own=e('own'),two=e('two'),pm=k('p'),po=k('own'),pt=k('two'),none=float(q.real.abs().mean()*h),cover=cov[0],covN=cov[1],wide=wide,q=[[float(err[b3==b].quantile(z)*h) for z in (.05,.1,.25,.5,.75,.9,.95)] for b in range(3)],b=[float(x) for x in fit(h,LAST)])
        print(h,{a:(round(v,3) if isinstance(v,float) else v) for a,v in out['h'][h].items() if a not in('q','b')},'\n   ',[[round(x,2) for x in z] for z in out['h'][h]['q']],np.round(out['h'][h]['b'],3))
    f=FE[LAST]; b=fit(20,LAST); p=pd.Series(.02+Z(f)@b,f.index).clip(-.015,.065); out['forecast']={c:round(float(v),5) for c,v in p.items()}; print({c:round(p[c]*100,2) for c in ('USA','DEU','JPN','CHN','IND','BRA','NGA','COD','ETH','VNM','KOR')},'mean',p.mean())
    # the forecasts the engine uses, for today and for the 2005 test. Countries without a long record get their region's record.
    def use(T,core):
        b=fit(20,T); f=FE[T]; C=json.load(open(HERE+'/../data/'+core)); us=[c for c in C if c['id']=='USA'][0]; ypc=lambda c:c['Y']/c['pop'][0]; rg=dict(zip([c['id'] for c in C],cc.convert([c['id'] if c['id']!='XKX' else 'SRB' for c in C],to='UNregion'))); res={}
        for c in C:
            i=c['id']
            if i in f.index: x=f.loc[[i]]
            else:
                m=[j for j in f.index if R[j]==rg[i]]; reg=float(f.loc[m,'reg'].iloc[0]) if m else .02
                x=pd.DataFrame([dict(gap=np.clip(np.log(ypc(us)/ypc(c)),0,4),g20=np.clip(c['gp'],-.05,.08) if c.get('gp') is not None else reg,reg=reg,hc=float(f.loc[m,'hc'].mean()) if m else 0)])
            res[i]=round(float(np.clip(.02+Z(x)@b,-.015,.065)[0]),5)
        return res
    out['use2025']=use(LAST,'core2025.json'); out['use2005']=use(2005,'core2005.json'); 
    e=realtime(20); e['e']=e.real-e.p; pv=e.pivot(index='T',columns='id',values='e'); out['together']=round(float(pv.mean(axis=1).var()/e.e.var()),3); print('share of the misses that all countries have in common',out['together'],len(out['use2025']),len(out['use2005']))
    json.dump(out,open(HERE+'/../data/growth_test.json','w'))
