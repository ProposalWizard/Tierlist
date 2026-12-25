# every painted surface, made in code (no stock): python3 textures.py -> .recordings/shorts3d/surf/*.png
import numpy as np,cv2,os,math,random
from PIL import Image,ImageDraw,ImageFilter
W=os.environ.get('SHORTS3D',os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../../.recordings/shorts3d'));O=W+'/surf/';os.makedirs(O,exist_ok=True);R=np.random.default_rng(4)
def save(n,a): Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(O+n+'.png',compress_level=3)
def tile_noise(n,s,seed=0):
    r=np.random.default_rng(seed);k=max(2,int(n/s));g=r.random((k,k)).astype(np.float32);g=np.pad(g,2,mode='wrap');m=n/k;y,x=np.meshgrid(np.arange(n)/m+2-.5+.5/m,np.arange(n)/m+2-.5+.5/m,indexing='ij');return cv2.remap(g,x.astype(np.float32),y.astype(np.float32),cv2.INTER_CUBIC)
def grass():
    n=1024;v=np.zeros((n,n),np.float32);im=Image.new('L',(n*2,n*2),110);d=ImageDraw.Draw(im);r=random.Random(3)
    for _ in range(52000):
        x,y=r.random()*n*2,r.random()*n*2;a=-math.pi/2+r.gauss(0,.55);l=r.uniform(16,40);c=int(np.clip(r.gauss(128,34),40,235))
        for ox in (0,-n*2,n*2) if x<60 or x>n*2-60 else (0,):
            for oy in (0,-n*2,n*2) if y<60 or y>n*2-60 else (0,): d.line((x+ox,y+oy,x+ox+math.cos(a)*l,y+oy+math.sin(a)*l),fill=c,width=r.choice((2,3,3,4)))
    v=np.asarray(im.resize((n,n),Image.LANCZOS),np.float32)/128;v*=.9+.2*tile_noise(n,180,1);save('grass',np.repeat((v*150)[...,None],3,-1))
def pitch(name='pitch',a=(58,140,48),b=(76,165,60),wear=0.,lines=True):
    s=26;L,Wd,m=105,68,8;h,w=int((Wd+2*m)*s),int((L+2*m)*s);y,x=np.mgrid[0:h,0:w];X=x/s-m;k=(np.floor(X/5.25)%2)[...,None];im=np.array(a)*(1-k)+np.array(b)*k;im=im*(.93+.14*cv2.resize(tile_noise(1024,60,5),(w,h)))[...,None]
    if wear: q=np.zeros((h,w),np.float32);[cv2.circle(q,(int((cx+m)*s),int((34+m)*s)),int(r*s),1,-1) for cx,r in ((3,5),(102,5),(11,2.2),(94,2.2),(52,4))];q=cv2.GaussianBlur(q,(0,0),40)*cv2.resize(tile_noise(1024,14,8),(w,h))*wear;im=im*(1-q[...,None])+np.array((120,94,58))*q[...,None]
    im=im.astype(np.float32).copy();
    if lines:
        l=np.zeros((h,w),np.float32);P=lambda u,v:(int(round((u+m)*s)),int(round((v+m)*s)));t=3
        def rect(x0,y0,x1,y1): cv2.rectangle(l,P(x0,y0),P(x1,y1),1,t,cv2.LINE_AA)
        rect(0,0,L,Wd);cv2.line(l,P(L/2,0),P(L/2,Wd),1,t,cv2.LINE_AA);cv2.circle(l,P(L/2,34),int(9.15*s),1,t,cv2.LINE_AA);cv2.circle(l,P(L/2,34),5,1,-1,cv2.LINE_AA)
        for e in (0,1):
            f=lambda u:L-u if e else u
            rect(f(0),34-20.16,f(16.5),34+20.16);rect(f(0),34-9.16,f(5.5),34+9.16);cv2.circle(l,P(f(11),34),3,1,-1,cv2.LINE_AA);an=math.degrees(math.acos(5.5/9.15));cv2.ellipse(l,P(f(11),34),(int(9.15*s),)*2,0,(-an if not e else 180-an),(an if not e else 180+an),1,t,cv2.LINE_AA)
        l=l*(.8+.35*cv2.resize(tile_noise(1024,8,9),(w,h)));im=im*(1-np.clip(l,0,1)[...,None])+245*np.clip(l,0,1)[...,None]
    save(name,im)
def net():
    n=512;c=8;im=Image.new('L',(n*2,n*2),0);d=ImageDraw.Draw(im);p=n*2/c
    for i in range(c+1): d.line((i*p,0,i*p,n*2),fill=255,width=13);d.line((0,i*p,n*2,i*p),fill=255,width=13)
    a=np.asarray(im.resize((n,n),Image.LANCZOS));save('net',np.dstack([np.full((n,n,3),236,np.uint8),a]))
def crowd(name,coats,skins,hats=None,scarf=None,n=34,arms=0.,seed=1):
    """a row of people, waist up, on a clear background"""
    h,w=512,4096;S=2;im=Image.new('RGBA',(w*S//2,h*S//2),(0,0,0,0));d=ImageDraw.Draw(im);r=random.Random(seed);W2,H2=im.size
    for k in range(n):
        cx=(k+.5+r.uniform(-.18,.18))*W2/n;s=W2/n*r.uniform(.92,1.06);by=H2;hy=H2*.36+r.uniform(-18,22);co=r.choice(coats);sk=r.choice(skins);dk=tuple(int(q*.72) for q in co);hr=s*.215
        up=r.random()<arms
        if up:
            for sd in (-1,1): d.line((cx+sd*s*.33,hy+s*.62,cx+sd*s*.5,hy-s*.12),fill=dk+(255,),width=int(s*.17));d.ellipse((cx+sd*s*.5-s*.09,hy-s*.27,cx+sd*s*.5+s*.09,hy-s*.09),fill=sk+(255,))
        d.rounded_rectangle((cx-s*.46,hy+s*.36,cx+s*.46,by+60),radius=int(s*.24),fill=co+(255,));d.rounded_rectangle((cx-s*.46,hy+s*.36,cx-s*.2,by+60),radius=int(s*.13),fill=dk+(255,))
        if scarf and r.random()<.55:
            sc=r.choice(scarf);d.rounded_rectangle((cx-s*.24,hy+s*.27,cx+s*.24,hy+s*.42),radius=6,fill=sc+(255,));d.rectangle((cx-s*.02,hy+s*.36,cx+s*.12,hy+s*.82),fill=sc+(255,))
        d.rectangle((cx-s*.09,hy+s*.12,cx+s*.09,hy+s*.34),fill=tuple(int(q*.8) for q in sk)+(255,));d.ellipse((cx-hr,hy-hr*1.15,cx+hr,hy+hr*1.2),fill=sk+(255,));e=hr*.4
        for sd in (-1,1): d.ellipse((cx+sd*e-hr*.13,hy-hr*.1,cx+sd*e+hr*.13,hy+hr*.2),fill=(28,22,22,255))
        m=r.random();(d.ellipse((cx-hr*.22,hy+hr*.45,cx+hr*.22,hy+hr*.9),fill=(90,30,30,255)) if up or m<.25 else d.line((cx-hr*.25,hy+hr*.62,cx+hr*.25,hy+hr*.62),fill=(110,50,45,255),width=4))
        if hats and r.random()<.86: q=r.choice(hats);d.pieslice((cx-hr*1.14,hy-hr*1.62,cx+hr*1.14,hy+hr*.5),180,360,fill=q+(255,));d.rounded_rectangle((cx-hr*1.05,hy-hr*.66,cx+hr*1.34,hy-hr*.4),radius=6,fill=tuple(int(v*.7) for v in q)+(255,))
        else: q=r.choice([(30,22,18),(58,36,22),(96,62,34),(20,18,18),(150,116,70)]);d.pieslice((cx-hr*1.08,hy-hr*1.4,cx+hr*1.08,hy+hr*.7),180,360,fill=q+(255,))
    a=np.asarray(im.resize((w//2,h//2),Image.LANCZOS));save(name,a)
def bricks(name='bricks',c=(150,74,56),mo=(168,156,144),rows=16,cols=8,var=.16,off=True,nz=.2):
    n=1024;im=np.ones((n,n,3),np.float32)*np.array(mo);bh,bw=n/rows,n/cols;r=np.random.default_rng(2)
    for i in range(rows):
        for j in range(-1,cols+1):
            x0=int((j+(.5 if i%2 and off else 0))*bw)+3;y0=int(i*bh)+3;x1,y1=int(x0+bw-6),int(y0+bh-6);v=1+r.normal(0,var);
            for ox in (0,n,-n): a,b=max(0,x0+ox),min(n,x1+ox);(im.__setitem__((slice(y0,y1),slice(a,b)),np.array(c)*v) if b>a else None)
    im*=(1-nz/2+nz*tile_noise(n,20,3))[...,None];save(name,cv2.GaussianBlur(im,(0,0),.8))
def wood():
    n=1024;y,x=np.mgrid[0:n,0:n];b=np.floor(x/128);v=.86+.1*np.sin((y/n*2*np.pi*3)+b*2.1+3*tile_noise(n,300,6))+.18*(tile_noise(n,6,7)-.5);e=(x%128<4);im=np.array((150,98,56))*(v*(.9+.2*((b*37%7)/7)))[...,None];im[e]*=.45;save('wood',im)
def fog():
    n=1024;a=.5*tile_noise(n,256,11)+.3*tile_noise(n,110,12)+.2*tile_noise(n,48,13);a=cv2.GaussianBlur(np.clip((a-.36)*2.4,0,1).astype(np.float32),(0,0),9);y,x=np.mgrid[0:n,0:n]/n*2-1;e=np.clip(1-np.abs(y)**2.2,0,1)*np.clip(1-np.abs(x)**6,0,1);save('fogcard',np.dstack([np.full((n,n,3),255.),a*e*255]))
def ball(name='ball_classic',pent=(24,24,26),hexa=(244,244,242),seam=(120,120,120)):
    ph=(1+5**.5)/2;V=np.array([(0,s1,s2*ph) for s1 in(-1,1) for s2 in(-1,1)]+[(s1,s2*ph,0) for s1 in(-1,1) for s2 in(-1,1)]+[(s2*ph,0,s1) for s1 in(-1,1) for s2 in(-1,1)],np.float64);V/=np.linalg.norm(V,axis=1,keepdims=True)
    F=[]
    for i in range(12):
        for j in range(i+1,12):
            for k in range(j+1,12):
                if V[i]@V[j]>.4 and V[j]@V[k]>.4 and V[i]@V[k]>.4: c=V[i]+V[j]+V[k];F.append(c/np.linalg.norm(c))
    F=np.array(F);h,w=1024,2048;th=(np.arange(h)+.5)/h*np.pi;la=(np.arange(w)+.5)/w*2*np.pi;D=np.stack([np.sin(th)[:,None]*np.cos(la),np.sin(th)[:,None]*np.sin(la),np.repeat(np.cos(th)[:,None],w,1)],-1)
    # flat faces of a real truncated icosahedron: distance to plane 5 v 6
    a=D@V.T;b=D@F.T;sp=.9149581*1.0;ph_=np.sort(np.concatenate([a*1/.9393,b*1/.9149],-1),-1);isP=(a.max(-1)/.9393)>(b.max(-1)/.9149);g=ph_[...,-1]-ph_[...,-2];im=np.where(isP[...,None],np.array(pent),np.array(hexa)).astype(np.float32);s=np.clip(1-g/.012,0,1)[...,None];im=im*(1-s)+np.array(seam)*s;save(name,im)
def leather():
    h,w=1024,2048;y,x=np.mgrid[0:h,0:w];n=cv2.resize(tile_noise(1024,40,21),(w,h));c=np.array((146,84,40))*(.8+.4*n)[...,None];u=(x/w*8)%1;v=(y/h*6)%1;k=(np.floor(x/w*8)+np.floor(y/h*6))%2;s=np.where(k==0,np.minimum(abs((v*3)%1-.0),abs(1-(v*3)%1)),np.minimum(abs((u*3)%1),abs(1-(u*3)%1)));e=np.minimum(np.minimum(u,1-u),np.minimum(v,1-v));c[(s<.05)|(e<.018)]*=.42
    for i in range(7): yy=int(h*.43+i*22);cv2.line(c,(int(w*.5)-26,yy),(int(w*.5)+26,yy),(222,205,170),7)
    save('ball_1937',c)
def moon():
    """grey dust that tiles, a dust pitch with lines, a sky full of stars, a painted Earth"""
    n=1024;v=.86+.16*tile_noise(n,340,31)+.10*tile_noise(n,90,32)+.10*(tile_noise(n,18,33)-.5)+.08*(tile_noise(n,5,34)-.5);im=np.array((168,168,174))*v[...,None];r=random.Random(5);k=np.zeros((n,n),np.float32);hi=np.zeros((n,n),np.float32)
    for _ in range(150):
        x,y,q=r.randrange(n),r.randrange(n),r.choice((3,4,5,7,10,16));
        for ox in(-n,0,n):
            for oy in(-n,0,n):
                if -40<x+ox<n+40 and -40<y+oy<n+40: cv2.circle(k,(x+ox,y+oy),q,.34,-1,cv2.LINE_AA);cv2.ellipse(hi,(x+ox,y+oy),(q+1,q+1),0,20,200,.3,max(1,q//4),cv2.LINE_AA)
    im=im*(1-cv2.GaussianBlur(k,(0,0),1.2))[...,None]*(1+cv2.GaussianBlur(hi,(0,0),.8))[...,None];save('moon',im)
    pitch('pitch_moon',(150,150,156),(160,160,167));g=np.asarray(Image.open(O+'pitch_moon.png'),np.float32);h,w=g.shape[:2];q=cv2.resize(np.tile(v,(3,4)),(w,h))[...,None];r=random.Random(9);k=np.zeros((h,w),np.float32)
    for _ in range(420):   # boot prints
        x,y,a=r.randrange(w),r.randrange(h),r.uniform(0,360)
        for j in range(r.randrange(4,12)): cv2.ellipse(k,(int(x+j*21*math.cos(math.radians(a))+(j%2)*7),int(y+j*21*math.sin(math.radians(a))-(j%2)*7)),(5,3),a,0,360,.22,-1,cv2.LINE_AA)
    save('pitch_moon',g*q*(1-k)[...,None])
    h,w=1024,2048;im=np.zeros((h,w,3),np.float32);r=random.Random(2)
    for _ in range(1500): x,y=r.randrange(w),int(h*(math.acos(r.uniform(-1,1))/math.pi));c=r.choice(((255,255,255),(200,220,255),(255,236,205)));m=r.random()**3;cv2.circle(im,(x,min(h-1,y)),1 if m<.7 else 2,tuple(a*(.35+.65*m) for a in c),-1,cv2.LINE_AA)
    save('stars',im+np.array((7,9,18)))
    y,x=np.mgrid[0:h,0:w];la=(y/h-.5)*np.pi;P=np.stack([np.cos(la)*np.cos(x/w*2*np.pi),np.cos(la)*np.sin(x/w*2*np.pi),np.sin(la)],-1)
    def ball_noise(f,sd):
        g=np.random.default_rng(sd);t=np.zeros((h,w),np.float32)
        for o in range(5):
            for _ in range(7): d=g.normal(size=3);d/=np.linalg.norm(d);t+=np.sin((P@d)*f*2**o*(1+g.random()*.4)+g.random()*6.28)*.6**o
        return t/np.abs(t).max()
    L=ball_noise(3.2,8);C=ball_noise(5.,15);sea=np.array((28,96,190))*(1+.12*ball_noise(3,4))[...,None];land=np.where((ball_noise(6,3)>.12)[...,None],np.array((196,172,112)),np.array((70,150,78)));m=np.clip((L-.16)*26,0,1)[...,None];im=sea*(1-m)+land*m;ic=np.clip((np.abs(la)-1.22)*9,0,1)[...,None];im=im*(1-ic)+245*ic;c=np.clip((C-.20)*7,0,1)[...,None]*.92;save('earth',im*(1-c)+250*c)
if __name__=='__main__':
    SK=[(236,196,160),(222,178,140),(205,158,118),(240,206,176)];SKM=SK+[(150,98,62),(104,66,42),(176,122,84)]
    grass();pitch();pitch('pitch_old',(74,112,52),(82,120,57),wear=.9);net()
    for i in range(3): crowd(f'crowd37_{i}',[(70,60,52),(52,56,64),(92,78,60),(44,42,46),(108,96,84),(60,68,60)],SK,hats=[(88,80,70),(60,58,60),(110,96,74),(74,64,52)],scarf=[(176,30,40),(230,226,214),(28,62,150)],seed=10+i)
    for nm,co in dict(red=[(200,24,36),(176,18,30),(230,228,226),(150,16,26),(214,40,48)],blue=[(26,62,160),(20,48,130),(236,236,238),(40,84,190)],yellow=[(244,212,50),(236,196,30),(34,120,60),(40,80,180),(250,226,90)],mixed=[(200,40,40),(40,80,170),(236,236,236),(50,50,56),(240,190,40),(50,130,80),(110,110,120)],sky=[(120,190,232),(150,206,240),(236,238,240),(60,90,140)],green=[(20,120,60),(16,96,48),(236,236,232),(240,200,40)]).items():
        for i in range(2): crowd(f'crowd_{nm}_{i}',co,SKM,arms=.28,seed=30+i)
    bricks();bricks('tiles',(226,232,230),(170,178,176),8,8,.03,False,.05);bricks('bricks_dark',(92,60,52),(110,102,96));wood();fog();moon();ball();leather();ball('ball_modern',(30,90,200),(246,246,246));print(len(os.listdir(O)),'surfaces')
