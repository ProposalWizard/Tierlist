# SCORE PREDICTIONS: every game plays out at once on one clock, momentum up for the home side and down for the away side (the format of short 585, Mikey's,
# rebuilt to run about twice as fast: Harry, 31 Dec 2026, "keep it in the same format ... just faster"). python3 scores.py mw19.json|big.json [still t..]
import sys,random
from common import *
C.update({'Bologna':(107,(26,47,72)),'Juventus':(111,(150,150,160))})
MO=lambda z,w=900:(lambda f:(f.set_variation_by_axes([w]),f)[1])(F_('Montserrat.ttf',z)) if os.path.exists(FT+'Montserrat.ttf') else PX(z)
J=json.load(open(sys.argv[1]));G=J['games'];N=len(G);rg=random.Random(J.get('seed',5));L,R_=97,992;TOP=466;PIT=1080/N;RH=PIT-14 if N>8 else PIT-20;Q=RH/94 if N<=8 else 1.;Q=min(Q,1.55);IN,HALF,HT,FTD=1.25,J.get('half',8.2),.75,3.9
TX0=L+398 if N>8 else L+470;TX1=R_-24;KO=IN;T45=KO+HALF;T46=T45+HT;TFT=T46+HALF;TOTAL=TFT+FTD;NF=int(TOTAL*FPS);STAG=.62/N
def clock(t): return 0 if t<KO else (t-KO)/HALF*45 if t<T45 else 45 if t<T46 else 45+(t-T46)/HALF*49 if t<TFT else 94
def when(m): return KO+m/45*HALF if m<=45 else T46+(m-45)/49*HALF
# goal minutes: every goal in the whole matchweek gets its own moment, so the eye can follow them
goals=[[] for _ in G];A=[(i,s) for i,g in enumerate(G) for s in(0,1) for _ in range(g['s'][s])];n=len(A);sl=[3+q*(90/n) for q in range(n)];rg.shuffle(A)
for tr in range(4000):
    rg.shuffle(A);last={};ok=True
    for q,(i,s) in enumerate(A):
        if i in last and q-last[i]<max(2,n//9): ok=False;break
        last[i]=q
    if ok: break
for m,(i,s) in zip(sl,A): goals[i].append((min(93,m+rg.uniform(0,90/n*.45)),s))
def mom(i):
    k=np.zeros(189);r=np.random.default_rng(J.get('seed',5)*50+i);z=np.convolve(r.normal(0,1,260),np.hanning(15)/7,'same')[20:209];w=np.convolve(r.normal(0,1,260),np.hanning(5)/2.4,'same')[20:209];k=z*.62+np.abs(w)*np.sign(z)*.26+(G[i]['s'][0]-G[i]['s'][1])*.05;x=np.arange(189)/2
    for m,s in goals[i]: k+=(1 if s==0 else -1)*1.15*np.exp(-((x-m+.6)/2.6)**2)
    return np.clip(k*.62,-1,1)
MM=[mom(i) for i in range(N)];EX=[]
for i in range(N):
    e=[]
    for _ in range(rg.randint(2,4)): e.append((rg.uniform(14,90),rg.choice((0,1)),'card'))
    for s in(0,1): e+=[(rg.uniform(58,84),s,'sub') for _ in range(rg.randint(1,2))]
    keep=[]
    for x in sorted(e):
        if all(abs(x[0]-m)>4.5 or x[1]!=s for m,s in goals[i]) and all(abs(x[0]-y[0])>3.6 or x[1]!=y[1] for y in keep): keep.append(x)
    EX.append(keep)
P={}
def c(k,fn=None):
    if k not in P: P[k]=fn()
    return P[k]
def rowy(i): return TOP+i*PIT
def crest(n,z):
    b=Image.open(BD+f'{C[n][0]}.png').convert('RGBA');b=b.crop(b.getchannel('A').getbbox());k=z/max(b.size)
    if n in('Spurs','Juventus','Forest','Liverpool'): w=Image.new('RGBA',b.size,(255,255,255,255));w.putalpha(b.getchannel('A'));b=w      # dark or red on the dark row: all white
    return b.resize((max(1,int(b.width*k)),max(1,int(b.height*k))),Image.LANCZOS)
def lift(cl): return tuple(int(v+(255-v)*.12) for v in cl)
def base():
    yy,xx=np.mgrid[0:Y,0:X].astype(np.float32);k=np.clip(yy/Y,0,1)[...,None];a=np.array([36,26,120],np.float32)*(1-k)+np.array([122,100,192],np.float32)*k;gl=np.exp(-(((xx-540)/620)**2+((yy-520)/420)**2))[...,None];a+=gl*np.array([26,20,60]);im=Image.fromarray(a.clip(0,255).astype(np.uint8)).convert('RGBA');o=Image.new('RGBA',(X,Y));d=ImageDraw.Draw(o);r=random.Random(3)
    for _ in range(16): x,y,l=r.randint(-200,1000),r.randint(0,1900),r.randint(160,420);d.line([x,y,x+l,y-l*.36],fill=(255,255,255,18),width=r.choice((5,8,12)))
    im.alpha_composite(o);d=ImageDraw.Draw(im)
    def T(t,y,f,cl,sp=0):
        w=sum(f.getlength(h)+sp for h in t)-sp;s=Image.new('RGBA',(X,Y));e=ImageDraw.Draw(s)
        for pas,(dx,fl) in enumerate(((4,(12,6,50,150)),(0,cl))):
            x=540-w/2
            for h in t: e.text((x,y+dx),h,font=f,fill=fl,anchor='lm');x+=f.getlength(h)+sp
            if pas==0: s=s.filter(ImageFilter.GaussianBlur(5));e=ImageDraw.Draw(s)
        im.alpha_composite(s)
    T(J['title'],157,MO(46,800),(255,)*4,5);z=94
    while MO(z).getlength('SCORE PREDICTIONS')>880: z-=1
    T('SCORE PREDICTIONS',226,MO(z),(255,)*4);T(J['sub'],300,MO(40,800),(255,222,62,255),1);d=ImageDraw.Draw(im);d.rounded_rectangle([L,397,R_,408],6,fill=(26,14,84,255));d.rectangle([L+(R_-L)*45/94-1,390,L+(R_-L)*45/94+2,414],fill=(255,)*4)
    for t,x,an in(("0'",L,'lm'),("45'",L+(R_-L)*45/94,'mm'),("90+4'",R_,'rm')): d.text((x,430),t,font=MO(23,800),fill=(255,)*4,anchor=an)
    for i,g in enumerate(G):
        y=rowy(i);S=2;w,h=R_-L,int(RH);c_=Image.new('RGBA',(w*S,h*S),(26,13,86,255));u=np.linspace(0,1,w*S)[None,:,None];ar=np.asarray(c_).astype(np.float32).copy();f_=np.clip(1-u/.40,0,1)*.62
        for z0,z1,nm in((0,h*S//2,g['h']),(h*S//2,h*S,g['a'])): ar[z0:z1,:,:3]=ar[z0:z1,:,:3]*(1-f_)+np.array(lift(C[nm][1]))*f_;ar[z0:z1,:int(10*S),:3]=lift(lift(C[nm][1]))
        c_=Image.fromarray(ar.clip(0,255).astype(np.uint8),'RGBA');m=Image.new('L',c_.size);ImageDraw.Draw(m).rounded_rectangle([0,0,w*S-1,h*S-1],20*S,fill=255);c_.putalpha(m);c_=c_.resize((w,h),Image.LANCZOS);sh=Image.new('RGBA',(X,h+60));ImageDraw.Draw(sh).rounded_rectangle([L,30,R_,30+h],20,fill=(8,2,40,130));im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)),(0,int(y-24)));im.alpha_composite(c_,(L,int(y)));d=ImageDraw.Draw(im);d.line([TX0,y+RH/2,TX1,y+RH/2],fill=(94,82,150,255),width=2)
    kit=Image.new('RGBA',(X,Y));sys.path.insert(0,REPO+'/docs/marketing/statics');import kit2;kit2.brand_big(kit,cx=540,y=1790,icon=66,size=48);im.alpha_composite(kit);return np.asarray(im.convert('RGB'))[...,::-1].copy()
def names(i,ft):
    g=G[i];w,h=TX0-L,int(RH);im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im);sx=w-54*Q-6;hs,as_=g['s']
    for q,nm in((0,g['h']),(1,g['a'])):
        lo=ft and ((hs<as_ and q==0) or (hs>as_ and q==1));y=h*(.27 if q==0 else .73);b=crest(nm,36*Q);b.putalpha(b.getchannel('A').point(lambda v:int(v*(.35 if lo else 1))));im.alpha_composite(b,(int(42*min(1.15,Q)-b.width/2+4),int(y-b.height/2)));z=int(31*Q);t=J.get('names',{}).get(nm,nm).upper();x=int(74*Q**.8)
        while max(MO(z).getlength(J.get('names',{}).get(o_,o_).upper()) for g_ in G for o_ in(g_['h'],g_['a']))>sx-26*Q-x: z-=1
        d.text((x,y),t,font=MO(z),fill=(255,255,255,95 if lo else 255),anchor='lm')
    return spr(im)
def num(v,cl): z=int(40*Q);im=Image.new('RGBA',(z+8,z+8));d=ImageDraw.Draw(im);d.rounded_rectangle([4,4,z+4,z+4],10,fill=cl);d.text((4+z/2,4+z/2),str(v),font=MO(int(31*Q)),fill=(26,13,86,255),anchor='mm');return spr(im)
def ballpic(cl):
    q=4;z=int(27*Q)*q;im=Image.new('RGBA',(z+16*q,)*2);d=ImageDraw.Draw(im);o=8*q;cc=o+z/2;d.ellipse([o-3*q,o-3*q,o+z+3*q,o+z+3*q],fill=(*cl,255));d.ellipse([o,o,o+z,o+z],fill=(255,)*4);pen=lambda x,y,r,a:d.polygon([(x+r*math.cos(a+k*1.2566),y+r*math.sin(a+k*1.2566)) for k in range(5)],fill=(16,16,30,255));pen(cc,cc,z*.2,-1.57)
    for k in range(5): a=-1.57+k*1.2566;pen(cc+z*.40*math.cos(a),cc+z*.40*math.sin(a),z*.13,a+3.14)
    return spr(im.resize((im.width//q,)*2,Image.LANCZOS))
def cardpic(): im=Image.new('RGBA',(64,64));ImageDraw.Draw(im).rounded_rectangle([20,14,44,50],5,fill=(255,206,46,255));z=int(34*Q);return spr(im.resize((z,z),Image.LANCZOS))
def subpic(): im=Image.new('RGBA',(80,80));d=ImageDraw.Draw(im);d.polygon([(26,20),(38,38),(30,38),(30,60),(22,60),(22,38),(14,38)],fill=(60,230,130,255));d.polygon([(54,60),(66,42),(58,42),(58,20),(50,20),(50,42),(42,42)],fill=(255,80,90,255));z=int(32*Q);return spr(im.resize((z,z),Image.LANCZOS))
def pill(t): return word(t,MO(26),(30,16,96,255),(255,255,255,255),pad=(18,5),rad=24)
GR,BL=(142,226,46),(255,206,46)      # bgr: green up, blue down
def setup():
    c('base',base);[c(('nm',i,f),lambda i=i,f=f:names(i,f)) for i in range(N) for f in(0,1)];[c(('v',v,k),lambda v=v,cl=cl:num(v,cl)) for v in range(8) for k,cl in(('w',(255,255,255,255)),('g',(255,206,62,255)),('l',(140,130,180,255)))];c('bh',lambda:ballpic((46,226,142)));c('ba',lambda:ballpic((46,206,255)));c('card',cardpic);c('sub',subpic);c('ht',lambda:word('HALF TIME',MO(46),(30,16,96,255),(255,255,255,255),pad=(30,12),rad=40));c('q1',lambda:word('WHAT ARE YOUR PREDICTIONS?',MO(44),(255,255,255,255)));c('q2',lambda:word('COMMENT BELOW',MO(34),(255,222,62,255)));[c(('cr',n),lambda n=n:spr(crest(n,74*Q))) for g in G for n in(g['h'],g['a'])];[c(('pl',m),lambda m=m:pill(f"{m}'")) for m in range(0,95)];c('plh',lambda:pill('HALF TIME'));c('plf',lambda:pill('FULL TIME'))
XM=lambda m:TX0+(TX1-TX0)*m/94
def frame(k):
    t=k/FPS;m=clock(t);f=c('base').copy();bx=int(L+(R_-L)*m/94)
    if m>0: cv2.rectangle(f,(L,397),(bx,408),(150,224,40),-1);r=f[397:409,L:bx];r[:]=(np.linspace(0,1,max(1,bx-L))[None,:,None]*np.array([246,212,50])+(1-np.linspace(0,1,max(1,bx-L))[None,:,None])*np.array([140,226,46]))
    pl=c('plf') if t>=TFT else c('plh') if T45<=t<T46 else c(('pl',max(1,min(94,int(m)+1))));w=pl[1].shape[1];put(f,pl,min(max(bx-w/2,L-15),R_+15-w),338)
    for i,g in enumerate(G):
        y=rowy(i);t0=.10+i*STAG;u=t-t0;my=y+RH/2;ft=t>=TFT+.10+i*.07
        if u<.42:      # the two badges fly together and smash
            e=max(0,u)/.42;e=e*e
            mid(f,c(('cr',g['h'])),L+110+(425-60*Q**.5-110)*e,my);mid(f,c(('cr',g['a'])),R_-110-(R_-L-110-425-60*Q**.5-0)*e+(0),my);continue
        if u<.72:
            q=(u-.42)/.30;ov=f[int(y):int(y+RH),L:R_];ov[:]=(ov*(1-.6*(1-q))+255*.6*(1-q)).astype(np.uint8);cv2.ellipse(f,(540,int(my)),(int(60+q*400),int((RH/2-3)*min(1,.5+q))),0,0,360,(80,214,255),3,cv2.LINE_AA)
        a=min(1,(u-.42)/.2);sc=[sum(1 for q,s in goals[i] if s==z and q<=m) for z in(0,1)];lg=max([when(q) for q,s in goals[i] if q<=m] or [-9]);gs=t-lg
        if 0<=gs<.75:      # goal: the row lights up and the net shakes behind the score
            k_=1-gs/.75;ov=f[int(y):int(y+RH),L:R_];s=[s for q,s in goals[i] if when(q)==lg][0];cl=np.array(GR if s==0 else BL,float);ov[:]=(ov*(1-.34*k_)+cl*.34*k_).astype(np.uint8);x0=int(TX0-66*Q);x1=int(x0+210*Q);am=k_
            for z in range(x0,x1,int(14*Q)): xx=int(z+3*math.sin(gs*60+z)*k_);cv2.line(f,(xx,int(y)),(z,int(y+RH)),(200,190,210),1,cv2.LINE_AA)
            for z in range(int(y),int(y+RH),int(14*Q)): cv2.line(f,(x0,z),(x1,z),(200,190,210),1,cv2.LINE_AA)
            cv2.polylines(f,[np.array([[x0,int(y+RH)],[x0,int(y+3)],[x1,int(y+3)],[x1,int(y+RH)]],np.int32)],False,(255,255,255),max(4,int(6*Q)),cv2.LINE_AA)
            cv2.rectangle(f,(L,int(y)),(R_,int(y+RH)),tuple(int(v) for v in cl),4,cv2.LINE_AA)
        put(f,c(('nm',i,1 if ft else 0)),L,int(y),a)
        # momentum
        n_=min(189,int(m*2)+1);X_=TX0+np.arange(n_)*(TX1-TX0)/188;M=MM[i][:n_];hh=RH*.42
        if n_>2:
            for sg,cl in((1,GR),(-1,BL)):
                v=np.clip(M*sg,0,1)*hh;pts=np.concatenate([np.stack([X_,my-sg*v],1),[[X_[-1],my],[X_[0],my]]]);cv2.fillPoly(f,[np.int32(pts*16)],cl,cv2.LINE_AA,4)
        for q,s,kd in EX[i]:
            if q<=m: p=min(1,(t-when(q))/.15);mid(f,c(kd),XM(q),my+(-1 if s==0 else 1)*RH*.29,p,.6+.4*p)
        for q,s in goals[i]:
            if q<=m: p=t-when(q);mid(f,c('bh' if s==0 else 'ba'),XM(q),my+(-1 if s==0 else 1)*RH*.29,1,1+1.6*math.exp(-p*9)*abs(math.cos(p*13)),p*9 if p<.5 else 0)
        if KO<=t<TFT: cv2.line(f,(int(XM(m)),int(y+4)),(int(XM(m)),int(y+RH-4)),(255,255,255),3,cv2.LINE_AA)
        sx=TX0-54*Q-6+ -0
        for z in(0,1):
            jz=[when(q) for q,s in goals[i] if s==z and q<=m];p=t-(jz[-1] if jz else -9);k2='w'
            if ft: d_=g['s'][z]-g['s'][1-z];k2='g' if d_>0 else 'l' if d_<0 else 'w'
            mid(f,c(('v',sc[z],'g' if 0<=p<.5 else k2)),sx+20*Q-6,y+RH*(.27 if z==0 else .73),a,(1+.9*math.exp(-p*10)) if p>=0 else 1)
        if ft: p=t-(TFT+.10+i*.07);cl=(150,226,46);cv2.rectangle(f,(int(sx-8*Q),int(y+5)),(int(sx+36*Q),int(y+RH-5)),cl,3,cv2.LINE_AA);
        if ft and p<.25: ov=f[int(y):int(y+RH),L:R_];ov[:]=(ov*(1-.5*(1-p/.25))+255*.5*(1-p/.25)).astype(np.uint8)
    if T45<=t<T46: p=t-T45;mid(f,c('ht'),540,1600,min(1,p/.08),1+.4*math.exp(-p*16))
    if t>TFT+.9: p=t-TFT-.9;mid(f,c('q1'),540,1596,min(1,p/.1),(1+.3*math.exp(-p*14))*(1+.02*math.sin(p*6)));mid(f,c('q2'),540,1652,min(1,max(0,p-.2)/.1))
    return f
def sound(sil):
    n=int(TOTAL*SR);o=np.zeros(n+SR);cr=norm(SFX('match-crowd'),.42);[lay(o,cr,x) for x in np.arange(0,TOTAL,len(cr)/SR-.4)];th=norm(FOL('chest_thud'),.8);kk=norm(SFX('kick-hard'),.7);net=norm(SFX('goal-net'),.6);ro=norm(FOL('crowd_roar'),.62);ch=norm(SFX('crowd-cheer-small'),.5);bo=norm(SFX('ui-confirm-arcade'),.28);wh=norm(SFX('whistle-start'),.4);wf=norm(SFX('whistle-full'),.42);wt=norm(SFX('whistle-half'),.4)
    for i in range(N): lay(o,th,.10+i*STAG+.40,.75)
    lay(o,wh,KO-.1);lay(o,wt,T45);lay(o,wh,T46-.05,.7);lay(o,wf,TFT)
    al=sorted((when(q),i) for i in range(N) for q,s in goals[i])
    for a,(t,i) in enumerate(al): r=(ro if a%2 else ch)[:int(1.1*SR)].copy();r[-int(.6*SR):]*=np.linspace(1,0,int(.6*SR));lay(o,kk,t-.03);lay(o,net,t+.02,.8);lay(o,bo,t+.03);lay(o,r,t,.75)
    for i in range(N): lay(o,th,TFT+.10+i*.07,.4)
    finish(o,sil,WK+J['id']+'.mp4',n)
if __name__=='__main__':
    print(J['id'],round(TOTAL,1),'s goals',n,'last',max(q for g in goals for q,_ in g));setup()
    if 'still' in sys.argv: cv2.imwrite('/tmp/sp.jpg',np.hstack([cv2.resize(frame(int(float(x)*FPS)),(540,960),interpolation=3) for x in sys.argv[sys.argv.index('still')+1:]]));sys.exit()
    if 'cover' in sys.argv:      # the games with question marks: never the answer
        goals[:]=[[] for _ in G];P['v',0,'w']=num('?',(255,206,62,255));f=frame(int((T45-.9)*FPS));mid(f,c('cv',lambda:word('DO YOU AGREE?',MO(58),(30,16,96,255),(255,206,62,255),pad=(36,14),rad=40)),540,1610);cv2.imwrite(WK+J['id']+'_cover.jpg',f,[1,94]);sys.exit()
    sound(render(frame,NF,J['id'],setup));print('DONE')
