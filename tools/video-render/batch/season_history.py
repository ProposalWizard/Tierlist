#!/usr/bin/env python3
"""A finished Premier League season as a top-scorer race (same look as season_scorers.py). (Mikey, 24 Dec 2026)
python3 season_history.py <work dir> <season start year> <out dir>
work dir holds goals.json (season_goals.py), face/ (season_faces.py) and b/ (sharp badges)"""
import json,sys,os
HERE=os.path.dirname(os.path.abspath(__file__));COL=json.load(open(HERE+'/colours.json'))
C={2009:'chelsea manunited sunderland mancity chelsea',2010:'manunited mancity arsenal sunderland westbrom',2011:'arsenal manunited mancity fulham tottenham blackburn',2012:'manunited liverpool tottenham astonvilla swansea',
2013:'liverpool liverpool mancity mancity manunited',2014:'mancity tottenham chelsea qpr arsenal',2015:'tottenham mancity leicester everton leicester',2016:'tottenham everton arsenal mancity chelsea',2017:'liverpool tottenham mancity leicester mancity',
2018:'arsenal liverpool liverpool mancity leicester',2019:'leicester southampton arsenal mancity liverpool',2020:'tottenham liverpool manunited tottenham leeds',2021:'tottenham liverpool manunited tottenham liverpool',2022:'mancity tottenham brentford liverpool newcastle',
2023:'mancity chelsea newcastle mancity astonvilla bournemouth',2024:'liverpool newcastle mancity nottinghamforest brentford',2025:'mancity brentford bournemouth astonvilla chelsea nottinghamforest'}   # club of each top scorer that season, table order
MOVE={(2010,'Darren Bent'):('Aston Villa','astonvilla'),(2025,'Antoine Semenyo'):('Man City','mancity')}
def build(w,y,out):
    G=json.load(open(f'{w}/goals.json'))[str(y)];P=G['players'];cl=C[y].split();assert len(cl)==len(P)
    used=[k for k in G['order'] if any(str(k) in p['weeks'] for p in P)];pl=[]
    def face(p,c):
        for f in(f"{p['id']}-{c}",f"{p['name'].split()[-1].lower()}-{c}",f"{p['name'].replace('Van ','van').lower().replace('robin van ','van')}-{c}",p['id']):
            f=f.replace('á','a')
            if os.path.exists(f'{w}/face/{f}.png'):return f'{w}/face/{f}.png'
        raise SystemExit(f"no face: {p['name']} {c}")
    for p,c in zip(P,cl):
        assert sum(p['weeks'].values())==p['goals'],p['name'];q=dict(name=p['name'].upper(),color=COL[c],badge=f'{w}/b/{c}.png',face=face(p,c))
        if (y,p['name']) in MOVE:
            n,c2=MOVE[y,p['name']];wk=min(k for k,s in p['clubs'] if n in s);q['move']=dict(i=used.index(wk),color=COL[c2],badge=f'{w}/b/{c2}.png',face=face(p,c2))
        pl.append(q)
    o=(3,2,4,1,0) if len(P)==5 else (3,5,2,4,1,0)      # neutral start: the winner starts at the bottom
    D=dict(title=f'PREMIER LEAGUE {y%100:02d}/{(y+1)%100:02d}',big='TOP SCORERS',brand=f'{HERE}/ucl/brand.png',tail=1.2,per=.75,gap=540,players=[pl[i] for i in o],dates=[dict(label=f'MW{k}',goals=[P[i]['weeks'].get(str(k),0) for i in o]) for k in used])
    os.makedirs(out,exist_ok=True);json.dump(D,open(f'{out}/data.json','w'),indent=1,ensure_ascii=False)
    print(y,len(used),'weeks',[(os.path.basename(q['face'])[:-4],os.path.basename(q['badge'])[:-4]) for q in pl])
if __name__=='__main__':build(sys.argv[1].rstrip('/'),int(sys.argv[2]),sys.argv[3])
