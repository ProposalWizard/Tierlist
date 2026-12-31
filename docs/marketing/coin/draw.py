# THE COIN SLOT: draws one run of sim.py. python3 draw.py <job.json> [still t1 t2 ...]
# job: seed, club, verb ("GET RELEGATED"|"WIN THE PREMIER LEAGUE"), result ("RELEGATED"|"CHAMPIONS"), facts {year: words}, bg (face video or null), bgdy, out
import sys,os,json,math,random,subprocess,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from multiprocessing import Pool
import sim
cv2.setNumThreads(1);D=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(D+'/../../..');sys.path.insert(0,D+'/../last-to-win/drop');WK=REPO+'/.recordings/coin/';FT=REPO+'/.recordings/fonts/';AS=REPO+'/.recordings/last-to-win/assets/'
J=json.load(open(sys.argv[1]));X,Y,FPS=1080,1920,60;Y0=2027;WIN=J['result']!='RELEGATED';COL=(214,24,40) if not WIN else (16,150,84)
RUN=sim.run(J['seed']);R=RUN['R'];END=RUN['end'];YT=sim.years(RUN);LAST=Y0+len(YT)
F_=lambda n,s:ImageFont.truetype(FT+n,s);AN=lambda s:F_('Anton-Regular.ttf',s);PX=lambda s:F_('Poppins-ExtraBold.ttf',s)
def TT(s): f=F_('TikTokSans.ttf',s);f.set_variation_by_axes([{b'Weight':800}.get(a['name'],a['default']) for a in f.get_variation_axes()]);return f
# time: the last half second before it drops runs slow, then the card
SA,SB,SR=END-.42,END+.02,.36
def vt(t): return t if t<SA else SA+(t-SA)/SR if t<SB else SA+(SB-SA)/SR+t-SB
def rt(v): return v if v<SA else SA+(v-SA)*SR if v<vt(SB) else SB+v-vt(SB)
VE=vt(END);TOTAL=VE+J.get('tail',3.4);NF=int(TOTAL*FPS)
def year(t): return Y0+sum(1 for y in YT if y<=t)
TE=json.load(open(D+'/../last-to-win/configs/premier-league-relegated-christmas.json'))['teams'];IMG={t['name']:AS+t['img'] for t in TE}
def crest(q): b=Image.open(IMG[J['club']]).convert('RGBA');b=b.crop(b.getchannel('A').getbbox());k=q/max(b.size);return b.resize((max(1,int(b.width*k)),max(1,int(b.height*k))),Image.LANCZOS)
def spr(im): a=np.asarray(im,np.float32);return a[...,:3][...,::-1]*(a[...,3:]/255),a[...,3:]/255
def put(f,s,x,y,a=1.):
    c,m=s;h,w=m.shape[:2];x,y=int(round(x)),int(round(y));x0,y0=max(0,x),max(0,y);x1,y1=min(X,x+w),min(Y,y+h)
    if x1<=x0 or y1<=y0: return
    c=c[y0-y:y1-y,x0-x:x1-x];m=m[y0-y:y1-y,x0-x:x1-x];r=f[y0:y1,x0:x1];r[:]=(r*(1-m*a)+c*a).astype(np.uint8)
def mid(f,s,x,y,a=1.,z=1.):
    if abs(z-1)>.004: h,w=s[1].shape[:2];n=(max(1,int(w*z)),max(1,int(h*z)));s=(cv2.resize(s[0],n,interpolation=1),cv2.resize(s[1],n,interpolation=1).reshape(n[1],n[0],1))
    put(f,s,x-s[1].shape[1]/2,y-s[1].shape[0]/2,a)
def word(t,f,fill,bg=None,pad=(28,10),rad=20,st=0,sf=(10,10,14,255)):
    w=int(f.getlength(t))+2*pad[0]+2*st;a,d_=f.getmetrics();h=int((a+d_)*.94)+2*pad[1]+2*st;im=Image.new('RGBA',(w+24,h+26));d=ImageDraw.Draw(im)
    if bg: d.rounded_rectangle([12,16,w+12,h+16],rad,fill=(0,0,0,120));im=im.filter(ImageFilter.GaussianBlur(6));d=ImageDraw.Draw(im);d.rounded_rectangle([12,8,w+12,h+8],rad,fill=bg)
    if st: d.text((12+w/2,8+h/2+st*.8),t,font=f,fill=sf,anchor='mm',stroke_width=st,stroke_fill=sf)
    d.text((12+w/2,8+h/2),t,font=f,fill=fill,anchor='mm',stroke_width=st,stroke_fill=sf);return spr(im)
def header():
    ls=J['head'];em=ls[-1][-1];ls=[*ls[:-1],ls[-1][:-1].rstrip()];f=TT(56);h=78;im=Image.new('RGBA',(X,190));m=Image.new('L',im.size);d=ImageDraw.Draw(m);W=[f.getlength(t)+(72 if i==len(ls)-1 else 0) for i,t in enumerate(ls)]
    for i,w in enumerate(W): d.rounded_rectangle((540-w/2-26,8+i*74,540+w/2+26,8+i*74+h),18,fill=255)
    m=m.filter(ImageFilter.GaussianBlur(5)).point(lambda v:max(0,min(255,int((v-128)*6+128))));im=Image.new('RGBA',im.size,(255,255,255,0));im.putalpha(m);d=ImageDraw.Draw(im)
    for i,(t,w) in enumerate(zip(ls,W)): d.text((540-w/2,8+i*74+h/2),t,font=f,fill=(12,12,14,255),anchor='lm')
    g=Image.new('RGBA',(136,128));ImageDraw.Draw(g).text((0,0),em,font=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109),embedded_color=True);g=g.resize((60,60),Image.LANCZOS);im.alpha_composite(g,(int(540+W[-1]/2-60),int(8+(len(ls)-1)*74+h/2-30)));return spr(im)
def board():
    """the wooden machine with the funnel cut out of it: planks, grain, a dark edge and its shadow"""
    S=2;rs=np.random.default_rng(5);h,w=Y*S,X*S;yy=np.arange(h)[:,None];g=np.zeros((h,w),np.float32)
    n=cv2.resize(rs.normal(0,1,(h//3,9)).astype(np.float32),(w,h),interpolation=3);n2=cv2.resize(rs.normal(0,1,(h//14,5)).astype(np.float32),(w,h),interpolation=3);g=n*6+n2*9
    pl=(yy//(150*S))%2;base=np.array([98,158,222],np.float32);a=np.repeat(base[None,None],h,0).repeat(w,1)+g[...,None]*np.array([.8,.95,1.0])+(pl*7)[...,None];
    seam=(yy%(150*S))<3*S;a=np.where(seam[...,None],a*.72,a);T=lambda x,y:(int(x*S),int(y*S));m=np.zeros((h,w),np.uint8);sl=sim.SLOT;polys=[[(-60,sim.RIM),(540-sl,sim.TOPY),(540-sl,2000),(-60,2000)],[(1140,sim.RIM),(540+sl,sim.TOPY),(540+sl,2000),(1140,2000)]]
    for p in polys: cv2.fillPoly(m,[np.array([T(*q) for q in p])],255,cv2.LINE_AA)
    e=cv2.erode(m,np.ones((3,3),np.uint8),iterations=7*S);rim=cv2.subtract(m,e)[...,None]/255.;a=a*(1-rim)+rim*np.array([40,84,142]);e2=cv2.erode(m,np.ones((3,3),np.uint8),iterations=2*S);r2=cv2.subtract(m,e2)[...,None]/255.;a=a*(1-r2)+r2*np.array([14,28,52])
    a*=(1-.28*np.clip((yy/S-1450)/470,0,1))[...,None]
    im=Image.fromarray(np.dstack([a[...,::-1].clip(0,255).astype(np.uint8),m]),'RGBA').resize((X,Y),Image.LANCZOS);A=im.getchannel('A');sh=Image.new('RGBA',(X,Y));sh.putalpha(A.filter(ImageFilter.GaussianBlur(20)).point(lambda v:int(v*.6)));o=Image.new('RGBA',(X,Y));o.alpha_composite(sh);o.alpha_composite(im);d=ImageDraw.Draw(o)
    for sx in(-1,1):       # brass screws
        for x,y in((500,1480),(500,1840),(300,1480)): x=540+sx*x if x!=300 else 540+sx*78;d.ellipse([x-11,y-11,x+11,y+11],fill=(196,150,60,255),outline=(90,62,18,255),width=2);d.line([(x-6,y-5),(x+6,y+5)],fill=(90,62,18,255),width=3)
    c=crest(170);o.alpha_composite(c,(815-c.width//2,1590-c.height//2));sys.path.insert(0,REPO+'/docs/marketing/statics');import kit2;kit2.brand_big(o,cx=262,y=1590,icon=58,size=30);return spr(o)
def coin():
    S=3;w,h=(2*sim.CL+4)*S,(2*sim.CT+4)*S;im=Image.new('RGBA',(w+60*S,w+60*S));x0,y0=30*S,(im.height-h)//2;g=Image.new('RGBA',(w,h));a=np.zeros((h,w,3),np.float32);u=np.linspace(0,1,h)[:,None,None];a[:]=np.array([255,214,84])*(1-np.abs(u-.32)*.95)+np.array([120,70,0])*np.abs(u-.32)*.55
    for x in range(0,w,7*S): a[int(h*.2):int(h*.8),x:x+2*S]*=.74
    a[:int(h*.13)]=a[:int(h*.13)]*.4+np.array([255,244,190])*.6;m=Image.new('L',(w,h));ImageDraw.Draw(m).rounded_rectangle([0,0,w-1,h-1],7*S,fill=255);g=Image.fromarray(a.clip(0,255).astype(np.uint8)).convert('RGBA');g.putalpha(m);ImageDraw.Draw(g).rounded_rectangle([0,0,w-1,h-1],7*S,outline=(92,54,0,255),width=2*S);im.alpha_composite(g,(x0,y0));im=im.resize((im.width//S,)*2,Image.LANCZOS);return spr(im)
def rot(s,an):
    c,m=s;h,w=m.shape[:2];M=cv2.getRotationMatrix2D((w/2-.5,h/2-.5),-math.degrees(an),1);return cv2.warpAffine(c,M,(w,h)),cv2.warpAffine(m,M,(w,h))[...,None]
SH=4;fx=lambda p:np.round(np.array(p)*2**SH).astype(np.int32)
def disc(f,x,y,r,c): cv2.circle(f,(int(x*16),int(y*16)),int(r*16),c,-1,cv2.LINE_AA,SH)
G={}
def cached(k,fn):
    if k not in G: G[k]=fn()
    return G[k]
def drumpic(lit):
    r=50;S=3;im=Image.new('RGBA',(150*S,150*S));d=ImageDraw.Draw(im);c=75*S
    for rr,cl in((r+6,(20,14,20,255)),(r+2,(255,255,255,255)),(r-5,(255,222,70,255) if lit else (*COL,255)),(r-13,(255,255,255,255))): d.ellipse([c-rr*S,c-rr*S,c+rr*S,c+rr*S],fill=cl)
    b=crest(48*S);im.alpha_composite(b,(c-b.width//2,c-b.height//2));im=im.resize((150,150),Image.LANCZOS)
    if lit: g=Image.new('RGBA',(150,150));ImageDraw.Draw(g).ellipse([8,8,142,142],fill=(255,226,110,190));g=g.filter(ImageFilter.GaussianBlur(9));g.alpha_composite(im);im=g
    return spr(im)
rg=random.Random(11);SP=[]           # sparks at every hit, coins and confetti at the end
for t,k,i,j,x,y in RUN['ev']:
    if k in('fire','in') or t>END-.05: continue
    for _ in range(5 if k!='drum' else 11): a=rg.uniform(0,6.28);v=rg.uniform(120,460)*(1.4 if k=='drum' else 1);SP.append((t,rg.uniform(.22,.42),x,y,v*math.cos(a),v*math.sin(a),rg.uniform(2.5,5.5)))
CF=[(rg.uniform(0,.35),540+rg.uniform(-40,40),1400,rg.gauss(0,520),-rg.uniform(900,2300),rg.uniform(8,18),rg.choice(((60,214,255),(80,220,90),(255,170,60),(90,80,250),(255,255,255))),rg.uniform(-9,9),rg.uniform(0,6)) for _ in range(230)]
def bgframe(k):
    if G.get('bgn') is None: return cached('nobg',nobg)
    return None
def nobg():      # no face: the club's colours and a big soft crest
    yy=np.linspace(0,1,Y)[:,None,None];a=(np.array(COL[::-1],float)*.62*(1-yy)+np.array([30,14,20])*yy)*np.ones((Y,X,1));im=Image.fromarray(a.clip(0,255).astype(np.uint8)[...,::-1]).convert('RGBA');c=crest(560);c.putalpha(c.getchannel('A').point(lambda v:int(v*.30)));im.alpha_composite(c,(540-c.width//2,860-c.height//2));return np.asarray(im.convert('RGB'))[...,::-1].copy()
def frame(k,bg=None):
    v=k/FPS;t=rt(v);u=t*FPS-1;i=max(0,min(len(R)-1,int(u)));j=min(len(R)-1,i+1);q=max(0,min(1,u-i));A,B=R[i],R[j];x,y,an,f0,f1=[A[z]+(B[z]-A[z])*q for z in range(5)];f=(bg if bg is not None else cached('nobg',nobg)).copy();E=v>=VE
    if bg is not None: cv2.rectangle(f,(500,1450),(580,1920),(24,18,16),-1)
    # drums and flippers sit on the board
    hits=[e for e in RUN['ev'] if e[1]=='drum' and 0<=t-e[0]<.16];put(f,cached('board',board),0,0)
    for n,(dx,dy,r) in enumerate(sim.DR): lit=any(e[2]==n for e in hits);mid(f,cached(('d',lit),lambda:drumpic(lit)),dx,dy,1,1.14 if lit else 1)
    gl=.5+.5*math.sin(v*9);c_=COL[::-1]
    for s,fa in((1,f0),(-1,f1)):
        bx=540-s*225;by=sim.TOPY-225*(sim.TOPY-sim.RIM)/540-10;a0=math.atan2(sim.TOPY-sim.RIM,540);dx,dy=s*sim.FL*math.cos(a0),sim.FL*math.sin(a0);ex,ey=bx+dx*math.cos(fa)-dy*math.sin(fa),by+dx*math.sin(fa)+dy*math.cos(fa)
        for w,cl in((34,(18,14,22)),(26,(255,255,255)),(16,c_)): cv2.line(f,tuple(int(z) for z in fx((bx,by))),tuple(int(z) for z in fx((ex,ey))),cl,w,cv2.LINE_AA,SH)
        disc(f,bx,by,21,(18,14,22));disc(f,bx,by,16,(255,255,255));disc(f,bx,by,8,c_)
        for z in range(3): disc(f,540+s*(sim.SLOT+24),sim.TOPY+40+z*44,9,tuple(int(p*(.35+.65*(1 if (int(v*7)-z)%3==0 else 0))) for p in ((80,230,255))))
    for t0,l,sx,sy,vx,vy,r in SP:
        p=t-t0
        if 0<=p<l: disc(f,sx+vx*p,sy+vy*p+700*p*p,r*(1-p/l),(120,232,255))
    if y<2100: s=rot(cached('coin',coin),an);z=cached('csh',lambda:(np.zeros_like(G['coin'][0]),cv2.GaussianBlur(G['coin'][1],(0,0),7)[...,None]));h=rot(z,an);put(f,h,x-h[1].shape[1]/2+7,y-h[1].shape[0]/2+13,.45);put(f,s,x-s[1].shape[1]/2,y-s[1].shape[0]/2)
    put(f,cached('hd',header),0,250)
    yr=year(t);ty=max([y_ for y_ in YT if y_<=t] or [-9]);p=t-ty;dec=yr%10==0 and p<.5
    mid(f,cached(('y',yr,dec),lambda:word(str(yr),AN(132),(255,255,255,255) if dec else (255,214,40,255),st=9)),540,492,1,1+.16*math.exp(-max(0,p)*16)*(1 if not E else 0))
    for t0 in YT:       # a small +1 at the hit
        p=t-t0
        if 0<=p<.45 and not E:
            e=next(e for e in RUN['ev'] if e[0]==t0);mid(f,cached('p1',lambda:word('+1',AN(44),(255,255,255,255),st=5)),min(1010,max(70,e[4])),e[5]-34-70*p,1-p/.45)
    for ys,w in J.get('facts',{}).items():
        n=int(ys)-Y0-1
        if n<len(YT):
            p=v-vt(YT[n])
            if 0<=p<1.7 and not E: mid(f,cached(('f',ys),lambda:word(w,PX(40),(18,20,34,255),(255,255,255,255),rad=30)),540,612,min(1,p/.1,(1.7-p)/.15),.8+.2*min(1,p/.12))
    for tn in RUN['near']:
        p=v-vt(tn)
        if .08<=p<.85 and not E: mid(f,cached('nm',lambda:word('SO CLOSE!',AN(96),(255,255,255,255),st=9,sf=(200,20,40,255))),540,1300,min(1,(.85-p)/.15),1+.25*math.exp(-(p-.08)*14))
    if E:
        p=v-VE
        if p<.3: f=cv2.addWeighted(f,1-.7*(1-p/.3),np.full_like(f,255),.7*(1-p/.3),0)
        for t0,cx,cy,vx,vy,sz,cl,w,a in CF:
            z=p-t0
            if z>0:
                px,py=cx+vx*z*(1-.12*z),cy+vy*z+1250*z*z*.62;o=abs(math.cos(a+w*z));
                if -20<px<X+20 and -20<py<Y: cv2.fillPoly(f,[fx([(px+sz*math.cos(a+w*z*.4+b)*(o if m%2 else 1),py+sz*math.sin(a+w*z*.4+b)) for m,b in enumerate((0,1.57,3.14,4.71))])],cl,cv2.LINE_AA,SH)
        for n,(w,yy_,fn,cl,bg_,dl) in enumerate(((J['name'],700,AN(150 if len(J['name'])<9 else 124),(255,255,255,255),None,.25),(J['result']+f' IN {LAST}',880,AN(100),(255,255,255,255),(*COL,255),.5),(J['ask'],1290,PX(40),(18,20,34,255),(255,212,70,255),1.5))):
            if p>dl: g=(p-dl);mid(f,cached(('e',n),lambda:word(w,fn,cl,bg_,st=0 if bg_ else 10,pad=(36,8))),540,yy_,min(1,g/.12),1+.3*math.exp(-g*13)*math.cos(g*22))
    return f
def setup(): board_=cached('board',board);cached('coin',coin);cached('hd',header);cached('nobg',nobg)
def reader(v0):
    if not J.get('bg'): return None
    p=subprocess.Popen(['ffmpeg','-v','error','-ss',f'{v0:.4f}','-i',REPO+'/'+J['bg'],'-vf',f"fps={FPS},scale={int(1080*J.get('bgz',1))}:-2,eq=contrast=1.03:saturation=1.05",'-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE);w=int(1080*J.get('bgz',1));h=int(round(w*16/9/2)*2);last=[None]
    def nx():
        b=p.stdout.read(w*h*3)
        if len(b)==w*h*3: last[0]=np.frombuffer(b,np.uint8).reshape(h,w,3)
        s=last[0]
        if s is None: return None
        o=np.zeros((Y,X,3),np.uint8);dx=(w-X)//2+J.get('bgdx',0);dy=J.get('bgdy',0);z=s[max(0,dy):max(0,dy)+Y,max(0,dx):max(0,dx)+X];o[:z.shape[0],:z.shape[1]]=z;return o
    return nx
def part(a):
    n,k0,k1=a;p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{X}x{Y}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-threads','1',f"{WK}/{J['out']}_{n:02d}.mp4"],stdin=subprocess.PIPE);rd=reader(k0/FPS)
    for k in range(k0,k1): p.stdin.write(frame(k,rd() if rd else None).tobytes())
    p.stdin.close();p.wait();return n
if __name__=='__main__':
    print('end',round(END,2),'shown at',round(VE,2),'total',round(TOTAL,1),'year',LAST,'near',[round(vt(n),2) for n in RUN['near']],flush=True);setup()
    if 'info' in sys.argv: print('years at',{Y0+n+1:round(vt(t),2) for n,t in enumerate(YT) if (Y0+n+1)%10==0 or n<2});sys.exit()
    if 'still' in sys.argv:
        I=[]
        for t in map(float,sys.argv[sys.argv.index('still')+1:]): rd=reader(t);I.append(cv2.resize(frame(min(NF-1,int(t*FPS)),rd() if rd else None),(432,768),interpolation=3))
        cv2.imwrite('/tmp/coin.jpg',np.hstack(I));sys.exit()
    n=16
    with Pool(4) as p: list(p.imap_unordered(part,[(i,NF*i//n,NF*(i+1)//n) for i in range(n)]))
    open(WK+'parts.txt','w').write(''.join(f"file '{J['out']}_{i:02d}.mp4'\n" for i in range(n)));subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',WK+'parts.txt','-c','copy',WK+J['out']+'_silent.mp4'],check=True);[os.remove(WK+f"{J['out']}_{i:02d}.mp4") for i in range(n)];print('DRAWN')
