"""sound.py OUT.wav [goal] : our own match sound (public/sfx), timed to goal_<goal>.ts. No music, nothing from anyone else's video."""
import sys,subprocess,numpy as np
from scipy.signal import fftconvolve
MB='mbappe' in sys.argv[2:];SR=44100;D=22.6 if MB else 23.1;S='/home/user/Tierlist/public/sfx/';x=np.zeros((int(SR*D),2),np.float32);R=np.random.default_rng(3)
def ld(f,db,rate=1.):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',S+f,'-af',f'asetrate={int(44100*rate)},aresample={SR}' if rate!=1 else 'anull','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy();k=np.abs(a).max();i=int(np.argmax(np.abs(a).max(1)>.06*k));a=a[i:];r=np.sqrt((a[:SR]**2).mean());return a*(10**(db/20)/r)
def add(t,a,g=1.):
    i=int(t*SR);
    if i<0:a=a[-i:];i=0
    n=min(len(a),len(x)-i)
    if n>0:x[i:i+n]+=a[:n]*(g if np.isscalar(g) else g[:n])
def env(n,*k):return np.interp(np.arange(n)/SR,[q[0] for q in k],[q[1] for q in k])[:,None].astype(np.float32)
def noise(d,f0,f1,g=.2):     # a swish: filtered noise sweeping from f0 to f1
    n=int(d*SR);w=R.standard_normal(n);y=np.zeros(n);l=b=0.;
    for i in range(n):
        u=i/n;f=2*np.sin(np.pi*(f0+(f1-f0)*u)/SR);l+=f*b;h=w[i]-l-.7*b;b+=f*h;y[i]=b
    y*=np.sin(np.pi*np.linspace(0,1,n))**1.4;y*=g/np.abs(y).max();return np.repeat(y[:,None],2,1).astype(np.float32)
def tone(f,d,g,fall=6,slide=0):n=int(d*SR);t=np.arange(n)/SR;y=np.sin(2*np.pi*(f*t+slide*t*t/2))*np.exp(-t*fall)*g;return np.repeat(y[:,None],2,1).astype(np.float32)
def level(a,k=.8):     # even out a recording that swells and dies, so it can sit under everything
    w=int(.5*SR);e=np.sqrt(np.maximum(0,fftconvolve((a**2).mean(1).astype(np.float64),np.ones(w)/w,'same')))+1e-5;e/=np.median(e);return a*(np.clip(e,.08,9)**-k)[:,None].astype(np.float32)
bed=level(ld('match-crowd.mp3',-25));bed*=10**(-24/20)/np.sqrt((bed**2).mean());n=len(x);b=np.zeros_like(x);p=0;f=int(.5*SR)
while p<n:
    a=bed.copy();a[:f]*=np.linspace(0,1,f)[:,None];a[-f:]*=np.linspace(1,0,f)[:,None];m=min(len(a),n-p);b[p:p+m]+=a[:m];p+=len(a)-f
b[:f]+=bed[-f:]*np.linspace(1,0,f)[:,None]
if MB:
    x+=b*env(n,(0,1),(3.7,1.1),(5.8,1.7),(6.3,2.0),(6.95,1.6),(7.05,.55),(12.5,.7),(12.7,1.1),(14.1,1.1),(14.25,.28),(17.0,.28),(17.35,1.5),(22.6,1.3))
    soft=ld('kick-soft.mp3',-17);hard=ld('kick-hard.mp3',-10);net=ld('goal-net.mp3',-13);ch=level(ld('crowd-cheer-stadium.mp3',-13),.5);hd=ld('match-header.mp3',-13);A=lambda w:(w-.6)/.66;W=lambda w:7+(w-3.72)/1.26*5.6;C=lambda w:12.6+(w-4.68)/.44
    add(A(1.92),hd);add(A(2.46),soft,.5);add(A(3.04),soft,1.1);add(A(4.49),hard);add(A(4.84),soft,.7);m=int(1.1*SR);add(6.3,ch[:m],env(m,(0,0),(.15,.9),(.62,.8),(.75,0),(1.1,0)))
    add(W(4.49),ld('kick-hard.mp3',-11,.6));add(W(4.82),tone(70,.4,.3,10,-30));add(C(4.88),ld('kick-soft.mp3',-16,.7));add(C(5.25),ld('goal-net.mp3',-13,.85))
    for t in(2.35,3.95,6.0,7.2,8.9,10.6,12.7,14.3):add(t-.07,noise(.24,500,3200,.17));add(t+.1,tone(150,.16,.13,24))
    for t in(7.0,12.6,14.2,19.3):add(t-.16,noise(.34,2600,300,.2))
    for i in range(3):t=14.75+.82*i;add(t,tone(62,.55,.5,8,-30));add(t,tone(660+110*i,.16,.13,22));add(t+.28,tone(55,.4,.26,10,-20))
    add(15.9,noise(1.4,200,5200,.16));add(17.3,tone(52,1.,.55,4,-14));add(17.12,noise(.5,900,5200,.25))
    for k,q in enumerate((523.25,659.25,783.99,1046.5)):add(17.35+k*.05,tone(q,.9,.07,4))
else:
    x+=b*env(n,(0,1),(4,1),(6.2,1.7),(7,1.9),(8.3,1.2),(8.45,.55),(13,.7),(13.4,1.1),(14.75,1.1),(14.9,.28),(17.6,.28),(17.95,1.5),(23.1,1.3))
    soft=ld('kick-soft.mp3',-17);hard=ld('kick-hard.mp3',-10);ps=ld('match-pass.mp3',-15);net=ld('goal-net.mp3',-13);ch=level(ld('crowd-cheer-stadium.mp3',-13),.5);hd=ld('match-header.mp3',-14)
    add(0,hd);add(1.95,ps)
    for t,g in((2.75,1),(3.35,.6),(3.95,.7),(4.75,.8),(5.5,.7)):add(t,soft,g)
    add(6.25,hard);add(7.1,tone(1180,.5,.16,9)+tone(1745,.5,.10,12)+tone(420,.5,.12,16));add(7.34,net);m=int(1.6*SR);add(7.2,ch[:m],env(m,(0,0),(.12,1),(1.0,.9),(1.35,0),(1.6,0)))
    W=lambda t:8.37+(t-4.15)/2.25*5.06
    for w,g in((4.75,.7),(5.5,.6)):add(W(w),ld('kick-soft.mp3',-17,.62),g)
    add(W(6.25),ld('kick-hard.mp3',-11,.6));C=lambda w:13.43+(w-6.68)/.66
    add(C(7.1),tone(1180,.5,.15,9)+tone(1745,.5,.09,12)+tone(420,.5,.12,16));add(C(7.34),ld('goal-net.mp3',-13,.85));
    for t in(2.5,4.45,6.8,8.55,10.2,11.75,13.5,14.9):add(t-.07,noise(.24,500,3200,.17));add(t+.1,tone(150,.16,.13,24))
    for t in(8.37,13.43,14.8,19.9):add(t-.16,noise(.34,2600,300,.2))
    for i in range(3):t=15.35+.82*i;add(t,tone(62,.55,.5,8,-30));add(t,tone(660+110*i,.16,.13,22));add(t+.28,tone(55,.4,.26,10,-20))
    add(16.5,noise(1.4,200,5200,.16));add(17.9,tone(52,1.,.55,4,-14));add(17.72,noise(.5,900,5200,.25));
    for k,q in enumerate((523.25,659.25,783.99,1046.5)):add(17.95+k*.05,tone(q,.9,.07,4))
m=int(5.2*SR);c2=np.concatenate([ch,ch[int(.4*len(ch)):]]) if len(ch)<m else ch;m=min(m,len(c2));add(17.32 if MB else 17.92,c2[:m],env(m,(0,0),(.15,1),(3.2,.8),(5.2,.55)))
x[-int(.12*SR):]*=np.linspace(1,0,int(.12*SR))[:,None];x=np.tanh(x*1.05)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-14.5:TP=-1.5:LRA=14',"-ar","44100",sys.argv[1]],input=x.astype(np.float32).tobytes())
