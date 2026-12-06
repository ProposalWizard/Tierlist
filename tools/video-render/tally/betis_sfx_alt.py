# Sound for the ALTERNATE Atletico v Betis video (disallowed goal + retaken penalty). No crowd noise.
# Original synthetic ticks/thumps/chimes + real Mixkit whistle. python3 betis_sfx_alt.py data_betis_alt.json out.wav
import numpy as np,json,sys,wave,subprocess
SR=44100;D=json.load(open(sys.argv[1]));G=D["goals"];n=len(G)
SFX="/home/user/Tierlist/docs/marketing/videos/c21-betis-atletico-assets/sfx/"
START,TRAVEL=1.5,1.0;LEN={"goal":2.8,"dis":4.6,"pen":5.5};BAN={"goal":1.5,"dis":3.6,"pen":4.5}
S=[];c=START
for i,e in enumerate(G):S.append(c);c+=LEN[e.get("type","goal")]
GT=[S[i]+TRAVEL for i in range(n)];GT[-1]=S[-1]+4.2
DUR=GT[-1]+5;N=int(DUR*SR);y=np.zeros(N);rng=np.random.default_rng(1)
def add(t0,x,v=1):
    i=int(t0*SR);j=min(N,i+len(x))
    if 0<=i<N:y[i:j]+=v*x[:j-i]
def env(L,a=.005,r=.5):
    t=np.arange(int(L*SR))/SR;return np.minimum(t/a,1)*np.exp(-t/r)
def tone(f,L,v=1,r=.3):
    t=np.arange(int(L*SR))/SR;return np.sin(2*np.pi*f*t)*env(L,.003,r)*v
def noise(L,lp=.2,r=.5):
    x=rng.standard_normal(int(L*SR));k=int(1/lp);x=np.convolve(x,np.ones(k)/k,'same');return x*env(L,.02,r)
def clip(name,rms=.2):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',SFX+name,'-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True).stdout,dtype=np.float32).astype(np.float64)
    return x*(rms/max(1e-6,np.sqrt((x**2).mean())))
W=clip("m614.mp3")
def whistle(t0,L=1.0,v=.9):
    x=W[:int(L*SR)].copy();b=int(.2*SR);x[-b:]*=np.linspace(1,0,b);x[:int(.005*SR)]*=np.linspace(0,1,int(.005*SR));add(t0,x,v)
def sad(t0,v=.35):  # falling tone: disappointment
    L=.9;t=np.arange(int(L*SR))/SR;f=420*np.exp(-t*1.1);ph=2*np.pi*np.cumsum(f)/SR
    add(t0,np.sin(ph)*np.minimum(1,t/.02)*np.exp(-t/.5)*v)
whistle(.15)
def ez3(x):
    x=min(1,max(0,x));return 4*x**3 if x<.5 else 1-(-2*x+2)**3/2
def minute_at(tt):
    if tt<START:return 0
    i=0
    while i<n-1 and tt>=S[i+1]:i+=1
    s0=S[i];prev=G[i-1]["min"] if i else 0;cur=G[i]["min"]
    if i<n-1:return prev+(cur-prev)*ez3((tt-s0)/TRAVEL)
    e=tt-s0
    if e<.8:return prev+(90-prev)*ez3(e/.8)
    k=min(1,max(0,(e-.8)/3.4));return 90+9*k**1.6
def shown(m):return int(m) if m<=90 else 90+min(9,int(m-90))
def hidden(tt):
    return any(0<=tt-GT[i]<BAN[G[i].get("type","goal")] for i in range(n))
last=0;tt=0.0
while tt<GT[-1]:
    sh=shown(minute_at(tt))
    if sh!=last and not hidden(tt):add(tt,tone(1500 if sh<=90 else 1000+(sh-90)*90,.04,.16 if sh<=90 else .4,.012))
    last=sh;tt+=1/600
def goalhit(t0,big=1.0):
    add(t0,tone(70,.5,.9*big,.25));add(t0,noise(.35,.1,.12),.5*big)
    for k,f in enumerate([523.25,659.25,783.99]):add(t0+.06*k,tone(f,.5,.18*big,.2))
for i,e in enumerate(G):
    ty=e.get("type","goal");t0=GT[i]
    if ty=="goal":goalhit(t0,1.0 if i<n-1 else 2.0)
    elif ty=="dis":goalhit(t0);whistle(t0+1.3,.9);sad(t0+1.45)
    else:
        whistle(t0,.5,.7);add(t0+.05,tone(70,.4,.5,.2))        # penalty given
        sad(t0+1.4,.4);add(t0+1.4,noise(.3,.1,.1),.25)          # miss
        whistle(t0+2.7,1.0)                                       # encroachment, retake
tw=GT[-1]-1.2;add(tw,noise(1.2,.01,1.0)*np.linspace(0,1,int(1.2*SR)),.5)
for f in [261.63,329.63,392.0,523.25]:add(GT[-1]+.05,tone(f,3.5,.18,1.4))
y/=max(1e-6,np.abs(y).max());y*=.8
y*=np.minimum(1,(DUR-np.arange(N)/SR)/1.0)
st=(np.stack([y,y],1)*32767).astype(np.int16)
w=wave.open(sys.argv[2],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(st.tobytes());w.close();print("ok",DUR)
