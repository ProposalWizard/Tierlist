# Search images (not Wikimedia-only) for every winner-season; pick the best face photo -> photos3/NN.jpg + report2.json
import re,json,os,sys,time,subprocess,hashlib
import cv2,unicodedata; cv2.setNumThreads(0)
def norm(t): return ''.join(c for c in unicodedata.normalize('NFKD',t.lower()) if not unicodedata.combining(c))
from ddgs import DDGS
from winners import W
S='/tmp/claude-0/s/538042242448/scratchpad/cl/'
os.makedirs('photos3',exist_ok=True); os.makedirs(S+'c2',exist_ok=True)
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
cas=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
cas2=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_alt2.xml')
def dl(u,p):
    r=subprocess.run(['curl','-sL','-m','25','-A',UA,'-e','https://www.google.com/',u,'-o',p,'-w','%{http_code}'],capture_output=True)
    if r.stdout.decode()!='200' or not os.path.exists(p): return None
    im=cv2.imread(p); return im
def face(im):
    h,w=im.shape[:2]; g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
    for c in (cas,cas2):
        fs=c.detectMultiScale(g,1.1,5,minSize=(max(40,min(w,h)//10),)*2)
        if len(fs): return max(fs,key=lambda f:f[2]*f[3])
    return None
def crop(im,f,outp):
    h,w=im.shape[:2];x,y,fw,fh=f;cx,cy=x+fw/2,y+fh/2;s=min(fw*2.3,w,h)
    x0=int(max(0,min(w-s,cx-s/2)));y0=int(max(0,min(h-s,cy-s*0.47)))
    c=im[y0:y0+int(s),x0:x0+int(s)];cv2.imwrite(outp,cv2.resize(c,(420,420),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,90])
BAD=re.compile(r'(nassr|miami|coach|manager|president|today|funeral|dies|died|obit|retire|veteran|legend|old|aged|suit|portugal|brazil|argentina|national|world cup|euro 20|logo|badge|crest|stamp|card|panini|topps|sticker|statue|wallpaper|poster|cartoon|vector|fifa\s?\d|fm\d|fut|logo|badge|crest|stamp|card|panini|topps|sticker|statue|wallpaper|poster|cartoon|vector|fifa\s?\d|fm\d|fut)',re.I)
rep=json.load(open(S+'report3.json')) if os.path.exists(S+'report3.json') else {}
cache={}
IDX=[2,6,10,25,27,28,31,35,39,40,41,43,46,47,51,53,55,57,58,59,60,62,63]
for k,w in enumerate(W):
    if k not in IDX: continue
    season,name,club=w[0],w[1],w[4]; y=int(season[:4])
    modern=y>=1992
    
    dec=(y//10)*10
    qs=([f"{w[3]} {club} {y}",f"{w[3]} {club} {y+1} Champions League",f"{w[3]} {club} {y} player portrait"] if modern else [f"{w[3]} {club} {dec}s young player",f"{w[3]} {club} {y} footballer young",f"{w[3]} {dec}s footballer"])
    best=None
    for q in qs:
        res=[]
        for tries in range(3):
            try: res=DDGS().images(q,max_results=25); break
            except Exception as e: time.sleep(8*(tries+1))
        sc=[]
        for r in res:
            sn=norm(w[3].split()[-1]); tx=norm(r['title']+' '+r['image']+' '+r.get('url',''))
            if 'wikimedia' in r['image'] or BAD.search(r['title']+r['image']): continue
            if sn not in tx: continue
            if int(r.get('width') or 0)<300 or int(r.get('height') or 0)<300: continue
            sc.append(r)
        for r in sc[:12]:
            p=S+'c2/'+hashlib.md5(r['image'].encode()).hexdigest()+'.img'
            im=dl(r['image'],p)
            if im is None or min(im.shape[:2])<250: continue
            f=face(im)
            if f is None: continue
            h,w_=im.shape[:2]
            if f[2]/min(w_,h)<0.17: continue
            score=(f[2]/min(w_,h))*10+(6 if modern and str(y) in r['title']+r['image'] else 0)+(2 if modern and str(y+1) in r['title'] else 0)
            if best is None or score>best[0]: best=(score,im,f,r)
        time.sleep(2)
        if best and (best[0]>=3 or q==qs[-1]): break
    if best:
        crop(best[1],best[2],'photos3/%02d.jpg'%k)
        rep[k]=dict(file='photos3/%02d.jpg'%k,title=best[3]['title'],src=best[3]['image'],page=best[3].get('url',''),score=round(best[0],1))
    else: rep[k]=None
    print(k,season,name,'OK' if rep[k] else 'NONE',(rep[k] or {}).get('title','')[:70],flush=True)
    json.dump(rep,open(S+'report3.json','w'),ensure_ascii=False)
