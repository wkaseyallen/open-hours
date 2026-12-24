from load import *; from metrics_def import MET
import json
pop=P['sp_pop_totl']; big=set(pop.columns[pop.loc[2020]>1e6])
P['x_articles']=P['ip_jrn_artc_sc']/pop*1e6; P['x_patents']=P['ip_pat_resd']/pop*1e6
inc=last('ny_gdp_pcap_pp_kd',2025); HIC=set(inc[inc>40000].index)&big
def frontier(s,dr,n=10):
    a=s[[c for c in s.index if c in big]].dropna(); h=a[[c for c in a.index if c in HIC]]
    if len(h)>=20: a=h
    f=float(a.sort_values(ascending=dr<0).iloc[:n].mean()); return f
W=.25
CAP={'%':100}
def kap(k,m,a0,b0,F,minspan=6):
    x=P[k]; out={}
    for c in x.columns:
        if c not in big: continue
        s=x[c].loc[a0:b0].dropna()
        if len(s)<2 or s.index[-1]-s.index[0]<minspan: continue
        v0,v1=s.iloc[0],s.iloc[-1]; T=s.index[-1]-s.index[0]
        if m['kind']=='log':
            f=max(F*0.7,1e-3)
            if v0<=f*1.25: continue
            g0,g1=np.log(max(v0,f)/f),np.log(max(v1,f*1.01)/f)
        else:
            g0,g1=(F-v0)*m['dir'],(F-v1)*m['dir']; sd=abs(x.loc[:,list(big&set(x.columns))].ffill().iloc[-1].std())
            if g0<0.25*sd: continue
            g1=max(g1,0.02*g0)
        out[c]=(-np.log(max(g1,1e-9)/g0)/T)
    return pd.Series(out)
def project(v,F,k,T,m):
    if m['kind']=='log':
        f=max(F*0.7,1e-3)
        if v<=f: return v
        return f*np.exp(np.log(v/f)*np.exp(-k*T))
    if (F-v)*m['dir']<=0: return v
    return F-(F-v)*np.exp(-k*T)
if __name__=='__main__':
    res=[]
    for m in MET:
        k=m['id']; x=P[k]; L=last(k,2025,2000); F=frontier(L,m['dir'])
        ks=kap(k,m,2005,2025,F)
        # backtest: fit to 2000-2012, predict latest
        L12=last(k,2012,2000); F12=frontier(L12,m["dir"]) if len(L12)>20 else np.nan; k0=kap(k,m,2000,2012,F12,5) if len(L12)>20 else pd.Series(dtype=float)
        e=en=n=0
        if len(k0)>10:
            kb=float(np.clip(k0.median(),0,.12))
            A=[];B=[];C=[]
            for c in x.columns:
                if c not in big: continue
                s=x[c].dropna(); s0=s.loc[:2012]; s1=s.loc[2017:]
                if len(s0)==0 or len(s1)==0 or s0.index[-1]<2006: continue
                kc=W*np.clip(k0.get(c,kb),-.01,.12)+(1-W)*kb
                A.append(s1.iloc[-1]);B.append(project(s0.iloc[-1],F12,kc,s1.index[-1]-s0.index[-1],m));C.append(s0.iloc[-1])
            A,B,C=map(np.array,(A,B,C)); n=len(A)
            if n: e=np.abs(A-B).mean(); en=np.abs(A-C).mean()
        q=ks.quantile([.5,.8]) if len(ks)>5 else pd.Series([np.nan]*2,index=[.5,.8])
        res.append((k,F,len(ks),q[.5],q[.8],n,e,en))
    r=pd.DataFrame(res,columns='id F n k50 k80 nb mae naive'.split()); r['skill']=1-r.mae/r.naive
    pd.set_option('display.width',200); pd.set_option('display.max_rows',200); print(r.round(3).to_string()); print('median skill',r.skill.median(), (r.skill>0).mean())
    r.to_csv('kappa.csv',index=False)
