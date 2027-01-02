# club songs for whoever is leading (Harry, 28 Dec 2026: "having the team in 1st, them tune playing when they are there"). Only tunes that are out of
# copyright, sung by a made-up crowd with a brass band. (note, beats). Glad All Over, You'll Never Walk Alone, Blue Moon and Marching On Together are still owned, so not used.
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000
SONG={
 'MAN UNITED':('GLORY GLORY MAN UNITED',.36,[(67,1.5),(65,.5),(64,1.5),(67,.5),(72,1.5),(74,.5),(76,1),(72,1),(69,1.5),(71,.5),(72,1.5),(71,.5),(72,1),(69,1),(67,2)]),          # Battle Hymn of the Republic
 'ARSENAL':('SHE WORE A YELLOW RIBBON',.19,[(71,1),(74,3),(71,1),(74,2),(71,1),(74,1.5),(76,.5),(74,1),(72,1),(71,1),(74,2),(62,1),(67,1.5),(67,.5),(67,1),(69,1),(71,1),(74,2),(71,1),(69,1.5),(69,.5),(69,1),(71,1),(69,4)]),
 'SPURS':('OH WHEN THE SPURS',.33,[(60,1),(64,1),(65,1),(67,4),(60,1),(64,1),(65,1),(67,4),(60,1),(64,1),(65,1),(67,2),(64,2),(60,2),(64,2),(62,5)]),                              # When the Saints
 'CHELSEA':('CAREFREE',.19,[(74,4),(71,2),(71,1),(69,1),(71,1),(72,1),(71,1),(69,1),(67,2),(67,1),(69,1),(71,1),(67,1),(71,1),(72,1),(74,2),(72,1),(71,1),(69,2),(69,1),(71,1),(69,2),(62,2)]),   # Simple Gifts
 'EVERTON':('Z-CARS',.17,[(62,.7),(64,.6),(66,.7),(67,2),(67,1),(66,1),(67,3),(69,1),(71,2),(71,1),(69,1),(71,1),(72,1),(74,2),(76,2),(76,2),(74,1),(71,1),(67,1),(69,1),(71,1),(69,1),(67,1),(66,1),(64,2)]),   # Johnny Todd
 'LIVERPOOL':('POOR SCOUSER TOMMY',.36,[(62,.5),(67,.5),(71,1),(71,.5),(71,.5),(71,1),(69,.5),(71,.5),(69,1),(67,2),(62,.5),(67,.5),(71,1),(67,.5),(71,.5),(74,1),(72,.5),(71,.5),(69,3)]),                      # Red River Valley
 'MAN CITY':(None,.30,[(76,1),(76,1),(76,1),(79,1.5),(77,.5),(74,2),(74,1),(74,1),(74,1),(77,1.5),(76,.5),(72,2)]),                                                                       # La donna e mobile, a terrace favourite
 'PALACE':(None,.26,[(67,1),(67,1),(64,1),(67,1),(69,1),(67,1),(64,2),(64,1),(62,3),(64,1),(62,3),(67,1),(67,1),(64,1),(67,1),(69,1),(67,1),(64,2)]),                                       # Camptown Races
 '*':(None,.28,[(72,1),(72,1),(74,1),(76,1),(72,1),(76,1),(74,2),(72,1),(72,1),(74,1),(76,1),(72,2),(71,2)])}                                                                              # Yankee Doodle
# the chants fans really sing (Harry, 28 Dec 2026: "let's use their chants for the dropper instead of random songs"). A made-up crowd, made by chants_make.py,
# kept in .recordings/last-to-win/chants. (words on screen, take). Any club not in here falls back to the band above.
import os,subprocess
CH={'MAN UNITED':('UNITED! UNITED! UNITED!','MAN_UNITED_3'),'ARSENAL':("AND IT'S ARSENAL, ARSENAL FC",'ARSENAL_1'),'SPURS':('OH WHEN THE SPURS GO MARCHING IN','SPURS_1'),'CHELSEA':('CHELSEA! CHELSEA! CHELSEA!','CHELSEA_3'),
 'LIVERPOOL':('LIVERPOOL! LIVERPOOL!','LIVERPOOL_6'),'EVERTON':('EVERTON! EVERTON!','EVERTON_1'),'PALACE':('COME ON PALACE!','PALACE_3'),'MAN CITY':('CITY, CITY, THE BEST TEAM IN THE LAND','MAN_CITY_1'),'NEWCASTLE':('TOON! TOON! BLACK AND WHITE ARMY','NEWCASTLE_1'),
 'VILLA':('VILLA! VILLA! VILLA!','VILLA_1'),'DOWN':('GOING DOWN, GOING DOWN','DOWN_1'),'CHAMPIONS':('CHAMPIONS! CHAMPIONS! OLE OLE OLE','CELEBRATE_2')}
CD=os.path.dirname(os.path.abspath(__file__))+'/../../../../.recordings/last-to-win/chants/';K_={}
# DROPSONGS=uk: the away-end set (chants_uk.py). A club in front more than once sings something else each time.
UK={'MAN UNITED':[("YOU'RE NOT SINGING ANY MORE",'UK_SINGING'),("UNITED GOING DOWN? YOU'RE HAVING A LAUGH",'UK_LAUGH'),('WHO ARE YA? WHO ARE YA?','UK_WHO')],'CHELSEA':[("CHELSEA'S GOING DOWN AGAIN",'UK_BRIDGE')],'ARSENAL':[('ARE YOU WATCHING TOTTENHAM?','UK_WATCHING')],
 'SPURS':[('SPURS ARE GOING DOWN THE TABLE','UK_SPURS')],'LIVERPOOL':[("WHERE'S YOUR FAMOUS ATMOSPHERE?",'UK_REDS')],'MAN CITY':[('ONE HUNDRED AND FIFTEEN!','UK_115')],'DOWN':[('BYE BYE ARSENAL','UK_CHEERIO')]}
TAKE={'UK_WATCHING':2,'UK_CHEERIO':2,'UK_LAUGH':2,'UK_WHO':2,'UK_115':2,'UK_BRIDGE':2}      # file -> take, when the first is not the best
if os.environ.get('DROPCAST')=='_united':      # the version where United go down
    UK['ARSENAL']=[("YOU'RE NOT SINGING ANY MORE",'UK_SINGING'),('WHO ARE YA? WHO ARE YA?','UK_WHO'),('ARE YOU WATCHING TOTTENHAM?','UK_WATCHING')];UK['MAN UNITED']=[('ARE YOU WATCHING LIVERPOOL?','UK_WATCHLIV'),("UNITED GOING DOWN? YOU'RE HAVING A LAUGH",'UK_LAUGH')];UK['DOWN']=[('BYE BYE UNITED','UK_BYEUTD')]
if os.environ.get('DROPSONGS')=='uk':
    for n_,L_ in UK.items():
        for j_,(a_,b_) in enumerate(L_): CH[f'{n_}#{j_}']=(a_,f'{b_}_{TAKE.get(b_,1)}')
def key(spells,i):      # which song the i-th spell in front sings
    n=spells[i][2];c=sum(1 for q in spells[:i] if q[2]==n and q[1]-q[0]>=.5);L=[k for k in CH if k.startswith(n+'#')];return L[c%len(L)] if L else n
def has(n): return n in CH
def chant(n,dur):
    """dur seconds of a club's chant from its first word, every chant at the same loudness"""
    if n not in K_:
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',CD+CH[n][1]+'.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float);a=np.abs(x).max(1)
        x=x[max(0,int(np.argmax(a>.05))-240):];w=SR//2;r=np.array([np.sqrt((x[i:i+w]**2).mean()) for i in range(0,len(x)-w,w)]);e=int(np.nonzero(r>r[:8].mean()*.5)[0][-1]+1)*w;x=x[:e];K_[n]=x*(.17/np.sqrt((x**2).mean()))
    x=K_[n];r=np.tile(x,(1+int(dur*SR)//len(x),1))[:int(dur*SR)].copy();q=min(len(r)//3,int(.05*SR));z=int(.004*SR);r[:z]*=np.linspace(0,1,z)[:,None]
    if q: r[-q:]*=np.linspace(1,0,q)[:,None]
    return r
def label(n): return CH[n][0] if n in CH else SONG.get(n,SONG['*'])[0]
def beat(n): return .36 if n in CH else SONG.get(n,SONG['*'])[1]
hz=lambda m:440*2**((m-69)/12)
def saw(f,n,ph=0.,vib=0.,vr=5.3):
    t=np.arange(n)/SR;p=2*np.pi*(f*t+vib*f*np.sin(2*np.pi*vr*t+ph)/(2*np.pi*vr))+ph;k=np.arange(1,int(min(26,9000/f))+1);return sum(np.sin(p*h)/h for h in k)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],btype='band',fs=SR,output='sos'),x)
C_={}
def tune(name,dur,rate=1.,minor=False,crowd=True):
    """dur seconds of a club's song, from its first note, round and round"""
    lab,bt,N=SONG.get(name,SONG['*']);bt=bt/rate;key=(name,rate,minor)
    if key not in C_:
        L=sum(b for _,b in N)*bt;n=int((L+.4)*SR);o=np.zeros((n,2));rg=np.random.default_rng(len(name));t=0.
        for m,b in N:
            if minor and m%12 in(4,9,11): m-=1
            d=b*bt;k=int(d*SR);i=int(t*SR);g=int(min(.10,d*.3)*SR);env=np.minimum(1,np.arange(k)/(.012*SR));env[-g:]*=np.linspace(1,0,g)
            x=saw(hz(m),k,vib=.004)*.5+saw(hz(m)*1.004,k,1.)*.4+saw(hz(m-12),k,2.)*.35;x=np.tanh(sosfilt(butter(2,2600,fs=SR,output='sos'),x)*1.1)*env*(.75+.25*np.exp(-np.arange(k)/SR*9));o[i:i+k]+=x[:,None]*.16      # the band
            if crowd:
                for v in range(9):   # the crowd: men's voices an octave down, never quite together
                    j=max(0,i+int(rg.normal(0,.016)*SR));y=saw(hz(m-12)*(1+rg.normal(0,.006)),k,rg.uniform(0,6),.010,rg.uniform(4.5,6));y=(bp(y,480,820)*1.0+bp(y,950,1350)*.75+bp(y,2300,3000)*.32)*env;y=y[:n-j];p=rg.uniform(-.8,.8);o[j:j+len(y)]+=y[:,None]*np.array([1-max(0,p),1+min(0,p)])*.17
            t+=d
        L_=int(L*SR);o[:n-L_]+=o[L_:n];C_[key]=o[:L_]
    o=C_[key];r=np.tile(o,(1+int(dur*SR)//len(o),1))[:int(dur*SR)].copy();q=min(len(r)//2,int(.03*SR))
    if q: r[:q]*=np.linspace(0,1,q)[:,None];r[-q:]*=np.linspace(1,0,q)[:,None]
    return r
def drum(bt,dur,rg=np.random.default_rng(1)):
    """a big drum and hand claps in time"""
    o=np.zeros((int(dur*SR)+SR,2));x=np.arange(int(.3*SR))/SR;b=np.sin(2*np.pi*np.cumsum(62+120*np.exp(-x*45))/SR)*np.exp(-x*13)+.12*rg.normal(0,1,len(x))*np.exp(-x*90);t=0.;k=0
    while t<dur:
        i=int(t*SR);o[i:i+len(b)]+=b[:,None]*.40
        if k%2:
            for _ in range(10): j=i+int(abs(rg.normal(0,.012))*SR);c=bp(rg.normal(0,1,2400),900,5200)*np.exp(-np.arange(2400)/SR*75);p=rg.uniform(-.8,.8);o[j:j+2400]+=c[:,None]*np.array([1-max(0,p),1+min(0,p)])*.12
        t+=bt;k+=1
    return o[:int(dur*SR)]
