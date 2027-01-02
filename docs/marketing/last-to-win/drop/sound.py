# sound for THE DROP: python3 sound.py <seed>. Every hit in the picture makes its sound; the music stops dead for the VAR check and comes back harder.
import sys,pickle,subprocess,numpy as np
from scipy.signal import butter,sosfilt
sys.argv=[sys.argv[0],sys.argv[1]];import draw as Q
SR=48000;N=int(Q.TOTAL*SR);W=Q.WK;FO=Q.REPO+'/.recordings/shorts3d/foley/';rg=np.random.default_rng(2);I=lambda t:int(round(t*SR));tt=lambda d:np.arange(I(d))/SR
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(np.float64)
M=np.zeros((N+SR*2,2));E=np.zeros((N+SR*4,2))
def put(o,x,t,g=1.,pan=0.):
    x=x if x.ndim==2 else np.stack([x,x],1);i=I(t)
    if i<0 or i>=len(o): return
    x=x[:len(o)-i];o[i:i+len(x)]+=x*g*np.array([1-max(0,pan)*.6,1+min(0,pan)*.6])
import songs as Z
v0,v1,vf=Q.vt(Q.V0),Q.vt(Q.V1),Q.VF
for i_,(a,b,n) in enumerate(Q.SPELL):      # the song of whoever is lowest, from its first note, until somebody takes over
    x0,x1=Q.vt(a),min(vf,Q.vt(b));n=Z.key(Q.SPELL,i_)
    if x1-x0>.15:
        if Z.has(n): put(M,Z.chant(n,x1-x0),x0)
        else: put(M,Z.tune(n,x1-x0),x0);put(M,Z.drum(Z.beat(n)*(2 if Z.beat(n)<.25 else 1),x1-x0),x0,.9)
g_=np.ones(len(M));t_=np.arange(len(M))/SR;g_*=1-.93*np.clip((t_-v0)/.05,0,1)*np.clip((v1-t_)/.05,0,1)*(t_>v0)*(t_<v1);M*=g_[:,None]
ex=lambda x,k:np.exp(-x*k)
def note(m,d=.45): x=tt(d);f=440*2**((m-69)/12);return (np.sin(2*np.pi*f*x)*ex(x,10)+.28*np.sin(2*np.pi*4*f*x)*ex(x,30)+.1*np.sin(2*np.pi*9.2*f*x)*ex(x,60))*np.minimum(1,x/.002)
def boing(m): x=tt(.38);f=440*2**((m-69)/12)*(1+.35*np.minimum(1,x/.12));p=2*np.pi*np.cumsum(f)/SR;return (np.sin(p)+.4*np.sin(2*p))*ex(x,9)*np.minimum(1,x/.003)
def clack(): x=tt(.06);return (rg.normal(0,1,len(x))*ex(x,170)*.5+np.sin(2*np.pi*rg.uniform(1500,2100)*x)*ex(x,90))
def thud(f=70,d=.5): x=tt(d);return np.sin(2*np.pi*np.cumsum(f+140*ex(x,38))/SR)*ex(x,9)+.2*rg.normal(0,1,len(x))*ex(x,120)
def whistle(d): x=tt(d);tr=.5+.5*np.sign(np.sin(2*np.pi*31*x));p=2*np.pi*np.cumsum(2850+90*np.sin(2*np.pi*31*x))/SR;y=np.sin(p)+.3*np.sin(2*p)+.12*rg.normal(0,1,len(x));return y*(.35+.65*tr)*np.minimum(1,x/.01)*np.minimum(1,(d-x)/.03)
kick=load(FO+'kick_ball.mp3');slam=load(FO+'gate_slam.mp3');kick/=np.abs(kick).max();slam/=np.abs(slam).max();PEN=[60,62,64,67,69,72,74,76,79,81];last={}
for t,k,b,j in Q.EV:
    v=Q.vt(t)
    if v>vf+.02 and k!='down' or v>=Q.TOTAL-.1: continue
    cy=Q.F and Q.F[min(len(Q.F)-1,int(t*60))][0]
    if b>=0: x,y=cy[b][:2];lead=max(q[1] for q in cy);near=np.clip(1-abs(lead-y)/1500,.12,1);pan=(x-540)/540
    if k in('whistle','open','down'): pass
    elif v-last.get((k,int(v*14)),-9)<.03: continue
    last[(k,int(v*14))]=v;a=min(1,j/900)
    if k=='peg': put(E,note(PEN[(b*7)%10]),v,(.05+.20*a)*near,pan);put(E,clack(),v,.05*near,pan)
    elif k in('seg','gate','var'): put(E,thud(90,.2),v,.10*a*near,pan)
    elif k=='ball': put(E,clack(),v,(.03+.10*a)*near,pan)
    elif k=='spin': put(E,note(PEN[(b*3)%10]-12,.3),v,(.06+.16*a)*near,pan);put(E,clack(),v,.10*near,pan)
    elif k=='boot': put(E,kick,v,(.12+.45*a)*near,pan)
    elif k=='bump': put(E,boing(PEN[(b*3)%5]),v,(.10+.20*a)*near,pan)
    elif k=='goal': put(E,note(88,.5)+.5*note(95,.5),v,.14*near,pan);put(E,clack(),v,.12*near,pan)
    elif k=='whistle': put(E,whistle(.40),v,.20);None
    elif k=='open': put(E,whistle(.14),v-.02,.20);put(E,slam,v,.5)
put(E,slam,Q.vt(.75)-.02,.35)
for q in range(40):   # a heartbeat for the last two
    t=Q.FIRST-5.4+q*.45;v=Q.vt(t)
    if v<vf-.05: put(E,thud(52,.35),v,.42)
put(E,slam,vf,1.);put(E,thud(44,1.4),vf,1.1);put(E,Z.chant(Q.CAST[0] if Q.V2 else 'DOWN#0' if Z.has('DOWN#0') else 'DOWN',Q.TOTAL-vf-.45),vf+.42,1.)      # everybody else to the team that finished first at the bottom
M*=1.32;st=(I(vf),I(vf+.03));M[st[0]:st[1]]*=np.linspace(1,0,st[1]-st[0])[:,None];M[st[1]:]=0
e=np.abs(E[:len(M)]).max(1);e=np.convolve(e[::48],np.ones(80)/80,'same');M*=(1-.18*np.clip(np.interp(np.arange(len(M)),np.arange(len(e))*48,e)*5,0,1))[:,None]
o=(M[:N]+E[:N]*1.25);sys.path.insert(0,Q.REPO+'/tools/shorts3d')
from scipy.ndimage import maximum_filter1d as mx,uniform_filter1d as av
def lufs(a):
    from scipy.signal import lfilter
    x=lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],a,axis=0);x=lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],x,axis=0);n=int(.4*SR);q=np.array([(x[i:i+n]**2).mean(0).sum() for i in range(0,len(x)-n,n//4)]);l=-.691+10*np.log10(q+1e-12);return -.691+10*np.log10(q[l>-35].mean()+1e-12)
for _ in range(3): o*=10**((-12-lufs(o))/20);g=np.minimum(1,.88/np.maximum(mx(np.abs(o).max(1),I(.006)),1e-6));g=np.minimum(g,av(-mx(-g,I(.05)),I(.05)));o*=g[:,None]
o=np.clip(o,-.89,.89);n=I(.25);o[-n:]*=np.linspace(1,0,n)[:,None];o.astype(np.float32).tofile(W+'/mix.f32');print('lufs',round(lufs(o),1),[int(20*np.log10(np.sqrt((o[i:i+SR]**2).mean())+1e-6)) for i in range(0,N-SR,SR)])
subprocess.run(['ffmpeg','-y','-v','error','-i',W+'/silent.mp4','-f','f32le','-ar','48000','-ac','2','-i',W+'/mix.f32','-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart','-shortest',W+'/drop.mp4'],check=True)
