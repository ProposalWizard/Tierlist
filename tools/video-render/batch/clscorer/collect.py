import json,os,re,io,sys,time,urllib.request,concurrent.futures as cf
import cv2,numpy as np
from bing import bing_images,UA
from winners import W
CASC=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
def dl(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA,'Referer':'https://www.bing.com/'}),timeout=20);d=r.read()
        if len(d)<8000 or len(d)>25_000_000:return None
        return cv2.imdecode(np.frombuffer(d,np.uint8),cv2.IMREAD_COLOR)
    except Exception:return None
def face_crop(im):
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);H,Wd=g.shape
    s=1.0
    if max(H,Wd)>1600:s=1600/max(H,Wd);g=cv2.resize(g,None,fx=s,fy=s);im=cv2.resize(im,None,fx=s,fy=s);H,Wd=g.shape
    fs=CASC.detectMultiScale(g,1.1,6,minSize=(max(60,int(min(H,Wd)*.06)),)*2)
    if len(fs)==0:return None
    x,y,w,h=max(fs,key=lambda f:f[2]*f[3])
    cx,cy=x+w/2,y+h*.55;side=int(w*2.3);x0=int(cx-side/2);y0=int(cy-side*.46)
    pad=np.zeros((H+2*side,Wd+2*side,3),np.uint8);pad[side:side+H,side:side+Wd]=im
    c=pad[y0+side:y0+side+side,x0+side:x0+side+side]
    return cv2.resize(c,(420,420)) if c.size else None
def job(i):
    season,name,ck,sname,sclub=W[i];y1=int(season[:4]);y2=y1+1;modern=y1>=1992
    qs=[f"{sname} {sclub} {y1}-{str(y2)[2:]}",f"{sname} {sclub} {y2}",f"{sname} {sclub} {y1}"] if modern else [f"{sname} {sclub} footballer",f"{sname} footballer {y1}"]
    seen=set();cands=[]
    for q in qs:
        try:rs=bing_images(q,30)
        except Exception as e:print('q fail',i,q,e);continue
        for r in rs:
            if r['murl'] in seen:continue
            seen.add(r['murl']);cands.append(r)
        time.sleep(.5)
    out=[]
    sur=sname.split()[-1].lower()
    cands=[c for c in cands if sur[:5] in c['t'].lower() or sur[:5] in c['murl'].lower()] or cands
    for c in cands[:28]:
        if len(out)>=6:break
        im=dl(c['murl'])
        if im is None:continue
        f=face_crop(im)
        if f is None:continue
        k=len(out);fn=f'cand/{i:02d}_{k}.jpg';cv2.imwrite(fn,f,[cv2.IMWRITE_JPEG_QUALITY,88])
        out.append(dict(file=fn,t=c['t'],url=c['murl'],src=c['purl']))
    print(i,season,name,len(out),flush=True);return i,out
if __name__=='__main__':
    idx=[int(a) for a in sys.argv[1:]] or range(len(W));res={}
    with cf.ThreadPoolExecutor(4) as ex:
        for i,o in ex.map(job,idx):res[i]=o
    json.dump(res,open('cand/index_%s.json'%('all' if len(sys.argv)<2 else sys.argv[1]),'w'),ensure_ascii=False,indent=1)
