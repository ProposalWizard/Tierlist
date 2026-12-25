"""One league, one season: top scorers with goal dates, 2012/13 on. -> lg/seasons.json {"ES1|2014":[{p,goals,ev:[[date,club id,n]]}]}
Dataset goals (tmds, CC0) + hand-checked gaps below, every season compared with FotMob's public goal lists. Current season: FotMob player pages."""
import sys,json,csv,gzip,collections as C
sys.path.insert(0,'/home/user/Tierlist/tools/video-render/batch');from w5_cands import n,sea,D
from fotmob_pages import player
W='/home/user/Tierlist/.recordings/plscorers/lg/'
ALIAS={'chicharito':'javier hernandez'}
# (league, season, player, club): dates of goals the dataset does not have. Checked: total = published total, and never more than the match score leaves room for.
GAP={('ES1',2014,'antoine griezmann','13'):'2014-11-01:2 2014-11-22 2014-12-21:3 2015-01-03:2 2015-01-24:2 2015-01-31 2015-02-07 2015-02-21:2 2015-04-04 2015-04-07 2015-04-11:2 2015-04-18:2 2015-04-25:2',
('ES1',2014,'carlos bacca','368'):'2014-08-30 2014-09-14 2014-09-21:2 2014-10-05 2014-10-19 2014-10-26 2014-11-30:2 2014-12-07 2015-01-18 2015-01-25 2015-02-14 2015-02-22 2015-03-15:2 2015-04-04 2015-04-29:2 2015-05-02',
('ES1',2020,'karim benzema','418'):'2020-10-04 2020-10-31:2 2020-11-08 2020-12-15:2 2020-12-20 2020-12-23 2021-01-23:2 2021-02-09 2021-02-14 2021-03-07 2021-03-13:2 2021-03-20:2 2021-04-03 2021-04-10 2021-04-21:2 2021-05-13 2021-05-22',
('L1',2014,'arjen robben','27'):'2014-08-22 2014-10-04:2 2014-11-01 2014-11-22 2014-11-29 2014-12-13:2 2014-12-16 2014-12-19 2015-02-03 2015-02-07 2015-02-14:2 2015-02-21:2 2015-02-27',
('ES1',2018,'luis suarez','131'):'2018-12-08 2019-01-20',('ES1',2016,'luis suarez','131'):'2017-03-01:+1'}
K={'ES1':'ES','IT1':'IT','L1':'DE','FR1':'FR'};LGID={'ES1':87,'IT1':55,'L1':54,'FR1':53}
def cut(s):
    s=sorted(s,key=lambda a:(-a['goals'],a['ev'][-1][0]));g=s[4]['goals'];t=[a for a in s if a['goals']>=g];return t if len(t)<=7 else [a for a in s if a['goals']>g]
if __name__=='__main__':
    ev=C.defaultdict(lambda:C.defaultdict(list));nm={};clubs={}
    for r in csv.DictReader(gzip.open(D+'tmds/games.csv.gz','rt')):clubs[r['home_club_id']]=r['home_club_name']
    for r in csv.DictReader(gzip.open(D+'tmds/appearances.csv.gz','rt')):
        if r['competition_id'] in K and int(r['goals']):p=n(r['player_name']);p=ALIAS.get(p,p);p='luis javier suarez' if p=='luis suarez' and r['player_club_id'] not in('131','13') else p;nm[p]=r['player_name'];ev[r['competition_id'],int(sea(r['date']))][p].append([r['date'],r['player_club_id'],int(r['goals'])])
    for (c,y,p,cl),s in GAP.items():
        for t in s.split():
            d,_,k=t.partition(':');k=int(k.strip('+') or 1);e=ev[c,y][p]
            if '+' in t:
                x=next((z for z in e if z[0]==d),None)
                if x:x[2]+=k;continue
            e.append([d,cl,k])
    F=json.load(open(W+'fm.json'));out={}
    for (c,y),P in sorted(ev.items()):
        if not 2012<=y<=2025:continue
        o=cut([dict(p=p,goals=sum(e[2] for e in v),ev=sorted(v)) for p,v in P.items()]);out[f'{c}|{y}']=o;f=F.get(f'{K[c]}|{y}')
        if f:
            for q in o:
                m=[x[2] for x in f if n(x[1])==q['p'] or n(x[1]).split()[-1]==q['p'].split()[-1]]
                if q['goals'] not in m:print('CHECK',c,y,q['p'],q['goals'],m)
            g=o[-1]['goals'];x=[(a[1],a[2]) for a in f if a[2]>=g];len(x)!=len(o) and print('COUNT',c,y,len(o),[a for a in x if not any(n(a[0]).split()[-1]==q['p'].split()[-1] for q in o)])
    for c in K:
        f=sorted(F[f'{K[c]}|2026'],key=lambda a:-a[2]);g=f[4][2];o=[]
        for i,name,v,t in [a for a in f if a[2]>=g]:
            E=[[m['matchDate']['utcTime'][:10],'fm%s'%m['teamId'],m['goals']] for m in player(i).get('recentMatches') or[] if m['leagueId']==LGID[c] and m.get('goals') and m['matchDate']['utcTime'][:10]>'2026-07-20'];clubs['fm%s'%t]=str(t)
            for m in player(i).get('recentMatches') or[]:clubs['fm%s'%m['teamId']]=m['teamName']
            if sum(e[2] for e in E)!=v:print('CUR?',c,name,v,sum(e[2] for e in E))
            o.append(dict(p=n(name),goals=sum(e[2] for e in E),ev=sorted(E),fm=i));nm.setdefault(n(name),name)
        out[f'{c}|2026']=cut(o);print(c,2026,[(a['p'],a['goals'],clubs[a['ev'][-1][1]]) for a in out[f'{c}|2026']])
    json.dump(dict(s=out,nm=nm,clubs={e[1]:clubs[e[1]] for v in out.values() for q in v for e in q['ev']}),open(W+'seasons.json','w'),ensure_ascii=False)
    print(len(out),'seasons');print({e[1]:clubs[e[1]] for v in out.values() for q in v for e in q['ev']})
