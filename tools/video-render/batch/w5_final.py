"""Final goal lists: seasons.json {year:{lg:[..],all:[..]}} each man {name,goals,ev:[[date,comp,club,n]..]}. Refuses to pass quietly: prints every total that differs from FotMob."""
import json,csv,gzip,glob,collections as C,sys;sys.path.insert(0,'/home/user/Tierlist/tools/video-render/batch')
from w5_merge import load,intl,sea,day,W,D,BIG
from w5_cands import n
G,N,M,cl=load();R=json.load(open(W+'rsssf.json'));disp={}
F={n(json.load(open(f))['data']['name']):json.load(open(f))['data'] for f in glob.glob(W+'fm/p*.json')}
def add(y,p,c,k,s):                                                    # 'date:n date:n'
    for x in s.split():
        d,_,g=x.partition(':');G[y,p].append([d,c,k,int(g or 1)])
B,RM,S4,MI,BA,AR='131','418','33','5','27','11';PSG='583'
# --- 2011/12 (match boxes on Wikipedia, openligadb, UEFA feed, PL feed, published Ronaldo goal list)
add(2011,'lionel messi','ES1',B,'2011-08-29:2 2011-09-17:3 2011-09-24:3 2011-10-15:2 2011-10-29:3 2011-11-06 2011-11-19 2011-11-29 2011-12-03 2012-01-15:2 2012-01-22:3 2012-02-04 2012-02-19:4 2012-02-26 2012-03-11:2 2012-03-17 2012-03-20:3 2012-03-24 2012-03-31 2012-04-07:2 2012-04-10 2012-04-14:2 2012-04-29:2 2012-05-02:3 2012-05-05:4')
add(2011,'lionel messi','CUP',B,'2011-08-14 2011-08-17:2 2011-08-26 2011-12-18:2 2012-01-04:2 2012-05-25 2011-09-28:2 2011-11-01:3 2011-11-23 2012-02-14 2012-03-07:5 2012-04-03:2')
add(2011,'cristiano ronaldo','ES1',RM,'2011-08-28:3 2011-09-10 2011-09-24:3 2011-10-22:3 2011-11-06:3 2011-11-19 2011-11-26:2 2011-12-03 2011-12-17:3 2012-01-07 2012-01-22:2 2012-01-28 2012-02-12:3 2012-02-18 2012-02-26 2012-03-04 2012-03-10:2 2012-03-21 2012-03-24:2 2012-03-31:2 2012-04-11:3 2012-04-14 2012-04-21 2012-04-29 2012-05-02 2012-05-05 2012-05-13')
add(2011,'cristiano ronaldo','CUP',RM,'2011-08-17 2011-12-13 2012-01-18 2012-01-25 2011-09-27 2011-11-02:2 2012-02-21 2012-03-14:2 2012-04-04:2 2012-04-25:2')
add(2011,'klaas jan huntelaar','L1',S4,'2011-08-13:3 2011-08-21 2011-09-24 2011-10-02:2 2011-10-15 2011-10-29:2 2011-11-19:2 2011-12-04 2011-12-09 2011-12-17 2012-01-28 2012-02-19:2 2012-03-11 2012-03-18 2012-03-24:2 2012-04-01 2012-04-08 2012-04-22 2012-04-28:2 2012-05-05:2')
add(2011,'klaas jan huntelaar','CUP',S4,'2011-07-31:4 2011-10-26 2011-08-25:4 2011-10-20:2 2012-02-16 2012-02-23:3 2012-03-15:3 2012-04-05')
add(2011,'mario gomez','L1',BA,'2011-08-20 2011-08-27:3 2011-09-10:4 2011-10-15:2 2011-10-29:2 2011-11-06 2011-12-11:2 2011-12-16 2012-01-28 2012-02-11 2012-03-10:3 2012-03-17 2012-03-24 2012-04-07:2 2012-04-28')
add(2011,'mario gomez','CUP',BA,'2011-08-01 2012-02-08 2011-08-23 2011-09-27:2 2011-11-02:3 2011-11-22 2012-03-13:4 2012-03-28 2012-04-17')
add(2011,'zlatan ibrahimovic','IT1',MI,'2011-09-09 2011-10-26 2011-10-29:2 2011-11-06 2011-11-27:2 2011-12-02 2011-12-11 2011-12-17 2011-12-20 2012-01-08 2012-01-22:2 2012-01-29 2012-03-03:3 2012-03-11 2012-03-17 2012-03-24:2 2012-04-07 2012-04-22 2012-04-29:2 2012-05-06:2')
add(2011,'zlatan ibrahimovic','CUP',MI,'2011-08-06 2012-01-26 2011-09-28 2011-10-19 2011-11-01 2011-11-23 2012-02-15')
rv=json.load(open('/home/user/Tierlist/.recordings/plscorers/w5/rvp.json'))
for d in rv:add(2011,'robin van persie','GB1',AR,d)
add(2011,'robin van persie','CUP',AR,'2012-01-29:2 2011-08-24 2011-09-13 2011-11-23:2 2012-03-06')
# --- French cups (Wikipedia match boxes), League Cup (PL feed)
for y,p,s in [(2012,'zlatan ibrahimovic','2013-02-27:2'),(2013,'zlatan ibrahimovic','2014-01-08:3 2014-02-04:2'),(2014,'zlatan ibrahimovic','2015-01-05 2015-04-08:3 2015-01-13 2015-04-11:2'),(2015,'zlatan ibrahimovic','2016-01-03 2016-01-19 2016-02-10:2 2016-04-19 2016-05-21:2'),(2016,'edinson cavani','2017-03-01 2017-04-26 2017-01-24:2 2017-04-01:2'),(2018,'kylian mbappe','2019-01-06 2019-04-03'),(2020,'kylian mbappe','2021-03-06:2 2021-03-17:2 2021-05-12:2 2021-05-19'),(2021,'kylian mbappe','2021-12-19:2 2022-01-03:3'),(2022,'kylian mbappe','2023-01-23:5'),(2023,'kylian mbappe','2024-01-07:3 2024-01-20:2 2024-02-07 2024-03-13 2024-04-03')]:add(y,p,'FRCUP',PSG,s)
opta={'harry kane':'78830','sergio aguero':'37572','raheem sterling':'103955','erling haaland':'223094','marcus rashford':'176297','mohamed salah':'118748'};cid={'Tottenham Hotspur':'148','Manchester City':'281','Liverpool':'31','Manchester United':'985'}
E=json.load(open(W+'efl.json'))
for p,i in opta.items():
    for x in E:
        if x[2]==i and x[4] in cid and x[0]<2026 and not any(g[0]==x[1] for g in G[x[0],p]):add(x[0],p,'EFL',cid[x[4]],f"{x[1]}:{sum(1 for z in E if z[2]==i and z[1]==x[1])}")
# Kane's Conference League goals and the 2026 German cup final are missing from the dataset
for r in json.load(open(W+'uefa/2019_2021.json')):
    if n(r[1])=='harry kane' and not any(abs((day(g[0])-day(r[0])).days)<=0 for g in G[2021,'harry kane']):add(2021,'harry kane','ECL','148',f"{r[0]}:{sum(1 for z in json.load(open(W+'uefa/2019_2021.json')) if n(z[1])=='harry kane' and z[0]==r[0])}")
X=json.load(open(W+'fix.json'))
for y,p,c,k,s in X.get('add',[]):add(y,p,c,k,s)
NATX={('robin van persie','2012-05-26'):1,('robin van persie','2012-06-02'):2,('luis suarez','2013-08-14'):2}
def nat(p,y):
    a={d:x[1] for d,x in intl(p,N,M).items()}
    for d,g in list(R.get(p,{}).items())+[(d,g) for (q,d),g in NATX.items() if q==p]:
        k=next((x for x in a if abs((day(x)-day(d)).days)<=1),None)
        if k is None:a[d]=g
        else:a[k]=max(a[k],g)
    return {d:g for d,g in a.items() if sea(d)==y}
def cur():                                                             # 2026/27 so far, straight from FotMob's public player pages
    o={}
    LG={47,87,54,55,53}
    for p,d in F.items():
        ev=[]
        for m in d.get('recentMatches') or[]:
            dt=m['matchDate']['utcTime'][:10]
            if dt<'2026-07-20' or not m.get('goals') or m['leagueName'] in('Club Friendlies',):continue
            ev.append([dt,('LG' if m['leagueId'] in LG else 'NAT' if m['teamName'] in NT else 'CUP'),str(m['teamId']),m['goals'],m['leagueName'],m['teamName']])
        if ev:o[p]=ev
    return o
NT={e['team'] for d in F.values() for e in ((d.get('careerHistory')or{}).get('careerItems',{}).get('national team')or{}).get('seasonEntries') or[]}
if __name__=='__main__':
    out={}
    for y in range(2011,2027):
        if y==2026:
            Z=cur();lg={p:[e for e in v if e[1]=='LG'] for p,v in Z.items()};al=Z
        else:
            Z={p:v for (yy,p),v in G.items() if yy==y};lg={p:[e for e in v if e[1] in BIG] for p,v in Z.items()};al={}
            for p,v in Z.items():
                if sum(e[3] for e in v)<14:continue
                al[p]=v+[[d,'NAT','',g] for d,g in nat(p,y).items()]
        o={}
        for k,T in(('lg',lg),('all',al)):
            s=sorted(((sum(e[3] for e in v),p) for p,v in T.items()),reverse=True);t5=s[4][0] if len(s)>4 else 0
            if t5 and sum(a[0]>=t5 for a in s)>7:s2=[a for a in s if a[0]>t5]
            else:s2=[a for a in s if a[0]>=t5]
            if (y,k)==(2014,'lg'):s2=[a for a in s2 if a[0]>22]     # Griezmann (22, missing from the dataset) makes it an eight-man list: drop the tied group
            o[k]=[dict(p=p,goals=g,ev=sorted(T[p])) for g,p in s2];print(y,k,[(p,g) for g,p in s2],'| next',s[len(s2):len(s2)+3])
        out[y]=o
        for q in o['all']:                                             # check against FotMob (club goals only)
            if y==2026:continue
            fm=C.Counter();mine=C.Counter()
            for e in q['ev']:mine['NAT' if e[1]=='NAT' else 'club']+=e[3]
            for e in ((F.get(q['p'],{}).get('careerHistory') or{}).get('careerItems',{}).get('senior') or{}).get('seasonEntries') or[]:
                if e['seasonName']==f'{y}/{y+1}':
                    for t in e['tournamentStats'] or[]:
                        if not t.get('isFriendly'):fm[t['leagueName']]+=int(str(t['goals'] or 0).strip('*'))
            if sum(fm.values())!=mine['club']:print('    CHECK',q['p'],'mine',mine['club'],'FM',sum(fm.values()),{k:v for k,v in fm.items() if v},dict(C.Counter({c:sum(e[3] for e in q['ev'] if e[1]==c) for c in {e[1] for e in q['ev']}})))
    json.dump(out,open(W+'seasons.json','w'),ensure_ascii=False)
