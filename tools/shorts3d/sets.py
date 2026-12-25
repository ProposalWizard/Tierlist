# Places and props for the shorts. All plain shapes and our own painted surfaces.
from kib import *
import kib
SF=W+'/surf/'
def tx(n): return SF+n+'.png'
def pitch(kind='pitch',detail=True):
    """a full pitch, middle at (0,0), goals at y=+-52.5 (the painted picture lies along y)"""
    k=f'pitch{kind}{detail}'
    m=mat(tex=tx(kind),rough=.95,spec=.05,key=k)
    n=m.node_tree
    if detail and not n.nodes.get('GR'):
        i=n.nodes.new('ShaderNodeTexImage');i.name='GR';i.image=D.images.load(tx('grass'),check_existing=True);tc=n.nodes.new('ShaderNodeTexCoord');mp=n.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(60,42,1);n.links.new(tc.outputs['UV'],mp.inputs[0]);n.links.new(mp.outputs[0],i.inputs[0]);mx=n.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=.85
        g=n.nodes.new('ShaderNodeBrightContrast');g.inputs[1].default_value=.75;g.inputs[2].default_value=.1;n.links.new(i.outputs[0],g.inputs[0]);p=n.nodes['Principled BSDF'];n.links.new(n.nodes['TEX'].outputs[0],mx.inputs[6]);n.links.new(g.outputs[0],mx.inputs[7]);n.links.new(mx.outputs[2],p.inputs['Base Color'])
    return plane(121,84,m,(0,0,0),(0,0,90))
def blades(cx,cy,r,n=9000,h=.045,c='#4f9a3c',seed=1):
    """real grass blades round a spot, for low cameras"""
    g=np.random.default_rng(seed);a=g.random(n)*6.283;d=np.sqrt(g.random(n))*r;x=cx+np.cos(a)*d;y=cy+np.sin(a)*d;t=g.random(n)*6.283;w=.0035;hh=h*(.6+.8*g.random(n));lx=g.normal(0,.018,n);ly=g.normal(0,.018,n)
    v=np.stack([np.stack([x-np.cos(t)*w,y-np.sin(t)*w,np.zeros(n)],1),np.stack([x+np.cos(t)*w,y+np.sin(t)*w,np.zeros(n)],1),np.stack([x+lx,y+ly,hh],1)],1).reshape(-1,3);me=D.meshes.new('blades');me.from_pydata(v.tolist(),[],[(3*i,3*i+1,3*i+2) for i in range(n)]);return obj(me,mat(c,.8,spec=.1,key='bl'+c))
def goal(y=52.5,side=1,square=False,post='#f4f4f2',back=True):
    """a goal on the line at y; side=1: the net is behind it (towards +y)"""
    m=mat(post,.45,key='post'+post);r=.06;o=[];W2,H=3.66,2.44
    if square: o+=[box((.12,.12,H+.06),m,(s*(W2+.06),y,(H+.06)/2)) for s in(-1,1)]+[box((2*W2+.24,.12,.12),m,(0,y,H+.06))]
    else: o+=[cyl(r,H+r,m,(s*(W2+r),y,(H+r)/2)) for s in(-1,1)]+[cyl(r,2*W2+4*r,m,(0,y,H+r),(0,90,0))]
    nm=mat(tex=tx('net'),alpha='tex',clip=False,rough=1,spec=0,key='net');nm.blend_method='BLEND';nm.show_transparent_back=True;nm.shadow_method='NONE';d,dt=2.1,.9;f=.11*8;q=side
    def quad(v,u,w): me=mesh(v,[(0,1,2,3)],[(0,0),(u,0),(u,w),(0,w)]);o.append(obj(me,nm))
    A=[(-W2,y+q*dt,H),(W2,y+q*dt,H),(W2,y+q*d,0),(-W2,y+q*d,0)];(quad(A,2*W2/f,2.75/f) if back else None);quad([(-W2,y,H),(W2,y,H),(W2,y+q*dt,H),(-W2,y+q*dt,H)],2*W2/f,dt/f)
    for s in(-1,1): me=mesh([(s*W2,y,0),(s*W2,y+q*d,0),(s*W2,y+q*dt,H),(s*W2,y,H)],[(0,1,2,3)],[(0,0),(d/f,0),(dt/f,H/f),(0,H/f)]);o.append(obj(me,nm))
    o+=[tube([(s*W2,y,H),(s*W2,y+q*dt,H),(s*W2,y+q*d,0)],.02,m) for s in(-1,1)];return o
class Ball:
    def __init__(s,kind='ball_classic',r=.11,rough=.35): s.r=r;s.o=sph(r,mat(tex=tx(kind),rough=rough,spec=.4,key=kind),seg=20);s.o.rotation_mode='QUATERNION';me=s.o.data;s._uv(me)
    def _uv(s,me):
        l=me.uv_layers.new() if not me.uv_layers else me.uv_layers[0]
        for p in me.polygons:
            c=p.center;ph=math.atan2(c.y,c.x)
            for li in p.loop_indices: v=me.vertices[me.loops[li].vertex_index].co;a=math.atan2(v.y,v.x);a+=6.28319*round((ph-a)/6.28319);l.data[li].uv=((a/6.28319)%1. if False else a/6.28319+.5,math.acos(max(-1,min(1,v.z)))/-3.14159+1.)
    def at(s,p,spin=None): 
        s.o.location=p
        if spin: s.o.rotation_quaternion=Quaternion(Vector(spin[:3]).normalized(),spin[3])
        return s
def arc(a,b,h,x):
    """a thrown or kicked ball: from a to b, h metres above the straight line at the top"""
    p=mix(Vector(a),Vector(b),x) if False else Vector(a).lerp(Vector(b),x);p.z+=4*h*x*(1-x);return p
def terrace(x0,x1,y,rows=10,face=-1,crowd=('crowd37_0','crowd37_1','crowd37_2'),step=(.8,.42),z0=.9,c='#8d8a84',each=22.,fade=1.):
    """steps with a row of people on each. runs along x, faces -y (face=-1) or +y. returns the rows, to bounce them"""
    R=[];L=x1-x0;mc=mat(c,.95,key='conc'+c);box((L,.3,z0+.2),mc,((x0+x1)/2,y,(z0+.2)/2))
    for i in range(rows):
        yy=y-face*(.35+i*step[0]);z=z0+i*step[1];box((L,step[0],.1),mc,((x0+x1)/2,yy,z-.05));t=crowd[i%len(crowd)];m=mat(tex=tx(t),alpha='tex',clip=True,rough=1,spec=0,key=t);n=max(1,round(L/each));u=(i*.37)%1
        for k in range(n): o=plane(L/n,L/n/8,m,(x0+(k+.5)*L/n,yy,z+L/n/16),(90,0,0 if face<0 else 180),uv=(u,0,u+1,1));R.append((o,z+L/n/16,i*1.7+k*2.3))
    return R
def bounce(R,t,a=.05,f=1.6):
    for o,z,p in R: o.location.z=z+a*abs(math.sin(t*f*3.1416+p))
def fogcards(n,area,z=(1,3),size=(9,14),seed=1,c='#ffffff',a=.5):
    g=random.Random(seed);C=[]
    m=D.materials.new('fc');m.use_nodes=True;q=m.node_tree;q.nodes.clear();o=q.nodes.new('ShaderNodeOutputMaterial');i=q.nodes.new('ShaderNodeTexImage');i.image=D.images.load(tx('fogcard'),check_existing=True);e=q.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=col(c);tr=q.nodes.new('ShaderNodeBsdfTransparent');mx=q.nodes.new('ShaderNodeMixShader');mu=q.nodes.new('ShaderNodeMath');mu.operation='MULTIPLY';mu.inputs[1].default_value=a;q.links.new(i.outputs[1],mu.inputs[0]);q.links.new(mu.outputs[0],mx.inputs[0]);q.links.new(tr.outputs[0],mx.inputs[1]);q.links.new(e.outputs[0],mx.inputs[2]);q.links.new(mx.outputs[0],o.inputs[0]);m.blend_method='BLEND';m.shadow_method='NONE'
    for k in range(n): x,y=g.uniform(area[0],area[1]),g.uniform(area[2],area[3]);w=g.uniform(*size);C.append((plane(w,w*.55,m,(x,y,g.uniform(*z)),(90,0,g.uniform(-14,14))),x,g.uniform(.4,1.1)*(1 if g.random()<.5 else -1)))
    return C
def drift(C,t):
    for o,x,v in C: o.location.x=x+v*t
def helmet():
    """a British policeman's helmet"""
    r=D.objects.new('helmet',None);kib.S.collection.objects.link(r);b=mat('#10131c',.55,key='helm');P=[(0,.215),(.05,.205),(.10,.185),(.15,.15),(.19,.105),(.215,.055),(.225,.0)];v=[];f=[];n=28
    for z,q in P:
        for k in range(n): a=k/n*6.2832;v.append((math.cos(a)*q*.80,math.sin(a)*q*.94,z))
    for i in range(len(P)-1):
        for k in range(n): f.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    obj(mesh(v,f),b,parent=r,smooth=True);o=cyl(.245,.018,b,parent=r);o.scale=(.82,.98,1);sph(.022,mat('#c9ccd2',.25,1,key='sil'),(0,0,.235),parent=r);cyl(.047,.02,mat('#c9ccd2',.25,1,key='sil'),(0,-.158,.095),(72,0,0),seg=8,parent=r);cyl(.022,.024,mat('#1c3f94',.4,key='bdg'),(0,-.166,.097),(72,0,0),seg=16,parent=r);return r
def title3d(t,size,loc,c='#ffffff',edge='#0b2f4a',depth=.12,rot=(90,0,0)):
    """clean lettering: a flat bright face on a dark block"""
    r=D.objects.new('title',None);kib.S.collection.objects.link(r);r.location=loc;r.rotation_euler=[math.radians(a-(90 if i==0 else 0)) for i,a in enumerate(rot)]
    f=words3d(t,size,flat(c,1.),(0,-depth-.012*size,0),(90,0,0),0,parent=r);b=words3d(t,size,mat(edge,.6,key='te'+edge),(0,0,0),(90,0,0),depth,parent=r);b.data.bevel_depth=.0;b.data.offset=.035*size;return r
class Tears:
    """cartoon tears of laughter, off both eyes"""
    def __init__(s,m,n=5): s.m=m;s.o=[(sph(.016,mat('#7fdcff',.15,glow=.35,spec=.8,key='tear'),seg=8),sd,k/n) for k in range(n) for sd in(-1,1)]
    def at(s,t):
        p=s.m.joint('Head');a=s.m.root.rotation_euler.z
        for o,sd,u0 in s.o: u=(t*1.7+u0+(.13 if sd>0 else 0))%1;x=sd*(.06+.20*u);y=-.17+.03*u;o.location=(p.x+x*math.cos(a)-y*math.sin(a),p.y+x*math.sin(a)+y*math.cos(a),p.z+.02+.16*u-.42*u*u);o.scale=[.016*(1.1-u*.5)]*3
def cyc(c='#1fa4d8',floor=None):
    """the bright 'explain it' studio: one curved coloured wall"""
    m=mat(floor or c,.75,spec=.1,key='cyc'+c);v=[];f=[];n=14;X=14
    P=[(-14,0)]+[(3+4*math.sin(a/n*1.5708),4-4*math.cos(a/n*1.5708)) for a in range(n+1)]+[(7,16)]
    for y,z in P: v+=[(-X,y,z),(X,y,z)]
    for i in range(len(P)-1): f.append((2*i,2*i+1,2*i+3,2*i+2))
    return obj(mesh(v,f),m,smooth=True)
# ---------------------------------------------------------------- a modern ground, arrows, trails, signs that follow the camera
def under(objs,rz=0,loc=(0,0,0)):
    """hang things on one handle, turned rz degrees"""
    r=D.objects.new('grp',None);kib.S.collection.objects.link(r)
    for o in objs: o.parent=r
    r.rotation_euler=(0,0,math.radians(rz));r.location=loc;return r
def stand(side='N',rows=11,crowd=('crowd_blue_0','crowd_mixed_0','crowd_blue_1','crowd_mixed_1'),half=None,board='#12305f',ink='#ffffff',text='KNOWITBALL',roof=True,each=15.):
    """one stand with a crowd, a lit board along the front and a roof. side N (+y goal), S, E (+x), W. returns the rows for bounce()"""
    d,L,rz={'N':(60.,34,0),'S':(60.,34,180),'E':(41.,56,-90),'W':(41.,56,90)}[side];L=half or L;b4=set(D.objects)
    R=terrace(-L,L,d+1.2,rows,crowd=crowd,z0=1.15,c='#5d6675',each=each);k=int(2*L//8)
    for i in range(k+1): x=-L+4+i*8.; (box((7.9,.1,.95),mat(board,.5,glow=.35,key='bd'+board),(x,d,.5)),words3d(text,.74,flat(ink,1.,fog=True),(x,d-.06,.5),depth=0)) if x<L else None
    if roof: box((2*L+4,9,.35),mat('#39424f',.8,key='roof'),(0,d+6.5,1.15+rows*.42+4.2));box((2*L+4,.25,.5),flat('#f4fbff',1.25,fog=True),(0,d+2.1,1.15+rows*.42+4.1))
    box((2*L+6,.4,14),mat('#2b3442',.9,key='bkw'),(0,d+2.2+rows*.8,7));under([o for o in D.objects if o not in b4 and o.parent is None],rz);return R
def lamps(pts=((-46,64),(46,64),(-46,-64),(46,-64)),h=24):
    for x,y in pts:
        cyl(.35,h,mat('#59616c',.6,key='pyl'),(x,y,h/2),r2=.2,seg=10);a=math.degrees(math.atan2(-x,y)) if False else (0 if y>0 else 180)
        for i in range(4):
            for j in range(3): cyl(.55,.3,flat('#fffbe8',1.9),(x+(i-1.5)*1.3,y-.4*(1 if y>0 else -1),h+.4+j*1.25),(90,0,0),seg=14)
class Trail:
    """a glowing line along a path that grows from its start; at(b) or at(b,a): show from a to b (0..1)"""
    def __init__(s,pts,r=.12,c='#ffe14a',glow=1.15,alpha=None): s.o=tube(pts,r,flat(c,glow,alpha));s.c=s.o.data;s.c.bevel_factor_mapping_start=s.c.bevel_factor_mapping_end='SPLINE';s.c.use_fill_caps=True
    def at(s,b,a=0.): s.o.hide_render=b<=a+.002;s.c.bevel_factor_start=max(0,a);s.c.bevel_factor_end=min(1,b);return s
def arrow(L=1.6,w=.34,hd=.62,m=None,t=.12):
    """a fat flat arrow along +x, tail at 0, lying in the xy plane"""
    q=L-hd;P=[(0,-w/2),(q,-w/2),(q,-hd*.62),(L,0),(q,hd*.62),(q,w/2),(0,w/2)];n=len(P);v=[(x,y,t/2) for x,y in P]+[(x,y,-t/2) for x,y in P];f=[(0,1,5,6),(2,3,4),(n+6,n+5,n+1,n),(n+4,n+3,n+2)]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)];return obj(mesh(v,f),m or flat('#ffffff',1.05))
def stick(o,u,v,d=1.,s=1.,rot=0):
    """pin a thing to the picture: u,v from -1 to 1 (right, up), d metres in front of the camera, s = size at one metre"""
    c=kib.S.camera;h=d*12./c.data.lens;q=c.rotation_quaternion;o.rotation_mode='QUATERNION';o.location=c.location+q@Vector((u*h*kib.S.render.resolution_x/kib.S.render.resolution_y,v*h,-d));o.rotation_quaternion=q@Quaternion((0,0,1),math.radians(rot));k=s*h*2;o.scale=(k,)*3
class SoftNet:
    """the back of a goal net that gives when the ball hits it. at(x,z,how far)"""
    def __init__(s,y=52.5,side=1,W2=3.66,H=2.44,d=2.1,dt=.9,nx=44,nz=20):
        s.y=y;s.q=side;s.nx,s.nz=nx,nz;V=[];uv=[];f=.11*8;ln=math.hypot(H,d-dt)
        for j in range(nz+1):
            for i in range(nx+1): a=i/nx;b=j/nz;V.append((-W2+2*W2*a,y+side*(d+(dt-d)*b),H*b));uv.append((2*W2*a/f,ln*b/f))
        F=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(nz) for i in range(nx)];s.me=mesh(V,F,uv);s.V=np.array(V,np.float32);s.o=obj(s.me,_MATS_net())
        s.n=np.array([0,side*H,(d-dt)],np.float32)/ln
    def at(s,x,z,a,w=.62):
        V=s.V.copy();r=(V[:,0]-x)**2+((V[:,2]-z)*1.05)**2;k=a*np.exp(-r/(2*w*w))*(1-.55*(V[:,2]/2.44)**6);V+=k[:,None]*s.n[None];s.me.vertices.foreach_set('co',V.ravel());s.me.update()
def _MATS_net():
    m=mat(tex=tx('net'),alpha='tex',clip=False,rough=1,spec=0,key='net');m.blend_method='BLEND';m.show_transparent_back=True;m.shadow_method='NONE';return m
# ---------------------------------------------------------------- the Moon
G_MOON=1.62
def hop(t,h,t0=0.):
    """height of a jump of h metres on the Moon, t seconds after take-off (it takes 2*sqrt(2h/1.62) s)"""
    T=2*math.sqrt(2*h/G_MOON);x=t-t0;return max(0,math.sqrt(2*G_MOON*h)*x-.5*G_MOON*x*x) if 0<=x<=T else 0.
def space(sun=(-9,-12,8),e=3.6,fill=.9,amb='#1d2438',far=600):
    sky(amb,strength=1.);kib.FOG[0]=None;m=mat(tex=tx('stars'),glow=1.15,rough=1,spec=0,fog=False,key='stars');m.shadow_method='NONE';kib.S.camera.data.clip_end=max(900,far*2.2);o=sph(far,m,(0,0,0),seg=24);o.data.flip_normals();light('SUN',sun,(0,0,0),e,'#fffdf6',angle=.01);light('SUN',(-sun[0],sun[1]*.6,6),(0,0,0),fill,'#a9c4ff',shadow=False)
def earth(loc,r,turn=0.):
    m=mat(tex=tx('earth'),glow=.62,rough=1,spec=0,rim=(1.1,'#7fc4ff'),key='earth');m.shadow_method='NONE';o=sph(r,m,loc,seg=32);me=o.data;l=me.uv_layers.new()
    for p in me.polygons:
        c=p.center;ph=math.atan2(c.y,c.x)
        for li in p.loop_indices: v=me.vertices[me.loops[li].vertex_index].co;a=math.atan2(v.y,v.x);a+=6.28319*round((ph-a)/6.28319);l.data[li].uv=(a/6.28319+.5,math.acos(max(-1,min(1,v.z)))/-3.14159+1.)
    o.rotation_euler=(.35,.2,turn);return o
def _craters(X,Y,seed,n,area,size,flat=(46,62)):
    g=np.random.default_rng(seed);Z=np.zeros_like(X)
    for _ in range(n):
        x,y=g.uniform(-area,area,2);r=g.uniform(*size)*(1 if g.random()<.8 else 1.9);d=np.hypot(X-x,Y-y)/r;Z+=np.where(d<1,-.20*r*(1-d*d),0)+.085*r*np.exp(-((d-1)/.2)**2)
    m=np.clip(np.maximum((np.abs(X)-flat[0])/14,(np.abs(Y)-flat[1])/14),0,1);return Z*m*m*(3-2*m)
def moonland(pitchy=True,seed=3,ups=1.):
    """dust, craters and far hills, flat in the middle for a pitch"""
    m=mat(tex=tx('moon'),rough=1,spec=0,key='moon')
    def grid(a,n,seed,k,size,far=False,hole=None):
        q=np.linspace(-a,a,n);X,Y=np.meshgrid(q,q);Z=_craters(X,Y,seed,k,a,size)-.03
        if far: d=np.hypot(X,Y);Z=Z+np.clip((d-260)/300,0,1)**1.5*(38+26*np.sin(X*.013+1)+22*np.sin(Y*.017+X*.006))*ups-np.where(d<150,1.2,0)
        i=np.arange((n-1)*(n-1));r,c=i//(n-1),i%(n-1);f=np.stack([r*n+c,r*n+c+1,(r+1)*n+c+1,(r+1)*n+c],1);me=D.meshes.new('land');me.from_pydata(np.stack([X.ravel(),Y.ravel(),Z.ravel()],1).tolist(),[],f.tolist());l=me.uv_layers.new();s=26. if not far else 90.;uv=np.stack([X.ravel(),Y.ravel()],1)/s;l.data.foreach_set('uv',uv[f.ravel()].ravel());o=obj(me,m,smooth=True);return o
    O=[grid(150,151,seed,70,(3,11)),grid(560,113,seed+1,46,(18,60),True)]
    if pitchy: O.append(plane(121,84,mat(tex=tx('pitch_moon'),rough=1,spec=0,key='pm'),(0,0,.0),(0,0,90)))
    return O
WHITE_=dict(shirt='#eceef2',trim='#d8232f',shorts='#eceef2',socks='#eceef2',legs='#eceef2',boots='#d8232f',gloves='#d8232f',long=True,pattern='band:.055',second='#d8232f',chest=None)
ORNG_=dict(shirt='#ff7d1f',trim='#1d2433',shorts='#ff7d1f',socks='#ff7d1f',legs='#ff7d1f',boots='#1d2433',gloves='#f4f4f4',long=True,pattern='band:.055',second='#f4f4f4',chest=None)
class Astro(Man):
    """a footballer in a space suit: bubble helmet and a pack that follow him. at() first, then pose()"""
    def __init__(s,body='toon-p1',team=WHITE_,ring='#f2f4f8',**k):
        super().__init__(body,**{**team,**k});r=D.objects.new('hel',None);kib.S.collection.objects.link(r);s.hel=r;gl=mat('#e6f5ff',.04,alpha=.06,spec=1.,rim=(.75,'#dff1ff'),key='glass');wm=mat(ring,.35,key='ring'+ring)
        sph(.252,gl,(0,0,0),seg=20,parent=r);c=tube([(math.cos(a/36*6.2832)*.175,math.sin(a/36*6.2832)*.165,-.185) for a in range(36)],.034,wm,True);c.parent=r
        for a0,a1,z0 in ((2.35,2.95,.10),(2.5,2.75,.03)): h=tube([(math.cos(a0+(a1-a0)*i/10)*.24*math.cos(z0*4),-abs(math.sin(a0+(a1-a0)*i/10))*.24*math.cos(z0*4)-.02,z0+.03) for i in range(11)],.0055,flat('#ffffff',1.1,.85));h.parent=r
        p=D.objects.new('pack',None);kib.S.collection.objects.link(p);s.pk=p;box((.36,.18,.50),wm,(0,0,0),bev=.045,parent=p);box((.22,.03,.10),mat('#1d2433',.4,key='pkd'),(0,.095,.10),parent=p);sph(.018,flat('#ff4b3a',1.3),(.07,.115,.10),seg=8,parent=p);sph(.018,flat('#7dff6a',1.3),(.02,.115,.10),seg=8,parent=p)
    def pose(s,*a,**k): super().pose(*a,**k);s.gear();return s
    def gear(s):
        s.on(s.hel,'Head',(0,-.022,.115));s.hel.scale=s.pk.scale=(s.scale,)*3;s.on(s.pk,'Spine01',(0,.235,.02));return s
    def see(s,on): super().see(on);show(s.hel,on);show(s.pk,on)
class Dust:
    """puffs of moon dust that fly in clean arcs (no air to hang in)"""
    def __init__(s,n=34,seed=1,c='#c9c9cf',r=.026): g=random.Random(seed);s.o=[(sph(r*g.uniform(.3,1.2),mat(c,1,spec=0,key='dst'),(0,0,-9),seg=6),g.uniform(-1,1),g.uniform(-1,1),g.uniform(.5,1.6)) for _ in range(n)]
    def at(s,p,t,v=1.):
        for o,x,y,z in s.o: q=p[2]+z*v*t-.81*t*t;o.location=(p[0]+x*v*t*.7,p[1]+y*v*t*.7,q if t>0 and q>0 else -9)
# ---------------------------------------------------------------- a small sunny ground: palms, a wooden scoreboard, ticks and crosses
def palm(x,y,h=7.,seed=1):
    g=random.Random(seed);tr=mat('#8a6a46',.9,key='palmt');lf=[mat(c,.7,spec=.2,key='pl'+c) for c in('#2f8f3e','#3fa64a','#277a37')];bx=g.uniform(-.9,.9);by=g.uniform(-.5,.5);P=[Vector((x+bx*(i/9)**2,y+by*(i/9)**2,h*i/9)) for i in range(10)]
    for i in range(9): d=P[i+1]-P[i];o=cyl(.17-.008*i,d.length*1.04,tr,(P[i]+P[i+1])/2,r2=.15-.008*i,seg=9);o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y')
    t=P[-1]
    for k in range(11):
        a=k/11*6.283+g.uniform(-.2,.2);L=g.uniform(2.3,3.1);v=[];f=[]
        for j in range(8): u=j/7;r=L*u;z=.55*math.sin(u*2.2)-1.5*u*u*u;w=.34*math.sin(3.1416*min(1,.12+u*.88))+.02;c=t+Vector((math.cos(a)*r,math.sin(a)*r,z));s_=Vector((-math.sin(a),math.cos(a),0))*w;v+=[tuple(c-s_-Vector((0,0,w*.45))),tuple(c),tuple(c+s_-Vector((0,0,w*.45)))]
        for j in range(7): q=j*3;f+=[(q,q+1,q+4,q+3),(q+1,q+2,q+5,q+4)]
        obj(mesh(v,f),lf[k%3],smooth=False)
    for k in range(3): sph(.13,mat('#7a4a22',.7,key='coco'),(t.x+.18*math.cos(k*2.1),t.y+.18*math.sin(k*2.1),t.z-.16),seg=8)
def scoreboard(loc,ca,cb,states,size=1.,rot=0):
    """a wooden board: two shirt colours, the score, the clock. states=[(score a, score b, clock)...]; call the result with (i) to show one"""
    r=D.objects.new('sb',None);kib.S.collection.objects.link(r);r.location=loc;r.scale=(size,)*3;r.rotation_euler=(0,0,math.radians(rot));wd=mat(tex=tx('wood'),uvscale=(1.4,.8),rough=.8,key='sbw');dk=mat('#1d2a24',.8,key='sbd');wt=flat('#fdfbf2',1.)
    box((6.4,.3,4.2),wd,(0,.2,0),bev=.05,parent=r);box((6.0,.1,3.8),dk,(0,.03,0),parent=r);[box((.28,.28,6),wd,(q*2.7,.3,-4.4),parent=r) for q in(-1,1)]
    for q,c in((-1,ca),(1,cb)): m=mat(c,.8,key='sbs'+c);box((.86,.06,.92),m,(q*2.05,-.06,1.1),parent=r);[box((.40,.05,.34),m,(q*2.05+s*.52,-.06,1.36),(0,s*24,0),parent=r) for s in(-1,1)]
    S_=[]
    for a,b,c in states: S_.append([words3d(str(a),2.0,wt,(-2.05,-.08,-.55),depth=0,parent=r),words3d(str(b),2.0,wt,(2.05,-.08,-.55),depth=0,parent=r),words3d(c,.78,flat('#ffd84a',1.05),(0,-.08,1.15),depth=0,parent=r)])
    box((.7,.05,.16),wt,(0,-.06,-.5),parent=r)
    def show_(i): [show(o,k==i) for k,g in enumerate(S_) for o in g]
    show_(0);show_.root=r;return show_
def tick(size=1.,c='#38d66b'): return under([box((.36*size,.17*size,.12*size),flat(c,1.1),(-.17*size,-.02,-.07*size),(0,45,0)),box((.80*size,.17*size,.12*size),flat(c,1.1),(.20*size,-.02,.10*size),(0,-50,0))])
def cross(size=1.,c='#ff4b3a'): return under([box((.86*size,.17*size,.12*size),flat(c,1.1),(0,-.02,0),(0,a,0)) for a in(45,-45)])
def lab(): kib.FOG[0]=None;sky('#7fd8f2','#1b98cf',1.);cyc('#1ca6d9');light('AREA',(-3.5,-3,5),(0,0,1.3),420,'#ffffff',2.4);light('AREA',(4,-2,2.5),(0,0,1.3),120,'#d5f0ff',2.,shadow=False)
def pop(o,t,t0,d=.22,s=1.):
    """a thing that jumps into the picture at t0"""
    k=out(rng(t,t0,t0+d));show(o,t>t0);o.scale=(max(.01,s*(k+.12*math.sin(3.1416*k))),)*3
