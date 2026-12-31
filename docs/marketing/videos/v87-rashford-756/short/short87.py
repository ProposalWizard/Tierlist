# The Rashford short (Harry, 31 Dec 2026: "we could also do a short for the rashford youtube video"): cut from the long film v2, re-framed for a phone.
# python3 short87.py [still t..|cover] ; needs .recordings/rash/long.mp4 (hub long 028 v2) and words.json (scribe word times of it)
import sys,os,json,subprocess,numpy as np,cv2
from PIL import Image,ImageDraw
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D+'/../../../coin');import filter as F
R=F.REPO+'/.recordings/rash/';W=json.load(open(R+'words.json'));X,Y,FPS=1080,1920,30
# (from, to, crop x, crop width, pundit voice)
S=[(0.25,3.45,1000,920,1),(4.05,9.45,60,1800,0),(19.25,26.35,0,1920,0),(139.55,144.1,300,1620,0),(145.35,148.55,0,1920,0),(148.55,152.6,0,960,1),(156.95,165.8,960,960,1),(193.45,201.1,0,1920,0),(250.65,257.95,0,1920,0)]
HEAD=['SHOULD MAN UNITED','GET RID OF RASHFORD?']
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
def frame(fr,i,t):
    a,b,x,w,pv=S[i]
    bg=cv2.resize(fr[135:880,(1920-420)//2:(1920+420)//2],(54,96),interpolation=cv2.INTER_AREA);f=(cv2.resize(cv2.GaussianBlur(bg,(0,0),2),(X,Y),interpolation=cv2.INTER_CUBIC)*.42).astype(np.uint8)
    cr=fr[135:880,x:x+w];h=int(745*X/w);h=min(h,900);fg=cv2.resize(fr[135:880,x:x+w],(X,int(745*X/w)),interpolation=cv2.INTER_CUBIC);y=max(440,860-fg.shape[0]//2);f[y:y+fg.shape[0]]=fg[:Y-y]
    for n,l in enumerate(HEAD): F.mid(f,c(('h',n),lambda:txt(l,86 if n==0 else 80,(255,255,255,255) if n==0 else (255,214,60,255),900)),540,306+n*104)
    for j,s,e,tx in CAP:
        if j==i and s-.02<=t<e+.08:
            z=78
            while F.TT(z,850).getlength(tx)>880: z-=2
            F.mid(f,c(('c',tx),lambda:txt(tx,z,(255,255,255,255))),540,min(1370,y+fg.shape[0]+90));break
    if pv: F.mid(f,c('ai',lambda:txt('His real words, read by an AI voice',34,(220,220,225,255),700)),540,min(1455,y+fg.shape[0]+175))
    if i==len(S)-1 and t>255.1: F.mid(f,c('end',lambda:txt('Full video on our channel',56,(255,214,60,255))),540,1480 if y+fg.shape[0]<1250 else 1420)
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
    p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',R+'out/silent.mp4'],stdin=subprocess.PIPE)
    cap=cv2.VideoCapture(R+'long.mp4');fl=[];parts=[]
    for i,(a,b,*_) in enumerate(S):
        n0=round(a*30);n1=round(b*30);cap.set(cv2.CAP_PROP_POS_FRAMES,n0)
        for k in range(n0,n1): p.stdin.write(frame(cap.read()[1],i,k/30).tobytes())
        d=(n1-n0)/30;fl.append(f"[0:a]atrim={n0/30}:{n0/30+d},asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st={d-.06}:d=0.06[a{i}]")
    p.stdin.close();p.wait()
    fc=';'.join(fl)+';'+''.join(f'[a{i}]' for i in range(len(S)))+f'concat=n={len(S)}:v=0:a=1,loudnorm=I=-14:TP=-1.5[a]'
    subprocess.run(['ffmpeg','-y','-v','error','-i',R+'long.mp4','-i',R+'out/silent.mp4','-filter_complex',fc,'-map','1:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-shortest',R+'out/rashford-short.mp4'],check=True)
    # cover: the three faces and the question, nothing about how it ended
    f=frame(grab(25.6),2,0);cv2.imwrite(R+'out/cover.jpg',f,[1,94]);print('DONE')
