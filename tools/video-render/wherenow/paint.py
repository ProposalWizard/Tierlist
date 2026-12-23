"""Repaint each player's kit. Reads up.png + mask/, writes full/<k>.png (kit, no badge) and full/<k>_b.png (with badge)."""
import cv2,numpy as np,os,sys
U=4;im=cv2.imread('up.png').astype(np.float32);H,W=im.shape[:2];Y,X=np.mgrid[0:H,0:W].astype(np.float32)/U
os.makedirs('full',exist_ok=True);C=lambda h:np.array([int(h[i:i+2],16) for i in(4,2,0)],np.float32)
M=lambda n:(cv2.imread(f'mask/{n}.png',0).astype(np.float32)/255) if os.path.exists(f'mask/{n}.png') else np.zeros((H,W),np.float32)
hsv=cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2HSV);h,s,v=[hsv[...,i].astype(int) for i in range(3)]
def shade(m,kind):
    """light and shadow of the cloth with every printed logo removed, 1.0 = middle"""
    ys,xs=np.where(m>.5);a,b,c,d=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    a=max(0,a-40);c=max(0,c-40);b+=40;d+=40
    lum=im[a:b,c:d].max(2);mm=m[a:b,c:d]>.5
    if kind=='white':bad=(im[a:b,c:d].min(2)<.62*cv2.GaussianBlur(im[a:b,c:d].min(2),(0,0),22))|(s[a:b,c:d]>95)
    elif kind=='green':bad=(v[a:b,c:d]<.62*cv2.GaussianBlur(lum,(0,0),16))|(s[a:b,c:d]<90)
    else:bad=(s[a:b,c:d]<150)&(v[a:b,c:d]>70)|(im[a:b,c:d][...,2]>95)
    bad=cv2.dilate((bad&mm).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)))
    bad|=cv2.dilate((~mm).astype(np.uint8),np.ones((7,7),np.uint8))
    # normalised blur fills the holes smoothly from the cloth around them
    g=(1-bad).astype(np.float32);f=np.zeros_like(lum);w=np.zeros_like(lum)
    for sg in(4,9,18,40):
        n=cv2.GaussianBlur(lum*g,(0,0),sg);q=cv2.GaussianBlur(g,(0,0),sg);k=(q>.12)&(w==0);f[k]=(n/np.maximum(q,1e-4))[k];w[k]=1
    f[w==0]=np.median(lum[mm]);soft=cv2.GaussianBlur(bad.astype(np.float32),(0,0),3)
    L=lum*(1-soft)+f*soft;L/=np.median(L[mm]);o=np.ones((H,W),np.float32);o[a:b,c:d]=L;return o
def cloth(col,sh):
    """col HxWx3 BGR 0-255; white keeps soft greys, black gets a sheen"""
    lum=col.max(2)/255;g=np.where(lum>.85,np.where(col.min(2)>200,.50,.72),.85)[...,None]
    t=np.clip(sh,.25,2.2)[...,None]**g
    base=col*np.where(col.min(2)[...,None]>200,.90,.93)
    out=base*t
    dark=(lum<.3)[...,None];out=np.where(dark,col+ (np.clip(sh,.3,2.2)[...,None]-.55)*26,out)
    hi=np.clip(out-255,0,None).sum(2,keepdims=True)*.25
    return np.clip(out+hi,0,255)
def flat(c):return np.broadcast_to(C(c),(H,W,3)).copy()
def uv(q):
    """shirt coordinates: u 0..1 across, w 0..1 down, from four corners of the chest"""
    A=cv2.getPerspectiveTransform(np.float32(q),np.float32([[0,0],[1,0],[1,1],[0,1]]))
    d=A[2,0]*X+A[2,1]*Y+A[2,2];return (A[0,0]*X+A[0,1]*Y+A[0,2])/d,(A[1,0]*X+A[1,1]*Y+A[1,2])/d
def step(x,a,b,e=.008):return np.clip((x-a)/e+.5,0,1)*np.clip((b-x)/e+.5,0,1)
def mix(col,c,a):return col*(1-a[...,None])+C(c)*a[...,None]
Q={'flu':[(412,186),(494,186),(484,322),(418,322)],'ars':[(672,178),(744,178),(750,328),(674,328)],'fen':[(238,268),(324,262),(326,350),(236,350)],
   'cry':[(480,245),(566,245),(568,338),(486,346)],'fla':[(608,245),(698,245),(694,344),(608,346)],'sje':[(742,230),(820,226),(822,346),(745,346)]}
def shirt(k):
    if k=='mun':return flat('d4101e')
    if k=='rma':return flat('ffffff')
    if k=='ahl':return flat('007a4d')
    u,w=uv(Q[k]);ins=step(u,0,1,.012)*(step(w,-9,1,.01) if k=='sje' else 1)
    if k=='flu':
        c=flat('7b0a22')
        for i in range(-1,6):
            m=.1+i*.2;c=mix(c,'f4f1ea',step(u,m-.052,m+.052));c=mix(c,'00613c',step(u,m-.030,m+.030))
        return c
    if k=='ars':return mix(flat('ffffff'),'e30613',ins)
    if k=='fen':
        c=flat('ffe200')
        for i in range(5):m=.1+i*.2;c=mix(c,'0b1c55',step(u,m-.05,m+.05))
        return c
    if k=='cry':
        c=flat('ffffff');t=u+w*.72   # sash from his left shoulder to his right hip
        for a,b,x in((.86,.94,'f7a8b0'),(.94,1.08,'d8142b'),(1.08,1.22,'1b458f'),(1.22,1.30,'9db3df')):c=mix(c,x,step(t,a,b,.02))
        return c
    if k=='fla':
        c=flat('17171a')
        for a,b in((.16,.40),(.64,.88)):c=mix(c,'d3101b',step(w,a,b,.012)*ins)
        return c
    if k=='sje':
        c=flat('0067c5');r=np.random.RandomState(7);bl=mix(flat('0067c5'),'14161c',np.zeros((H,W),np.float32))
        for i in range(26):
            a=i/26;x0=r.rand()*.7;x1=x0+.18+r.rand()*.4;bl=mix(bl,'14161c',step(w,a,a+.022,.006)*step(u,x0,x1,.01)*.9)
        for i in range(7):bl=mix(bl,'14161c',step(u*.7+w,.60+i*.075,.63+i*.075,.006)*step(u,.52,.98,.01)*step(w,.12,.52,.01))
        return mix(flat('14161c'),'000000',np.zeros((H,W),np.float32))*(1-ins[...,None])+bl*ins[...,None]
SH={'mun':'ffffff','rma':'ffffff','flu':'ffffff','ahl':'005c3b','ars':'ffffff','fen':'0b1c55','cry':'ffffff','fla':'ffffff','sje':'14161c'}
SO={'rma':'ffffff','flu':'ffffff','cry':'ffffff','mun':'17171a','ars':'e30613','fen':'ffe200','fla':'d3101b','sje':'0067c5','ahl':'00764a'}
B={'mun':(222,212,33),'rma':(331,205,33),'flu':(451,206,31),'ahl':(560,205,31),'ars':(711,199,31),'fen':(281,303,37),'che':(397,285,37),'cry':(524,288,37),'fla':(653,284,37),'sje':(780,272,38),'ret':(142,322,34)}
def badge(o,k,al=1.):
    x,y,z=B[k];b=cv2.imread(f'b/{k}.png',-1);a=b[...,3]>20;ys,xs=np.where(a);b=b[ys.min():ys.max()+1,xs.min():xs.max()+1].astype(np.float32);b[...,:3]=b[...,:3]
    
    if k in('ahl','ret','fla'):    # thin white edge so a dark badge stands out
        r=max(2,int(max(b.shape[:2])*.022));b=cv2.copyMakeBorder(b,r+2,r+2,r+2,r+2,cv2.BORDER_CONSTANT)
        e=cv2.dilate(b[...,3],cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)));al0=b[...,3:]/255;b[...,:3]=b[...,:3]*al0+255*(1-al0);b[...,3]=e
    f=z*U/max(b.shape[:2]);b=cv2.resize(b,None,fx=f,fy=f,interpolation=cv2.INTER_AREA if f<1 else cv2.INTER_CUBIC)
    hh,ww=b.shape[:2];Y0=int(y*U-hh/2);X0=int(x*U-ww/2);r=o[Y0:Y0+hh,X0:X0+ww];a=np.clip(b[...,3:]/255,0,1)*al
    m=ALL[Y0:Y0+hh,X0:X0+ww][...,None];a=a*m
    o[Y0:Y0+hh,X0:X0+ww]=r*(1-a)+np.clip(b[...,:3],0,255)*a
if __name__=='__main__':
    for k in sys.argv[1:] or list(B):
        o=im.copy();ALL=M(k+'_all')
        if k in('ret','che'):      # same shirt, printed logos taken off
            m=M(k+'_shirt');md=np.median(im[m>.9],0);o=o*(1-m[...,None])+np.clip(md*shade(m,'blue')[...,None],0,255)*m[...,None]
        if k=='ret':
            g=cv2.cvtColor(o.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32);g=np.clip(g*1.22+18,0,255);o=o*(1-ALL[...,None])+g[...,None]*ALL[...,None]
        elif k!='che':
            for part,col,kind in((f'{k}_shorts',flat(SH[k]),'green' if k=='ahl' else 'blue'),(f'{k}_socks',flat(SO[k]) if k in SO else None,'green' if k=='ahl' else 'white'),(f'{k}_shirt',shirt(k),'green' if k=='ahl' else 'blue')):
                m=M(part)
                if col is None or m.max()<.5:continue
                o=o*(1-m[...,None])+cloth(col,shade(m,kind))*m[...,None]
        cv2.imwrite(f'full/{k}.png',o);badge(o,k);cv2.imwrite(f'full/{k}_b.png',o)
