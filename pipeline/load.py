"""Load every raw series into one tidy panel: panel[code] = DataFrame(index=year, columns=iso3)."""
import pandas as pd, numpy as np, os, glob
D='/tmp/d'
ent=pd.read_csv(f'{D}/wdi_country.csv',dtype=str)
ent=ent[ent['iso3166_1_alpha3'].notna()]
g2iso=dict(zip(ent.country,ent.iso3166_1_alpha3.str.upper()))
num2iso={int(float(n)):i.upper() for n,i in zip(ent.iso3166_1_numeric,ent.iso3166_1_alpha3) if isinstance(n,str) and n.replace('.','').isdigit()}
name=dict(zip(ent.iso3166_1_alpha3.str.upper(),ent.name if False else ent['name']))
region=dict(zip(ent.iso3166_1_alpha3.str.upper(),ent.world_6region))
income=dict(zip(ent.iso3166_1_alpha3.str.upper(),ent.income_groups))
def wide(df,c,t,v,cmap):
    df=df.copy(); df['i']=df[c].map(cmap); df=df[df.i.notna()]
    return df.pivot_table(index=t,columns='i',values=v,aggfunc='last')
P={}
for f in glob.glob(f'{D}/wdi/*.csv'):
    k=os.path.basename(f)[:-4]; d=pd.read_csv(f); P[k]=wide(d,d.columns[0],d.columns[1],d.columns[2],g2iso)
for k in ['hapiscore_whr','corruption_perception_index_cpi','demox_eiu','mincpcap_cppp','pop','gdp_pcap']:
    d=pd.read_csv(f'{D}/ft/{k}.csv'); P['ft_'+k]=wide(d,d.columns[0],d.columns[1],d.columns[2],g2iso)
iu={i.lower():i for i in name}
for k in ['how_2emp_sex_nb','how_2tdp_sex_rt']:
    d=pd.read_csv(f'{D}/ilo/{k}.csv'); d=d[d.sex=='sex_t']; P[k]=wide(d,'ref_area','time',k,iu)
    if k.startswith('how_2emp'):
        d=pd.read_csv(f'{D}/ilo/{k}.csv')
        for s in 'mf': P['how_'+s]=wide(d[d.sex=='sex_'+s],'ref_area','time',k,iu)
d=pd.read_csv(f'{D}/ilo/lap_2gdp_noc_rt.csv'); P['labsh']=wide(d,'ref_area','time','lap_2gdp_noc_rt',iu)
for k,v in {'pop':'population','tdr':'total_dependency_ratio1564','lexf':'lexfemale','lexm':'lexmale'}.items():
    d=pd.read_csv(f'{D}/pop/{k}.csv'); P['wpp_'+k]=wide(d,'country_area','time',v,num2iso)
OW='/tmp/d/x/owid/datasets/'
pwt=pd.read_csv(glob.glob(OW+'Penn World Table version 10.0/*.csv')[0])
nm={v:k for k,v in name.items()}
nm.update({'Czechia':'CZE','Russia':'RUS','South Korea':'KOR','Vietnam':'VNM','Cote d\'Ivoire':'CIV','Democratic Republic of Congo':'COD','Congo':'COG','Laos':'LAO','Kyrgyzstan':'KGZ','Slovakia':'SVK','Turkey':'TUR','North Macedonia':'MKD','Eswatini':'SWZ','Cape Verde':'CPV','Hong Kong':'HKG','Macao':'MAC','Taiwan':'TWN','United States':'USA','United Kingdom':'GBR','Iran':'IRN','Syria':'SYR','Tanzania':'TZA','Gambia':'GMB','Bahamas':'BHS','Venezuela':'VEN','Bolivia':'BOL','Moldova':'MDA'})
pwt['i']=pwt.Entity.map(nm)
PWT={'avh':'Annual working hours per worker'}
P['pwt_avh']=pwt.dropna(subset=['i']).pivot_table(index='Year',columns='i',values='Annual working hours per worker')
def last(k,to=2100,frm=0):
    s=P[k]; s=s[(s.index<=to)&(s.index>=frm)]; return s.ffill().iloc[-1] if len(s) else pd.Series(dtype=float)
def lastyear(k):
    s=P[k]; return s.apply(lambda c:c.last_valid_index())
