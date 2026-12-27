import subprocess,numpy as np
from scipy.signal import butter,sosfilt
W='/home/user/Tierlist/.recordings/shorts3d/';SR=48000;L=42.
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',W+'056/phonk5.mp3','-f','f32le','-ac','2','-ar','48000','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(np.float64)
lo=sosfilt(butter(4,100,fs=SR,output='sos'),a.mean(1));e=np.abs(lo);k=int(17.6*SR);D=(k+np.argmax(e[k:]>.3*e[20*SR:30*SR].max()))/SR-.012;print('drop at',round(D,3))
o=np.zeros((int(L*SR)+SR,2));I=lambda t:int(round(t*SR));dr=11.24;fa=29.57;re=fa+2.0;st=re+6.5
def put(t0,t1,s,g=1.,fi=.004,fo=.01):
    n=I(t1)-I(t0);x=a[I(s):I(s)+n].copy()*g;f=I(fi);x[:f]*=np.linspace(0,1,f)[:,None];f=I(fo);x[-f:]*=np.linspace(1,0,f)[:,None];o[I(t0):I(t0)+n]+=x
n=I(dr-.30);t=np.arange(n)/SR;x=a[I(D-dr):I(D-dr)+n].copy();r=np.sqrt(np.convolve((x**2).mean(1)[::480],np.ones(60)/60,'same'))+1e-3;x*=(.085/np.interp(t,np.arange(len(r))*.01,r))[:,None]   # even level, then three swells like breaths
c=(dr-.30)/3;ph=(t%c)/c;x*=np.interp(ph,[0,.05,.6,.93,1],[.55,1,.9,.22,.30])[:,None];x[:240]*=np.linspace(0,1,240)[:,None];x[-3000:]*=np.linspace(1,0,3000)[:,None];o[:n]+=x
put(dr,dr+14.,D);put(dr+14.,fa,D+16.);put(re,st,D+16.)      # the beat (its second half from bar 8); two seconds of air when the floor goes, then back in on the beat
g=np.random.default_rng(4);hp=lambda x,a_,b_:sosfilt(butter(2,[a_,b_],btype='band',fs=SR,output='sos'),x)
tk=np.arange(I(.30))/SR;clap=hp(g.normal(0,1,len(tk)),900,7500)*(np.exp(-tk*17)+.8*np.exp(-((tk-.012)/.004)**2)+.8*np.exp(-((tk-.024)/.004)**2));clap/=np.abs(clap).max()
hat=hp(g.normal(0,1,I(.06)),7000,15000)*np.exp(-np.arange(I(.06))/SR*75);hat/=np.abs(hat).max();knock=np.sin(2*np.pi*np.cumsum(70+170*np.exp(-tk*60))/SR)*np.exp(-tk*14)+.25*hp(g.normal(0,1,len(tk)),2000,6000)*np.exp(-tk*220)
def lay(x,t,v,pan=0.):   # our own crisp drums on top of the track: knock on one, clap on three, hats between
    if (dr-.01<=t<fa-.05) or (re-.01<=t<st-.05): n=I(t);o[n:n+len(x),0]+=x*v*(1-pan);o[n:n+len(x),1]+=x*v*(1+pan)
for t0 in (dr,re):
    for q in range(80):
        t=t0+q*.25
        if (t0==dr and t>=fa) or t>=st: break
        if q%8==0: lay(knock,t,.42)
        if q%8==4: lay(clap,t,.40)
        lay(hat,t,.10 if q%2==0 else .055,.25 if q%2 else -.15)

q=a[I(D+fa-dr-1.):I(D+fa-dr)].mean(1);q=sosfilt(butter(2,[90,420],btype='band',fs=SR,output='sos'),np.concatenate([q,np.zeros(I(1.9))]));ir=np.random.default_rng(1).normal(0,1,I(1.8))*np.exp(-np.arange(I(1.8))/SR*2.6);w=np.convolve(q[::8],ir[::8])[:len(q)//8];w=np.interp(np.arange(len(q)),np.arange(len(w))*8,w)[I(1.):];w*=.10/np.abs(w).max();o[I(fa):I(fa)+len(w)]+=(w*np.linspace(1,.2,len(w)))[:,None]
t=np.arange(I(L-st))/SR;T=L-st;b=np.where(t<T-1.3,0,-(t-(T-1.3))**2*3.4);z=np.zeros((len(t),2))   # the top: beat gone, one held note that slides down
for m,g in((38,.9),(50,.8),(57,.45),(62,.5),(65,.35)):
    for dt,ch in((-.035,0),(.035,1),(0,0),(0,1)): p=2*np.pi*np.cumsum(440*2**((m+dt+b-69)/12))/SR;z[:,ch]+=g*sum(np.sin(p*h)/h for h in range(1,9))
z=np.tanh(z*.9);z=sosfilt(butter(2,2600,fs=SR,output='sos'),z,axis=0);z*=.17/np.sqrt((z**2).mean());z*=(np.minimum(1,t/.01)*np.interp(t,[0,T-1.,T],[1,.75,.25]))[:,None];o[I(st):I(st)+len(z)]+=z
bp=lambda x,a_,b_:sosfilt(butter(2,[a_,b_],btype='band',fs=SR,output='sos'),x,axis=0)
c=o[I(dr):I(st)];rm=lambda x:np.sqrt((x**2).mean());h=bp(np.tanh(bp(c,45,220)/rm(c)*1.6),300,2600);c-=bp(c,20,75)*.50+bp(c,95,300)*.42;c+=h/rm(h)*rm(c)*.16+bp(c,1200,9000)*.9   # less sub and mud, more edge
o=o[:I(L)];o=o/np.abs(o).max()*.97;print('restart',re,'stop',st)
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar','48000','-ac','2','-i','-','-b:a','256k',W+'foley/goats_phonk.mp3'],input=o.astype(np.float32).tobytes())
