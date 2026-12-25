"""Top at Christmas, 1992/93 on (Mikey, 25 Dec 2026).  xmas_top.py data <out.json> | sound <out.wav>
List checked against every league result (see .recordings/xmas/chk.py): Man United 2003/04 finished 3rd (Chelsea 2nd), the rest as Mikey gave them.
0 = season still going (2026/27: Arsenal top on 25 Dec 2026, six points clear).
Tune: Jingle Bells (James Pierpont, 1857, out of copyright), played here by our own synth bells. One season = two beats."""
import sys,json,wave,numpy as np
B='/home/user/Tierlist/tools/video-render/batch/';PER=60/136*2
C=dict(nor=('NORWICH','norwich','#0a8a43'),mun=('MAN UNITED','manunited','#da291c'),bla=('BLACKBURN','blackburn','#2f6fd1'),new=('NEWCASTLE','newcastle','#2b2b2b'),liv=('LIVERPOOL','liverpool','#c8102e'),avl=('ASTON VILLA','astonvilla','#7a1a3a'),lee=('LEEDS','leeds','#c9a200'),che=('CHELSEA','chelsea','#1c3fae'),ars=('ARSENAL','arsenal','#d1202f'),mci=('MAN CITY','mancity','#5ba3d6'),lei=('LEICESTER','leicester','#1b4fa8'))
R='nor3mun mun1mun bla1bla new2mun liv4mun mun2ars avl6mun lee3mun mun1mun new4ars ars2mun mun3ars che1che che1che mun1mun ars3mun liv2mun che1che mun1mun mci1mci mun1mun liv2mci che1che lei1lei che1che mci1mci liv2mci liv1liv liv3mci mci1mci ars2mci ars2mci liv1liv ars1ars ars0'.split()
ic=lambda k:'/home/user/Tierlist/.recordings/xmas/norwich.png' if k=='nor' else f'{B}badges/{C[k][1]}.png'
def data():return dict(per=PER,tail=1.2,brand=B+'ucl/brand.png',trophy=B+'trophies/pl.png',rows=[dict(s=f'{(1992+i)%100:02d}/{(1993+i)%100:02d}',name=C[r[:3]][0],badge=ic(r[:3]),color=C[r[:3]][2],pos=int(r[3]),champ=ic(r[4:]) if r[4:] else None) for i,r in enumerate(R)])
MUSIC=False                                                   # Mikey, 25 Dec 2026: "remove the music". False = only the effects on each row
def sound(out):
    SR=44100;b=PER/2;n=len(R)*2;T=(len(R)-1)*PER+.52+.25+1.2;o=np.zeros(int((T+3)*SR));rg=np.random.default_rng(3);f=lambda m:440*2**((m-69)/12)
    def put(t,s,g):i=int(t*SR);m=min(len(s),len(o)-i);o[i:i+m]+=s[:m]*g if m>0 else 0
    def bell(m,d=.9):t=np.arange(int(d*SR))/SR;return sum(a*np.sin(2*np.pi*f(m)*k*t)*np.exp(-t*q) for k,a,q in((1,1,4.5),(2,.45,7),(3,.22,11),(5.4,.12,20)))*np.minimum(1,t/.003)
    def bass(m,d):t=np.arange(int(d*SR))/SR;return (np.sin(2*np.pi*f(m)*t)+.3*np.sin(4*np.pi*f(m)*t))*np.exp(-t*4)*np.minimum(1,t/.006)
    def pad(ms,d):t=np.arange(int(d*SR))/SR;return sum(np.sin(2*np.pi*f(m)*t)+.3*np.sin(4*np.pi*f(m)*t+1) for m in ms)*np.minimum(1,t/.08)*np.minimum(1,(d-t)/.1)
    def jing():
        t=np.arange(int(.2*SR))/SR;s=np.zeros_like(t)
        for q in rg.uniform(4200,9500,14):j=rg.uniform(0,.016);s+=np.where(t>j,np.sin(2*np.pi*q*t+rg.uniform(0,6))*np.exp(-np.maximum(0,t-j)/.045),0)
        return s
    E,F,G,D,c=76,77,79,74,72;ph1=[(E,1),(E,1),(E,2),(E,1),(E,1),(E,2),(E,1),(G,1),(c,1.5),(D,.5),(E,4)];mid=[(F,1),(F,1),(F,1.5),(F,.5),(F,1),(E,1),(E,1),(E,.5),(E,.5)]
    mel=ph1+mid+[(E,1),(D,1),(D,1),(E,1),(D,2),(G,2)]+ph1+mid+[(G,1),(G,1),(F,1),(D,1),(E,4),(G,1),(G,1),(F,1),(D,1),(c,4)]          # last line played twice so 34 seasons end on the home note
    t=0
    for m,d in mel:
        if MUSIC and t<=n:put(t*b,bell(m,1.6 if t>=n else .9),.17);put(t*b,bell(m+12,.5),.04)
        t+=d
    ch={'C':(48,60,64,67),'F':(41,60,65,69),'G':(43,59,62,67),'D':(50,60,62,66),'A':(45,60,64,69)};bars='CCCCFCDGCCCCFCGAG'
    for k,x in enumerate(bars if MUSIC else ''):
        r,*tr=ch[x];put(k*4*b,pad(tr,4*b),.018)
        for q,m in((0,r),(1,r+7),(2,r),(3,r+7)):put((k*4+q)*b,bass(m,.5),.13)
        for q in(1,3):put((k*4+q)*b,sum(bell(m,.25) for m in tr),.022)
    if MUSIC:put(n*b,pad((48,60,64,67),1.7),.03);put(n*b,bass(36,1.2),.2)
    for q in range(n*2+1 if MUSIC else 0):put(q*b/2,jing(),.030 if q%2==0 else .015)
    for i,r in enumerate(R):
        x=ch[bars[i//2] if MUSIC else 'C'];z=i*PER
        if r[3]=='0':[put(z+q,bell(m,.7),.12) for q,m in((.30,79),(.52,84))];continue      # still open: two bells up, like a question
        if r[3]=='1':[put(z+.30+j*.045,bell(m+24,.6),.075) for j,m in enumerate(x[1:])]                                 # won it: little bells up
        else:
            t=np.arange(int(.3*SR))/SR;put(z+.30,np.sin(2*np.pi*np.cumsum(190*np.exp(-t*4)+70)/SR)*np.exp(-t*9)*np.minimum(1,t/.004),.33)          # did not: a soft low drop
        put(z+.52,bell(x[2]+12,.4),.05)
    o=o[:int(T*SR)];k=int(.5*SR);o[-k:]*=np.linspace(1,0,k)**1.5;o=np.tanh(o*1.1);o*=.8/abs(o).max();w=wave.open(out,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((o*32767).astype('<i2').tobytes());print(round(T,2),t*0+sum(d for _,d in mel))
if __name__=='__main__':json.dump(data(),open(sys.argv[2],'w'),indent=1) if sys.argv[1]=='data' else sound(sys.argv[2])
