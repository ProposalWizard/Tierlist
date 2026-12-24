"""Clean the outlines from people.py: hand leg pieces to the right man, snap edges to the photo, one owner per pixel. Raw copies stay in mask/raw/.
team.json "give": [[from, to, [x0,y0,x1,y1]], ...]  in people.jpg pixels (1500 wide); from -1 = background, "any" = whoever has it"""
import cv2,json,os,numpy as np,shutil,glob
T=json.load(open('team.json'));n=len(json.load(open('auto.json')));up=cv2.imread('up.png');H,W=up.shape[:2];os.makedirs('mask/raw',exist_ok=True)
for i in range(n):
    if not os.path.exists(f'mask/raw/{i}.png'):shutil.copy(f'mask/{i}_all.png',f'mask/raw/{i}.png')
A=[(cv2.imread(f'mask/raw/{i}.png',0)>127).astype(np.uint8) for i in range(n)];k=W/1500
for a,b,q in T.get('give',[]):
    if isinstance(q[0],list):z=np.zeros((H,W),np.uint8);cv2.fillPoly(z,[(np.array(q)*k).astype(int)],1);s=z>0      # a polygon
    else:x0,y0,x1,y1=[int(v*k) for v in q];s=np.s_[y0:y1,x0:x1]
    if a==-1 and b>=0:                                                                   # nobody's pixels in here are his
        t=np.zeros((H,W),np.uint8);t[s]=1
        for j in range(n):t[A[j]>0]=0
        A[b]|=t;continue
    for j in (range(n) if a=='any' else [a]):
        if j<0 or j==b:continue
        t=A[j][s].copy();A[j][s]=0
        if b>=0:A[b][s]|=t
for i in range(n):                                                                       # hair the dots missed: his head piece, where nobody else is
    h=cv2.imread(f'mask/{i}_head.png',0)
    if h is not None:
        z=h>127
        for j in range(n):
            if j!=i:z&=A[j]==0
        A[i][z]=1
g=up.astype(np.float32)/255;r=(17,17);B=lambda z:cv2.boxFilter(z,-1,r);mg=B(g);va=B(g*g)-mg*mg+.0008
best=np.full((H,W),.5,np.float32);lab=np.full((H,W),-1,np.int16)
for i in range(n):
    m=cv2.GaussianBlur(A[i].astype(np.float32),(0,0),5);q=np.zeros((H,W),np.float32)
    for c in range(3):
        a=(B(g[...,c]*m)-mg[...,c]*B(m))/va[...,c]/3;q+=B(a)*g[...,c]+B(B(m)/3-a*mg[...,c])
    q=np.where((m>.02)&(m<.98),q,m);t=q>best;lab[t]=i;best[t]=q[t]
for i in range(n):
    a=(lab==i).astype(np.uint8);a=cv2.medianBlur(a*255,7)>127;_,L,st,_=cv2.connectedComponentsWithStats(a.astype(np.uint8));a=np.isin(L,[t for t in range(1,len(st)) if st[t,4]>500]);cv2.imwrite(f'mask/{i}_all.png',a*np.uint8(255))
rng=np.random.RandomState(3);C=rng.randint(60,255,(n+1,3));C[-1]=0;V=(up*.5+C[lab]*.5).astype(np.uint8);cv2.imwrite('refine.jpg',cv2.resize(V,(1500,int(H*1500/W)),interpolation=3))
