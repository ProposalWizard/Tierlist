import sys,numpy as np
from ras import *
from PIL import Image
D=__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')
def render(items,yaw=0,c=(0,1.1,0),sc=520,w=520,h=900,pitch=0):
    a=np.radians(yaw);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]);Zb=np.full((h,w),-1e17);im=np.full((h,w,3),45.)
    for v,f,col in items:
        y=(v-np.array(c))@R.T;X=np.stack([y[:,0]*sc+w/2,h/2-y[:,1]*sc,y[:,2]],1);Z,I,B=raster(X,f,w,h);N=normals(v,f)@R.T;n=(N[f[I]]*B[...,None]).sum(2);n/=np.maximum(np.linalg.norm(n,axis=2,keepdims=True),1e-9);l=np.clip(.25+.8*(n@np.array([-.4,.5,.77])),.08,1.1);m=(I>=0)&(Z>Zb);im[m]=(np.array(col)*l[...,None])[m];Zb=np.where(m,Z,Zb)
    return im.clip(0,255).astype('uint8')
if __name__=='__main__':
    b=np.load(D+'body.npz',allow_pickle=True);s=np.load(D+'shirt.npz');p=np.load(D+'shorts.npz');it=[(b['P'],b['F'],(150,100,75)),(s['v'],s['t'],(215,40,50)),(p['v'],p['t'],(235,235,235))]
    Image.fromarray(np.hstack([render(it,y) for y in(0,40,90,180)])).save(sys.argv[1],quality=90)
