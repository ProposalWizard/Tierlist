# Rashford short, version 4: built tall from scratch (Harry, 31 Dec 2026: "dead intro, bad visuals, bad captions, bad transition into the main video").
# Cut-outs lifted from the long film (cut.py), moving type, word-by-word captions, a swipe between scenes. python3 short2.py [still t ..]
import os,sys,json,math,subprocess,base64,requests,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from multiprocessing import Process
D=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(D+'/../../../../..');R=REPO+'/.recordings/rash/';FT=REPO+'/.recordings/fonts/';BD=REPO+'/.recordings/last-to-win/assets/badges/';X,Y,FPS=1080,1920,30
os.makedirs(R+'out',exist_ok=True)
def hook():
    if os.path.exists(R+'hook2.json'): return json.load(open(R+'hook2.json'))
    T="[loud, fast, cheeky] Rashford is United's best striker. [shocked] And four days ago, Gary Neville wanted him gone!"
    r=requests.post("https://api.elevenlabs.io/v1/text-to-speech/NCPfSStnNUHip7Uya6Vh/with-timestamps?output_format=mp3_44100_192",headers={"xi-api-key":os.environ["ELEVENLABS_API_KEY"]},json=dict(text=T,model_id='eleven_v4',voice_settings=dict(stability=.5,similarity_boost=.95),seed=4),timeout=100);r.raise_for_status();d=r.json()
    open(R+'hook2.mp3','wb').write(base64.b64decode(d['audio_base64']));a=d['alignment'];ch=''.join(a['characters']);W=[];i=0;depth=False
    import re
    for m in re.finditer(r'\[[^\]]*\]|\S+',ch):
        if m[0].startswith('['): continue
        W.append([a['character_start_times_seconds'][m.start()],a['character_end_times_seconds'][m.end()-1],m[0]])
    json.dump(W,open(R+'hook2.json','w'));return W
HW=hook();HD=HW[-1][1]+.12
FW=json.load(open(R+'words.json'))
SEG=[(0.35,3.3,'nev'),(19.3,26.2,''),(139.6,143.95,''),(148.7,152.45,'nev'),(157.0,165.75,'kea'),(193.55,200.95,''),(250.7,255.05,'')]
WORDS=[[s,e,w,''] for s,e,w in HW];OFF=[];t=HD
for a,b,who in SEG:
    OFF.append(t)
    for x in FW:
        if a-.05<=x['start']<b-.05:
            q=who if not (who=='kea' and 161.3<x['start']<163.4) else ''
            WORDS.append([x['start']-a+t,min(x['end'],b)-a+t,x['text'],q])
    t+=b-a
TOTAL=t+.7;NF=int(TOTAL*FPS)
def at(word,after=0):
    k=word.lower()
    return next(w[0] for w in WORDS if w[0]>=after and w[2].lower().strip('.,?!"“”').startswith(k))
# ---------- pictures
def F_(z,w=900): f=ImageFont.truetype(FT+'Montserrat.ttf',z);f.set_variation_by_axes([w]);return f
def AN(z): return ImageFont.truetype(FT+'Anton-Regular.ttf',z)
def spr(im): a=np.asarray(im,np.float32);return np.dstack([a[...,2],a[...,1],a[...,0],a[...,3]])
def put(f,s,cx,cy,z=1.,ang=0,a=1.):
    h,w=s.shape[:2];M=cv2.getRotationMatrix2D((w/2,h/2),ang,z);M[0,2]+=cx-w/2;M[1,2]+=cy-h/2
    bw=int(abs(w*z*math.cos(math.radians(ang)))+abs(h*z*math.sin(math.radians(ang))))+4;bh=int(abs(h*z*math.cos(math.radians(ang)))+abs(w*z*math.sin(math.radians(ang))))+4
    x0,y0=max(0,int(cx-bw/2)),max(0,int(cy-bh/2));x1,y1=min(X,int(cx+bw/2)),min(Y,int(cy+bh/2))
    if x1<=x0 or y1<=y0 or a<=0: return
    M[0,2]-=x0;M[1,2]-=y0;o=cv2.warpAffine(s,M,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR);m=o[...,3:]/255*a;r=f[y0:y1,x0:x1];r[:]=(r*(1-m)+o[...,:3]*m).astype(np.uint8)
C={}
def c(k,fn):
    if k not in C: C[k]=fn()
    return C[k]
def person(n,h,grey=False):
    def make():
        im=Image.open(R+f'cut/{n}.png').convert('RGBA');im=im.resize((int(im.width*h/im.height),h),Image.LANCZOS)
        rgb=im.convert('RGB').filter(ImageFilter.UnsharpMask(2.2,90,2));a=im.split()[3]
        if grey: rgb=rgb.convert('L').point(lambda v:int(v*.8)).convert('RGB')
        im=Image.merge('RGBA',[*rgb.split(),a]);p=50;out=Image.new('RGBA',(im.width+2*p,im.height+2*p));al=Image.new('L',out.size);al.paste(a,(p,p))
        al_=np.array(al);big=cv2.dilate(al_,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19)))
        sh=Image.new('RGBA',out.size,(0,0,0,0));sh.putalpha(Image.fromarray(cv2.GaussianBlur(big,(0,0),16)).point(lambda v:int(v*.6)));out.alpha_composite(sh,(14,18))
        ring=Image.new('RGBA',out.size,(255,255,255,255));ring.putalpha(Image.fromarray(cv2.GaussianBlur(big,(0,0),1)));out.alpha_composite(ring);out.alpha_composite(im,(p,p));return spr(out)
    return c(('p',n,h,grey),make)
def text(t,z,fill=(255,255,255),font=None,stroke=None,box=None,pad=26):
    def make():
        f=(font or AN)(z);s=stroke if stroke is not None else (0 if box else max(6,z//14));bb=f.getbbox(t,stroke_width=s);w,h=bb[2]-bb[0],bb[3]-bb[1];p=pad if box else 8
        im=Image.new('RGBA',(w+2*p+30,h+2*p+30));d=ImageDraw.Draw(im)
        if box: d.rectangle([14,18,w+2*p+14,h+2*p+18],fill=(0,0,0,150));d.rectangle([4,4,w+2*p+4,h+2*p+4],fill=box)
        else: d.text((4+p-bb[0]+9,4+p-bb[1]+11),t,font=f,fill=(0,0,0,170),stroke_width=s,stroke_fill=(0,0,0,170))
        d.text((4+p-bb[0],4+p-bb[1]),t,font=f,fill=fill,stroke_width=s,stroke_fill=(8,8,10));return spr(im)
    return c(('t',t,z,fill,box,font is not None),make)
def fit(t,z,w,**k):
    while AN(z).getlength(t)>w: z-=4
    return text(t,z,**k)
def rays(col):
    def make():
        yy,xx=np.mgrid[0:2400,0:2400].astype(np.float32)-1200;a=np.arctan2(yy,xx);k=np.clip(np.sin(a*16)*5+.5,0,1)[...,None];r=np.clip(np.hypot(xx,yy)/1300,0,1)[...,None]
        base=np.array(col[::-1],np.float32);o=base*(.78+.34*k)*(1.25-1.05*r);return o.clip(0,255).astype(np.uint8)
    return c(('r',col),make)
def bg(col,t):
    M=cv2.getRotationMatrix2D((1200,1200),t*7,1);M[0,2]-=1200-540;M[1,2]-=1200-1000;return cv2.warpAffine(rays(col),M,(X,Y),flags=cv2.INTER_LINEAR)
RED,BLUE,DARK,BLACK=(190,14,26),(20,70,190),(70,10,16),(34,36,46);YEL=(255,213,45)
def pop(u,d=.22):
    if u<0: return 0
    k=min(1,u/d);return 1+2.4*(k-1)**3+1.4*(k-1)**2
def ghost(f,word,t,y,col=(255,255,255),a=.13): s=text(word,430,col,stroke=0);w=s.shape[1];put(f,s,540+(w-900)/2-t*90,y,1,0,a)
def man(f,n,h,u,cx,t,side=0,grey=False,z0=1.,bottom=1960):
    s=person(n,h,grey);k=pop(u,.3);z=z0*(1+.035*min(u,4))*(.9+.1*k);dx=side*(1-min(1,max(0,u)/.25))**3*330;put(f,s,cx+dx+6*math.sin(t*1.7),bottom-s.shape[0]*z/2,z)
def stamp(f,s,u,cx,cy,ang=-6):
    if u<0: return
    k=min(1,u/.14);put(f,s,cx,cy,1+1.6*(1-k)**2,ang,min(1,k*2))
# ---------- scenes
q=lambda i:OFF[i]
S1=[0,at('best')-.05,at('and')-.06,q(0),q(1),at('three')-.05,at('so',q(1)+3)-.05,q(2),q(3),q(4),at("he's",q(4))-.05,at('he',at("he's",q(4))+.6)-.1,q(5),q(6),TOTAL]
def scene(i,t,u):
    if i==0:
        f=bg(RED,t);ghost(f,'RASHFORD',t,760);man(f,'roar',1180,u+.12,560,t);stamp(f,text('HOT TAKE',150,(255,255,255),box=(225,20,36)),u,540,360,-4)
        if t>at('united')-.05: stamp(f,fit("RASHFORD IS UNITED'S",110,960),t-at('united')+.05,540,520,0)
    elif i==1:
        f=bg(RED,t);ghost(f,'BEST',t,1000);man(f,'roar',1350,u+1,560,t,z0=1.12);stamp(f,fit('BEST',330,940,fill=YEL),u,540,380,-5);stamp(f,fit('STRIKER',250,960),u-.22,540,640,-5);put(f,c('mu',lambda:spr(Image.open(BD+'360.png').convert('RGBA').resize((190,190),Image.LANCZOS))),915,860,pop(u-.3),8) if u>.3 else None
    elif i==2:
        f=bg(BLUE,t);ghost(f,'NEVILLE',t,720);man(f,'nev',1220,u+.22,580,t,side=1);stamp(f,text('4 DAYS AGO',110,(20,20,26),box=(255,255,255)),u-.15,420,370,-4)
        g=at('gone',0)
        if t>g-.5: stamp(f,fit('HE WANTED HIM GONE',130,940,fill=YEL),t-g+.5,540,560,-3)
    elif i==3:
        f=bg(BLUE,t);ghost(f,'NEVILLE',t,720);man(f,'nev',1420,u+1,540,t,z0=1.06+.05*(u>1.2));stamp(f,text('GARY NEVILLE',84,(255,255,255),box=(20,70,190)),u,330,330,0);stamp(f,fit('“GET HIM OUT”',190,960,fill=YEL),t-at('get',q(0))+.05,540,520,-5)
    elif i==4:
        f=bg(RED,t);ghost(f,'SCORES',t,760);man(f,'roar',1300,u,540,t,side=-1);stamp(f,text('THEN HE SCORES',116,(255,255,255),box=(20,20,26)),u,540,350,-3);stamp(f,text('GOAL',300,(20,20,26),box=YEL),t-at('scores',q(1))+.05,620,600,-8)
    elif i==5:
        f=bg(RED,t);ghost(f,'AGAIN',t,760);man(f,'cele',1300,u,600,t,side=1);stamp(f,text('3 DAYS LATER',106,(20,20,26),box=(255,255,255)),u,450,330,-3);stamp(f,text('GOAL',230,(20,20,26),box=YEL),t-at('again',q(1))+.05,300,560,-7);stamp(f,text('+ ASSIST',150,(255,255,255),box=(20,150,80)),t-at('sets',q(1))+.05,640,760,-5)
    elif i==6:
        f=bg(BLACK,t);man(f,'nev',760,u,235,t,side=-1,grey=True,bottom=1500);man(f,'keane',760,u,850,t,side=1,grey=True,bottom=1500);man(f,'trio',1120,u-.08,545,t);stamp(f,fit('SO WERE THEY',140,940),u,540,360,0);stamp(f,text('WRONG?',270,(255,255,255),box=(225,20,36)),t-at('wrong',q(1))+.1,540,610,-5)
    elif i==7:
        f=bg(RED,t);man(f,'trio',1200,u,540,t);v=int(756*min(1,max(0,u/1.5))**.6);stamp(f,text(str(v),430,YEL),u,540,420,0) if v<756 else put(f,text('756',430,YEL),540,420,1+.3*math.exp(-(u-1.5)*8),0);stamp(f,fit('DAYS WITHOUT A UNITED GOAL',100,960),u-.4,540,700,0)
    elif i==8:
        f=bg(BLUE,t);ghost(f,'WOW',t,720);man(f,'nev2',1380,u,540,t,side=1);stamp(f,text('NEVILLE, AFTER THE GOAL',70,(255,255,255),box=(20,20,26)),u,540,330,-2);stamp(f,fit('“HIT THE BALL LIKE THAT”',120,960,fill=YEL),t-at('hit',q(3))+.05,540,500,-4)
    elif i==9:
        f=bg(DARK,t);ghost(f,'KEANE',t,720);man(f,'keane',1350,u,540,t,side=-1);stamp(f,text('EVEN ROY KEANE',106,(20,20,26),box=YEL),u,540,330,-3);stamp(f,fit('“HERO”',300,900),t-at('hero',q(4))+.05,540,550,-6)
    elif i==10:
        f=bg(DARK,t);man(f,'keane',1600,u+1,520,t,z0=1.12,bottom=2060);stamp(f,fit("STILL ROY KEANE",150,940),u,540,360,-3)
    elif i==11:
        f=bg(DARK,t);ghost(f,'KEANE',t,720);man(f,'keane',1350,u+1,540,t);stamp(f,fit('“DOESN’T WORK',160,940),u,540,360,-3);stamp(f,fit('HARD ENOUGH”',180,960,fill=YEL),t-at('hard',q(4))+.05,540,560,-3)
    elif i==12:
        f=bg(RED,t);man(f,'back',860,u,520,t,side=-1,bottom=1990);stamp(f,fit('LAST 4 GAMES',190,940,fill=YEL),u,540,340,-2)
        for n,(club,res,word) in enumerate((('PALACE','ASSIST','palace'),('ARSENAL','ASSIST','arsenal'),('FOREST','GOAL','forest'),('SUNDERLAND','GOAL+ASSIST','sunderland'))):
            v=t-at(word,q(5))+.08
            if v>0:
                y=540+n*170;x=900*(1-min(1,v/.22))**3;g=res!='ASSIST';put(f,fit(club,96,460,fill=(20,20,26),box=(255,255,255),pad=24),300-x,y,1,-2);put(f,fit(res,96,400,fill=(255,255,255) if g else (20,20,26),box=(20,150,80) if g else YEL,pad=24),800+x,y,1,2)
    else:
        f=bg(RED,t);man(f,'trio',880,u,540,t);man(f,'nev',520,u,170,t,side=-1,grey=True,bottom=1960);man(f,'keane',520,u,920,t,side=1,grey=True,bottom=1960);stamp(f,fit('PROVED THEM',160,940),u,540,340,-3);stamp(f,text('WRONG?',250,(20,20,26),box=YEL),u-.25,540,550,-4)
        g=at('or',q(6))
        if t>g: stamp(f,fit('OR JUST 4 GOOD GAMES?',110,960,fill=(255,255,255),box=(225,20,36)),t-g,540,780,3)
        if t>TOTAL-1.3: stamp(f,fit('FULL VIDEO ON OUR CHANNEL',80,940,fill=(20,20,26),box=(255,255,255)),t-TOTAL+1.3,540,950,0)
    return f
# ---------- captions: two or three words, the one being said in a yellow box
CH=[];cur=[]
for w in WORDS:
    if cur and (w[0]-cur[-1][1]>.45 or len(' '.join(x[2] for x in cur+[w]))>16 or len(cur)==3 or w[3]!=cur[0][3]): CH.append(cur);cur=[]
    cur.append(w)
    if w[2][-1] in '.?!,': CH.append(cur);cur=[]
if cur: CH.append(cur)
def caption(f,t):
    for n,g in enumerate(CH):
        nx=CH[n+1][0][0] if n+1<len(CH) else TOTAL
        if g[0][0]-.02<=t<min(nx,g[-1][1]+.5):
            ws=[x[2].upper().strip('.,') for x in g];z=104
            while sum(F_(z).getlength(w) for w in ws)+34*(len(ws)-1)>900: z-=4
            fn=F_(z);W_=[fn.getlength(w) for w in ws];x=540-(sum(W_)+34*(len(ws)-1))/2;now=max([i for i,q_ in enumerate(g) if t>=q_[0]-.02] or [0]);k=1+.14*max(0,1-(t-g[0][0])*9)
            for i,w in enumerate(ws):
                s=text(w,z,(20,20,26),font=F_,box=YEL,pad=14) if i==now else text(w,z,(255,255,255),font=F_,stroke=12)
                put(f,s,540+(x+W_[i]/2-540)*k,1330,k*(1.05 if i==now else 1),-2 if i==now else 0);x+=W_[i]+34
            if g[0][3]: put(f,text('HIS REAL WORDS, AI VOICE',30,(235,235,240),font=F_,stroke=4),540,1425)
            return
def base(t):
    i=next(i for i in range(len(S1)-1) if t<S1[i+1]) if t<TOTAL else len(S1)-2
    return scene(i,t,t-S1[i]),i
def frame(t):
    f,i=base(t);W_=.13
    nxt=S1[i+1] if i+1<len(S1)-1 else None;prv=S1[i] if i>0 else None
    dx=0
    if nxt and nxt-t<W_: dx=-int(X*(1-(nxt-t)/W_)**2*.55)
    elif prv and t-prv<W_: dx=int(X*(1-(t-prv)/W_)**2*.55)
    if dx:
        f=cv2.warpAffine(f,np.float32([[1,0,dx],[0,1,0]]),(X,Y),borderMode=cv2.BORDER_REFLECT);f=cv2.blur(f,(max(3,abs(dx)//4),1))
    elif prv and t-prv<.22:
        z=1+.07*(1-(t-prv)/.22);f=cv2.warpAffine(f,cv2.getRotationMatrix2D((540,960),0,z),(X,Y),borderMode=cv2.BORDER_REFLECT)
    caption(f,t)
    put(f,text('Photos: Sky Sports, ESPN, Getty Images, Imago',24,(215,215,220),font=lambda z:F_(z,600),stroke=3),540,40)
    return f
def part(k,n=4):
    p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{X}x{Y}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-threads','1',R+f'out/p{k}.mp4'],stdin=subprocess.PIPE)
    for j in range(NF*k//n,NF*(k+1)//n): p.stdin.write(frame(j/FPS).tobytes())
    p.stdin.close();p.wait()
if __name__=='__main__':
    if 'still' in sys.argv:
        cv2.imwrite('/tmp/rs.jpg',np.hstack([cv2.resize(frame(float(x)),(270,480),interpolation=3) for x in sys.argv[sys.argv.index('still')+1:]]));print([round(x,1) for x in S1]);sys.exit()
    P=[Process(target=part,args=(k,)) for k in range(4)];[p.start() for p in P];[p.join() for p in P]
    open(R+'out/l.txt','w').write(''.join(f"file 'p{k}.mp4'\n" for k in range(4)));subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',R+'out/l.txt','-c','copy',R+'out/silent.mp4'],check=True)
    fc=[f"[2:a]apad=whole_dur={HD},atrim=0:{HD},aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-14:TP=-1.5[h]"]
    for i,(a,b,_) in enumerate(SEG): fc.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={b-a-.05}:d=0.05,aformat=sample_rates=48000:channel_layouts=stereo[a{i}]")
    fc.append('[h]'+''.join(f'[a{i}]' for i in range(len(SEG)))+f'concat=n={len(SEG)+1}:v=0:a=1,apad=whole_dur={TOTAL},loudnorm=I=-14:TP=-1.5[a]')
    subprocess.run(['ffmpeg','-y','-v','error','-i',R+'long.mp4','-i',R+'out/silent.mp4','-i',R+'hook2.mp3','-filter_complex',';'.join(fc),'-map','1:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-shortest',R+'out/rashford-short.mp4'],check=True)
    f=base(S1[1]+.8)[0];cv2.imwrite(R+'out/cover.jpg',f,[1,94]);print('DONE',round(TOTAL,1))
