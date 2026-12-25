"""All dated goals of big-five-league players, per season -> goals.json; compares every total with FotMob's page."""
import csv,gzip,json,glob,collections as C,sys,datetime as T;sys.path.insert(0,'/home/user/Tierlist/tools/video-render/batch')
from w5_cands import n,sea,D
W='/home/user/Tierlist/.recordings/plscorers/w5/';BIG={'GB1','ES1','IT1','L1','FR1'}
ALIAS={'heung min son':'son heung min','vinicius jose':'vinicius junior','klaas jan huntelaar':'klaas jan huntelaar','edin džeko':'edin dzeko'}
def day(d):return T.date.fromisoformat(d)
def load():
    clubs=C.defaultdict(set);R=[]                                     # club ids in a big-five league that season
    for r in csv.DictReader(gzip.open(D+'tmds/appearances.csv.gz','rt')):
        y=sea(r['date'])
        if r['competition_id'] in BIG:clubs[y].add(r['player_club_id'])
        if int(r['goals']) and r['competition_id'] not in('FIWC','AFCN'):R.append((y,n(r['player_name']),r['date'],r['competition_id'],r['player_club_id'],int(r['goals'])))
    G=C.defaultdict(list)                                             # (season,name) -> [date,comp,club,goals]
    for y,p,d,c,k,g in R:
        if k in clubs[y]:G[y,p].append([d,c,k,g])
    N=C.defaultdict(C.Counter)
    for f in glob.glob(W+'uefa/*.json'):
        if f.split('/')[-1].split('_')[0] not in('19','17','3','2014'):continue
        for r in json.load(open(f)):
            if 'Futsal' not in r[2]:N[n(r[1])][r[0],r[2]]+=1
    M=C.defaultdict(C.Counter)
    tr={(r['date'],r['home_team'],r['away_team']):r['tournament'] for r in csv.DictReader(open(D+'rs.csv'))}
    for r in csv.DictReader(open(D+'gs.csv')):
        if r['date']>'2011-07-19' and r['own_goal']=='FALSE':M[n(r['scorer'])][r['date'],tr.get((r['date'],r['home_team'],r['away_team']),'?')]+=1
    return G,N,M,clubs
def intl(p,N,M):
    a={};
    for (d,c),g in M[p].items():a[d]=[c,g]
    for (d,c),g in N[p].items():
        k=next((x for x in a if abs((day(x)-day(d)).days)<=1),None)
        if k is None:a[d]=[c,g]
        elif a[k][1]<g:a[k][1]=g
    return a
if __name__=='__main__':
    G,N,M,cl=load();ex=json.load(open(W+'extra_goals.json')) if len(sys.argv)<2 else []
    for r in ex:G[r[0],r[1]].append(r[2:])
    S=C.defaultdict(dict)
    for (y,p),v in G.items():
        i={d:x for d,x in intl(p,N,M).items() if sea(d)==y} if sum(x[3] for x in v)>12 else {}
        S[y][p]=(sum(x[3] for x in v)+sum(x[1] for x in i.values()),sum(x[3] for x in v),i)
    F={}
    for f in glob.glob(W+'fm/p*.json'):
        d=json.load(open(f))['data'];F[n(d['name'])]=d
    for y in sorted(S):
        print('==',y)
        for p in sorted(S[y],key=lambda p:-S[y][p][0])[:12]:
            t,c,i=S[y][p];mine=C.Counter();[mine.update({x[1]:x[3]}) for x in G[y,p]];fm={}
            for e in ((F.get(p,{}).get('careerHistory') or{}).get('careerItems',{}).get('senior') or{}).get('seasonEntries') or[]:
                if e['seasonName']==f'{y}/{y+1}':
                    for q in e['tournamentStats'] or[]:
                        g=int(str(q['goals'] or 0).strip('*'))
                        if g and not q.get('isFriendly'):fm[q['leagueName']]=fm.get(q['leagueName'],0)+g
            fr=sum(x[1] for x in i.values() if 'riendly' in x[0]);s=sum(fm.values())
            print(f'  {t:3} {p:24} club {c} (FM {s}) nat {t-c} fr {fr}','' if s==c else f'  MINE {dict(mine)} FM {fm}')
