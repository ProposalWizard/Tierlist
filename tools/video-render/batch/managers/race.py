# Managers trophies, "most trophies" race style (tally/players.html engine). python3 race.py [--stills t1,t2]
# Rows = managers; each step = one competition: its trophies slide in beside each manager and are swallowed, the numbers rise, rows re-sort.
import json,os,sys,subprocess
H=os.path.dirname(os.path.abspath(__file__));T=os.path.abspath(H+'/../../tally')
DATA=json.load(open(H+'/trophies_data.json'))['managers']
CREST={'manunited':'manunited','tottenham':'tottenham','manchestercity':'manchestercity','chelsea':'chelsea','arsenal':'arsenal'}
LOGO={m['key']:(f"{H}/../badges/liverpool.png" if m['crest']=='liverpool' else f"{H}/../transfers/v3/crests/{m['crest']}.png") for m in DATA}
COL={'ferguson':'#c4202c','pochettino':'#1c3a8c','guardiola':'#5aa5de','mourinho':'#0a4fb3','klopp':'#e03a3e','arteta':'#e8a317'}
FLAG={'ferguson':'gb-sct','pochettino':'ar','guardiola':'es','mourinho':'pt','klopp':'de','arteta':'es'}
ORDER=[('pl','PREMIER LEAGUE'),('facup','FA CUP'),('leaguecup','LEAGUE CUP'),('shield','COMMUNITY SHIELD'),('cl','CHAMPIONS LEAGUE'),('uefasuper','UEFA SUPER CUP'),('cwc','CLUB WORLD CUP'),('cupwinners',"CUP WINNERS' CUP"),('intercontinental','INTERCONTINENTAL CUP'),('audi','AUDI CUP')]
clubs=[dict(code=m['key'],name=m['last'].upper(),color=COL[m['key']],badge=f"{H}/heads/{m['key']}.png") for m in DATA]
steps=[]
for i,(k,name) in enumerate(ORDER):
    counts={m['key']:dict(m['trophies']).get(k,0) for m in DATA};counts={a:b for a,b in counts.items() if b}
    st=dict(name=name,img=k,counts=counts)
    if i==0:st['club']={m['key']:dict(logo=m['key'],name='') for m in DATA}
    steps.append(st)
D=dict(title='MOST MANAGER TROPHIES',fx=True,noNames=True,trophyDir=H+'/tdir',logos=LOGO,flags={k:f'{H}/flags/{v}.png' for k,v in FLAG.items()},clubs=clubs,steps=steps,
  step=2.4,intro=.15,outro=1.2,barMax=40,barW=230,barMin=170,tileW=260,tx=835,tw=235,tmax=115,rh=196,pitch=232,row0=360,
  source='Trophies won as manager at the club shown. Pochettino: Audi Cup (pre-season tournament).')
os.makedirs(H+'/out',exist_ok=True);dp=H+'/out/race.json';json.dump(D,open(dp,'w'))
env=dict(os.environ,HTML='players.html')
a=sys.argv[1:]
if '--stills' in a:
    env['STILLS']=a[a.index('--stills')+1];subprocess.run(['node',T+'/render2.mjs',dp,'/dev/null'],env=env,cwd=H+'/out');sys.exit()
subprocess.run(['node',T+'/events2.mjs',dp,H+'/out/race_ev.json'],env=env,check=True)
subprocess.run(['node',T+'/render2.mjs',dp,H+'/out/race_v.mp4'],env=env,check=True)
subprocess.run(['python3',T+'/players_sfx.py',H+'/out/race_ev.json',H+'/out/race.wav'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i',H+'/out/race_v.mp4','-i',H+'/out/race.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',H+'/out/b-managers-race.mp4'],check=True);print('wrote out/b-managers-race.mp4')
