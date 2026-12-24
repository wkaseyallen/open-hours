from load import *
import statsmodels.api as sm
hrs=P['how_2emp_sex_nb']; gdp=P['ny_gdp_mktp_pp_kd']; pop=P['sp_pop_totl']; e15=P['sl_emp_totl_sp_zs']; 
p15=pop*(1-P['sp_pop_0014_to_zs']/100); emp=p15*e15/100
prod=gdp/(emp*hrs*52)
Y=[2005,2019,2025]
print('US hours',hrs['USA'].loc[[2005,2010,2015,2019,2025]].tolist(),'prod/h',prod['USA'].loc[[2005,2019,2025]].round(1).tolist())
def growth(d,a,b): return (np.log(d.loc[b])-np.log(d.loc[a]))/(b-a)*100
gh=growth(hrs,2005,2019); gp=growth(prod,2005,2019)
big=pop.loc[2019]>1e6
d=pd.DataFrame(dict(gh=gh,gp=gp,h=hrs.loc[2005],lnp=np.log(prod.loc[2005]),w=pop.loc[2005])).dropna(); d=d[big.reindex(d.index)]
print('hours growth %/yr median',d.gh.median(),'popw',np.average(d.gh,weights=d.w)); 
r=sm.OLS(d.gh,sm.add_constant(d[['gp']])).fit(); print('ILO dh on dprod',r.params.round(3).tolist(),r.bse.round(3).tolist())
a=P['pwt_avh']; 
for a0,b0 in [(1970,2019),(1990,2019)]:
    g=growth(a,a0,b0).dropna(); print('PWT hours growth',a0,b0,len(g),g.median().round(2),'US',g.get('USA').round(2),'DEU',g.get('DEU'), 'fastest',g.sort_values().head(6).round(2).to_dict())
y=pwt.dropna(subset=['i']).pivot_table(index='Year',columns='i',values='GDP (output, multiple price benchmarks)'); 
w=pwt.dropna(subset=['i']).pivot_table(index='Year',columns='i',values='Number of people in work')
g1=growth(a,1970,2019); g2=growth(y/(w*a),1970,2019); q=pd.DataFrame(dict(a=g1,b=g2)).dropna(); r=sm.OLS(q.a,sm.add_constant(q.b)).fit(); print('PWT 1970-2019 dh on dprod',r.params.round(3).tolist(),r.bse.round(3).tolist(),len(q)); print('ratio of means',q.a.mean()/q.b.mean())
# cross-section hours vs income 2025
c=pd.DataFrame(dict(h=np.log(hrs.loc[2025]),y=np.log(prod.loc[2025]))).dropna(); r=sm.OLS(c.h,sm.add_constant(c.y)).fit(); print('cross-section ln h on ln prod',r.params.round(3).tolist())
print('lowest hours 2025',hrs.loc[2025][big.reindex(hrs.columns).fillna(False)].sort_values().head(8).to_dict()); print('highest',hrs.loc[2025].sort_values().tail(6).to_dict())
wp=pop.loc[2025]*0+ (emp.loc[2025]); print('world weekly hours/worker', np.average(hrs.loc[2025].reindex(wp.index).dropna(), weights=wp.reindex(hrs.loc[2025].reindex(wp.index).dropna().index).fillna(0)))
# Convergence
gy=P['ny_gdp_pcap_pp_kd']
for a0,b0 in [(1995,2010),(2004,2019),(2010,2025)]:
    q=pd.DataFrame(dict(g=growth(gy,a0,b0),l=np.log(gy.loc[a0]),ge=P['gov_wgi_ge_est'].reindex(range(1996,2026)).mean(),pv=P['gov_wgi_pv_est'].mean())).dropna(); q=q[big.reindex(q.index).fillna(False)]
    r=sm.OLS(q.g,sm.add_constant(q[['l','ge','pv']])).fit(); r0=sm.OLS(q.g,sm.add_constant(q[['l']])).fit(); print('conv',a0,b0,len(q),'uncond',r0.params.round(2).tolist(),'cond',r.params.round(2).tolist(),'R2',round(r.rsquared,2),'sd resid',round(r.resid.std(),2),'q75,q90 growth of poor half',q[q.l<q.l.median()].g.quantile([.5,.75,.9]).round(2).tolist())
