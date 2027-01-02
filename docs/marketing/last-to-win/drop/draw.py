# THE DROP: draws and scores one run of course.py. python3 draw.py <seed> [still t1 t2 ...]
import sys,os,json,math,random,subprocess,pickle,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from multiprocessing import Pool
import course as C
cv2.setNumThreads(1)
D=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(D+'/../../../..');V2=os.environ.get('DROPV')=='2';WK=REPO+'/.recordings/last-to-win/drop'+('2' if V2 else os.environ.get('DROPN',''));os.makedirs(WK,exist_ok=True);FT=REPO+'/.recordings/fonts/';AS=REPO+'/.recordings/last-to-win/assets/';X,Y=1080,1920;FPS=60;SEED=int(sys.argv[1]);TOP=-900;BOT=C.END+900
F_=lambda n,s:ImageFont.truetype(FT+n,s);AN=lambda s:F_('Anton-Regular.ttf',s);PX=lambda s:F_('Poppins-ExtraBold.ttf',s)
def TT(s):
    f=F_('TikTokSans.ttf',s);f.set_variation_by_axes([{b'Weight':800}.get(a['name'],a['default']) for a in f.get_variation_axes()]);return f
pk=f'{WK}/run_{SEED}.pkl'
if not os.path.exists(pk): pickle.dump(C.run(SEED),open(pk,'wb'))
RUN=pickle.load(open(pk,'rb'));P,F,EV,FIRST,ORD=RUN['P'],RUN['F'],RUN['ev'],RUN['first'],RUN['order'];V0,V1=RUN['var']
TE=json.load(open(D+'/../configs/premier-league-relegated-christmas.json'))['teams'];CAST=['MAN UNITED','PALACE'] if not V2 else os.environ.get('CAST3','MAN UNITED,CHELSEA,SPURS').split(',');LATE=['CHELSEA','SPURS','ARSENAL','LIVERPOOL','MAN CITY','LEEDS'] if not V2 else ['ARSENAL','LIVERPOOL','NEWCASTLE','VILLA','MAN CITY','EVERTON'];rg=random.Random(SEED);rest=[t['name'] for t in TE if t['name'] not in CAST+LATE];rg.shuffle(LATE);rg.shuffle(rest);RK=CAST+LATE+rest;NAME=[None]*20
CM={int(k):v for k,v in json.load(open(D+f'/cast_{SEED}{os.environ.get("DROPCAST","")}.json')).items()} if not V2 and os.path.exists(D+f'/cast_{SEED}{os.environ.get("DROPCAST","")}.json') else {}
if CM: CAST=[CM.get(ORD[0],CAST[0]),CM.get(ORD[1],CAST[1])]      # the end card names whoever really got there first
if CM: _l=[n for n in RK if n not in CM.values()];NAME=[CM.get(b) or _l.pop(0) for b in range(20)]
else:
    for k,b in enumerate(ORD): NAME[b]=RK[k]
import cast,songs
SPELL=[(a,b,NAME[c]) for a,b,c in cast.spells(RUN)]
IMG={t['name']:AS+t['img'] for t in TE}
# ---- time: slow motion for the last metre, then the card
SL0,SL1,SR=FIRST-.95,FIRST+.12,.38;CARD=3.3
def rt(v): return v if v<SL0 else SL0+(v-SL0)*SR if v<SL0+(SL1-SL0)/SR else SL1+(v-SL0-(SL1-SL0)/SR)
def vt(t): return t if t<SL0 else SL0+(t-SL0)/SR if t<SL1 else SL0+(SL1-SL0)/SR+(t-SL1)
VF=vt(FIRST);TOTAL=VF+CARD;NF=int(TOTAL*FPS)
# ---- colours of the five zones, top of the table to the bottom
_e=F[int(FIRST*60)][0];_g=(_e[ORD[0]][1]-_e[ORD[1]][1])/(2*C.R);SAFE='HALF A BADGE' if _g<.75 else 'ONE BADGE' if _g<1.4 else 'TWO BADGES' if _g<2.4 else f'{_g:.0f} BADGES'
HOT,HOT2=((214,24,40),(50,40,255)) if not V2 else ((22,92,226),(255,150,60))
ZC=[((92,62,6),(176,124,16),(255,214,84)),((10,26,66),(22,60,132),(96,170,255)),((10,44,38),(20,92,70),(110,240,170)),((26,20,54),(60,46,120),(190,160,255)),((52,8,14),(128,16,28),(255,92,92))]
if V2: ZC=[((58,8,26),(128,18,48),(255,110,130)),((30,14,58),(74,36,128),(200,150,255)),((8,34,64),(16,82,126),(90,215,255)),((22,20,62),(52,48,136),(170,170,255)),((6,12,58),(20,42,150),(255,214,96))]      # out of the red, up into a blue and gold night
def zc(y,k):
    for q,(a,b,n) in enumerate(C.ZONES):
        if y<b or q==4:
            c=np.array(ZC[q][k],float)
            if q<4 and y>b-260: u=(y-b+260)/260;c=c*(1-u)+np.array(ZC[q+1][k],float)*u
            return c
def ball_pic(s=2,r=25):
    im=Image.new('RGBA',(int(r*2*s*2),)*2);d=ImageDraw.Draw(im);c=im.width/2;q=r*2*s/2*2/2*1.0;q=r*s;d.ellipse([c-q,c-q,c+q,c+q],fill=(246,248,252,255));pen=lambda x,y,w,a0:d.polygon([(x+w*math.cos(a0+k*2*math.pi/5),y+w*math.sin(a0+k*2*math.pi/5)) for k in range(5)],fill=(28,32,46,255));pen(c,c,q*.36,-math.pi/2)
    for k in range(5): a=-math.pi/2+k*2*math.pi/5;x,y=c+q*.86*math.cos(a),c+q*.86*math.sin(a);pen(x,y,q*.27,a+math.pi);d.line([(c+q*.34*math.cos(a),c+q*.34*math.sin(a)),(x,y)],fill=(28,32,46,255),width=max(1,int(q*.07)))
    m=Image.new('L',im.size);ImageDraw.Draw(m).ellipse([c-q,c-q,c+q,c+q],fill=255);im.putalpha(Image.fromarray(np.minimum(np.asarray(m),np.asarray(im.getchannel('A')))));sh=Image.new('RGBA',im.size);ImageDraw.Draw(sh).ellipse([c-q*.2,c-q*.1,c+q*1.0,c+q*1.0],fill=(10,14,40,70));sh.putalpha(Image.fromarray(np.minimum(np.asarray(sh.getchannel('A')),np.asarray(m))));im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(q*.12)));return im
def world():
    wp=f'{WK}/world.png'
    if os.path.exists(wp) and '--keep' in sys.argv: return cv2.imread(wp)
    H=BOT-TOP;yy=np.arange(H)+TOP;lo=np.stack([zc(y,0) for y in yy]);hi=np.stack([zc(y,1) for y in yy]);xs=np.abs(np.arange(X)-540)/540;k=(1-xs**1.7)[None,:,None];a=lo[:,None]*(1-k)+hi[:,None]*k;st=(((np.arange(X)[None]+yy[:,None]*.6)//190)%2)[...,None];a=np.clip(a*(1+.055*st*(not V2)),0,255).astype(np.uint8);S=2;out=[]
    for y0 in range(0,H,1500):
        h=min(1500,H-y0);pad=120;im=Image.fromarray(a[max(0,y0-pad):y0+h+pad]).convert('RGBA');off=max(0,y0-pad)+TOP;im=im.resize((X*S,im.height*S),Image.BILINEAR);d=ImageDraw.Draw(im);U=lambda x,y:(x*S,(y-off)*S);lay=lambda:Image.new('RGBA',im.size)
        o=lay();q=ImageDraw.Draw(o)
        for i,(z0,z1,n) in enumerate(C.ZONES):   # the zone's name, huge and faint, behind everything
            for yc in range(z0+420,z1,900):
                if off-300<yc<off+im.height/S+300: f=AN(int(min(300,980/max(1,AN(100).getlength(n))*100))*S);q.text(U(540,yc),n,font=f,fill=(*[int(v) for v in ZC[i][2]],34),anchor='mm')
        if V2:                                     # a sky of stars, more of them the higher up the table
            rs=random.Random(7)
            for _ in range(900):
                sy_=rs.uniform(0,1)**.7*(BOT-TOP)+TOP;sx=rs.uniform(60,1020);sr=rs.uniform(3,15)*(1.6 if rs.random()<.08 else 1);al=int(rs.uniform(20,90))
                if off-40<sy_<off+im.height/S+40: q.polygon([U(sx+(sr if j%2==0 else sr*.42)*math.cos(-math.pi/2+j*math.pi/5),sy_+(sr if j%2==0 else sr*.42)*math.sin(-math.pi/2+j*math.pi/5)) for j in range(10)],fill=(255,255,255,al))
        for k in range(20):                        # table places down the walls
            y=700+k*(C.END-700)/20
            if off-60<y<off+im.height/S+60: q.line([U(C.L,y),U(C.RR,y)],fill=(255,255,255,26),width=2*S);q.text(U(C.L+22,y-26),C_ORD(20-k if V2 else k+1),font=AN(40*S),fill=(255,255,255,120),anchor='lm')
        q.rectangle([U(C.L,C.END+60),U(C.RR,BOT)],fill=(10,4,8,255) if not V2 else (6,10,40,255))
        for x in range(-200,1300,70): q.polygon([U(x,C.END+60),U(x+35,C.END+60),U(x-5,C.END+100),U(x-40,C.END+100)],fill=(255,206,40,255))
        q.text(U(540,C.END+330),'CHAMPIONS LEAGUE' if V2 else 'CHAMPIONSHIP',font=AN((122 if V2 else 150)*S),fill=(255,214,96,255) if V2 else (255,92,92,255),anchor='mm');im.alpha_composite(o)
        sh=lay();q=ImageDraw.Draw(sh);o=lay();w=ImageDraw.Draw(o)
        for p in P:
            if p['k']=='seg':
                (x0,y0_),(x1,y1),r=p['a'],p['b'],p['r'];y1=min(y1,C.END+58) if not p.get('wall') else y1;c=tuple(int(v) for v in zc((y0_+y1)/2,2))
                if p.get('wall'):   # walls: thick, coloured by zone
                    s_=-1 if x0<540 else 1
                    for yq in range(int(off),int(off+im.height/S)+1,20): c=tuple(int(v*.42) for v in zc(yq,2));w.rectangle([*U(min(x0,x0+s_*60)+(0 if s_>0 else 0),yq),*U(max(x0,x0+s_*60),yq+21)],fill=(*c,255));w.rectangle([*U(x0-5,yq),*U(x0+5,yq+21)],fill=(*[int(v) for v in zc(yq,2)],255))
                    continue
                L_=lambda dr,dy,wd,cl:(dr.line([U(x0,y0_+dy),U(x1,y1+dy)],fill=cl,width=int(wd*S)),[dr.ellipse([U(x-wd/2,y+dy-wd/2),U(x+wd/2,y+dy+wd/2)],fill=cl) for x,y in((x0,y0_),(x1,y1))])
                L_(q,10,2*r+4,(0,0,0,150));L_(w,0,2*r,(*c,255));L_(w,-r*.42,r*.45,(255,255,255,150))
            elif p['k'] in('peg','bump'):
                x,y=p['c'];r=p['r'];q.ellipse([U(x-r-2,y-r+9),U(x+r+2,y+r+13)],fill=(0,0,0,150))
                if p['k']=='peg': b=ball_pic(S,r);o.alpha_composite(b,(int(x*S-b.width/2),int((y-off)*S-b.height/2))) if 0<=int((y-off)*S-b.height/2)<o.height-b.height else None
                else:
                    c=tuple(int(v) for v in zc(y,2))
                    for rr,cl in((r,(255,255,255,255)),(r-8,(*c,255)),(r-20,(255,255,255,255)),(r-27,(*[int(v*.55) for v in c],255))): w.ellipse([U(x-rr,y-rr),U(x+rr,y+rr)],fill=cl)
        im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(7*S)));im.alpha_composite(o);im=im.resize((X,im.height//S),Image.LANCZOS);t0=y0-max(0,y0-pad);out.append(np.asarray(im.convert('RGB'))[t0:t0+h])
    w=np.concatenate(out)[...,::-1].copy();cv2.imwrite(wp,w);return w
def C_ORD(n): return f"{n}{'TH' if 10<=n%100<=20 else {1:'ST',2:'ND',3:'RD'}.get(n%10,'TH')}"
def spr(im): a=np.asarray(im,np.float32);return a[...,:3][...,::-1]*(a[...,3:]/255),a[...,3:]/255      # colour already times alpha
def badge(n,s):
    S=3;q=s*S;im=Image.new('RGBA',(q,q));d=ImageDraw.Draw(im);d.ellipse([0,0,q-1,q-1],fill=(20,24,44,255));e=int(q*.035);d.ellipse([e,e,q-1-e,q-1-e],fill=(255,255,255,255));b=Image.open(IMG[n]).convert('RGBA');b=b.crop(b.getchannel('A').getbbox());k=q*.72/max(b.size);b=b.resize((int(b.width*k),int(b.height*k)),Image.LANCZOS);im.alpha_composite(b,((q-b.width)//2,(q-b.height)//2));return im.resize((s,s),Image.LANCZOS)
def put(f,s,x,y,a=1.):
    c,m=s;h,w=m.shape[:2];x,y=int(round(x)),int(round(y));x0,y0=max(0,x),max(0,y);x1,y1=min(X,x+w),min(Y,y+h)
    if x1<=x0 or y1<=y0: return
    c=c[y0-y:y1-y,x0-x:x1-x];m=m[y0-y:y1-y,x0-x:x1-x];r=f[y0:y1,x0:x1];r[:]=(r*(1-m*a)+c*a).astype(np.uint8) if f.dtype==np.uint8 else r*(1-m*a)+c*a
def rot(s,an):
    c,m=s;h,w=m.shape[:2];M=cv2.getRotationMatrix2D((w/2-.5,h/2-.5),-math.degrees(an),1);return cv2.warpAffine(c,M,(w,h),flags=cv2.INTER_LINEAR),cv2.warpAffine(m,M,(w,h),flags=cv2.INTER_LINEAR)[...,None]
G={}
def setup():
    G['w']=world();G['b']=[spr(badge(n,C.R*2+2)) for n in NAME];G['sm']=[spr(badge(n,52)) for n in NAME];s=Image.new('RGBA',(130,130));ImageDraw.Draw(s).ellipse([22,22,108,108],fill=(0,0,0,150));G['sh']=spr(s.filter(ImageFilter.GaussianBlur(9)))
    n=int(vt(len(F)/FPS-1/FPS)*FPS)+2;cy=[];y=-430.;v=0
    for k in range(NF+2):
        t=rt(k/FPS);b=F[min(len(F)-1,int(t*FPS))][0];ys=sorted((q[1] for q in b),reverse=True);lead=ys[0]*.75+ys[1]*.25;tg=min(max(-430,lead-1130),C.END-1240)
        if t<C_OPEN+.15: tg=-430
        a=(tg-y)*26-v*9.6;v+=a/FPS;y+=v/FPS;cy.append(y)
    G['cy']=cy
    rows=[];ph=[]
    for n_ in range(len(F)): rows.append(sorted(range(20),key=lambda q:-F[n_][0][q][1])[:3])
    G['rows']=rows
C_OPEN=.75;HE_=8.5
def txt(t,f,fill,bg=None,pad=(28,12),rad=20,stroke=0,sf=(8,8,16,255)):
    w=int(f.getlength(t))+2*pad[0];a,d_=f.getmetrics();h=int((a+d_)*.92)+2*pad[1];im=Image.new('RGBA',(w+20,h+24));d=ImageDraw.Draw(im)
    if bg: d.rounded_rectangle([10,14,w+10,h+14],rad,fill=(0,0,0,110));im=im.filter(ImageFilter.GaussianBlur(5));d=ImageDraw.Draw(im);d.rounded_rectangle([10,8,w+10,h+8],rad,fill=bg)
    d.text((10+w/2,8+h/2),t,font=f,fill=fill,anchor='mm',stroke_width=stroke,stroke_fill=sf);return spr(im)
CA={}
def cached(k,fn):
    if k not in CA: CA[k]=fn()
    return CA[k]
def header():
    f=TT(54);ls=['First club to the bottom','gets relegated 📉'] if not V2 else ['First to the bottom gets the','last Champions League spot 🏆'];ef=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109);h=74;im=Image.new('RGBA',(X,190));m=Image.new('L',im.size);d=ImageDraw.Draw(m);Q=[]
    for i,t in enumerate(ls): em=t[-1] if ord(t[-1])>0x2600 else '';t=t[:-1].rstrip() if em else t;w=f.getlength(t)+(70 if em else 0);Q.append((t,em,w));d.rounded_rectangle((540-w/2-24,10+i*72,540+w/2+24,10+i*72+h),17,fill=255)
    m=m.filter(ImageFilter.GaussianBlur(5)).point(lambda v:max(0,min(255,int((v-128)*6+128))));im=Image.new('RGBA',im.size,(255,255,255,0));im.putalpha(m);d=ImageDraw.Draw(im)
    for i,(t,em,w) in enumerate(Q):
        x=540-w/2;cy=10+i*72+h/2;d.text((x,cy),t,font=f,fill=(12,12,14,255),anchor='lm')
        if em: g=Image.new('RGBA',(136,128));ImageDraw.Draw(g).text((0,0),em,font=ef,embedded_color=True);g=g.resize((58,58),Image.LANCZOS);im.alpha_composite(g,(int(x+w-58),int(cy-29)))
    return spr(im)
def row(k,q):
    n=NAME[q];W_=392;im=Image.new('RGBA',(W_+16,76));d=ImageDraw.Draw(im);d.rounded_rectangle([6,6,W_+6,66],16,fill=(*HOT,245) if k==0 else (14,16,30,220));d.text((22,36),C_ORD(k+1) if V2 else C_ORD(20-k),font=AN(34),fill=(255,255,255,255) if k==0 else (150,205,255,255) if V2 else (255,160,160,255),anchor='lm');im.alpha_composite(badge(n,50),(104,11));f=PX(30);f=PX(int(30*min(1,215/f.getlength(n))));d.text((168,37),n,font=f,fill=(255,255,255,255),anchor='lm');return spr(im)
def lerpstate(t):
    u=t*FPS-1;i=max(0,min(len(F)-1,int(u)));j=min(len(F)-1,i+1);k=max(0.,min(1.,u-i));A,B=F[i],F[j];return [(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k) for a,b in zip(A[0],B[0])],{q:(A[1][q][0]+(B[1][q][0]-A[1][q][0])*k,A[1][q][1],A[1][q][2]+(B[1][q][2]-A[1][q][2])*k) for q in A[1]},i
SH=4;fx=lambda p:np.round(np.array(p)*2**SH).astype(np.int32)
def thick(f,a,b,w,c): cv2.line(f,tuple(int(v) for v in fx(a)),tuple(int(v) for v in fx(b)),c,int(round(w)),cv2.LINE_AA,SH)
def poly(f,pts,c): cv2.fillPoly(f,[fx(pts)],c,cv2.LINE_AA,SH)
def disc(f,c,r,cl): cv2.circle(f,tuple(int(v) for v in fx(c)),int(r*2**SH),cl,-1,cv2.LINE_AA,SH)
HB=[(e[0],e[2],e[3]) for e in EV if e[1]=='bump']
def frame(k):
    v=k/FPS;t=rt(v);bs,ks,n=lerpstate(t);cy=G['cy'][k];c0=int(math.floor(cy))-TOP;c0=max(0,min(len(G['w'])-Y,c0));cy=c0+TOP;f=G['w'][c0:c0+Y].copy();vis=lambda y,m=300:-m<y-cy<Y+m;sy=lambda y:y-cy
    dk=f
    def stripes(x0,x1,y,h):
        cv2.rectangle(f,(int(x0),int(sy(y)-h)),(int(x1),int(sy(y)+h)),(24,20,20),-1)
        for x in np.arange(x0-20,x1,44): poly(f,[(max(x0,x),sy(y)+h),(min(x1,max(x0,x+22)),sy(y)+h),(min(x1,max(x0,x+40)),sy(y)-h),(min(x1,max(x0,x+18)),sy(y)-h)],(40,206,255))
    for i,p in enumerate(P):   # moving things
        kd=p['k']
        if kd=='gate' and vis(p['y']):
            o=0 if t<p['open'] else min(1,(t-p['open'])/.18)
            if o<1: stripes(p['x0'],540-o*490,p['y'],10);stripes(540+o*490,p['x1'],p['y'],10)
        elif kd=='var' and vis(p['y'],1200):
            o=0 if V1 is None or t<V1 else min(1,(t-V1)/.15);m=(p['x1']-p['x0'])/2
            if o<1: stripes(p['x0'],p['x0']+m*(1-o),p['y'],12);stripes(p['x1']-m*(1-o),p['x1'],p['y'],12)
            on=V0 is not None and t>=V0;go=V1 is not None and t>=V1;s='VAR' if not on else ('PLAY ON' if go else 'CHECKING'+'.'*(1+int(t*3)%3));cl=(150,240,120) if go else (70,190,255) if on else (200,180,190);y=sy(7480);cv2.rectangle(f,(338,int(y-78)),(742,int(y+78)),(16,12,14),-1);cv2.rectangle(f,(338,int(y-78)),(742,int(y+78)),cl,6,cv2.LINE_AA);sp=cached(('var',s),lambda:txt(s,AN(74),(*cl[::-1],255)));put(f,sp,540-sp[1].shape[1]/2,y-sp[1].shape[0]/2)
        elif i in ks:
            x,y,an=ks[i]
            if not vis(y): continue
            y=sy(y);c=tuple(int(q) for q in zc(y+cy,2)[::-1]);da=tuple(int(q*.5) for q in c)
            if kd=='spin':
                E=[(x+p['l']*math.cos(an+q*2*math.pi/p['n']),y+p['l']*math.sin(an+q*2*math.pi/p['n'])) for q in range(p['n'])]
                for e in E: thick(f,(x,y+8),(e[0],e[1]+8),p['w']*2+4,tuple(int(q*.22) for q in c))
                for e in E: thick(f,(x,y),e,p['w']*2,(250,248,246))
                for e in E: a_=(x+(e[0]-x)*.62,y+(e[1]-y)*.62);thick(f,a_,e,p['w']*2,c)
                disc(f,(x,y),24,da);disc(f,(x,y),17,(250,248,246));disc(f,(x,y),8,da)
            elif kd=='boot':
                s=p['s'];R_=lambda u,w:(x+u*math.cos(an)-w*math.sin(an),y+u*math.sin(an)+w*math.cos(an));poly(f,[R_(-20,-20),R_(20,-20),R_(20,62),R_(-20,62)],(250,248,246));poly(f,[R_(-20,6),R_(20,6),R_(20,26),R_(-20,26)],c);sh=[(-20,50),(14,50),(40,58),(74,62),(90,74),(90,92),(-24,92)];poly(f,[R_(u*s,w) for u,w in sh],(30,30,40));poly(f,[R_(u*s,w) for u,w in((10,58),(34,64),(26,76),(4,72))],c);[disc(f,R_(u*s,97),6,(250,248,246)) for u in(-14,6,46,70)];disc(f,(x,y),10,da)
            elif kd=='goal':
                w=p['w']/2
                for u in np.linspace(-w,w,13): cv2.line(f,(int(x+u),int(y)),(int(x+u*.92),int(y+66)),(214,214,226),1,cv2.LINE_AA)
                for q in range(1,5): cv2.line(f,(int(x-w),int(y+q*14)),(int(x+w),int(y+q*14)),(214,214,226),1,cv2.LINE_AA)
                for a,b in(((-w,0),(w,0)),((-w,0),(-w,70)),((w,0),(w,70))): thick(f,(x+a[0],y+a[1]+6),(x+b[0],y+b[1]+6),24,(30,10,30))
                for a,b in(((-w,0),(-w,70)),((w,0),(w,70)),((-w,0),(w,0))): thick(f,(x+a[0],y+a[1]),(x+b[0],y+b[1]),20,(252,250,250))
    for p in P:   # drums light up when hit
        if p['k']=='bump' and vis(p['c'][1]):
            for (t0,bi,j) in HB:
                if 0<=t-t0<.25:
                    bx=F[min(len(F)-1,int(t0*FPS))][0][bi]
                    if math.hypot(bx[0]-p['c'][0],bx[1]-p['c'][1])<p['r']+C.R+30: u=(t-t0)/.25;cv2.circle(f,(int(p['c'][0]),int(sy(p['c'][1]))),int(p['r']+8+34*u),(255,255,255),max(1,int(9*(1-u))),cv2.LINE_AA)
    top=G['rows'][min(len(F)-1,n)];two=t>FIRST-7.5 and set(top[:2])==set(ORD[:2])
    for q in reversed(top[:2] if two else top[:1]):   # a red streak behind whoever is lowest
        pts=[F[max(0,n-j)][0][q] for j in range(0,20,2)];sub=f.copy() if False else f
        for j in range(len(pts)-1,0,-1): a=(1-j/len(pts));x,y=pts[j][:2];y=sy(y);r=int(C.R*(.35+.6*a));
        ov=f[max(0,int(sy(pts[-1][1]))-60):int(sy(pts[0][1]))+60]
        if ov.size:
            w=ov.copy();oy=max(0,int(sy(pts[-1][1]))-60);[cv2.circle(w,(int(pts[j][0]),int(sy(pts[j][1])-oy)),int(C.R*(.30+.65*(1-j/len(pts)))),HOT2,-1,cv2.LINE_AA) for j in range(len(pts)-1,0,-1)];cv2.addWeighted(w,.42,ov,.58,0,ov)
    for q in sorted(range(20),key=lambda q:(q in top[:2],-bs[q][1])):
        x,y,an=bs[q]
        if vis(y,80): put(f,G['sh'],x-65,sy(y)-57)
    for q in sorted(range(20),key=lambda q:(q in top[:2],bs[q][1])):
        x,y,an=bs[q]
        if not vis(y,80): continue
        s=rot(G['b'][q],an);put(f,s,x-s[1].shape[1]/2,sy(y)-s[1].shape[0]/2)
        if q==top[0] and v<VF: cv2.circle(f,(int(x),int(sy(y))),C.R+5,(96,214,255) if V2 else (48,36,255),6,cv2.LINE_AA)
        elif two and q==top[1]: cv2.circle(f,(int(x),int(sy(y))),C.R+5,(60,170,255),5,cv2.LINE_AA)
    HE=8.5;a=min(1,max(0,(HE-v)/.25))   # the header, then the bottom three live
    if a>0: put(f,cached('hd',header),0,250,a)
    if v<VF+.45 and v>HE+.2:
        yb=290;aa=min(1,(v-HE-.2)/.3)*(1 if v<VF else 1-(v-VF)/.45);lt=cached('lt',lambda:txt('UCL SPOT' if V2 else 'GOING DOWN',AN(30),(255,255,255,255),stroke=3));put(f,lt,62-10,yb-14,aa)
        for r_,q in enumerate(top): put(f,cached(('row',r_,q),lambda r_=r_,q=q:row(r_,q)),62,yb+44+r_*66,aa)
    sp=next((q for q in SPELL if q[0]<=t<q[1]),None)      # what they are singing: whoever is lowest gets their own song
    sk=songs.key(SPELL,SPELL.index(sp)) if sp else None
    if sp and v<VF and songs.label(sk):
        b_=min(1,(v-vt(sp[0]))/.14);pu=1+.035*max(0,math.sin((v-vt(sp[0]))*2*math.pi/max(.3,songs.beat(sk)*2)));p_=cached(('song',sk),lambda:song(sk));hd=v<HE_+.2;put(f,p_,540-p_[1].shape[1]/2 if hd else 52,(418 if hd else 540)+14*(1-b_)**2-4*(pu-1)*60,b_)
    lg=cached('lg',logo);put(f,lg,540-lg[1].shape[1]/2,1560)
    w=v-VF
    if w>=0:   # down
        if w<.35: f=cv2.addWeighted(f,1-.75*(1-w/.35),np.full_like(f,255),.75*(1-w/.35),0)
        if w>.45:
            u=min(1,(w-.45)/.3);e=1-(1-u)**3;f=cv2.addWeighted(f,1-.80*e,np.full_like(f,(60,14,8) if V2 else (22,6,40)),.80*e,0);z=1+.12*math.exp(-(w-.45)*7)*math.cos((w-.45)*20);s=int(430*(.6+.4*e)*z);b=cached('big',lambda:spr(badge(CAST[0],430)));b=tuple(cv2.resize(q,(s,s),interpolation=cv2.INTER_AREA).reshape(s,s,-1) for q in b);g=cached('gl',lambda:glow());put(f,g,0,860-540,e);put(f,b,540-s/2,860-s/2,e)
            for q,(tx,y,fn,cl,bg,dl) in enumerate(((CAST[0],520,AN(150),(255,255,255,255),None,.55),('IN THE CHAMPIONS LEAGUE' if V2 else 'RELEGATED',1160,AN(88 if V2 else 120),(255,255,255,255),(*HOT,255),.75),((f'{CAST[1]} MISS OUT BY {SAFE}' if V2 else f'{CAST[1]} SAFE BY {SAFE}'),1318,PX(38),(20,22,34,255),(255,255,255,255),1.25),('WHO DESERVES IT MORE?' if V2 else 'WHO GOES DOWN WITH THEM?',1412,PX(38),(20,22,34,255),(255,212,70,255),1.8))):
                if w>dl: h=min(1,(w-dl)/.2);s_=cached(('end',q),lambda:txt(tx,fn,cl,bg,pad=(34,8)));put(f,s_,540-s_[1].shape[1]/2,y-s_[1].shape[0]/2+18*(1-h)**2,h)
    return f
def glow(): im=Image.new('RGBA',(1080,1080));ImageDraw.Draw(im).ellipse([230,230,850,850],fill=(60,130,255,170) if V2 else (255,40,60,170));return spr(im.filter(ImageFilter.GaussianBlur(90)))
def song(n):
    t=songs.label(n);f=next(f for f in (PX(z) for z in range(36,20,-1)) if f.getlength(t)+170<=870);w=int(f.getlength(t))+170;im=Image.new('RGBA',(w+20,92));d=ImageDraw.Draw(im);d.rounded_rectangle([10,8,w+10,80],36,fill=(255,255,255,250));im.alpha_composite(badge(n.split('#')[0],58),(20,15));d.text((92,44),t,font=f,fill=(16,18,34,255),anchor='lm');e=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109);g=Image.new('RGBA',(136,128));ImageDraw.Draw(g).text((0,0),'🎵',font=e,embedded_color=True);im.alpha_composite(g.resize((50,48),Image.LANCZOS),(w-54,20));return spr(im)
def logo(): sys.path.insert(0,REPO+'/docs/marketing/statics');import kit2;im=Image.new('RGBA',(X,Y));kit2.brand_big(im,cx=X//2,y=900,icon=54,size=31);return spr(im.crop(im.getbbox()))
def part(a):
    i,k0,k1=a;p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{X}x{Y}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-threads','1',f'{WK}/part{i:02d}.mp4'],stdin=subprocess.PIPE)
    for k in range(k0,k1): p.stdin.write(frame(k).tobytes())
    p.stdin.close();p.wait();return i
if __name__=='__main__':
    print('first',round(FIRST,2),'var',V0,V1,'total',round(TOTAL,1),'frames',NF);setup()
    if 'still' in sys.argv:
        T=[float(x) for x in sys.argv[sys.argv.index('still')+1:] if x!='--keep'];import time;t0=time.time();I=[cv2.resize(frame(min(NF-1,int(t*FPS))),(324,576),interpolation=cv2.INTER_AREA) for t in T];print(round((time.time()-t0)/len(T),3),'s a picture');c=8;I+=[I[0]*0]*(-len(I)%c);cv2.imwrite(REPO+'/.recordings/runnerkao/f/d1.png',np.vstack([np.hstack(I[r:r+c]) for r in range(0,len(I),c)]));sys.exit()
    n=16;Q=[(i,NF*i//n,NF*(i+1)//n) for i in range(n)]
    with Pool(4) as p: [print('part',i,flush=True) for i in p.imap_unordered(part,Q)]
    open(WK+'/parts.txt','w').write(''.join(f"file 'part{i:02d}.mp4'\n" for i in range(n)));subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',WK+'/parts.txt','-c','copy',WK+'/silent.mp4'],check=True);print('DRAWN')
