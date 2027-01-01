"""The kit as pictures: every spot of cloth knows where it sits on the shirt at rest, so stripes, crest and sponsor are painted in metres."""
import sys,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
from ras import *
D=__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/');S=(__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')+'work/')
RED=np.array([196,18,38.]);WH=np.array([240,240,240.]);BK=np.array([16,16,20.])
import os;FIRST=not os.path.exists(D+'kit.json')
if FIRST:
    ph=np.array(Image.open(S+'im/d12').convert('RGB')).astype(np.float32)
    def white_on_red(box,ang):
        x0,y0,x1,y1=box;c=ph[y0:y1,x0:x1];a=np.clip((np.minimum(c[...,1],c[...,2])-95)/95,0,1);h,w=a.shape;M=cv2.getRotationMatrix2D((w/2,h/2),ang,1);return cv2.warpAffine(a,M,(w,h),flags=cv2.INTER_CUBIC).clip(0,1)
    def trim(a):
        ys,xs=np.where(a>.4);return a[ys.min()-2:ys.max()+3,xs.min()-2:xs.max()+3]
    word=trim(white_on_red((700,810,1160,960),7.2));_h,_w=word.shape;_p=int(_h*.12);word=np.pad(word,((_p,_p),(0,0)));_y,_x=np.mgrid[0:_h+2*_p,0:_w];word=cv2.remap(word.astype(np.float32),_x.astype(np.float32),(_y-_p*(1-((_x/_w-.5)*2)**2)).astype(np.float32),cv2.INTER_LINEAR);swirl=trim(white_on_red((880,665,1040,815),5));bars=trim(white_on_red((715,525,860,612),4));cr=ph[552:674,1050:1168].copy()
    Y,X=np.mgrid[0:cr.shape[0],0:cr.shape[1]];ca=np.clip((1-np.hypot((X-59)/56,(Y-61)/58))*14,0,1);yel=(cr[...,1]>90);
def put(img,pos,mask,a,cx,cy,w,col=None,rgb=None,flip=1):
    """a decal w metres wide, centred at (cx,cy) on the cloth"""
    h=w*a.shape[0]/a.shape[1];u=((pos[...,0]-cx)*flip/w+.5)*a.shape[1];v=(.5-(pos[...,1]-cy)/h)*a.shape[0];m=cv2.remap(a.astype(np.float32),u.astype(np.float32),v.astype(np.float32),cv2.INTER_LINEAR,borderValue=0)*mask
    c=cv2.remap(rgb.astype(np.float32),u.astype(np.float32),v.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE) if rgb is not None else np.array(col);return img*(1-m[...,None])+c*m[...,None]
def text(t,f,px=300):
    F=ImageFont.truetype(f,px);b=F.getbbox(t);im=Image.new('L',(b[2]-b[0]+20,b[3]-b[1]+20));ImageDraw.Draw(im).text((10-b[0],10-b[1]),t,font=F,fill=255);return np.array(im)/255.
import glob;FT=[f for f in glob.glob('/usr/share/fonts/truetype/**/*.ttf',recursive=True) if 'Bold' in f and 'Sans' in f and 'Oblique' not in f and 'Italic' not in f and 'Mono' not in f];print(FT[:3]);nine=text('9',FT[0])
def atlas(v,t,isl,ext,sz):
    """isl: island of every triangle; ext: for each island (u,v) of every point in metres + (origin,size). returns split mesh + uv + rest position map"""
    n=len(ext);g=int(np.ceil(np.sqrt(n)));V=[];U=[];T=[];src=[];o=0
    for i,(uv,org,size) in enumerate(ext):
        f=t[isl==i];k=np.unique(f);m=np.full(len(v),-1);m[k]=np.arange(len(k));q=(uv[k]-org)/size*.96+.02;q=(q+[i%g,i//g])/g;U.append(q);T.append(m[f]+o);src.append(k);o+=len(k)
    U=np.vstack(U);T=np.vstack(T);src=np.concatenate(src);N=normals(v,t);_,I,B=raster(np.c_[U*sz,np.zeros(len(U))],T,sz,sz);h=I>=0;F=src[T[I]];pos=(v[F]*B[...,None]).sum(2);nor=(N[F]*B[...,None]).sum(2);return src,U,T,pos,nor,h
def grow(img,h,it=10):
    im=img.astype(np.float32).copy();k=h.astype(np.float32)
    for _ in range(it):
        b=cv2.blur(im*k[...,None],(3,3));w=cv2.blur(k,(3,3));n=(k<.5)&(w>1e-3);im[n]=b[n]/w[n][:,None];k[n]=1
    return im
def band(d,c,w,e=.0007):return np.clip((w/2-abs(d-c))/e+.5,0,1)
if __name__=='__main__':
    # shirt
    z=np.load(D+'shirt.npz');v,t=z['v'],z['t'];N=normals(v,t);c=v[t].mean(1);nc=N[t].mean(1);ax=abs(c[:,0]);el=np.array([.2987,1.2503,-.0104]);ar=np.array([.4089,1.0255,.0829])-el;ar/=np.linalg.norm(ar);sh_=np.array([.2201,1.4825,.0128]);ar0=el-sh_;ar0/=np.linalg.norm(ar0)
    slv=(c[:,1]<1.55)&(ax>.205+.10*np.clip((1.36-c[:,1])/.3,-.2,1)*(c[:,1]<1.36))&((c[:,1]>1.10)|(ax>.3));isl=np.where(slv,np.where(c[:,0]>0,2,3),np.where(nc[:,2]>0,0,1))
    def arm(v,s):
        p=v*[s,1,1];d=p-sh_;s0=d@ar0;L0=np.linalg.norm(el-sh_);d1=p-el;s1=d1@ar;low=np.clip((s0-L0+.03)/.06,0,1);S_=np.where(s0<L0,s0,L0+np.maximum(s1,0));ax_=np.where(low[:,None]>.5,ar,ar0);o=np.where(low[:,None]>.5,p-el,p-sh_);out=np.array([1.,0,0])-ax_*ax_[:,:1];out/=np.linalg.norm(out,axis=1,keepdims=True);fw=np.cross(ax_,out);r=o-(o*ax_).sum(1,keepdims=True)*ax_;th=np.arctan2((r*fw).sum(1),(r*out).sum(1));return S_,th,np.linalg.norm(r,axis=1)
    sl={s:arm(v,s) for s in(1,-1)};fa=lambda s:np.c_[sl[s][1]*.055,-sl[s][0]]
    # the back of the sleeve is where it is opened flat
    for i,s in((2,1),(3,-1)):
        th=sl[s][1];w=np.ptp(th[t],axis=1)>np.pi;isl[w&(isl==i)]=4
    sz=3072;ext=[(np.c_[v[:,0],-v[:,1]],[-.36,-1.62],.74),(np.c_[v[:,0],-v[:,1]],[-.36,-1.62],.74),(fa(1),[-.33,-.60],.66),(fa(-1),[-.33,-.60],.66),(np.c_[v[:,2],-v[:,1]],[-.3,-1.62],.74)]
    src,U,T,pos,nor,h=atlas(v,t,isl,ext,sz);img=np.broadcast_to(RED,(sz,sz,3)).astype(np.float32).copy();p=pos;X=p[...,0];yy=p[...,1];s=np.sign(X);a=abs(X);g=sz//3+1;gi=lambda i:(slice(0,sz),slice(0,sz))
    II=np.zeros((sz,sz),int)-1;cell=sz/3;gy,gx=np.mgrid[0:sz,0:sz];II=(gy//cell*3+gx//cell).astype(int);II[~h]=-1
    # three stripes: collar -> shoulder -> down the outside of the sleeve, with a gap for the sleeve badges
    F=pos.reshape(-1,3);P1=F*[1,1,1];sg=np.where(F[:,0]>=0,1,-1);S_,th,r=arm(F*np.c_[sg,np.ones(len(F)),np.ones(len(F))],1);S_=S_.reshape(sz,sz);th=th.reshape(sz,sz);r=r.reshape(sz,sz)
    st=np.zeros((sz,sz));d=np.where((II>=2)&(S_>.15),th*.052,pos[...,2]-.0128);on=np.where(II>=2,((S_<.075)|(S_>.225))&(abs(th)<1.6),(nor[...,1]>.25)&(yy>1.44)&(a>.085))
    for c0 in(-.0245,0,.0245):st=np.maximum(st,band(d,c0,.0165))
    st*=on;img=img*(1-st[...,None])+WH*st[...,None]
    fr=(II==0).astype(np.float32);img=put(img,pos,fr,word,0.,1.205,.235,WH);img=put(img,pos,fr,swirl,0.,1.290,.074,WH);img=put(img,pos,fr,bars,-.083,1.385,.062,WH);img=put(img,pos,fr,ca,.088,1.385,.066,rgb=cr)
    # cuffs and hem
    Lc=np.linalg.norm(el-sh_)+.272
    for o_,col,w in((.004,BK,.005),(.009,WH,.004),(.013,BK,.003)):m=band(S_,Lc-o_,w)*(II>=2);img=img*(1-m[...,None])+col*m[...,None]
    # sleeve badges
    for i,sgn in((2,1),(3,-1)):
        m=(II==i).astype(np.float32);q=np.stack([-th*.052*sgn,-S_,0*th],-1)
        if sgn>0:
            sq=np.zeros((200,200));cv2.rectangle(sq,(20,20),(180,180),1,-1);cv2.rectangle(sq,(60,60),(140,140),0,-1);cv2.line(sq,(70,130),(130,70),1,22);img=put(img,q,m,sq,0,-.112,.046,WH);img=put(img,q,m,text('sumup',FT[0]),0,-.157,.062,WH)
        else:
            pb=np.array(Image.open(S+'im/d4').convert('RGB')).astype(np.float32)[706:832,1108:1224];e=pb[...,0]-pb[...,1];al=cv2.GaussianBlur((e<70).astype(np.float32),(0,0),1.2);YY_,XX_=np.mgrid[0:126,0:116];al*=(np.hypot((XX_-58)/58,(YY_-63)/63)<1);img=put(img,q,m,al,0,-.13,.062,rgb=pb)
    wv=(.965+.035*np.sign(np.sin(pos[...,0]*2200)*np.sin(pos[...,1]*2200)))[...,None];img=grow(np.where(h[...,None],img*wv,0),h);Image.fromarray(img.clip(0,255).astype('uint8')).save(D+'shirt.png');np.savez(D+'shirt_uv.npz',src=src,uv=U,t=T)
    # shorts
    z=np.load(D+'shorts.npz');v,t=z['v'],z['t'];N=normals(v,t);nc=N[t].mean(1);isl=(nc[:,2]<0).astype(int);sz=2048;e_=np.c_[v[:,0],-v[:,1]];src,U,T,pos,nor,h=atlas(v,t,isl,[(e_,[-.3,-1.06],.60),(e_,[-.3,-1.06],.60)],sz);img=np.broadcast_to(WH*1.0,(sz,sz,3)).astype(np.float32).copy();hem=v[:,1].min();F=(pos[...,2]>0)
    front=(np.mgrid[0:sz,0:sz][1]<sz/2).astype(np.float32);img=put(img,pos,front,nine,.115,hem+.115,.055,BK)
    d=pos[...,2]+.018
    for c0 in(-.019,0,.019):m=band(d,c0,.0105)*(abs(nor[...,0])>.55)*(abs(pos[...,0])>.15);img=img*(1-m[...,None])+BK*m[...,None]
    for o_,col,w in((.006,RED,.007),(.0135,BK,.003)):m=band(pos[...,1],hem+o_,w);img=img*(1-m[...,None])+col*m[...,None]
    img=grow(np.where(h[...,None],img,0),h);Image.fromarray(img.clip(0,255).astype('uint8')).save(D+'shorts.png');np.savez(D+'shorts_uv.npz',src=src,uv=U,t=T)
    a=Image.open(D+'shirt.png').resize((1100,1100));w=Image.new('RGB',(1650,1100));w.paste(a,(0,0));w.paste(Image.open(D+'shorts.png').resize((550,550)),(1100,0));w.save(S+'kit.jpg',quality=90)
