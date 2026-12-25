# Block world: our own chunky toy people and a town to put them in. Everything is a plain box, so it draws fast.
from sets import *
import kib
from PIL import Image,ImageDraw
FD=W+'/surf/bf/';ST=W+'/surf/'
def paint_faces():
    """flat drawn faces on clear cards (512 px)"""
    os.makedirs(FD,exist_ok=True);K=(26,22,28,255);Wt=(255,255,255,255);R_=(196,56,62,255)
    def eyes(d,k='open',dx=0,dy=0,br=None):
        for s in(-1,1):
            x=256+s*92+dx;y=212+dy
            if k=='open': d.ellipse((x-27,y-42,x+27,y+42),fill=K);d.ellipse((x-12,y-30,x+8,y-8),fill=Wt)
            if k=='big': d.ellipse((x-46,y-54,x+46,y+54),fill=Wt,outline=K,width=9);d.ellipse((x-17,y-20,x+17,y+20),fill=K)
            if k=='happy': d.arc((x-40,y-30,x+40,y+50),195,345,fill=K,width=15)
            if k=='shut': d.arc((x-38,y-46,x+38,y+22),20,160,fill=K,width=14)
            if k=='half': d.ellipse((x-27,y-42,x+27,y+42),fill=K);d.rectangle((x-34,y-50,x+34,y-8),fill=(0,0,0,0));d.line((x-34,y-8,x+34,y-8),fill=K,width=12)
            if br: a,b={'sad':(-10,28),'angry':(26,-8),'up':(-14,-14),'worry':(-8,18)}[br];d.line((x-40,y-78+(a if s>0 else b),x+40,y-78+(b if s>0 else a)),fill=K,width=15)
    F={'smile':lambda d:(eyes(d),d.arc((176,250,336,372),25,155,fill=K,width=15)),
       'grin':lambda d:(eyes(d,'happy'),d.chord((170,250,342,412),0,180,fill=K),d.rectangle((192,331,320,349),fill=Wt)),
       'flat':lambda d:(eyes(d),d.line((206,344,306,344),fill=K,width=15)),
       'sad':lambda d:(eyes(d,br='sad'),d.arc((186,330,326,440),205,335,fill=K,width=15)),
       'cry':lambda d:(eyes(d,'shut',br='sad'),d.arc((186,330,326,440),205,335,fill=K,width=15),[d.rounded_rectangle((256+s*92-13,262,256+s*92+13,350),12,fill=(110,200,255,255)) for s in(-1,1)]),
       'shock':lambda d:(eyes(d,'big',br='up'),d.ellipse((222,322,290,412),fill=K)),
       'sing':lambda d:(eyes(d,'happy',br='up'),d.ellipse((198,296,314,430),fill=K),d.chord((212,366,300,428),0,180,fill=R_)),
       'sing2':lambda d:(eyes(d,'happy',br='up'),d.ellipse((206,322,306,392),fill=K),d.chord((220,356,292,392),0,180,fill=R_)),
       'shout':lambda d:(eyes(d,br='angry'),d.rounded_rectangle((182,308,330,414),40,fill=K),d.rectangle((200,314,312,332),fill=Wt)),
       'proud':lambda d:(eyes(d,'happy'),d.arc((186,262,326,366),20,160,fill=K,width=15)),
       'smug':lambda d:(eyes(d,'half'),d.arc((210,268,346,360),10,120,fill=K,width=15)),
       'bored':lambda d:(eyes(d,'half'),d.line((206,350,306,350),fill=K,width=15)),
       'blink':lambda d:(eyes(d,'shut'),d.arc((176,250,336,372),25,155,fill=K,width=15)),
       'baby':lambda d:(eyes(d,'shut'),d.ellipse((222,300,290,368),fill=(120,190,240,255)),d.ellipse((240,318,272,350),fill=(240,240,250,255)))}
    for n,f in F.items(): i=Image.new('RGBA',(512,512),(0,0,0,0));f(ImageDraw.Draw(i));i.save(FD+n+'.png')
    for n,c in dict(green=(96,178,78),sand=(222,204,160),grey=(150,154,162),road=(84,88,98),brick=(196,96,78)).items():
        i=Image.new('RGB',(256,256),c);d=ImageDraw.Draw(i,'RGBA')
        for x in(64,192):
            for y in(64,192): d.ellipse((x-37,y-34,x+41,y+44),fill=(0,0,0,40));d.ellipse((x-38,y-38,x+38,y+38),fill=tuple(min(255,int(v*1.05)) for v in c)+(255,));d.arc((x-36,y-36,x+36,y+36),170,290,fill=(255,255,255,90),width=5)
        i.save(ST+'studs_'+n+'.png')
def studs(w,h,n='green',loc=(0,0,0),s=1.): return plane(w,h,mat(tex=ST+f'studs_{n}.png',uvscale=(w/s,h/s),rough=.75,spec=.2,key=f'st{n}{w}{h}{s}'),loc)
P_=lambda c,g=0: mat(c,.42,spec=.45,rim=.22,glow=g,key=f'pl{c}{g}')
class Blok:
    """a chunky toy person, about 2.1 m tall at scale 1, looking towards -y at face=0"""
    def __init__(s,skin='#f2c79a',shirt='#d8232f',pants='#2b3550',num=None,ink='#ffffff',hair='short',hairc='#4a2c18',shoes='#22242c',scale=.86,face='smile',front=None,sleeve=None,glove=None,hat=None):
        E=lambda n,loc,par: (lambda o:(kib.S.collection.objects.link(o),setattr(o,'location',loc),setattr(o,'parent',par),o)[-1])(D.objects.new(n,None))
        s.root=E('blok',(0,0,0),None);s.root.scale=(scale,)*3;s.scale=scale;s.body=E('body',(0,0,.78),s.root);B=lambda sz,c,loc,par,b=.05: box(sz,P_(c),loc,bev=b,parent=par)
        s.tor=B((.80,.42,.80),shirt,(0,0,.40),s.body);s.neck=E('neck',(0,0,.80),s.body);s.hd=B((.60,.54,.54),skin,(0,0,.30),s.neck,.10);s.leg=[];s.arm=[]
        for q in(-1,1):
            l=E('leg',(q*.205,0,0),s.body);B((.385,.40,.66),pants,(0,0,-.33),l);B((.395,.46,.16),shoes,(0,-.03,-.70),l,.04);s.leg.append(l)
            a=E('arm',(q*.555,0,.70),s.body);B((.30,.36,.50),sleeve or shirt,(0,0,-.17),a);B((.27,.32,.34),glove or skin,(0,0,-.56),a,.06 if not glove else .1);s.arm.append(a)
        s.fm=D.materials.new('face');s.fm.use_nodes=True;n=s.fm.node_tree;p=n.nodes['Principled BSDF'];i=n.nodes.new('ShaderNodeTexImage');i.name='F';n.links.new(i.outputs[0],p.inputs['Base Color']);n.links.new(i.outputs[1],p.inputs['Alpha']);p.inputs['Roughness'].default_value=.6;s.fm.blend_method='CLIP';s.fm.alpha_threshold=.35;s.fm.shadow_method='NONE'
        s.fc=plane(.50,.50,s.fm,(0,-.2745,.285),(90,0,0),parent=s.neck);s.feel(face);H=s.neck;h=lambda sz,loc,b=.05: B(sz,hairc,loc,H,b)
        if hair=='short': h((.64,.58,.16),(0,.01,.56));h((.64,.16,.40),(0,.24,.38))
        if hair=='spiky': h((.64,.58,.14),(0,.01,.55));h((.64,.14,.38),(0,.24,.38));[h((.15,.20,.20),(x,-.12+.1*k,.66),.03) for k in(0,2) for x in(-.22,0,.22)]
        if hair=='long': h((.66,.60,.16),(0,.01,.56));h((.68,.20,.74),(0,.24,.22));[h((.09,.40,.52),(q*.32,.08,.30),.03) for q in(-1,1)]
        if hair=='bun': h((.64,.58,.15),(0,.01,.55));h((.64,.14,.36),(0,.24,.38));h((.26,.26,.24),(0,.12,.74),.08)
        if hair=='curly': [h((.27,.27,.25),(x,y,.60+.04*((i*7)%3)),.10) for i,(x,y) in enumerate([(a,b) for a in(-.21,0,.21) for b in(-.18,.02,.2)])];h((.62,.16,.34),(0,.23,.40),.07)
        if hat=='beanie': c=shirt;box((.66,.60,.22),P_(hairc),(0,.0,.60),bev=.09,parent=H);box((.67,.61,.09),P_('#ffffff'),(0,0,.50),bev=.03,parent=H);sph(.09,P_('#ffffff'),(0,0,.76),parent=H,seg=10)
        if hat=='party': cyl(.20,.44,P_('#ffd21c'),(0,0,.80),r2=.01,seg=20,parent=H);sph(.06,P_('#ff5a8a'),(0,0,1.03),parent=H,seg=8);cyl(.205,.05,P_('#ff5a8a'),(0,0,.60),seg=20,parent=H)
        if hat=='cap': box((.64,.58,.18),P_(hairc),(0,0,.58),bev=.08,parent=H);box((.52,.30,.05),P_(hairc),(0,-.38,.52),bev=.02,parent=H)
        if num is not None: words3d(str(num),.56 if num<10 else .50,flat(ink,.95,fog=True),(0,.2175,.42),(90,0,180),0,parent=s.body)
        if front: words3d(front,.125 if len(front)>2 else .44,flat(ink,.95,fog=True),(0,-.2165,.50 if len(front)>2 else .42),(90,0,0),0,parent=s.body)
    def feel(s,f): s.fm.node_tree.nodes['F'].image=D.images.load(FD+f+'.png',check_existing=True);return s
    def at(s,x,y,face=0,z=0): s.root.location=(x,y,z);s.root.rotation_euler=(0,0,math.radians(face));return s
    def set(s,al=(0,0),ar=(0,0),ll=0,lr=0,hd=(0,0),bz=0,lean=0,tw=0,ls=0):
        """degrees. arms (forward, out), legs forward, head (turn, nod), body lift, lean forward, twist"""
        r=math.radians;s.body.location=(0,0,.78+bz);s.body.rotation_euler=(r(lean),0,r(tw));s.neck.rotation_euler=(r(hd[1])-r(lean)*.7,0,r(hd[0]))
        for a,(f,o),q in zip(s.arm,(ar,al),(-1,1)): a.rotation_euler=(r(-f),r(-o*q),0)
        for l,f,q in zip(s.leg,(lr,ll),(-1,1)): l.rotation_euler=(r(-f)-r(lean),r(-ls*q),0)
        return s
    def pose(s,n,t=0.,ph=0.,look=(0,0)):
        S_=math.sin;t=t+ph
        if n=='idle': s.set((4*S_(t*2),3),(4*S_(t*2+1),3),hd=(look[0]+3*S_(t*1.1),look[1]),bz=.008*S_(t*3))
        if n=='walk': w=S_(t*7.5);s.set((32*w,2),(-32*w,2),-30*w,30*w,hd=look,bz=.03*abs(S_(t*7.5+1.57)))
        if n=='run': w=S_(t*12);s.set((68*w,4),(-68*w,4),-58*w,58*w,hd=look,bz=.07*abs(S_(t*12+1.57)),lean=13)
        if n=='sit': s.set((38,4),(38,4),88,88,hd=(look[0],look[1]),bz=-.42+.006*S_(t*2.4))
        if n=='slump': s.set((22,3),(22,3),88,88,hd=(look[0],look[1]+16),bz=-.42,lean=14)
        if n=='cheer': w=S_(t*9);s.set((168+10*w,12),(168-10*w,12),6*w,-6*w,hd=look,bz=.10*abs(S_(t*9)))
        if n=='sing': w=S_(t*5);s.set((160,16+8*w),(160,16-8*w),hd=(7*w,-8),bz=.03*abs(w),tw=5*w)
        if n=='star': w=S_(t*6);s.set((4,92+4*w),(4,92-4*w),ls=17,hd=look,bz=-.05+.02*w)
        if n=='cross': s.set((62,-24),(62,-24),hd=look,bz=.006*S_(t*2),ls=7)
        if n=='dance': w=S_(t*8);s.set((60+50*w,20),(60-50*w,20),14*w,-14*w,hd=(12*w,0),bz=.06*abs(w),tw=14*w)
        if n=='sad': s.set((6,1),(6,1),hd=(look[0],look[1]+22),lean=10,bz=-.01)
        if n=='point': s.set((3,3),(96,0),hd=look)
        if n=='hold': s.set((74,-12),(74,-12),hd=look)
        if n=='wave': s.set((3,3),(165,18+16*S_(t*11)),hd=look)
        if n=='dive': s.set((172,8),(172,8),12,-10,hd=(0,-20))
        if n=='kick': k=min(1,max(0,t));w=S_((k-.35)*4.2);s.set((-34*w,18),(40*w,18),-6,70*w,hd=look,lean=-9*w)
        return s
    def see(s,on): show(s.root,on)
_BK={}
def bake(key,make):
    """turn one posed Blok into a single mesh, to copy hundreds of times"""
    if key in _BK and _BK[key][0]==id(kib.S): return _BK[key][1]
    b4=set(D.objects);b=make();bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();V=[];F=[];M=[];mi=[];UV=[]
    for o in [q for q in b.root.children_recursive if q.type in('MESH','FONT')]:
        e=o.evaluated_get(dg);m=e.to_mesh()
        if m is None or not len(m.polygons): continue
        base=len(V);Mx=o.matrix_world;V+=[tuple(Mx@v.co) for v in m.vertices];mt=o.data.materials[0];mi_=M.index(mt) if mt in M else (M.append(mt) or len(M)-1);uvl=m.uv_layers[0].data if m.uv_layers else None
        for p in m.polygons: F.append([base+i for i in p.vertices]);mi.append(mi_);UV+=[tuple(uvl[l].uv) if uvl else (0,0) for l in p.loop_indices]
        e.to_mesh_clear()
    me=D.meshes.new('fan');me.from_pydata(V,[],F);[me.materials.append(x) for x in M];me.polygons.foreach_set('material_index',mi);l=me.uv_layers.new();l.data.foreach_set('uv',[c for u in UV for c in u]);me.update()
    for o in set(D.objects)-b4: D.objects.remove(o)
    _BK[key]=(id(kib.S),me);return me
SKN=['#f2c79a','#d99b6c','#9c6440','#6e4429','#f7d8b5'];HRC=['#4a2c18','#1d1512','#8a5a2a','#c98a3a','#2b2b33','#7a2f1a'];HRS=['short','spiky','long','bun','curly']
class Fans:
    """a stand of people. rows of baked copies; state(i) picks the pose of each: 'sit','slump','stand','sing','sing2','cheer'"""
    def __init__(s,seats,shirt='#d8232f',looks=9,num=12,ink='#ffffff',seed=3,face0='sad',scale=.86,poses=('slump','stand','sing','sing2')):
        g=random.Random(seed);s.P=poses;s.M=[]
        for k in range(looks):
            a=dict(skin=g.choice(SKN),shirt=shirt if isinstance(shirt,str) else shirt[k%len(shirt)],pants=g.choice(['#2b3550','#3c3f4a','#54412f','#2c4a6e']),num=num,ink=ink,hair=HRS[k%5],hairc=g.choice(HRC),scale=scale);q={}
            for p in poses:
                fc=dict(slump=face0,sit=face0,stand='flat',sing='sing',sing2='sing2',cheer='grin',proud='proud').get(p,'smile')
                def mk(p=p,fc=fc,a=a): b=Blok(face=fc,**a);b.pose(dict(stand='idle',sing2='sing',proud='idle').get(p,p),.0 if p!='sing2' else .62);return b
                q[p]=bake(f'{seed}{k}{p}{shirt}{face0}{num}{scale}',mk)
            s.M.append(q)
        s.o=[]
        for i,(x,y,z,f) in enumerate(seats): o=D.objects.new('fan',s.M[(i*7+i//5)%looks][poses[0]]);kib.S.collection.objects.link(o);o.location=(x,y,z);o.rotation_euler=(0,0,math.radians(f));s.o.append((o,(i*7+i//5)%looks,z,(i*.618)%1))
    def state(s,f,t=0.):
        """f(i,x,y,phase) -> (pose, lift)"""
        for i,(o,k,z,ph) in enumerate(s.o): p,dz=f(i,o.location.x,o.location.y,ph);m=s.M[k][p];o.data=m if o.data!=m else o.data;o.location.z=z+dz
# ---------------------------------------------------------------- the town
def house(x,y,w=6,d=5,h=4.4,c='#f3c97a',roof='#c2453c',face=0,door=True,shop=None):
    r=D.objects.new('house',None);kib.S.collection.objects.link(r);b=lambda sz,cc,loc,bv=.06: box(sz,P_(cc),loc,bev=bv,parent=r)
    b((w,d,h),c,(0,0,h/2));[b((w+.5-i*1.1,d+.5-i*1.0,.5),roof,(0,0,h+.25+i*.5)) for i in range(3)]
    for q in(-1,1): b((1.2,.12,1.2),'#ffffff',(q*w*.29,-d/2-.02,h*.62),.03);b((1.0,.14,1.0),'#8fd4f2',(q*w*.29,-d/2-.05,h*.62),.02)
    if door: b((1.2,.16,2.1),'#7a4a2c',(0,-d/2-.04,1.05),.03);sph(.07,P_('#ffd21c'),(.4,-d/2-.16,1.05),parent=r,seg=8)
    if shop: b((w*.9,.2,.8),'#22345c',(0,-d/2-.12,h*.88),.04);words3d(shop,.52,flat('#ffffff',1.,fog=True),(0,-d/2-.23,h*.88),(90,0,0),0,parent=r)
    r.location=(x,y,0);r.rotation_euler=(0,0,math.radians(face));return r
def tree(x,y,s=1.): cyl(.18*s,1.2*s,P_('#8a5a34'),(x,y,.6*s),seg=8);[box((a*s,a*s,.75*s),P_(c),(x,y,z*s),bev=.12*s) for a,z,c in((1.9,1.5,'#3f9a48'),(1.5,2.15,'#4bae54'),(.9,2.75,'#5cc163'))]
def bench(x,y,face=0,c='#b9783f'):
    r=D.objects.new('bench',None);kib.S.collection.objects.link(r);[box((1.9,.17,.08),P_(c),(0,-.2+.2*i,.44),bev=.02,parent=r) for i in range(3)];[box((1.9,.07,.15),P_(c),(0,.33,.72+.2*i),bev=.02,parent=r) for i in range(2)];[box((.12,.6,.44),P_('#3c3f4a'),(q*.75,.04,.22),bev=.02,parent=r) for q in(-1,1)];[box((.10,.08,.6),P_('#3c3f4a'),(q*.75,.38,.65),bev=.02,parent=r) for q in(-1,1)];r.location=(x,y,0);r.rotation_euler=(0,0,math.radians(face));return r
def day(low='#cfeeff',high='#4aa8ee',sun=(-8,-11,14),e=3.2): sky(low,high,.86);light('SUN',sun,(0,0,0),e*.86,'#fff0d2',angle=.05);light('SUN',(9,-6,8),(0,0,0),.45,'#cfe2ff',shadow=False)
def cloud(x,y,z,s=1.): [box((a*s,1.2*s,.8*s),flat('#ffffff',1.,fog=True),(x+b*s,y,z+c*s),bev=.2*s) for a,b,c in((3.4,0,0),(2.0,.5,.6),(1.4,-1.0,.45))]
def seats(x0,x1,y0,rows,step=(1.05,.62),z0=0.,gap=.95,face=0): return [(x0+gap*(i+.5*(r%2)),y0+r*step[0],z0+r*step[1],face) for r in range(rows) for i in range(int((x1-x0)/gap))]
def steps(x0,x1,y0,rows,step=(1.05,.62),z0=0.,c='#aab2c2',seat='#8d2030'):
    L=x1-x0;X=(x0+x1)/2
    for r in range(rows): h=z0+r*step[1];box((L,step[0],max(.1,h+.02)),P_(c),(X,y0+r*step[0]+.02,h/2),bev=0);box((L,.42,.36),P_(seat),(X,y0+r*step[0]+.14,h+.19),bev=.03)

class Dog:
    """a blocky dog, nose towards -y at face=0. pose('stand'|'walk'|'run'|'sit'|'sniff',t)"""
    def __init__(s,c='#ffffff',c2='#2b2b30',scale=1.,collar='#d8232f'):
        E=lambda loc,par: (lambda o:(kib.S.collection.objects.link(o),setattr(o,'location',loc),setattr(o,'parent',par),o)[-1])(D.objects.new('d',None));B=lambda sz,cc,loc,par,b=.05: box(sz,P_(cc),loc,bev=b,parent=par);s.root=E((0,0,0),None);s.root.scale=(scale,)*3;s.body=E((0,0,.48),s.root);B((.36,.86,.38),c,(0,0,.10),s.body,.08);B((.37,.40,.39),c2,(0,.22,.105),s.body,.08);s.neck=E((0,-.40,.24),s.body);B((.34,.36,.34),c,(0,-.10,.14),s.neck,.08);B((.20,.22,.16),c,(0,-.34,.06),s.neck,.05);B((.09,.06,.07),'#17171b',(0,-.46,.11),s.neck,.02);[B((.11,.07,.22),c2,(q*.15,-.02,.30),s.neck,.03) for q in(-1,1)];[sph(.032,P_('#17171b'),(q*.09,-.285,.19),seg=8,parent=s.neck) for q in(-1,1)];B((.36,.09,.09),collar,(0,.02,-.02),s.neck,.03);s.leg=[]
        for x,y in((-.12,-.30),(.12,-.30),(-.12,.30),(.12,.30)): l=E((x,y,-.05),s.body);B((.13,.15,.44),c if y<0 else c2,(0,0,-.21),l,.04);s.leg.append(l)
        s.tail=E((0,.43,.22),s.body);B((.09,.34,.09),c2,(0,.15,.06),s.tail,.03)
    def at(s,x,y,face=0,z=0): s.root.location=(x,y,z);s.root.rotation_euler=(0,0,math.radians(face));return s
    def pose(s,n,t=0.):
        r=math.radians;w=math.sin(t*(20 if n=='run' else 10));a=dict(run=52,walk=26).get(n,0);s.body.rotation_euler=(r({'sit':-34}.get(n,0)+(7*w if n=='run' else 0)),0,0);s.body.location=(0,0,.48+(.09*abs(w) if n=='run' else 0)-(.10 if n=='sit' else 0));L=(a*w,-a*w,-a*w,a*w) if n=='walk' else (a*w,a*w*.8,-a*w,-a*w*.8);[setattr(l,'rotation_euler',(r(v+({0:34,1:34,2:-50,3:-50}[i] if n=='sit' else 0)),0,0)) for i,(l,v) in enumerate(zip(s.leg,L))];s.neck.rotation_euler=(r({'sit':26,'sniff':46}.get(n,0)+4*math.sin(t*3)),0,r(10*math.sin(t*1.7) if n!='run' else 0));s.tail.rotation_euler=(r(-30),0,r(34*math.sin(t*13)));return s
    def see(s,on): show(s.root,on)
