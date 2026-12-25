import json,os,cv2,hashlib,sys,numpy as np
from choose import CH
from pick import faces,B,C,get
O=B+"/photos"; os.makedirs(O,exist_ok=True); P={}
pf=B+"/photos.json"
if os.path.exists(pf): P=json.load(open(pf))
for s,(q,i,t,f) in CH.items():
    if sys.argv[1:] and s not in sys.argv[1:]: continue
    if i is None:
        x=json.load(open("/tmp/claude-0/s/650697823598/wn_search/che3/items.json"))[16]
    else: x=json.load(open(f"{B}/search/{q}.json"))[i]
    os.makedirs(f"{C}/{q}",exist_ok=True); _,_,fn=get((q,i,x['imageUrl'])); im=cv2.imread(fn)
    if im is None: print("BAD",s); continue
    if im.shape[1]>2600: k=2600/im.shape[1]; im=cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    cv2.imwrite(f"{O}/{s}.png",im); F=faces(im); med=np.median(sorted([a[2] for a in F])[-11:]); F=sorted([a for a in F if a[2]>0.55*med and a[4]>.6])
    P[s]=dict(title=t,fmt=f,size=[im.shape[1],im.shape[0]],url=x['imageUrl'],page=x.get('contentUrl'),ptitle=x.get('title'),faces=[[round(v) for v in a[:4]] for a in F])
    v=im.copy(); T=max(1,im.shape[1]//700)
    for n,a in enumerate(F): x0,y0,w,h=map(int,a[:4]); cv2.rectangle(v,(x0,y0),(x0+w,y0+h),(0,255,255),T); cv2.putText(v,str(n),(x0+w//4,y0-6*T),0,im.shape[1]/1300,(0,0,0),T*4); cv2.putText(v,str(n),(x0+w//4,y0-6*T),0,im.shape[1]/1300,(0,255,255),T*2)
    cv2.imwrite(f"{O}/{s}_n.jpg",cv2.resize(v,(1000,int(1000*v.shape[0]/v.shape[1])),interpolation=cv2.INTER_AREA)); print(s,im.shape[1],len(F),end=' | ')
json.dump(P,open(pf,"w"),indent=1)
