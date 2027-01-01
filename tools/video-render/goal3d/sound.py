"""sound.py OUT.wav [goal] : our own match sound (public/sfx), timed to goal_<goal>.ts. No music, nothing from anyone else's video."""
import sys,subprocess,numpy as np
from scipy.signal import fftconvolve
MB='mbappe' in sys.argv[2:];R2='rashford2' in sys.argv[2:];MA='mainoo' in sys.argv[2:];SR=44100;D=28.5 if MB else 27.6 if R2 else 29.4 if MA else 23.1;S='/home/user/Tierlist/public/sfx/';x=np.zeros((int(SR*D),2),np.float32);R=np.random.default_rng(3)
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
    x+=b*env(n,(0,1.05),(5,1.05),(7.4,1.3),(9.2,1.5),(11.5,1.9),(11.9,2.1),(12.4,1.7),(12.55,.55),(18.4,.7),(18.6,1.1),(20,1.1),(20.15,.28),(22.9,.28),(23.25,1.5),(28.5,1.3))
    soft=ld('kick-soft.mp3',-17);hard=ld('kick-hard.mp3',-10);ps=ld('match-pass.mp3',-15);net=ld('goal-net.mp3',-13);ch=level(ld('crowd-cheer-stadium.mp3',-13),.5);hd=ld('match-header.mp3',-13);W=lambda w:12.9+(w-3.72)/1.26*5.6;C=lambda w:18.5+(w-4.68)/.44
    add(.05,soft,.8);add(.27,tone(95,.3,.3,16,-40))
    for t,g in((.44,.6),(0.98,0.48),(1.24,0.48),(1.76,0.60),(2.72,0.48),(3.20,0.48),(3.74,0.48),(4.32,0.48),(4.88,0.48),(6.17,.9),(9.69,.5)):add(t,soft,g)
    add(5.33,ps);add(7.48,ps,1.15);add(9.17,hd);add(10.37,soft,1.1);add(11.74,hard);add(12.11,soft,.8);m=int(1.1*SR);add(11.85,ch[:m],env(m,(0,0),(.15,.9),(.6,.8),(.73,0),(1.1,0)))
    add(W(4.49),ld('kick-hard.mp3',-11,.6));add(W(4.82),tone(70,.4,.3,10,-30));add(C(4.88),ld('kick-soft.mp3',-16,.7));add(C(5.25),ld('goal-net.mp3',-13,.85))
    for t in(2.3,4.3,7.5,9.3,11.85,13.1,14.8,16.5,18.6,20.2):add(t-.07,noise(.24,500,3200,.17));add(t+.1,tone(150,.16,.13,24))
    for t in(12.9,18.5,20.1,25.2):add(t-.16,noise(.34,2600,300,.2))
    for i in range(3):t=20.65+.82*i;add(t,tone(62,.55,.5,8,-30));add(t,tone(660+110*i,.16,.13,22));add(t+.28,tone(55,.4,.26,10,-20))
    add(21.8,noise(1.4,200,5200,.16));add(23.2,tone(52,1.,.55,4,-14));add(23.02,noise(.5,900,5200,.25))
    for k,q in enumerate((523.25,659.25,783.99,1046.5)):add(23.25+k*.05,tone(q,.9,.07,4))
elif R2:
    x+=b*env(n,(0,1.05),(3.6,1.1),(6.7,1.3),(9.6,1.6),(11.1,1.9),(11.5,2.1),(11.85,1.7),(12.0,.55),(17.5,.7),(17.7,1.1),(19.1,1.1),(19.25,.28),(22.0,.28),(22.35,1.5),(27.6,1.3))
    soft=ld('kick-soft.mp3',-17);hard=ld('kick-hard.mp3',-10);ps=ld('match-pass.mp3',-15);net=ld('goal-net.mp3',-13);ch=level(ld('crowd-cheer-stadium.mp3',-13),.5);W=lambda w:12+(w-10.42)/1.04*5.6;C=lambda w:17.6+(w-11.46)/.44
    for t,g in((.38,.8),(2.85,.5),(3.68,.8),(6.72,.7),(8.08,.8),(8.8,.8)):add(t,soft,g)
    add(2.06,ps,1.2);add(9.61,ps,1.1);add(11.135,hard);add(11.77,net);m=int(.6*SR);add(11.55,ch[:m],env(m,(0,0),(.12,.9),(.38,.9),(.6,0)))
    add(W(11.135),ld('kick-hard.mp3',-11,.6));add(C(11.78),ld('goal-net.mp3',-13,.85))
    for t in(2.3,4.3,7.2,11.15,12.2,13.9,15.6,17.7,19.3):add(t-.07,noise(.24,500,3200,.17));add(t+.1,tone(150,.16,.13,24))
    for t in(12.0,17.6,19.2,24.3):add(t-.16,noise(.34,2600,300,.2))
    for i in range(3):t=19.75+.82*i;add(t,tone(62,.55,.5,8,-30));add(t,tone(660+110*i,.16,.13,22));add(t+.28,tone(55,.4,.26,10,-20))
    add(20.9,noise(1.4,200,5200,.16));add(22.3,tone(52,1.,.55,4,-14));add(22.12,noise(.5,900,5200,.25))
    for k,q in enumerate((523.25,659.25,783.99,1046.5)):add(22.35+k*.05,tone(q,.9,.07,4))
elif MA:
    x+=b*env(n,(0,1.05),(3.6,1.1),(7.7,1.25),(10.9,1.6),(12.3,1.9),(12.94,2.1),(13.65,1.7),(13.8,.55),(19.3,.7),(19.5,1.1),(20.9,1.1),(21.05,.28),(23.8,.28),(24.15,1.5),(29.4,1.3))
    soft=ld('kick-soft.mp3',-17);hard=ld('kick-hard.mp3',-10);ps=ld('match-pass.mp3',-15);net=ld('goal-net.mp3',-13);ch=level(ld('crowd-cheer-stadium.mp3',-13),.5);hd=ld('match-header.mp3',-13);W=lambda w:13.8+(w-12.22)/1.04*5.6;C=lambda w:19.4+(w-13.26)/.44
    for t,g in((.02,.8),(.33,.5),(1.92,.6),(2.63,.45),(3.25,.5),(6.64,.7),(7.73,.8),(8.23,.5),(8.72,.5),(9.15,.5),(9.7,.5),(10.25,.5)):add(t,soft,g)
    add(.75,ps,1.05);add(1.37,hd,.8);add(3.61,ld('kick-hard.mp3',-12));add(10.92,ps,1.1);add(11.89,ps,1.15);add(12.94,hard);add(13.56,net);m=int(.6*SR);add(13.34,ch[:m],env(m,(0,0),(.12,.9),(.32,.9),(.54,0),(.6,0)))
    add(W(12.94),ld('kick-hard.mp3',-11,.6));add(C(13.56),ld('goal-net.mp3',-13,.85))
    for t in(2.3,4.3,8.3,12.98,14.0,15.7,17.4,19.5,21.1):add(t-.07,noise(.24,500,3200,.17));add(t+.1,tone(150,.16,.13,24))
    for t in(13.8,19.4,21.0,26.1):add(t-.16,noise(.34,2600,300,.2))
    for i in range(3):t=21.55+.82*i;add(t,tone(62,.55,.5,8,-30));add(t,tone(660+110*i,.16,.13,22));add(t+.28,tone(55,.4,.26,10,-20))
    add(22.7,noise(1.4,200,5200,.16));add(24.1,tone(52,1.,.55,4,-14));add(23.92,noise(.5,900,5200,.25))
    for k,q in enumerate((523.25,659.25,783.99,1046.5)):add(24.15+k*.05,tone(q,.9,.07,4))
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
m=int(5.2*SR);c2=np.concatenate([ch,ch[int(.4*len(ch)):]]) if len(ch)<m else ch;m=min(m,len(c2));add(23.22 if MB else 22.32 if R2 else 24.12 if MA else 17.92,c2[:m],env(m,(0,0),(.15,1),(3.2,.8),(5.2,.55)))
x[-int(.12*SR):]*=np.linspace(1,0,int(.12*SR))[:,None];x=np.tanh(x*1.05)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-14.5:TP=-1.5:LRA=14',"-ar","44100",sys.argv[1]],input=x.astype(np.float32).tobytes())
