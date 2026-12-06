# Sound for the Atletico v Betis video: clock ticks, goal hits, crowd, final roar. python3 betis_sfx.py data_betis.json out.wav
import numpy as np,json,sys,wave
SR=44100;D=json.load(open(sys.argv[1]));G=D["goals"];n=len(G)
START,SLOT,TRAVEL=1.5,2.8,1.0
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
# kick-off whistle at 0.15 s: a pea whistle, a bright 2.9 kHz tone with a fast warble and a longer blast
tw_=np.arange(int(.7*SR))/SR;fm=2900+90*np.sin(2*np.pi*34*tw_);ph=2*np.pi*np.cumsum(fm)/SR
wh=(np.sin(ph)+.35*np.sin(2*ph))*(.6+.4*np.sign(np.sin(2*np.pi*34*tw_)))*np.minimum(1,tw_/.02)*np.minimum(1,(.7-tw_)/.08)
add(.15,wh,.55);add(.15,noise(.7,.02,.5),.05)
# clock ticks locked to the on-screen minute: one tick every time the number shown on screen changes
def ez3(x):
    x=min(1,max(0,x));return 4*x**3 if x<.5 else 1-(-2*x+2)**3/2
def minute_at(tt):
    if tt<START:return 0
    i=min(n-1,max(0,int((tt-START)//SLOT)));s0=START+i*SLOT;prev=G[i-1]["min"] if i else 0;cur=G[i]["min"]
    if i<n-1:return prev+(cur-prev)*ez3((tt-s0)/TRAVEL)
    e=tt-s0
    if e<.8:return prev+(90-prev)*ez3(e/.8)
    k=min(1,max(0,(e-.8)/3.4));return 90+9*k**1.6
def shown(m):return int(m) if m<=90 else 90+min(9,int(m-90))
lastshown=0;tt=0.0
while tt<GT[-1]:
    m=minute_at(tt);sh=shown(m)
    # clock is hidden while a goal banner is up
    hidden=any(0<=tt-g<1.5 for g in GT)
    if sh!=lastshown and not hidden:
        add(tt,tone(1500 if sh<=90 else 1000+(sh-90)*90,.04,.16 if sh<=90 else .4,.012))
    lastshown=sh;tt+=1/600
# goal hit: low thump + rising sting + crowd swell, bigger at the end
for i,t0 in enumerate(GT):
    big=1.0 if i<n-1 else 2.0
    add(t0,tone(70,.5,.9*big,.25));add(t0,noise(.35,.1,.12),.5*big)
    for k,f in enumerate([523.25,659.25,783.99]):add(t0+.06*k,tone(f,.5,.18*big,.2))
    add(t0,noise(1.6 if i<n-1 else 3.5,.02,.6 if i<n-1 else 1.4),.18*big)
# final: whoosh before, big chord + crowd roar after
tw=GT[-1]-1.2;w=noise(1.2,.01,1.0)*np.linspace(0,1,int(1.2*SR));add(tw,w,.5)
for f in [261.63,329.63,392.0,523.25]:add(GT[-1]+.05,tone(f,3.5,.18,1.4))
# crowd: a murmur that grows through the match, swells on every goal, and roars on the winner
def crowd_bed():
    x=rng.standard_normal(N);X=np.fft.rfft(x);fr=np.fft.rfftfreq(N,1/SR)
    X*=np.exp(-((np.log(np.maximum(fr,1)/900))**2)/(2*.9**2));b=np.fft.irfft(X,N);b/=np.abs(b).max()
    # slow rise and fall like a real crowd
    sl=np.convolve(rng.standard_normal(N//2000+2),np.ones(8)/8,'same');sl=np.interp(np.arange(N),np.linspace(0,N,len(sl)),sl);sl=.75+.25*sl/np.abs(sl).max()
    return b*sl
tt_=np.arange(N)/SR
lvl=np.interp(tt_,[0,GT[0],GT[-2],GT[-1]-3.4,GT[-1]],[.05,.07,.20,.28,.50])
for i,t0 in enumerate(GT[:-1]):
    pk=.30+.03*i;a=np.clip((tt_-t0)/.15,0,1)*np.exp(-np.maximum(tt_-t0,0)/2.0)*(tt_>=t0);lvl=lvl+pk*a
t0=GT[-1];a=np.clip((tt_-t0)/.4,0,1)*np.exp(-np.maximum(tt_-t0,0)/3.8)*(tt_>=t0);lvl=lvl+2.4*a
y+=crowd_bed()*lvl*1.5
y/=max(1e-6,np.abs(y).max());y*=.8
f=np.minimum(1,(DUR-np.arange(N)/SR)/1.0);y*=f
st=np.stack([y,y],1);st=(st*32767).astype(np.int16)
w=wave.open(sys.argv[2],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(st.tobytes());w.close();print("ok",DUR)
