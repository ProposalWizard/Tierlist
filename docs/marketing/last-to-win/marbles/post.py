# names, live table, matchday counter, end card and all the sound for the marble race: python3 post.py [still s1 s2 ...]
import sys,os,json,math,glob,subprocess,types,numpy as np,cv2
class _V(np.ndarray):   # cams.py wants mathutils; out here plain numpy is enough
    pass
mu_=types.ModuleType('mathutils');mu_.Vector=lambda a:np.array(a,float);mu_.Quaternion=object;sys.modules['mathutils']=mu_
D=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[D];import cams as C,track as K
_a=sys.argv;sys.path.insert(0,D+'/../drop');OUTN=os.environ.get('MOUT','marbles');FRD='frames'+('' if C.seed==22 else f'_{C.seed}');sys.argv=['draw.py','262'];import draw as Q;sys.argv=_a
from PIL import Image,ImageDraw,ImageFont,ImageFilter
WK=C.WK;X,Y=1080,1920;FPS=30;NF=C.NF;put=Q.put;spr=Q.spr;AN,PX=Q.AN,Q.PX;cached=Q.cached
import songs as Z
def spells(mn=.55):      # who leads, and for how long (a flicker stays with whoever had it)
    n=int(C.FIRST*60);l=[int(q) for q in C.G[:n].argmax(1)];st=int(1.9*60);s=[];c=l[st];k0=st
    for k in range(st+1,n+1):
        if k==n or l[k]!=c:
            a,b=k0/60,k/60
            if s and (b-a<mn or s[-1][2]==c): s[-1][1]=b
            else: s.append([a,b,c])
            if k<n: c=l[k];k0=k
    o=[]
    for a,b,c in s:
        if o and o[-1][2]==c: o[-1][1]=b
        else: o.append([a,b,c])
    return [(C.vt(a),C.vt(b),C.NAME[c]) for a,b,c in o]
GAPP=lambda:float(np.sort(C.G[int(C.FIRST*60)-1])[-1]-np.sort(C.G[int(C.FIRST*60)-1])[-2])
def rank(v): g=C.lerp(C.G,C.rt(v));return np.argsort(-g),g
def boards():
    pos=np.zeros((NF,20));cur=None;o=None
    for f in range(NF):
        r,g=rank(f/FPS);o=list(r) if o is None else o
        for i in range(19):   # places only swap when someone is clearly ahead, so the table does not flicker
            if g[o[i+1]]>g[o[i]]+.12: o[i],o[i+1]=o[i+1],o[i]
        if f/FPS>=C.VEND: o=[C.RANK[0]]+[q for q in o if q!=C.RANK[0]]
        y=np.empty(20);y[o]=np.arange(20);cur=y if cur is None else cur+(y-cur)*.22;pos[f]=cur
    return pos
PR={}
def prj(f):
    if not PR:
        for p in sorted(glob.glob(WK+'/'+FRD+'/prj_*.json'),key=os.path.getmtime): PR.update(json.load(open(p)))
    return PR.get(str(f))
def row(q,lead):
    n=C.NAME[q];im=Image.new('RGBA',(372,72));d=ImageDraw.Draw(im);d.rounded_rectangle([4,4,364,64],15,fill=((214,24,40,250) if C.DOWN else (255,206,58,248)) if lead else (13,16,34,222));im.alpha_composite(Q.badge(n,50),(76,9));f=PX(29);f=PX(int(29*min(1,205/f.getlength(n))));d.text((138,35),n,font=f,fill=(16,18,34,255) if lead and not C.DOWN else (255,255,255,255),anchor='lm');return spr(im)
def tag(q,lead):
    n=C.NAME[q];f=PX(30);w=int(f.getlength(n))+44;im=Image.new('RGBA',(w+8,76));d=ImageDraw.Draw(im);c=((226,30,46,255) if C.DOWN else (255,206,58,255)) if lead else (255,255,255,255);d.polygon([(w/2-10,50),(w/2+18,50),(w/2+4,70)],fill=c);d.rounded_rectangle([4,4,w+4,54],14,fill=c);d.text((w/2+4,30),n,font=f,fill=(255,255,255,255) if lead and C.DOWN else (14,18,36,255),anchor='mm');return spr(im)
def header():
    im=Image.new('RGBA',(X,190));f=Q.TT(56);ls=['Marble race: who wins','the Premier League? 🏆'] if not C.DOWN else ['Marble race: first one','to finish gets relegated 📉'];m=Image.new('L',im.size);d=ImageDraw.Draw(m);R=[];ef=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109);h=76
    for i,t in enumerate(ls): em=t[-1] if ord(t[-1])>0x2600 else '';t=t[:-1].rstrip() if em else t;w=f.getlength(t)+(72 if em else 0);R.append((t,em,w));d.rounded_rectangle((540-w/2-24,8+i*74,540+w/2+24,8+i*74+h),17,fill=255)
    m=m.filter(ImageFilter.GaussianBlur(5)).point(lambda v:max(0,min(255,int((v-128)*6+128))));im=Image.new('RGBA',im.size,(255,255,255,0));im.putalpha(m);d=ImageDraw.Draw(im)
    for i,(t,em,w) in enumerate(R):
        x=540-w/2;cy=8+i*74+h/2;d.text((x,cy),t,font=f,fill=(12,12,14,255),anchor='lm')
        if em: g=Image.new('RGBA',(136,128));ImageDraw.Draw(g).text((0,0),em,font=ef,embedded_color=True);g=g.resize((60,60),Image.LANCZOS);im.alpha_composite(g,(int(x+w-60),int(cy-30)))
    return spr(im)
POS=None;SPL=[]
# the photo finish (Harry, 28 Dec 2026: "I want a photo finish"): PH seconds stand still at the line; the winner is told at PR_
PH,PR_,CUT=2.9,1.75,.75;FV=int(C.VEND*FPS);FP=int(PH*FPS);NOUT=NF+FP-int(CUT*FPS)
def photo(w):
    def base():
        i=cv2.imread(WK+f'/{FRD}/photo.jpg').astype(np.float32);g=cv2.cvtColor(i.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32);g=np.clip((g-118)*1.35+122,0,255);return i,np.repeat(g[...,None],3,2)
    col_,bw=cached('ph',base);J=json.load(open(WK+f'/{FRD}/photo.json'));A_,B_=J[C.CAST[0]],J[C.CAST[1]];u=min(1,max(0,(w-.55)/.75));u=u*u*(3-2*u);z=1+.36*u;cx,cy=540+((A_[0]+B_[0])/2-540)*u,960+((A_[1]+B_[1])/2-960)*u+40*u;T=lambda x,y:((x-cx)*z+540,(y-cy)*z+960);Mx=np.float32([[z,0,540-cx*z],[0,z,960-cy*z]]);i=cv2.warpAffine(bw,Mx,(X,Y),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    k=min(1,max(0,(w-PR_)/.18))
    if k>0:   # the winner comes back in colour
        c=cv2.warpAffine(col_,Mx,(X,Y),flags=cv2.INTER_CUBIC);m=np.zeros((Y,X),np.float32);x,y=T(A_[0],A_[1]);cv2.circle(m,(int(x),int(y)),int(A_[2]*z)+1,1.,-1,cv2.LINE_AA);m=(m*k)[...,None];i=i*(1-m*1.)*(1-.38*k)+np.clip(c*1.12,0,255)*m
    i+=np.random.default_rng(int(w*30)).normal(0,7,(Y//2,X//2,1)).repeat(2,0).repeat(2,1)[:Y,:X];i=np.clip(i,0,255).astype(np.uint8)
    ln=min(1,max(0,(w-.95)/.3))
    if ln>0:
        yl=T(0,J.get('line',880))[1];cv2.line(i,(0,int(yl)),(int(X*ln),int(yl)),(60,40,255),8,cv2.LINE_AA)      # the goal line itself: his centre is over it, the other's is not
        [(cv2.circle(i,tuple(int(q) for q in T(*p_[:2])),19,(20,16,14),-1,cv2.LINE_AA),cv2.circle(i,tuple(int(q) for q in T(*p_[:2])),13,c_,-1,cv2.LINE_AA)) for p_,c_ in((A_,(80,230,90)),(B_,(60,170,255)))]
    t=cached('pf',lambda:Q.txt('PHOTO FINISH',AN(120),(16,18,34,255),(255,255,255,255),pad=(34,4)));put(i,t,540-t[1].shape[1]/2,270)
    if w<PR_: t=cached(('pw',int(w*3)%3),lambda:Q.txt('CHECKING'+'.'*(1+int(w*3)%3),AN(64),(255,206,58,255),(13,16,34,235),pad=(30,4)));put(i,t,540-t[1].shape[1]/2,1330)
    else:
        for n_,(tx,bg,fg,dy) in enumerate(((f'{"DOWN" if C.DOWN else "1ST"}  {C.CAST[0]}',(214,24,40,255),(255,255,255,255),-1),(f'{"SAFE" if C.DOWN else "2ND"}  {C.CAST[1]}',(255,255,255,255),(16,18,34,255),1))):
            x,y=T(*(A_,B_)[n_][:2]);t=cached(('pr',n_),lambda:Q.txt(tx,AN(66),fg,bg,pad=(26,4)));h,wd=t[1].shape[:2];put(i,t,min(X-wd-30,max(30,x-wd/2)),y-A_[2]*z-h-14 if dy<0 else y+A_[2]*z+10,k)
        t=cached('pg',lambda:Q.txt(f'BY {round(GAPP()*100)}% OF A MARBLE',AN(60),(16,18,34,255),(255,206,58,255),pad=(28,4)));put(i,t,540-t[1].shape[1]/2,1400,k)
    if w<.16: i=cv2.addWeighted(i,w/.16,np.full_like(i,255),1-w/.16,0)
    return i
def rain(i,f):
    g=np.random.default_rng(f*7+3);L=np.zeros((Y//2,X//2),np.uint8)
    for x,y,n,b in zip(g.uniform(-40,X/2,150),g.uniform(-80,Y/2,150),g.uniform(18,52,150),g.uniform(60,170,150)): cv2.line(L,(int(x),int(y)),(int(x+n*.16),int(y+n)),int(b),1,cv2.LINE_AA)
    return cv2.add(i,np.repeat((cv2.resize(L,(X,Y))*.42).astype(np.uint8)[...,None],3,2))
def picture(u):
    return live(u) if u<=FV else photo((u-FV-1)/FPS) if u<=FV+FP else live(u-FP)
def live(f):
    v=f/FPS;i=cv2.imread(f'{WK}/{FRD}/{f:05d}.jpg')
    i=cv2.resize(i,(X,Y),interpolation=cv2.INTER_LANCZOS4).astype(np.float32);b=cv2.GaussianBlur(i,(0,0),1.5);i=np.clip(i+(i-b)*.5,0,255);i=np.clip((i-128)*1.05+132,0,255).astype(np.uint8);i=rain(i,f) if C.DOWN else i
    pj=prj(f);r=np.argsort(POS[f]);HE=7.0;end=v>C.VEND
    if pj and v>.9 and not end:   # who the front two are, right above their marbles
        for k in(1,0):
            x,y,z=pj[r[k]]
            if z>0 and -.05<x<1.05 and .06<y<.98: t=cached(('tag',r[k],k==0),lambda k=k:tag(r[k],k==0));h,w=t[1].shape[:2];put(i,t,min(X-w-20,max(20,x*X-w/2)),max(440 if v<HE else 300,(1-y)*Y-h-6))
    a=min(1,max(0,(HE-v)/.2))
    if a>0: put(i,cached('hd',header),0,250,a)
    if v>HE+.15 and v<=C.VEND:
        aa=min(1,(v-HE-.15)/.3)
        for k in range(5): p=cached(('pl',k),lambda k=k:Q.txt(str(20-k if C.DOWN else k+1),AN(38),(255,255,255,255),stroke=5));put(i,p,66-p[1].shape[1]/2,270+k*66,aa)
        for q in sorted(range(20),key=lambda q:-POS[f][q]):
            y=POS[f][q]
            if y<4.6: put(i,cached(('row',q,y<.5),lambda:row(q,y<.5)),92,272+y*66,aa*min(1,max(0,(4.6-y)/.4)))
        sp=next((q for q in SPL if q[0]<=v<q[1]),None)
        if sp and Z.label(sp[2]): b_=min(1,(v-sp[0])/.14);t=cached(('sg',sp[2]),lambda:Q.song(sp[2]));put(i,t,40,612+12*(1-b_)**2,b_*aa)
        s=float(C.lerp(C.G,C.rt(v)).max());md=min(38,1+int(37.99*max(0,s-6)/(K.LEN-11)));p=cached(('md',md),lambda:Q.txt(f'MATCHDAY {md}',AN(44),(255,206,58,255) if md>=36 else (255,255,255,255),(13,16,34,228),pad=(22,4),rad=14));put(i,p,X-p[1].shape[1]-40,268,aa)
    lg=cached('lg',Q.logo);put(i,lg,540-lg[1].shape[1]/2,1560)
    w=v-C.VEND
    if w>.03:
        for q,(tx,y,fn,cl,bg,dl) in enumerate(((C.CAST[0],345,AN(160),(255,255,255,255),None,.05),('RELEGATED' if C.DOWN else 'WIN THE LEAGUE',508,AN(96),(255,255,255,255) if C.DOWN else (16,18,34,255),(214,24,40,255) if C.DOWN else (255,206,58,255),.20),('WHO GOES DOWN WITH THEM?' if C.DOWN else 'WHO DID YOU HAVE?',1430,PX(46),(255,255,255,255),(214,24,40,255),1.0))):
            if w>dl: h=min(1,(w-dl)/.18);p=cached(('e',q),lambda:Q.txt(tx,fn,cl,bg,pad=(34,6),stroke=0 if bg else 9));put(i,p,540-p[1].shape[1]/2,y-p[1].shape[0]/2+20*(1-h)**2,h)
    return i
# ------------------------------------------------------------------ sound
SR=48000;FO=Q.REPO+'/.recordings/shorts3d/foley/'
def sound():
    from scipy.signal import butter,sosfilt;from scipy.ndimage import maximum_filter1d as mx,uniform_filter1d as av
    N=int(NOUT/FPS*SR);TOT=NOUT/FPS;I=lambda t:int(round(t*SR));tt=lambda d:np.arange(I(d))/SR;rg=np.random.default_rng(3);bp=lambda x,a,b:sosfilt(butter(2,[a,b],btype='band',fs=SR,output='sos'),x,axis=0)
    def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(np.float64)
    M=np.zeros((N+SR*8,2));E=np.zeros((N+SR*8,2));A=np.zeros((N+SR*8,2))
    def put_(o,x,t,g=1.,pan=0.):
        x=x if x.ndim==2 else np.stack([x,x],1);i=I(t)
        if i<0: x=x[-i:];i=0
        x=x[:max(0,len(o)-i)];o[i:i+len(x)]+=x*g*np.array([1-max(0,pan)*.6,1+min(0,pan)*.6])
    mu=load(D+'/../../../../.recordings/last-to-win/drop/music_race.mp3')
    def cut(a,b,t,g=1.,fi=.01,fo=.02): x=mu[I(a):I(b)].copy()*g;n=I(fi);x[:n]*=np.linspace(0,1,n)[:,None];n=I(fo);x[-n:]*=np.linspace(1,0,n)[:,None];put_(M,x,t)
    on=sosfilt(butter(2,150,fs=SR,output='sos'),np.abs(mu[I(13.5):I(15.6)]).mean(1));w_=np.convolve(np.abs(on),np.ones(960)/960,'same');DR=13.5+int(np.argmax(np.diff(w_[::480])))*.01;print('music drop at',round(DR,2))
    ko,ho,ve=C.vt(1.6),C.vt(C.HOP),C.VEND;hb=C.vt(C.HARR)-3.6;cut(DR-ko,DR,0,1.,.05);cut(DR,DR+hb-ko,ko,1.,.005,.25);cut(DR-(ho-hb),DR,hb,1.35,.2);cut(DR,DR+ve-ho,ho,1.,.005,.03);None
    M*=.50;SG_=np.zeros_like(M)
    for a,b,n in SPL:
        b=min(b,ve);bt=Z.beat(n)
        if b-a>.2 and Z.has(n): put_(SG_,Z.chant(n,b-a),a,1.25)
        elif b-a>.2: put_(SG_,Z.tune(n,b-a),a,1.30);put_(SG_,Z.drum(bt*(2 if bt<.25 else 1),b-a),a,.8)
    for a,b,n in SPL: M[I(a):I(min(b,ve))]*=.45
    M+=SG_;s0,s1=I(C.VA),I(ve);x=M[s0:s1].copy();lo=sosfilt(butter(2,420,fs=SR,output='sos'),x,axis=0);k=np.clip(np.arange(len(x))/(.25*SR),0,1)[:,None];M[s0:s1]=x*(1-k)+lo*k*1.1      # under water for the slow motion, then the hit
    P,G=C.P[:,:,:3],C.G;V=np.diff(P,axis=0)*60;J=np.linalg.norm(np.diff(V,axis=0),axis=2);foc=C.FOC;hits=[]
    for q in range(20):
        j=J[:,q]
        for i in np.where((j[1:-1]>1.3)&(j[1:-1]>=j[:-2])&(j[1:-1]>j[2:]))[0]+1:
            t=(i+2)/60;v=C.vt(t);d=abs(G[min(i,len(G)-1),q]-foc[min(i,len(foc)-1)])
            v=v+PH if v>ve else v
            if 0<v<TOT-.1 and d<26: hits.append((v,j[i]*(1/(1+(d/7)**2)),q,t))
    hits.sort();last=-1;n=0
    def glass(f,d=.10): x=tt(d);return (np.sin(2*np.pi*f*x)*np.exp(-x*70)+.55*np.sin(2*np.pi*f*2.32*x)*np.exp(-x*110)+.3*np.sin(2*np.pi*f*3.9*x)*np.exp(-x*150)+.35*rg.normal(0,1,len(x))*np.exp(-x*420))*np.minimum(1,x/.0006)
    for v,a,q,t in hits:
        if a<.9 or v-last<.012: continue
        last=v;n+=1;sl=.62 if C.VA<v<C.VB else 1.;put_(E,glass(rg.uniform(1500,2500)*sl,.10/sl),v,min(.55,.05+.045*a),rg.uniform(-.5,.5))
    print('clicks',n)
    sp=np.linalg.norm(V,axis=2);near=1/(1+((G[1:]-foc[1:,None])/6)**2);ro=(sp*near).sum(1)/9;vs=np.arange(0,TOT,1/60);ra=np.array([0. if ve<v<ve+PH else ro[min(len(ro)-1,int(C.rt(v if v<=ve else v-PH)*60))] for v in vs]);ra=av(ra,9);e=np.interp(np.arange(N)/SR,vs,ra);z=rg.normal(0,1,(N,2));roll=bp(z,120,520)*1.0+bp(z,900,2600)*.16;gr=.75+.25*np.sin(2*np.pi*np.cumsum(9+e*2.2)/SR);A[:N]+=roll*(e*gr)[:,None]*.030
    cb=load(FO+'crowd_big.mp3');cb=np.concatenate([cb]*(1+int(TOT*SR/len(cb))));lv=np.interp(np.arange(N)/SR,[0,ko,hb,ho,C.VA-6,C.VA,ve,ve+.12,ve+PR_-.05,ve+PR_+.2,TOT],[.5,.8,.55,.75,.8,1.35,1.35,.22,.30,2.4,2.0]);A[:N]+=cb[:N]/np.abs(cb).max()*lv[:,None]*.16;cr=load(FO+'crowd_roar.mp3');put_(A,cr/np.abs(cr).max(),ve+PR_-.03,.62)
    def wh(d,f=2850): x=tt(d);tr=.5+.5*np.sign(np.sin(2*np.pi*31*x));p=2*np.pi*np.cumsum(f+90*np.sin(2*np.pi*31*x))/SR;return (np.sin(p)+.3*np.sin(2*p)+.1*rg.normal(0,1,len(x)))*(.35+.65*tr)*np.minimum(1,x/.01)*np.minimum(1,(d-x)/.03)
    sl=load(FO+'gate_slam.mp3');sl/=np.abs(sl).max();put_(E,wh(.38),ko-.10,.17);put_(E,sl,ko,.45);put_(E,wh(.25),C.vt(C.HARR)-2.4,.13);put_(E,wh(.5),C.vt(C.HARR)-2.05,.13);put_(E,wh(.38),ho-.12,.17);put_(E,sl,ho,.5)
    for i,d in enumerate((.18,.18,.6)): put_(E,wh(d),ve+PH+.1+i*.30,.10)
    put_(M,Z.chant('DOWN' if C.DOWN else C.CAST[0],TOT-(ve+PR_)-.05),ve+PR_,1.9)      # the winners sing
    if C.DOWN: rn=load(Q.REPO+'/public/mind-the-window/sound/street/rain.mp3');rn=np.tile(rn,(1+N//max(1,len(rn)),1))[:N];A[:N]+=rn/max(1e-6,np.abs(rn).max())*.05
    x=tt(1.2);put_(E,np.sin(2*np.pi*np.cumsum(46+130*np.exp(-x*30))/SR)*np.exp(-x*4.5),ve+PR_,.9)
    x=tt(.09);sh=rg.normal(0,1,len(x))*(np.exp(-x*160)+.8*np.exp(-((x-.045)/.006)**2));put_(E,bp(sh,900,7000),ve+.01,1.1)      # the shutter
    for q in range(4): x=tt(.35);th=np.sin(2*np.pi*np.cumsum(48+90*np.exp(-x*32))/SR)*np.exp(-x*10);put_(E,th,ve+.30+q*.38,.42);put_(E,th,ve+.42+q*.38,.24)      # a heartbeat while they look at it
    k=np.abs(E[:N]).max(1);k=np.convolve(k[::48],np.ones(60)/60,'same');M[:N]*=(1-.32*np.clip(np.interp(np.arange(N),np.arange(len(k))*48,k)*6,0,1))[:,None];o=M[:N]*.50+E[:N]*1.15+A[:N]
    def lufs(a):
        from scipy.signal import lfilter
        x=lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],a,axis=0);x=lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],x,axis=0);n=int(.4*SR);q=np.array([(x[i:i+n]**2).mean(0).sum() for i in range(0,len(x)-n,n//4)]);l=-.691+10*np.log10(q+1e-12);return -.691+10*np.log10(q[l>-35].mean()+1e-12)
    for _ in range(3): o*=10**((-12-lufs(o))/20);g=np.minimum(1,.88/np.maximum(mx(np.abs(o).max(1),I(.006)),1e-6));g=np.minimum(g,av(-mx(-g,I(.05)),I(.05)));o*=g[:,None]
    o=np.clip(o,-.89,.89);n=I(.35);o[-n:]*=np.linspace(1,0,n)[:,None];o.astype(np.float32).tofile(WK+'/mix.f32');print('lufs',round(lufs(o),1),[int(20*np.log10(np.sqrt((o[i:i+SR]**2).mean())+1e-6)) for i in range(0,N-SR,SR)])
if __name__=='__main__':
    POS=boards();SPL=spells();print('spells',[(round(a,1),round(b-a,1),n) for a,b,n in SPL])
    if 'sound' in sys.argv: sound();sys.exit()
    if 'still' in sys.argv:
        T=[int(float(x)*30) for x in sys.argv[sys.argv.index('still')+1:]];I=[cv2.resize(picture(f),(324,576),interpolation=cv2.INTER_AREA) for f in T ];c=8;I+=[I[0]*0]*(-len(I)%c);cv2.imwrite(Q.REPO+'/.recordings/runnerkao/f/p1.png',np.vstack([np.hstack(I[r:r+c]) for r in range(0,len(I),c)]));sys.exit()
    UP=int(sys.argv[sys.argv.index('upto')+1]) if 'upto' in sys.argv else NOUT
    sound();out=WK+('/preview.mp4' if UP<NOUT else f'/{OUTN}.mp4');p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{X}x{Y}','-r','30','-i','-','-f','f32le','-ar','48000','-ac','2','-i',WK+'/mix.f32','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k','-movflags','+faststart','-shortest',out],stdin=subprocess.PIPE)
    from concurrent.futures import ThreadPoolExecutor as TP
    with TP(4) as ex:
        for a in range(0,UP,24):
            for im in ex.map(picture,range(a,min(UP,a+24))): p.stdin.write(im.tobytes())
    p.stdin.close();p.wait();print('DONE',out,round(UP/30,1),'s')
