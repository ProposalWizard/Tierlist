"""'Where are they now?' line-up video. python3 video.py config.json [t1,t2,...]  (times = stills only). Run in the work folder."""
import cv2,json,os,sys,subprocess,wave,numpy as np
from PIL import Image,ImageDraw,ImageFont
D=json.load(open(sys.argv[1]));ST=[float(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None
R='/home/user/Tierlist/';W,H,FPS=1080,1920,30;T=D.get('len',13.57);ZH=D.get('cropH',630);sc=H/(ZH*4)   # cropH = how many source-photo pixels tall the picture is (smaller = zoomed in)
rs=lambda a:cv2.resize(a,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA)
E=D.get('left',0);OFF=int(round(E*4*sc))      # extra background on the left (ref/left.png, made by klein_extend.py), in source-photo pixels
base=rs(cv2.imread('up.png')).astype(np.float32);PL=[];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from badges import POS;last=base   # real pictures build on each other (dress.py), so each one is measured against the one before
for i,k in enumerate(D['order']):
    r=k in D.get('real',[])   # real = players wearing a photo of the real shirt (it has its own badge)
    now=rs(cv2.imread(f'full/{k}_real.png' if r else f'full/{k}.png')).astype(np.float32);a=now-(last if r else base);last=now if r else last;b=a
    m=rs(cv2.imread(f'mask/{k}_all.png',0)).astype(np.float32)/255
    ys,xs=np.where((np.abs(b).max(2)>1)|(m>.01));bx=(ys.min(),ys.max()+1,xs.min(),xs.max()+1);s=np.s_[bx[0]:bx[1],bx[2]:bx[3]]
    q=(cv2.imread(f'ref/bdg_{k}.png',-1).astype(np.float32),POS[k])
    if E:bx=(bx[0],bx[1],bx[2]+OFF,bx[3]+OFF);s2=np.s_[bx[0]:bx[1],bx[2]:bx[3]]
    else:s2=s
    PL.append(dict(bdg=q,M=np.pad(m,((0,0),(OFF,0))),t=D['t0']+i*D['gap'],s=s2,kit=a[s],full=b[s],m=m[s][...,None]))
F=lambda z:ImageFont.truetype(R+'.recordings/fonts/Poppins-ExtraBold.ttf',z)
def fit(d,t,w,z=200):
    while d.textlength(t,font=F(z))>w:z-=1
    return F(z)
def layer(fn):
    im=Image.new('RGBA',(W,H));fn(ImageDraw.Draw(im),im);a=np.array(im).astype(np.float32);return a[...,2::-1],a[...,3:]/255
def title(d,im):
    f=fit(d,D['title'][1],900);g=F(int(f.size*.98))
    for t,y,c,ff in((D['title'][0],D.get('titleY',150),'#ffffff',g),(D['title'][1],D.get('titleY',150)+f.size*1.12,'#ffd93b',f)):
        d.text((W/2+4,y+6),t,font=ff,fill='#000000',anchor='mm',stroke_width=11,stroke_fill='#000000');d.text((W/2,y),t,font=ff,fill=c,anchor='mm',stroke_width=8,stroke_fill='#111111')
def pill(d,im):
    f=fit(d,D['end'],860);y=D.get('endY',1348);d.rounded_rectangle((64,y-50,W-64,y+50),50,fill='#ffd93b',outline='#111111',width=7);d.text((W/2,y+1),D['end'],font=f,fill='#111111',anchor='mm')
def logo(d,im):
    b=Image.open(R+'tools/video-render/batch/ucl/brand.png').convert('RGBA');b=b.crop(b.getbbox());b=b.resize((330,int(b.height*330/b.width)),Image.LANCZOS)
    sh=Image.new('RGBA',b.size,(0,0,0,150));sh.putalpha(b.getchannel('A').point(lambda v:int(v*.55)));p=((W-330)//2,1850-b.height//2);im.alpha_composite(sh,(p[0]+3,p[1]+4));im.alpha_composite(b,p)
TI,PI,LO=layer(title),layer(pill),layer(logo);grad=np.clip(1-np.arange(H)/620,0,1)[:,None,None]*.62
bg=np.array(base)
if E:                                        # the picture that came back covers photo x -130..174, y cropY..cropY+cropH
    a=cv2.imread('ref/left.png').astype(np.float32);k=ZH*4*sc/a.shape[0];a=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC);y0=int(round(D['cropY']*4*sc));px=4*sc
    big=np.pad(bg,((0,0),(OFF,0),(0,0)),mode='edge');h0=min(a.shape[0],big.shape[0]-y0);a=a[:h0,int(round((130-E)*px)):]
    X=np.arange(a.shape[1])/px-E;Yp=np.arange(h0)/px+D['cropY'];w=np.clip((56-X)/44,0,1)[None].repeat(h0,0);w=w*w*(3-2*w)
    q=(X>8)&(X<56);gr=Yp>318                  # match the light of the grass, row by row
    lo=lambda m:cv2.GaussianBlur(m[:,q].mean(1)[gr][:,None],(1,0),sigmaX=.1,sigmaY=24)[:,0] if m.ndim==2 else np.stack([lo(m[...,c]) for c in range(3)],-1)
    gn=np.clip(lo(big[y0:y0+h0,:a.shape[1]])/np.maximum(lo(a),1),.6,1.6);rp=np.clip((Yp[gr]-318)/40,0,1)[:,None];a[gr]=np.clip(a[gr]*(1+(gn-1)*rp)[:,None],0,255)
    man=cv2.dilate(np.pad(rs(cv2.imread('mask/ret_all.png',0)),((0,0),(OFF,0)))[y0:y0+h0,:a.shape[1]],np.ones((9,9)))>0
    board=((Yp>272)&(Yp<316))[:,None]&(X<82)[None]&~man;w=np.maximum(w,cv2.GaussianBlur(board.astype(np.float32),(0,0),1.5));w[man]=0
    z=np.s_[y0:y0+h0,:a.shape[1]];big[z]=big[z]*(1-w[...,None])+a*w[...,None];bg=np.clip(big,0,255)
def put(f,l,a=1):
    q=l[1]*a;return f*(1-q)+l[0]*q
# camera: a smooth path that has each player at switchAt (0 left edge, 1 right edge) when he changes. Measured on the original: 0.65 on average
_t=D['t0']+np.arange(len(D['order']))*D['gap'];_p=np.array([D['centres'][k] for k in D['order']],float);VW=ZH*9/16
CAM=np.polyfit(np.r_[0,_t],np.r_[D['from'],_p-D['switchAt']*VW],3,w=np.r_[6,.3,np.ones(len(_p)-1)])
print('changes at',((_p-np.polyval(CAM,_t))/VW).round(2))
done=set()
def stamp(c,p,g,al=1.):                      # the big badge, g = size (1 = settled), always behind whoever stands in front
    if not p['bdg'] or g<=0:return
    b,(x,y,_)=p['bdg'];h,w=b.shape[:2];f=g*4*sc/4;cx,cy=(x+E)*4*sc,y*4*sc;n=int(max(h,w)*f/2)+3;X,Y=int(cx)-n,int(cy)-n
    a=np.dstack([b[...,:3]*(b[...,3:]/255),b[...,3]/255]);q=cv2.warpAffine(cv2.GaussianBlur(a,(0,0),max(.01,.35/f)),np.float32([[f,0,cx-X-w*f/2],[0,f,cy-Y-h*f/2]]),(2*n,2*n),flags=cv2.INTER_LINEAR)
    k=np.s_[Y:Y+2*n,X:X+2*n];m=p['M'][k][...,None]*al;c[k]=c[k]*(1-q[...,3:]*m)+q[...,:3]*m
def pop(u):                                  # shoots past full size, then settles
    z=np.clip((u-.2)/.3,0,1);return 0 if u<.2 else 1+2.4*(z-1)**3+1.4*(z-1)**2
def frame(t):
    global bg
    c=bg
    act=[]
    for i,p in enumerate(PL):
        u=t-p['t']
        if u>.55 and i not in done:bg[p['s']]+=p['full'];stamp(bg,p,1.);done.add(i)
        elif 0<=u<=.55:act.append((p,u))
    if act:
        c=bg.copy()
        for p,u in act:
            if u<.066:kit=p['kit']*0;w=1.
            else:k=np.clip((u-.066)/.16,0,1);w=(1-k)*.72;kit=p['kit']+(p['full']-p['kit'])*np.clip((u-.16)/.14,0,1)
            r=c[p['s']]+kit;c[p['s']]=r+(255-r)*p['m']*w;stamp(c,p,pop(u))
    x=(np.polyval(CAM,min(t,D['panEnd']))+E)*4*sc
    f=cv2.warpAffine(c,np.float32([[1,0,-x],[0,1,-D.get('cropY',0)*4*sc]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    if t<D['titleEnd']:q=np.clip((D['titleEnd']-t)/(D['titleEnd']-D['titleHold']),0,1);f=put(f*(1-grad*q),TI,q)   # fades out over the moving picture
    if t>D['endAt']:f=put(f,PI,min(1,(t-D['endAt'])/.16))
    return np.clip(put(f,LO),0,255).astype(np.uint8)
def sound(o):
    sr=44100;n=int(T*sr);x=np.zeros((n,2));r=np.random.RandomState(3);ts=np.arange(int(1.05*sr))/sr
    for i,p in enumerate(PL):
        nz=r.randn(len(ts));hi=nz-np.convolve(nz,np.ones(24)/24,'same')
        kick=np.sin(2*np.pi*(52*ts+34*(1-np.exp(-ts*28))/28*3))*np.exp(-ts*7)*.95
        snap=hi*np.exp(-ts*38)*.32;fz=392*2**([0,2,4,7,9,7,4,2,4,7,12][i%11]/12)
        bell=sum(np.sin(2*np.pi*fz*m*ts)*np.exp(-ts*(4+m))*a for m,a in((1,.20),(2,.10),(3.01,.05)))
        h=np.stack([kick+snap+bell,kick+snap*.8+np.roll(bell,300)],1);a=int(p['t']*sr);z=min(len(h),n-a);x[a:a+z]+=h[:z]
        m=int(.16*sr);wsh=np.convolve(r.randn(m),np.ones(12)/12,'same')*np.linspace(0,1,m)**2*.35;x[a-m:a]+=wsh[:,None]
    a=int(D['endAt']*sr);u=np.arange(int(.9*sr))/sr;c=sum(np.sin(2*np.pi*q*u)*np.exp(-u*5)*.16 for q in(784,988,1175));z=min(len(c),n-a);x[a:a+z]+=c[:z,None]
    x[-6000:]*=np.linspace(1,0,6000)[:,None];x/=np.abs(x).max()/.9
    w=wave.open(o,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype(np.int16).tobytes());w.close()
if ST:
    for t in ST:cv2.imwrite(f'st_{t:05.2f}.jpg',frame(t))
else:
    o=D['out'];sound(o+'.wav')
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i',o+'.wav','-af','loudnorm=I=-14:TP=-1.5,volume=-1.5dB','-ar','44100','-c:v','libx264','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',o],stdin=subprocess.PIPE)
    for i in range(int(T*FPS)):p.stdin.write(frame(i/FPS).tobytes())
    p.stdin.close();p.wait();print('OK',o)
