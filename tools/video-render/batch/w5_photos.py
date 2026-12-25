"""Candidates for a player in a club shirt: w5_photos.py <part> <parts>  -> src/<key>_<n>.jpg (looked at by eye before use)"""
import sys,json,os,re,time,subprocess,unicodedata,cv2
from ddgs import DDGS
cv2.setNumThreads(0);W='/home/user/Tierlist/.recordings/plscorers/w5/src/';part,of=int(sys.argv[1]),int(sys.argv[2]);Q=json.load(open(W+'../want.json'))
BAD=re.compile(r'getty|alamy|shutterstock|depositphotos|imago|dreamstime|123rf|ebay|reuters|istock|pinterest|wikimedia|transfermarkt|espn|bbc|worldfootball|fbref|sofascore|panini|topps|card|logo|badge|wallpaper|poster|vector|fifa|fut|lego|drawing|art\b|tiktok|x\.com|twitter|instagram|facebook|youtube',re.I)
n=lambda t:''.join(c for c in unicodedata.normalize('NFKD',t.lower()) if not unicodedata.combining(c))
cas=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
for i,(k,q) in enumerate(sorted(Q.items())):
    if i%of!=part or os.path.exists(f'{W}{k}_0.jpg'):continue
    c=0
    for qq in q:
        res=[]
        for t in range(3):
            try:res=DDGS().images(qq,max_results=40);break
            except Exception:time.sleep(6*(t+1))
        for r in res:
            if c>=5:break
            if BAD.search(r['image']+r.get('url','')+r['title']) or k.split('-')[0] not in n(r['title']+r['image']) or min(int(r['width']),int(r['height']))<500:continue
            p=f'{W}{k}_{c}.jpg';z=subprocess.run(['curl','-sL','-m','15','-A','KitLookup/1.0',r['image'],'-o',p+'.x','-w','%{http_code}'],capture_output=True).stdout
            im=cv2.imread(p+'.x') if z==b'200' else None
            if os.path.exists(p+'.x'):os.remove(p+'.x')
            if im is None:continue
            s=min(1,1600/max(im.shape[:2]));im=cv2.resize(im,None,fx=s,fy=s,interpolation=3);g=cv2.cvtColor(im,6);F=cas.detectMultiScale(g,1.08,7,minSize=(110,110))
            if not len(F):continue
            cv2.imwrite(p,im,[1,93]);json.dump([int(v) for v in max(F,key=lambda f:f[2])]+[r['image'],r['title']],open(p+'.json','w'));c+=1
        if c>=5:break
        time.sleep(1)
    print(k,c,flush=True)
print('FIN')
