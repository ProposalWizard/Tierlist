"""World Cup 1966-2026 and Euros 1968-2024 top scorers by day (goals: martj42 international results, CC0; own goals out, shoot-outs never counted).
-> .recordings/plscorers/tour/seasons.json {"WC1966":[{p,team,goals,ev:[[date,n]]}]}
Rows: top five and ties, up to 7. A bigger tie: those who got there first fill up to 6 rows."""
import csv,json,collections as C,sys
D='/tmp/claude-0/s/538042242448/scratchpad/w/';W='/home/user/Tierlist/.recordings/plscorers/tour/'
T={('FIFA World Cup'):[('WC',y) for y in(*range(1966,2023,4),2026)],('UEFA Euro'):[('EU',y) for y in range(1968,2025,4)]}
rs={}
for r in csv.DictReader(open(D+'rs.csv')):
    if r['tournament'] in T:rs[r['date'],r['home_team'],r['away_team']]=r['tournament']
G=C.defaultdict(lambda:C.defaultdict(list))
for r in csv.DictReader(open(D+'gs.csv')):
    t=rs.get((r['date'],r['home_team'],r['away_team']))
    if t and r['own_goal']!='TRUE' and r['scorer'] not in('','NA'):
        y=int(r['date'][:4]);y=2020 if t=='UEFA Euro' and y==2021 else y;G['WC' if t[0]=='F' else 'EU',y][r['scorer'],r['team']].append((r['date'],float(r['minute'] if r['minute']!='NA' else 0)))
o={}
for t in T.values():
    for k in t:
        L=sorted(((len(v),max(v),p) for p,v in G[k].items()),key=lambda a:(-a[0],a[1]));g=L[4][0];s=[a for a in L if a[0]>=g];note=''
        if len(s)>7:top=[a for a in s if a[0]>g];note=f'{len(s)-len(top)} men on {g}';s=top if len(top)>=4 else s[:6]
        o[f'{k[0]}{k[1]}']=[dict(p=p[0],team=p[1],goals=n,ev=sorted(C.Counter(d for d,_ in G[k][p]).items())) for n,_,p in s]
        print(k,sum(len(v) for v in G[k].values()),[(a[2][0],a[2][1][:9],a[0]) for a in s],note)
import os;os.makedirs(W,exist_ok=True);json.dump(o,open(W+'seasons.json','w'),ensure_ascii=False)
