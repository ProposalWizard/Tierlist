"""realkit.py : a cartoon that is clearly HIM: the real shirt, hair, stubble and brows, painted from photos onto our own cast (never a photo of a face).
Used by dress.look(real='fra06z'). Units: metres in the rest pose, x+ = his left, z+ = front. Studied from the 2006 final photos, 26 Dec 2026."""
import numpy as np
try: import cv2
except ImportError: cv2=None   # inside Blender only head() is used
FACE={'fra06z':dict(low=-.80,thick=1.35,tilt=.03,lid=.70,iris=(.10,.085,.030),brow='#2a1d16')}
def lin(h):
    h=h.lstrip('#');c=np.array([int(h[i:i+2],16)/255 for i in(0,2,4)]);return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def smooth(a,b,v): t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def paint(kind,out,B,hr,skin,words,f):
    if kind!='fra06z': return small(kind,out,B,skin,words,f)
    p,n,meta=B['pos'],B['nor'],B['meta'];x,y,z=p[...,0],p[...,1],p[...,2];K=meta['kit'];F=meta['face'];J=meta['joints'];cy=K['collarY'];hem=K['hemY'];arm=B['arm']>.5;kit=np.clip(B['mask'][...,0]*1.6,0,1);kit[(y>cy+.05)]=0;ax=abs(x);ff=np.clip(f,.55,1.12);W_,R_,U_,G_=[lin(c) for c in('#f6f6f4','#d3162b','#24439f','#c9962c')]
    def put(m,c,shade=True): m=np.clip(m,0,1)[...,None];out[:]=out*(1-m)+(np.clip(c*ff,0,1) if shade else c)*m
    aa=lambda d,w=.0016: np.clip(.5-d/w,0,1)          # distance in metres -> soft edge
    front=smooth(-.02,.12,n[...,2])*~arm*kit;back=smooth(-.02,.12,-n[...,2])*~arm*kit
    # ---- the shirt
    s=np.clip((cy-.155-y)/(cy-.155-hem),0,1);w=.0085*np.clip(np.sin(np.pi*np.clip(s*1.02,0,1)),0,1)**.7+.002;xc=.158-.034*np.clip(np.sin(np.pi*s**.8),0,1)+.012*s;put(aa(abs(ax-xc)-w)*(y<cy-.15)*(y>hem+.015)*front,R_)      # red curves down the sides
    top,bot=cy-.182-.010*(1-(x/.15)**2),cy-.268+.010*(1-(x/.15)**2);inb=aa(y-top)*aa(bot-y)*aa(ax-.128);u=np.clip((x+.128)/.256,0,1);dens=np.abs(2*u-1)**.75;pin=np.abs(((x/.0050)%1)-.5)*2;put(inb*front*aa((pin-dens*1.06)*.0025),np.where((u<.5)[...,None],U_,R_))   # blue to red, made of fine lines
    t=np.clip((ax-.066)/(.175-.066),0,1);yl=cy-.004-.112*t**1.5;put(aa(abs(y-yl)-.0085*(1-.55*t))*(ax>.062)*(ax<.182)*(front+back).clip(0,1),R_)                              # the red shoulder line
    put(aa(abs(y-(cy-.056+5.*ax**2))-.0045)*(ax<.05)*front,R_)
    for sd in(1,-1):
        S='Left' if sd>0 else 'Right';a,b,c=[np.array(J[S+q]) for q in('Arm','ForeArm','Hand')];sideok=arm&(x*sd>0);d=b-a;tt=((p-a)*d).sum(-1)/(d@d);e=c-b;t2=((p-b)*e).sum(-1)/(e@e);q=p-(a+np.clip(tt,-.4,1.2)[...,None]*d);outer=smooth(.15,.45,n[...,0]*sd+n[...,1]*.5)
        for o,cl in((-.0165,U_),(0.,R_),(.0165,U_)): put(aa(abs(q[...,2]-o)-.0052)*outer*(sideok|((ax>.10)&(y>cy-.11)&(x*sd>0)))*(tt<K['sleeveT']-.05)*kit,cl)
        put(sideok*aa(abs(tt-(K['sleeveT']-.035))-.030,.01)*kit,R_)
        if sd>0: put(sideok*(ax>.206)*(B['arm']>.8)*aa(abs(tt-.42)-.150,.012)*kit,lin('#1d3fb4'));put(sideok*(ax>.206)*(B['arm']>.8)*aa(abs(abs(tt-.42)-.140)-.010,.006)*kit,W_)       # captain
        else: put(sideok*aa(abs(t2-.86)-.085,.01),lin('#f2efe8')*.95,False)                                                         # tape on his right wrist
    def stamp(g,cx,cyy,hm,col,bk=False,ok=1.,arch=0.):
        wm=hm*g.shape[1]/g.shape[0];X=(-x if bk else x)-cx;u=X/wm+.5;v=(cyy-arch*X*X-y)/hm+.5;m=cv2.remap(g,(u*g.shape[1]).astype(np.float32),(v*g.shape[0]).astype(np.float32),cv2.INTER_LINEAR)*((u>0)&(u<1)&(v>0)&(v<1));put(m*(back if bk else front)*ok,col)
    ten=words('10',300);stamp(ten,-.078,cy-.128,.062,U_);stamp(ten,0,cy-.255,.205,U_,True);stamp(words('ZIDANE',300,sp=26),0,cy-.092,.050,U_,True,arch=1.6)
    c=np.zeros((240,160),np.float32);P=lambda q:cv2.fillPoly(c,[np.int32(q)],1.)       # a little gold cockerel and star, our own drawing
    P([(52,196),(66,150),(40,120),(34,84),(56,104),(76,96),(84,70),(80,54),(96,44),(108,54),(120,60),(108,68),(112,100),(100,134),(84,152),(88,196)]);P([(30,128),(14,92),(30,72),(40,110)]);P([(80,2),(86,18),(102,18),(89,28),(94,44),(80,34),(66,44),(71,28),(58,18),(74,18)]);cv2.rectangle(c,(34,202),(112,232),1.,-1);c=cv2.GaussianBlur(c,(0,0),1.5);stamp(c,.080,cy-.118,.080,G_)
    # ---- shorts and socks
    leg=(y<hem)&(y>K['shortsLoY']-.02)&~arm;stamp(ten,.105,hem-.20,.062,U_)
    g=kit*leg*smooth(.45,.75,n[...,0]*np.sign(x))
    for o,cl in((-.030,U_),(-.014,R_),(.002,U_)): put(g*aa(abs(z-o-.01)-.0050),cl)
    for o,cl in((.030,R_),(.046,U_),(.062,R_)): put(kit*~arm*aa(abs(y-(K['sockY']-o))-.0045)*(y<K['sockY']+.03),cl)
    # ---- the head: shaved to stubble, thin on the crown, high at the temples; three days of beard
    eye,brow,fz=F['eyeY'],F['browY'],F['frontZ'];rg=np.random.default_rng(2);N=out.shape[0];g1=cv2.GaussianBlur(rg.random((N,N)).astype(np.float32),(0,0),1.3);g1=(g1-g1.mean())/g1.std();hd=(y>F['chinY']-.03)&~arm
    fr=smooth(fz-.125,fz-.085,z);base=skin*1.12;fine=np.clip(1+.10*g1,.7,1.3)
    put(hd*np.where(ax<.046,smooth(eye+.011,eye+.020,y),smooth(eye-.004,eye+.034,y))*(z>-.2)*(1-smooth(.074,.079,ax)*(y<eye+.02)),base,False)                       # forehead and scalp: clean skin first (his own brows go on later)
    my=F['chinY']-.02+.0735;lips=np.exp(-((x+.003)/.026)**4-((y-my)/.0085)**4);jawm=fr*hd*smooth(eye-.040,eye-.052,y);put(jawm*(1-lips)*.9,base,False)
    # shaved to a few millimetres: a grey shadow that thins on the crown and climbs at the temples
    hl=np.where(z>.045,brow+.066+.010*np.cos(np.clip(ax/.03,0,1)*3.1416)+.026*smooth(.022,.050,ax)*(1-smooth(.058,.072,ax)),brow+.012);hl=hl-.075*smooth(.080,.035,z)*np.maximum(smooth(.055,.072,ax),smooth(.02,-.02,z));S=smooth(-.006,.012,y-hl);nape=smooth(eye-.075,eye-.055,y);ear=smooth(.0735,.079,ax)*smooth(eye+.030,eye+.018,y)*(z>-.045)*(z<.05)
    crown=np.exp(-((x/.060)**2+((z+.015)/.068)**2))*smooth(brow+.080,brow+.125,y);dn=.56*(1-.60*crown);put(cv2.GaussianBlur((S*nape*(1-ear)*dn*hd).astype(np.float32),(0,0),3)*fine,lin('#2a2523'),False)
    side=smooth(.058,.068,ax)*smooth(.082,.076,ax)*smooth(eye-.055,eye-.035,y)*smooth(brow+.03,brow+.015,y)*smooth(.012,.024,z)*smooth(.075,.055,z);put(side*.42*fine*hd,lin('#2a2523'),False)
    # three days of beard: a soft grey jaw, lip and chin
    yl=eye-.079+.050*smooth(.030,.070,ax);bd=smooth(yl+.012,yl-.010,y)*smooth(F['chinY']-.028,F['chinY']-.006,y)*fr*hd;mo=np.exp(-(x/.027)**4-((y-(my+.0135))/.0060)**2)*fr;put(np.clip(np.maximum(bd,mo*.95)*(1-lips),0,1)*.36*np.clip(1+.16*g1,.6,1.4),lin('#2b2827'),False)
    put(np.exp(-((ax-.036)/.010)**2-((y-(eye-.040))/.022)**2)*fr*hd*.34,skin*.55,False)                                                    # hollow cheeks
    put(np.exp(-((abs(ax-.0)-.0)/.055)**2-((y-(eye+.012))/.010)**2)*fr*hd*.30,skin*.5,False)                                                # deep-set eyes
    return out

SMALL={'bar10':dict(band='#f0c020',crest=('#f0c23a','#a0123c'),stripe=None,ink='#f6cf2b',short='#f6cf2b',num='10',tat=1),'rma7':dict(band=None,crest=('#e2b63c','#f4f4f8'),stripe='#c9a646',ink='#2b2560',short='#2b2560',num='7',tat=0),'arg22m':dict(band='#1f3fae',crest=('#d9b24a','#6cb4e4'),stripe='#15161a',ink='#15161a',short='#ffffff',num='10',tat=1),'por7r':dict(band='#1c3f9e',crest=('#e9c14a','#0f6b45'),stripe=None,ink='#ffffff',short='#ffffff',num='7',tat=0)}
def small(kind,out,B,skin,words,f):
    """the bits that make a plain kit his: armband, badge (our own shield), shoulder stripes, number on the shorts, tattoos"""
    Q=SMALL[kind];p,n,K,J=B['pos'],B['nor'],B['meta']['kit'],B['meta']['joints'];x,y,z=p[...,0],p[...,1],p[...,2];cy,hem=K['collarY'],K.get('hemY',.9);arm=B['arm']>.5;kit=np.clip(B['mask'][...,0]*1.6,0,1);ff=np.clip(f,.55,1.12);front=smooth(-.02,.12,n[...,2])*~arm*kit;aa=lambda d,w=.0016: np.clip(.5-d/w,0,1)
    def put(m,c,shade=True): m=np.clip(m,0,1)[...,None];out[:]=out*(1-m)+(np.clip(c*ff,0,1) if shade else c)*m
    X,Y=(x-.085)/.026,(y-(cy-.115))/.032;put(front*np.clip((1-np.maximum(abs(X)**2.2,np.where(Y>0,abs(Y)**4,abs(Y)**1.6+abs(X)**2*.9)))*9,0,1),lin(Q['crest'][0]));put(front*np.clip((.55-np.maximum(abs(X)**2.2,np.where(Y>0,abs(Y)**4,abs(Y)**1.6+abs(X)**2*.9)))*9,0,1),lin(Q['crest'][1]))
    for sd in(1,-1):
        S='Left' if sd>0 else 'Right';a,b,c=[np.array(J[S+q]) for q in('Arm','ForeArm','Hand')];ok=arm&(x*sd>0);d=b-a;tt=((p-a)*d).sum(-1)/(d@d);e=c-b;t2=((p-b)*e).sum(-1)/(e@e);q=p-(a+np.clip(tt,-.4,1.2)[...,None]*d);outer=smooth(.15,.45,n[...,0]*sd+n[...,1]*.5)
        if Q['stripe']:
            for o in(-.0165,0.,.0165): put(aa(abs(q[...,2]-o)-.0050)*outer*(ok|((abs(x)>.10)&(y>cy-.11)&(x*sd>0)))*(tt<.45)*kit,lin(Q['stripe']))
        if sd>0 and Q['band']: put(ok*(abs(x)>.206)*(B['arm']>.8)*aa(abs(tt-.50)-.105,.012)*kit,lin(Q['band']))
        if sd<0 and Q['tat']:
            r=np.random.default_rng(5);N=out.shape[0];g=cv2.GaussianBlur(r.random((N,N)).astype(np.float32),(0,0),7);g=(g-g.mean())/g.std();h=cv2.GaussianBlur(r.random((N,N)).astype(np.float32),(0,0),2.5);h=(h-h.mean())/h.std();put(ok*(1-kit)*smooth(-.1,.1,t2)*smooth(.98,.88,t2)*np.clip(.35+.35*np.tanh(2*g)+.18*h,0,.75),lin('#3a4348'),False)
    g=words(Q['num'],300);hm=.075;wm=hm*g.shape[1]/g.shape[0];u=(x-.105)/wm+.5;v=(hem-.19-y)/hm+.5;m=cv2.remap(g,(u*g.shape[1]).astype(np.float32),(v*g.shape[0]).astype(np.float32),cv2.INTER_LINEAR)*((u>0)&(u<1)&(v>0)&(v<1));put(m*front,lin(Q['short']))
    return out

def head(m,kind='fra06z'):
    """his profile on our head: a longer nose, a heavier brow, a leaner jaw (Blender, rest pose, z up, he faces -y)"""
    from mathutils import Vector;import math
    if kind=='por7r':   # our body has its hair tied up: tuck the knot away, lift the front a little
        M=m.me.matrix_world.copy();I=M.inverted();C=Vector((0,-.055,1.685))
        for v in m.me.data.vertices:
            p=M@v.co
            if (p.z>1.715 and p.y>.022) or (p.z>1.775 and p.y>-.025): d=p-C;d.normalize();d.x*=.86;v.co=I@(C+d*.116)
            elif p.z>1.765 and p.y<-.03: p.z+=.013*math.exp(-((p.y+.12)/.05)**2);v.co=I@p
        m.me.data.update();return m
    F=m.meta['face'];e,b,c=F['eyeY'],F['browY'],F['chinY'];M=m.me.matrix_world.copy();I=M.inverted();G=lambda v,w:math.exp(-(v/w)**2)
    for v in m.me.data.vertices:
        p=M@v.co
        if p.z<c-.04: continue
        x,y,z=p;f=1/(1+math.exp((y+.05)/.012));k=G(x,.014)*f
        y-=.0125*k*G(z-(e-.030),.017)+.005*k*G(z-(e-.008),.016)+.0045*f*G(z-(b+.002),.010)*G(x,.055);z-=.0045*k*G(z-(e-.036),.013)
        q=1-.055*G(z-(c+.045),.050)-.02*G(z-(e-.01),.05);x*=q;y-=.004*f*G(z-c,.018)*G(x,.03)
        if abs(p.x)>.076 and abs(y)<.05: x*=1.05
        v.co=I@Vector((x,y,z))
    m.me.data.update();return m
