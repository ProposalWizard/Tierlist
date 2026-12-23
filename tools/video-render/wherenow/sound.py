"""Sound for the 'where are they now' videos, our own synthesis (no samples). Way of working measured on the Liverpool 2019 video:
one soft bell a player, right on the white flash, rising through Am, F, C; pans left to right; rings into the next one; quiet warm pad from first to last frame; soft chord for the end question."""
import numpy as np
SR=44100
N=dict(F4=349.23,G4=392.,A4=440.,C5=523.25,E5=659.26,F5=698.46,G5=783.99,A5=880.,C6=1046.5,E6=1318.51,F6=1396.91,G6=1567.98,A6=1760.)
TUNE=['A5','C6','E6','A6','F5','A5','C6','F6','C6','E6','G6']
PART=((1,.345,.46),(2,.185,.285),(3,.098,.197),(4.16,.069,.146),(5.43,.040,.11))    # partial, level, seconds to fade
def bell(f,sec,g=1.):
    t=np.arange(int(sec*SR))/SR;y=sum(a*np.exp(-t/d)*np.sin(2*np.pi*f*m*t) for m,a,d in PART if f*m<15000)
    return y*np.minimum(1,t/.004)*g
def pad(n,cuts):
    t=np.arange(n)/SR;out=np.zeros(n);ch=(('A4','C5','E5'),('F4','A4','C5'),('C5','E5','G4'))
    for k,c in enumerate(ch):
        a,b=(0 if k==0 else cuts[k-1]),(n/SR+1 if k==2 else cuts[k]);env=np.clip((t-a)/.35+(k==0),0,1)*np.clip((b+.35-t)/.35,0,1)
        for j,nn in enumerate(c):
            f=N[nn]
            for q,(o,g) in enumerate(((1,.0115),(2,.0028))):
                for z,d in enumerate(((-2.13,.21,1.62),(-1.37,.43,2.29),(-1.84,-.31,1.17))[(j+k)%3]):out+=env*g*np.sin(2*np.pi*(f*o+d*(1+.31*q))*t+j*2.1+q+z*1.9+k)
    return out
def make(times,end,n):
    """times: seconds of each flash, end: seconds of the end question, n: samples. Returns stereo, about -14 LUFS"""
    x=np.zeros((n,2));K=len(times);x+=pad(n,(times[4]-.01,times[8]-.01) if K>8 else (1e9,1e9))[:,None]
    def add(y,s,db):
        a=int(round(s*SR));y=y[:max(0,n-a)];l,r=10**(max(-3,min(0,db))/20),10**(max(-3,min(0,-db))/20);x[a:a+len(y),0]+=y*l;x[a:a+len(y),1]+=y*r
    for i,s in enumerate(times):add(bell(N[TUNE[i%11]],2.6),s,3-6*i/max(1,K-1))
    for nn in('A4','E5','A5'):add(bell(N[nn],2.,.36),end,0)
    f=int(.03*SR);x[:f//6]*=np.linspace(0,1,f//6)[:,None];x[-f:]*=np.linspace(1,0,f)[:,None]
    return np.clip(x*10**(.55/20),-.8,.8)
