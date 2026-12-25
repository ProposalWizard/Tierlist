# numbered copy of each master: a big number on every man's chest, sent as image 2 so a kit cannot land on the wrong man
import cv2,json,sys,os
os.makedirs('up',exist_ok=True)
F=json.load(open('master/faces.json'))
for k in sys.argv[1:] or [k for k in F if F[k]]:
    m=cv2.imread(f'master/{k}.png');s=1536/m.shape[1];im=cv2.resize(m,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);n=0
    skip={'barca15':[9],'arsenal04':[1]}.get(k,[])
    for i,b in enumerate(F[k]['faces']):
        if not b or i in skip: continue
        n+=1;x,y,w,h=[v*s for v in b];c=(int(x+w/2),int(y+h*1.62));r=int(max(20,h*.36))
        cv2.circle(im,c,r,(255,255,255),-1,cv2.LINE_AA);cv2.circle(im,c,r,(0,0,0),3,cv2.LINE_AA);t=str(i);f=r/17
        (a,b2),_=cv2.getTextSize(t,0,f,3);cv2.putText(im,t,(c[0]-a//2,c[1]+b2//2),0,f,(0,0,0),max(3,int(r/7)),cv2.LINE_AA)
    cv2.imwrite(f'up/g_{k}.jpg',im,[1,88]);print(k,n,end=' ')
