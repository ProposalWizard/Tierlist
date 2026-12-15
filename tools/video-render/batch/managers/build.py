# Manager trophies short. python3 build.py [stills t1,t2]   Data: trophies_data.json, cutouts out/<key>.png, face boxes below.
import json,os,sys,subprocess,numpy as np,wave
H=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H+'/../..');T=R+'/tally'
DATA=json.load(open(H+'/trophies_data.json'))['managers']
FACE={'ferguson':(366,86,201,201),'pochettino':(205,62,194,194),'guardiola':(129,30,104,104),'mourinho':(357,59,150,150),'klopp':(113,31,147,147),'arteta':(184,85,209,209)}
COL={'ferguson':'#b3121f','pochettino':'#1c3a8c','guardiola':'#5aa5de','mourinho':'#0a4fb3','klopp':'#d6202b','arteta':'#e5191f'}
CREST={'liverpool':R+'/batch/badges/liverpool.png'}
LAB={'pl':'Premier League','facup':'FA Cup','leaguecup':'League Cup','shield':'Community Shield','cl':'Champions League','cupwinners':"Cup Winners' Cup",'uefasuper':'UEFA Super Cup','intercontinental':'Intercontinental Cup','cwc':'Club World Cup','audi':'Audi Cup'}
def timg(k):
    for d in (H+'/trophies',R+'/batch/trophies'):
        if os.path.exists(f'{d}/{k}.png'):return f'{d}/{k}.png'
    raise SystemExit('no trophy image '+k)
slides=[];t=0.0
for m in DATA:
    k=m['key'];n=len(m['trophies']);dur=max(3.3,.9+n*.42+1.3);fx,fy,fw,fh=FACE[k]
    slides.append(dict(type='mgr',first=m['first'],last=m['last'],club=m['club'],years=m['years'],crest=CREST.get(m['crest'],f"{R}/batch/transfers/v3/crests/{m['crest']}.png"),photo=f'{H}/out/{k}.png',face=dict(fx=fx,fy=fy,fw=fw,fh=fh),color=COL[k],
        trophies=[dict(img=timg(a),label=LAB[a],n=c) for a,c in m['trophies']],total=m['total'],note='Pre-season tournament, no official trophy' if k=='pochettino' else '',dur=dur,t0=t));t+=dur
rows=sorted([dict(name=f"{m['first']} {m['last']}".replace('Sir ',''),crest=[s for s in slides if s['last']==m['last']][0]['crest'],color=COL[m['key']],total=m['total'],star=m['key']=='pochettino',foot='*Audi Cup 2019, a pre-season tournament') for m in DATA],key=lambda r:-r['total'])
slides.append(dict(type='rank',rows=rows,dur=5.2,t0=t));t+=5.2
D=dict(brand=R+'/batch/ucl/brand.png',title='BEST PL MANAGERS',slides=slides,end=.8)
os.makedirs(H+'/out',exist_ok=True);dp=H+'/out/managers.json';json.dump(D,open(dp,'w'))
env=dict(os.environ,HTML='managers.html')
if len(sys.argv)>2 and sys.argv[1]=='stills':
    env['STILLS']=sys.argv[2];subprocess.run(['node',T+'/render2.mjs',dp,'/dev/null'],env=env,cwd=H+'/out');sys.exit()
subprocess.run(['node',T+'/render2.mjs',dp,H+'/out/managers_v.mp4'],env=env,cwd=H+'/out',check=True)
SR=44100;dur=t+D['end'];y=np.zeros(int(SR*dur)+SR)
def add(tt,s):
    i=int(tt*SR);y[i:i+len(s)]+=s[:len(y)-i]
def whoosh():
    n=int(SR*.32);x=np.random.RandomState(1).randn(n);k=np.hanning(n)**1.5;b=np.convolve(x,np.ones(60)/60,'same');return .5*b*k*3
def pop(f):
    n=int(SR*.22);tt=np.arange(n)/SR;return .5*np.sin(2*np.pi*f*tt*(1+.5*np.exp(-tt*30)))*np.exp(-tt*14)+.25*np.sin(2*np.pi*f*2*tt)*np.exp(-tt*25)
def ding(f=880):
    n=int(SR*.9);tt=np.arange(n)/SR;return .35*(np.sin(2*np.pi*f*tt)+.5*np.sin(2*np.pi*f*1.5*tt))*np.exp(-tt*4)
for i,s in enumerate(slides):
    if i>0:add(s['t0']-.02,whoosh())
    if s['type']=='mgr':
        for j,tr in enumerate(s['trophies']):add(s['t0']+.9+j*.42,pop(440*2**(min(j,8)/12*1.5)))
        add(s['t0']+.9+len(s['trophies'])*.42-.2,ding(1175))
    else:
        for j in range(len(s['rows'])):add(s['t0']+.5+j*.4,pop(330+j*40))
        add(s['t0']+.5+len(s['rows'])*.4+.4,ding(988))
y=np.clip(y/max(1e-6,np.abs(y).max())*.85,-1,1);w=wave.open(H+'/out/managers.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes());w.close()
out=H+'/out/b-managers.mp4'
subprocess.run(['ffmpeg','-v','error','-y','-i',H+'/out/managers_v.mp4','-i',H+'/out/managers.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',out],check=True);print('wrote',out)
