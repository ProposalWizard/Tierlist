# Paint any footballer. look(body, **what he wears) -> a PNG for that body (cached). Our own cast (public/star/people3d), no real badges.
# The body's own mask says kit / skin / hair; height says shirt / shorts / socks / boots. Rest pose, y up, he faces +z, metres.
import json,struct,os,hashlib,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
REPO=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'));W=os.environ.get('SHORTS3D',REPO+'/.recordings/shorts3d');CH=W+'/char/';OUT=W+'/tex/'
ANTON=REPO+'/tools/video-factory/assets/Anton.ttf'
N=2048
def lin(c): c=np.asarray(c,np.float32);return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def srgb(c): c=np.clip(c,0,1);return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def hexc(h): h=h.lstrip('#');return lin([int(h[i:i+2],16)/255 for i in (0,2,4)])
_M={}
def body(b):
    """mesh, picture, mask and a map of where every texel sits on the body"""
    if b in _M: return _M[b]
    p=CH+b+'.glb';raw=open(p,'rb').read();n=struct.unpack('<I',raw[12:16])[0];j=json.loads(raw[20:20+n]);bs=20+n+8
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];T={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        st=v.get('byteStride');o=bs+v.get('byteOffset',0)+a.get('byteOffset',0);sz=np.dtype(T).itemsize*k
        if st and st!=sz: return np.stack([np.frombuffer(raw,T,k,o+q*st) for q in range(a['count'])])
        return np.frombuffer(raw,T,a['count']*k,o).reshape(-1,k)
    m=next(x for x in j['meshes'] if 'JOINTS_0' in x['primitives'][0]['attributes'])['primitives'][0];A=m['attributes'];P=acc(A['POSITION']).astype(np.float32);UV=acc(A['TEXCOORD_0']).astype(np.float32);NR=acc(A['NORMAL']).astype(np.float32);J=acc(A['JOINTS_0']);WG=acc(A['WEIGHTS_0']).astype(np.float32);I=acc(m['indices']).reshape(-1,3).astype(int)
    if WG.max()>1.5: WG=WG/255.
    # packed positions: bring them to metres with the first bone's rest matrix x its bind matrix
    def loc(q):
        t=np.eye(4)
        if 'matrix' in q: return np.array(q['matrix']).reshape(4,4).T
        a,b_,c_,d_=q.get('rotation',[0,0,0,1]);R=np.array([[1-2*(b_*b_+c_*c_),2*(a*b_-c_*d_),2*(a*c_+b_*d_)],[2*(a*b_+c_*d_),1-2*(a*a+c_*c_),2*(b_*c_-a*d_)],[2*(a*c_-b_*d_),2*(b_*c_+a*d_),1-2*(a*a+b_*b_)]]);t[:3,:3]=R*np.array(q.get('scale',[1,1,1]));t[:3,3]=q.get('translation',[0,0,0]);return t
    par={c_:i for i,q in enumerate(j['nodes']) for c_ in q.get('children',[])}
    def world(i): return (world(par[i]) if i in par else np.eye(4))@loc(j['nodes'][i])
    sk0=j['skins'][0];ib=acc(sk0['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);Q=world(sk0['joints'][0])@ib[0];P=(P@Q[:3,:3].T+Q[:3,3]).astype(np.float32);NR=NR@np.linalg.inv(Q[:3,:3]);NR=(NR/(np.linalg.norm(NR,axis=1,keepdims=True)+1e-9)).astype(np.float32)
    names=[j['nodes'][q].get('name') for q in j['skins'][0]['joints']];arm=np.array([('Arm' in q or 'Hand' in q) for q in names],np.float32);onarm=(arm[J]*WG).sum(1)
    side=np.array([1. if q.startswith('Left') else -1. if q.startswith('Right') else 0. for q in names])
    im=[]
    for k in (j['materials'][m['material']]['pbrMetallicRoughness']['baseColorTexture']['index'],j['materials'][m['material']]['occlusionTexture']['index']):
        v=j['bufferViews'][j['images'][j['textures'][k]['source']]['bufferView']];q=cv2.imdecode(np.frombuffer(raw,np.uint8,v['byteLength'],bs+v.get('byteOffset',0)),1)[...,::-1];im.append(cv2.resize(q,(N,N),interpolation=cv2.INTER_CUBIC))
    c=CH+b+f'.pos{N}.npz'
    if os.path.exists(c): z=np.load(c);pos,nor,oa=z['p'],z['n'],z['a']
    else:
        pos=np.full((N,N,3),np.nan,np.float32);nor=np.zeros((N,N,3),np.float32);oa=np.zeros((N,N),np.float32);U=UV*N-.5
        for t in I:
            q=U[t];x0,y0=np.floor(q.min(0)-1).astype(int);x1,y1=np.ceil(q.max(0)+1).astype(int);x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,N-1),min(y1,N-1)
            if x1<x0 or y1<y0: continue
            X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));d=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
            if abs(d)<1e-9: continue
            a=((q[1,1]-q[2,1])*(X-q[2,0])+(q[2,0]-q[1,0])*(Y-q[2,1]))/d;e=((q[2,1]-q[0,1])*(X-q[2,0])+(q[0,0]-q[2,0])*(Y-q[2,1]))/d;g=1-a-e;k=(a>-.12)&(e>-.12)&(g>-.12);k&=np.isnan(pos[Y,X,0])|((a>=0)&(e>=0)&(g>=0))
            w=np.stack([a,e,g],-1)[k];yy,xx=Y[k],X[k];pos[yy,xx]=w@P[t];nor[yy,xx]=w@NR[t];oa[yy,xx]=w@onarm[t]
        for _ in range(5):   # a small bleed past every seam
            h=np.isnan(pos[...,0]);
            for dy,dx in ((0,1),(1,0),(0,-1),(-1,0)):
                s=np.roll(pos,(dy,dx),(0,1));k=np.isnan(pos[...,0])&~np.isnan(s[...,0]);pos[k]=s[k];nor[k]=np.roll(nor,(dy,dx),(0,1))[k];oa[k]=np.roll(oa,(dy,dx),(0,1))[k]
        np.savez(c,p=pos.astype(np.float32),n=nor.astype(np.float16),a=oa.astype(np.float16))
    sc=j['scenes'][0].get('extras') or j['nodes'][0].get('extras') or {}
    _M[b]=dict(tex=lin(im[0]/255.),mask=im[1]/255.,pos=np.nan_to_num(pos,nan=-9.),nor=nor,arm=oa,meta=sc);return _M[b]
def words(t,h,font=ANTON,sp=0):
    f=ImageFont.truetype(font,h);x0,y0,x1,y1=f.getbbox(t);i=Image.new('L',(x1-x0+8+sp*len(t),y1-y0+8));d=ImageDraw.Draw(i)
    if sp:
        x=4
        for c in t: d.text((x,4-y0),c,255,font=f);x+=f.getlength(c)+sp
        i=i.crop((0,0,int(x)+2,i.size[1]))
    else: d.text((4-x0,4-y0),t,255,font=f)
    return np.asarray(i,np.float32)/255.
def look(b,skin=None,hair=None,shirt='#c8102e',trim=None,shorts='#ffffff',socks=None,boots='#161616',pattern=None,second='#ffffff',sleeves=None,number=None,name=None,ink='#ffffff',chest='KNOWITBALL',chest_ink=None,front=True,face=None,bald=False,collar=True,suit=None,long=False,stubble=0,tag='',roll=False,tunic=None,bare=False,legs=None,gloves=None,real=None):
    os.makedirs(OUT,exist_ok=True);key=hashlib.md5(json.dumps([b,skin,hair,shirt,trim,shorts,socks,boots,pattern,second,sleeves,number,name,ink,chest,chest_ink,front,face,bald,collar,suit,long,stubble,roll,tunic,bare,N,'v12']+([legs,gloves] if legs or gloves else [])+([real,'r5'] if real else []),sort_keys=True).encode()).hexdigest()[:12];o=OUT+f'{b}_{key}.png'
    if os.path.exists(o): return o
    if face:   # only the face changes: repaint its texels on the finished outfit
        import faces;a=dict(skin=skin,hair=hair,shirt=shirt,trim=trim,shorts=shorts,socks=socks,boots=boots,pattern=pattern,second=second,sleeves=sleeves,number=number,name=name,ink=ink,chest=chest,chest_ink=chest_ink,front=front,bald=bald,collar=collar,suit=suit,long=long,stubble=stubble,roll=roll,tunic=tunic,bare=bare,legs=legs,gloves=gloves,real=real);im=cv2.imread(look(b,**a));B=body(b);F=B['meta']['face'];p=B['pos'];k=(p[...,1]>F['chinY']-.01)&(p[...,1]<F['browY']+.06)&(p[...,2]>F['frontZ']-.13)&(B['nor'][...,2]>0)
        S=dict(pos=p[k],nor=B['nor'][k],mask=B['mask'][k],meta=B['meta']);v=faces.paint(lin(im[k][:,::-1]/255.).astype(np.float32),S,face,hexc(skin) if skin else np.array(B['meta']['skinAvg']),hexc(hair) if hair else np.array(B['meta']['hairAvg']),real);im[k]=(srgb(v)*255+.5).astype(np.uint8)[:,::-1];cv2.imwrite(o,im,[cv2.IMWRITE_PNG_COMPRESSION,1]);return o
    B=body(b);c=B['tex'].copy();M=B['mask'];p=B['pos'];n=B['nor'];x,y,z=p[...,0],p[...,1],p[...,2];K=dict(B['meta'].get('kit',{}));K['hemY']={'toon-p2':.925,'toon-p5':.915}.get(b,K.get('hemY',.9));F=B['meta'].get('face',{});L=(c*[.2126,.7152,.0722]).sum(-1)
    kit,sk,hr=[M[...,q].copy() for q in range(3)];cy=K.get('collarY',1.5);head=y>cy+.03;tot=kit+sk+hr;k=~head&(tot>.05)&(tot<1);kit[k]/=tot[k];sk[k]/=tot[k];hr[k]/=tot[k]
    red=(c[...,0]>5*c[...,1])&(c[...,0]>4*c[...,2])&(c[...,0]>.06)&~head;kit[red]=1;sk[red]=0;kit[(tot<=.05)&~head&(abs(x)<.3)]=1;jaw=(kit>.05)&(y>cy-.015)&(head|((n[...,1]<-.2)&(z>.03)));sk[jaw]=np.minimum(1,sk[jaw]+kit[jaw]*(1-hr[jaw]));kit[jaw]=0;kit[head]=0
    PALE=(sk>.15)&((c.max(-1)-c.min(-1))/(c.max(-1)+1e-6)<.3)&(L>.3)&~head&(y>.2) if b.startswith('toon-k') else None   # the kids' white shorts panels were marked as skin
    if PALE is not None: kit[PALE]=1;sk[PALE]=0
    hr0=hr.copy();arm=B['arm']>.5;trim=trim or shirt;socks=socks or shirt;out=c.copy()
    eyeY,front_z=F.get('eyeY',1.65),F.get('frontZ',.19);eye=(abs(y-eyeY)<.021)&(abs(x)<.075)&(z>front_z-.075)&(n[...,2]>.2)
    def put(m,col): m=np.clip(m,0,1)[...,None];out[:]=out*(1-m)+col*m
    if skin is not None:
        s=hexc(skin);a=np.array(B['meta'].get('skinAvg',[.35,.13,.045]));r=np.clip(L/float((a*[.2126,.7152,.0722]).sum()),.3,1.5)[...,None]**.9;r[jaw]=np.clip(r[jaw],.6,.95);ch=np.clip(c/a,.2,2.2);ch[jaw]=r[jaw];mix=np.clip(s*(r*.72+ch*.28),0,1)
        put(np.where(eye&(sk<.9),0,sk),mix)
        sat=(c.max(-1)-c.min(-1))/(c.max(-1)+1e-6);like=np.clip(1-kit-sk-hr,0,1)*head*(sat>.42)*(L>.02);put(like*~(eye&(L<.05)),np.clip(s*ch,0,1))
    if hair is not None or bald:
        ha=float((np.array(B['meta'].get('hairAvg',[.02]*3))*[.2126,.7152,.0722]).sum());keep=eye&(y<eyeY+.014)
        if bald:
            s=hexc(skin or '#8d5524');fr=(z>front_z-.105);brow=fr&(y<F.get('browY',1.67)+.026)&(y>eyeY-.03);beard=fr&(y<=eyeY-.03);side=(y<F.get('browY',1.67)+.03);gone=(hr>.1)&{'top':~side&~brow,'all':~brow&~beard,'clean':~brow,'beard':beard|(~fr&(y<eyeY-.04))}['top' if bald is True else bald]
            put(gone*1.,np.clip(s*(.9 if bald!='beard' else .97)*np.ones_like(c),0,1));hr=hr*~gone
        if hair is not None: put(hr*~keep,np.clip(hexc(hair)*np.clip(L/ha,.55,1.7)[...,None],0,1))
    jn=B['meta'].get('joints',{});a0,a1,a2=[np.array(jn[q]) if q in jn else None for q in ('LeftForeArm','LeftHand','neck')]
    if long and not suit and a0 is not None:   # the sleeve runs to the wrist
        q=p.copy();q[...,0]=abs(q[...,0]);d=(a1-a0);tt=((q-np.array([abs(a0[0]),a0[1],a0[2]]))*np.array([abs(d[0]),d[1],d[2]])).sum(-1)/(d*d).sum();w=arm&(tt<.93);sk[w]=0;hr[w]=0;kit[w]=1;LONG=w&(M[...,0]<.5)
    else: LONG=None
    LEG=GLV=None
    if legs: LEG=(y<K.get('hemY',.9)+.03)&(y>K.get('bootY',.115)-.02)&~arm;sk[LEG]=0;hr[LEG]=0;kit[LEG]=1          # long trousers: a tracksuit, a space suit
    if gloves and a0 is not None: q=p.copy();q[...,0]=abs(q[...,0]);d=(a1-a0);tt=((q-np.array([abs(a0[0]),a0[1],a0[2]]))*np.array([abs(d[0]),d[1],d[2]])).sum(-1)/(d*d).sum();GLV=arm&(tt>=.90);sk[GLV]=0;hr[GLV]=0;kit[GLV]=1
    if roll and a2 is not None: w=(((y>cy-.02)&(y<cy+.045)&(y<F.get('chinY',1.5)+.012))|((y>cy-.09)&(y<=cy-.02)&~arm&(abs(x)<.17)))&(B['mask'][...,2]<.3);NK=w&(M[...,0]<.5);sk[w]=0;kit[w]=1;head=head&~w
    else: NK=None
    if suit:   # a suit head: recolour the cloth only
        ref=np.median(L[(kit>.8)&(y>K.get('hemY',.9))&(L<.12)]) if ((kit>.8)&(L<.12)).any() else .02;dark=(kit>.5)&(L<.14);put(dark*1.,hexc(suit)*np.clip(L/ref,.5,1.8)[...,None])
        if tunic:
            v=(abs(x)<.16)&(y<cy+.035)&(y>K.get('hemY',.9)-.05)&(z>-.02)&~arm;put(v*1.,hexc(suit)*np.clip(1.05-3.2*abs(x)[...,None],.55,1.05));put((v&(abs(x)<.004))*1.,hexc(suit)*.45);cl=(y>cy-.035)&(y<cy+.06)&~arm&(M[...,2]<.4)&(y<F.get('chinY',1.5)-.012);put(cl*1.,hexc(suit)*.9)
            for k in range(6): yy=cy-.07-k*.085;put((np.hypot(x-.016,y-yy)<.0125)*(z>0)*1.,hexc(tunic));put((np.hypot(x-.013,y-yy-.004)<.004)*(z>0)*1.,np.ones(3))
    else:
        ref=np.median(L[(kit>.9)&(y>K.get('hemY',.9)+.05)&~arm]);f=np.clip(L/ref,.32,1.3)[...,None]**1.05
        if PALE is not None: f[PALE]=1.
        if NK is not None: f[NK]=np.clip(L[NK]/np.median(L[NK]),.6,1.2)[...,None]
        if LONG is not None: f[LONG]=np.clip(L[LONG]/np.median(L[LONG]),.55,1.25)[...,None]
        for q in (LEG,GLV):
            if q is not None and q.any(): f[q]=np.clip(L[q]/np.median(L[q]),.7,1.12)[...,None]
        hem,lo,so,bo=K.get('hemY',.9),K.get('shortsLoY',.65),K.get('sockY',.47),K.get('bootY',.115)
        Z=np.ones_like(c)*hexc(shirt);sh=(y>hem)|arm
        if pattern:
            q=hexc(second);kind,sz=(pattern.split(':')+['.075'])[:2];sz=float(sz)
            t={'stripes':(np.floor(x/sz+.5)%2).astype(bool),'pin':(abs((x/sz)%1-.5)<.08),'hoops':(np.floor((cy-y)/sz)%2).astype(bool),'halves':x>0,'sash':abs((y-(cy+hem)/2)-x*1.25)<sz,'band':abs(y-(cy-.19))<sz,'yoke':y>cy-sz}[kind];Z[t&sh]=q
        if sleeves: Z[arm]=hexc(sleeves)
        T=hexc(trim);jn=B['meta'].get('joints',{});rad=np.hypot(x,z-(jn.get('neck',[0,1.5,.0])[2] if 'neck' in jn else 0))
        if collar: Z[(y>cy-.022)&(rad<.125)&~arm]=T
        a0,a1=jn.get('LeftArm'),jn.get('LeftForeArm')
        if a0 and a1:
            d=np.array(a1)-np.array(a0);q=p.copy();q[...,0]=abs(q[...,0]);aa=np.array([abs(a0[0]),a0[1],a0[2]]);dd=np.array([abs(d[0]),d[1],d[2]]);tt=((q-aa)*dd).sum(-1)/(dd*dd).sum();st=K.get('sleeveT',.75);Z[arm&(tt>st-.07)]=T
        S=hexc(shorts);w=(~sh)&(y>so+.03);Z[w]=S;Z[w&(y<lo+.02)]=T if trim!=shirt else S
        w=(~sh)&(y<=so+.03);Z[w]=hexc(socks);Z[w&(y>so-.035)]=T if trim!=shirt else hexc(socks);bt=(y<bo)&~arm;Z[bt]=hexc(boots)
        if LEG is not None: Z[LEG]=hexc(legs)
        if GLV is not None: Z[GLV]=hexc(gloves)
        put(kit,np.clip(Z*f,0,1))
        def stamp(t,cx,cyy,hm,back,col,sp=0):
            g=words(t,300,sp=sp);wm=hm*g.shape[1]/g.shape[0];u=((-x if back else x)-cx)/wm+.5;v=(cyy-y)/hm+.5;ok=(u>0)&(u<1)&(v>0)&(v<1)&sh&~arm&((n[...,2]<-.05) if back else (n[...,2]>.05))
            m=cv2.remap(g,(u*g.shape[1]).astype(np.float32),(v*g.shape[0]).astype(np.float32),cv2.INTER_LINEAR)*ok;put(m*(kit>.4),np.clip(hexc(col)*np.clip(f,.6,1.15),0,1))
        if number is not None:
            stamp(str(number),0,cy-.245,.2,True,ink)
            if front and not chest: stamp(str(number),0,cy-.2,.12,False,ink)
        if name: stamp(name.upper(),0,cy-.095,.042,True,ink,sp=14)
        if chest: stamp(chest,0,cy-.2,.036,False,chest_ink or ink,sp=8)
    if real: import realkit;out=realkit.paint(real,out,B,hr0,hexc(skin),words,f)
    Image.fromarray((srgb(out)*255+.5).astype(np.uint8)).save(o,compress_level=1);return o
if __name__=='__main__':
    import time;t=time.time();print(look('toon-p2',skin='#eec095',hair='#8a3b16',shirt='#c8102e',shorts='#ffffff',number=1,name='KEEPER'),round(time.time()-t,1))
