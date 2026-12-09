# Pick the best photo per winner-season from arts.json, download, face-crop -> photos/<idx>.jpg, report exact/fallback
import re,json,subprocess,os,sys,time,urllib.parse
import cv2
from winners import W
S='/tmp/claude-0/s/538042242448/scratchpad/cl/'
UA="ResearchBot/1.0 (https://example.org; research@example.org) python-requests/2.31"
A=json.load(open(S+'arts.json'))
os.makedirs('photos',exist_ok=True); os.makedirs(S+'raw',exist_ok=True)
BAD=re.compile(r'(logo|badge|crest|signature|autograph|flag|map|stadium|statue|trophy|award|medal|stamp|coat|sticker|ballon|golden|boot|kit_|shirt|jersey|commons-logo|Symbol|icon|svg$)',re.I)
def fname(src):
    p=urllib.parse.unquote(src.split('?')[0])
    m=re.search(r'/thumb/./../([^/]+)/',p)
    return m.group(1) if m else p.rsplit('/',1)[-1]
def years(t): return [int(y) for y in re.findall(r'(?<!\d)(19[4-9]\d|20[0-3]\d)(?!\d)',t)]
def cands(n):
    out=[]
    for i,(src,cap) in enumerate(A[n]):
        f=fname(src)
        if BAD.search(f) or 'svg' in f.lower(): continue
        ys=years(cap+' '+f)
        out.append(dict(src=src,cap=cap,f=f,ys=ys,i=i))
    return out
def best(n,start):
    c=cands(n)
    if not c: return None,'none'
    dated=[x for x in c if x['ys']]
    if dated and start>=1992:
        x=min(dated,key=lambda x:min(abs(y-start) for y in x['ys'])+ (0.3 if x['i']>0 else 0))
        d=min(abs(y-start) for y in x['ys'])
        return x,('exact' if d<=1 else 'near%d'%d)
    if dated:
        x=min(dated,key=lambda x:min(abs(y-start) for y in x['ys']))
        return x,'playing-days'
    return c[0],'lead'
def dl(x,out):
    u=x['src']
    if u.startswith('//'): u='https:'+u
    m=re.search(r'//thumb\.wikimedia\.org/wikipedia/(\w+)/thumb/(\w/\w\w)/([^/]+)/',u)
    u='https://upload.wikimedia.org/wikipedia/%s/%s/%s'%(m.group(1),m.group(2),m.group(3)) if m else u
    for t in range(3):
        r=subprocess.run(['curl','-sL','-m','60','-A',UA,u,'-o',out,'-w','%{http_code}'],capture_output=True)
        if r.stdout.decode()=='200' and open(out,'rb').read(4) in (b'\xff\xd8\xff\xe0',b'\xff\xd8\xff\xe1',b'\xff\xd8\xff\xdb',b'\x89PNG',b'RIFF',b'\xff\xd8\xff\xee'): return True
        time.sleep(6*(t+1))
    return False
cas=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
def crop(inp,outp):
    im=cv2.imread(inp)
    if im is None: return False
    h,w=im.shape[:2]
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
    fs=cas.detectMultiScale(g,1.1,5,minSize=(max(30,w//12),)*2)
    if len(fs):
        x,y,fw,fh=max(fs,key=lambda f:f[2]*f[3]); cx,cy=x+fw/2,y+fh/2; s=fw*2.1
    else:
        s=min(w,h*0.8); cx,cy=w/2,s/2+h*0.03
    s=min(s,w,h); x0=int(max(0,min(w-s,cx-s/2))); y0=int(max(0,min(h-s,cy-s*0.48)))
    c=im[y0:y0+int(s),x0:x0+int(s)]
    cv2.imwrite(outp,cv2.resize(c,(420,420),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,90]); return bool(len(fs))
rep=[]
cache={}
for k,w in enumerate(W):
    season,name=w[0],w[1]; start=int(season[:4])
    if name not in A: rep.append((k,season,name,'NOARTICLE','')); continue
    x,kind=best(name,start)
    if not x: rep.append((k,season,name,'NOIMG','')); continue
    raw=S+'raw/'+re.sub(r'\W','_',x['f'])[:60]+'.jpg'
    if not os.path.exists(raw): 
        ok=dl(x,raw); time.sleep(2)
        if not ok: rep.append((k,season,name,'DLFAIL',x['f'])); continue
    face=crop(raw,'photos/%02d.jpg'%k)
    rep.append((k,season,name,kind+('' if face else '/noface'),x['f']+' | '+x['cap'][:70]))
    print(rep[-1],flush=True)
json.dump(rep,open(S+'report.json','w'),ensure_ascii=False)
