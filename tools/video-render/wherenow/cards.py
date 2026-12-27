"""'Where are they now?' for a list of players (award nominees), as sliding cards. Run in .recordings/wn.   cards.py kopa18 [stills t1,t2,...]
Each card: real photo from back then in black and white on the old club's colour -> turns over -> real photo of now, in colour, on today's club's colour, badge pops.
Same timing, sound, title words, end question and logo as video.py. Needs yp/pick.json (yp/pick.py), yp/cut/*.png (yp/cut.py), badges/*.png, lists.py"""
import cv2,json,os,sys,subprocess,wave,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
HERE='/home/user/Tierlist/tools/video-render/wherenow';sys.path[:0]=[HERE,'yp'];import sound as SN;from lists import L;from teams import X;from clubs import C,NOW,SHORT,FILE
A=sys.argv[1];ST=[float(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None;P=json.load(open('yp/pick.json'))[A];TEAM=A in X;TI=(X if TEAM else L)[A][0];tag=TI.split()[-1];OUT=f'yp/out/b-now-{A}';os.makedirs('yp/out',exist_ok=True)
R='/home/user/Tierlist/';W,H,FPS=1080,1920,30;CW,CH,GP,Y0=500,1045,26,392;N=len(P);t0,gap=1.45,1.1233;T=t0+np.arange(N)*gap;END=T[-1]+.32;LEN=T[-1]+1.54
F=lambda z:ImageFont.truetype(R+'.recordings/fonts/Poppins-ExtraBold.ttf',z)
def fit(d,t,w,z):
    while d.textlength(t,font=F(z))>w:z-=1
    return F(z)
hexc=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],float)
def badge(k,s):
    b=Image.open(f'badges/{FILE.get(k,k)}.png').convert('RGBA');b=b.crop(b.getchannel('A').point(lambda v:255*(v>20)).getbbox());g=s/max(b.size);return b.resize((max(1,int(b.width*g)),max(1,int(b.height*g))),Image.LANCZOS)
def edge(b,px=5,c=(255,255,255)):          # white outline round a badge
    q=Image.new('RGBA',(b.width+4*px,b.height+4*px));q.paste(b,(2*px,2*px));a=q.getchannel('A').filter(ImageFilter.MaxFilter(2*px+1)).filter(ImageFilter.GaussianBlur(1));o=Image.new('RGBA',q.size,c+(0,));o.putalpha(a);o.alpha_composite(q);return o
def bust(f):                                # cut-out, scaled so heads match: UEFA 4x (1296), FotMob 4x (768, tight head), Premier League 500 (loose)
    im=Image.open('yp/cut/'+os.path.basename(f)[:-4]+'.png').convert('RGBA');w=im.width
    if '/pl_' in f:im=im.crop((0,0,w,int(w*.6)));g=1080/w
    elif '_now' in f:g=610/w
    else:g=725/w
    return im.resize((int(im.width*g),int(im.height*g)),Image.LANCZOS)
yy,xx=np.mgrid[0:CH,0:CW].astype(float);PH=205
def card(name,club,f,old):
    c=hexc(C[club][1]);v=np.clip(1.16-.62*yy/CH+.16*(xx/CW-.5),.3,1.3)[...,None]*c;v+=(((xx+yy*.6)//86)%2==0)[...,None]*11;im=Image.fromarray(np.clip(v,0,255).astype('uint8')).convert('RGBA')
    b=badge(club,430);b.putalpha(b.getchannel('A').point(lambda v:int(v*(.30 if old else .34))));im.alpha_composite(b,((CW-b.width)//2,60+(430-b.height)//2)) if club not in('fa','ret') else 0
    p=bust(f);
    if old==1:g=np.array(p.convert('LA').convert('RGBA'));q=g[...,:3].astype(float);g[...,:3]=np.clip((q-128)*1.08+132,0,255);p=Image.fromarray(g)
    x=(CW-p.width)//2;y=CH-PH-p.height+16;lay=Image.new('RGBA',im.size);lay.paste(p,(x,y));a=lay.getchannel('A').filter(ImageFilter.GaussianBlur(16)).point(lambda v:int(v*.55));s=Image.new('RGBA',im.size,(0,0,0,0));s.putalpha(a);im.alpha_composite(s,(0,0));im.alpha_composite(lay)
    d=ImageDraw.Draw(im);d.rectangle((0,CH-PH,CW,CH),fill='#0b1030');d.rectangle((0,CH-PH,CW,CH-PH+8),fill='#ffd93b' if not old else '#aab2d0')
    n=SHORT.get(name,name.split()[-1]).upper();d.text((CW/2,CH-PH+78),n,font=fit(d,n,CW-44,72),fill='#ffffff',anchor='mm');t=C[club][0].upper();d.text((CW/2,CH-PH+151),t,font=fit(d,t,CW-60,46),fill='#ffd93b' if not old else '#aab2d0',anchor='mm')
    t=tag if old else 'NOW';f_=F(40);w=d.textlength(t,font=f_)+44;d.rounded_rectangle((CW-w-20,20,CW-20,84),32,fill='#ffffff' if old else '#ffd93b');d.text((CW-20-w/2,53),t,font=f_,fill='#0b1030',anchor='mm')
    m=Image.new('L',(CW*2,CH*2));ImageDraw.Draw(m).rounded_rectangle((0,0,CW*2-1,CH*2-1),76,fill=255);m=m.resize((CW,CH),Image.LANCZOS)
    o=Image.new('RGBA',(CW,CH));o.paste(im,(0,0),m);return o
f32=lambda im:(lambda a:np.dstack([a[...,2::-1]*(a[...,3:]/255),a[...,3:]/255]))(np.array(im).astype(np.float32))      # premultiplied BGR + alpha
Q=[]
for i,(n,c,a,b) in enumerate(P):
    k=NOW[n];Q.append(dict(n=n,x=i*(CW+GP)+CW/2,t=T[i],a=f32(card(n,c,a,1)),b=f32(card(n,k,b,0)),k=k,bd=f32(edge(badge(k,205)))))
def layer(fn):
    im=Image.new('RGBA',(W,H));fn(ImageDraw.Draw(im),im);return f32(im)
def head(d,im):
    f=fit(d,'WHERE ARE THEY NOW?',900,120);g=fit(d,TI,900,int(f.size*1.1))
    for t,y,c,ff in((TI,212,'#ffffff',g),('WHERE ARE THEY NOW?',322,'#ffd93b',f)):d.text((W/2+4,y+6),t,font=ff,fill='#00000099',anchor='mm');d.text((W/2,y),t,font=ff,fill=c,anchor='mm',stroke_width=5,stroke_fill='#0b1030')
def pill(d,im):
    t='WHO HAD THE BEST CAREER?' if TEAM else 'WHO IS THE BEST NOW?';f=fit(d,t,800,76);y=1494;d.rounded_rectangle((110,y-48,W-110,y+48),48,fill='#ffd93b',outline='#111111',width=7);d.text((W/2,y+1),t,font=f,fill='#111111',anchor='mm')
def brand(w):b=Image.open(R+'tools/video-render/batch/ucl/brand.png').convert('RGBA');b=b.crop(b.getbbox());return b.resize((w,int(b.height*w/b.width)),Image.LANCZOS)
def logo(d,im):b=brand(330);im.alpha_composite(b,((W-330)//2,1700-b.height//2))
HD,PI,LO=layer(head),layer(pill),layer(logo)
def stripes(x):
    y,xg=np.mgrid[0:H,0:W].astype(np.float32);u=y/H;s=np.clip(np.sin(2*np.pi*(xg+x+y*.62)/240)*30+.5,0,1)[...,None];return np.stack([130*(1-u)+38,34*(1-u)+10,14+20*(1-u)],-1)+s*np.stack([46*(1-u),16*(1-u),10*(1-u)],-1)
BG=stripes(np.float32(0))[:, :].astype(np.float32);BG=np.concatenate([BG,BG[:, :0]],1);BIG=np.hstack([BG,BG])[:, :0]
yb,xb=np.mgrid[0:H,0:W+240].astype(np.float32);ub=yb/H;sb=np.clip(np.sin(2*np.pi*(xb+yb*.62)/240)*30+.5,0,1)[...,None];BIG=(np.stack([130*(1-ub)+38,34*(1-ub)+10,14+20*(1-ub)],-1)+sb*np.stack([46*(1-ub),16*(1-ub),10*(1-ub)],-1)).astype(np.float32)
def put(f,q,x,y,a=1.,sx=1.,sc=1.,white=0.):          # centre x,y
    h,w=q.shape[:2]
    if sx!=1 or sc!=1 or x%1 or y%1:
        nw,nh=max(3,int(w*sc*abs(sx))+4),int(h*sc)+4;X,Y=int(np.floor(x-nw/2)),int(np.floor(y-nh/2));g=cv2.warpAffine(cv2.GaussianBlur(q,(0,0),.4/sc) if sc<.7 else q,np.float32([[sc*abs(sx),0,x-X-w*sc*abs(sx)/2],[0,sc,y-Y-h*sc/2]]),(nw,nh))
    else:g=q;X,Y=int(x-w/2),int(y-h/2)
    h,w=g.shape[:2];x0,y0,x1,y1=max(X,0),max(Y,0),min(X+w,W),min(Y+h,H)
    if x1<=x0 or y1<=y0:return
    g=g[y0-Y:y1-Y,x0-X:x1-X];al=g[...,3:]*a;rgb=g[...,:3]*a
    if white:rgb=rgb*(1-white)+255*al*white
    s=np.s_[y0:y1,x0:x1];f[s]=f[s]*(1-al)+rgb
top=N*(CW+GP)-GP+50-W;_p=np.array([q['x'] for q in Q]);tg=np.clip(_p-.62*W,-50,top);tt=np.arange(0,LEN+1,1/60.);g=np.exp(-.5*(np.arange(-240,241)/60/.8)**2);y_=np.convolve(np.pad(np.interp(tt,np.r_[0,T,LEN],np.r_[-50,tg,top]),240,mode='edge'),g/g.sum(),'valid');cam=lambda t:np.interp(t,tt,y_)
def pop(u):z=np.clip((u-.2)/.3,0,1);return 0 if u<.2 else 1+2.4*(z-1)**3+1.4*(z-1)**2
def frame(t):
    c=cam(t);o=int(c*.35)%240;f=BIG[:,o:o+W].copy()
    for q in Q:
        x=q['x']-c;u=t-q['t']
        if x<-CW or x>W+CW:continue
        y=Y0+CH/2
        if u<0:put(f,q['a'],x,y)
        else:
            a=np.clip(u/.30,0,1);sx=abs(np.cos(np.pi*a));w=np.clip(1-abs(u-.12)/.16,0,1)*.85;sc=1+.045*np.sin(np.pi*np.clip(u/.45,0,1));put(f,q['a'] if a<.5 else q['b'],x,y,sx=max(sx,.02),sc=sc,white=w)
            s=pop(u)
            if s>0:put(f,q['bd'],x+CW/2-112,Y0+CH-PH-70,sc=s)
    if t>END:put(f,PI,W/2,H/2,a=min(1,(t-END)/.16))
    put(f,HD,W/2,H/2);put(f,LO,W/2,H/2);return np.clip(f,0,255).astype(np.uint8)
F0,F1=round(.2*FPS),int(LEN*FPS)-round(.1*FPS)
if ST:
    S=[cv2.resize(frame(t),(432,768),interpolation=3) for t in ST];cv2.imwrite('yp/stills.jpg',np.hstack(S))
else:
    o=OUT+'.mp4';sr=SN.SR;x=SN.make([np.ceil(t*FPS-1e-6)/FPS-F0/FPS for t in T],END-F0/FPS,int((F1-F0)/FPS*sr));w=wave.open(o+'.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype(np.int16).tobytes());w.close()
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-i',o+'.wav','-ar','44100','-c:v','libx264','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',o],stdin=subprocess.PIPE)
    for i in range(F0,F1):p.stdin.write(frame(i/FPS).tobytes())
    p.stdin.close();p.wait();print('OK',o)
# thumbnail: three of them back then, in colour, no answers
TH=json.load(open('yp/thumb.json')).get(A) or [p[0] for p in P[:3]];by={p[0]:p for p in P};im=Image.fromarray(np.clip(BIG[:,:W,::-1],0,255).astype('uint8')).convert('RGBA')
g=Image.new('RGBA',(W,H));ImageDraw.Draw(g).ellipse((60,650,1020,1650),fill=(70,130,255,120));im.alpha_composite(g.filter(ImageFilter.GaussianBlur(130)))
for (cx,cy,z,r),n in zip(((228,1190,.93,9),(852,1190,.93,-9),(540,1170,1.06,0)),(TH[1],TH[2],TH[0])):
    b=card(n,by[n][1],by[n][2],2);k=Image.new('L',b.size,0);k.paste(b.getchannel('A'));q=Image.new('RGBA',(b.width+24,b.height+24));ImageDraw.Draw(q).rounded_rectangle((0,0,q.width-1,q.height-1),48,fill='#ffffff');q.alpha_composite(b,(12,12))
    d=ImageDraw.Draw(q);X,Y,ra=q.width//2,b.height-PH-62,66;d.ellipse((X-ra-7,Y-ra-7,X+ra+7,Y+ra+7),fill='#111111');d.ellipse((X-ra,Y-ra,X+ra,Y+ra),fill='#ffd63a');d.text((X,Y+3),'?',font=F(int(ra*1.55)),fill='#111111',anchor='mm')
    q=q.resize((int(q.width*z),int(q.height*z)),Image.LANCZOS).rotate(r,Image.BICUBIC,expand=True);sh=Image.new('RGBA',(W,H));k=Image.new('L',(W,H));k.paste(q.getchannel('A'),(cx-q.width//2+8,cy-q.height//2+16));sh.putalpha(k.filter(ImageFilter.GaussianBlur(22)).point(lambda v:int(v*.6)));im.alpha_composite(sh);l=Image.new('RGBA',(W,H));l.paste(q,(cx-q.width//2,cy-q.height//2));im.alpha_composite(l)
d=ImageDraw.Draw(im)
def tx(t,y,z,c):f=fit(d,t,980,z);d.text((W//2+4,y+7),t,font=f,fill=(0,0,0,130),anchor='mm');d.text((W//2,y),t,font=f,fill=c,anchor='mm')
tx(TI,165,124,(255,255,255));tx('WHERE ARE',312,158,(255,214,58));tx('THEY NOW?',462,158,(255,214,58));b=brand(330);im.alpha_composite(b,((W-330)//2,1842-b.height//2));im.convert('RGB').save(OUT+'.jpg',quality=94);print('THUMB')
