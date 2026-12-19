# Five giants, every trophy, race style (tally/players.html). python3 top5.py [--stills t1,t2]
# Counts: Wikipedia club pages read Dec 2026 (see HANDOFF note in chat); Bundesliga = 34 Bundesliga titles (1932 pre-Bundesliga title not counted).
import json,os,sys,subprocess
H=os.path.dirname(os.path.abspath(__file__));T=os.path.abspath(H+'/../../tally')
CL=[('manunited','MAN UNITED','#c4202c'),('realmadrid','REAL MADRID','#c0a040'),('bayern','BAYERN','#1d3f9a'),('milan','AC MILAN','#22222a'),('psg','PSG','#4aa0e6')]
# step: (key for the picture each club shows, name, counts)
LEAGUE=dict(manunited=20,realmadrid=36,bayern=34,milan=19,psg=14)
DOM=dict(manunited=13,realmadrid=20,bayern=21,milan=5,psg=16)
LCUP=dict(manunited=6,realmadrid=1,bayern=6,psg=9)        # EFL Cup, Copa de la Liga (1985), DFB-Ligapokal, Coupe de la Ligue
CL_=dict(manunited=3,realmadrid=15,bayern=6,milan=7,psg=2)
UEL=dict(manunited=1,realmadrid=2,bayern=1)
CWC=dict(manunited=1,bayern=1,milan=2,psg=1)
SUP=dict(manunited=1,realmadrid=6,bayern=2,milan=5,psg=2)
INT=dict(manunited=1,realmadrid=4,bayern=2,milan=3,psg=2)  # Intercontinental Cup + FIFA Intercontinental Cup (Real 3+1, PSG 2025+2026)
CWCUP=dict(manunited=1,realmadrid=5,bayern=2,milan=1)
steps=[dict(name='LEAGUE TITLE',img='pl',imgs=dict(manunited=['pl'],realmadrid=['laliga'],bayern=['bundesliga'],milan=['seriea'],psg=['ligue1']),counts=LEAGUE),
 dict(name='DOMESTIC CUP',img='facup',imgs=dict(manunited=['facup'],realmadrid=['copadelrey'],bayern=['dfbpokal'],milan=['coppaitalia'],psg=['coupefrance']),counts=DOM),
 dict(name='LEAGUE CUP',img='leaguecup',imgs=dict(manunited=['leaguecup'],realmadrid=['copaliga'],bayern=['ligapokal'],psg=['coupeligue']),counts=LCUP),
 dict(name='CHAMPIONS LEAGUE',img='cl',counts=CL_),dict(name='EUROPA LEAGUE',img='uel',counts=UEL),dict(name="CUP WINNERS' CUP",img='cupwinners',counts=CWC),
 dict(name='UEFA SUPER CUP',img='uefasuper',counts=SUP),dict(name='INTERCONTINENTAL CUP',img='intercontinental',counts=INT),dict(name='CLUB WORLD CUP',img='cwc',counts=CWCUP)]
clubs=[dict(code=c,name=n,color=col,badge=H+'/../transfers/v3/crests/'+c+'.png') for c,n,col in CL]
D=dict(brand=H+'/../ucl/brand.png',brandH=104,title='MOST TROPHIES',fx=False,noNames=True,trophyDir=H+'/tdir5',logos={},flags={},clubs=clubs,steps=steps,
  step=2.6,intro=.15,outro=1.2,barMax=89,barW=330,barMin=120,tileW=260,tx=835,tw=235,tmax=115,rh=210,pitch=250,row0=390,
  source='Source: Wikipedia, to 2025-26. Super cups not counted.')
os.makedirs(H+'/out',exist_ok=True);dp=H+'/out/top5.json';json.dump(D,open(dp,'w'))
env=dict(os.environ,HTML='players.html');a=sys.argv[1:]
if '--stills' in a:
    env['STILLS']=a[a.index('--stills')+1];subprocess.run(['node',T+'/render2.mjs',dp,'/dev/null'],env=env,cwd=H+'/out');sys.exit()
subprocess.run(['node',T+'/events2.mjs',dp,H+'/out/top5_ev.json'],env=env,check=True)
subprocess.run(['node',T+'/render2.mjs',dp,H+'/out/top5_v.mp4'],env=env,check=True)
subprocess.run(['python3',T+'/players_sfx.py',H+'/out/top5_ev.json',H+'/out/top5.wav'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i',H+'/out/top5_v.mp4','-i',H+'/out/top5.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',H+'/out/b-top5.mp4'],check=True);print('wrote out/b-top5.mp4')
