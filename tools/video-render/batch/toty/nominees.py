"""Nominee by nominee video. python3 nominees.py st [stills t1,t2]"""
import os,sys,json,subprocess,wave,importlib,numpy as np
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));R=H+'/../../../../';C=R+'.recordings/toty26/';T=H+'/../../tally';PK=sys.argv[1];A=sys.argv[2:]
MEN=importlib.import_module('nominees_'+PK).MEN;M=json.load(open(C+'cut26/meta.json'));os.makedirs(C+'full',exist_ok=True);p=os.path.abspath
CR=R+'.recordings/clubrace/trophies/';TR={'bundesliga':CR+'bundesliga.png','pokal':CR+'pokal.png','gsuper':CR+'supercup.png','interc':H+'/../managers/trophies/intercontinental.png'}
men=[]
for k,name,short,b,fl,col,(g,a,n),tro,did in MEN:
    im=Image.open(C+('mia/m.png' if k=='lionelmessi' else f'cut/{k}.webp')).convert('RGBA');im.crop(im.getbbox()).save(C+f'full/{k}.png');f=M[k]
    men.append(dict(n=k,name=name,short=short,cut=p(C+f'full/{k}.png'),img=p(C+f'cut26/{k}.png'),f=f,cf=f,badge=p(H+f'/../badges/{b}.png'),flag=p(H+f'/../flags/{fl}.png'),col=col,goals=g,assists=a,games=n,trophies=[dict(img=p(TR.get(t,H+f'/../trophies/{t}.png')),name=x) for t,x in tro],did=did))
D=dict(font=p(R+'.recordings/fonts/Poppins-ExtraBold.ttf'),brand=p(H+'/../ucl/brand.png'),men=men,pos={'st':'Striker'}[PK],slot={'st':9}[PK],t0=2.9,per=2.65,speed=1);D['dur']=D['t0']+D['per']*len(men)+2.0      # Mikey, 31 Dec 2026: quicker twice: 4.4, 3.3, now 2.65 s a man, and the end cuts within 2 s of the nine showing
dp=H+f'/out/nominees_{PK}.json';json.dump(D,open(dp,'w'));env=dict(os.environ,HTML='nominee.html');V=H+f'/out/nom_{PK}_v.mp4'
if A:env['STILLS']=A[1];subprocess.run(['node',T+'/render2.mjs',dp,'/dev/null'],env=env,cwd=H+'/out');sys.exit()
# three parts side by side, then joined
F=int(np.ceil(D['dur']*30));cut=[round(F*i/3) for i in range(4)];ps=[]
for i in range(3):ps.append(subprocess.Popen(['node',T+'/render2.mjs',dp,V+f'.{i}.mp4'],env=dict(env,FROM=str(cut[i]),TO=str(cut[i+1])),cwd=H+'/out'))
assert all(q.wait()==0 for q in ps)
open(V+'.txt','w').write(''.join(f"file '{V}.{i}.mp4'\n" for i in range(3)));subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',V+'.txt','-c','copy',V],check=True)
SR=44100;y=np.zeros(int(SR*(D['dur']+1)))
def add(t,s):
    i=int(t*SR);y[i:i+len(s)]+=s[:max(0,len(y)-i)]
def tick(f,l=.08,a=.4):
    t=np.arange(int(SR*l))/SR;return a*np.sin(2*np.pi*f*t)*np.exp(-t*35)
def bell(f,a=.4,l=.7):
    t=np.arange(int(SR*l))/SR;return a*(np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.01*t)+.25*np.sin(2*np.pi*f*3.02*t))*np.exp(-t*7)
def whoosh(l=.32,a=.5):
    n=int(SR*l);x=np.random.RandomState(1).randn(n);k=np.hanning(n)**1.5;return a*np.convolve(x,np.ones(60)/60,'same')*k*3
tb=np.arange(int(SR*.5))/SR;thump=.7*np.sin(2*np.pi*(55*tb+6.7*(1-np.exp(-tb*18))))*np.exp(-tb*9)
for i in range(11):add(.02+i*.065,tick(480+i*45,.07,.3))          # positions pop in, the slot lights up, fall into it
add(.95,bell(988,.4));u=np.arange(int(SR*.65))/SR;add(D['t0']-.7,.3*np.sin(2*np.pi*(170*u+520*u**2.6))*(.1+.9*(u/.65)**1.6))
add(.02,thump)
for i,m in enumerate(men):
    s=D['t0']+i*D['per'];z=0 if i else .18
    if i:add(s-.06,whoosh(.42,.8));add(s+.3,thump*.8)
    else:add(s-.05,whoosh(.4,.7));add(s+.05,thump)
    for j in range(12):add(s+.12+z+.42*(j/12)**1.6,tick(620+j*28,.03,.15))        # numbers rolling
    for j in range(len(m['trophies'])):add(s+.3+z*1.4+j*.07,bell(988*2**(j*2/12),.26))
    for j in range(len(m['did'])):add(s+.36+z*2+j*.09,tick(740+j*110,.08,.24))
s=D['t0']+len(men)*D['per'];add(s-.26,whoosh(.55,.7));add(s+.05,thump)
for i in range(9):add(s+.08+i*.035,tick(480+i*45,.08,.32))
add(s+.5,bell(880,.35))
y=np.clip(y/np.abs(y).max()*.85,-1,1);w=wave.open(V+'.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes());w.close()
out=H+f'/out/b-toty-{PK}-nominees.mp4';subprocess.run(['ffmpeg','-v','error','-y','-i',V,'-i',V+'.wav','-c:v','copy','-af','loudnorm=I=-14:TP=-1.5:LRA=11,volume=3.2dB,alimiter=limit=0.82:level=0,aresample=44100','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',out],check=True);print('wrote',out,D['dur'])
