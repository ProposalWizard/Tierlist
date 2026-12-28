# the physics: blender -b -P sim.py -- <seed> [half-time opening second]. Bullet, real rolling marbles. Saves where every marble is, 60 times a second.
import bpy,sys,os,math,random,json,numpy as np;D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D);import track as K
from mathutils import Vector,Matrix,Quaternion
A=sys.argv[sys.argv.index('--')+1:];seed=int(A[0]);WK=D+'/../../../../.recordings/last-to-win/marbles';FPS=60;MAX=66
def sim(open_half=None,maxt=MAX,stop_at_half=False):
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.fps=FPS;S.frame_start=1;S.frame_end=MAX*FPS;S.gravity=(0,0,-30);bpy.ops.rigidbody.world_add();w=S.rigidbody_world;w.substeps_per_frame=9;w.solver_iterations=14;w.point_cache.frame_end=MAX*FPS;rg=random.Random(seed)
    def add(o,typ,shape,fr=.35,re=.25,anim=False,mass=1.):
        S.collection.objects.link(o) if o.name not in S.collection.objects else None;bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.rigidbody.object_add(type=typ);b=o.rigid_body;b.collision_shape=shape;b.friction=fr;b.restitution=re;b.kinematic=anim;b.mass=mass;b.use_margin=True;b.collision_margin=.0 if shape=='SPHERE' else .02;o.select_set(False);return o
    def mesh(n,V,F): m=bpy.data.meshes.new(n);m.from_pydata([tuple(v) for v in V],[],F);m.update();return bpy.data.objects.new(n,m)
    V,F,_=K.shell(extra=3.2);T_=[t for f in F for t in((f[0],f[1],f[2]),(f[0],f[2],f[3]))];add(mesh('track',V,T_),'PASSIVE','MESH',.40,.15)
    def box(n,c,ax,h):   # a box: centre, its three directions, half sizes
        x,y,z=[Vector(a).normalized()*s for a,s in zip(ax,h)];c=Vector(c);v=[c+x*i+y*j+z*k for i in(-1,1) for j in(-1,1) for k in(-1,1)];f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)];return mesh(n,v,f)
    e=K.fr(0);add(box('back',K.at(.2,0,1.5),(e[1],e[2],e[3]),(.2,3.4,2.2)),'PASSIVE','CONVEX_HULL')
    e=K.fr(K.LEN-.5);add(box('net',K.at(K.LEN-.2,0,1.6),(e[1],e[2],e[3]),(.25,5.5,3.)),'PASSIVE','CONVEX_HULL',.9,.02)
    for i,(s,x) in enumerate(K.PEG):
        m=bpy.data.meshes.new('p');import bmesh;b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=2,radius=.62);b.to_mesh(m);o=bpy.data.objects.new('peg',m);o.location=K.at(s,x,.55);add(o,'PASSIVE','SPHERE',.2,.55)
    a,b=K.ISL;n=int((b-a)/1.);V=[];F=[]
    for q in range(n+1):
        s=a+q;t=q/n;hw=.95*math.sin(math.pi*min(1,max(.03,t)))**.6+.05
        for x,z in((-hw,-.2),(hw,-.2),(hw,1.25),(-hw,1.25)): V.append(K.at(s,x,z))
    for q in range(n):
        for j in range(4): k=(j+1)%4;F+= [(q*4+j,q*4+k,(q+1)*4+k),(q*4+j,(q+1)*4+k,(q+1)*4+j)]
    F+=[(0,2,1),(0,3,2),(n*4,n*4+1,n*4+2),(n*4,n*4+2,n*4+3)];add(mesh('isl',V,F),'PASSIVE','MESH',.2,.3)
    for s,x,l,sp in K.SPIN:
        p,t,r,u,_=K.fr(s);o=box('sp',(0,0,0),((1,0,0),(0,1,0),(0,0,1)),(l,.13,.42));M=Matrix((r,t,u)).transposed().to_quaternion();o.rotation_mode='QUATERNION';o.location=K.at(s,x,.62)
        pq=None
        for f in range(1,MAX*FPS+1,4):
            q_=M@Quaternion((0,0,1),sp*f/FPS)
            if pq is not None and q_.dot(pq)<0: q_.negate()
            pq=q_.copy();o.rotation_quaternion=q_;o.keyframe_insert('rotation_quaternion',frame=f)
        for c in o.animation_data.action.fcurves:
            for k in c.keyframe_points: k.interpolation='LINEAR'
        add(o,'PASSIVE','CONVEX_HULL',.2,.35,True)
    def gate(n,s,topen):
        p,t,r,u,wd=K.fr(s);o=box(n,(0,0,0),(t,r,u),(.16,wd+.1,2.9));P=Vector(K.at(s,0,2.6));f=int(topen*FPS)
        for fr,dz in((1,0),(max(2,f),0),(max(3,f)+9,9)): o.location=P+Vector(u)*dz;o.keyframe_insert('location',frame=fr)
        add(o,'PASSIVE','CONVEX_HULL',.2,.1,True)
    gate('g0',K.GATE0,1.6);gate('g1',K.HALF,open_half if open_half else 900)
    p,t,r,u,_=K.fr(K.KEEP);o=box('keep',(0,0,0),(t,r,u),(.35,K.KW/2,1.4));P=Vector(K.at(K.KEEP,0,1.3))
    for f in range(1,MAX*FPS+1,3): o.location=P+Vector(r)*K.KAMP*math.sin(f/FPS*2.1);o.keyframe_insert('location',frame=f)
    add(o,'PASSIVE','CONVEX_HULL',.3,.5,True)
    B=[];sl=[(s,x) for s in(4.75,3.65,2.55,1.45) for x in(-1.65,-.55,.55,1.65)]+[(s,x) for s in(4.2,3.1,2.0,1.6) for x in(0.,)];rg.shuffle(sl)
    for q in range(20):
        m=bpy.data.meshes.new('m');import bmesh;b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=2,radius=K.R);b.to_mesh(m);o=bpy.data.objects.new(f'm{q}',m);o.rotation_mode='QUATERNION';s,x=sl[q];o.location=K.at(s+rg.uniform(-.02,.02),x*1.0+rg.uniform(-.02,.02),.62+(1.15 if abs(x)<.01 else 0));add(o,'ACTIVE','SPHERE',.45,.35,mass=1);o.rigid_body.linear_damping=.11;o.rigid_body.angular_damping=.08;B.append(o)
    PO=[];XY=K.C3;prev=[0]*20;first=None;SG=[];LOST={}
    for f in range(1,int(maxt*FPS)):
        S.frame_set(f);row=[];ss=[]
        for q,o in enumerate(B):
            M=o.matrix_world;c=M.translation;k0=prev[q];a_=max(0,k0-6);w_=XY[a_:k0+14];d=((w_-np.array(c))**2).sum(1);k0=a_+int(d.argmin());prev[q]=k0;e_=k0*.5+float(np.dot(np.array(c)-XY[k0],K.T[k0]));ss.append(e_);r=M.to_quaternion();row.append((*c,*r))
        for q in range(20):
            if q not in LOST:
                k_=prev[q];v_=np.array(row[q][:3])-XY[k_];u_=float(v_@K.UP[k_]);x_=float(v_@K.RT[k_])
                if u_<-.5 or u_>9 or abs(x_)>K.W[k_]+1.5: LOST[q]=1;print('LOST',seed,'ball',q,'t',round(f/FPS,2),'s',round(ss[q],1),'up',round(u_,2),'across',round(x_,2),'half width',round(float(K.W[k_]),2))
        PO.append(row);SG.append(ss)
        if stop_at_half and sum(s>K.HALF-9 for s in ss)>=8: return f/FPS
        if first is None and max(ss)>K.KEEP+2.6: first=f/FPS
        if first and f/FPS>first+6.5: break
        if f==20*FPS and max(ss)<80: return None
    return np.array(PO,np.float32),np.array(SG,np.float32),first
import time;t0=time.time();h=sim(stop_at_half=True)
if h is None or isinstance(h,tuple): print('SEED',seed,'stuck');sys.exit()
op=h+2.0;r=sim(op)
if r is None or r[2] is None: print('SEED',seed,'no finish','half',round(h,1),[round(float(x)) for x in sorted(r[1][-1])[::-1]] if r else '');sys.exit()
P,G,first=r;np.savez_compressed(f'{WK}/run_{seed}.npz',P=P,G=G,first=first,half=(h,op));n=int(first*FPS);lead=G.argmax(1);w=int(G[n-1].argmax());ch=[i for i in range(120,n) if lead[i]!=lead[i-1]];z=P[:,:,2];o=np.sort(G[n-1])[::-1]
off=sum(1 for q in range(20) if abs(z[n-1,q]-K.at(G[n-1,q])[2])>4)
print('SEED',seed,'first',round(first,1),'half',round(h,1),'gaps',[round(float(o[0]-o[k]),1) for k in(1,2,3,5,10,19)],'lead changes',len(ch),'last 10s',sum(i>n-600 for i in ch),'winner led',round(float((lead[:n]==w).mean()),2),'fell',off,'took',round(time.time()-t0))
