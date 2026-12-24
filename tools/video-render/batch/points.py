# Most league points per club: all-time English top flight (1892-93 on, first season any of the six played) and Premier League era.
# python3 points.py all|pl [stills t1,t2]. Points: 3 per win in every season (win+draw counts x3/x1 before 1981-82), real Pts from 1981-82 (deductions kept).
import json,sys,os,subprocess
H=os.path.dirname(os.path.abspath(__file__));T=os.path.join(H,'..','tally');V=os.environ.get('OUTDIR') or os.path.abspath(os.path.join(H,'..','..','..','docs','marketing','videos'))
raw=json.load(open(H+'/points/top_flight_seasons.json'))
c20=json.load(open(T+'/data_pl_clubs.json'))
MAP={'MUN':'Manchester_United','ARS':'Arsenal','LIV':'Liverpool','CHE':'Chelsea','TOT':'Tottenham_Hotspur','MCI':'Manchester_City'}
def pts(v,y):return v['pts'] if y>=1981 else v['pts3']
def build(key,y0,title,step,hold,cap,tune=None):
    steps=[];tot={k:0 for k in MAP}
    ys=sorted({int(y) for r in raw.values() for y in r if int(y)>=y0})
    for y in ys:
        c={k:(pts(raw[n][str(y)],y) if str(y) in raw[n] else 0) for k,n in MAP.items()}
        for k in c:tot[k]+=c[k]
        steps.append(dict(name=f'{y}–{(y+1)%100:02d}',img='ball',counts=c,club={}))
    if key=='ptspl' or (tune or {}).get('cur'):
        c={'ARS':31,'MCI':27,'LIV':25,'CHE':22,'TOT':20,'MUN':11} if key=='ptspl' else {'ARS':34,'MCI':28,'LIV':26,'CHE':23,'TOT':20,'MUN':11}   # 2026-27 so far (ESPN table, 14 Dec 2026)
        for k in c:tot[k]+=c[k]
        steps.append(dict(name='2026–27',img='ball',counts=c,club={}))
    D=dict(c20);D.update(title=title,titleSize=(56 if 'TOP-FLIGHT' in title else 66),steps=steps,step=step,hold=hold,holdAll=False,holdFrom='',barMax=max(tot.values()),outro=1.2,winSpeed=2.2,intro=1.2,
        source='League points per season: Wikipedia club season tables (top flight only). 3 points for a win in every season; real points from 1981-82.')
    D['plus']=True;D.update(tune or {});D['plusSize']=50;D['cap']=cap;print(key,len(steps),'seasons',tot);return D
def run(key,D,secs,html='players.html',sfx='players_sfx.py',ev='events2.mjs'):
    dp=f'{H}/out/{key}.json';json.dump(D,open(dp,'w'))
    env=dict(os.environ,HTML=html)
    if secs:env['STILLS']=secs;subprocess.run(['node',f'{T}/render2.mjs',dp,'/dev/null'],env=env,cwd=f'{H}/out');return
    subprocess.run(['node',f'{T}/events2.mjs',dp,f'{H}/out/{key}_ev.json'],env=env,check=True)
    subprocess.run(['node',f'{T}/render2.mjs',dp,f'{H}/out/{key}_v.mp4'],env=env,check=True)
    subprocess.run(['python3',f'{T}/{sfx}',f'{H}/out/{key}_ev.json',f'{H}/out/{key}.wav'],check=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{H}/out/{key}_v.mp4','-i',f'{H}/out/{key}.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',f'{V}/b-{key}.mp4'],check=True);print('OK',key)
def build_it():
    """Most ITALIAN top-flight points (Mikey, 24 Dec 2026): same rules and look as the English one, from Italy's first championship (1898).
    points/italy_top_flight.json is made by points/italy/build.py from RSSSF's tables: every championship match 1898-1929 (knock-out rounds too), both stages of 1945-46,
    3 points a win until 1993-94, the official points from 1994-95 (deductions kept). No seasons in the two wars."""
    sys.path.insert(0,T);import clubrace as R
    raw=json.load(open(H+'/points/italy_top_flight.json'));C=R.clubs('it');steps=[]
    for y in [1897,1898]+sorted(map(int,raw)):steps.append(dict(name=str(y+1) if y<1909 else f'{y}–{(y+1)%100:02d}',img='ball',counts={c['code']:raw.get(str(y),{}).get(c['code'],0) for c in C},club={}))
    tot={c['code']:sum(q['counts'][c['code']] for q in steps) for c in C};D=dict(c20);print('ptsit',len(steps),'seasons',tot)
    D.update(title='MOST ITALIAN TOP-FLIGHT POINTS',titleSize=56,clubs=C,logos={},steps=steps,step=.45,hold=.1,holdAll=False,holdFrom='',barMax=max(tot.values()),intro=1.2,outro=1.2,winSpeed=2.2,source='',plus=True,plusSize=50,cap=8,
        cur=True,fastRun=50,slowPer=1.4,ballPts=1,ballSize=34,logo=os.path.abspath(H+'/ucl/brand.png'),logoH=78,rh=212,pitch=268,row0=366)
    return D
if __name__=='__main__':
    w=sys.argv[1];secs=sys.argv[2] if len(sys.argv)>2 else None
    if w=='it':run('ptsit',build_it(),secs,'flow.html','flow_sfx.py')
    elif w=='flow':
        D=build('ptsall',1888,'MOST ENGLISH TOP-FLIGHT POINTS',.45,.1,8,dict(outro=1.2,winSpeed=2.2,cur=True,fastRun=50,slowPer=1.4,ballPts=1,ballSize=34,logo=os.path.abspath(H+'/ucl/brand.png'),logoH=78));run('ptsall',D,secs,'flow.html','flow_sfx.py')
    elif w=='race':
        D=build('ptsall',1888,'MOST ENGLISH TOP-FLIGHT POINTS',.45,.1,8,dict(outro=1.2,winSpeed=2.2,cur=True,fastRun=50,slowPer=1.4,ballPts=1,ballSize=34,logo=os.path.abspath(H+'/ucl/brand.png'),logoH=78));run('ptsrace',D,secs,'race.html','flow_sfx.py')
    elif w in('race2','horse','runners'):
        key,html={'race2':('ptsrace2','race.html'),'horse':('ptshorse','race_horse.html'),'runners':('ptsrun','race_runners.html')}[w]
        D=build('ptsall',1888,'MOST ENGLISH TOP-FLIGHT POINTS',.45,.1,8,dict(outro=1.2,winSpeed=2.2,cur=True,fastRun=50,slowPer=1.4,ballPts=1,ballSize=34,logo=os.path.abspath(H+'/ucl/brand.png'),logoH=78));run(key,D,secs,html,'flow_sfx.py')
    elif w=='all':run('ptsall',build('ptsall',1888,'MOST ENGLISH TOP-FLIGHT POINTS',.45,.1,8,dict(outro=1.2,winSpeed=2.2)),secs)
    else:run('ptspl',build('ptspl',1992,'MOST PREMIER LEAGUE POINTS',1.6,.4,16,dict(tx=905,tw=300,barW=300,plusDx=-10,plusSize=54)),secs)
