# cuts filmed kicks into an advert: python3 cut.py <ad.json> <clips folder> <out.mp4>
# ad.json: {"music":file or null,"mgain":.3,"fps":30,"shots":[{"clip":"g03_1","from":0,"to":90,"say":"words","speed":1,"zoom":[1,1.06]}],"end":{"lines":[..],"secs":2.2}}
import sys,os,json,re,subprocess,numpy as np,cv2
from concurrent.futures import ThreadPoolExecutor as TP
D=os.path.dirname(os.path.abspath(__file__));REPO=D+'/../../..';ad=json.load(open(sys.argv[1]));C=sys.argv[2];OUT=sys.argv[3];sys.path.insert(0,REPO+'/docs/marketing/last-to-win/drop');sys.argv=['draw.py','262'];import draw as Q
from PIL import Image,ImageDraw,ImageFont,ImageFilter
X,Y,FPS,SR=1080,1920,30,48000
def box(t,size=58):      # the TikTok-style white box, two lines at most
    f=Q.TT(size);ls=t.split('|');im=Image.new('L',(X,len(ls)*int(size*1.32)+40));d=ImageDraw.Draw(im);h=int(size*1.36);R=[]
    for i,l in enumerate(ls): w=f.getlength(re.sub(r'[^\x00-\u2fff]','',l).rstrip())+(size*1.25 if re.search(r'[^\x00-\u2fff]',l) else 0);R.append(w);d.rounded_rectangle((X/2-w/2-26,8+i*int(size*1.30),X/2+w/2+26,8+i*int(size*1.30)+h),18,fill=255)
    m=im.filter(ImageFilter.GaussianBlur(5)).point(lambda v:max(0,min(255,int((v-128)*6+128))));o=Image.new('RGBA',im.size,(255,255,255,0));o.putalpha(m);d=ImageDraw.Draw(o);ef=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109)
    for i,(l,w) in enumerate(zip(ls,R)):
        e=re.findall(r'[^\x00-\u2fff]',l);l=re.sub(r'[^\x00-\u2fff]','',l).rstrip();cy=8+i*int(size*1.30)+h/2;d.text((X/2-w/2,cy),l,font=f,fill=(12,12,14,255),anchor='lm')
        if e: g=Image.new('RGBA',(136,128));ImageDraw.Draw(g).text((0,0),e[0],font=ef,embedded_color=True);g=g.resize((int(size*1.08),)*2,Image.LANCZOS);o.alpha_composite(g,(int(X/2+w/2-size*1.08),int(cy-size*.54)))
    return Q.spr(o)
S=[];t=0.
for s in ad['shots']: s=dict(s);J=json.load(open(f"{C}/{s['clip']}/clip.json"));s['to']=min(s.get('to',9999),J['frames']);s['n']=int((s['to']-s['from'])/s.get('speed',1));s['t']=t;s['J']=J;t+=s['n']/FPS;S.append(s)
E=ad['end'];TOT=t+E['secs'];N=int(TOT*FPS);lg=Q.logo();B={}
def pic(k):
    v=k/FPS;s=next((q for q in S if q['t']<=v+1e-6<q['t']+q['n']/FPS),None)
    if s is None: s=S[-1];f=s['to']-1;u=1.
    else: j=k-round(s['t']*FPS);f=min(s['to']-1,s['from']+int(j*s.get('speed',1)));u=j/max(1,s['n'])
    i=cv2.imread(f"{C}/{s['clip']}/{f:04d}.jpg");i=i if i.shape[1]==X else cv2.resize(i,(X,Y),interpolation=cv2.INTER_LANCZOS4)
    z0,z1=s.get('zoom',[1,1]);z=z0+(z1-z0)*u
    if z!=1: cx,cy=s.get('at',[540,900]);M=np.float32([[z,0,cx-cx*z],[0,z,cy-cy*z]]);i=cv2.warpAffine(i,M,(X,Y),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    w=v-t
    if w>=0:
        e=1-(1-min(1,w/.3))**3;i=cv2.addWeighted(cv2.GaussianBlur(i,(0,0),1+16*e),1-.45*e,np.full_like(i,(20,14,10)),.45*e,0)
        for q,(tx,y,sz,bg,fg,dl) in enumerate(E['lines']):
            if w>dl: h=min(1,(w-dl)/.18);p=B.setdefault(('e',q),Q.txt(tx,Q.AN(sz),tuple(fg),tuple(bg) if bg else None,pad=(34,6),stroke=0 if bg else 9));Q.put(i,p,540-p[1].shape[1]/2,y-p[1].shape[0]/2+20*(1-h)**2,h)
    elif s.get('say'):
        a=min(1,(v-s['t'])/.12) if s is S[0] or s['say']!=S[S.index(s)-1].get('say') else 1;p=B.setdefault(s['say'],box(s['say']));Q.put(i,p,0,s.get('y',300)+10*(1-a)**2,1. if v<.1 else a)
    Q.put(i,lg,540-lg[1].shape[1]/2,1560);return i
# --------- sound: what the game really played, at the moment it played it
def load(p):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float);a=np.abs(x).max(1);return x[max(0,int(np.argmax(a>a.max()*.04))-48):] if len(x) else x
M=np.zeros((N*SR//FPS+SR*4,2));A=np.zeros_like(M);K={}
def put(o,x,at,g=1.,pan=0.): i=int(at*SR);x=x[:max(0,len(o)-i)];o[i:i+len(x)]+=x*g*np.array([1-max(0,pan)*.6,1+min(0,pan)*.6])
for s in S:
    sp=s.get('speed',1)
    for h in s['J']['heard']:
        if not h['n'] or h['loop']: continue
        f=h['t']*FPS
        if not s['from']-1<=f<s['to']: continue
        p=re.sub(r'^https?://[^/]+','',h['n']);x=K.setdefault(p,load(REPO+'/public'+p));r=h['r']
        if abs(r-1)>.01 and len(x)>9: q=np.arange(0,len(x)-1,r);x=np.stack([np.interp(q,np.arange(len(x)),x[:,c]) for c in(0,1)],1)
        put(M,x,max(0,s['t']+(f-s['from'])/FPS/sp),h['g']*s.get('gain',1),h['p'])
    bed=[h for h in s['J']['heard'] if h['loop']]
for i,s in enumerate(S):      # the place itself: garden birds or the street
    f=REPO+'/public/mind-the-window/sound/'+('evening.mp3' if s['clip'][0]=='g' else ad.get('street_bed','evening.mp3'))
    if os.path.exists(f): x=K.setdefault(f,load(f));n=int(s['n']/FPS*SR);y=np.tile(x,(1+n//max(1,len(x)),1))[:n]*.5;q=min(n//3,2000);y[:q]*=np.linspace(0,1,q)[:,None];y[-q:]*=np.linspace(1,0,q)[:,None];put(A,y,s['t'])
o=M*1.6+A*.5
if ad.get('music'): m=load(REPO+'/'+ad['music'])[int(ad.get('mfrom',0)*SR):];e=np.abs(M).max(1);e=np.convolve(e[::48],np.ones(120)/120,'same');dk=1-.55*np.clip(np.interp(np.arange(len(M)),np.arange(len(e))*48,e)*9,0,1);n=min(len(m),len(o));o[:n]+=m[:n]*ad.get('mgain',.3)*dk[:n,None]
o=o[:int(TOT*SR)];n=int(.35*SR);o[-n:]*=np.linspace(1,0,n)[:,None];o/=max(1e-6,np.abs(o).max())/.9;o.astype(np.float32).tofile('/tmp/cut.f32')
if os.environ.get('STILL'): F=[int(float(q)*FPS) for q in os.environ['STILL'].split(',')];cv2.imwrite('/tmp/cut.jpg',np.hstack([cv2.resize(pic(f),(270,480),interpolation=cv2.INTER_AREA) for f in F]));sys.exit()
p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{X}x{Y}','-r','30','-i','-','-f','f32le','-ar','48000','-ac','2','-i','/tmp/cut.f32','-af','loudnorm=I=-14:TP=-1.5','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-shortest',OUT],stdin=subprocess.PIPE)
with TP(4) as ex:
    for a in range(0,N,24):
        for im in ex.map(pic,range(a,min(N,a+24))): p.stdin.write(im.tobytes())
p.stdin.close();p.wait();print('DONE',OUT,round(TOT,1),'s',len(S),'shots')
