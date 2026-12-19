# Most Champions League / European Cup wins per club, race style (same engine as points.py).
# python3 clwins.py A|B [stills t1,t2]   A = Real Madrid, Bayern, Barcelona, Man United, Liverpool; B = Man United, Liverpool, Chelsea, Arsenal, Man City, Tottenham
# Data: clwins/wins_by_season.json, wins counted from Wikipedia season pages 1955-56 to 2026-27 (group/league tables + two-legged ties + finals; shootouts = draws). 2026-27 part-played (Dec 2026).
import json,sys,os,subprocess
import points as P
H=P.H;T=P.T;V=P.V
raw=json.load(open(H+'/clwins/wins_by_season.json'))
CR=os.path.abspath(H+'/transfers/v3/crests')
ALL={'RM':('Real Madrid','#c0a040','realmadrid'),'BAY':('Bayern','#d3112c','bayern'),'BAR':('Barcelona','#a50044','barcelona'),'MU':('Man United','#da291c','manunited'),
 'LIV':('Liverpool','#a01c2b','liverpool'),'CHE':('Chelsea','#034694','chelsea'),'ARS':('Arsenal','#ef0107','arsenal'),'MCI':('Man City','#5ba3d6','manchestercity'),'TOT':('Tottenham','#3a4a8c','tottenham')}
SETS={'A':('MOST CHAMPIONS LEAGUE WINS',['RM','BAY','BAR','MU','LIV']),'B':('MOST CL WINS: ENGLISH CLUBS',['MU','LIV','CHE','ARS','MCI','TOT'])}
def build(w):
    title,codes=SETS[w];steps=[];tot={k:0 for k in codes}
    for y in sorted(int(k) for k in raw):
        c={k:raw[str(y)][k] for k in codes};
        for k in c:tot[k]+=c[k]
        steps.append(dict(name=f'{y}–{(y+1)%100:02d}',img='ball',counts=c,club={}))
    clubs=[dict(code=k,name=ALL[k][0],color=ALL[k][1],badge=f'{CR}/{ALL[k][2]}.png') for k in codes]
    D=dict(title=title,titleSize=60,fx=True,steps=steps,clubs=clubs,logos={},step=.5,hold=.1,holdAll=False,holdFrom='',barMax=max(tot.values()),outro=1.2,intro=1.2,cap=8,
      source='Source: Wikipedia season pages, 1955-56 to 2026-27.',plus=True,plusSize=50,
      tx=905,tw=300,barW=300,plusDx=-10,badge=True,fastRun=30,slowPer=1.8,slowFrom=len(steps)-3,emptyW=.1,rankW=1.2,tieB=.001,rankEase=.25,ballPts=1,ballSize=34,logo=os.path.abspath(H+'/ucl/brand.png'),logoH=78)
    base=json.load(open(T+'/data_pl_clubs.json'));base.update(D);print(w,len(steps),'seasons',tot);return base
if __name__=='__main__':
    w=sys.argv[1];secs=sys.argv[2] if len(sys.argv)>2 else None
    os.makedirs(H+'/out',exist_ok=True)
    P.run('clwins'+w.lower(),build(w),secs,'flow.html','flow_sfx.py')
