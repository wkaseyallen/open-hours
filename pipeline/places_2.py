"""Step 2 of 2: every US county with its own numbers (American Community Survey 2015-2019 and 2013-2017), and where homes are -> data/places.json, data/us.topo.json, data/world.lines.json.
One US light stands for about 1,000 homes; one light elsewhere for about 55,000 people."""
import json, base64, numpy as np, pandas as pd, pyreadr, os, glob, cv2, sys
from shapely.geometry import shape, Point, box
from shapely.prepared import prep
from shapely import make_valid
from shapely.strtree import STRtree
import country_converter as cc, logging; logging.disable(50)
P='/tmp/places/'; D='/tmp/d/'; O=os.path.dirname(os.path.abspath(__file__))+'/../data/'; rng=np.random.default_rng(2027)
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def fix(p):                                                       # a few tiny islands are drawn as flat slivers: repair them
    if p.is_valid and p.area>0: return p
    q=p.buffer(0)
    if q.area>.2*abs(p.area) and q.area>0: return q
    return p.convex_hull.buffer(.002)
g=json.load(open(P+'counties.geojson'))['features']; poly={f['id']:fix(shape(f['geometry'])) for f in g}
d=pyreadr.read_r(D+'usdata/data/county_complete.rda')['county_complete']; d.index=['%05d'%x for x in d.fips]; a=pd.read_csv(D+'acs2017_all.csv'); a.index=['%05d'%x for x in a.CountyId]
ids=sorted(d.index); ST=[s[0] for s in json.load(open(O+'states.json'))]; ab=dict(zip(['Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','District of Columbia','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming'],'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split()))
def col(*names):                                                  # first source that has a figure, then the state's middle value
    x=pd.Series(np.nan,index=ids,dtype=float)
    for n in names: s=(d[n] if n in d else a[n]).reindex(ids).astype(float); x=x.fillna(s)
    return x.fillna(x.groupby([i[:2] for i in ids]).transform('median')).fillna(x.median())
F=dict(pop=(col('pop_2019','pop2017'),0),hh=(col('households_2019','households_2017'),0),med=(col('median_household_income_2019','median_household_income_2017'),0),mean=(col('mean_household_income_2019'),0),size=(col('persons_per_household_2019','persons_per_household_2017'),2),
  pov=(col('poverty_2019','poverty_2017'),1),un=(col('unemployment_rate_2019','unemployment_rate_2017'),1),com=(col('mean_work_travel_2019','mean_work_travel_2017','MeanCommute'),1),old=(col('age_over_65_2019','age_over_65_2017'),1),kid=(100-col('age_over_18_2019'),1),
  ba=(col('bachelors_2019','bachelors_2017'),1),unins=(col('uninsured_2019','uninsured_2017'),1),web=(col('household_has_broadband_2019','broadband_2017'),1),own=(col('homeownership_2010'),1),val=(col('median_val_owner_occupied_2010'),0),
  emp=(100*col('Employed')/col('TotalPop'),1),j0=(col('Professional'),1),j1=(col('Service'),1),j2=(col('Office'),1),j3=(col('Construction'),1),j4=(col('Production'),1),self=(col('SelfEmployed'),1),wfh=(col('WorkAtHome'),1))
F['un']=(F['un'][0].clip(0,40),1); cen=[poly[i].representative_point() for i in ids]
C=dict(id=ids,n=[str(d.loc[i,'name']) for i in ids],st=[ab[str(d.loc[i,'state'])] for i in ids],lon=[round(p.x,3) for p in cen],lat=[round(p.y,3) for p in cen]); C.update({k:[round(float(x),r) if r else int(round(x)) for x in v] for k,(v,r) in F.items()})
tree=STRtree([poly[i] for i in ids]); 
def county(lon,lat):
    p=Point(lon,lat); k=[j for j in tree.query(p) if poly[ids[j]].contains(p)]; return int(k[0]) if k else int(tree.nearest(p))
towns=json.load(open(P+'towns.json')); zips=json.load(open(P+'zips.json'))
us=[t for t in towns if t[1]=='US']; uc=[county(t[4],t[5]) for t in us]; zc=[county(z[3],z[4]) for z in zips if z[2] in set(C['st'])]; zips=[z for z in zips if z[2] in set(C['st'])]; print('US towns',len(us),'ZIPs',len(zips))
spots=[[] for _ in ids]
for t,c in zip(us,uc): spots[c].append((t[4],t[5],float(t[3])))
for z,c in zip(zips,zc): rest=max(0,C['pop'][c]-sum(s[2] for s in spots[c] if s[2]>600)); spots[c].append((z[3],z[4],-1.))
hh=np.array(C['hh'],float); n=np.floor(hh/1000+rng.random(len(hh))).astype(int).clip(1); X=[]
for c in range(len(ids)):
    s=spots[c] or [(C['lon'][c],C['lat'][c],C['pop'][c])]; big=np.array([max(0,q[2]) for q in s]); z=np.array([q[2]<0 for q in s]); rest=max(.12*C['pop'][c],C['pop'][c]-big.sum()); w=big+(rest/z.sum() if z.sum() else 0)*z; w=w/w.sum() if w.sum()>0 else np.ones(len(s))/len(s); pp=prep(poly[ids[c]])
    for k in rng.choice(len(s),n[c],p=w):
        lon,lat,m=s[k]; r=(.0125*np.sqrt(m) if m>0 else 7.)/111
        for t in range(12):
            dx,dy=rng.normal(0,.62,2)*r*(1-.05*t); q=(lon+dx/np.cos(np.radians(lat)),lat+dy)
            if pp.contains(Point(q)): break
        else: q=(lon,lat)
        X.append(q)
X=np.array(X); print('US lights',len(X),'homes each',hh.sum()/len(X))
qlon=lambda v:np.round((v+180)/360*65535).astype(np.uint16); qlat=lambda v:np.round((v+90)/180*65535).astype(np.uint16)
# ---- the rest of the world
core=[c['id'] for c in json.load(open(O+'core2025.json'))]; pop0={c['id']:c['pop'][0] for c in json.load(open(O+'core2025.json'))}
a2=sorted({t[1] for t in towns}); m3=dict(zip(a2,cc.convert(a2,to='ISO3'))); m3['XK']='XKX'
A=cv2.resize(cv2.imread(D+'fe/src/assets/Albedo.jpg'),(8192,4096)).astype(float); H=cv2.resize(cv2.imread(D+'gebco.png',0),(8192,4096),interpolation=cv2.INTER_AREA); sea=(H<1)&(A[...,0]>A[...,2]*1.05)
W=np.array([[t[4],t[5],t[3]] for t in towns],float); I=np.array([core.index(m3[t[1]]) if m3[t[1]] in core else 255 for t in towns]); tot=np.bincount(np.where(I==255,200,I),W[:,2],256); need=np.zeros(256); 
for k,i in enumerate(core): need[k]=pop0[i]*1e6
need[200]=tot[200]; per=55000; lights=[]
wt=W[:,2]*np.array([need[200 if i==255 else i]/max(1,tot[200 if i==255 else i]) for i in I]); cnt=np.floor(wt/per+rng.random(len(wt))).astype(int)
for k in np.nonzero(cnt)[0]:
    lon,lat,m=W[k]; r=.0135*np.sqrt(m*max(1,min(6,wt[k]/m)))/111
    for _ in range(cnt[k]):
        for t in range(10):
            dx,dy=rng.normal(0,.7,2)*r; q=(((lon+dx/max(.2,np.cos(np.radians(lat))))+540)%360-180,lat+dy)
            if not sea[min(4095,int((90-q[1])/180*4096)),min(8191,int((q[0]+180)/360*8192))]: break
        else: q=(lon,lat)
        lights.append((q[0],q[1],I[k]))
lights.sort(key=lambda q:q[2]); G=np.array(lights); print('world lights',len(G),'without data',int((G[:,2]==255).sum()))
# ---- names people can type: every US town and every town of 20,000 or more elsewhere, and US ZIP codes
nm=sorted([(t[0],core.index(m3[t[1]]),t[4],t[5],t[3],None) for t in towns if t[1]!='US' and t[3]>=20000 and m3[t[1]] in core]+[(t[0],core.index('USA'),t[4],t[5],t[3],c) for t,c in zip(us,uc)],key=lambda t:-t[4])
Z=sorted((int(z[0]),c) for z,c in zip(zips,zc)); zz=np.array([z[0] for z in Z]); gap=np.diff(np.r_[0,zz]); assert gap.max()<65536
out=dict(source='US Census ACS 2015-2019 through the usdata R package, ACS 2013-2017, GeoNames (CC BY 4.0), US Census shapes',c=C,
  us=dict(n=n.tolist(),lon=b64(qlon(X[:,0])),lat=b64(qlat(X[:,1]))),world=dict(per=per,n=np.bincount(G[:,2].astype(int),minlength=256).tolist(),lon=b64(qlon(G[:,0])),lat=b64(qlat(G[:,1]))),
  towns=dict(name='|'.join(t[0].replace('|',' ') for t in nm),c=b64(np.array([t[1] for t in nm],np.uint8)),lon=b64(qlon(np.array([t[2] for t in nm]))),lat=b64(qlat(np.array([t[3] for t in nm]))),pop=b64(np.array([min(65535,round(t[4]/1000)) for t in nm],np.uint16)),cty=b64(np.array([65535 if t[5] is None else t[5] for t in nm],np.uint16))),
  zips=dict(gap=b64(gap.astype(np.uint16)),c=b64(np.array([z[1] for z in Z],np.uint16))))
json.dump(out,open(O+'places.json','w'),separators=(',',':'),ensure_ascii=False); print('places.json KB',os.path.getsize(O+'places.json')//1024,{k:len(json.dumps(v))//1024 for k,v in out.items()},'names',len(nm))
os.system(f'cp {P}us.topo.json {O}; cp {P}world.lines.json {O}')
