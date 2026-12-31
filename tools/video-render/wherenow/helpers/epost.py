"""epost.py : hand corrections on one edit, all numbers in people.jpg pixels.  e=E('av25','digne'); e.rub(...); e.save()
rub = paint a wrong badge out with the cloth above and below; stamp = real badge from the shirt photo; white = a white logo from the shirt photo; wipe = numbers off plain shorts; blue = lift a too dark blue"""
import cv2,numpy as np,json,os,shutil,subprocess
class E:
    def __init__(s,T,n,src=None):
        s.T,s.n=T,n;os.makedirs(T+'/edit0',exist_ok=True);f=f'{T}/edit0/{n}.png'
        if not os.path.exists(f):shutil.copy(f'{T}/edit/{n}.png',f)
        s.a=cv2.imread(f);k=cv2.imread(T+'/up.png').shape[1]/1500;x0,y0,x1,y1=json.load(open(T+'/crops.json'))[n];s.sx=k*s.a.shape[1]/(x1-x0);s.sy=k*s.a.shape[0]/(y1-y0);s.x0,s.y0=x0/k,y0/k
    def F(s,x,y):return (x-s.x0)*s.sx,(y-s.y0)*s.sy
    def save(s):cv2.imwrite(f'{s.T}/edit/{s.n}.png',s.a)
    def poly(s,q):m=np.zeros(s.a.shape[:2],np.uint8);cv2.fillPoly(m,[np.array([s.F(*p) for p in q],np.int32)],1);return m
    def rub(s,x0,y0,x1,y1,sh=0):
        a=s.a;X0,Y0=map(int,s.F(x0,y0));X1,Y1=map(int,s.F(x1,y1));b=a.astype(np.float32);n=Y1-Y0;xs=np.arange(X0,X1,dtype=np.float32);r_=np.arange(a.shape[1]);t=b[Y0-4:Y0].mean(0);u=b[Y1:Y1+4].mean(0);o=b.copy()
        for r in range(n):
            f=r/n;A,B=[np.stack([np.interp(xs+d*s.sx,r_,z[:,c]) for c in range(3)],1) for z,d in((t,-sh*f),(u,sh*(1-f)))];o[Y0+r,X0:X1]=A*(1-f)+B*f
        m=np.zeros(a.shape[:2],np.float32);m[Y0:Y1,X0+2:X1-2]=1;m=cv2.GaussianBlur(m,(0,0),1.5)[...,None];a[:]=np.clip(b*(1-m)+o*m+np.random.default_rng(1).normal(0,1.2,a.shape[:2]+(1,))*m,0,255)
    def stamp(s,kit,q,cx,cy,w,ang=0,gain=1,white=False):
        K=cv2.imread(kit);q=np.array(q,np.float32);S=4;c0=(q.min(0)+q.max(0))/2;z=w*s.sx*S/(q[:,0].max()-q[:,0].min());H,W=s.a.shape[:2];X,Y=s.F(cx,cy);M=cv2.getRotationMatrix2D((float(c0[0]),float(c0[1])),ang,float(z));M[:,2]+=[X*S-c0[0],Y*S-c0[1]]
        m=np.zeros(K.shape[:2],np.uint8);cv2.fillPoly(m,[np.int32(q)],255);m=m.astype(np.float32)
        if white:m*=np.clip((K.min(2)-95.)/80,0,1)
        c=cv2.resize(cv2.warpAffine(K,M,(W*S,H*S),flags=cv2.INTER_AREA if z<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),(W,H),interpolation=cv2.INTER_AREA);m=cv2.resize(cv2.warpAffine(m,M,(W*S,H*S)),(W,H),interpolation=cv2.INTER_AREA)[...,None]/255
        if white:c=np.full_like(c,white)
        s.a[:]=np.clip(s.a*(1-m)+c*gain*m,0,255)
    def wipe(s,q,sat=130):
        h=cv2.cvtColor(s.a,cv2.COLOR_BGR2HSV);m=s.poly(q)&(h[...,1]<sat).astype(np.uint8);m=cv2.dilate(m,np.ones((9,9)))&cv2.dilate(s.poly(q),np.ones((5,5)));s.a[:]=cv2.inpaint(s.a,m,9,cv2.INPAINT_TELEA)
    def paint(s,q,c,like=None):
        m=cv2.GaussianBlur(s.poly(q).astype(np.float32),(0,0),1.3)[...,None];s.a[:]=np.clip(s.a*(1-m)+(np.array(c,np.float32)+np.random.default_rng(2).normal(0,1.5,s.a.shape[:2]+(1,)))*m,0,255)
    def blue(s,hue,v,top):
        cv2.imwrite('/tmp/_b.png',s.a);subprocess.run(['python3','blue.py','/tmp/_b.png','/tmp/_b2.png',str(hue),str(v),str(int(s.F(0,top)[1]))],check=True);s.a=cv2.imread('/tmp/_b2.png')
