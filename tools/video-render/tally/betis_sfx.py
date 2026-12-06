# Sound for the Atletico v Betis video: clock ticks, goal hits, crowd, final roar. python3 betis_sfx.py data_betis.json out.wav
import numpy as np,json,sys,wave
SR=44100;D=json.load(open(sys.argv[1]));G=D["goals"];n=len(G)
START,SLOT,TRAVEL=2.4,2.8,1.0
GT=[START+i*SLOT+TRAVEL for i in range(n)];GT[-1]=START+(n-1)*SLOT+4.2
DUR=GT[-1]+5;N=int(DUR*SR);y=np.zeros(N)
rng=np.random.default_rng(1)
def add(t0,x,v=1):
    i=int(t0*SR);j=min(N,i+len(x));
    if i<N:y[i:j]+=v*x[:j-i]
def env(L,a=.005,r=.5):
    t=np.arange(int(L*SR))/SR;return np.minimum(t/a,1)*np.exp(-t/r)
def tone(f,L,v=1,r=.3):
    t=np.arange(int(L*SR))/SR;return np.sin(2*np.pi*f*t)*env(L,.003,r)*v
def noise(L,lp=.2,r=.5):
    x=rng.standard_normal(int(L*SR));k=int(1/lp);x=np.convolve(x,np.ones(k)/k,'same');return x*env(L,.02,r)
# clock ticks while the clock runs (travel windows) and the stoppage-time crawl
for i in range(n):
    s0=START+i*SLOT
    if i<n-1:
        for k in range(int(TRAVEL/.08)):add(s0+k*.08,tone(1400,.03,.12,.01))
    else:
        for k in range(int(.8/.08)):add(s0+k*.08,tone(1400,.03,.12,.01))
        for m in range(9):add(s0+.8+m*(3.4/9),tone(900+m*60,.12,.35,.06))
# goal hit: low thump + rising sting + crowd swell, bigger at the end
for i,t0 in enumerate(GT):
    big=1.0 if i<n-1 else 2.0
    add(t0,tone(70,.5,.9*big,.25));add(t0,noise(.35,.1,.12),.5*big)
    for k,f in enumerate([523.25,659.25,783.99]):add(t0+.06*k,tone(f,.5,.18*big,.2))
    add(t0,noise(1.6 if i<n-1 else 3.5,.02,.6 if i<n-1 else 1.4),.18*big)
# final: whoosh before, big chord + crowd roar after
tw=GT[-1]-1.2;w=noise(1.2,.01,1.0)*np.linspace(0,1,int(1.2*SR));add(tw,w,.5)
for f in [261.63,329.63,392.0,523.25]:add(GT[-1]+.05,tone(f,3.5,.18,1.4))
y/=max(1e-6,np.abs(y).max());y*=.8
f=np.minimum(1,(DUR-np.arange(N)/SR)/1.0);y*=f
st=np.stack([y,y],1);st=(st*32767).astype(np.int16)
w=wave.open(sys.argv[2],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(st.tobytes());w.close();print("ok",DUR)
