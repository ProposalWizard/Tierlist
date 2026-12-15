# Transfer-probability short v3 (Mikey's 10 players, spotlight design). python3 build3.py stills t1,t2 | python3 build3.py
import json,os,sys,subprocess,numpy as np,wave
H=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H+'/../../..');T=R+'/tally'
META=json.load(open(H+'/meta.json'))
# The players come from a list file: python3 build5.py [lists/<name>.json] [stills t1,t2]   (default lists/transfers5.json)
# Each player: key (names the cutout files out/<key>_A.png and _B.png), first, last, fromCrest/toCrest (file name in crests/ without .png),
# fromName/toName (shown under the crests), color (spotlight), pct (given by Mikey), dx (sideways nudge px, + = right), sc (size, 1 = normal).
LIST=next((a for a in sys.argv[1:] if a.endswith('.json')),'lists/transfers5.json')
if LIST in sys.argv:sys.argv.remove(LIST)
LD=json.load(open(H+'/'+LIST));NAME=os.path.basename(LIST)[:-5]
L=[(p['key'],p['first'],p['last'],p['fromCrest'],p['fromName'],p['toCrest'],p['toName'],p['color'],p['pct']) for p in LD['players']]
DX={p['key']:p.get('dx',0) for p in LD['players']};SC={p['key']:p.get('sc',1) for p in LD['players']}
PCT={}
ORDER=[r[0] for r in L]
L=sorted(L,key=lambda r:ORDER.index(r[0]))
ps=[]
for k,fn,ln,fc,fnm,tc,tnm,col,pc in L:
    ps.append(dict(dx=DX.get(k,0),sc=SC.get(k,1),first=fn,last=ln,fromName=fnm,toName=tnm,fromCrest=f'{H}/crests/{fc}.png',toCrest=f'{H}/crests/{tc}.png',bg=col,bg2='#0b0d16',photoA=f'{H}/out/{k}_A.png',photoB=f'{H}/out/{k}_B.png',fa=META[k+'_A'],fb=META[k+'_B'],pct=PCT.get(k,pc),stuck=False,steps=[0],flash=['#ffffff',col,'#ffffff',col,'#ffffff']))
D=dict(style=5,players=ps,per=3.4,intro=.2,outro=1.0,flashAt=1.15,flashLen=.8,rise=[1.1,2.4],glitch=1,brandX=26,brandY=26,label=LD.get('label','TRANSFER PROBABILITY'),disclaimer='',brand=R+'/batch/ucl/brand.png',brandH=70)
VAR=os.environ.get('VARIANT','a')
VAR=os.environ.get('VARIANT','b')
if VAR=='b':D.update(pan=1,panDur=.75,title=LD.get('title','TRANSFER RUMOURS'))
dp=H+f'/out/{NAME}{VAR}.json';json.dump(D,open(dp,'w'))
env=dict(os.environ,HTML='transfers.html');os.makedirs(H+'/out',exist_ok=True)
if len(sys.argv)>2:
    env['STILLS']=sys.argv[2];subprocess.run(['node',T+'/render2.mjs',dp,'/dev/null'],env=env,cwd=H+'/out');sys.exit()
subprocess.run(['node',T+'/render2.mjs',dp,H+f'/out/{NAME}{VAR}_v.mp4'],env=env,cwd=H+'/out')
SR=44100;dur=D['intro']+len(ps)*D['per']+D['outro'];y=np.zeros(int(SR*dur)+SR)
def add(t,s):
    i=int(t*SR);y[i:i+len(s)]+=s[:len(y)-i]
def tick(f,l=.07):
    n=int(SR*l);t=np.arange(n)/SR;return .45*np.sin(2*np.pi*f*t)*np.exp(-t*40)
def riser(T):
    n=int(SR*T);t=np.arange(n)/SR;u=t/T;f=170*np.exp(np.log(11)*u**1.6);ph=2*np.pi*np.cumsum(f)/SR
    tone=np.sin(ph)+.35*np.sin(2*ph)+.2*np.sin(3*ph)
    rs=np.random.RandomState(9);nz=rs.randn(n);nz=nz-np.convolve(nz,np.ones(48)/48,'same')
    env=(.08+.92*u**1.7)*np.minimum(1,(T-t)/.03+0.001)
    y2=(.34*tone+.22*nz*u)*env
    tail=int(SR*.12);pop=np.zeros(n);pop[-tail:]=0
    return y2
def whoosh():
    n=int(SR*.32);x=np.random.RandomState(1).randn(n);k=np.hanning(n)**1.5;b=np.convolve(x,np.ones(60)/60,'same');return .5*b*k*3
def zap():
    n=int(SR*.8);t=np.arange(n)/SR;rs=np.random.RandomState(5);x=np.zeros(n)
    for i in range(0,n,int(SR*.04)):
        L2=int(SR*rs.uniform(.01,.04));x[i:i+L2]=np.sign(rs.randn(L2))*rs.uniform(.15,.5)
    return x*np.exp(-t*2.2)*np.where(np.sin(t*90)>-.3,1,.2)
for i,p in enumerate(ps):
    t0=D['intro']+i*D['per']
    if i>0:add(t0-.02,whoosh())
y=np.clip(y/max(1e-6,np.abs(y).max())*.85,-1,1);w=wave.open(H+f'/out/{NAME}{VAR}.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes());w.close()
out=H+f'/out/b-{NAME}{VAR}.mp4'
subprocess.run(['ffmpeg','-v','error','-y','-i',H+f'/out/{NAME}{VAR}_v.mp4','-i',H+f'/out/{NAME}{VAR}.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',out],check=True);print('wrote',out)
