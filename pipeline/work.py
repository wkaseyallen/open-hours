"""Every job in the United States: who does it, what it is made of, which service it keeps open -> data/work.json
Then the longest series of working hours there is, and what it says about our own rule -> data/hours.json

Run: python pipeline/work.py [jobs|back|hours]      SRC and GPT below say where the source files lie.

Sources (all fetched from public GitHub copies, see docs/WORK.md for the addresses):
  nat_emp_matrix.xlsx   BLS Employment Projections 2024-34: people, pay, schooling, openings, exits, moves for 832 jobs
  nat4d_M2022_dl.xlsx   BLS OEWS May 2022: jobs by industry (247 industries). This is the industry by occupation matrix
  cpsaat11b.xlsx        BLS CPS 2024: age by job
  onet/*.txt            O*NET 30.1 (US Department of Labor, CC BY 4.0): work activities, work week, other names for jobs
  full_labelset.tsv, occ_level.csv   Eloundou, Manning, Mishkin and Rock (2023): how far software can help with each task
  BEA_BLS_industry_lp.csv            BEA/BLS output per hour for 63 industries, 1987 to 2020
  nces322.csv           NCES Digest table 322.10: bachelor's degrees by field, 1971 to 2022 (how fast training has ever grown)
  mil.csv               World Bank: armed forces personnel
  pop/usa.csv           UN World Population Prospects 2024, people by age, medium path
Typed in from BLS tables cpsaat21 and cpsaat23 (2025 averages): weekly hours by industry and by job group."""
import sys, re, json, os, math, difflib, collections, warnings
import numpy as np, pandas as pd
warnings.filterwarnings('ignore')
SRC, GPT, OUT = '/root/d/w4/src/', '/root/d/GPTs-are-GPTs/data/', os.path.dirname(os.path.abspath(__file__)) + '/../data/'


def sheet(f, s=0, head=0):
    from python_calamine import CalamineWorkbook as W
    w = W.from_path(f); r = w.get_sheet_by_name(s if s else w.sheet_names[0]).to_python()
    return pd.DataFrame(r[head + 1:], columns=[str(x) for x in r[head]])


# ---- The services. need: what moves the wish for it. el: how it grows with income. lift: extra at full setting of a dial (our judgement, docs/WORK.md) ----
SV = [  # id, name, vital, need, income elasticity, {dial: extra}
    ('hosp', 'Hospitals', 1, 'health', .6, {'health': .05}),
    ('doct', 'Doctors, dentists and pharmacies', 1, 'health', .6, {'health': .08}),
    ('care', 'Care for old and disabled people', 1, 'care', .5, {'services': .25}),
    ('child', 'Childcare', 1, 'small', .5, {'services': .60}),
    ('school', 'Schools', 1, 'pupils', .3, {'services': .10}),
    ('uni', 'Universities and training', 0, 'student', .6, {'community': .10, 'science': .10}),
    ('farm', 'Growing food', 1, 'all', .1, {}),
    ('food', 'Making food', 1, 'all', .2, {}),
    ('shopf', 'Food shops and superstores', 1, 'all', .2, {}),
    ('rest', 'Restaurants and hotels', 0, 'all', 1.2, {}),
    ('truck', 'Trucks, trains, planes and post', 1, 'all', .9, {'local': -.08}),
    ('power', 'Power and fuel', 1, 'all', .5, {'clean': .15}),
    ('water', 'Water and waste', 1, 'all', .3, {}),
    ('build', 'Building and roads', 1, 'all', 1, {'homes': .20, 'clean': .10}),
    ('make', 'Making things', 1, 'all', 1, {'bots': .06, 'clean': .05, 'local': .10}),
    ('safe', 'Police, fire and courts', 1, 'all', .4, {}),
    ('army', 'Army', 1, 'all', .2, {}),
    ('gov', 'Government offices', 0, 'all', .4, {}),
    ('bank', 'Banks and insurance', 0, 'all', 1, {}),
    ('soft', 'Software, phones and internet', 1, 'all', 1.2, {'science': .05}),
    ('sci', 'Science and engineering', 0, 'all', 1.1, {'science': .60, 'clean': .10}),
    ('art', 'Media, arts and sport', 0, 'all', 1.3, {'community': .15}),
    ('shopo', 'Other shops and wholesale', 0, 'all', 1, {}),
    ('clean', 'Cleaning, gardens and guards', 0, 'all', .8, {}),
    ('fix', 'Repairs, hair and laundry', 0, 'all', .9, {}),
    ('office', 'Offices: law, accounts, advice', 0, 'all', 1.1, {'markets': -.05}),
    ('rent', 'Homes and rentals', 0, 'all', .8, {'homes': .05}),
    ('club', 'Clubs, churches and charities', 0, 'all', .8, {'community': .40}),
]
IX = {s[0]: i for i, s in enumerate(SV)}
PRICED = lambda s: int(s[3] == 'all' and s[0] not in ('farm', 'food', 'water', 'safe', 'army', 'gov'))            # do people buy more when it gets cheaper? Not of what they need anyway


def service(n):  # NAICS (4 digits, or the OEWS groups like 4240A1) -> service. Rules by hand.
    n = str(n)
    if n[:3] == '622': return 'hosp'
    if n[:4] in ('6211', '6212', '6213', '6214', '6215', '6219', '4561'): return 'doct'
    if n[:4] in ('6216', '6241', '6243') or n[:3] == '623': return 'care'
    if n[:4] == '6244': return 'child'
    if n[:4] == '6111': return 'school'
    if n[:3] == '611': return 'uni'
    if n[:2] == '11': return 'farm'
    if n[:3] in ('311', '312'): return 'food'
    if n[:4] in ('4450', '4453', '4550', '4245') or n[:6] in ('4450A1',): return 'shopf'
    if n[:2] == '72': return 'rest'
    if n[:3] == '486' or n[:4] in ('2111', '2121', '2131', '2211', '2212', '3241', '4571', '4572'): return 'power'
    if n[:4] == '2213' or n[:3] == '562': return 'water'
    if n[:2] in ('48', '49'): return 'truck'
    if n[:2] == '23': return 'build'
    if n[:2] in ('31', '32', '33', '21'): return 'make'
    if n[:2] == '52': return 'bank'
    if n[:4] in ('5132', '5170', '5182', '5192', '5415'): return 'soft'
    if n[:4] in ('5413', '5417'): return 'sci'
    if n[:2] == '51' or n[:2] == '71': return 'art'
    if n[:2] in ('42', '44', '45'): return 'shopo'
    if n[:4] in ('5616', '5617'): return 'clean'
    if n[:3] in ('811', '812'): return 'fix'
    if n[:3] == '813' or n[:4] == '6242': return 'club'
    if n[:2] == '53': return 'rent'
    if n[:2] in ('54', '55', '56'): return 'office'
    raise ValueError(n)


def gov(o):  # people who work for the government outside schools and hospitals, by what they do
    if o[:2] == '33' or o[:2] == '23' or o in ('21-1092', '43-4031', '43-5031', '29-2042', '29-2043', '19-4092'): return 'safe'
    if o[:2] in ('29', '31'): return 'hosp'
    if o[:2] == '47' or o in ('53-7051', '49-3042', '53-7011'): return 'build'
    if o in ('51-8031', '53-7081', '53-7072', '51-8099'): return 'water'
    if o in ('51-8013', '49-9051', '51-8012', '51-8011', '51-8021'): return 'power'
    if o[:4] in ('53-3', '53-2', '53-4', '53-5', '43-5') and o != '43-5061' and o != '43-5071': return 'truck'
    if o[:4] == '25-4' or o[:2] == '39' or o[:2] == '27': return 'art'
    if o[:2] == '25': return 'school'
    if o[:2] == '19': return 'sci'
    if o[:4] == '45-4': return 'farm'
    return 'gov'


def bea(n):  # NAICS -> BEA/BLS industry of the output per hour series
    n = str(n)
    M = {'1121': '111CA', '1133': '113FF', '1151': '113FF', '1152': '113FF', '2111': '211', '2131': '213', '3110': '311FT', '3120': '311FT', '3210': '321', '3270': '327', '3310': '331', '3320': '332', '3330': '333', '3340': '334', '3350': '335',
         '3370': '337', '3390': '339', '3220': '322', '3230': '323', '3240': '324', '3250': '325', '3260': '326', '4840': '484', '4810': '481', '4820': '482', '4830': '483', '4850': '485', '4860': '486', '4930': '493', '5310': '531', '5320': '532RL', '5330': '532RL', '5240': '524', '5230': '523', '5250': '525', '5620': '562', '6240': '624', '7210': '721', '7220': '722', '7130': '713'}
    for k in (n[:4], n[:3] + '0'):
        if k in M: return M[k]
    p3, p2 = n[:3], n[:2]
    if p2 == '21': return '212'
    if p2 == '22': return '22'
    if p2 == '23': return '23'
    if p3 in ('313', '314'): return '313TT'
    if p3 in ('315', '316'): return '315AL'
    if p3 == '336': return '3361MV' if n[:4] in ('3361', '3362', '3363') else '3364OT'
    if p2 == '42': return '42'
    if p2 in ('44', '45'): return '44RT'
    if n[:4] == '4911': return 'GF'
    if p2 in ('48', '49'): return '487OS'
    if p3 == '512': return '512'
    if n[:4] in ('5131', '5132'): return '511'
    if p3 in ('516', '517'): return '513'
    if p2 == '51': return '514'
    if p2 == '52': return '521CI'
    if n[:4] == '5411': return '5411'
    if n[:4] == '5415': return '5415'
    if p2 == '54': return '5412OP'
    if p2 == '55': return '55'
    if p2 == '56': return '561'
    if p2 == '61': return '61'
    if n[:4] in ('6216',) or p3 in ('622', '623'): return '622HO'
    if p3 == '621': return '621'
    if p2 == '71': return '711AS'
    if p2 == '81': return '81'
    if n[:4] == '9991': return 'GF'
    if p2 == '99': return 'GSL'
    raise ValueError(n)


# ---- Weekly hours, all people at work, 2025 averages: BLS CPS tables 23 (job groups) and 21 (industries) ----
H_JOB = {'11': 41.2, '13': 41.2, '15': 38.3, '17': 38.3, '19': 38.3, '21': 38.3, '23': 38.3, '25': 38.3, '27': 38.3, '29': 38.3, '31': 34.5, '33': 34.5, '35': 34.5, '37': 34.5, '39': 34.5, '41': 37.0, '43': 36.9, '45': 40.3, '47': 39.9, '49': 41.3, '51': 40.3, '53': 38.7}
H_IND = {'farm': 40.3, 'power': 43, 'water': 40.7, 'build': 40.5, 'make': 41.4, 'food': 41.1, 'shopf': 36.9, 'shopo': 36.9, 'truck': 40.7, 'soft': 39.5, 'art': 36, 'bank': 40.2, 'rent': 40.2, 'office': 39.6, 'sci': 39.6, 'clean': 38, 'hosp': 37.5, 'doct': 37.5, 'care': 37.5, 'child': 37.5, 'school': 37.5, 'uni': 37.5, 'rest': 32.8, 'fix': 36.9, 'club': 36.9, 'gov': 40.6, 'safe': 40.6, 'army': 40.6}
H_ALL = 38.3

# ---- What a job is made of. Three counts. Activities: 41 O*NET work activities (importance x level, squared). Tasks: about 19,000 tasks (first verb and what it acts on). Time: hands busy and on the feet ----
G_BODY = ['4.A.3.a.1', '4.A.3.a.2', '4.A.3.a.3', '4.A.3.a.4', '4.A.3.b.4', '4.A.3.b.5', '4.A.1.b.2']                       # moving, handling, machines, vehicles, repair, inspecting equipment
G_FOLK = ['4.A.4.a.4', '4.A.4.a.5', '4.A.4.a.6', '4.A.4.a.7', '4.A.4.a.8', '4.A.4.b.2', '4.A.4.b.3', '4.A.4.b.4', '4.A.4.b.5', '4.A.2.a.1']   # relationships, caring, persuading, settling, serving the public, teams, teaching, leading, coaching, judging
V_BODY = set('''inspect operate clean install remove cut adjust repair position assemble make serve place start drive load attach move mix turn act fill transport lay disassemble replace fabricate connect trim mark weigh align open wash deliver construct distribute signal mount fit insert secure calibrate tend stock lift spray dig shape smooth drill carry add cover dismantle stop reassemble fasten thread feed activate grind press erect lubricate pull store splice manipulate dress pack spread pour unload paint weld seal climb push bolt brush wrap separate scrape sweep pick dump lower dispose package sew rotate sharpen roll service hang polish handle harvest massage dust sprinkle hammer stack modify measure set test take hold patrol collect treat retrieve break return string stamp crimp bend sand saw plant prune mow shovel spread rake bake cook fry slice peel chop garnish wipe mop vacuum scrub empty bandage draw transfer keep immerse raise finish control clear exercise restrain transmit guide'''.split())
V_FOLK = set('''supervise confer participate collaborate advise train assist instruct consult attend teach communicate explain answer meet interview contact inform negotiate present respond discuss counsel sell notify demonstrate educate greet recruit enforce represent hire lead listen help encourage accompany solicit talk address escort speak mentor advocate mediate support persuade testify oversee direct coordinate refer visit care guide observe motivate comfort reassure warn question host entertain perform_ sing dance act_ coach welcome seat promote preside judge arbitrate engage'''.split())
C_FOLK = re.compile(r'\b(patient|client|student|child|children|customer|famil|parent|resident|guest|passenger|public|employee|staff|worker|visitor|victim|inmate|member|audience|people|person|individual|infant|elder|subordinate|personnel|participant|athlete|communit)', re.I)
C_BODY = re.compile(r'\b(equipment|machin|material|tool|vehicle|food|meal|area|surface|floor|part|parts|component|engine|product|specimen|sample|instrument|wire|pipe|building|room|kitchen|bed|garment|hair|skin|animal|crop|plant|suppl|medication|injection|treatment|ingredient|bathe|bath|cloth|furniture|truck|aircraft|valve|pump|tank|weld|wood|metal|concrete|paint|traffic|surger|wound|specimens|fire|weapon|cargo|freight|luggage|mail|package|tables?|dishes|beverage)', re.I)
C_WORD = re.compile(r'\b(record|report|data|budget|document|plan|plans|information|schedule|file|files|log|form|forms|statement|invoice|account|software|program|code|computer|analys|research|stud|contract|proposal|estimat|calculat|correspondence|specification|drawing|manual|budgets|payment|statistic|model|design|policies|polic|procedure|standard)', re.I)


def kind(task):
    s = task.strip(); v = re.match(r"[a-z\-]+", s.lower()); v = v.group(0) if v else ''; head = ' '.join(s.split()[:12])
    if v in V_FOLK: return 'p' if v not in ('direct', 'coordinate', 'oversee', 'present', 'observe', 'support', 'participate', 'attend', 'consult', 'represent') or C_FOLK.search(head) else 't'
    if v in V_BODY: return 't' if C_WORD.search(' '.join(s.split()[:5])) and not C_BODY.search(' '.join(s.split()[:5])) else 'b'
    f, b, w = (len(r.findall(head)) for r in (C_FOLK, C_BODY, C_WORD))
    if v in ('prepare', 'maintain', 'perform', 'provide', 'conduct', 'monitor', 'check', 'examine', 'administer', 'apply', 'use', 'select', 'organize', 'arrange', 'manage', 'receive', 'obtain', 'issue', 'produce', 'work', 'follow', 'sort', 'locate', 'identify', 'record', 'assess', 'evaluate', 'order', 'initiate', 'diagnose', 'prescribe', 'process', 'assign', 'complete', 'implement', 'cook', 'create'):
        if v in ('provide', 'assess', 'administer', 'conduct') and f and f >= b: return 'p'
        if w > max(b, f): return 't'
        if b > max(w, f) and v not in ('evaluate', 'identify', 'assess', 'order', 'diagnose', 'prescribe', 'record'): return 'b'
        if f > max(w, b) and v in ('provide', 'monitor', 'assign', 'maintain', 'work', 'manage', 'examine', 'perform'): return 'p'
        return 't'
    return 't'


SHOT = {'': 0, 'None': 0, 'Short-term on-the-job training': .1, 'Moderate-term on-the-job training': .5, 'Long-term on-the-job training': 2, 'Apprenticeship': 4, 'Internship/residency': 1}
EDU = {'No formal educational credential': 0, 'High school diploma or equivalent': 0, 'Some college, no degree': 1, 'Postsecondary nondegree award': 1, "Associate's degree": 2, "Bachelor's degree": 4, "Master's degree": 6, 'Doctoral or professional degree': 8}
LEAD = {'No formal educational credential': 0, 'High school diploma or equivalent': 0, 'Some college, no degree': 1, 'Postsecondary nondegree award': 1, "Associate's degree": 2, "Bachelor's degree": 4, "Master's degree": 2, 'Doctoral or professional degree': 4}   # years from one more place to one more trained person: the last school only, because its students already have the one before
EDN = ['No diploma needed', 'High school', 'Some college', 'A year of training', "Two-year degree", "Four-year degree", "Master's degree", 'Doctorate or professional degree']


def jobs():
    d = sheet(SRC + 'nat_emp_matrix.xlsx', 'Table 1.2', 1); c = d.columns; d = d[d[c[2]] == 'Line item']
    J = pd.DataFrame(dict(T=d[c[0]].str.strip(), o=d[c[1]], n=d[c[3]].astype(float), n34=d[c[4]].astype(float), self=pd.to_numeric(d[c[9]], errors='coerce'), open=d[c[10]].astype(float), pay=pd.to_numeric(d[c[11]], errors='coerce'), ed=d[c[12]], xp=d[c[13]], ojt=d[c[14]]))
    J.loc[J.pay.isna(), 'pay'] = 239200                                                                                     # BLS prints ">=239,200" for the best paid
    q = sheet(SRC + 'nat_emp_matrix.xlsx', 'Table 1.10', 1); c = q.columns; q = q[q[c[2]] == 'Line item'].set_index(c[1])
    J['exit'] = J.o.map(q[c[7]]).astype(float); J['leave'] = J.o.map(q[c[8]]).astype(float); J = J.set_index('o')
    print('jobs', len(J), 'people', round(J.n.sum() / 1e3, 2), 'million')

    # -- the industry by occupation matrix
    m = sheet(SRC + 'oes/nat4d_M2022_dl.xlsx'); m['e'] = pd.to_numeric(m.TOT_EMP, errors='coerce'); lvl = m[m.O_GROUP == 'detailed'].dropna(subset=['e'])
    lvl = lvl[['NAICS', 'OCC_CODE', 'e']].astype({'NAICS': str}); print('matrix cells', len(lvl), 'covering', round(lvl.e.sum() / 1e6, 1), 'million jobs in', lvl.NAICS.nunique(), 'industries')
    temp = lvl[lvl.NAICS.str[:4] == '5613']; rest = lvl[lvl.NAICS.str[:4] != '5613'].copy()                                  # people sent out by agencies work in all the other industries
    rest['s'] = [gov(o) if n[:3] == '999' else service(n) for n, o in zip(rest.NAICS, rest.OCC_CODE)]
    X = rest.pivot_table(index='OCC_CODE', columns='s', values='e', aggfunc='sum').fillna(0); X = X.reindex(columns=[s[0] for s in SV]).fillna(0)
    hand = {'11-9013': 'farm', '45-3031': 'farm', '45-1011': 'farm', '45-2021': 'farm', '45-2091': 'farm', '45-2092': 'farm', '45-2093': 'farm', '45-2099': 'farm', '29-1024': 'doct', '37-3011': 'clean', '39-9011': None}
    W = pd.DataFrame(0., index=J.index, columns=X.columns); miss = []
    for o in J.index:
        if hand.get(o): W.loc[o, hand[o]] = 1; continue
        if o in X.index and X.loc[o].sum() > 0: W.loc[o] = X.loc[o] / X.loc[o].sum()
        else: miss.append(o)
    maj = X.groupby(X.index.str[:4]).sum(); maj = maj.div(maj.sum(1), axis=0)
    for o in miss: W.loc[o] = maj.loc[o[:4]] if o[:4] in maj.index else W.loc[o[:2] + '-0000'] if o[:2] + '-0000' in W.index else 0
    print('no industry data, taken from the nearest group:', [(o, J['T'][o]) for o in miss]); assert (abs(W.sum(1) - 1) < 1e-6).all()
    # pieces under 3% of a job are folded into its largest service
    for o in W.index:
        r = W.loc[o].copy(); r[r < .03] = 0; W.loc[o] = r / r.sum()

    # -- output per hour of each service so far, 1987 to 2019
    lp = pd.read_csv(GPT + 'BEA_BLS_industry_lp.csv', encoding='utf-8-sig'); lp = lp.set_index(lp.columns[1]); g = (np.log(lp['2019'].astype(float)) - np.log(lp['1987'].astype(float))) / 32 * 100
    rest['g'] = [g[bea(n)] for n in rest.NAICS]; G = rest.groupby('s').apply(lambda q: np.average(q.g, weights=q.e)); G['farm'] = g['111CA']; G['army'] = g['GF']

    # -- what the job is made of
    onet = pd.read_csv(SRC + 'onet/Work Activities.txt', sep='\t'); onet['v'] = pd.to_numeric(onet['Data Value'], errors='coerce'); onet['o'] = onet['O*NET-SOC Code'].str[:7]
    a = onet.pivot_table(index=['o', 'Element ID'], columns='Scale ID', values='v').reset_index(); a['w'] = (((a.IM - 1) / 4) * (a.LV / 7)) ** 2
    a['k'] = np.where(a['Element ID'].isin(G_BODY), 'b', np.where(a['Element ID'].isin(G_FOLK), 'p', 't')); A = a.pivot_table(index='o', columns='k', values='w', aggfunc='mean').fillna(0); A = A.div(A.sum(1), axis=0)
    t = pd.read_csv(GPT + 'full_labelset.tsv', sep='\t'); t['o'] = t['O*NET-SOC Code'].str[:7]; t['k'] = t.Task.map(kind); cw = pd.read_csv(GPT + 'full_onet_data.tsv', sep='\t').coreweight; t['w'] = cw.values if len(cw) == len(t) else 1
    B = t.pivot_table(index='o', columns='k', values='w', aggfunc='sum').fillna(0); B = B.div(B.sum(1), axis=0); print('tasks by kind', t.k.value_counts(normalize=True).round(3).to_dict())
    both = A.index.intersection(B.index); print('the two counts agree: r =', {k: round(np.corrcoef(A.loc[both, k], B.loc[both, k])[0, 1], 2) for k in 'btp'}, 'jobs', len(both))
    M = (A.reindex(A.index.union(B.index)).fillna(B) + B.reindex(A.index.union(B.index)).fillna(A)) / 2
    x = pd.read_csv(GPT + 'occ_level.csv'); x['o'] = x['O*NET-SOC Code'].str[:7]; x = x.groupby('o')[['human_rating_beta', 'dv_rating_beta', 'human_rating_gamma', 'dv_rating_gamma']].mean(); M = M.join(pd.DataFrame(dict(ai=(x.human_rating_beta + x.dv_rating_beta) / 2, ai2=(x.human_rating_gamma + x.dv_rating_gamma) / 2)), how='outer')
    # the third count: time. Share of the day with busy hands and share on the feet (O*NET work context, answers from never = 0 to continually = 1)
    wc = pd.read_csv(SRC + 'onet/Work Context.txt', sep='\t', low_memory=False); wc['o'] = wc['O*NET-SOC Code'].str[:7]; wc['v'] = pd.to_numeric(wc['Data Value'], errors='coerce')
    q = wc[(wc['Scale ID'] == 'CXP') & wc['Element ID'].isin(['4.C.2.d.1.a', '4.C.2.d.1.g'])].copy(); q['m'] = (pd.to_numeric(q.Category) - 1) / 4 * q.v; q = q.groupby(['o', 'Element ID'])[['m', 'v']].sum(); T = (q.m / q.v).unstack(); T = np.sqrt((1 - T['4.C.2.d.1.a']) * T['4.C.2.d.1.g'])
    M['b0'] = M.b; M['T'] = T; q = M['T'].notna() & M.b.notna(); nb = (M.b + M['T']) / 2; f = (1 - nb) / (M.t + M.p).clip(lower=.01); M.loc[q, 't'] = (M.t * f)[q]; M.loc[q, 'p'] = (M.p * f)[q]; M.loc[q, 'b'] = nb[q]
    # weekly hours of each job against the others in its group, from O*NET (less than 40, 40, more than 40 hours)
    wc = wc[(wc['Element ID'] == '4.C.3.d.8') & (wc['Scale ID'] == 'CT')]; M['wk'] = pd.to_numeric(wc['Data Value'], errors='coerce').groupby(wc.o).mean()

    # O*NET codes -> the 832 jobs of the projections
    nem = sheet(GPT + 'nem-onet-to-soc-crosswalk.xlsx', 'ONET to SOC crosswalk', 4); nem['o'] = nem['O*NET-SOC Code'].str[:7]; pairs = nem[['o', 'NEM Code']].drop_duplicates()
    M = pairs.merge(M, left_on='o', right_index=True, how='left').groupby('NEM Code')[['b', 't', 'p', 'ai', 'ai2', 'wk', 'b0', 'T']].mean().rename(columns={'T': 'tm'}); J = J.join(M); gap = J.b.isna() | J.ai.isna(); print('filled from the group:', int(gap.sum()), 'jobs with', round(J.n[gap].sum() / 1e3, 1), 'million people')
    for k in ('b', 't', 'p', 'ai', 'ai2', 'wk'):
        for w_ in (4, 2): J[k] = J[k].fillna(J.groupby(J.index.str[:w_]).apply(lambda q: np.average(q[k].dropna(), weights=q.n[q[k].notna()]) if q[k].notna().any() else np.nan).reindex(J.index.str[:w_]).set_axis(J.index))
    s = J[['b', 't', 'p']].sum(1)
    for k in 'btp': J[k] /= s

    # -- hours a week
    hi = W @ pd.Series(H_IND).reindex(W.columns); hj = pd.Series([H_JOB[o[:2]] for o in J.index], J.index); J['h'] = hj * hi / H_ALL
    grp = pd.Series(J.index.str[:2], J.index); adj = 1 + .3 * (J.wk - (J.wk * J.n).groupby(grp).transform('sum') / J.n.groupby(grp).transform('sum')); J['h'] *= adj                                       # one step on the O*NET scale is about 11 hours
    for w_ in sorted(set(grp)): q = grp == w_; J.loc[q, 'h'] *= H_JOB[w_] / np.average(J.h[q], weights=J.n[q]) if w_ not in ('31', '33', '35', '37', '39') else 1
    q = grp.isin(['31', '33', '35', '37', '39']); J.loc[q, 'h'] *= 34.5 / np.average(J.h[q], weights=J.n[q]); print('average week', round(np.average(J.h, weights=J.n), 1), 'BLS 38.3')

    # -- age
    ag = sheet(SRC + 'cpsaat11b.xlsx', 0, 4).values.tolist(); nz = lambda s: re.sub(r'[^a-z ]', '', s.lower().replace('/', ' ').replace('all other', '').replace('miscellaneous', '')).split()
    AG = [(set(nz(str(r[0]))), float(r[9]), (float(r[7]) + float(r[8])) / float(r[1])) for r in ag if r[0] and isinstance(r[9], (int, float)) and r[1]]; hit = 0; age = {}
    allg = {'11': 46.4, '13': 43.1, '15': 40.7, '17': 42.2, '19': 40.8, '21': 43.4, '23': 45.8, '25': 43.0, '27': 41.1, '29': 42.0, '31': 41.2, '33': 40.5, '35': 29.8, '37': 44.8, '39': 38.8, '41': 41.0, '43': 42.6, '45': 40.2, '47': 41.1, '49': 41.9, '51': 42.9, '53': 41.6}
    old = {}
    for o in J.index:
        w = set(nz(J['T'][o])) - {'and', 'or', 'of', 'the', 'except'}; best = max(AG, key=lambda r: len(w & r[0]) / max(1, len(w | (r[0] - {'and', 'or', 'of', 'the', 'except'})))); j = len(w & best[0]) / max(1, len(w | (best[0] - {'and', 'or', 'of', 'the', 'except'})))
        if j >= .5: age[o] = best[1]; old[o] = best[2]; hit += 1
        else: age[o] = allg[o[:2]]; old[o] = np.nan
    J['age'] = pd.Series(age); J['old'] = pd.Series(old); print('age found for', hit, 'jobs,', round(J.n[J.old.notna()].sum() / 1e3), 'million people'); J['old'] = J.old.fillna(J.groupby(grp).old.transform('mean')).fillna(.23)

    # -- schooling and training, in years after high school
    J['yr'] = J.ed.map(EDU) + J.ojt.fillna('None').map(SHOT)
    J.loc[(J.ed == 'Doctoral or professional degree') & (J.ojt == 'Internship/residency') & J.index.str.startswith('29-12'), 'yr'] = 12                                                              # doctors: 4 + 4 + about 4 as residents
    J['lead'] = J.ed.map(LEAD) + J.ojt.fillna('None').map(SHOT); J.loc[J.index.str.startswith('29-12') & (J.yr == 12), 'lead'] = 8                                                                    # medical school and residency
    J['edx'] = J.ed.map({k: i for i, k in enumerate(EDU)})
    print(J.groupby('ed').agg(n=('n', 'sum'), yr=('yr', 'mean')).round(1).to_string())

    # -- other names people use
    def names(o, title):
        w = set(nz(title)); out = []
        for x in reported.get(o, []):
            x = re.sub(r'\s*\(.*?\)', '', x).strip(); k = set(nz(x))
            if len(x) > 26 or not k or k <= w or any(x.lower() == y.lower() for y in out): continue
            out.append(x)
            if len(out) == 5: break
        return out
    r = pd.read_csv(SRC + 'onet/Sample of Reported Titles.txt', sep='\t'); r['o'] = r['O*NET-SOC Code'].str[:7]; r = r.merge(pairs, on='o'); r = r.sort_values('Shown in My Next Move', ascending=False, kind='stable'); reported = r.groupby('NEM Code')['Reported Job Title'].apply(list).to_dict()

    # -- people by age, 2025 to 2080
    P = pd.read_csv(SRC + 'pop/usa.csv', header=None, names=['a', 'c', 'y', 'b', 'n']); P = P[(P.y >= 2025) & (P.y <= 2080)].pivot_table(index='y', columns='a', values='n'); z = lambda *k: P[list(k)].sum(1)
    pop = pd.DataFrame({'0-4': z('0_4'), '5-17': z('5_9', '10_14') + .6 * P['15_19'], '18-24': .4 * P['15_19'] + P['20_24'], '25-64': z('25_29', '30_34', '35_39', '40_44', '45_49', '50_54', '55_59', '60_64'), '65-79': z('65_69', '70_74', '75_79'), '80+': z('80_84', '85_89', '90_94', '95_99', '100plus')}).round(0).astype(int)
    print(pop.loc[[2025, 2037, 2047, 2061, 2080]].to_string())

    # -- soldiers are not in the BLS counts. World Bank, armed forces, 2020: 1,395,000. Everything else is the average of police, fire and guards
    q = J[J.index.str[:2] == '33']; av = lambda k: float(np.average(q[k], weights=q.n)); B0, T0 = round(av('b'), 2), round(av('t'), 2)
    army = ['55-0000', 'Soldiers, sailors and air crew', 1395, 0, B0, T0, round(1 - B0 - T0, 2), round(av('ai'), 2), 41.0, 1, .5, .5, round(av('exit'), 1), round(av('leave'), 1), round(1395 * (av('exit') + av('leave')) / 100, 1), int(av('age')), round(av('old'), 2), 0, [IX['army'], 100], 'Soldier|Marine|Sailor|Army|Navy']
    f = lambda v, k=2: float(round(v, k)); O = []
    for o, q in J.iterrows():
        w = W.loc[o]; l = sorted(((v, IX[k]) for k, v in w.items() if v > 0), reverse=True); l = [int(z_) for v, i in l for z_ in (i, round(v * 100))]
        O.append([o, q['T'], f(q.n, 1), int(round(q.pay, -2)), f(q.b), f(q.t), f(1 - round(q.b, 2) - round(q.t, 2)), f(q.ai), f(q.h, 1), int(q.edx), f(q.yr, 1), f(q.lead, 1), f(q.exit, 1), f(q.leave, 1), f(q.open, 1), int(round(q.age)), f(q.old), f((q.n34 / q.n - 1) * 100, 1), l, '|'.join(names(o, q['T']))])
    O.append(army); J['self'] = J.self.fillna(0)
    nc = pd.read_csv(SRC + 'nces322.csv').set_index('Field of study'); cell = lambda k, c: sum(int(str(nc.loc[x, c]).replace(',', '')) for x in k); FIELD = {'all': list(nc.index), '29': ['Health professions and related programs'], '31': ['Health professions and related programs'], '25': ['Education'], '15': ['Computer and information sciences and support services'], '17': ['Engineering', 'Engineering technologies'], '21': ['Public administration and social services', 'Psychology'], '13': ['Business'], '11': ['Business'], '19': ['Biological and biomedical sciences', 'Physical sciences and science technologies'], '27': ['Visual and performing arts', 'Communication, journalism, and related programs'], '23': ['Legal professions and studies']}
    grow = dict(years=[2001, 2022], what="four-year degrees given, NCES table 322.10", f={k: [cell(v, '2000-01'), cell(v, '2021-22')] for k, v in FIELD.items()}); print('degrees', {k: (v, round(((v[1] / v[0]) ** (1 / 21) - 1) * 100, 1)) for k, v in grow['f'].items()})
    out = dict(v=1, made='2026-12-24', k=['code', 'title', 'people (thousand, 2024)', 'pay (median, $ a year, 2024)', 'body', 'think', 'folk', 'software can help', 'hours a week', 'schooling', 'years to learn', 'years from a new place to a trained person', 'leave work, % a year', 'change job, % a year', 'new people a year (thousand)', 'age in the middle', 'share 55 and over', 'BLS change to 2034, %', 'services [service, %]', 'other names'],
               edu=EDN, grow=grow, sv=[[s[0], s[1], s[2], s[3], s[4], s[5], round(float(G[s[0]]), 2), PRICED(s)] for s in SV], age=dict(k=list(pop.columns), v=pop.values.tolist()), o=O,
               src=['BLS Employment Projections 2024-34', 'BLS OEWS May 2022 by industry', 'BLS CPS 2024 and 2025', 'O*NET 30.1 (US Department of Labor, CC BY 4.0)', 'Eloundou and others (2023)', 'BEA and BLS output per hour 1987 to 2019', 'UN World Population Prospects 2024', 'NCES Digest of Education Statistics, table 322.10', 'World Bank, armed forces'])
    json.dump(out, open(OUT + 'work.json', 'w'), separators=(',', ':'), ensure_ascii=False); print('work.json', os.path.getsize(OUT + 'work.json') // 1024, 'KB', len(O), 'jobs')
    w = J.n * J.h; print('bodily by activities and tasks %.3f, by time %.3f' % tuple(np.average(J[k].fillna(J[k].mean()), weights=w) for k in ('b0', 'tm'))); print('all work: body %.3f  think %.3f  with people %.3f   software can help %.3f / %.3f' % tuple(np.average(J[k], weights=w) for k in ('b', 't', 'p', 'ai', 'ai2')))
    big = (W.mul(J.n, axis=0)).sum(); hr = W.mul(w, axis=0); print(pd.DataFrame(dict(people=big.round(0), body=(hr.mul(J.b, axis=0)).sum() / hr.sum(), think=(hr.mul(J.t, axis=0)).sum() / hr.sum(), folk=(hr.mul(J.p, axis=0)).sum() / hr.sum(), g=G.reindex(W.columns))).round(2).to_string())
    J.to_pickle('/tmp/w/J.pkl')


def hours():
    """The longest series of yearly hours per worker, two tests of our own slow rule, and the fastest falls on record -> data/hours.json"""
    import pyreadr
    L = pd.read_csv(SRC + 'hours/dh.csv'); L = L[L.annual_working_hours.notna()]; iso = dict(zip(['Australia', 'Belgium', 'Canada', 'Denmark', 'France', 'Germany', 'Ireland', 'Italy', 'Netherlands', 'Spain', 'Sweden', 'Switzerland', 'United Kingdom', 'United States'], ['AUS', 'BEL', 'CAN', 'DNK', 'FRA', 'DEU', 'IRL', 'ITA', 'NLD', 'ESP', 'SWE', 'CHE', 'GBR', 'USA']))
    L['c'] = L.country.map(iso); A = L.pivot_table(index='year', columns='c', values='annual_working_hours')                       # Huberman and Minns (2007), table 3: full-time production workers, 1870 to 2000
    mad = pd.read_csv(SRC + 'hours/mpd2020.csv').pivot_table(index='year', columns='iso3', values='gdppc')                         # Maddison Project 2020: output per person
    w = pyreadr.read_r(SRC + '../../pwt10/data/pwt10.01.rda'); w = w[list(w)[0]]; w['year'] = w.year.astype(int); w = w[(w['pop'] > 1) & (w.avh > 0) & (w.emp > 0)]; B = w.pivot(index='year', columns='isocode', values='avh').astype(float); w['y'] = w.rgdpna / w.emp; By = w.pivot(index='year', columns='isocode', values='y').astype(float)
    # The engine without an hours rule: hours fall by etaH x (gain per worker at unchanged hours) / ((1 - alpha) x mu). Written with the growth of output per worker g: fall = etaH x g / ((1 - alpha) mu (1 - etaH)).
    P = json.load(open(OUT + 'settings.json'))['params']; k = (1 - P['alpha'][0]) * P['mu'][0]; rule = lambda g, e: -e * np.maximum(g, 0) / (k * (1 - e)); eta = P['etaH']
    def spells(H, Y, years, lo, hi):
        R = []
        for c in H.columns:
            h = H[c].dropna(); yy = [y for y in h.index if y in Y.index and c in Y.columns and Y.at[y, c] == Y.at[y, c]]
            for a in yy:
                b = [y for y in yy if lo <= y - a <= hi]
                if not b: continue
                b = min(b, key=lambda y: abs(y - a - years)); q = [y for y in h.index if lo <= a - y <= hi]; t = None
                if q: q = min(q, key=lambda y: abs(a - y - years)); t = math.log(h[a] / h[q]) / (a - q) * (b - a)
                R.append((c, a, b, math.log(h[b] / h[a]), math.log(Y.at[b, c] / Y.at[a, c]), t))
        return pd.DataFrame(R, columns=['c', 'a', 'b', 'dh', 'g', 'trend'])
    def judge(R, name):
        R = R.dropna(); e = R.dh; b = float((-(e) * R.g).sum() / (R.g ** 2).sum()); best = b * k / (1 + b * k); m = lambda x: round(float(np.abs(x - e).mean()) * 100, 1)
        o = dict(countries=int(R.c.nunique()), spells=len(R), years=round(float((R.b - R.a).mean()), 1), real=round(float(e.mean()) * 100, 1), rule=m(rule(R.g, eta[0])), low=m(rule(R.g, eta[1])), high=m(rule(R.g, eta[2])), same=m(0 * e), trend=m(R.trend), said=round(float(rule(R.g, eta[0]).mean()) * 100, 1), best=round(best, 3)); print(name, o); return o
    test = {}
    for n, lo, hi in ((10, 8, 14), (20, 16, 25), (40, 36, 45)): test[f'long{n}'] = judge(spells(A, mad, n, lo, hi), f'1870 to 2000, {n} years')
    for n in (5, 10, 20): test[f'pwt{n}'] = judge(spells(B, By, n, n, n), f'1950 to 2019, {n} years')
    rich = [c for c in iso.values() if c in B]; 
    for n in (10, 20): test[f'rich{n}'] = judge(spells(B[rich], By[rich], n, n, n), f'the same 14 countries, 1950 to 2019, {n} years')
    # learned before 1980, judged after
    R = spells(B, By, 10, 10, 10); tr, te = R[R.b <= 1985].dropna(), R[R.a >= 1985].dropna(); b = float((-(tr.dh) * tr.g).sum() / (tr.g ** 2).sum()); e2 = b * k / (1 + b * k); test['learned'] = dict(eta=round(e2, 3), after=round(float(np.abs(rule(te.g, e2) - te.dh).mean()) * 100, 1), rule=round(float(np.abs(rule(te.g, eta[0]) - te.dh).mean()) * 100, 1), same=round(float(np.abs(te.dh).mean()) * 100, 1), trend=round(float(np.abs(te.trend - te.dh).mean()) * 100, 1), spells=len(te)); print('learned to 1985, judged after', test['learned'])
    # the fastest falls: every pair of years in the long series, and every spell in the yearly one
    fast = {}
    for n, lo, hi in ((5, 4, 6), (10, 9, 13), (20, 16, 25)):
        F = []
        for c in A.columns:
            h = A[c].dropna()
            for a in h.index:
                for z_ in h.index:
                    if lo <= z_ - a <= hi: F.append([c, int(a), int(z_), round(math.log(h[z_] / h[a]) / (z_ - a) * 100, 2), int(h[a]), int(h[z_]), 'hm'])
        d = (np.log(B).shift(-n) - np.log(B)) / n * 100
        for c in d.columns:
            s = d[c].dropna()
            if len(s): a = int(s.idxmin()); F.append([c, a, a + n, round(float(s.min()), 2), int(B.at[a, c]), int(B.at[a + n, c]), 'pwt'])
        F.sort(key=lambda q: q[3]); fast[n] = F[:12]; print(n, F[:9])
    wk = pd.read_csv(SRC + 'hours/week_hm.csv'); wk.columns = ['e', 'y', 'h']; W = wk.pivot(index='y', columns='e', values='h').rename(columns=iso); G = [[c, int(a), int(b), round(math.log(W[c].dropna()[b] / W[c].dropna()[a]) / (b - a) * 100, 2), float(W[c].dropna()[a]), float(W[c].dropna()[b])] for c in W for a in W[c].dropna().index for b in W[c].dropna().index if 9 <= b - a <= 25]; G.sort(key=lambda q: q[3]); print('week', G[:8])
    back = {c: [int(A.at[1938, c]), int(A.at[1950, c])] for c in ('USA', 'FRA')}; print('after 1938', back)
    ser = {c: [[int(y), int(v)] for y, v in A[c].dropna().items()] for c in A}; five = {c: [[int(y), int(round(B.at[y, c]))] for y in B.index if y % 5 == 0 or y == B.index.max() if B.at[y, c] == B.at[y, c]] for c in rich}
    json.dump(dict(made='2026-12-24', source=['Huberman and Minns (2007), table 3: yearly hours of full-time production workers, 1870 to 2000', 'Penn World Table 10.01: yearly hours per worker, 1950 to 2019', 'Maddison Project Database 2020: output per person'], long=ser, pwt=five, test=test, eta=eta, fast=fast, week=G[:8], back=back), open(OUT + 'hours.json', 'w'), separators=(',', ':')); print(os.path.getsize(OUT + 'hours.json') // 1024, 'KB')


def back():
    """A test on the past: jobs in May 2012, moved forward ten years with the same rules (no robots, no AI), against jobs in May 2022 -> data/work.json, test"""
    num = lambda s: pd.to_numeric(s.astype(str).str.replace(',', ''), errors='coerce'); a = pd.read_csv(SRC + 'oes/national_M2012_dl.csv', dtype=str, encoding='latin1'); a = a[a.OCC_GROUP == 'detailed'].set_index('OCC_CODE'); A = num(a.TOT_EMP)
    m = sheet(SRC + 'oes/nat4d_M2022_dl.xlsx'); m['e'] = pd.to_numeric(m.TOT_EMP, errors='coerce'); m = m[m.O_GROUP == 'detailed'].dropna(subset=['e']); m['NAICS'] = m.NAICS.astype(str); B = m.groupby('OCC_CODE').e.sum(); T = m.drop_duplicates('OCC_CODE').set_index('OCC_CODE').OCC_TITLE; n = lambda s: s.lower().replace(' ', '')[:28]; J = [c for c in A.index.intersection(B.index) if A[c] == A[c] and n(a.OCC_TITLE[c]) == n(T[c])]
    m = m[m.NAICS.str[:4] != '5613'].copy(); m['s'] = [gov(o) if x[:3] == '999' else service(x) for x, o in zip(m.NAICS, m.OCC_CODE)]; W = m.pivot_table(index='OCC_CODE', columns='s', values='e', aggfunc='sum').fillna(0).reindex(columns=[s[0] for s in SV]).fillna(0); W = W.div(W.sum(axis=1), axis=0).reindex(J).fillna(0).values; w = A[J].values
    lp = pd.read_csv(GPT + 'BEA_BLS_industry_lp.csv', encoding='utf-8-sig'); lp = lp.set_index(lp.columns[1]); v = (np.log(lp['2012'].astype(float)) - np.log(lp['1987'].astype(float))) / 25; m['g'] = v.reindex([bea(x) for x in m.NAICS]).values; G = m.groupby('s').apply(lambda r: np.average(r.g, weights=r.e)); G['farm'] = v['111CA']; G['army'] = v['GF']; g = np.maximum(0, G.reindex([s[0] for s in SV]).values)     # only what was known in 2012
    P = pd.read_csv(SRC + 'pop/usa.csv', header=None, names=['a', 'c', 'y', 'b', 'n']).pivot_table(index='y', columns='a', values='n'); f = lambda y: np.array([P.at[y, '0_4'], P.loc[y, ['5_9', '10_14']].sum() + .6 * P.at[y, '15_19'], .4 * P.at[y, '15_19'] + P.at[y, '20_24'], P.loc[y, ['25_29', '30_34', '35_39', '40_44', '45_49', '50_54', '55_59', '60_64']].sum(), P.loc[y, ['65_69', '70_74', '75_79']].sum(), P.loc[y, ['80_84', '85_89', '90_94', '95_99', '100plus']].sum()]); x, y = f(2012), f(2022); h = np.array([.461, .461, .8, 1, 2.105, 3.58])
    need = dict(all=y.sum() / x.sum(), health=(y @ h) / (x @ h), care=.55 * y[5] / x[5] + .2 * y[4] / x[4] + .25 * y[3] / x[3], small=y[0] / x[0], pupils=y[1] / x[1], student=y[2] / x[2]); N = np.array([need[s[3]] for s in SV]); el = np.array([s[4] for s in SV]); pr = np.array([PRICED(s) for s in SV])
    v0 = (W * w[:, None]).sum(0); v0 /= v0.sum(); u = np.exp(-10 * g); D = N * np.exp(-.5 * pr * (np.log(u) - (v0 * np.log(u)).sum())); lo, hi = .1, 10.
    for _ in range(60):
        z = (lo * hi) ** .5
        if (v0 * D * z ** el).sum() > 1.25: hi = z                                                                               # US output grew about a quarter
        else: lo = z
    S = D * lo ** el * u; p = W @ S; p /= np.average(p, weights=w); r = (B[J] / A[J]).values; r = r / np.average(r, weights=w); lr, lq = np.log(r), np.log(p); c = lambda a_, b_, q: float(np.sum(q * (a_ - np.average(a_, weights=q)) * (b_ - np.average(b_, weights=q))) / np.sqrt(np.sum(q * (a_ - np.average(a_, weights=q)) ** 2) * np.sum(q * (b_ - np.average(b_, weights=q)) ** 2)))
    rs = np.array([(W[:, i] * B[J].values).sum() / max(1, (W[:, i] * w).sum()) for i in range(len(SV))]) / (B[J].sum() / w.sum()); S = S / np.average(S, weights=v0); ok = v0 > 0; o = dict(jobs=len(J), cover=round(float(w.sum() / A.sum()), 2), r=round(c(lq, lr, w), 2), miss=round(float(np.average(abs(lq - lr), weights=w)) * 100, 1), same=round(float(np.average(abs(lr), weights=w)) * 100, 1), rs=round(c(np.log(S[ok]), np.log(rs[ok]), v0[ok]), 2), misss=round(float(np.average(abs(np.log(S[ok] / rs[ok])), weights=v0[ok])) * 100, 1), sames=round(float(np.average(abs(np.log(rs[ok])), weights=v0[ok])) * 100, 1), sv=[[SV[i][0], round(float(S[i]), 2), round(float(rs[i]), 2)] for i in range(len(SV)) if ok[i]]); print(o)
    q = json.load(open(OUT + 'work.json')); q['test'] = o; json.dump(q, open(OUT + 'work.json', 'w'), separators=(',', ':'), ensure_ascii=False); print('work.json', os.path.getsize(OUT + 'work.json') // 1024, 'KB')


if __name__ == '__main__':
    what = sys.argv[1:] or ['jobs', 'back', 'hours']
    if 'jobs' in what: jobs()
    if 'back' in what: back()
    if 'hours' in what: hours()
