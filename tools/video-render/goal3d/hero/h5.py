import sys;S=(__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')+'work/');sys.path.insert(0,S)
from h4 import *
import cv2
import os,pickle
import json
SK=json.load(open(S+'skin.json')) if os.path.exists(S+'skin.json') else dict(front='d4',side='d6',flip=False)   # flip: the side photo shows his right cheek
def pr(f):   # one photo laid on the head; kept, it takes a minute
    q=S+'pr_'+f+'.pkl'
    if not os.path.exists(q):pickle.dump(project(f,None)[:2],open(q,'wb'),-1)
    return pickle.load(open(q,'rb'))
(a,wa),(b,wb)=pr(SK['front']),pr(SK['side'])
if 'lips' in SK:lc_,lw_=pr(SK['lips'])
if SK['flip']:b,wb=b[:,::-1].copy(),wb[:,::-1].copy()
Y,XX=np.mgrid[0:sz,0:sz]/sz*1000
# keep d6 on his left cheek, side and hair; leave out the scarf and the shiny front
xb=XX;wb=wb*np.clip((xb-520)/45,0,1)*(Y<640);wb*=np.clip((905-xb)/30,0,1);neck=np.interp(xb,[500,700,850,1000],[640,640,560,500]);wb*=(Y<neck+0)
wa=wa*(Y<740)*np.clip((790-XX)/30,0,1)
if SK.get('neck'):  # cut lines and colours that are not skin (shirt, sky) for this photo pair
    wb*=(Y<np.interp(XX,*SK['neck']));wa*=np.where(Y>640,np.clip((590-XX)/30,0,1),1)
    for c_,w_ in((a,wa),(b,wb)):bad=((c_[...,2]>c_[...,0]*1.02)&(Y>300)|(c_[...,0]>95)&(c_[...,0]>2.15*c_[...,1]))&(w_>0)&((abs(XX-500)>120)|(Y>600));w_*=cv2.dilate(bad.astype(np.uint8),np.ones((15,15)))==0
f=lambda q:cv2.GaussianBlur(q,(0,0),1.)
def spec(c,w,k=1.):
    """wet shine: brighter than its surroundings and with less colour -> painted over"""
    L=c.mean(2);sat=(c.max(2)-c.min(2))/(c.max(2)+1);v=(w>.02).astype(np.float32);bl=cv2.GaussianBlur(L*v,(0,0),38)/np.maximum(cv2.GaussianBlur(v,(0,0),38),1e-3);mk=((L>bl*(.13*k+1))&(sat<.62)|(L>205))&(v>0);mk=cv2.morphologyEx(mk.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8));return cv2.dilate(mk,np.ones((11,11),np.uint8)).astype(bool),bl
skin=(Y>172)&(Y<640);lips=(abs(XX-500)<62)&(Y>505)&(Y<590);eyes=(abs(abs(XX-500)-52)<45)&(Y>325)&(Y<385)
sa,_=spec(a,wa)
if SK.get('even'):sa=sa&False
sb,_=spec(b,wb,1.25);brow=(abs(abs(XX-500)-52)<50)&(Y>290)&(Y<335);wa2=wa*~(sa&skin&~lips&~eyes&~brow&(abs(XX-500)<128)&(Y>190));wb2=wb*~(sb&(XX<640)&(Y>180)&(Y<480)&(XX<560+ (Y-180)*.25)&~eyes)
# same colour for both: compare where both see plain skin
ov=(wa2>.25)&(wb2>.25)&skin&(Y>380)&(Y<500)&(XX>560);ma,mb=a[ov].mean(0),b[ov].mean(0);print('skin',ma,mb);tone=(ma*.45+mb*.55)
if 'tone' in SK:
    tone=np.array(SK['tone'],np.float32);q=(abs(abs(XX-500)-38)<12)&(Y>395)&(Y<470)&(wa2>.1);ma=np.median(a[q],0);q=(XX>536)&(XX<556)&(Y>395)&(Y<480)&(wb2>.05);mb=np.median(b[q],0);print('front',ma,'side',mb)
a*=tone/ma;b*=tone/mb
bm=b[:,::-1];wm=wb2[:,::-1];am=a[:,::-1];wam=wa2[:,::-1]
ce=np.clip((95-abs(XX-500))/45,0,1);ce=np.maximum(ce,np.clip((105-abs(XX-500))/30,0,1)*(Y>440)*(Y<700))
if 'mid' in SK:k0,k1=SK['mid'];ce=np.clip((k1-abs(XX-500))/(k1-k0),0,1)
W=[(a,wa2*(.04+ce)),(b,wb2*(1.02-ce)),(bm,wm*(1.02-ce)),(am,wam*(.004+.05*ce*(~eyes)))]
if 'lips' in SK:
    le=((XX-500)/50)**2+((Y-547)/38)**2<1;r_=(abs(XX-500)<56)&(Y>585)&(Y<620);lk=np.median(a[r_],0)/np.median(lc_[r_],0);print('lips',lk);W.append((lc_*lk.mean(),lw_*le*9))
# blend in bands: big shapes softly, fine detail sharply
def pyr(im,n):
    G=[im]
    for _ in range(n):G.append(cv2.pyrDown(G[-1]))
    return G
n=6;tot=sum(w for _,w in W);known=tot>.004;bst=np.argmax(np.stack([w for _,w in W]),0);acc=None
def fill(c,k):
    c=c*k[...,None];P=[(c.astype(np.float32),k.astype(np.float32))]
    while P[-1][0].shape[0]>4:P.append((cv2.pyrDown(P[-1][0]),cv2.pyrDown(P[-1][1])))
    o=P[-1][0]/np.maximum(P[-1][1],1e-4)[...,None]
    for c2,k2 in P[-2::-1]:
        o=cv2.pyrUp(o,dstsize=(c2.shape[1],c2.shape[0]));q=np.clip(k2*1.0,0,1)[...,None];o=np.where(q>1e-3,c2/np.maximum(q,1e-3)*q+o*(1-q),o)
    return o
layers=[]
for i,(c,w) in enumerate(W):layers.append(fill(c,w>.02))
num=0;den=0
L=[]
for i,c in enumerate(layers):
    m1=(bst==i)&known;L.append((pyr(c.astype(np.float32),n),pyr(m1.astype(np.float32),n)))
out=None
for lv in range(n,-1,-1):
    nu=0;de=0
    for Gp,M in L:
        d=Gp[lv] if lv==n else Gp[lv]-cv2.pyrUp(Gp[lv+1],dstsize=(Gp[lv].shape[1],Gp[lv].shape[0]));nu=nu+d*M[lv][...,None];de=de+M[lv][...,None]
    d=nu/np.maximum(de,1e-3)*np.clip(de*4,0,1);out=d if out is None else cv2.pyrUp(out,dstsize=(d.shape[1],d.shape[0]))+d
out=fill(out,known)
# even out the light: big soft differences pulled most of the way to one tone
Lm=out.mean(2);hair=(Y<165)|((XX-500).__abs__()>130)&(Y<340);v=(skin&~hair&(Lm>60)&known).astype(np.float32);bl=cv2.GaussianBlur(Lm*v,(0,0),90)/np.maximum(cv2.GaussianBlur(v,(0,0),90),.02);g=np.clip((tone.mean()/np.maximum(bl,30)),.75,1.35)**.7;g=np.where(cv2.GaussianBlur(v,(0,0),90)>.03,g,1);g=cv2.GaussianBlur(g.astype(np.float32),(0,0),40);out=out*g[...,None]
np.save(S+'tex.npy',out.clip(0,255).astype(np.uint8));np.save(S+'tone.npy',tone);Image.fromarray(out.clip(0,255).astype('uint8')).save(S+'tex.png');Image.fromarray(out.clip(0,255).astype('uint8')).resize((1100,1100)).save(S+'tex.jpg')
def shot(tx,yaws=(0,-35,35,-80,80),name='hd.jpg',w=420,h=560,sc=1900):
    O=[];EV=np.isin(nm[G[:,0]],['eyes']);E=G[EV]
    for a0 in yaws:
        a_=np.radians(a0);R=np.array([[np.cos(a_),0,np.sin(a_)],[0,1,0],[-np.sin(a_),0,np.cos(a_)]]);Yy=(PH-[0,1.71,.05])@R.T;X2=np.stack([Yy[:,0]*sc+w/2,h/2-Yy[:,1]*sc,Yy[:,2]],1);Ye=(Q-[0,1.71,.05])@R.T;Xe=np.stack([Ye[:,0]*sc+w/2,h/2-Ye[:,1]*sc,Ye[:,2]],1);Zz,I3,B3=raster(X2,FH,w,h);Ze,I4,B4=raster(Xe,E,w,h);T3=FH[I3];u3=(UH[T3]*B3[...,None]).sum(2);n3=(NH[T3]*B3[...,None]).sum(2)@R.T
        c=cv2.remap(tx.astype(np.float32),(u3[...,0]%1*sz).astype(np.float32),(u3[...,1]*sz).astype(np.float32),cv2.INTER_LINEAR);l=np.clip(.45+.6*n3@np.array([-.3,.45,.84]),.2,1.1)[...,None];im=np.where((I3>=0)[...,None],c*l,35);e=(I4>=0)&(Ze>Zz);im[e]=225;O.append(im)
    Image.fromarray(np.hstack(O).clip(0,255).astype('uint8')).save(S+name,quality=92)
if __name__=='__main__':shot(out)
