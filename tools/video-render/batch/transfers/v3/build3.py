# Transfer-probability short v3 (Mikey's 10 players, spotlight design). python3 build3.py stills t1,t2 | python3 build3.py
import json,os,sys,subprocess,numpy as np,wave
H=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H+'/../../..');T=R+'/tally'
META=json.load(open(H+'/meta.json'))
# key, first, last, from crest, from name, to crest, to name, spotlight colour, odds (PLACEHOLDER until Mikey gives the real ones)
L=[('endrick','Endrick','','realmadrid','Real Madrid','milan','AC Milan','#d6192e',45),
('lewandowski','Robert','Lewandowski','chicago','Chicago Fire','bayern','Bayern','#e0102f',14),
('schlotterbeck','Nico','Schlotterbeck','dortmund','Dortmund','barcelona','Barcelona','#c4286a',16),
('kdb','Kevin','De Bruyne','napoli','Napoli','psv','PSV','#e6262c',67),
('olise','Michael','Olise','bayern','Bayern','realmadrid','Real Madrid','#6f86c2',14),
('abde','Abde','Ezzalzouli','realbetis','Real Betis','psg','PSG','#2a52b8',22),
('raum','David','Raum','leipzig','Leipzig','manunited','Man United','#e2312a',56),
('vinicius','Vinícius','Júnior','realmadrid','Real Madrid','arsenal','Arsenal','#ee1c24',8),
('nusa','Antonio','Nusa','leipzig','Leipzig','psg','PSG','#2a52b8',44),
('watkins','Ollie','Watkins','alhilal','Al Hilal','manunited','Man United','#e2312a',30),
('dorgu','Patrick','Dorgu','manunited','Man United','realmadrid','Real Madrid','#6f86c2',0)]
PCT=json.load(open(H+'/pct.json')) if os.path.exists(H+'/pct.json') else {}
ORDER=['endrick','raum','nusa','schlotterbeck','lewandowski','kdb','vinicius','abde','watkins','olise','dorgu']
L=sorted(L,key=lambda r:ORDER.index(r[0]))
ps=[]
for k,fn,ln,fc,fnm,tc,tnm,col,pc in L:
    ps.append(dict(first=fn,last=ln,fromName=fnm,toName=tnm,fromCrest=f'{H}/crests/{fc}.png',toCrest=f'{H}/crests/{tc}.png',bg=col,bg2='#0b0d16',photoA=f'{H}/out/{k}_A.png',photoB=f'{H}/out/{k}_B.png',fa=META[k+'_A'],fb=META[k+'_B'],pct=PCT.get(k,pc),steps=[0],flash=['#ffffff',col,'#ffffff',col,'#ffffff']))
D=dict(style=5,players=ps,per=3.4,intro=.2,outro=1.0,flashAt=1.15,flashLen=.8,rise=[1.1,2.4],glitch=1,brandX=26,brandY=26,label='TRANSFER PROBABILITY',disclaimer='',brand=R+'/batch/ucl/brand.png',brandH=70)
VAR=os.environ.get('VARIANT','a')
VAR=os.environ.get('VARIANT','b')
if VAR=='b':D.update(pan=1,panDur=.75,title='TRANSFER RUMOURS')
dp=H+f'/out/transfers3{VAR}.json';json.dump(D,open(dp,'w'))
env=dict(os.environ,HTML='transfers.html');os.makedirs(H+'/out',exist_ok=True)
if len(sys.argv)>2:
    env['STILLS']=sys.argv[2];subprocess.run(['node',T+'/render2.mjs',dp,'/dev/null'],env=env,cwd=H+'/out');sys.exit()
subprocess.run(['node',T+'/render2.mjs',dp,H+f'/out/transfers3{VAR}_v.mp4'],env=env,cwd=H+'/out')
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
    add(t0+D['flashAt'],zap())
y=np.clip(y/max(1e-6,np.abs(y).max())*.85,-1,1);w=wave.open(H+f'/out/transfers3{VAR}.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes());w.close()
out=H+f'/out/b-transfers3{VAR}.mp4'
subprocess.run(['ffmpeg','-v','error','-y','-i',H+f'/out/transfers3{VAR}_v.mp4','-i',H+f'/out/transfers3{VAR}.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',out],check=True);print('wrote',out)
