# For every (season, player) in top5.json: search images (ddgs), keep the best face photo -> photos/<season>_<slug>.jpg + report json. python3 collect.py PART NPARTS
import re,json,os,sys,time,subprocess,hashlib,unicodedata
import cv2; cv2.setNumThreads(0)
from ddgs import DDGS
H=os.path.dirname(os.path.abspath(__file__));S='/tmp/claude-0/s/538042242448/scratchpad/top5/'
PART,NP=int(sys.argv[1]),int(sys.argv[2])
def norm(t): return ''.join(c for c in unicodedata.normalize('NFKD',t.lower()) if not unicodedata.combining(c))
def slug(n): return re.sub(r'[^a-z0-9]+','-',norm(n)).strip('-')
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
cas=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml');cas2=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_alt2.xml')
os.makedirs(H+'/photos',exist_ok=True);os.makedirs(S+'c',exist_ok=True)
def dl(u,p):
    r=subprocess.run(['curl','-sL','-m','25','-A',UA,'-e','https://www.google.com/',u,'-o',p,'-w','%{http_code}'],capture_output=True)
    if r.stdout.decode()!='200' or not os.path.exists(p): return None
    with open(p,'rb') as f:
        m=f.read(4)
    if not (m[:2]==b'\xff\xd8' or m[:4]==b'\x89PNG' or m[:4]==b'RIFF'): return None
    return cv2.imread(p)
def face(im):
    h,w=im.shape[:2];g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
    for c in (cas,cas2):
        fs=c.detectMultiScale(g,1.1,8,minSize=(max(60,min(w,h)//8),)*2)
        if len(fs): return max(fs,key=lambda f:f[2]*f[3])
    return None
def crop(im,f,outp):
    h,w=im.shape[:2];x,y,fw,fh=f;cx,cy=x+fw/2,y+fh/2;s=min(fw*2.3,w,h)
    x0=int(max(0,min(w-s,cx-s/2)));y0=int(max(0,min(h-s,cy-s*0.47)))
    c=im[y0:y0+int(s),x0:x0+int(s)];cv2.imwrite(outp,cv2.resize(c,(420,420),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,90])
BAD=re.compile(r'(nassr|miami|coach|manager|president|funeral|obit|logo|badge|crest|stamp|panini|topps|sticker|statue|wallpaper|poster|cartoon|vector|fifa\s?\d|fm\d|futhead|card|lego|figure)',re.I)
D=json.load(open(H+'/top5.json'));items=[(s['season'],p) for s in D for p in s['top']]
repf=H+f'/report_{PART}.json';rep=json.load(open(repf)) if os.path.exists(repf) else {}
for k,(season,p) in enumerate(items):
    if k%NP!=PART: continue
    key=season+'|'+p['name']
    if os.environ.get('ONLY') and key not in json.load(open(os.environ['ONLY'])): continue
    out=f"{H}/photos/{season}_{slug(p['name'])}.jpg"
    if os.path.exists(out) or key in rep: continue
    y=int(season[:4]);sn=norm(p['name'].split()[-1]);club=p['club'].split(' / ')[-1]
    qs=[f"{p['name']} {club} {y}",f"{p['name']} {club} {y+1} Champions League",f"{p['name']} {y} headshot portrait",f"{p['name']} {club} {y} close up face"]
    if os.environ.get('RETRY'): qs=[f"{p['name']} {club} getty images",f"{p['name']} {club} {y+1}",f"{p['name']} {club} portrait",f"{p['name']} {club} {y} goal celebration",f"{p['name']} footballer {y}"]
    if os.environ.get('QS'): qs=json.load(open(os.environ['QS']))[key]
    best=None
    for q in qs:
        res=[]
        for tries in range(3):
            try: res=DDGS().images(q,max_results=25);break
            except Exception: time.sleep(8*(tries+1))
        sc=[r for r in res if sn in norm(r['title']+' '+r['image']+' '+r.get('url','')) and not BAD.search(r['title']+r['image']) and 'wikimedia' not in r['image'] and int(r.get('width') or 0)>=300 and int(r.get('height') or 0)>=300]
        for r in sc[:14]:
            pth=S+'c/'+hashlib.md5(r['image'].encode()).hexdigest()+'.img'
            im=dl(r['image'],pth)
            if im is None or min(im.shape[:2])<250: continue
            f=face(im)
            if f is None: continue
            h,w=im.shape[:2]
            if f[2]/min(w,h)<float(os.environ.get('FACE','0.17')): continue
            tx=r['title']+r['image']
            score=(f[2]/min(w,h))*10+(6 if str(y) in tx else 0)+(4 if str(y+1) in tx else 0)+(3 if norm(club.split()[0]) in norm(tx) else 0)
            if best is None or score>best[0]: best=(score,im,f,r)
        if best and best[0]>=9: break
        time.sleep(1.5)
    if best:
        crop(best[1],best[2],out);rep[key]=dict(title=best[3]['title'][:90],url=best[3]['image'],score=round(best[0],1))
    else: rep[key]=None
    json.dump(rep,open(repf,'w'),ensure_ascii=False)
    print(k,key,'OK' if best else 'NONE',flush=True)
