# comp.py <episode> [out.mp4] : pictures + captions + voice, music and real sounds -> 1080x1920 mp4. Run after render.sh says PARTDONE for every part.
import sys,os,json,math,glob,subprocess,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(HERE+'/../..');W=os.environ.get('SHORTS3D',REPO+'/.recordings/shorts3d');ep=sys.argv[1];E=json.load(open(f'{HERE}/episodes/{ep}.json'));WD=W+'/'+E['code'];FPS=E.get('fps',24);X,Y=1080,1920
SH=json.load(open(WD+'/shots.json'));J=json.load(open(WD+'/words.json'));out=sys.argv[2] if len(sys.argv)>2 else f"{WD}/023 - {E['title'].replace('?','').replace(':','')} - Short - v{E.get('v',1)} - 9x16.mp4"
F=[]
for i,(n,a,b) in enumerate(SH):
    d=glob.glob(f'{WD}/frames/??_{n}');assert d,('not drawn',n);k=round(b*FPS)-round(a*FPS);P=[f'{d[0]}/{q:04d}.jpg' for q in range(k)];miss=[p for p in P if not os.path.exists(p)];assert not miss,(n,len(miss),'pictures missing');F+=P
FT=J['lines'][-1]['e']+.15 if E.get('follow',1) and J['lines'] else 1e6   # when he says 'Follow for more'
while FT<1e5 and len(F)/FPS<FT+1.2: F.append(F[-1])
DUR=len(F)/FPS
LOOP=bool(E.get('loop'));PT=[next(l['s'] for l in J['lines'] if l['id']==E['pop'])+.25,DUR-.10] if isinstance(E.get('pop'),str) else E.get('pop')   # 'pop': the line during which Follow for more is on screen
# ------------------------------------------------------------ captions: 1 to 3 words, small, white, like his
font=ImageFont.truetype(REPO+'/.recordings/fonts/Poppins-Bold.ttf',E.get('capsize',62))
def chunks():
    C=[]
    for l in J['lines']:
        g=[]
        for w in l['words']:
            t=' '.join(x['w'] for x in g+[w])
            if g and (len(t)>17 or len(g)>=3 or g[-1]['w'][-1] in '.,!?'): C.append(g);g=[]
            g.append(w)
        if g: C.append(g)
    R=[]
    for i,g in enumerate(C): t=' '.join(x['w'] for x in g).strip(' .,"');t=E.get('spell',{}).get(t,t);e=C[i+1][0]['s'] if i+1<len(C) else g[-1]['e']+.4;R.append((g[0]['s'],min(e,g[-1]['e']+.45),t))
    return R
def cap(t):
    w=int(font.getlength(t))+80;h=130;m=Image.new('L',(w,h));d=ImageDraw.Draw(m);d.text((w/2,h/2),t,255,font=font,anchor='mm',stroke_width=5,stroke_fill=255);sh=np.asarray(m.filter(ImageFilter.GaussianBlur(7)),np.float32)/255;st=np.asarray(m,np.float32)/255;m2=Image.new('L',(w,h));ImageDraw.Draw(m2).text((w/2,h/2),t,255,font=font,anchor='mm');f=np.asarray(m2,np.float32)/255;a=np.clip(np.maximum(np.clip(sh*1.1,0,.75),st*.85),0,1);return f,np.maximum(a,f)
SM=[(next(a for n,a,b in SH if n==q[0])+q[1],q[2]) for q in E.get('smear',[])]
C=chunks();CI=[(s,e,*cap(t),t) for s,e,t in C];CY=E.get('capy',1372)
sys.path.insert(0,REPO+'/docs/marketing/statics')
def title(tx,y,sz,c,cx=X/2):   # cx: where its middle sits, left to right
    f=ImageFont.truetype(REPO+'/.recordings/fonts/Poppins-ExtraBold.ttf',sz);im=Image.new('RGBA',(X,Y));sh=Image.new('RGBA',(X,Y));ImageDraw.Draw(sh).text((cx,y+4),tx,(0,0,0,235),font=f,anchor='mm',stroke_width=10,stroke_fill=(0,0,0,235));im=Image.alpha_composite(im,sh.filter(ImageFilter.GaussianBlur(9)));ImageDraw.Draw(im).text((cx,y),tx,c,font=f,anchor='mm',stroke_width=3,stroke_fill=(8,10,18,255));a=np.asarray(im,np.float32);q=np.where(a[...,3]>0);b=(q[0].min(),q[0].max()+1,q[1].min(),q[1].max()+1);k=a[b[0]:b[1],b[2]:b[3]];return b,k[...,:3][...,::-1].copy(),k[...,3:]/255
TI=[(q[0],q[1],*title(*q[2:7])) for q in E.get('titles',[])]
# 'tags': [{name, side, colour, swap}] small pills that follow a name in the picture (labels.json: where each name is, frame by frame)
def pillpic(lines,c,sz=40):
    f=ImageFont.truetype(REPO+'/.recordings/fonts/Poppins-ExtraBold.ttf',sz);w=int(max(f.getlength(x) for x in lines))+34;h=int(sz*1.02*len(lines))+16;k=Image.new('RGBA',(w+16,h+16));d=ImageDraw.Draw(k);d.rounded_rectangle((8,11,w+8,h+11),16,fill=(4,8,20,150));k=k.filter(ImageFilter.GaussianBlur(4));d=ImageDraw.Draw(k);d.rounded_rectangle((8,8,w+8,h+8),16,fill=c)
    for i,x in enumerate(lines): d.text((8+w/2,8+h/2+(i-(len(lines)-1)/2)*sz*1.02),x,font=f,fill=(11,20,44,255),anchor='mm')
    a=np.asarray(k,np.float32);return a[...,:3][...,::-1].copy(),a[...,3:]/255
TG=E.get('tags',[]);LAB=json.load(open(WD+'/labels.json')) if TG else {}
for q in TG: q['one']=pillpic([q['text']],q['colour']);q['two']=pillpic(q['text'].split(' '),q['colour'])
def tags(i,t):
    for n,q in enumerate(TG):
        L=LAB.get(str(int(round(t*FPS))));x0,x1,y0,y1=L[n];mode=next(m for a,m in reversed(q['when']) if t>=a);co,al=q['two' if mode=='left' else 'one'];z=min(1.,max(.62,(y1-y0)/38));h,w=int(co.shape[0]*z),int(co.shape[1]*z)
        cx,cy={'left':(x0-10-w/2,y1+4),'right':(x1+10+w/2,(y0+y1)/2),'leftone':(x0-10-w/2,(y0+y1)/2),'above':((x0+x1)/2,y0-14-h/2),'below':((x0+x1)/2,y1+86*z+h/2)}[mode];cx=min(1010-w/2,max(60+w/2,cx));cy=max(cy,barlow(t)+h/2+8) if mode=='left' and BA and t<BA['end'] else cy;a,b=int(cy-h/2),int(cx-w/2);co=cv2.resize(co,(w,h),interpolation=cv2.INTER_AREA);al=cv2.resize(al,(w,h),interpolation=cv2.INTER_AREA)[...,None];r=i[a:a+h,b:b+w];r[:]=r*(1-al)+co*al
def header(lines,y,sz=56):
    """'header' [[from,to,[lines],top y,size]]: TikTok's own caption look, a white box hugging each line. A line may end in one emoji."""
    f=ImageFont.truetype(REPO+'/.recordings/fonts/TikTokSans.ttf',sz)
    try: f.set_variation_by_axes([{b'Weight':800}.get(a['name'],a['default']) for a in f.get_variation_axes()])
    except Exception as e: print('header font',e)
    ef=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109);px,h=int(sz*.42),int(sz*1.36);P=[]
    for t in lines:
        em=t[-1] if ord(t[-1])>0x2600 else '';t=t[:-1].rstrip() if em else t;P.append((t,em,f.getlength(t)+(sz*1.30 if em else 0)))
    S=4;m=Image.new('L',(X,Y));d=ImageDraw.Draw(m)
    for i,(t,em,w) in enumerate(P): d.rounded_rectangle((X/2-w/2-px,y+i*(h-2),X/2+w/2+px,y+i*(h-2)+h),int(sz*.30),fill=255)
    m=m.filter(ImageFilter.GaussianBlur(sz*.10)).point(lambda v:max(0,min(255,int((v-128)*6+128))));im=Image.new('RGBA',(X,Y),(255,255,255,0));im.putalpha(m);d=ImageDraw.Draw(im)
    for i,(t,em,w) in enumerate(P):
        cy=y+i*(h-2)+h/2;x=X/2-w/2;d.text((x,cy),t,font=f,fill=(12,12,14,255),anchor='lm')
        if em: g=Image.new('RGBA',(136,128));ImageDraw.Draw(g).text((0,0),em,font=ef,embedded_color=True);k=int(sz*1.08);g=g.resize((k,k),Image.LANCZOS);im.alpha_composite(g,(int(x+w-k),int(cy-k/2)))
    a=np.asarray(im,np.float32);q=np.where(a[...,3]>0);B=(q[0].min(),q[0].max()+1,q[1].min(),q[1].max()+1);a=a[B[0]:B[1],B[2]:B[3]];return B,a[...,:3][...,::-1].copy(),a[...,3:]/255
HD=[(q[0],q[1],*header(q[2],q[3],q[4])) for q in E.get('header',[])]
# 'bar': {'end': second} the line between the two lanes: a solid strip right across under the top floor (bar.json: where, frame by frame), the year in its middle, a shadow under it
BA=E.get('bar');BJ=json.load(open(WD+'/bar.json')) if BA else {};YP={}
def yearpic(t,sz):
    if (t,sz) not in YP:
        f=ImageFont.truetype(REPO+'/.recordings/fonts/Poppins-ExtraBold.ttf',sz);k=Image.new('RGBA',(int(f.getlength(t))+40,int(sz*1.4)));ImageDraw.Draw(k).text((k.width/2,k.height/2),t,font=f,fill=(255,216,74,255),anchor='mm',stroke_width=2,stroke_fill=(8,10,18,255));a=np.asarray(k,np.float32);YP[t,sz]=(a[...,:3][...,::-1].copy(),a[...,3:]/255)
    return YP[t,sz]
def barplace(t): yl,yr,u=BJ[str(min(len(BJ)-1,int(round(t*FPS))))];up=sum(p*max(0,min(1,(t-a_)/.8,(b_-t)/.8)) for a_,b_,p in BA.get('up',[]));return yl-up,yr-up,int(min(96,max(70,u*.60)))
def barlow(t): p=barplace(t);return max(p[0],p[1])+p[2]
def bar(i,t):
    if t>=BA['end']+.3: return
    yl,yr,h=barplace(t);k=1-max(0.,(t-BA['end'])/.3);y0=int(min(yl,yr))-2;y1=int(max(yl,yr))+h+170;q=i[y0:y1];xs=np.arange(X)[None];ys=np.arange(y0,y0+len(q))[:,None];d=ys-(yl+(yr-yl)*xs/X)
    al=np.where(d<0,0.,np.where(d<h,.97,np.clip(1-(d-h)/62,0,1)**1.4*.75))*k;co=np.empty(q.shape,np.float32);co[:]=(24,14,10);ln=((d>=0)&(d<6))|((d>=h-6)&(d<h));co[ln]=(255,255,255);q[:]=q*(1-al[...,None])+co*al[...,None]
    n=next((x[2] for x in E['years'] if x[0]<=t<x[1]),None)
    if n: c_,a_=yearpic(n,int(h*.80));cy=int((yl+yr)/2+h/2);r=i[cy-c_.shape[0]//2:cy-c_.shape[0]//2+c_.shape[0],X//2-c_.shape[1]//2:X//2-c_.shape[1]//2+c_.shape[1]];r[:]=r*(1-a_*k)+c_*a_*k
# 'fill': {...} no dead sky: the finished picture is pushed in and up so the top name sits near the top (read from labels.json), smoothly, like a camera move
def views():
    from scipy.ndimage import gaussian_filter1d as gs,minimum_filter1d as mn
    f=E['fill'];n=len(F);t=np.arange(n)/FPS;L=[LAB[str(min(len(LAB)-1,k))] for k in range(n)];A=np.array(L,float)   # [frame][messi, ronaldo][x0,x1,y0,y1]
    top=A[:,0,2]-np.where(t>=f['balls'],72,0);tg=np.where(t<f['header'],f['under'],f['top']);far=np.maximum.reduce([540-A[:,0,0],A[:,0,1]+190-540,540-(A[:,1,0]-150),A[:,1,1]-540,np.full(n,200.)])
    z=np.clip(505/far,1.,f['zoom']);z=np.where(t<f['header'],np.minimum(z,1.10),z);z=gs(mn(z,int(1.2*FPS)),.45*FPS);y=np.maximum(0,top-tg/z);free=1920*(1-1/z);y=np.minimum(y,free+np.where(t>f['floor'],330,0));y=gs(y,.45*FPS)
    w=np.clip((f['end']-t)/1.3,0,1);w=w*w*(3-2*w);return 1+(z-1)*w,y*w
VW=views() if E.get('fill') else None
def push(i,t):
    k=min(len(VW[0])-1,int(round(t*FPS)));z,y=VW[0][k],VW[1][k]
    return i if z<1.001 and y<.5 else cv2.warpAffine(i,np.float32([[z,0,X/2*(1-z)],[0,z,-y*z]]),(X,Y),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def follow():
    f=ImageFont.truetype(REPO+'/.recordings/fonts/Poppins-ExtraBold.ttf',66);t='Follow for more';w=int(f.getlength(t))+92;im=Image.new('RGBA',(X,Y));d=ImageDraw.Draw(im);y=E.get('popy',1150);sh=Image.new('RGBA',(X,Y));ImageDraw.Draw(sh).rounded_rectangle((X/2-w/2,y-58,X/2+w/2,y+70),30,fill=(0,0,0,130));im=Image.alpha_composite(im,sh.filter(ImageFilter.GaussianBlur(14)));d=ImageDraw.Draw(im);d.rounded_rectangle((X/2-w/2,y-62,X/2+w/2,y+62),30,fill=(255,225,74,255));d.text((X/2,y+3),t,(11,28,51,255),font=f,anchor='mm');a=np.asarray(im,np.float32);q=np.where(a[...,3]>0);b=(q[0].min(),q[0].max()+1,q[1].min(),q[1].max()+1);c=a[b[0]:b[1],b[2]:b[3]];return b,c[...,:3][...,::-1],c[...,3:]/255
def logo():
    import kit2;L=Image.new('RGBA',(X,Y));kit2.brand_big(L,cx=X//2,y=E.get('logoy',1560),icon=54,size=31);return np.asarray(L,np.float32)
FW=follow();LG=logo();ly,lx=np.where(LG[...,3]>0);LB=(ly.min(),ly.max()+1,lx.min(),lx.max()+1);LC=LG[LB[0]:LB[1],LB[2]:LB[3]];la=LC[...,3:]/255*.92;LC=LC[...,:3][...,::-1]
yy,xx=np.mgrid[0:Y,0:X].astype(np.float32);V=1-.16*np.clip((((xx/X-.5)/.62)**2+((yy/Y-.5)/.66)**2)-.35,0,1)[...,None]
def picture(p,t):
    i=cv2.resize(cv2.imread(p),(X,Y),interpolation=cv2.INTER_LANCZOS4).astype(np.float32);b=cv2.GaussianBlur(i,(0,0),1.6);i=np.clip(i+(i-b)*.55,0,255);i*=V
    for q in SM:
        w=t-q[0]
        if 0<=w<.21:
            a=q[1]*(1-w/.21)
            j=i.copy()
            for n in(1,2,3,4): z=1+.022*a*n;j+=cv2.warpAffine(i,np.float32([[z,0,X/2*(1-z)],[0,z,Y*.52*(1-z)]]),(X,Y),borderMode=cv2.BORDER_REPLICATE)
            i=j/5
    c=next((c for c in CI if c[0]-.02<=t<c[1]),None)
    if c: f,a=c[2],c[3];h,w=f.shape;y0=CY-h//2;x0=X//2-w//2;r=i[y0:y0+h,x0:x0+w];r[:]=r*(1-a[...,None])+255*f[...,None]
    if BA: bar(i,t)
    if TG: tags(i,t)
    if VW: i=push(i,t)
    for a_,b_,B,co,al in HD:
        if a_<=t<b_: r=i[B[0]:B[1],B[2]:B[3]];r[:]=r*(1-al)+co*al
    for a_,b_,B,co,al in TI:
        if a_<=t<b_: k=1 if b_-a_<4 else min(1,(t-a_)/.12);r=i[B[0]:B[1],B[2]:B[3]];r[:]=r*(1-al*k)+co*al*k
    if PT and PT[0]<=t<PT[1]:
        (B,co,al)=FW;w=t-PT[0];k=min(1,w/.10)*min(1,(PT[1]-t)/.08);z=1+.10*math.exp(-w*9)*math.cos(w*26) if w>.06 else .7+w*6.6;hh,ww=co.shape[:2];M_=np.float32([[z,0,ww/2*(1-z)],[0,z,hh/2*(1-z)]]);co=cv2.warpAffine(co,M_,(ww,hh),borderMode=cv2.BORDER_REPLICATE);al=cv2.warpAffine(al,M_,(ww,hh))[...,None];r=i[B[0]:B[1],B[2]:B[3]];r[:]=r*(1-al*k)+co*al*k
    if t>=FT-.05: (B,co,al)=FW;k=min(1,(t-FT+.05)/.14);dy=int(26*(1-k)**2);r=i[B[0]+dy:B[1]+dy,B[2]:B[3]];r[:]=r*(1-al*k)+co*al*k
    r=i[LB[0]:LB[1],LB[2]:LB[3]];r[:]=r*(1-la)+LC*la;return np.clip(i,0,255).astype(np.uint8)
# ------------------------------------------------------------ sound
SR=48000
def load(p): 
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True);return np.frombuffer(r.stdout,np.float32).reshape(-1,2).copy()
def lufs(a):
    from scipy.signal import lfilter
    x=lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],a,axis=0);x=lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],x,axis=0);n=int(.4*SR);q=np.array([(x[i:i+n]**2).mean(0).sum() for i in range(0,max(1,len(x)-n),n//4)]);l=-.691+10*np.log10(q+1e-12);k=q[l>-70];g=-.691+10*np.log10(k.mean()+1e-12)-10;k=q[(l>-70)&(l>g)];return -.691+10*np.log10(k.mean()+1e-12)
db=lambda x:10**(x/20)
def sound():
    N=int(DUR*SR);v=load(WD+'/vo.mp3') if J['lines'] else np.zeros((SR,2),np.float32);v*=db(-16-lufs(v)) if J['lines'] else 0;M=np.zeros((N,2),np.float32);n=min(N,len(v));M[:n]+=v[:n]
    e=np.abs(v).max(1);from scipy.ndimage import uniform_filter1d as avg;e=avg(e.astype(np.float64),int(.12*SR));du=np.zeros(N);du[:n]=np.clip(e[:n]/.05,0,1);du=avg(du,int(.3*SR));st={a:(b,c) for a,b,c in SH};st.update({l['id']:(l['s'],l['e']) for l in J['lines'] if l['id'] not in st});st.setdefault('end',(DUR,DUR))
    if FT<1e5:
        fo=load(W+('/foley/follow_george.mp3' if E.get('voice','').startswith('JBF') else '/foley/follow.mp3'));fo*=db(-16.5-lufs(fo));i0=int(FT*SR);j0=min(N,i0+len(fo));M[i0:j0]+=fo[:j0-i0];du[i0:j0]=1
    for s in (E.get('sounds') or [dict(f='10-good-spell',at=0,to='end',loop=True,lufs=-28,duck=4,out=.5)]):
        p=next(q for q in (W+f"/foley/{s['f']}.mp3",REPO+f"/public/sfx/{s['f']}.mp3",REPO+f"/public/star/music/{s['f']}.mp3") if os.path.exists(q));a=load(p);a=a[int(s.get('from',0)*SR):]
        t0=(st[s['at']][0] if isinstance(s.get('at'),str) else s.get('at',0))+s.get('off',0);t1=(st[s['to']][s.get('toend',1)] if isinstance(s.get('to'),str) else s['to'] if 'to' in s else t0+len(a)/SR)+s.get('toff',0);L=int((t1-t0)*SR)
        if s.get('loop') and len(a)<L:
            x=int(.25*SR);o=a.copy();r=np.linspace(0,1,x)[:,None]
            while len(o)<L: o[-x:]=o[-x:]*(1-r)+a[:x]*r;o=np.concatenate([o,a[x:]])
            a=o
        a=a[:L];a=a*db(s.get('lufs',-30)-lufs(a)) if len(a)>SR*.45 else a/(np.abs(a).max()+1e-9)*db(s.get('peak',-12));fi,fo=[int(q*SR) for q in (s.get('in',.03),s.get('out',.12))]
        if fi: a[:fi]*=np.linspace(0,1,fi)[:,None][:len(a)]
        if fo: a[-fo:]*=np.linspace(1,0,fo)[:,None][-len(a):]
        i=int(t0*SR);j=min(N,i+len(a));a=a[:j-i]
        if s.get('wrap') and LOOP:   # {'wrap': [file, second where it starts at the top of the video, loudness]}
            q=s['wrap'];x=int(.5*SR);h=load(next(p for p in (W+f"/foley/{q[0]}.mp3",REPO+f"/public/sfx/{q[0]}.mp3",REPO+f"/public/star/music/{q[0]}.mp3") if os.path.exists(p)));h=h*(db(q[2]-lufs(h)));g=h[int(q[1]*SR)-x:int(q[1]*SR)];r=np.linspace(0,1,len(g))[:,None];a[-len(g):]=a[-len(g):]*np.cos(r*1.571)+g*np.sin(r*1.571)
        if s.get('duck',0): a=a*(1-(1-db(-s['duck']))*du[i:j,None])
        if s.get('hit'):   # a moment you must hear: brighter, and the music steps back under it
            from scipy.signal import butter,sosfilt
            a=a+sosfilt(butter(1,2200,btype='high',fs=SR,output='sos'),a,axis=0)*.9;H_=np.zeros(N);L_=min(len(a),int(s['hit']*SR));H_[i:i+L_]=1;H_=np.convolve(H_[::48],np.hanning(60)/np.hanning(60).sum(),'same');M*=(1-(1-db(-8))*np.interp(np.arange(N),np.arange(len(H_))*48,H_))[:,None]
        M[i:j]+=a
    M*=db(-14-lufs(M))
    if E.get('loud'):   # a louder master ('loud': LUFS) with a look-ahead limiter at -1 dB, so heavy bass stays clean
        from scipy.ndimage import maximum_filter1d as mx
        for _ in range(3): M*=db(E['loud']-lufs(M));pk=mx(np.abs(M).max(1),int(.006*SR));gr=avg(np.minimum(1,.88/np.maximum(pk,1e-6)).astype(np.float64),int(.003*SR));gr=np.minimum(gr,avg(-mx(-gr,int(.05*SR)),int(.05*SR)));M=(M*gr[:,None]).astype(np.float32)
        M=np.clip(M,-.891,.891);f=int((.004 if LOOP else .05)*SR);M[-f:]*=np.linspace(1,0,f)[:,None];return M.astype(np.float32)
    # soft limiter at -1.5 dB
    M=np.tanh(M/.84*1.0)*.84 if np.abs(M).max()>.84 else M;f=int((.004 if LOOP else .05)*SR);M[-f:]*=np.linspace(1,0,f)[:,None];return M.astype(np.float32)
if __name__=='__main__':
    a=sound();a.tofile(WD+'/mix.f32');print('sound',round(lufs(a),1),'LUFS, peak',round(20*np.log10(np.abs(a).max()),1),'dB')
    if 'soundonly' in sys.argv: sys.exit()
    p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{X}x{Y}','-r',str(FPS),'-i','-','-f','f32le','-ar',str(SR),'-ac','2','-i',WD+'/mix.f32','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',out],stdin=subprocess.PIPE)
    from concurrent.futures import ThreadPoolExecutor as TP
    cv2.setNumThreads(1)
    with TP(4) as ex:
        for i in range(0,len(F),32):
            for im in ex.map(lambda q:picture(F[q],q/FPS),range(i,min(len(F),i+32))): p.stdin.write(im.tobytes())
    p.stdin.close();p.wait();print(out,round(DUR,1),'s',len(F),'pictures',round(os.path.getsize(out)/1e6,1),'MB')
