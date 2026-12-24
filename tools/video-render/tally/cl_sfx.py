# Sound for the Champions League history video: trophy whoosh, eat (thump + rising ding), row swishes, overtake blips, tray pops, final chord.
# python3 cl_sfx.py events.json out.wav   (events.json is dumped from cl.html: start, kind, moved, out, w, n, ups, downs per season)
import numpy as np,json,sys,wave
SR=44100;E=json.load(open(sys.argv[1]));DUR=E["dur"];END=E["end"];N=int(DUR*SR);y=np.zeros(N);rng=np.random.default_rng(3)
def add(t0,x,v=1.0):
    i=int(t0*SR);j=min(N,i+len(x))
    if 0<=i<N:y[i:j]+=v*x[:j-i]
def env(L,a=.004,r=.2):
    t=np.arange(int(L*SR))/SR;return np.minimum(t/a,1)*np.exp(-t/r)
def tone(f,L,v=1,r=.2,sh=0):
    t=np.arange(int(L*SR))/SR;ff=f*(1+sh*t/L);ph=2*np.pi*np.cumsum(ff)/SR;return (np.sin(ph)+.25*np.sin(2*ph))*env(L,.004,r)*v
def noise(L):return rng.standard_normal(int(L*SR))
def lp(x,k):return np.convolve(x,np.ones(k)/k,'same')
def whoosh(L,v,up=True):  # band of noise that sweeps in pitch
    x=noise(L);a=lp(x,40)-lp(x,8);t=np.linspace(0,1,len(a));e=np.sin(np.pi*t)**1.5;return a*e*v
def swish(L,v):
    x=lp(noise(L),14);t=np.linspace(0,1,len(x));return x*np.sin(np.pi*t)*v
def thump(v):
    t=np.arange(int(.28*SR))/SR;f=140*np.exp(-t*14)+55;return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.09)*v
def pop(f,v):return tone(f,.12,v,.04,-.35)
def ding(f,v):
    t=np.arange(int(.5*SR))/SR;return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*2*f*t)+.2*np.sin(2*np.pi*3.01*f*t))*np.exp(-t/.16)*np.minimum(t/.003,1)*v
EAT=E.get("eat",.6);FLYT=E.get("fly",.2)
for s in E["s"]:
    t0=s["t"];k=s["kind"];n=s["n"];sc=s.get("sc",1.0)   # sc: how much faster this season plays (runs of wins play quicker)
    q=lambda x:x*sc
    add(t0+q(.02),pop(1200,.07*min(1,sc+.2)))
    add(t0+q(FLYT),whoosh(max(.2,(EAT-FLYT)*sc),.30))
    if k=="newrow":add(t0,swish(.3*sc,.22))
    big=1.0+min(n,15)*.04
    add(t0+q(EAT),thump(.55*big));add(t0+q(EAT),noise(.05)*np.exp(-np.arange(int(.05*SR))/SR/.012)*.25)
    add(t0+q(EAT)+.02,ding(520+n*34,.30))
    RT=EAT+(.15 if k=="same" else .25 if EAT==.6 else .2)
    if s["moved"]:
        add(t0+q(RT),swish(max(.25,.45*sc),.34))
        if s["ups"] or k=="enter":add(t0+q(RT+.12),tone(520,.14,.22,.07,.55));add(t0+q(RT+.26),tone(780,.18,.22,.09))
        if s["downs"] or s["out"]:add(t0+q(RT+.2),tone(520,.2,.2,.1,-.45))
    if k in("guest",) or s["out"]:add(t0+q(RT+.45),pop(820,.22))
    if k=="enter":add(t0+q(RT+.55),pop(980,.2))
# ending: whoosh up, chord, sparkle
add(END-.25,whoosh(.5,.5))
for f in [261.63,329.63,392.0,523.25]:add(END+.05,tone(f,3.5,.17,1.3))
add(END+.05,thump(1.0))
for i in range(14):add(END+.6+i*.07,tone(1500+rng.integers(0,1800),.16,.07,.06))
y/=max(1e-6,np.abs(y).max());y*=.85;y*=np.minimum(1,(DUR-np.arange(N)/SR)/1.0)
st=(np.stack([y,y],1)*32767).astype(np.int16)
w=wave.open(sys.argv[2],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(st.tobytes());w.close();print("ok",DUR)
