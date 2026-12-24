# Sound for players.html videos (no music): rising blips per trophy, fanfare at the end. python3 players_sfx.py events.json out.wav
import json,sys,numpy as np
from scipy.io import wavfile
sr=44100
ev=json.load(open(sys.argv[1])); dur=ev["dur"]
N=int(sr*(dur+1)); sfx=np.zeros(N,np.float32)
def add(t,x,g=1.0):
    i=int(t*sr); j=min(N,i+len(x)); 
    if i<N: sfx[i:j]+=x[:j-i]*g
def tone(f0,f1,d,tri=.35):
    n=int(d*sr); t=np.arange(n)/sr; f=f0+(f1-f0)*(t/d); ph=2*np.pi*np.cumsum(f)/sr
    w=np.sin(ph)*(1-tri)+tri*(2/np.pi)*np.arcsin(np.sin(ph))
    env=np.minimum(1,t/.004)*np.exp(-t/(d*.35)); return (w*env).astype(np.float32)
roots=[392.0,440.0,523.25,587.33,659.25,698.46]  # a different note for each player (G A C D E)
from scipy.signal import butter,lfilter
def gulp(d=.11,f0=330,f1=85):
    # a swallowed "glomp": a low tone that drops fast, with a little wet click on the front
    n=int(d*sr); t=np.arange(n)/sr; f=f1+(f0-f1)*np.exp(-t/(d*.28)); ph=2*np.pi*np.cumsum(f)/sr
    env=np.minimum(1,t/.003)*np.exp(-t/(d*.4)); x=np.sin(ph)*env+.35*np.sin(2*ph)*env*env
    return x.astype(np.float32)
def crunch(d=.05,seed=0):
    n=int(d*sr); t=np.arange(n)/sr; nz=np.random.RandomState(seed).randn(n).astype(np.float32)
    b,a=butter(2,[900/(sr/2),4200/(sr/2)],"band"); y=lfilter(b,a,nz)*np.exp(-t/(d*.3))
    return (y/max(1e-6,np.abs(y).max())).astype(np.float32)
def smack(d=.035):
    n=int(d*sr); t=np.arange(n)/sr; return (np.sin(2*np.pi*(1800-9000*t)*t)*np.exp(-t/(d*.35))).astype(np.float32)
# FLOW sound: a soft rising bed that follows how fast points are being gained, sparse quiet blips (never a rattle), a small whoosh on every overtake
rate=np.array(ev["rate"],np.float32); rate=rate/max(1e-6,rate.max()); T0=dur-ev["dur"]+0
tt_=np.arange(N)/sr; t_start=ev["start"]-(len(rate)/10.0)
r_i=np.interp(tt_,t_start+np.arange(len(rate))/10.0+.05,rate,left=0,right=0).astype(np.float32)
lead=np.clip((tt_-t_start)/(len(rate)/10.0),0,1)
f=180*2**(1.6*lead); ph=2*np.pi*np.cumsum(f)/sr
r_s=np.convolve(r_i,np.ones(int(.12*sr))/int(.12*sr),'same').astype(np.float32)          # follow the real gaining: silent while the bars hold, loud while they eat
amp=.9*(0.025*np.clip(r_s*40,0,1)+0.05*r_s)                                          # 10 % quieter than before (Mikey, 14 Dec)
bed=(np.sin(ph)*.6+np.sin(2*ph)*.25).astype(np.float32)*amp*np.minimum(1,(tt_)/1.0)
sfx+=bed*(tt_<ev["start"]+.1)
last=-9
for e in sorted(ev["balls"],key=lambda x:x["t"]):
    if e["t"]-last>=.32:
        last=e["t"]; r=roots[e["p"]%len(roots)]; add(e["t"],tone(r*2,r*2*1.02,.09,.2),.07)
b2,a2=butter(2,[500/(sr/2),4000/(sr/2)],"band")
for t in ev["swaps"]:
    n=int(.35*sr); tt=np.arange(n)/sr; nz=np.random.RandomState(int(t*100)).randn(n).astype(np.float32)
    add(t-.1,lfilter(b2,a2,nz)*np.sin(np.pi*np.minimum(1,tt/.35))*.5,.10)
# winner: rising whoosh, fanfare chord, sparkles, crowd
t0=ev["start"];ws=ev.get("ws",1)   # winSpeed: the ending can be played faster (rule: about 1.2 s on the winner)
n=int(1.0*sr); tt=np.arange(n)/sr; noise=np.random.RandomState(1).randn(n).astype(np.float32)
from scipy.signal import butter,lfilter
b,a=butter(2,[600/(sr/2),5000/(sr/2)],"band"); wh=lfilter(b,a,noise)*np.minimum(1,tt/.5)*np.exp(-np.maximum(0,tt-.5)*8)
add(t0-.15,wh,.10)
def chord(fs,d,g):
    n=int(d*sr); t=np.arange(n)/sr; x=np.zeros(n,np.float32)
    for f in fs:
        for h,a in ((1,1),(2,.5),(3,.33),(4,.2)): x+=a*np.sin(2*np.pi*f*h*t).astype(np.float32)/ (1+h*.3)
    env=np.minimum(1,t/.01)*np.exp(-t/(d*.45)); return x*env/len(fs)*g
for i,f in enumerate([523.25,659.25,783.99,1046.5]): add(t0+i*.11/ws,tone(f,f,.5,.5),.16)
add(t0+.5/ws,chord([261.63,329.63,392.0,523.25,659.25,698.46],2.2,1.0),.22)
rs=np.random.RandomState(7)
for i in range(18): f=1400*2**(rs.rand()*1.6); add(t0+.5/ws+i*.09/ws+rs.rand()*.05,tone(f,f*1.01,.35,.1),.05)
n=int(2.6*sr); tt=np.arange(n)/sr; nz=np.random.RandomState(3).randn(n).astype(np.float32)
b,a=butter(2,[400/(sr/2),3500/(sr/2)],"band"); cr=lfilter(b,a,nz)*np.minimum(1,tt/.25)*np.exp(-np.maximum(0,tt-1.0)*1.6)
add(t0+.3/ws,cr,.10)
if ws>1:
    F=int(.35*sr);e=int(dur*sr);sfx[e-F:e]*=np.linspace(1,0,F);sfx[e:]=0   # short ending: fade out, no hard cut
pk=np.abs(sfx).max();print("sfx peak",pk)
mix=np.tanh(np.stack([sfx,sfx],1)*2.4)*0.9
wavfile.write(sys.argv[2],sr,(mix*32767).astype(np.int16))
