"""Who could be in the top 5 of a season, all competitions: club goals (transfermarkt-datasets, CC0) + competitive country goals (martj42), top 22 a season."""
import csv,gzip,json,collections as C,unicodedata as U,sys
D='/tmp/claude-0/s/538042242448/scratchpad/w/';W='/home/user/Tierlist/.recordings/plscorers/w5/'
n=lambda s:''.join(c for c in U.normalize('NFKD',s.replace('ø','o').replace('ı','i').replace('ł','l').replace('Ø','O').replace('đ','d')) if not U.combining(c)).lower().replace('-',' ').replace('.','').strip()
def sea(d):
    y=int(d[:4]);cut='08-24' if y==2020 else '07-20';return y if d[5:]>=cut else y-1
if __name__=='__main__':
    big={'GB1','ES1','IT1','L1','FR1'};nm={};cl=C.defaultdict(C.Counter);bp=C.defaultdict(set)
    for r in csv.DictReader(gzip.open(D+'tmds/appearances.csv.gz','rt')):
        if r['competition_id'] in('FIWC','AFCN'):continue
        y=sea(r['date']);p=n(r['player_name']);nm[p]=r['player_name'];cl[y][p]+=int(r['goals'])
        if r['competition_id'] in big:bp[y].add(p)
    it=C.defaultdict(C.Counter)
    for r in csv.DictReader(open(D+'gs.csv')):
        if r['date']>'2011' and r['own_goal']=='FALSE':it[sea(r['date'])][n(r['scorer'])]+=1
    out={}
    for y in range(2012,2026):
        t={p:(cl[y][p]+it[y][p],cl[y][p],it[y][p]) for p in bp[y]};out[y]=[(nm[p],)+t[p] for p in sorted(t,key=lambda p:-t[p][0])[:22]]
        print(y,[(a[0],a[1],a[3]) for a in out[y][:12]],out[y][-1][1])
    json.dump(out,open(W+'cands.json','w'),ensure_ascii=False)
    l=json.load(open(W+'fm/lists.json'));ids={n(a[2]):(a[1],a[2]) for y in l for a in l[y]}
    need={a[0] for y in out for a in out[y]};print(len(need),'missing ids:',[x for x in need if n(x) not in ids])
