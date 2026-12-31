# The Rashford short (Harry, 31 Dec 2026: "we could also do a short for the rashford youtube video"): cut from the long film v2, re-framed for a phone.
# python3 short87.py [still t..|cover] ; needs .recordings/rash/long.mp4 (hub long 028 v2) and words.json (scribe word times of it)
import sys,os,json,subprocess,numpy as np,cv2
from PIL import Image,ImageDraw
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D+'/../../../coin');import filter as F
R=F.REPO+'/.recordings/rash/';W=json.load(open(R+'words.json'));X,Y,FPS=1080,1920,30
# (from, to, crop x, crop width, pundit voice)
S=[(0.25,3.45,1000,920,1),(4.05,9.45,60,1800,0),(19.25,26.35,0,1920,0),(139.55,144.1,300,1620,0),(145.35,148.55,0,1920,0),(148.55,152.6,0,960,1),(156.95,165.8,960,960,1),(193.45,201.1,0,1920,0),(250.65,257.95,0,1920,0)]
HEAD=['RASHFORD IS UNITED’S','BEST STRIKER?']
def txt(t,z,fill,w=850): return F.tk(t,F.TT(z,w),fill)
C={}
def c(k,fn):
    if k not in C: C[k]=fn()
    return C[k]
def caps():
    out=[]
    for i,(a,b,*_) in enumerate(S):
        ws=[x for x in W if a-.05<=x['start']<b];cur=[]
        for x in ws:
            cur.append(x)
            if len(cur)==3 or x['text'][-1] in '.?!,' or len(' '.join(q['text'] for q in cur))>15: out.append([i,cur[0]['start'],cur[-1]['end'],' '.join(q['text'] for q in cur)]);cur=[]
        if cur: out.append([i,cur[0]['start'],cur[-1]['end'],' '.join(q['text'] for q in cur)])
    for p,q in zip(out,out[1:]):
        if p[0]==q[0] and q[1]-p[2]<.5: p[2]=q[1]
    return out
CAP=caps()
# full screen, no blur (Harry, 31 Dec: "can't you just resize it for phone instead of the blurriness?"): each shot is cropped to fill 9:16,
# two or three people are stacked. Windows are (centre x, centre y, height) on the 1920x1080 film, kept between the top bar and its own captions.
# layouts: a list of (window cx, cy, height on the film, left, top, width, height on the phone)
TALL=1920
def quote(face_x,text_x): return [(face_x,575,750,0,0,1080,1000),(text_x,540,760,0,1000,1080,920)]
DUO=[(500,620,600,0,0,1080,960),(1470,620,600,0,960,1080,960)]
TRIO=[(960,570,700,0,0,1080,1000),(440,610,600,0,1000,540,920),(1580,610,600,540,1000,540,920)]
ONE=lambda x,y=575,h=750:[(x,y,h,0,0,1080,1920)]
COUNT=[(480,575,750,0,0,1080,1280),(1350,402,410,0,1280,1080,640)]
SHOTS=[(0,quote(1470,530)),(4,DUO),(19.2,ONE(800)),(21.13,ONE(1300,578,680)),(24.83,TRIO),(139,ONE(800)),(145,ONE(990)),(148.3,quote(490,1420)),(156,quote(1460,530)),(161.27,ONE(1460)),(163.4,quote(1460,530)),(193,COUNT),(250,TRIO)]
CRED='Photos: Sky Sports, ESPN, Getty Images, Imago'
def cut(fr,cx,cy,h,W_,H_):
    w=h*W_/H_;w=min(w,1920);x0=int(min(max(0,cx-w/2),1920-w));y0=int(min(max(198,cy-h/2),922-h))
    o=cv2.resize(fr[y0:y0+int(h),x0:x0+int(w)],(W_,H_),interpolation=cv2.INTER_LANCZOS4);return cv2.addWeighted(o,1.35,cv2.GaussianBlur(o,(0,0),2),-.35,0)
def frame(fr,i,t):
    pv=S[i][4];L=next(l for a,l in reversed(SHOTS) if t>=a)
    f=np.zeros((TALL,X,3),np.uint8)
    if t>253.9: fr=c('end_fr',lambda:grab(253.2))
    if 19.2<=t<21.13: fr=c('goal_fr',lambda:grab(19.6));L=[(800,575-(t-19.2)*6,750-(t-19.2)*22,0,0,1080,1920)]      # the film's own end has big words over it: hold the three of them
    for cx,cy,h,x0,y0,w,hh in L: f[y0:y0+hh,x0:x0+w]=cut(fr,cx,cy,h,w,hh)
    for cx,cy,h,x0,y0,w,hh in L:
        if y0: f[y0-3:y0+3,x0:x0+w]=0
        if x0: f[y0:y0+hh,x0-3:x0+3]=0
    q=len(L)==2 and L[1][0] in(530,1420)      # a pundit's words are already on screen
    if t<3.5 or t>=250:
        y=800 if q else 990 if len(L)==3 else 300
        for n,l in enumerate(HEAD): F.mid(f,c(('h',n),lambda:txt(l,86 if n==0 else 80,(255,255,255,255) if n==0 else (255,214,60,255),900)),540,y-50+n*104)
    for j,s,e,tx in CAP:
        if not q and j==i and s-.02<=t<e+.08:
            z=82
            while F.TT(z,850).getlength(tx)>880: z-=2
            F.mid(f,c(('c',tx),lambda:txt(tx,z,(255,255,255,255))),540,1300);break
    if pv: F.mid(f,c('ai',lambda:txt('His real words, read by an AI voice',34,(235,235,240,255),700)),540,968 if q else 1400)
    F.mid(f,c('cr',lambda:txt(CRED,24,(200,200,205,255),600)),540,28)
    if i==len(S)-1 and t>255.1: F.mid(f,c('end',lambda:txt('Full video on our channel',60,(255,214,60,255))),540,1400)
    return f
def grab(t):
    p=cv2.VideoCapture(R+'long.mp4');p.set(cv2.CAP_PROP_POS_MSEC,t*1000);return p.read()[1]
if __name__=='__main__':
    os.makedirs(R+'out',exist_ok=True)
    if 'still' in sys.argv:
        o=[]
        for t in map(float,sys.argv[2:]):
            i=next(i for i,s in enumerate(S) if s[0]<=t<s[1]);o.append(cv2.resize(frame(grab(t),i,t),(360,640)))
        cv2.imwrite('/tmp/rs.jpg',np.hstack(o));sys.exit()
    HW=json.load(open(R+'hook.json'));HD=round((HW[-1][1]+.25)*30)/30
    def hookframe(fr,t):      # his roar, the hot take landing word by word
        f=cut(c('hk_fr',lambda:grab(141.0)),800,575-t*5,750-t*16,X,1920)
        groups=[];cur=[]
        for w in HW:
            cur.append(w)
            if len(cur)==3 or w[2][-1] in '.,?!' or len(' '.join(q[2] for q in cur))>13: groups.append(cur);cur=[]
        if cur: groups.append(cur)
        g=next((g for g in reversed(groups) if t>=g[0][0]-.05),groups[0]);tx=' '.join(q[2] for q in g).upper();z=110
        while F.TT(z,900).getlength(tx)>900: z-=3
        F.mid(f,c(('hk',tx),lambda:txt(tx,z,(255,214,60,255),900)),540,1210,1,1+.14*max(0,1-(t-g[0][0])*9))
        if t<1.0: F.mid(f,c('ht',lambda:txt('HOT TAKE',150,(255,255,255,255),900)),540,330)
        F.mid(f,c('cr',lambda:txt(CRED,24,(200,200,205,255),600)),540,28);return f
    p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',R+'out/silent.mp4'],stdin=subprocess.PIPE)
    cap=cv2.VideoCapture(R+'long.mp4');fl=[];parts=[]
    cap.set(cv2.CAP_PROP_POS_FRAMES,round(140.4*30));last=None
    for k in range(round(HD*30)):
        ok,fr=cap.read();last=fr;p.stdin.write(hookframe(fr,k/30).tobytes())
    for i,(a,b,*_) in enumerate(S):
        n0=round(a*30);n1=round(b*30);cap.set(cv2.CAP_PROP_POS_FRAMES,n0)
        for k in range(n0,n1): p.stdin.write(frame(cap.read()[1],i,k/30).tobytes())
        d=(n1-n0)/30;fl.append(f"[0:a]atrim={n0/30}:{n0/30+d},asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st={d-.06}:d=0.06[a{i}]")
    p.stdin.close();p.wait()
    fc=';'.join(fl)+';'+''.join(f'[a{i}]' for i in range(len(S)))+f'concat=n={len(S)}:v=0:a=1,aformat=sample_rates=48000:channel_layouts=stereo[b];[2:a]apad=whole_dur={HD},atrim=0:{HD},aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-14:TP=-1.5[h];[h][b]concat=n=2:v=0:a=1,loudnorm=I=-14:TP=-1.5[a]'
    subprocess.run(['ffmpeg','-y','-v','error','-i',R+'long.mp4','-i',R+'out/silent.mp4','-i',R+'hook.mp3','-filter_complex',fc,'-map','1:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-shortest',R+'out/rashford-short.mp4'],check=True)
    # cover: the three faces and the question, nothing about how it ended
    f=frame(grab(251.5),len(S)-1,251.5-0.001) if False else None;CAP.clear();f=frame(grab(251.5),len(S)-1,251.5);cv2.imwrite(R+'out/cover.jpg',f,[1,94]);print('DONE')
