# Sound for v40 Bayern 3-5 Slavia, made from the Betis v Atletico sound (betis_sfx2.py on branch ccr-e4ceba58-g6sz6t).
# Clips are Mixkit (free licence), copied to .recordings/v40/sfx (not in git).  python3 sfx.py data.json out.wav
import numpy as np,json,sys,wave,subprocess
SR=44100;D=json.load(open(sys.argv[1]));G=D["goals"];n=len(G)
SFX="/home/user/Tierlist/.recordings/v40/sfx/"
START,SLOT,TRAVEL=0.8,2.4,0.9
GT=[START+i*SLOT+TRAVEL for i in range(n)];FT=GT[-1]+2.9
DUR=FT+5.2;N=int(DUR*SR);y=np.zeros(N);rng=np.random.default_rng(1)
def clip(name,rms=.1):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',SFX+name,'-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True).stdout,dtype=np.float32).astype(np.float64)
    return x*(rms/max(1e-6,np.sqrt((x**2).mean())))
def put(t0,x,v=1.0,fi=.05,fo=.3):
    x=x.copy();a=int(fi*SR);b=int(fo*SR)
    if a:x[:a]*=np.linspace(0,1,a)
    if b:x[-b:]*=np.linspace(1,0,b)
    i=int(t0*SR);j=min(N,i+len(x))
    if 0<=i<N:y[i:j]+=v*x[:j-i]
def env(L,a=.005,r=.5):
    t=np.arange(int(L*SR))/SR;return np.minimum(t/a,1)*np.exp(-t/r)
def tone(f,L,v=1,r=.3):
    t=np.arange(int(L*SR))/SR;return np.sin(2*np.pi*f*t)*env(L,.003,r)*v
# 1) kick-off whistle (real recording)
put(.15,clip("m614.mp3",.2)[:int(1.2*SR)],.9,.005,.25)
# 2) crowd bed: ONE steady real stadium recording at a constant level. Claps are removed (median over time per frequency),
#    then a stable 12 s piece is looped with a cross-fade. It never changes level on its own; only goals lift it.
def steady(x,hop=512,nfft=2048,k=41):
    win=np.hanning(nfft);nf=1+(len(x)-nfft)//hop
    F=np.stack([np.fft.rfft(x[i*hop:i*hop+nfft]*win) for i in range(nf)])
    M=np.abs(F);P=np.angle(F);pad=k//2;Mp=np.pad(M,((pad,pad),(0,0)),mode='edge')
    Md=np.stack([np.median(Mp[i:i+k],axis=0) for i in range(nf)])
    out=np.zeros(len(x));wsum=np.zeros(len(x))
    for i in range(nf):
        fr=np.fft.irfft(Md[i]*np.exp(1j*P[i]),nfft)*win;out[i*hop:i*hop+nfft]+=fr;wsum[i*hop:i*hop+nfft]+=win**2
    return out/np.maximum(wsum,1e-6)
amb=clip("m2097.mp3",.1)[int(20*SR):int(33*SR)];  # raw crowd, not smoothed (Harry 8 Dec: the smoothed bed sounded like a generator)
amb=amb[int(.5*SR):-int(.5*SR)];amb*=0.10/np.sqrt((amb**2).mean())
XF=int(1.5*SR);loop=amb;bed=loop.copy()
while len(bed)<N+XF:
    f=np.linspace(0,1,XF);bed=np.concatenate([bed[:-XF],bed[-XF:]*(1-f)+loop[:XF]*f,loop[XF:]])
bed=bed[:N];tt=np.arange(N)/SR
# cut the low rumble (the "generator" drone): high-pass at 150 Hz in the frequency domain
_F=np.fft.rfft(bed);_f=np.fft.rfftfreq(len(bed),1/SR);_F[_f<150]*=0;_F[(_f>=150)&(_f<250)]*=((_f[(_f>=150)&(_f<250)]-150)/100);bed=np.fft.irfft(_F,len(bed))
# the bed lifts only after a goal, then settles back
lift=np.ones(N)
for i,t0 in enumerate(GT):
    amt=3.2 if i==n-1 else .9+.05*i;dec=6.0 if i==n-1 else 1.3
    m=tt>=t0;lift[m]+=amt*np.clip((tt[m]-t0)/.12,0,1)*np.exp(-(tt[m]-t0)/dec)
y+=bed*lift*0.45
# 3) clock ticks locked to the on-screen minute (small, dry)
def ez3(x):
    x=min(1,max(0,x));return 4*x**3 if x<.5 else 1-(-2*x+2)**3/2
def minute_at(t):
    if t<START:return 0
    i=min(n-1,max(0,int((t-START)//SLOT)));s0=START+i*SLOT;prev=G[i-1]["min"] if i else 0;cur=G[i]["min"]
    if t<GT[-1]+1.5:return prev+(cur-prev)*ez3((t-s0)/TRAVEL)
    return G[-1]["min"]+(90-G[-1]["min"])*ez3((t-GT[-1]-1.5)/1.4)
shown=lambda m:int(m) if m<=90 else 90+min(9,int(m-90))
last=0;t=0.0
while False:  # clock ticks removed (Harry 8 Dec: 'generator type noise')
    sh=shown(minute_at(t));hidden=any(0<=t-g<1.5 for g in GT)
    if sh!=last and not hidden:
        x=tone(1500,.04,.12,.012);i=int(t*SR);y[i:i+len(x)]+=x[:N-i]
    last=sh;t+=1/600
# 4) real crowd reactions on every goal; bigger and bigger, biggest on the winner
cheers=["m462.mp3","m3022.mp3","m610.mp3","m363.mp3"]
for i,t0 in enumerate(GT[:-1]):
    c=clip(cheers[i%len(cheers)],.16);L=int(2.0*SR)
    put(t0-.05,c[int(.3*SR):int(.3*SR)+L],1.2+.08*i,.1,.8)
    # low thump so the goal lands
# 5) the winner: three real cheers layered, plus the crowd rising in the stoppage-time crawl
t0=GT[-1]
put(FT,clip("m614.mp3",.2)[:int(1.6*SR)],1.0,.005,.3)  # full-time whistle
put(t0-.1,clip("m363.mp3",.14)[:int(6.5*SR)],3.4,.1,2.0)
put(t0-.1,clip("m3022.mp3",.14)[:int(6*SR)],2.8,.1,1.8)
put(t0-.05,clip("m462.mp3",.14)[:int(5*SR)],2.6,.1,1.5)
y=np.tanh(y*1.0);y/=max(1e-6,np.abs(y).max());y*=.95
y*=np.minimum(1,(DUR-tt)/1.0)
st=np.stack([y,y],1);st=(st*32767).astype(np.int16)
w=wave.open(sys.argv[2],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(st.tobytes());w.close();print("ok",DUR)
