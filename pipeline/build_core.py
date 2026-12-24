"""Build engine inputs for a chosen base year using only data known by that year (plus UN population projections)."""
from load import *; from metrics_def import MET; import kappa as KP, json, sys
def r(x,n=4): return None if x is None or (isinstance(x,float) and not np.isfinite(x)) else round(float(x),n)
NM={'USA':'United States','GBR':'United Kingdom','ARE':'United Arab Emirates','COD':'DR Congo','COG':'Congo','CZE':'Czechia','HKG':'Hong Kong','MKD':'North Macedonia','LAO':'Laos','KGZ':'Kyrgyzstan','SVK':'Slovakia','PSE':'Palestine','TUR':'Türkiye','FSM':'Micronesia','CIV':"Côte d'Ivoire"}
def core(base,ystart,yend):
    gdp=P['ny_gdp_mktp_pp_kd']; hrs=P['how_2emp_sex_nb']; pop=P['wpp_pop']*1e3; wa=pop*100/(100+P['wpp_tdr'])
    p15=P['sp_pop_totl']*(1-P['sp_pop_0014_to_zs']/100); emp=p15*P['sl_emp_totl_sp_zs']/100
    le=(P['wpp_lexf']+P['wpp_lexm'])/2
    f=lambda k,frm=1990:last(k,base,frm)
    gini=f('si_pov_gini'); sm=f('si_spr_pcap'); pov=f('si_pov_dday'); pu=f('si_pov_umic'); half=f('si_dst_50md'); ls=f('ft_hapiscore_whr')/10
    if base<2006: ls=P['ft_hapiscore_whr'].loc[:2008].bfill().iloc[0]/10
    s=f('ne_gdi_ftot_zs'); co2=P['en_ghg_co2_mt_ce_ar5']; hx=f('sh_xpd_chex_gd_zs'); hg=f('sh_xpd_ghed_gd_zs'); uhc=f('sh_uhc_sci'); pv=f('gov_wgi_pv_est'); ge=f('gov_wgi_ge_est'); rd=f('gb_xpd_rsdv_gd_zs'); u=f('sl_uem_totl_zs')
    tax=f('gc_tax_totl_gd_zs'); nom=f('ny_gdp_pcap_kd'); ppp=f('ny_gdp_pcap_pp_kd'); ls_sh=f('labsh') if base>2005 else P['labsh'].bfill().iloc[0]
    fe=f('sl_emp_totl_sp_fe_zs'); ma=f('sl_emp_totl_sp_ma_zs'); rent=f('ny_gdp_totl_rt_zs'); ncd=f('si_dst_10th_10')
    inc=ppp
    ids=[c for c in gdp.columns if c in hrs and c in pop and c in le and c in name and np.isfinite(gdp[c].loc[:base].ffill().iloc[-1]) and np.isfinite(hrs[c].get(base,np.nan)) and np.isfinite(emp[c].get(base,np.nan)) and pop[c].loc[base]>2e5]
    ids=[c for c in ids if gdp[c].loc[:base].last_valid_index()>=base-3]
    reg=pd.Series(region)
    def imp(x,c,lo=None):
        v=x.get(c,np.nan)
        if np.isfinite(v): return float(v),1
        g=[q for q in ids if reg.get(q)==reg.get(c) and np.isfinite(x.get(q,np.nan))]
        # nearest five by income within region
        g=sorted(g,key=lambda q:abs(np.log(ppp[q])-np.log(ppp[c])))[:5]
        return float(np.median([x[q] for q in g])) if g else float(np.nanmedian(x)),0
    lnY=np.log(gdp); out=[]
    for c in ids:
        y0=gdp[c].loc[:base].ffill().iloc[-1]; yb=gdp[c].loc[:base].last_valid_index()
        inv=P['ne_gdi_ftot_zs'][c].loc[:base].dropna() if c in P['ne_gdi_ftot_zs'] else pd.Series(dtype=float)
        si,_=imp(s,c)
        a=max(base-15,1990)
        gy=lnY[c].loc[:base].dropna(); ge_=emp[c].loc[:base].dropna(); hh=hrs[c].loc[:base].dropna()
        # trend growth of output per hour, up to 15 years back (hours from 2005 on; earlier years use output per worker)
        if len(gy)>5:
            t0=max(gy.index[0],ge_.index[0],base-15); g=((gy.iloc[-1]-gy.loc[t0:].iloc[0])-(np.log(ge_.loc[:gy.index[-1]].iloc[-1])-np.log(ge_.loc[t0:].iloc[0])))/max(1,(gy.index[-1]-t0))
            if t0>=2005: g-= (np.log(hh.iloc[-1])-np.log(hh.loc[t0:].iloc[0]))/max(1,hh.index[-1]-t0)
            dY=(gy.iloc[-1]-gy.loc[t0:].iloc[0])/max(1,(gy.index[-1]-t0))
        else: g,dY=np.nan,.02
        # capital by perpetual inventory
        delta=.05
        ii=(inv.reindex(range(min(1990,base-15),base+1)).ffill().bfill()/100 if len(inv)>3 else pd.Series(si/100,index=range(min(1990,base-15),base+1)))
        yy=np.exp(lnY[c].reindex(ii.index).interpolate().bfill().ffill())
        k=ii.iloc[0]*yy.iloc[0]/(delta+max(.02,min(.07,dY)))
        for t in ii.index: k=k*(1-delta)+ii.loc[t]*yy.loc[t]
        ky=float(np.clip(k/yy.iloc[-1],1,6)) if np.isfinite(k) else 3.0
        co=co2[c].loc[:base].dropna() if c in co2 else pd.Series([0.])
        ci=co.iloc[-1]*1e6/y0*1e3 if len(co) else 0   # kg per $
        if len(co)>10:
            a0=co.index[-1]-10; q=lambda t:np.log(max(co.loc[t],1e-6))-lnY[c].reindex([t]).iloc[0]
            ti=(q(co.index[-1])-q(a0))/10 if np.isfinite(lnY[c].reindex([a0]).iloc[0]) and np.isfinite(lnY[c].reindex([co.index[-1]]).iloc[0]) else -.02
        else: ti=-.02
        G,gi=imp(gini,c); smv,si_=imp(sm/ppp*365,c); smv=smv*ppp[c]/365
        L,li=imp(ls,c)
        px=ppp[c]/nom[c] if np.isfinite(nom.get(c,np.nan)) else 2
        yrs=range(ystart,yend+1)
        out.append(dict(id=c,n=NM.get(c,name[c]),r=region.get(c),g=income.get(c) if isinstance(income.get(c),str) else None,
          pop=[r(v/1e6,3) for v in pop[c].reindex(yrs)],wa=[r(v,4) for v in (wa[c]/pop[c]).reindex(yrs)],le=[r(v,2) for v in le[c].reindex(yrs)],
          Y=r(y0/1e9*(np.exp(.0)),2),h=r(hrs[c].loc[base],2),e=r(emp[c].loc[base]/wa[c].loc[base],4),u=r(imp(u,c)[0],2),fe=r(imp(fe,c)[0]/max(1,imp(ma,c)[0]),3),
          ky=r(ky,2),s=r(min(.45,si/100),4),ls=r(imp(ls_sh,c)[0]/100,3),gp=r(g,4),
          G=r(G,1),sm=r(smv,2),p3=r(imp(pov,c)[0],2),p8=r(imp(pu,c)[0],2),ph=r(imp(half,c)[0],1),S=r(L,2),
          ci=r(ci,4),ti=r(float(np.clip(ti,-.06,.02)),4),hx=r(imp(hx,c)[0],2),hg=r(imp(hg,c)[0],2),uhc=r(imp(uhc,c)[0],0),pv=r(imp(pv,c)[0],2),ge=r(imp(ge,c)[0],2),rd=r(imp(rd,c)[0] if np.isfinite(rd.get(c,np.nan)) else .2,2),tax=r(imp(tax,c)[0],1),
          px=r(px,2),q=[gi,si_,li]))
    # what a country at this income and with these institutions usually achieved, fitted only on years before the base year
    d=pd.DataFrame([(x['id'],x['gp'],np.log(x['Y']*1e3/x['pop'][0]),x['ge'],x['pv'],x['pop'][0]) for x in out if x['gp'] is not None],columns='i g l ge pv p'.split()); q=d[d.p>1]
    q=q[(q.g>-.05)&(q.g<.09)]; l0=q.l+15*q.g; import statsmodels.api as sm
    X=sm.add_constant(pd.DataFrame(dict(l=q.l-15*q.g,ge=q['ge'],pv=q['pv']))); fit=sm.OLS(q.g,X).fit(); b=fit.params; print(base,'growth regression',b.round(4).to_dict(),'R2',round(fit.rsquared,2),len(q))
    for x in out: x['gu']=r(float(np.clip(b['const']+b['l']*np.log(x['Y']*1e3/x['pop'][0])+b['ge']*x['ge']+b['pv']*x['pv'],-.005,.05)))
    return out
if __name__=='__main__':
    c=core(2025,2025,2080); json.dump(c,open('../data/core2025.json','w'),separators=(',',':'))
    b=core(2005,2005,2030); json.dump(b,open('../data/core2005.json','w'),separators=(',',':'))
    print(len(c),len(b),sum(x['pop'][0] for x in c)/P['wpp_pop'].loc[2025].sum()*1e3)
    for i in ['USA','NGA','IND','DEU','CHN']: print({k:v for k,v in next(x for x in c if x['id']==i).items() if k not in('pop','wa','le')})
    # actuals for the backtest
    act={}
    gdp=P['ny_gdp_mktp_pp_kd'];
    for x in b:
        i=x['id']; act[i]={k:[r(v,d) for v in P[s][i].reindex(range(2005,2026))] if i in P[s] else None for k,s,d in [('Y','ny_gdp_mktp_pp_kd',0),('h','how_2emp_sex_nb',2),('le','sp_dyn_le00_in',2),('p3','si_pov_dday',1),('co2','en_ghg_co2_mt_ce_ar5',2),('S','ft_hapiscore_whr',1)]}
        act[i]['Y']=[None if v is None else round(v/1e9,2) for v in act[i]['Y']]
        act[i]['popa']=[r(v/1e6,3) for v in P['sp_pop_totl'][i].reindex(range(2005,2026))]
    json.dump(act,open('../data/actual.json','w'),separators=(',',':'))
