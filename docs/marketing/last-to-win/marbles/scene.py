# the pictures: blender -b -P scene.py -- <seed> frames=a:b[:step] [size=720] [sm=6] [out=dir]    (EEVEE; helpers from tools/shorts3d/kib.py)
import sys,os,json,math,random,numpy as np;D=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(D+'/../../../..');sys.path[:0]=[D,REPO+'/tools/shorts3d']
import kib,bpy,track as K;from kib import *;from mathutils import Matrix
A=sys.argv[sys.argv.index('--')+1:];seed=int(A[0]);O=dict(a.split('=',1) for a in A[1:]);WK=REPO+'/.recordings/last-to-win/marbles';TX=WK+'/tex/';SURF=REPO+'/.recordings/shorts3d/surf/'
from cams import *            # NAME (who is which marble), the clock and the camera: shared with comp.py
w=int(O.get('size',720));start(w,w*16//9,int(O.get('sm',6)));S=bpy.context.scene;S.eevee.use_ssr=False;S.eevee.gtao_distance=1.2;S.camera.data.clip_end=600;S.eevee.shadow_cascade_size='2048'
sky('#ffb27c','#3a3f96',.80) if '27' not in sys.argv[sys.argv.index('--')+1:][:1] else sky('#3a4a78','#070a18',.62)      # sunset, so the second race does not look like the first
P3=lambda s,x=0,z=0:Vector(K.at(s,x,z))
def uvball(r,m,loc=(0,0,0),n=32):   # a ball that carries its picture
    V=[];F=[];U=[];nu,nv=n,n//2
    for j in range(nv+1):
        for i in range(nu+1): a=i/nu*2*math.pi-math.pi;b=math.pi/2-j/nv*math.pi;V.append((r*math.cos(b)*math.cos(a),r*math.cos(b)*math.sin(a),r*math.sin(b)))
    uv=lambda i,j:(i/nu,1-j/nv)
    for j in range(nv):
        for i in range(nu):
            q=[(i,j),(i,j+1),(i+1,j+1),(i+1,j)]
            if j==0: q=[(i,0),(i,1),(i+1,1)]
            if j==nv-1: q=[(i,j),(i,j+1),(i+1,j)]
            F.append([y*(nu+1)+x for x,y in q]);U+=[uv(x,y) for x,y in q]
    me=bpy.data.meshes.new('ball');me.from_pydata(V,[],F);me.materials.append(m);me.polygons.foreach_set('use_smooth',[True]*len(F));l=me.uv_layers.new();l.data.foreach_set('uv',np.array(U,np.float32).ravel());me.normals_split_custom_set_from_vertices([Vector(v).normalized() for v in V]);me.use_auto_smooth=True;me.update();o=bpy.data.objects.new('ball',me);S.collection.objects.link(o);o.location=loc;return o
def mesh(n,V,F,M,mi=None,sm=True,uv=None):
    m=D_.meshes.new(n);m.from_pydata([tuple(v) for v in V],[],F);[m.materials.append(q) for q in M]
    if mi is not None: m.polygons.foreach_set('material_index',mi)
    if sm: m.polygons.foreach_set('use_smooth',[True]*len(F))
    if uv is not None: l=m.uv_layers.new();l.data.foreach_set('uv',np.array(uv,np.float32).ravel())
    m.update();o=D_.objects.new(n,m);S.collection.objects.link(o);return o
D_=bpy.data
# ---------------- the track: five stretches, five colours, bright lit edges
SEC=[(0,95,'#19c8ff'),(95,190,'#8a5bff'),(190,262,'#ff4fa3'),(262,345,'#ff8a1f'),(345,K.LEN+9,'#ffd23a')] if not DOWN else [(0,95,'#2fd07a'),(95,190,'#ffd23a'),(190,262,'#ff8a1f'),(262,345,'#ff5a2a'),(345,K.LEN+9,'#ff2038')]      # down the table: green, then red
def sec(s): return next(i for i,(a,b,c) in enumerate(SEC) if s<b)
V,F,m=K.shell();fl=mat('#e2e9f8',.55,spec=.3,key='floor');fl2=mat('#bfcbe8',.55,spec=.3,key='floor2');ck=mat('#10131f',.35,key='ck');wall=[mat(c,.30,glow=.10,spec=.5,key='w'+c) for a,b,c in SEC];M=[fl,fl2,ck]+wall;mi=[]
for i in range(K.N-1):
    s=i*.5
    for j in range(m-1):
        mid=abs(j+.5-(m-1)/2)/((m-1)/2)
        if mid>.80: mi.append(3+sec(s))
        elif s<1.2 or 6<=s<7 or K.LEN-6.6<s<K.LEN-5.1: mi.append(2 if (i+j)%2 else 0)
        else: mi.append(1 if int(s/3)%2 else 0)
mesh('track',V,F,M,mi)
U=[];n=9    # its underside, so it has a body
for i in range(K.N):
    W_=K.W[i]+.16
    for a in np.linspace(0,1,n): x=(a*2-1);z=K.WALL*abs(x)**7-.55*(1-abs(x)**5)-.02;U.append(K.C3[i]+K.RT[i]*x*W_+K.UP[i]*z)
mesh('under',U,[(i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1) for i in range(K.N-1) for j in range(n-1)],[mat('#1a2347',.45,spec=.4,key='und')])
for q,(a,b,c) in enumerate(SEC):   # lit rails
    for sd in(-1,1): pts=[tuple(P3(s,0,0)+Vector(K.RT[min(K.N-1,int(s/.5))])*sd*(K.W[min(K.N-1,int(s/.5))]+.08)+Vector(K.UP[min(K.N-1,int(s/.5))])*(K.WALL+.05)) for s in np.arange(a,min(b,K.LEN-.5)+.01,1.)];tube(pts,.13,flat(c,1.25),name=f'rail{q}{sd}',res=3)
pil=mat('#2a3768',.5,key='pil')
for s in np.arange(6,K.LEN-46,11.):   # legs down to the grass, never through a lower stretch
    p=P3(s,0,-.5);d=np.hypot(K.C3[:,0]-p.x,K.C3[:,1]-p.y);low=(K.C3[:,2]<p.z-3)&(d<K.W+1.3)
    if low.any(): continue
    cyl(.34,p.z-.7,pil,(p.x,p.y,(p.z-.7)/2),seg=10);cyl(.4,.6,pil,(p.x,p.y,p.z-1.0),r2=1.0,seg=12)
# ---------------- the ground
gr=[mat('#2f9d49',.9,spec=.1,key='g1'),mat('#278a3f',.9,spec=.1,key='g2')]
for i in range(16): box((5.2,56,.1),gr[i%2],(-39+i*5.2,0,-.05))
box((190,150,.1),mat('#16305a',.9,key='apron'),(0,0,-.14));ln=flat('#f2f6ff',.85)
for a,b in(((-38,-25),(38,-25)),((-38,25),(38,25)),((-38,-25),(-38,25)),((38,-25),(38,25)),((0,-25),(0,25)),((22,-14),(38,-14)),((22,14),(38,14)),((22,-14),(22,14)),((-22,-14),(-38,-14)),((-22,14),(-38,14)),((-22,-14),(-22,14))): x0,y0=a;x1,y1=b;box((abs(x1-x0)+.25,abs(y1-y0)+.25,.02),ln,((x0+x1)/2,(y0+y1)/2,.01))
tube([(8*math.cos(t),8*math.sin(t),.02) for t in np.linspace(0,2*math.pi,48)],.12,ln,closed=True)
# ---------------- the stands: rows and rows of people, all the way round
CR=['crowd_red_0','crowd_blue_0','crowd_mixed_0','crowd_yellow_0','crowd_mixed_1','crowd_blue_1','crowd_red_1','crowd_yellow_1'];CR=[c for c in CR if os.path.exists(SURF+c+'.png')];cm=[]
for c in CR:
    q=mat(tex=SURF+c+'.png',alpha='tex',clip=True,rough=1,spec=0,glow=.38,key='cr'+c);cm.append(q)
rows=26;st=mat('#223058',.95,key='step');VV=[[] for _ in CR];FF=[[] for _ in CR];UV=[[] for _ in CR];sv=[];sf=[];rr=random.Random(3);NS=40
E_=lambda i,t:((66+i*2.0)*math.cos(t),(52+i*2.0)*math.sin(t),2.4+i*2.05)
for i in range(rows):
    for k in range(NS):
        t0,t1=k*2*math.pi/NS,(k+1)*2*math.pi/NS;a=E_(i,t0);b=E_(i,t1);L_=math.hypot(a[0]-b[0],a[1]-b[1]);h=L_/8*1.75;c=(k//5+(i//9))%len(CR) if rr.random()<.85 else rr.randrange(len(CR));u=rr.random();j=len(VV[c]);VV[c]+=[a,b,(b[0],b[1],b[2]+h),(a[0],a[1],a[2]+h)];FF[c].append((j,j+1,j+2,j+3));UV[c]+=[(u,0),(u+.58,0),(u+.58,1),(u,1)]
        q=len(sv);a2=E_(i+1,t0);b2=E_(i+1,t1);sv+=[(a[0],a[1],a[2]-.1),(b[0],b[1],b[2]-.1),(b2[0],b2[1],b[2]-.1),(a2[0],a2[1],a[2]-.1),(a2[0],a2[1],a2[2]-.1),(b2[0],b2[1],b2[2]-.1)];sf+=[(q,q+1,q+2,q+3),(q+3,q+2,q+5,q+4)]
crowd=[mesh('crowd'+str(c),VV[c],FF[c],[cm[c]],sm=False,uv=UV[c]) for c in range(len(CR)) if VV[c]];mesh('steps',sv,sf,[st],sm=False)
bd=[flat('#0f2f8f',.8),flat('#8f0f2f',.8)]
for k in range(NS): t0,t1=k*2*math.pi/NS,(k+1)*2*math.pi/NS;a=E_(-.6,t0);b=E_(-.6,t1);mesh('bd',[(a[0],a[1],0),(b[0],b[1],0),(b[0],b[1],3.0),(a[0],a[1],3.0)],[(0,1,2,3)],[bd[k%2]],sm=False)
for k in range(0,NS,2): t=(k+.5)*2*math.pi/NS;p=E_(-.7,t);words3d('KNOWITBALL' if k%4==0 else ('WHO WINS THE LEAGUE?' if not DOWN else 'WHO GOES DOWN?'),1.7 if k%4==0 else 1.25,flat('#ffffff',1.),(p[0],p[1],.9),rot=(90,0,math.degrees(math.atan2(p[1]/52**2,p[0]/66**2))-90),depth=0)
tw=mat('#3a4677',.6,key='tw');lp=flat('#fffbe6',5.)
for t in(38,142,218,322):
    x,y=122*math.cos(math.radians(t)),106*math.sin(math.radians(t));cyl(1.1,82,tw,(x,y,41),seg=10);R_=math.degrees(math.atan2(-y,-x));g=[box((1.,15,9.),tw,(0,0,0))]
    for u in range(5):
        for v in range(3): g.append(box((.3,2.1,2.1),lp,(.7,(u-2)*2.8,(v-1)*2.8)))
    o=D_.objects.new('fl',None);S.collection.objects.link(o)
    for q in g: q.parent=o
    o.location=(x,y,85);o.rotation_euler=(0,math.radians(18),math.radians(R_))
(light('SUN',(80,-60,74),(0,0,20),2.9,'#ffeed8',angle=.02),light('SUN',(-70,60,80),(0,0,10),.75,'#b9b4ff',shadow=False)) if not DOWN else (light('SUN',(60,-70,84),(0,0,20),2.3,'#cfdcff',angle=.03),light('SUN',(-70,60,80),(0,0,10),.8,'#8f7dff',shadow=False))
su=[o for o in S.objects if o.type=='LIGHT' and o.data.type=='SUN'][0].data;su.shadow_cascade_max_distance=95
# ---------------- what stands in the way
fb=mat(tex=TX+'football.png',rough=.35,spec=.5,key='fb');base=mat('#f4f6fb',.4,key='pb')
for i,(s,x) in enumerate(K.PEG): p=P3(s,x,.55);o=uvball(.62,fb,p,28);o.rotation_euler=(i,i*1.7,i*.6);u=K.fr(s)[3];cyl(.42,.18,base,p-Vector(u)*.52,seg=20)
BU=[];bt=mat('#ff3b6b',.25,glow=.55,spec=.8,key='bump');bw=mat('#ffffff',.25,spec=.7,key='bw')
for i,(s,x) in enumerate(K.BUMP):      # pinball bumpers, a football on top; they jump when somebody hits them
    _,t,r,u,_w=K.fr(s);o=D_.objects.new('bu',None);S.collection.objects.link(o);g=[cyl(.72,1.0,bt,(0,0,-.25),seg=28),cyl(.80,.16,bw,(0,0,.30),seg=28),cyl(.80,.16,bw,(0,0,-.55),seg=28),uvball(.50,fb,(0,0,.72),24)]
    for q in g: q.parent=o
    o.location=P3(s,x,.75);o.rotation_mode='QUATERNION';o.rotation_quaternion=Matrix((r,t,u)).transposed().to_quaternion();BU.append((o,Vector(o.location)))
PN=[];rp=mat('#f3f5ff',.6,key='rope')
for i,(s,A_,w_,ph) in enumerate(K.PEND):      # giant footballs swinging on ropes from a beam
    _,t,r,u,wd=K.fr(s);wd=wd+1.3;pm=mat('#e9edf8',.4,key='gp');a_,b_=P3(s,-wd,.2),P3(s,wd,.2);Z_=Vector((0,0,1));H=8.2
    for p in(a_,b_): cyl(.18,H,pm,p+Z_*(H/2),seg=10)
    tube([tuple(a_+Z_*H),tuple(b_+Z_*H)],.22,pm,res=4);o=uvball(1.05,fb,(0,0,-50),40);rr_=[cyl(.045,1.,rp,(0,0,-50),seg=8) for _ in(0,1)];PN.append((o,rr_,(a_+b_)/2+Z_*H,s,A_,w_,ph,Vector(b_-a_).normalized()))
DM=[];dc=[mat('#ffd21f',.45,glow=.12,key='dm0'),mat('#2f6bff',.45,glow=.12,key='dm1')];dk_=mat('#141a30',.5,key='dmk')
for w_,(s,n) in enumerate(K.WALLS):      # the free-kick wall: training dummies
    for k in range(n):
        o=D_.objects.new('du',None);S.collection.objects.link(o);m_=dc[w_%2];g=[box((.62,.30,.95),m_,(0,0,.02),bev=.12) if True else 0,box((.86,.26,.30),m_,(0,0,.36),bev=.10),sph(.22,m_,(0,0,.78),seg=14),box((.50,.26,.42),m_,(0,0,-.60),bev=.08),box((.74,.34,.10),dk_,(0,0,-.90),bev=.03)]
        for q in g: q.parent=o
        o.rotation_mode='QUATERNION';DM.append(o)
SP=[];rd=mat('#ff2d4a',.35,glow=.25,key='rd');wh=mat('#fbfcff',.35,key='wh');gd=mat('#ffc23a',.22,.6,glow=.25,spec=.9,key='gold')
for s,x,l,sp in K.SPIN:
    g=[]
    for a in np.linspace(-l,l,9)[:-1]: g.append(box((l/4,.30,.84),rd if int(round((a+l)/(l/4)))%2 else wh,(a+l/8,0,0)))
    g+=[cyl(.40,1.15,gd,(0,0,0),seg=20),sph(.42,gd,(0,0,.62),seg=14)];o=D_.objects.new('spin',None);S.collection.objects.link(o);o.rotation_mode='QUATERNION'
    for q in g: q.parent=o
    _,t,r,u,_w=K.fr(s);o.location=P3(s,x,.62);SP.append((o,Matrix((r,t,u)).transposed().to_quaternion(),sp))
a,b=K.ISL;n=int(b-a);V=[];F=[]
for q in range(n+1):
    s=a+q;t=q/n;hw=.95*math.sin(math.pi*min(1,max(.03,t)))**.6+.05
    for x,z in((-hw,-.1),(hw,-.1),(hw,1.25),(-hw,1.25)): V.append(P3(s,x,z))
for q in range(n): F+=[(q*4+j,q*4+(j+1)%4,(q+1)*4+(j+1)%4,(q+1)*4+j) for j in range(4)]
mesh('isl',V,F,[mat('#ff4fa3',.35,glow=.15,key='isl')],sm=False)
def lathe(prof,m,loc,sc=1.,seg=28): V=[(r*math.cos(t)*sc,r*math.sin(t)*sc,z*sc) for r,z in prof for t in np.linspace(0,2*math.pi,seg,endpoint=False)];F=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(len(prof)-1) for j in range(seg)];o=mesh('lathe',V,F,[m]);o.location=loc;return o
CUP=[(.0,0),(.62,0),(.62,.22),(.44,.30),(.40,.55),(.14,.75),(.12,1.0),(.20,1.12),(.52,1.4),(.66,1.9),(.72,2.5),(.80,2.62),(.74,2.62),(.60,1.9),(.0,1.4)]
def cup(loc,sc):
    o=lathe(CUP,gd,loc,sc)
    for sd in(-1,1): h=tube([(sd*(.66+.42*math.sin(q))*sc,0,(1.62+.42*(1-math.cos(q)))*sc) for q in np.linspace(.0,math.pi,12)],.07*sc,gd);h.parent=o
    return o
CP=cup(P3((a+b)/2,0,1.25),1.25)
GO=[];import gant;HID=gant.near()
def gantry(s,word,c,w_=None):
    b4=set(S.objects)
    _,t,r,u,wd=K.fr(s);wd=wd+1.5;pm=mat('#e9edf8',.4,key='gp');a_,b_=P3(s,-wd,.2),P3(s,wd,.2);U_=Vector((0,0,1));H=6.2
    for p in(a_,b_): cyl(.16,H,pm,p+U_*(H/2),seg=10)
    mid=(a_+b_)/2+U_*(H-.2);L_=(b_-a_).length;rz=math.degrees(math.atan2((b_-a_).y,(b_-a_).x));o=box((L_+.6,.3,1.9),mat('#0b1130',.5,key='sg'),mid,(0,0,rz))
    f=min(1.45,L_*1.55/max(4,len(word)))
    for sd in(0,180): words3d(word,f,flat(c,1.6),mid+Vector((math.sin(math.radians(rz+sd)),-math.cos(math.radians(rz+sd)),0))*.18-U_*f*.36,rot=(90,0,rz+sd),depth=0)
    GO.append([o for o in S.objects if o not in b4])
gantry(6.4,'KICK OFF','#ffffff');gantry(K.HALF+.6,'HALF TIME','#ffd23a');gantry(112,'MATCHDAY 10','#c9b6ff');gantry(300,'MATCHDAY 30','#ffd2a6');gantry(385,'TITLE RACE' if not DOWN else 'DROP ZONE','#fff0b0' if not DOWN else '#ff6a6a')
def stripes(w_,h,n=9):
    g=[box((w_*2/n,.18,h),mat('#ffd23a',.4,glow=.2,key='sy') if q%2 else mat('#12141f',.4,key='sk'),(-w_+(q+.5)*w_*2/n,0,h/2)) for q in range(n)];o=D_.objects.new('gate',None);S.collection.objects.link(o)
    for q in g: q.parent=o
    o.rotation_mode='QUATERNION';return o
GT=[]
for s,top_ in((K.GATE0,1.6),(K.HALF,HOP)): _,t,r,u,wd=K.fr(s);o=stripes(wd-.1,1.35);o.rotation_quaternion=Matrix((r,t,u)).transposed().to_quaternion();GT.append((o,P3(s,0,.12),Vector(u),top_))
# ---------------- the goal and its keeper
gs=K.LEN-4.6;_,t,r,u,wd=K.fr(gs);gw=wd+1.6;pm=mat('#ffffff',.3,glow=.25,key='post');a_,b_=P3(gs,-gw,-.6),P3(gs,gw,-.6);Uz=Vector((0,0,1));H=6.4;tube([tuple(a_),tuple(a_+Uz*H),tuple(b_+Uz*H),tuple(b_)],.24,pm,res=5);Tv=Vector(t);nt=flat('#dfe8ff',.7);LN=P3(K.LEN-4.9,0,.12);tube([tuple(P3(K.LEN-4.9,x,.07+.1*(x/K.W[-9])**2)) for x in np.linspace(-K.W[-9]*.86,K.W[-9]*.86,14)],.07,flat('#ff2d4a',1.6),res=3)
for q in np.linspace(0,1,17): p=a_.lerp(b_,q);tube([tuple(p+Uz*H),tuple(p+Uz*(H-1)+Tv*3.0),tuple(p+Tv*4.6)],.022,nt,res=1)
for q in np.linspace(0,1,10): z=H*(1-q);off=Tv*(3.0*min(1,(H-z)/1.0) if H-z<1 else 3.0+1.6*(H-1-z)/(H-1));tube([tuple(a_+Uz*z+off),tuple(b_+Uz*z+off)],.022,nt,res=1)
before_=set(S.objects);kp=Man('toon-p1',skin='#d9a17c',hair='#2a1a12',shirt='#b6ff2e',trim='#0b1130',shorts='#0b1130',socks='#b6ff2e',boots='#ffffff',chest=None,number=1,ink='#0b1130');KS=1.75
kobs=[o for o in S.objects if o not in before_];kp.root.scale=(KS,)*3;kp.scale=KS
# ---------------- the marbles
MB=[]
for q in range(20):
    mt=mat(tex=TX+NAME[q].replace(' ','_')+'.png',rough=.10,spec=.6,glow=.06,key='mb'+NAME[q]);p=mt.node_tree.nodes['Principled BSDF'];p.inputs['Coat Weight'].default_value=1.;p.inputs['Coat Roughness'].default_value=.03;o=uvball(K.R,mt,(0,0,-50),36);o.rotation_mode='QUATERNION';MB.append(o)
CF=[];cr_=random.Random(8)
for q in range(170): o=box((.17,.03,.11),flat(cr_.choice(('#ff3b4e','#ffffff','#ffd23a','#e30613','#ffffff')),1.),(0,0,-60));CF.append((o,cr_.uniform(-7,7),cr_.uniform(-7,5),cr_.uniform(5,17),cr_.uniform(1.6,3.4),cr_.uniform(0,6)))
key_=light('AREA',(0,0,-90),(0,0,-95),260,'#ffffff',9,shadow=False);key_.rotation_mode='QUATERNION'
FRD='frames'+('' if seed==22 else f'_{seed}');out_=O.get('out',WK+'/'+FRD);os.makedirs(out_,exist_ok=True);PRJ={}
from bpy_extras.object_utils import world_to_camera_view as wv
def frame(f):
    v=f/30;t=rt(v);pos,rot_=marbles(t);sk=gant.shot(v)
    for i,g in enumerate(GO):
        for o in g: o.hide_render=(sk,i) in HID
    for q,o in enumerate(MB): o.location=pos[q];o.rotation_quaternion=rot_[q]
    for o,M_,sp in SP: o.rotation_quaternion=M_@Quaternion((0,0,1),sp*t)
    for o,p,u,tp in GT: o.location=p-u*2.2*ease(rng(t,tp-.02,tp+.14))
    CP.rotation_euler=(0,0,t*1.1)
    for o,rr_,top_,s_,A_,w_,ph,ax in PN:
        x=math.sin(t*w_+ph);c=P3(s_,A_*x,1.12+.45*x*x);o.location=c;o.rotation_euler=(0,x*.6,t*.4)
        for sd,q in zip((-1,1),rr_): a=top_+ax*(sd*.8+A_*x*.25);d=c+Vector((0,0,.95))+ax*sd*.25-a;q.location=a+d/2;q.scale=(1,1,d.length);q.rotation_mode='QUATERNION';q.rotation_quaternion=d.to_track_quat('Z','Y')
    for o,p in BU:
        h=0.
        for j in range(9):
            pq=lerp(P[:,:,:3],t-j/60);h=max(h,(1-j/9)*float((np.linalg.norm(pq-np.array(p),axis=1)<1.42).any()))
        o.scale=(1+.22*h,1+.22*h,1-.10*h)
    dq,dr=dummies(t)
    for o,c,q in zip(DM,dq,dr): o.location=c;o.rotation_quaternion=q
    far_=rt(v)<48;[setattr(o,'hide_render',far_) for o in kobs]
    x=K.KAMP*math.sin(t*2.1);dx=math.cos(t*2.1);p=P3(K.KEEP,x,.02);_,tv,rv,uv_,_w=K.fr(K.KEEP);fc=math.degrees(math.atan2(tv[1],tv[0]))
    if not far_: kp.at(p.x,p.y,fc-180+0,p.z).pose('idle' if v<VEND-.1 else 'slump_walk',t*1.2,inplace=True,lean=10);kp.feel('angry' if v<VEND else 'shock')
    for sd,g in(('L',1),('R',-1)) if not far_ else (): sg=Vector(rv)*g*-1;kp.reach(sd,p+Vector((0,0,1.55*KS*.62))+sg*(.95+.25*math.sin(t*6))-Vector(tv)*.55,(0,0,-1))
    for i,o in enumerate(crowd): o.location.z=.22*abs(math.sin(t*5.2+i*1.3))*(1.+2.2*(v>VEND))
    w=v-VEND
    for o,a_,b__,h,sp,ph in CF:
        if w>0 and not DOWN: c=P3(K.LEN-9,a_,0);z=h+1-(sp*w)-0;o.location=(c.x+b__+.4*math.sin(w*3+ph),c.y+.4*math.cos(w*2.3+ph),max(.05,c.z+z));o.rotation_euler=(w*5+ph,w*3.7+ph,ph)
        else: o.location=(0,0,-60)
    cp,tg,ln_,rl=camera(v);cam(cp,tg,ln_,roll=rl,f=11,focus=tg,shake=.03,t=v);fo=Vector(tg);key_.location=fo+Vector((0,0,9))+(Vector(cp)-fo)*.5;key_.rotation_quaternion=(fo-key_.location).to_track_quat('-Z','Y')
    bpy.context.view_layer.update();PRJ[f]=[[round(c,4) for c in wv(S,S.camera,o.location+Vector((0,0,K.R*1.5)))] for o in MB]
if __name__=='__main__':
    if 'photo' in O:   # the photo finish: straight down on the goal line at the very moment the winner is on it; and the cover
        S.render.resolution_x,S.render.resolution_y=1080,1920;S.eevee.taa_render_samples=int(O.get('sm',24))
        if 'p' in O['photo']:
            frame(int(VEND*30));t=FIRST;pos,ro=marbles(t)
            for q,o in enumerate(MB): o.location=pos[q];o.rotation_quaternion=ro[q]
            c=S.camera;_,t_,r_,u_,_w=K.fr(K.LEN-4.9);g=(pos[RANK[0]]+pos[RANK[1]])/2;c.data.type='ORTHO';c.data.ortho_scale=6.2;c.data.dof.use_dof=False;c.location=Vector((float(K.at(K.LEN-4.9)[0])-.25,g.y,g.z+4.6));c.rotation_mode='QUATERNION';c.rotation_quaternion=Matrix((Vector((0,-1,0)),Vector((1,0,0)),Vector((0,0,1)))).transposed().to_quaternion()
            bpy.context.view_layer.update();_ln=wv(S,c,P3(K.LEN-4.9,0,.12));json.dump({'line':(1-_ln.y)*1920,**{NAME[q]:[wv(S,c,MB[q].location).x*1080,(1-wv(S,c,MB[q].location).y)*1920,K.R/6.2*1920] for q in RANK[:4]}},open(WK+'/'+FRD+'/photo.json','w'));shoot(WK+'/'+FRD+'/photo.jpg');print('PHOTO')
        if 'c' in O['photo']:
            c=S.camera;c.data.type='PERSP';frame(int(9*30));s0=196.;_,t_,r_,u_,_w=K.fr(s0);t_,r_,u_=Vector(t_),Vector(r_),Vector(u_);cp=P3(s0+6.6,-.1,2.3);tg=P3(s0-1.6,0,1.35)
            for q,o in enumerate(MB): o.location=(0,0,-80)
            for n_,ds,x_,rz in((('MAN UNITED',1.9,-.78,.10),('ARSENAL',1.5,.62,-.25),('LIVERPOOL',.15,-1.5,.3),('SPURS',-.05,-.10,-.15),('CHELSEA',.0,1.45,.2),('EVERTON',-1.5,-.95,0),('NEWCASTLE',-1.5,.55,.2),('VILLA',-1.6,1.9,0),('LEEDS',-2.9,-.2,.2),('MAN CITY',-2.8,1.1,0),('PALACE',-2.8,-1.6,0),('BRIGHTON',-4.2,.6,0),('FULHAM',-4.3,-.8,0)) if DOWN else (('ARSENAL',1.9,-.78,.10),('MAN CITY',1.5,.62,-.25),('LIVERPOOL',.15,-1.5,.3),('MAN UNITED',-.05,-.10,-.15),('CHELSEA',.0,1.45,.2),('SPURS',-1.5,-.95,0),('NEWCASTLE',-1.5,.55,.2),('VILLA',-1.6,1.9,0),('LEEDS',-2.9,-.2,.2),('EVERTON',-2.8,1.1,0),('PALACE',-2.8,-1.6,0),('BRIGHTON',-4.2,.6,0),('FULHAM',-4.3,-.8,0))):
                o=MB[NAME.index(n_)];o.location=P3(s0+ds,x_,.56);d_=(cp-o.location).normalized();y_=Vector((0,0,1)).cross(d_).normalized();z_=d_.cross(y_);o.rotation_quaternion=Matrix((d_,y_,z_)).transposed().to_quaternion()@Quaternion((1,0,0),rz)
            cam(cp,tg,22,f=9,focus=P3(s0+1.6,0,.5));key_.location=cp+Vector((0,0,5));key_.rotation_quaternion=(tg-key_.location).to_track_quat('-Z','Y');shoot(WK+'/'+FRD+'/cover_raw.jpg');print('COVER')
        sys.exit()
    import time;a=[int(x) for x in O['frames'].split(':')] if ':' in O.get('frames','') else None;L_=range(*a) if a else [int(x) for x in O['frames'].split(',') if x];t0=time.time()
    for f in L_:
        fp=f'{out_}/{f:05d}.jpg'
        if os.path.exists(fp) and 'redo' not in O: continue
        frame(f);shoot(fp)
    if O.get('prj','1')=='1': json.dump(PRJ,open(f'{out_}/prj_{L_[0]:05d}.json','w'))
    print('DREW',len(L_),round((time.time()-t0)/max(1,len(L_)),2),'s a picture',flush=True)
