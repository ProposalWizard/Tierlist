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
def person(n,h,grey=False):      # the man, clean: no outline, no drop shadow, the cut edge softened and his base fading away
    def make():
        im=Image.open(R+f'cut/{n}.png').convert('RGBA');im=im.resize((int(im.width*h/im.height),h),Image.LANCZOS)
        rgb=im.convert('RGB').filter(ImageFilter.UnsharpMask(2,60,2));al=np.array(im.split()[3]);al=cv2.GaussianBlur(cv2.erode(al,np.ones((5,5),np.uint8)),(0,0),1.3).astype(np.float32)
        k=int(h*.07);al[-k:]*=np.linspace(1,0,k)[:,None]
        return spr(Image.merge('RGBA',[*rgb.split(),Image.fromarray(al.astype(np.uint8))]))
    return c(('p',n,h),make)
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
def bg(col,t):      # one plain dark background for everything
    def make():
        k=np.linspace(0,1,Y)[:,None,None];o=np.array((30,24,26),np.float32)*(1-k)+np.array((12,10,12),np.float32)*k;return np.repeat(o,X,1).astype(np.uint8)
    return c('bg',make).copy()
RED=BLUE=DARK=BLACK=None;YEL=(255,213,45)
def man(f,n,u,maxw=1000,maxh=1180,cx=540,bottom=1920):      # always whole: as big as fits, standing on the bottom edge
    im=c(('sz',n),lambda:Image.open(R+f'cut/v_{n}.png').size);h=int(min(maxh,maxw*im[1]/im[0]));s=person('v_'+n,h)
    k=min(1,(u+.08)/.25);k=1-(1-k)**3;z=.94+.06*k;put(f,s,cx,bottom-h*z/2+(1-k)*60,z,0,min(1,(u+.05)/.12))
def wob(t,n): return 5*math.sin(t*2.1+n*1.7)
def line(f,t_,y,z=92,fill=(255,255,255),u=9,n=0,t=0,dx=0):
    while F_(z,850).getlength(t_)>920: z-=3
    k=min(1,max(0,u)/.22);k=1-(1-k)**3;put(f,text(t_,z,fill,font=lambda q_:F_(q_,850),stroke=8),540+dx+wob(t,n)*.5,y+wob(t,n+3)+(1-k)*50,1,0,k)
def under(f,y,u,w=520):      # a yellow line that draws itself
    k=min(1,max(0,u-.15)/.35);k=1-(1-k)**3
    if k>0: cv2.line(f,(int(540-w/2),y),(int(540-w/2+w*k),y),(45,213,255),10,cv2.LINE_AA)
CLIPS={}
def clip(f,key,start,u,y=720):      # a 3D replay from the film, the whole width, so nobody is cut
    if key not in CLIPS:
        p=cv2.VideoCapture(R+'long3.mp4');p.set(cv2.CAP_PROP_POS_MSEC,start*1000);CLIPS[key]=[p,-1,None]
    st=CLIPS[key];n=int(max(0,u)*30)
    if n<st[1]: st[0].set(cv2.CAP_PROP_POS_MSEC,start*1000);st[1]=-1
    while st[1]<n:
        ok,fr=st[0].read();st[1]+=1
        if ok: st[2]=cv2.resize(fr[140:925],(1080,int(785*1080/1920)),interpolation=cv2.INTER_AREA)
    a=st[2];h=a.shape[0];f[y-6:y]=(45,213,255);f[y:y+h]=a;f[y+h:y+h+6]=(45,213,255)
    put(f,text('3D replay',34,(200,205,215),font=lambda q_:F_(q_,700),stroke=0),540,y+h+44)
q=lambda i:OFF[i]
S1=[0,at('and')-.06,q(0),q(1),at('three')-.05,at('so',q(1)+3)-.05,q(2),q(3),q(4),q(5),q(6),TOTAL]
def scene(i,t,u):
    f=bg(None,t);L=lambda tx,y,z=92,fill=(255,255,255),n=0,d=0:line(f,tx,y,z,fill,u-d,n,t)
    if i==0: man(f,'r',u,900);L("Rashford is United's",360);L('BEST striker?',500,130,YEL,1,.15);under(f,590,u-.3,700)
    elif i==1: man(f,'n',u);L('4 days ago,',380,100);L('Neville said this',500,70,(190,200,215),1,.2)
    elif i==2: man(f,'n',u+1,1040,1250);L('Gary Neville',330,76,(190,200,215));L('“Get him out”',450,110,YEL,1,.5);under(f,535,u-.7)
    elif i==3: L('Then he scores',420,100);clip(f,'for',135.2,u,720)
    elif i==4: L('3 days later',420,100);L('he does it again',540,74,YEL,1,.2);clip(f,'sun',176.2,u,720)
    elif i==5:
        L('So, were they',360,92);L('wrong?',500,160,YEL,1,.2);man(f,'n',u,520,900,270);man(f,'k',u-.1,460,900,820)
    elif i==6:
        v=int(756*min(1,max(0,u/1.4))**.6);line(f,str(v),370,240,YEL,9,0,t);L('days without a United goal',530,62,(255,255,255),1);clip(f,'corner',131.0,u,720)
    elif i==7: man(f,'n',u);L('Neville, after the goal',330,70,(190,200,215));L('“Hit the ball like that”',450,76,YEL,1,t and max(0,at('hit',q(3))-S1[7]-.1))
    elif i==8: man(f,'k',u,940,1200);L('Roy Keane',330,76,(190,200,215));L('“A hero”',450,120,YEL,1,max(0,at('hero',q(4))-S1[8]-.1)) if t>at('hero',q(4))-.1 else None
    elif i==9:
        L('Last 4 games',340,100);clip(f,'ast',186.2,u,1010) if u>.0 else None
        for n,(club,res,word) in enumerate((('Palace','assist','palace'),('Arsenal','assist','arsenal'),('Forest','goal','forest'),('Sunderland','goal + assist','sunderland'))):
            d=t-(at(word,q(5))-.08)
            if d>0: line(f,f'{club}:  {res}',470+n*120,66,YEL if 'goal' in res else (255,255,255),d,n,t,-500*(1-min(1,d/.25))**3)
    else:
        man(f,'r',u,820,1000);L('Proved them wrong?',340,92)
        if t>at('or',q(6)): line(f,'Or just 4 good games?',470,80,YEL,t-at('or',q(6)),1,t);under(f,540,t-at('or',q(6)),760)
        if t>TOTAL-1.3: line(f,'Full video on our channel',640,54,(200,205,215),t-TOTAL+1.3,2,t)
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
            tx=' '.join(x[2] for x in g);z=80
            while F_(z,850).getlength(tx)>900: z-=3
            put(f,text(tx,z,font=lambda q_:F_(q_,850),stroke=8),540,1360,1+.08*max(0,1-(t-g[0][0])*10))
            if g[0][3]: put(f,text('His real words, AI voice',30,(215,215,220),font=lambda q_:F_(q_,600),stroke=4),540,1448)
            return
def base(t):
    i=next(i for i in range(len(S1)-1) if t<S1[i+1]) if t<TOTAL else len(S1)-2
    return scene(i,t,t-S1[i]),i
def frame(t):
    f,i=base(t);caption(f,t)
    put(f,text('Photos: Sky Sports, ESPN, Getty Images, Imago',22,(150,150,155),font=lambda z:F_(z,600),stroke=0),540,40)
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
    f=base(.6)[0];cv2.imwrite(R+'out/cover.jpg',f,[1,94]);print('DONE',round(TOTAL,1))
