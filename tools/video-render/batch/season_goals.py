# every goal of each season's top five, put in the matchweek it was actually played in
import json,sys,csv,glob,datetime as dt,re,unicodedata
D=sys.argv[1];sys.path.insert(0,D);from roster import roster
V='/home/user/vaastav/fantasy-premier-league/data/'
P=lambda s:dt.datetime.strptime(s[:19].replace('T',' '),'%Y-%m-%d %H:%M:%S')
def weeks(y):                 # start day of every round; a round that was mostly moved to other weeks is not a week of its own
    C=[]
    for w in range(1,39):
        k=sorted(P(m['kickoff']) for m in json.load(open(f'{D}/pl/m{y}-{w}.json'))['data']);c={}
        for x in k:
            q=[z for z in k if 0<=(z-x).total_seconds()<=4*86400];c[x]=len(q)
        C.append((w,sorted(((n,x) for x,n in c.items()),key=lambda q:(-q[0],q[1]))))
    S=[(x[0][1].replace(hour=0,minute=0,second=0),w,x[0][0]) for w,x in C];sure=[q for q in S if q[2]>=6];out=[]
    while 1:                                  # a round moved almost whole to a later date clashes with the most others: leave it out of the frame
        cl=[(sum((q[0]<r[0])!=(q[1]<r[1]) for r in sure if r is not q),q) for q in sure];m=max(cl,key=lambda c:c[0])
        if not m[0]:break
        sure.remove(m[1])
    for st,w,n in S:
        lo=max([q[0] for q in sure if q[1]<w] or [dt.datetime(1990,1,1)]);hi=min([q[0] for q in sure if q[1]>w] or [dt.datetime(2099,1,1)])
        o=[(c,x) for c,x in C[w-1][1] if lo<x<hi and x.replace(hour=0,minute=0,second=0)>lo]
        if o:out.append((o[0][1].replace(hour=0,minute=0,second=0),w,o[0][0]))
        else:print(y,'no week of its own:',w)
    out.sort();return out
def wk(S,t):
    r=S[0][1]
    for s,w,_ in S:
        if t>=s:r=w
    return r
def norm(s):return ''.join(c for c in unicodedata.normalize('NFKD',s) if not unicodedata.combining(c)).lower()
FPL={'Son Heung-Min':r'heung.min.*son|son.*heung','Pierre-Emerick Aubameyang':'aubameyang','João Pedro':r'joao pedro junqueira','Morgan Gibbs-White':'gibbs.white','Igor Thiago':'igor thiago','Diego Costa':r'diego.*costa','Bruno Fernandes':r'bruno.*fernandes','Cristiano Ronaldo':'cristiano|ronaldo','Alexis Sánchez':'alexis','Bryan Mbeumo':'mbeumo'}
out={}
for y,R in roster().items():
    S=weeks(y);order=[w for _,w,_ in S];bad=[(w,n) for _,w,n in S if n<6]
    if order!=sorted(order) or bad:print(y,'order',[w for i,w in enumerate(order) if w!=i+1],'small',bad)
    T={}
    if y<2016:
        for w in range(1,39):
            for m in json.load(open(f'{D}/pl/m{y}-{w}.json'))['data']:
                try:e=json.load(open(f"{D}/pl/e{m['matchId']}.json"))
                except FileNotFoundError:continue
                for s in('homeTeam','awayTeam'):
                    for g in e[s]['goals']:
                        if 'own' in g['goalType'].lower():continue
                        T.setdefault(g['playerId'],[]).append((P(m['kickoff']),m[s]['shortName']))
    else:
        s=f'{y}-{str(y+1)[2:]}';rows=[]
        for f in glob.glob(f'{V}{s}/gws/gw[0-9]*.csv'):
            try:rows+=list(csv.DictReader(open(f,encoding='utf8')))
            except UnicodeDecodeError:rows+=list(csv.DictReader(open(f,encoding='latin1')))
        seen=set()
        for i,n,g in R:
            pat=FPL.get(n,norm(n).replace(' ','.*'))
            for r in rows:
                if re.search(pat,norm(r['name']).replace('_',' ')) and int(float(r['goals_scored'])):
                    k=(i,r['fixture'],r['name'])
                    if k in seen:continue
                    seen.add(k);T.setdefault(i,[]).extend([(P(r['kickoff_time']),r['name']+'/'+r.get('team',''))]*int(float(r['goals_scored'])))
    out[y]={'order':order,'players':[]}
    for i,n,g in R:
        if y==2017 and n=='Harry Kane':T[i].append((dt.datetime(2018,4,7,14),'awarded to Kane on appeal'))  # Stoke 1-2 Spurs; the fantasy game kept it as Eriksen's
        L=sorted(T.get(i,[]));w={}
        for t,c in L:w[wk(S,t)]=w.get(wk(S,t),0)+1
        out[y]['players'].append(dict(id=i,name=n,goals=g,weeks=w,clubs=[[wk(S,t),c] for t,c in L]))
        cl=sorted({c for _,c in L})
        if len(L)!=g or len(cl)>1:print(y,n,'official',g,'found',len(L),cl)
json.dump(out,open(f'{D}/goals.json','w'),ensure_ascii=False,indent=1);print('ok',sum(len(v['players']) for v in out.values()))
