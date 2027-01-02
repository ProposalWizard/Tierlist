# The Rashford "Sentry" meme short, cut to the beats of the TikTok Harry sent (YN3Q2Phar). Picture: the golden Rashford image Harry asked for
# (the meme) and our own 3D goal (hub short 666). No sound in the upload file: Harry adds it on YouTube. python3 make.py [still t ..]
import sys,subprocess,math,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
R='/home/user/Tierlist/.recordings/';O=R+'sentry/';W,H,FPS=1080,1920,30;DUR=29.14
FONT=R+'fonts/Poppins-ExtraBold.ttf';F=lambda z:ImageFont.truetype(FONT,z)
def fill(im,w=W,h=H):
    k=max(w/im.shape[1],h/im.shape[0]);im=cv2.resize(im,(int(im.shape[1]*k)+1,int(im.shape[0]*k)+1),interpolation=cv2.INTER_CUBIC);y=(im.shape[0]-h)//2;x=(im.shape[1]-w)//2;return im[y:y+h,x:x+w]
GOLD=fill(cv2.imread(O+'rashford-sentry.jpg'))
yy,xx=np.mgrid[0:H,0:W];VIG=np.clip(1-((((xx-W/2)/620)**2+((yy-700)/900)**2)-.25),.08,1)[...,None].astype(np.float32)
DARK=(GOLD.astype(np.float32)*np.array((.50,.36,.30),np.float32)*VIG).astype(np.uint8)
def zoom(f,z,cx=W/2,cy=H*.35):
    M=np.float32([[z,0,cx*(1-z)],[0,z,cy*(1-z)]]);return cv2.warpAffine(f,M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def text(im,s,y,z=76,col=(255,255,255,255),a=1.0,pop=1.0):
    d=ImageDraw.Draw(im);f=F(int(z*pop))
    while f.getlength(s)>940: z-=2;f=F(int(z*pop))
    d.text((W/2,y),s,font=f,fill=col[:3]+(int(255*a),),anchor='mm',stroke_width=8,stroke_fill=(0,0,0,int(255*a)))
# the real table on the morning of 2 Jan 2027 (ESPN), United taken out: they start 20th and climb
CLUBS=[(359,'Arsenal'),(382,'Man City'),(331,'Brighton'),(357,'Leeds'),(364,'Liverpool'),(337,'Brentford'),(363,'Chelsea'),(362,'Aston Villa'),(361,'Newcastle'),(349,'Bournemouth'),(306,'Hull'),(367,'Spurs'),(393,'Nottm Forest'),(368,'Everton'),(366,'Sunderland'),(388,'Coventry'),(370,'Fulham'),(384,'Crystal Palace'),(373,'Ipswich')]
RH,TX,TW,TY,NR=70,150,780,1075,5
def row(i,name,me):
    im=Image.new('RGBA',(TW,RH));d=ImageDraw.Draw(im);d.rounded_rectangle([0,3,TW-1,RH-4],14,fill=(255,206,46,255) if me else (20,18,28,228))
    b=Image.open(R+f'last-to-win/assets/badges/{i}.png').convert('RGBA');b=b.crop(b.getchannel('A').getbbox());k=50/max(b.size);b=b.resize((int(b.width*k),int(b.height*k)),Image.LANCZOS)
    d.ellipse([96,7,152,63],fill=(255,255,255,255));im.alpha_composite(b,(124-b.width//2,35-b.height//2));d.text((180,RH/2),name.upper(),font=F(38),fill=(16,14,22,255) if me else (255,255,255,255),anchor='lm');return im
ROWS=[row(i,n,0) for i,n in CLUBS];ME=row(360,'Man United',1);NUM={}
STEP=[(2.48,19),(4.27,18),(7.37,17),(11.61,16),(15.98,15)]
def place(t):      # United's place, sliding up one at a time: slowly in the talk, one on every beat after the drop
    p=20.0
    for t0,n in STEP+[(c,14-i) for i,c in enumerate(CUTS)]:
        if t>=t0: u=min(1,(t-t0)/.28);p=n+1-(1-(1-u)**3)
    return p
def table(im,t):
    p=place(t);top=min(max(p-3,0),20-NR);box=Image.new('RGBA',(TW,RH*NR))
    def at(r,sp,me=0):
        y=int(round((r-1-top)*RH))
        if -RH<y<RH*NR:
            q=sp.copy();ImageDraw.Draw(q).text((52,RH/2),str(int(round(r))),font=F(38),fill=(16,14,22,255) if me else (255,255,255,255),anchor='mm')
            if y<0: q=q.crop((0,-y,TW,RH));y=0
            box.alpha_composite(q.crop((0,0,TW,min(q.height,RH*NR-y))),(0,y))
    for k,sp in enumerate(ROWS): at(k+1+min(1,max(0,k+2-p)),sp)
    at(p,ME,1);im.alpha_composite(box,(TX,TY))
BEATS=[9.31,9.64,10.08,10.45,10.89,11.61,12.61,13.54,14.98,15.98,16.65,17.0,17.39]
CUTS=[17.45,18.05,18.85,19.45,20.25,20.95,21.5,22.37,23.08,23.67,24.55,25.9,26.6,28.0]
A=(330,1450);B=(500,1420);C=(575,1500)      # slices of short 666 with none of its words in them
SHOTS=[None,0,1,None,2,3,None,5,None,4,1,None,0,None]      # None = Rashford as Sentry, a number = POW
_cap=None
def goal(t,box):
    global _cap
    if _cap is None: _cap=cv2.VideoCapture(O+'dl/g.avi')      # r666 from 4.0 s as plain frames, so any moment opens at once
    _cap.set(cv2.CAP_PROP_POS_FRAMES,int((max(4,min(t,26.6))-4)*30));ok,fr=_cap.read();return fill(fr[box[0]:box[1]])
def grade(f,amt=1.0):      # warm gold wash so the goal sits with the rest
    g=f.astype(np.float32);g=(g-128)*1.08+128;g*=np.array((.88,1.0,1.08),np.float32);return g.clip(0,255).astype(np.uint8)
FAN=Image.open(O+'fan.png').convert('RGBA');FAN=FAN.crop((0,0,246,250)).resize((1130,1148),Image.LANCZOS)
_f=np.asarray(FAN).astype(np.float32);_f=cv2.GaussianBlur(np.dstack([_f[...,2::-1]*(_f[...,3:]/255),_f[...,3:]]),(0,0),7);FC,FA=_f[...,:3]*.62,_f[...,3:]/255
def mood(f,lit=0):      # dark room, warming up as his power comes
    g=f.astype(np.float32);g=g*np.array((.52,.40,.38),np.float32)*VIG*1.9
    if lit: r=np.exp(-(((xx-540)/420)**2+((yy-620)/520)**2))[...,None].astype(np.float32);g=g*(1+.9*lit)+r*np.array((60,170,255),np.float32)*lit*.75
    return g.clip(0,255).astype(np.uint8)
B1,B2=cv2.imread(O+'b1.png'),cv2.imread(O+'b2.png')      # our 3D men, front on; heads swapped: his real face, and the fan's mood
def pre(im): q=np.asarray(im.convert('RGBA')).astype(np.float32);return np.dstack([q[...,2::-1]*(q[...,3:]/255),q[...,3:]/255])
RH_=pre(Image.open(O+'h_3ad9.png').convert('RGBA').crop((148,0,322,232)))
_m=np.clip((232-np.arange(232))/16,0,1)[:,None];RH_*=_m[...,None]
EYES=((62,119),(123,118))      # on the head picture
B1M=B1[:,::-1].copy()
_h=Image.open(O+'fan.png').convert('RGBA').crop((0,0,246,252)).resize((1100,1127),Image.LANCZOS);_g=np.zeros((1400,1300,4),np.float32);_g[60:1187,100:1200]=pre(_h);_g[1100:]*=np.clip((1187-np.arange(1100,1400))/87,0,1)[:,None,None]
_g=cv2.GaussianBlur(_g,(0,0),8)      # the fan, always from behind, out of focus
#     start base fan(side,y) zoom from,to look at x,y tilt
ANG=[(0.00,'A',('L',560),2.35,2.55,600,830,0),(1.44,'A',None,3.5,3.75,612,752,-3),(2.48,'A',('R',540),2.9,3.1,620,790,4),(3.58,'M',None,4.7,5.0,464,712,4),(4.27,'A',('L',520),2.7,2.95,610,800,-5),(5.10,'A',None,2.5,2.7,640,820,5),
 (5.69,'M',('R',500),3.6,3.9,470,745,-4),(6.60,'A',None,4.2,4.5,616,722,3),(7.37,'A',None,2.35,2.9,606,830,0),(8.50,'M',None,5.3,5.7,464,704,-4),(9.31,'A',('L',540),2.6,2.85,606,810,5),(10.45,'A',None,3.7,4.0,612,742,-5),(11.61,'A',('R',520),3.1,3.4,620,780,4),(12.95,'A',None,2.7,2.95,612,800,-4),
 (14.00,'M',None,4.5,5.0,464,715,5),(14.98,'A',('L',560),2.45,2.6,606,830,-3),(15.80,'A',None,3.1,5.6,613,728,0)]
def cam(z,cx,cy,rot): r=math.radians(rot);co,si=math.cos(r)*z,math.sin(r)*z;return np.array([[co,-si,540-co*cx+si*cy],[si,co,640-si*cx-co*cy],[0,0,1]],np.float64)
def body(base,C,hx,hy,hh,t,eyes=0,flip=False):      # our 3D man with his real face on
    f=cv2.warpAffine(base,C[:2],(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT);q=RH_[:,::-1].copy() if flip else RH_;k=hh/q.shape[0];nod=math.radians(1.6*math.sin(t*2.3));co,si=math.cos(nod)*k,math.sin(nod)*k;w2,h2=q.shape[1]/2,q.shape[0]
    P=C@np.array([[co,-si,hx-co*w2+si*h2],[si,co,hy+hh/2-si*w2-co*h2+1.5*math.sin(t*4)],[0,0,1]]);o=cv2.warpAffine(q,P[:2],(W,H),flags=cv2.INTER_CUBIC);f=f*(1-o[...,3:].clip(0,1))+o[...,:3]
    f=f.clip(0,255).astype(np.uint8);E=[]
    for ex,ey in EYES: E.append(P@np.array([q.shape[1]-ex if flip else ex,ey,1.0]))
    return f,E,np.hypot(*P[:2,0])*hh/RH_.shape[0]/k*k
def glow_eyes(f,E,sc,a):
    g=np.zeros((H//2,W//2,3),np.float32)
    for e in E:
        x,y=int(e[0]/2),int(e[1]/2);r=max(2,int(sc*5));cv2.ellipse(g,(x,y),(int(r*1.5),r),0,0,360,(190,240,255),-1,cv2.LINE_AA);cv2.ellipse(g,(x,y),(int(r*6),max(1,r//3)),0,0,360,(70,170,255),-1,cv2.LINE_AA)
    b=cv2.GaussianBlur(g,(0,0),sc*3+1)*1.6+cv2.GaussianBlur(g,(0,0),sc*12+2)*1.8+cv2.GaussianBlur(g,(0,0),1.2)*.9
    return (f.astype(np.float32)+cv2.resize(b,(W,H))*a).clip(0,255).astype(np.uint8)
def talk(t):
    i=max(k for k,x in enumerate(ANG) if x[0]<=t);_,bs,fan,z0,z1,cx,cy,rot=ANG[i];t0=ANG[i][0];nx=ANG[i+1][0] if i+1<len(ANG) else 17.45;u=(t-t0)/(nx-t0);lit=0 if t<9.25 else min(1,(t-9.25)/6.5)
    z=(z0+(z1-z0)*u)*(1+.08*math.exp(-(t-t0)*11));cx+=5*math.sin(t*2.1);cy=max(cy+4*math.sin(t*2.9),528+655/z);C=cam(z,cx,cy,rot+.5*math.sin(t*1.6));m=bs=='M'
    f,E,sc=body(B1M if m else B1,C,1079-616 if m else 616,700,262,t,flip=m);f=mood(f,lit*(.8+.2*math.sin(t*11)))
    if t>12.95: f=glow_eyes(f,E,z*.55,min(1,(t-12.95)/2.5)*(.85+.15*math.sin(t*23)))
    if fan:
        sd,y=fan;x=(-480 if sd=='L' else 110)+int((26 if sd=='L' else -26)*(t-t0))+int(4*math.sin(t*2));y+=int(5*math.sin(t*2.6));x0=max(0,x);x1=min(W,x+1300);y1=min(H,y+1400);q=_g[:y1-y,x0-x:x1-x];r=f[y:y1,x0:x1];r[:]=(r*(1-q[...,3:])+q[...,:3]*np.array((.42,.40,.50),np.float32)*(1+.6*lit)).clip(0,255).astype(np.uint8)
    return f
POW=[(2.15,542,850,0),(3.3,542,765,-6),(2.5,542,815,6),(4.3,542,722,0),(2.15,542,850,-4),(3.0,542,785,5)]
def power(i,dt,t):      # arms out, his face, eyes lit, gold pouring off him
    z,cx,cy,rot=POW[i%6];C=cam(z*(1+.05*dt),cx,max(cy,528+655/z),rot);f,E,sc=body(B2,C,542,700,250,t);g=f.astype(np.float32)*np.array((.50,.80,1.06),np.float32);r=np.exp(-(((xx-540)/560)**2+((yy-560)/640)**2))[...,None].astype(np.float32);ray=(.5+.5*np.sin(np.arctan2(yy-560,xx-540)*14+t*3))[...,None].astype(np.float32)
    g=g+r*np.array((40,150,235),np.float32)*(.42+.38*ray*(1-np.exp(-(((xx-540)/300)**2+((yy-520)/330)**2)))[...,None]);return glow_eyes(g.clip(0,255).astype(np.uint8),E,z*.6,1.1)
def frame(t):
    words=[];FANC=(255,255,255,255);RASH=(255,214,60,255);who=None
    say=lambda a,b,w,t0,z=78: words.append((w,975,z,FANC if a=='UNITED FAN' else RASH,t0)) or words.append((a,885,40,(190,190,200,255),t0))
    if t<17.45:
        f=talk(t)
        if .3<=t<2.3: say('UNITED FAN',0,'Marcus...',.3)
        elif 2.3<=t<4.2: say('UNITED FAN',0,'I know you\'re scared',2.3)
        elif 4.2<=t<6.1: say('UNITED FAN',0,'but I\'m here',4.2)
        elif 6.1<=t<7.6: say('UNITED FAN',0,'and I trust you',6.1)
        elif 9.25<=t<11.61: say('UNITED FAN',0,'We\'ve unlocked your true potential',9.25)
        elif 11.61<=t<12.95: say('UNITED FAN',0,'How do you feel?',11.61)
        elif 12.95<=t<15.8: say('RASHFORD',0,'Like...',12.95)
        elif t>=15.8: say('RASHFORD',0,'I can do more.',15.8,92)
    else:
        i=max(k for k,c in enumerate(CUTS) if c<=t+1e-6);c=CUTS[i];hit=math.exp(-(t-c)*8)
        if isinstance(SHOTS[i],int): f=power(SHOTS[i],t-c,t)
        elif SHOTS[i]: q,box=SHOTS[i];f=grade(goal(q+(t-c),box))
        else: f=zoom(GOLD,1.05+.05*(i%3)+.10*(t-c),cy=620)
        f=zoom(f,1+.14*hit,cy=H*.4);fl=max(0,1-(t-c)/(.35 if i==0 else .12))*(.95 if i==0 else .28)
        if fl: f=cv2.addWeighted(f,1,np.full_like(f,(200,238,255)),fl,0)
    pos=1
    if words or pos:      # only the strip with words in it goes through PIL
        y0,y1=800,1440;im=Image.fromarray(cv2.cvtColor(f[y0:y1],cv2.COLOR_BGR2RGB)).convert('RGBA');big=Image.new('RGBA',(W,y1));big.paste(im,(0,y0))
        for s,y,z,col,t0 in words: text(big,s,y,z,col,min(1,(t-t0)/.12),1+.12*math.exp(-(t-t0)*14))
        if pos: table(big,t)
        f=f.copy();f[y0:y1]=cv2.cvtColor(np.array(big.crop((0,y0,W,y1)).convert('RGB')),cv2.COLOR_RGB2BGR)
    return f
if __name__=='__main__':
    if 'still' in sys.argv: cv2.imwrite(O+'stills.jpg',np.hstack([cv2.resize(frame(float(x)),(270,480),interpolation=cv2.INTER_AREA) for x in sys.argv[2:]]));sys.exit()
    from multiprocessing import Process
    N=int(DUR*FPS)
    def part(i):
        p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-threads','1',O+f'p{i}.mp4'],stdin=subprocess.PIPE)
        for k in range(N*i//4,N*(i+1)//4): p.stdin.write(frame(k/FPS).tobytes())
        p.stdin.close();p.wait()
    P=[Process(target=part,args=(i,)) for i in range(4)];[p.start() for p in P];[p.join() for p in P]
    open(O+'l.txt','w').write(''.join(f"file 'p{i}.mp4'\n" for i in range(4)));subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',O+'l.txt','-c','copy','-movflags','+faststart',O+'sentry-rashford-no-sound.mp4'],check=True)
    for name,af in (('dialogue-only',"volume=enable='gte(t,16.55)':volume=0"),('full-sound-check','anull')):
        subprocess.run(['ffmpeg','-y','-v','error','-i',O+'sentry-rashford-no-sound.mp4','-i',R+'YN3Q2Phar/video.mp4','-map','0:v','-map','1:a','-af',af,'-c:v','copy','-c:a','aac','-b:a','192k','-t',str(DUR),O+f'sentry-rashford-{name}.mp4'],check=True)
    cv2.imwrite(O+'cover.jpg',frame(17.9));print('DONE')
