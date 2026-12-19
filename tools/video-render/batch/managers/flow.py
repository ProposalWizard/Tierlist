# Managers' league points at their club, "most points" style (tally/players.html engine). python3 points.py [--stills t1,t2]
# One step per season; a ball = 1 point, flown into the manager's tile. Points are the manager's own: partial seasons count only his games.
import json,os,sys,subprocess
H=os.path.dirname(os.path.abspath(__file__));T=os.path.abspath(H+'/../../tally')
raw=json.load(open(H+'/../points/top_flight_seasons.json'))
M=json.load(open(H+'/trophies_data.json'))['managers'];R=lambda m:m['key']
CLUB={'ferguson':'Manchester_United','pochettino':'Tottenham_Hotspur','guardiola':'Manchester_City','mourinho':'Chelsea','klopp':'Liverpool','arteta':'Arsenal'}
SPAN={'ferguson':(1986,2012),'pochettino':(2014,2019),'guardiola':(2016,2025),'mourinho':None,'klopp':(2015,2023),'arteta':(2019,2025)}
# his own points in a season he did not manage in full (computed from Wikipedia's results-by-round rows: points before he arrived or up to the day he left)
PART={('ferguson',1986):('minus',13),   # joined after 13 league games, United had 13 points; finished 56
      ('mourinho',2007):('only',10),     # left after 5 league games (W W D W L)
      ('mourinho',2015):('only',15),     # sacked after 16 league games
      ('klopp',2015):('minus',12),       # Rodgers' 8 games gave 12 points; finished 60
      ('arteta',2019):('minus',22),      # first 17 games gave 22 points; finished 56
      ('pochettino',2019):('only',14)}   # sacked after 12 league games
SEASONS={'mourinho':[2004,2005,2006,2007,2013,2014,2015]}
def pts(k,y):
    if (k,y) in PART:
        t,v=PART[(k,y)];return v if t=='only' else raw[CLUB[k]][str(y)]['pts']-v
    return raw[CLUB[k]][str(y)]['pts']
ys={}
for m in M:
    k=m['key'];ys[k]=SEASONS[k] if k in SEASONS else list(range(SPAN[k][0],SPAN[k][1]+1))
ys['pochettino']=list(range(2014,2020))
allys=sorted({y for v in ys.values() for y in v});tot={k:0 for k in ys}
CREST={'liverpool':H+'/../badges/liverpool.png'}
LOGO={m['key']:(CREST['liverpool'] if m['crest']=='liverpool' else f"{H}/../transfers/v3/crests/{m['crest']}.png") for m in M}
COL={'ferguson':'#c4202c','pochettino':'#1c3a8c','guardiola':'#5aa5de','mourinho':'#0a4fb3','klopp':'#e03a3e','arteta':'#e8a317'}
FLAG={'ferguson':'gb-sct','pochettino':'ar','guardiola':'es','mourinho':'pt','klopp':'de','arteta':'es'}
clubs=[dict(code=m['key'],name=m['last'].upper(),color=COL[m['key']],badge=f"{H}/heads/{m['key']}.png") for m in M]
steps=[]
for y in allys:
    c={k:pts(k,y) for k in ys if y in ys[k]};c={k:v for k,v in c.items() if v>0}
    for k,v in c.items():tot[k]+=v
    st=dict(name=f'{y}–{(y+1)%100:02d}',img='ball',counts=c)
    if y<2013:st['sp']=3.2   # Ferguson (and Mourinho's first spell) before 2013-14: fly through
    if not steps:st['club']={m['key']:dict(logo=m['key'],name='') for m in M}
    steps.append(st)
print(tot)

# --- flow version: no years. Every manager climbs from 0 along his own seasons (TAU s per season); when only Ferguson is left he speeds up (FAST s per season) until he wins.
TAU=1.5;FAST=.33;ALONE_AFTER=.8;DT=.05
seq={k:[pts(k,y) for y in ys[k]] for k in ys}
seq={k:[v for v in seq[k] if v>0] for k in seq}
done_t={k:len(seq[k])*TAU for k in seq};others_end=max(v for k,v in done_t.items() if k!='ferguson')
def curve(k):
    out=[];cum=0;t=0.0;i=0;seasons=seq[k];T=0
    # time -> season position
    def pos(t):
        if k!='ferguson':return min(len(seasons),t/TAU)
        t2=others_end+ALONE_AFTER
        if t<=t2:return min(len(seasons),t/TAU)
        p0=t2/TAU;return min(len(seasons),p0+(t-t2)/FAST)
    total_t=(others_end+ALONE_AFTER+(len(seasons)-(others_end+ALONE_AFTER)/TAU)*FAST) if k=='ferguson' else done_t[k]
    return pos,total_t
import math
ENDT=math.ceil(curve('ferguson')[1]/DT)*DT;curves=[]
for m in M:
    k=m['key'];pos,_=curve(k);cs=[0]+[sum(seq[k][:i+1]) for i in range(len(seq[k]))];arr=[]
    n=int(ENDT/DT)+2
    for j in range(n):
        p=pos(j*DT);i=min(len(seq[k])-1,int(p));f=min(1,p-i) if p<len(seq[k]) else 1;arr.append(cs[i]+(cs[i+1]-cs[i])*f)
    curves.append(arr)
print({m['key']:c[-1] for m,c in zip(M,curves)},'end',ENDT)
D=dict(title='MOST POINTS BY A MANAGER',titleSize=60,fx=True,noNames=True,trophyDir=H+'/tdir',logos=LOGO,flags={k:f'{H}/flags/{v}.png' for k,v in FLAG.items()},clubs=clubs,
  steps=[dict(name='',img='ball',counts={})],curve=curves,cdt=DT,intro=1.0,outro=1.2,fastRun=ENDT,slowPer=2.3,slowName='zzz',ballPts=20,ballSize=56,
  barMax=max(c[-1] for c in curves),barW=300,barMin=170,tileW=260,rh=196,pitch=232,row0=330,titleY=140,
  logo=os.path.abspath(H+'/../ucl/brand.png'),logoH=78,source='Top-flight league points at the club shown; partial seasons count only his own games.')
os.makedirs(H+'/out',exist_ok=True);dp=H+'/out/flow.json';json.dump(D,open(dp,'w'))
env=dict(os.environ,HTML='managers_flow.html');a=sys.argv[1:]
if '--stills' in a:
    env['STILLS']=a[a.index('--stills')+1];subprocess.run(['node',T+'/render2.mjs',dp,'/dev/null'],env=env,cwd=H+'/out');sys.exit()
subprocess.run(['node',T+'/events2.mjs',dp,H+'/out/flow_ev.json'],env=env,check=True)
subprocess.run(['node',T+'/render2.mjs',dp,H+'/out/flow_v.mp4'],env=env,check=True)
subprocess.run(['python3',T+'/flow_sfx.py',H+'/out/flow_ev.json',H+'/out/flow.wav'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i',H+'/out/flow_v.mp4','-i',H+'/out/flow.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',H+'/out/b-managers-flow.mp4'],check=True);print('wrote out/b-managers-flow.mp4')
