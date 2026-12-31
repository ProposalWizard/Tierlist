import cv2,numpy as np,json,os,shutil,glob
g=json.load(open('totx/geo.json'));NW,x0,W,H=g['NW'],g['x0'],g['W'],g['H'];s=W/1500
if not os.path.exists('tot19/up0.png'):shutil.copy('tot19/up.png','tot19/up0.png')
u=cv2.imread('tot19/up0.png').astype(np.float32);e=cv2.resize(cv2.imread('totx/edit/ext.png'),(NW-x0,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)
c=np.zeros((H,NW,3),np.float32);c[:,:W]=u
z=np.zeros_like(c);z[:,x0:]=e
a,b=int(1440*s),W-6                                   # strip right of Son that both pictures have
lo=lambda m:cv2.GaussianBlur(m[:,a:b].mean(1),(1,0),sigmaX=.1,sigmaY=40)
gn=np.clip(lo(c)/np.maximum(lo(z),1),.6,1.5);z=np.clip(z*gn[:,None],0,255)
w=np.clip((np.arange(NW)-(W-110))/100.,0,1)[None,:,None];w=w*w*(3-2*w);c=c*(1-w)+z*w
cv2.imwrite('poch/bg.png',np.clip(c,0,255).astype(np.uint8))
m=cv2.imread('poch/man.png',0).astype(np.float32)/255;p=cv2.imread('poch/up.png').astype(np.float32);k=695*s/(1815)
X,Y=1434*s-37/.6*k,905*s-1119/.6*k;M=np.float32([[k,0,X],[0,k,Y]])
al=cv2.warpAffine(cv2.GaussianBlur(m,(0,0),1.3),M,(NW,H),flags=cv2.INTER_AREA);p=np.clip(p*1.12+4,0,255);q=cv2.warpAffine(p,M,(NW,H),flags=cv2.INTER_CUBIC)
sh=np.zeros((H,NW),np.float32)
for fx,fy,rx in((110,1106,80),(285,1112,52)):cv2.ellipse(sh,(int(fx/.6*k+X),int(fy/.6*k+Y)),(int(rx/.6*k),int(11/.6*k)),0,0,360,1,-1)
c*=1-.55*cv2.GaussianBlur(sh,(0,0),14)[...,None]
c=c*(1-al[...,None])+q*al[...,None];cv2.imwrite('tot19/up.png',np.clip(c,0,255).astype(np.uint8))
hard=(al>.5).astype(np.uint8)*255
for f in glob.glob('tot19/mask/*_*.png'):
    n=os.path.basename(f)
    if n.startswith('11_'):continue
    v=cv2.imread(f,0)
    if v.shape[1]==W:cv2.imwrite(f,np.pad(v,((0,0),(0,NW-W))))
j0=json.load(open('poch/auto.json'))[0];A=json.load(open('tot19/auto.json'))[:11];f=j0['face'];J=np.array(j0['joints'],float);print(J.round(1).tolist(),j0.keys(),A[0].keys())
J[:,0]=J[:,0]*k+X;J[:,1]=J[:,1]*k+Y;n=dict(j0);n['face']=[f[0]*k+X,f[1]*k+Y,f[2]*k,f[3]*k];n['joints']=J.tolist()
if 'box' in n:n['box']=[n['box'][0]*k+X,n['box'][1]*k+Y,n['box'][2]*k+X,n['box'][3]*k+Y]
A.append(n);json.dump(A,open('tot19/auto.json','w'))
yy=np.arange(H)[:,None];hd=hard*((yy<(168/.6*k+Y))).astype(np.uint8)
cv2.imwrite('tot19/mask/11_all.png',hard);cv2.imwrite('tot19/mask/11_head.png',hd)
cv2.imwrite('tot19/mask/11_shoe.png',hard*(yy>(1060/.6*k+Y)).astype(np.uint8))
for t in('skin',):cv2.imwrite(f'tot19/mask/11_{t}.png',hd)
for t in('low','up'):cv2.imwrite(f'tot19/mask/11_{t}.png',hard*0)
cv2.imwrite('a1.jpg',cv2.resize(cv2.imread('tot19/up.png'),(1790,int(H*1790/NW)),interpolation=3));print(k,X,Y)
