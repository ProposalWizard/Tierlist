# comp.py <episode> [out.mp4] : pictures + captions + voice, music and real sounds -> 1080x1920 mp4. Run after render.sh says PARTDONE for every part.
import sys,os,json,glob,subprocess,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(HERE+'/../..');W=os.environ.get('SHORTS3D',REPO+'/.recordings/shorts3d');ep=sys.argv[1];E=json.load(open(f'{HERE}/episodes/{ep}.json'));WD=W+'/'+E['code'];FPS=E.get('fps',24);X,Y=1080,1920
SH=json.load(open(WD+'/shots.json'));J=json.load(open(WD+'/words.json'));out=sys.argv[2] if len(sys.argv)>2 else f"{WD}/{E['code']} - {E['title'].replace('?','').replace(':','')} - v{E.get('v',1)}.mp4"
F=[]
for i,(n,a,b) in enumerate(SH):
    d=glob.glob(f'{WD}/frames/??_{n}');assert d,('not drawn',n);k=round(b*FPS)-round(a*FPS);P=[f'{d[0]}/{q:04d}.jpg' for q in range(k)];miss=[p for p in P if not os.path.exists(p)];assert not miss,(n,len(miss),'pictures missing');F+=P
DUR=len(F)/FPS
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
C=chunks();CI=[(s,e,*cap(t),t) for s,e,t in C];CY=E.get('capy',1372)
sys.path.insert(0,REPO+'/docs/marketing/statics')
def logo():
    import kit2;L=Image.new('RGBA',(X,Y));kit2.brand_big(L,cx=X//2,y=E.get('logoy',1560),icon=54,size=31);return np.asarray(L,np.float32)
LG=logo();ly,lx=np.where(LG[...,3]>0);LB=(ly.min(),ly.max()+1,lx.min(),lx.max()+1);LC=LG[LB[0]:LB[1],LB[2]:LB[3]];la=LC[...,3:]/255*.92;LC=LC[...,:3][...,::-1]
yy,xx=np.mgrid[0:Y,0:X].astype(np.float32);V=1-.16*np.clip((((xx/X-.5)/.62)**2+((yy/Y-.5)/.66)**2)-.35,0,1)[...,None]
def picture(p,t):
    i=cv2.resize(cv2.imread(p),(X,Y),interpolation=cv2.INTER_LANCZOS4).astype(np.float32);b=cv2.GaussianBlur(i,(0,0),1.6);i=np.clip(i+(i-b)*.55,0,255);i*=V
    c=next((c for c in CI if c[0]-.02<=t<c[1]),None)
    if c: f,a=c[2],c[3];h,w=f.shape;y0=CY-h//2;x0=X//2-w//2;r=i[y0:y0+h,x0:x0+w];r[:]=r*(1-a[...,None])+255*f[...,None]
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
    N=int(DUR*SR);v=load(WD+'/vo.mp3');v*=db(-16-lufs(v));M=np.zeros((N,2),np.float32);n=min(N,len(v));M[:n]+=v[:n]
    e=np.abs(v).max(1);k=int(.12*SR);e=np.convolve(e,np.ones(k)/k,'same');du=np.zeros(N);du[:n]=np.clip(e[:n]/.05,0,1);k=int(.3*SR);du=np.convolve(du,np.ones(k)/k,'same');st={a:(b,c) for a,b,c in SH};st.update({l['id']:(l['s'],l['e']) for l in J['lines'] if l['id'] not in st})
    for s in E.get('sounds',[]):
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
        if s.get('duck',0): a=a*(1-(1-db(-s['duck']))*du[i:j,None])
        M[i:j]+=a
    M*=db(-14-lufs(M));p=np.abs(M).max(1);k=int(.004*SR);g=np.minimum(1,.84/np.maximum(np.array([p[max(0,i-k):i+k].max() for i in range(0,N,k)]).repeat(k)[:N],1e-6)) if N%k==0 else None
    # soft limiter at -1.5 dB
    M=np.tanh(M/.84*1.0)*.84 if np.abs(M).max()>.84 else M;f=int(.05*SR);M[-f:]*=np.linspace(1,0,f)[:,None];return M.astype(np.float32)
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
