"""Mainoo's kit in the 2024 FA Cup final, painted in metres on the cloth. Decals are cut from match photos of that shirt."""
from paint import *
import json
from scipy.spatial import cKDTree
from scipy.ndimage import rotate
KIT=json.load(open(D+'kit.json'));HEM=KIT['sleeve'];RED=np.array([204,20,36.]);BASE=np.array([222,34,44.]);BK=np.array([17,18,25.]);GOLD=np.array([236,178,58.])
I=lambda n:np.array(Image.open(S+'im/'+n).convert('RGB')).astype(np.float32)
def whites(im,box,ang=0,lo=70,hi=165,blur=1.1):
    x0,y0,x1,y1=box;c=cv2.GaussianBlur(im[y0:y1,x0:x1],(0,0),blur);a=np.clip((np.minimum(c[...,1],c[...,2])-lo)/(hi-lo),0,1)
    if ang:h,w=a.shape;a=cv2.warpAffine(a,cv2.getRotationMatrix2D((w/2,h/2),ang,1),(w,h),flags=cv2.INTER_CUBIC).clip(0,1)
    ys,xs=np.where(a>.5);return np.pad(a[max(0,ys.min()-2):ys.max()+3,max(0,xs.min()-2):xs.max()+3],2)
def lines(txts,f,px=90,gap=1.16):
    R=[text(t,f,px) for t in txts];h=int(px*gap);w=max(r.shape[1] for r in R);o=np.zeros((h*len(R)+30,w))
    for i,r in enumerate(R):r=r[:h+20];x=(w-r.shape[1])//2;o[i*h:i*h+r.shape[0],x:x+r.shape[1]]=np.maximum(o[i*h:i*h+r.shape[0],x:x+r.shape[1]],r)
    return o
def webs(sz,n,seed,lw=2):
    """the shirt's fine criss-cross lines"""
    r=np.random.default_rng(seed);o=np.zeros((sz,sz),np.float32)
    for _ in range(n):
        c=r.uniform(0,sz,2);a=r.uniform(0,np.pi);l=r.uniform(.03,.10)*sz;d=np.array([np.cos(a),np.sin(a)])*l;v_=float(r.choice([1,.7,-.6]));cv2.line(o,tuple((c-d).astype(int).tolist()),tuple((c+d).astype(int).tolist()),v_,lw,cv2.LINE_AA)
    return cv2.GaussianBlur(o,(0,0),.9)
if __name__=='__main__':
    a15,a11=I('a15.png'),I('a11.jpg');word=whites(a15,(1018,700,1418,850));bars=whites(a15,(1032,578,1124,636));cr=cv2.GaussianBlur(a15[560:661,1305:1421],(0,0),.7);Yc,Xc=np.mgrid[0:cr.shape[0],0:cr.shape[1]];ca=np.clip((1-np.hypot((Xc-59)/56,(Yc-50)/49))*14,0,1);cr=cr*np.array([1.,.93,.8])
    b_=a11[636:816,566:700];bd=cv2.warpAffine(b_,cv2.getRotationMatrix2D((67,90),-17,1),(134,180),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);bx=bd[14:166,28:106];ba=np.zeros(bx.shape[:2],np.float32);cv2.rectangle(ba,(3,3),(ba.shape[1]-4,ba.shape[0]-4),1,-1);ba=cv2.GaussianBlur(ba,(0,0),1.)
    Image.fromarray(np.hstack([np.pad((word*255).astype('uint8'),((0,200-word.shape[0]),(0,0))),np.pad((bars*255).astype('uint8'),((0,200-bars.shape[0]),(0,0)))])).save(S+'dec1.png');q=np.zeros((200,260,3),np.uint8);q[:cr.shape[0],:cr.shape[1]]=(cr*ca[...,None]).clip(0,255);q[:bx.shape[0],130:130+bx.shape[1]]=(bx*ba[...,None]).clip(0,255);Image.fromarray(q).save(S+'dec2.png')
    z=np.load(D+'shirt.npz');v,t=z['v'],z['t'];N=normals(v,t);c=v[t].mean(1);nc=N[t].mean(1);ax=abs(c[:,0]);el=np.array([.2987,1.2503,-.0104]);ar=np.array([.4089,1.0255,.0829])-el;ar/=np.linalg.norm(ar);sh_=np.array([.2201,1.4825,.0128]);ar0=el-sh_;ar0/=np.linalg.norm(ar0);L0=np.linalg.norm(el-sh_)
    slv=(c[:,1]<1.55)&(ax>.205+.10*np.clip((1.36-c[:,1])/.3,-.2,1)*(c[:,1]<1.36))&((c[:,1]>1.10)|(ax>.3));isl=np.where(slv,np.where(c[:,0]>0,2,3),np.where(nc[:,2]>0,0,1))
    def arm(v,s):
        p=v*[s,1,1];s0=(p-sh_)@ar0;s1=(p-el)@ar;low=np.clip((s0-L0+.03)/.06,0,1);S_=np.where(s0<L0,s0,L0+np.maximum(s1,0));A=np.where(low[:,None]>.5,ar,ar0);o=np.where(low[:,None]>.5,p-el,p-sh_);out=np.array([1.,0,0])-A*A[:,:1];out/=np.linalg.norm(out,axis=1,keepdims=True);fw=np.cross(A,out);r=o-(o*A).sum(1,keepdims=True)*A;return S_,np.arctan2((r*fw).sum(1),(r*out).sum(1))
    sl={s:arm(v,s) for s in(1,-1)};fa=lambda s:np.c_[sl[s][1]*.055,-sl[s][0]]
    for i,s in((2,1),(3,-1)):w=np.ptp(sl[s][1][t],axis=1)>np.pi;isl[w&(isl==i)]=4
    sz=3072;flat=np.c_[v[:,0],-v[:,1]];src,U,T,pos,nor,h=atlas(v,t,isl,[(flat,[-.36,-1.62],.74),(flat,[-.36,-1.62],.74),(fa(1),[-.33,-.60],.66),(fa(-1),[-.33,-.60],.66),(np.c_[v[:,2],-v[:,1]],[-.3,-1.62],.74)],sz)
    gy,gx=np.mgrid[0:sz,0:sz];II=(gy//(sz/3)*3+gx//(sz/3)).astype(int);II[~h]=-1;yy=pos[...,1];a=abs(pos[...,0]);F=pos.reshape(-1,3);S_,th=arm(F*np.c_[np.where(F[:,0]>=0,1,-1),np.ones(len(F)),np.ones(len(F))],1);S_=S_.reshape(sz,sz);th=th.reshape(sz,sz);isA=(II==2)|(II==3)|((II==4)&(a>.24)&(yy<1.5))
    img=np.broadcast_to(RED,(sz,sz,3)).astype(np.float32).copy();wb=webs(sz,1900,3);img=img*(1+.16*np.clip(-wb,0,1)[...,None]*-1)+np.clip(wb,0,1)[...,None]*np.array([30,16,18.])
    def lay(m,col):
        global img
        img=img*(1-m[...,None])+np.array(col)*m[...,None]
    # black stripes along the shoulder, black sides
    st=np.zeros((sz,sz));d=np.where(isA&(S_>.10),th*.052,pos[...,2]-.0128);on=np.where(isA,(S_<.052)&(abs(th)<1.6),(nor[...,1]>.25)&(yy>1.44)&(a>.085))
    for c0 in(-.0245,0,.0245):st=np.maximum(st,band(d,c0,.0155))
    lay(st*on,BK)
    wd=np.interp(yy,[.88,1.0,1.2,1.33,1.345],[.078,.070,.052,.022,0]);lay(np.clip((wd/2-abs(pos[...,2]+.004))/.001+.5,0,1)*(~isA)*(abs(nor[...,0])>.45)*(yy<1.345)*h,BK)
    # front
    fr=(II==0).astype(np.float32);img=put(img,pos,fr,word,.002,1.232,.262,WH);img=put(img,pos,fr,bars,-.094,1.362,.060,WH);img=put(img,pos,fr,ca,.100,1.362,.076,rgb=cr)
    img=put(img,pos,fr,lines(['FA CUP FINAL','MANCHESTER UNITED','V','MANCHESTER CITY','25 MAY 2024','WEMBLEY STADIUM'],FT[0]),.003,1.352,.084,GOLD)
    # back: name and number
    bk=(II==1).astype(np.float32);img=put(img,pos,bk,text('MAINOO',FT[0]),0,1.405,.245,WH,flip=-1);img=put(img,pos,bk,text('37',FT[0]),0,1.235,.235,WH,flip=-1)
    # collar: thin white, thin red, wide black
    bv=v[z['b']];bv=bv[(bv[:,1]>1.44)&(np.hypot(bv[:,0],bv[:,2])<.17)];nr=(yy>1.40)&(a<.17)&h;e=np.full((sz,sz),9.,np.float32);from scipy.interpolate import splprep,splev
    o=np.argsort(np.arctan2(bv[:,0],bv[:,2]));q=bv[o];q=np.vstack([q,q[:1]]);u=np.linspace(0,len(q)-1,3000);q=np.stack([np.interp(u,np.arange(len(q)),q[:,k]) for k in range(3)],1);e[nr]=cKDTree(q).query(pos[nr])[0]
    ed=lambda a0,b0:np.clip((e-a0)/.0006+.5,0,1)*np.clip((b0-e)/.0006+.5,0,1);lay(ed(-1,.0265),BK);lay(ed(.0,.0034),WH);lay(ed(.0034,.0062),RED*.95)
    # the red base layer below the short sleeve, and the sleeve's edge
    lo=isA&(S_>HEM);lay(np.clip((S_-HEM)/.0008,0,1)*lo,BASE);lay(band(S_,HEM+.0015,.004)*isA,RED*.45);lay(band(S_,HEM-.014,.0012)*isA,RED*.72);rib=np.sin(th*260)*.02;img*=(1+(rib*lo))[...,None]
    # sleeve badges
    for i,sgn in((2,1),(3,-1)):
        m=(II==i).astype(np.float32);q=np.stack([-th*.052*sgn,-S_,0*th],-1)
        if sgn>0:img=put(img,q,m,text('DXC',FT[0]),0,-.108,.070,WH);img=put(img,q,m,text('TECHNOLOGY',FT[0]),0,-.138,.066,WH)
        else:img=put(img,q,m,ba,0,-.118,.052,rgb=bx)
    wv=(.97+.03*np.sign(np.sin(pos[...,0]*2200)*np.sin(pos[...,1]*2200)))[...,None];img=grow(np.where(h[...,None],img*wv,0),h);Image.fromarray(img.clip(0,255).astype('uint8')).save(D+'shirt.png');np.savez(D+'shirt_uv.npz',src=src,uv=U,t=T)
    # shorts: black, three red stripes, 37 and the three bars on his left leg, crest on the right
    z=np.load(D+'shorts.npz');v,t=z['v'],z['t'];N=normals(v,t);nc=N[t].mean(1);isl=(nc[:,2]<0).astype(int);sz=2048;e_=np.c_[v[:,0],-v[:,1]];src,U,T,pos,nor,h=atlas(v,t,isl,[(e_,[-.3,-1.06],.60),(e_,[-.3,-1.06],.60)],sz);img=np.broadcast_to(np.array([21,22,29.]),(sz,sz,3)).astype(np.float32).copy();hem=v[:,1].min();front=(np.mgrid[0:sz,0:sz][1]<sz/2).astype(np.float32)
    img=put(img,pos,front,text('37',FT[0]),.112,hem+.128,.085,WH);img=put(img,pos,front,bars,.118,hem+.060,.042,WH);img=put(img,pos,front,ca,-.115,hem+.110,.058,rgb=cr)
    for c0 in(-.019,0,.019):m=band(pos[...,2]+.018,c0,.0105)*(abs(nor[...,0])>.55)*(abs(pos[...,0])>.15);img=img*(1-m[...,None])+RED*m[...,None]
    img=grow(np.where(h[...,None],img,0),h);Image.fromarray(img.clip(0,255).astype('uint8')).save(D+'shorts.png');np.savez(D+'shorts_uv.npz',src=src,uv=U,t=T)
    a=Image.open(D+'shirt.png').resize((1500,1500));w=Image.new('RGB',(2100,1500));w.paste(a,(0,0));w.paste(Image.open(D+'shorts.png').resize((600,600)),(1500,0));w.paste(Image.open(S+'dec1.png').convert('RGB'),(1500,650));w.paste(Image.open(S+'dec2.png'),(1500,900));w.save(S+'kit.jpg',quality=90)
