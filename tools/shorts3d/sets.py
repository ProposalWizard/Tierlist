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
def goal(y=52.5,side=1,square=False,post='#f4f4f2',netc=None):
    """a goal on the line at y; side=1: the net is behind it (towards +y)"""
    m=mat(post,.45,key='post'+post);r=.06;o=[];W2,H=3.66,2.44
    if square: o+=[box((.12,.12,H+.06),m,(s*(W2+.06),y,(H+.06)/2)) for s in(-1,1)]+[box((2*W2+.24,.12,.12),m,(0,y,H+.06))]
    else: o+=[cyl(r,H+r,m,(s*(W2+r),y,(H+r)/2)) for s in(-1,1)]+[cyl(r,2*W2+4*r,m,(0,y,H+r),(0,90,0))]
    nm=mat(tex=tx('net'),alpha='tex',clip=False,rough=1,spec=0,key='net');nm.blend_method='BLEND';nm.show_transparent_back=True;nm.shadow_method='NONE';d,dt=2.1,.9;f=.11*8;q=side
    def quad(v,u,w): me=mesh(v,[(0,1,2,3)],[(0,0),(u,0),(u,w),(0,w)]);o.append(obj(me,nm))
    A=[(-W2,y+q*dt,H),(W2,y+q*dt,H),(W2,y+q*d,0),(-W2,y+q*d,0)];quad(A,2*W2/f,2.75/f);quad([(-W2,y,H),(W2,y,H),(W2,y+q*dt,H),(-W2,y+q*dt,H)],2*W2/f,dt/f)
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
