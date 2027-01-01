"""blender -b -P scene.py -- OUTDIR SAMPLES f0,f1,...   draws the star alone (see-through background) at those film frames. cams.json: [[x,y,z, look x,y,z, lens, world time], ...] one per film frame"""
import bpy,sys,json,numpy as np,math
from mathutils import Matrix,Vector
D=__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/');a=sys.argv[sys.argv.index('--')+1:];OUT,SPP,FR=a[0],int(a[1]),[int(x) for x in a[2].split(',')];SCALE=float(a[3]) if len(a)>3 else 1.;CROP=[float(x) for x in a[5].split(',')] if len(a)>5 else None;MASK=len(a)>4 and a[4]=='mask'
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;C=json.load(open(D+'cams.json'));KIT=json.load(open(D+'kit.json')) if __import__('os').path.exists(D+'kit.json') else {};BARE=KIT.get('bare');FW=np.load(D+'F_w.npy');HM=np.load(D+'F_headmat.npy')
sw=lambda v:np.stack([v[...,0],-v[...,2],v[...,1]],-1)   # film space -> Blender space
def mesh(name,v,t,uv=None,col=None,mat=None,smooth=True):
    m=bpy.data.meshes.new(name);m.vertices.add(len(v));m.loops.add(len(t)*3);m.polygons.add(len(t));m.vertices.foreach_set('co',sw(v).astype(np.float32).ravel());m.loops.foreach_set('vertex_index',t.astype(np.int32).ravel());m.polygons.foreach_set('loop_start',np.arange(0,len(t)*3,3,dtype=np.int32));m.polygons.foreach_set('use_smooth',np.full(len(t),smooth))
    if uv is not None:l=m.uv_layers.new(name='uv');u=uv[t.ravel()];l.data.foreach_set('uv',np.c_[u[:,0],1-u[:,1]].astype(np.float32).ravel())
    if col is not None:k=m.color_attributes.new('col','FLOAT_COLOR','POINT');k.data.foreach_set('color',np.c_[col,np.ones(len(col))].astype(np.float32).ravel())
    m.update();m.validate();o=bpy.data.objects.new(name,m);sc.collection.objects.link(o)
    if mat:m.materials.append(mat)
    return o
def mat(name,col=None,img=None,vcol=False,rough=.6,sss=0,sheen=0,spec=.5,coat=0,bump=None,gain=1.):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;L=m.node_tree.links;b=n['Principled BSDF'];b.inputs['Roughness'].default_value=rough;b.inputs['Specular IOR Level'].default_value=spec
    src=None
    if img:x=n.new('ShaderNodeTexImage');x.image=bpy.data.images.load(img);src=x.outputs['Color']
    if vcol:x=n.new('ShaderNodeVertexColor');x.layer_name='col';src=x.outputs['Color']
    if src is not None:
        if gain!=1:y=n.new('ShaderNodeMix');y.data_type='RGBA';y.blend_type='MULTIPLY';y.inputs[0].default_value=1;L.new(src,y.inputs[6]);y.inputs[7].default_value=(gain,gain,gain,1);src=y.outputs[2]
        L.new(src,b.inputs['Base Color'])
    elif col:b.inputs['Base Color'].default_value=(*col,1)
    if sss:b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(1,.35,.18);b.inputs['Subsurface Scale'].default_value=.006
    if sheen:b.inputs['Sheen Weight'].default_value=sheen;b.inputs['Sheen Roughness'].default_value=.4
    if coat:b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.03
    if bump:
        sc_,st,kind=bump;t=n.new('ShaderNodeTexCoord')
        if kind=='img':h=n.new('ShaderNodeRGBToBW');L.new(src,h.inputs[0]);o=h.outputs[0]
        else:x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=sc_;x.inputs['Detail'].default_value=3;L.new(t.outputs['Object'],x.inputs['Vector']);o=x.outputs['Fac']
        u=n.new('ShaderNodeBump');u.inputs['Strength'].default_value=st;u.inputs['Distance'].default_value=.001;L.new(o,u.inputs['Height']);L.new(u.outputs['Normal'],b.inputs['Normal'])
    return m
G=lambda n:np.load(D+n+'.npz');O={}
skin=mat('skin',img=D+'face.png',rough=.47,sss=.12,spec=.42,bump=(0,.35,'img'),gain=.84 if BARE else 1.)
tone=(np.load(D+'tone.npy')/255)**2.2
z=G('head');O['head']=(mesh('head',z['v'],z['t'],uv=z['uv'],mat=skin),None)
if __import__('os').path.exists(D+'mouth.npz'):
    MO=np.load(D+'mouth.npz');ho_=O['head'][0].data;ho_.materials.append(mat('mouth',(.045,.008,.007),rough=.35,spec=.4));ho_.polygons.foreach_set('material_index',MO['inside'].astype(np.int32))
    O['teeth']=(mesh('teeth',MO['tv'],MO['tt'],mat=mat('teeth',(.62,.57,.49),rough=.25,coat=.3)),None);O['tongue']=(mesh('tongue',MO['gv'],MO['gt'],mat=mat('tongue',(.25,.055,.05),rough=.4,sss=.1)),None)
O['legs']=(mesh('legs',G('legs')['v'],G('legs')['t'],mat=mat('leg',tuple(tone*.72),rough=.62,sss=.1,spec=.3,bump=(220,.15,'n'))),None)
for n in('shirt','shorts'):
    z=G(n);u=np.load(D+n+'_uv.npz');O[n]=(mesh(n,z['v'][u['src']],u['t'],uv=u['uv'],mat=mat(n,img=D+n+'.png',rough=.78,sheen=.06,spec=.22,bump=(1500,.10,'n'))),u['src'])
z=G('collar');e=z['e'];c=np.broadcast_to((np.array([196,18,38])/255)**2.2,(len(e),3)).copy();c[(e>.90)&(e<.935)]=.85;c[(e>=.935)&(e<.965)]=.006;c[e>=.965]=.85;c=np.full_like(c,.80) if BARE else c;O['collar']=(mesh('collar',z['v'],z['t'],col=c,mat=mat('collar',vcol=True,rough=.8,sheen=.25,spec=.25,bump=(1100,.25,'n'))),None)
O['gloves']=(mesh('gloves',G('gloves')['v'],G('gloves')['t'],mat=mat('hand',tuple(tone*.72),rough=.55,sss=.1,spec=.35,bump=(260,.2,'n')) if BARE else mat('glove',(.006,.006,.007),rough=.9,sheen=.06,spec=.2,bump=(900,.5,'n'))),None)
z=G('socks');y=z['v'][:,1];tp=y.max();sm=mat('sock',vcol=True,rough=.92,sheen=.06,spec=.2,bump=(700,.5,'n'));n_=sm.node_tree.nodes;r_=n_.new('ShaderNodeValToRGB');r_.color_ramp.interpolation='CONSTANT';e_=r_.color_ramp.elements;b_=n_['Principled BSDF'];sm.node_tree.links.new(b_.inputs['Base Color'].links[0].from_socket,r_.inputs[0]);sm.node_tree.links.new(r_.outputs[0],b_.inputs['Base Color'])
SL=.50 if BARE else .10;f_=lambda d:1-d/SL;rd=(*((np.array([196,18,38])/255)**2.2),1);bk=(.0055,.0055,.0065,1);wt=(.75,.75,.75,1)
if BARE:  # black, a white band at the top with three thin black lines, a white ankle
    e_[0].position=0;e_[0].color=(.30,.29,.30,1);e_[1].position=f_(.336);e_[1].color=wt;k_=e_.new(f_(.281));k_.color=bk
    for d_,c_ in((.060,wt),(.046,bk),(.041,wt),(.034,bk),(.029,wt),(.022,bk),(.017,wt)):k_=e_.new(f_(d_));k_.color=c_
else:
    e_[0].position=0;e_[0].color=bk;e_[1].position=f_(.056);e_[1].color=wt
    for d_,c_ in((.050,rd),(.011,wt),(.0055,rd)):k_=e_.new(f_(d_));k_.color=c_
q_=np.clip(1-(tp-y)/SL,0,1);O['socks']=(mesh('socks',z['v'],z['t'],col=np.repeat(q_[:,None],3,1),mat=sm),None)
z=G('trainers');v=z['v'];c=np.full((len(v),3),.78);c[v[:,1]<.012]=(.35,.62,.70)
if BARE:c[:]=(.30,.29,.30);c[(v[:,1]<.006)]=(.72,.25,.22)
O['trainers']=(mesh('trainers',z['v'],z['t'],col=c,mat=mat('boot',vcol=True,rough=.35,coat=.3)),None)
z=G('braids');NK=np.clip((G('head')['v'][:,1]-1.46)/.06,0,1)[:,None];bo=mesh('braids',z['v'],z['t'],col=z['col'],mat=mat('hair',vcol=True,rough=.58,spec=.16))
# eyes: white, iris, pupil and a wet cornea
eyes=[];EY=np.load(D+'eyes.npy')
def eye(c,gaze):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=48,radius=1);o=bpy.context.object;o.name='eye'
    for p in o.data.polygons:p.use_smooth=True
    m=bpy.data.materials.new('eye');m.use_nodes=True;n=m.node_tree.nodes;L=m.node_tree.links;b=n['Principled BSDF'];t=n.new('ShaderNodeTexCoord');s=n.new('ShaderNodeSeparateXYZ');L.new(t.outputs['Object'],s.inputs[0]);r=n.new('ShaderNodeValToRGB');q=n.new('ShaderNodeMapRange');q.inputs[1].default_value=.70;q.inputs[2].default_value=1;L.new(s.outputs['Z'],q.inputs[0]);L.new(q.outputs[0],r.inputs[0]);e=r.color_ramp.elements;e[0].position=0;e[0].color=(.50,.40,.36,1);e[1].position=.999;e[1].color=(.001,.001,.001,1)
    for po_,co in((.42,(.56,.50,.47,1)),(.485,(.010,.006,.004,1)),(.60,(.035,.014,.006,1)),(.86,(.05,.020,.008,1)),(.90,(.001,.001,.001,1))):k=e.new(po_);k.color=co
    L.new(r.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.25;b.inputs['Coat Weight'].default_value=.22 if BARE else 1;b.inputs['Coat Roughness'].default_value=.015;b.inputs['Specular IOR Level'].default_value=.1 if BARE else .5;o.data.materials.append(m);return o
for e in EY:eyes.append(eye(e,None))
def setpos(o,v):o.data.vertices.foreach_set('co',sw(v).astype(np.float32).ravel());o.data.update()
FM={n:np.load(D+f'F_{n}.npy',mmap_mode='r') for n in O}
S3=np.array([[1,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1.]])
# light: the three stadium banks of the film, a cool sky and green bounce from the grass
for (x,y,zz,k,ang) in((18,40,30,2.6,7),(-26,34,-10,2.3,7),(10,26,-34,2.4,7)):
    l=bpy.data.lights.new('s','SUN');l.energy=k;l.angle=math.radians(ang);l.color=(1,.98,.94) if k>2.5 else (.9,.94,1);o=bpy.data.objects.new('s',l);sc.collection.objects.link(o);o.rotation_euler=Vector(sw(np.array([x,y,zz],float))).to_track_quat('Z','Y').to_euler()
wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;n=wd.node_tree.nodes;L=wd.node_tree.links;t=n.new('ShaderNodeTexCoord');s=n.new('ShaderNodeSeparateXYZ');r=n.new('ShaderNodeValToRGB');q=n.new('ShaderNodeMapRange');q.inputs[1].default_value=-1;L.new(t.outputs['Generated'],s.inputs[0]);L.new(s.outputs['Z'],q.inputs[0]);L.new(q.outputs[0],r.inputs[0]);e=r.color_ramp.elements;e[0].color=(.05,.11,.025,1);e[0].position=.45;e[1].color=(.75,.82,1.,1);e[1].position=.85;k=e.new(.53);k.color=(.22,.17,.19,1);L.new(r.outputs[0],n['Background'].inputs[0]);n['Background'].inputs[1].default_value=.62
# blades of grass that hide the soles: invisible themselves, they only cut him
rg=np.random.default_rng(5);P_=[];HP=np.load(D+'F_trainers.npy',mmap_mode='r').mean(1)
for c_,n_,r_ in [(HP[0],9000,.55)]+[(HP[k],900,.5) for k in range(1,len(HP),2)]:P_.append(np.c_[c_[0]+rg.uniform(-r_,r_,n_),c_[2]+rg.uniform(-r_,r_,n_)])
P_=np.vstack(P_);n_=len(P_);h_=rg.uniform(.016,.034,n_);a_=rg.uniform(0,6.28,n_);wd_=.0022;dx,dz=np.cos(a_)*wd_,np.sin(a_)*wd_;lx,lz=rg.normal(0,.006,n_),rg.normal(0,.006,n_);V_=np.stack([np.c_[P_[:,0]-dx,0*h_,P_[:,1]-dz],np.c_[P_[:,0]+dx,0*h_,P_[:,1]+dz],np.c_[P_[:,0]+lx,h_,P_[:,1]+lz]],1).reshape(-1,3);hm_=bpy.data.materials.new('cut');hm_.use_nodes=True;nn=hm_.node_tree.nodes;ho=nn.new('ShaderNodeHoldout');hm_.node_tree.links.new(ho.outputs[0],nn['Material Output'].inputs[0]);go=mesh('grass',V_,np.arange(n_*3).reshape(-1,3),mat=hm_,smooth=False);go.visible_shadow=False;go.visible_diffuse=False;go.visible_glossy=False
fl_=bpy.data.lights.new('fill','SUN');fl_.energy=.8;fl_.angle=.6;fl_.color=(1,.96,.92);fo=bpy.data.objects.new('fill',fl_);sc.collection.objects.link(fo)
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.sensor_fit='VERTICAL';cam.clip_start=.05
r=sc.render;r.engine='CYCLES';r.resolution_x=1080;r.resolution_y=1920;r.resolution_percentage=int(100*SCALE);r.film_transparent=True;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';sc.cycles.samples=SPP;sc.cycles.use_denoising=not MASK;sc.cycles.max_bounces=4;sc.cycles.adaptive_threshold=.03;r.threads_mode='FIXED';r.threads=4;r.use_persistent_data=False;sc.view_settings.view_transform='Filmic';sc.view_settings.look='High Contrast';sc.view_settings.exposure=.12
if MASK:sc.cycles.samples=4;sc.cycles.max_bounces=0
import time
if CROP:r.use_border=True;r.use_crop_to_border=True;r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=CROP
for f in FR:
    c=C[f];w=c[7];i=0 if w<50 else int(np.argmin(abs(FW-w)));
    dn=-HM[i][:3,1]/np.linalg.norm(HM[i][:3,1])*.017  # his neck is a little shorter than the body we dress
    for n_,(o,src) in O.items():
        v=np.array(FM[n_][i],float)+(dn*NK if n_=='head' else dn if n_ in('teeth','tongue') else 0);setpos(o,v if src is None else v[src])
    HK=HM[i].copy();HK[:3,3]+=dn;H=S3@HK@S3.T;bo.matrix_world=Matrix(H)
    gz=json.load(open(D+'gaze.json')) if __import__('os').path.exists(D+'gaze.json') else {};yaw,pit=gz.get('A' if w<50 else 'B',[0,0])
    for o,e_ in zip(eyes,EY):p=sw(e_[:3]);R=Matrix.Rotation(math.radians(yaw),4,'Z')@Matrix.Rotation(math.radians(90+pit),4,'X');o.matrix_world=Matrix(H)@Matrix.Translation(p)@R@Matrix.Scale(e_[3]*.985,4)
    p,t=Vector(sw(np.array(c[:3]))),Vector(sw(np.array(c[3:6])));co.location=p;co.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler();fo.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler();cam.angle_y=math.radians(c[6]);r.filepath=f'{OUT}/h{f:04d}.png';T0=time.time();bpy.ops.render.render(write_still=True);print('FRAME',f,round(time.time()-T0,1),flush=True)
