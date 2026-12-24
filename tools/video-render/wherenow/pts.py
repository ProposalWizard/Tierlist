"""Redraw a man's outline from dots: pts.py "<i>=x,y x,y -x,y ..." ["<i>+=..."]  (people.jpg pixels; a minus in front = NOT him).
=  draws him again from scratch, += adds a piece. Do front men first: whoever is drawn takes the pixels from everybody else. lock=0,3 = these are right already. Then refine.py."""
import cv2,json,sys,re,os,shutil,numpy as np,onnxruntime as ort
A=json.load(open('auto.json'));up=cv2.imread('up.png');H,W=up.shape[:2];k=W/1500;E=ort.InferenceSession('m/vision_encoder.onnx');D=ort.InferenceSession('m/prompt_encoder_mask_decoder.onnx');os.makedirs('mask/raw',exist_ok=True)
for i in range(len(A)):
    if not os.path.exists(f'mask/raw/{i}.png'):shutil.copy(f'mask/{i}_all.png',f'mask/raw/{i}.png')
R=[cv2.imread(f'mask/raw/{i}.png',0)>127 for i in range(len(A))];cache={};done=[]
for a in sys.argv[1:]:
    if a[:5]=='lock=':done+=[int(v) for v in a[5:].split(',')];continue      # men who are right already: nobody may take from them
    i,add,q=re.match(r'(\d+)(\+?)=(.*)',a).groups();i=int(i);P=[];L=[]
    for w in q.split():
        n=w[0]=='-';x,y=[float(v)*k for v in w.lstrip('-').split(',')];P.append((x,y));L.append(0 if n else 1)
    P=np.array(P);pos=P[np.array(L)==1];f=A[i]['face'];sp=max(np.ptp(pos[:,0]),np.ptp(pos[:,1]));S=int(min(max(sp*1.25,3.2*f[3]),max(H,W)));cx,cy=(pos.min(0)+pos.max(0))/2;X=int(np.clip(cx-S/2,0,max(W-S,0)));Y=int(np.clip(cy-S/2,0,max(H-S,0)))
    c=up[Y:Y+S,X:X+S];hh,ww=c.shape[:2];c=cv2.copyMakeBorder(c,0,S-hh,0,S-ww,cv2.BORDER_CONSTANT);c=cv2.resize(c[...,::-1],(1024,1024),interpolation=3).astype(np.float32)/255;e=E.run(None,{'pixel_values':((c-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float32)})
    ok=((P-[X,Y]>=0)&(P-[X,Y]<S)).all(1);z=((P[ok]-[X,Y])/S*1024).astype(np.float32)[None,None];r=D.run(None,{'input_points':z,'input_labels':np.array(L,np.int64)[ok][None,None],'input_boxes':np.zeros((1,0,4),np.float32),**{f'image_embeddings.{t}':e[t] for t in range(3)}})
    B=[(cv2.resize(r[1][0,0][g],(S,S),interpolation=3)>0)[:hh,:ww] for g in range(3)];sc=[]
    for g in range(3):
        hit=np.mean([B[g][min(hh-1,int(y-Y)),min(ww-1,int(x-X))]==(l==1) for (x,y),l,o in zip(P,L,ok) if o]);sc.append(hit*2+float(r[0][0,0][g]))
    g=int(np.argmax(sc));b=cv2.morphologyEx(B[g].astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8));_,L2,s2,_=cv2.connectedComponentsWithStats(1-b);b[np.isin(L2,[t for t in range(1,len(s2)) if s2[t,4]<9000 and s2[t,0]>0 and s2[t,1]>0 and s2[t,0]+s2[t,2]<ww and s2[t,1]+s2[t,3]<hh])]=1
    m=np.zeros((H,W),bool);m[Y:Y+hh,X:X+ww]=b>0      # small holes (letters, badges) filled
    for j in done:
        if j!=i:m&=~R[j]
    R[i]=(R[i]|m) if add else m
    for j in range(len(A)):
        if j!=i:R[j]&=~m
    if i not in done:done.append(i)
    print(i,'score',round(sc[g],2),'px',int(m.sum()),flush=True)
for i in range(len(A)):cv2.imwrite(f'mask/raw/{i}.png',R[i]*np.uint8(255))
