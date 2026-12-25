# The 3D shorts studio (runs inside Blender 4.0, EEVEE). A short = shots; a shot = build() once + frame(t) for every picture.
# World: metres, z up. A man at face=0 looks towards -y (towards a camera standing at -y). See README.md.
import bpy,sys,os,json,struct,math,random,numpy as np
from mathutils import Vector,Matrix,Quaternion,noise
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
REPO=os.path.abspath(HERE+'/../..');W=os.environ.get('SHORTS3D',REPO+'/.recordings/shorts3d');CH=W+'/char/';D=bpy.data
CL=np.load(W+'/clips.npz');BN=[str(b) for b in CL['bones']]
S=None;FOG=[None];FPS=30
def lin(c): return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
def col(h,a=1.):
    if not isinstance(h,str): return (*h[:3],a)
    h=h.lstrip('#');return (*[lin(int(h[i:i+2],16)/255) for i in (0,2,4)],a)
def ease(x): x=min(1,max(0,x));return x*x*(3-2*x)
def out(x): x=min(1,max(0,x));return 1-(1-x)**3
def mix(a,b,x): return a+(b-a)*x if not isinstance(a,(tuple,list,Vector)) else tuple(p+(q-p)*x for p,q in zip(a,b))
def rng(t,a,b): return min(1,max(0,(t-a)/(b-a))) if b!=a else float(t>=a)
def wob(t,s=0,f=.6): return noise.noise(Vector((t*f,s*7.3,1.7)))
# ---------------------------------------------------------------- scene
def start(w=720,h=1280,samples=12,dof=True):
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True)
    import addon_utils;addon_utils.enable('io_scene_gltf2')
    S=bpy.context.scene;r=S.render;r.engine='BLENDER_EEVEE';r.resolution_x=w;r.resolution_y=h;r.fps=FPS;r.image_settings.file_format='JPEG';r.image_settings.quality=96;e=S.eevee
    e.taa_render_samples=samples;e.use_gtao=True;e.gtao_distance=.35;e.gtao_factor=1.1;e.use_soft_shadows=True;e.shadow_cube_size='512';e.shadow_cascade_size='2048';e.light_threshold=.02;e.use_bloom=False;e.use_shadow_high_bitdepth=False;e.bokeh_max_size=28
    S.view_settings.view_transform='Standard';S.view_settings.look='None';S.view_settings.exposure=0.;S.view_settings.gamma=1.
    S.world=D.worlds.new('w');S.world.use_nodes=True;FOG[0]=None;_MATS.clear();_LIB.clear();MEN.clear();_FN.clear()
    c=D.cameras.new('cam');o=D.objects.new('cam',c);S.collection.objects.link(o);S.camera=o;c.sensor_fit='VERTICAL';c.sensor_height=24;c.clip_start=.02;c.clip_end=900;c.dof.use_dof=dof;return S
def sky(low,high=None,strength=1.,sun=None):
    n=S.world.node_tree;n.nodes.clear();o=n.nodes.new('ShaderNodeOutputWorld');b=n.nodes.new('ShaderNodeBackground');b.inputs[1].default_value=strength;n.links.new(b.outputs[0],o.inputs[0])
    if high is None: b.inputs[0].default_value=col(low);return
    g=n.nodes.new('ShaderNodeNewGeometry');sp=n.nodes.new('ShaderNodeSeparateXYZ');m=n.nodes.new('ShaderNodeMapRange');m.inputs[1].default_value=-.05;m.inputs[2].default_value=.75;r=n.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=col(low);r.color_ramp.elements[1].color=col(high)
    n.links.new(g.outputs['Incoming'],sp.inputs[0]);mu=n.nodes.new('ShaderNodeMath');mu.operation='MULTIPLY';mu.inputs[1].default_value=-1;n.links.new(sp.outputs[2],mu.inputs[0]);n.links.new(mu.outputs[0],m.inputs[0]);n.links.new(m.outputs[0],r.inputs[0]);n.links.new(r.outputs[0],b.inputs[0])
def cam(pos,tgt,lens=35,roll=0,focus=None,f=2.8,shake=0,t=0):
    o=S.camera;p=Vector(pos);g=Vector(tgt)
    if shake: p+=Vector((wob(t,1),wob(t,2),wob(t,3)))*shake;g+=Vector((wob(t,4),wob(t,5),wob(t,6)))*shake
    o.location=p;q=(g-p).to_track_quat('-Z','Y')
    if roll: q=q@Quaternion((0,0,1),math.radians(roll))
    o.rotation_mode='QUATERNION';o.rotation_quaternion=q;o.data.lens=lens;d=o.data.dof;d.focus_distance=focus if isinstance(focus,(int,float)) else ((Vector(focus) if focus is not None else g)-p).length;d.aperture_fstop=f
# ---------------------------------------------------------------- materials
_MATS={};_LIB={};_FN=[]
def _fog(nt,sh):
    """far things fade into the fog colour; cheap, and the same on every material"""
    if not FOG[0]: return sh
    c,den,st=FOG[0];cd=nt.nodes.new('ShaderNodeCameraData');a=nt.nodes.new('ShaderNodeMath');a.operation='SUBTRACT';a.inputs[1].default_value=st;b=nt.nodes.new('ShaderNodeMath');b.operation='MULTIPLY';b.inputs[1].default_value=-den;e=nt.nodes.new('ShaderNodeMath');e.operation='EXPONENT';k=nt.nodes.new('ShaderNodeMath');k.operation='SUBTRACT';k.inputs[0].default_value=1;k.use_clamp=True
    nt.links.new(cd.outputs['View Distance'],a.inputs[0]);nt.links.new(a.outputs[0],b.inputs[0]);nt.links.new(b.outputs[0],e.inputs[0]);nt.links.new(e.outputs[0],k.inputs[1]);em=nt.nodes.new('ShaderNodeEmission');em.inputs[0].default_value=col(c);m=nt.nodes.new('ShaderNodeMixShader');nt.links.new(k.outputs[0],m.inputs[0]);nt.links.new(sh,m.inputs[1]);nt.links.new(em.outputs[0],m.inputs[2]);_FN.append((a,b,em));return m.outputs[0]
def fog(c,den,start=0.):
    """set or move the fog: colour, how fast it thickens per metre, how far away it starts"""
    if not FOG[0]: FOG[0]=(c,den,start)
    FOG[0]=(c,den,start)
    for a,b,e in _FN: a.inputs[1].default_value=start;b.inputs[1].default_value=-den;e.inputs[0].default_value=col(c)
def mat(c='#ffffff',rough=.6,metal=0,glow=0,tex=None,alpha=None,spec=.35,name=None,uvscale=None,key=None,clip=False,rim=0,fog=True,bump=None):
    k=key or json.dumps([c,rough,metal,glow,tex,alpha,spec,uvscale,clip,rim,fog,bump]);
    if k in _MATS: return _MATS[k]
    m=D.materials.new(name or 'm');m.use_nodes=True;n=m.node_tree;p=n.nodes['Principled BSDF'];o=n.nodes['Material Output'];p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;p.inputs['Specular IOR Level'].default_value=spec;p.inputs['Base Color'].default_value=col(c)
    if tex:
        i=n.nodes.new('ShaderNodeTexImage');i.name='TEX';i.image=D.images.load(tex,check_existing=True);n.links.new(i.outputs[0],p.inputs['Base Color'])
        if uvscale: tc=n.nodes.new('ShaderNodeTexCoord');mp=n.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(*uvscale,1);n.links.new(tc.outputs['UV'],mp.inputs[0]);n.links.new(mp.outputs[0],i.inputs[0])
        if alpha=='tex': n.links.new(i.outputs[1],p.inputs['Alpha']);m.blend_method='CLIP' if clip else 'HASHED';m.shadow_method='CLIP' if clip else 'NONE';m.alpha_threshold=.4
        if glow: n.links.new(i.outputs[0],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=glow
    elif glow: p.inputs['Emission Color'].default_value=col(c);p.inputs['Emission Strength'].default_value=glow
    if isinstance(alpha,(int,float)): p.inputs['Alpha'].default_value=alpha;m.blend_method='BLEND';m.shadow_method='NONE';m.use_backface_culling=False;m.show_transparent_back=False
    s=p.outputs[0]
    if rim:   # a coloured edge light painted into the material: the cartoon-film look, no extra lamp
        lw=n.nodes.new('ShaderNodeLayerWeight');lw.inputs[0].default_value=.28;pw=n.nodes.new('ShaderNodeMath');pw.operation='POWER';pw.inputs[1].default_value=2.2;n.links.new(lw.outputs['Facing'],pw.inputs[0]);mu=n.nodes.new('ShaderNodeMath');mu.operation='MULTIPLY';mu.inputs[1].default_value=rim if isinstance(rim,(int,float)) else rim[0];n.links.new(pw.outputs[0],mu.inputs[0]);em=n.nodes.new('ShaderNodeEmission');em.inputs[0].default_value=col('#cfe6ff' if isinstance(rim,(int,float)) else rim[1]);n.links.new(mu.outputs[0],em.inputs[1]);ad=n.nodes.new('ShaderNodeAddShader');n.links.new(s,ad.inputs[0]);n.links.new(em.outputs[0],ad.inputs[1]);s=ad.outputs[0]
    if fog: s=_fog(n,s)
    n.links.new(s,o.inputs[0]);_MATS[k]=m;return m
def flat(c,glow=1.,alpha=None,fog=False): return mat(c,1,glow=glow,alpha=alpha,spec=0,fog=fog,key='flat'+str((c,glow,alpha,fog)))
# ---------------------------------------------------------------- shapes
def obj(me,m=None,loc=(0,0,0),rot=(0,0,0),sc=1,parent=None,smooth=False,name='o'):
    o=D.objects.new(name,me);S.collection.objects.link(o);o.location=loc;o.rotation_euler=[math.radians(a) for a in rot];o.scale=(sc,)*3 if isinstance(sc,(int,float)) else sc
    if m is not None and me: me.materials.clear();me.materials.append(m)
    if smooth and me: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if parent: o.parent=parent
    return o
def mesh(v,f,uv=None,name='me'):
    me=D.meshes.new(name);me.from_pydata(v,[],f)
    if uv is not None:
        l=me.uv_layers.new();i=0
        for p in f:
            for k in p: l.data[i].uv=uv[k];i+=1
    me.update();return me
def bm(op,**k):
    import bmesh;b=bmesh.new();getattr(bmesh.ops,op)(b,**k);me=D.meshes.new(op);b.to_mesh(me);b.free();return me
def box(sz,m,loc=(0,0,0),rot=(0,0,0),bev=0,parent=None):
    x,y,z=[a/2 for a in sz];me=mesh([(a*x,b*y,c*z) for a in(-1,1) for b in(-1,1) for c in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]);o=obj(me,m,loc,rot,parent=parent)
    if bev: b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3;me.polygons.foreach_set('use_smooth',[True]*6);me.use_auto_smooth=True;me.auto_smooth_angle=.9
    return o
def cyl(r,h,m,loc=(0,0,0),rot=(0,0,0),r2=None,seg=24,parent=None): return obj(bm('create_cone',cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h),m,loc,rot,parent=parent,smooth=seg>12)
def ball_mesh(seg=32): return bm('create_uvsphere',u_segments=seg*2,v_segments=seg,radius=1)
def sph(r,m,loc=(0,0,0),sc=None,seg=16,parent=None): return obj(ball_mesh(seg),m,loc,sc=[r*a for a in (sc or (1,1,1))],parent=parent,smooth=True)
def plane(w,h,m,loc=(0,0,0),rot=(0,0,0),uv=(0,0,1,1),parent=None): a,b,c,d=uv;return obj(mesh([(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],[(a,b),(c,b),(c,d),(a,d)]),m,loc,rot,parent=parent)
def card(w,h,m,loc,rot=(90,0,0),**k): return plane(w,h,m,loc,rot,**k)
def tube(pts,r,m,closed=False,name='tube',res=6):
    c=D.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=res;s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_cyclic_u=closed;o=D.objects.new(name,c);S.collection.objects.link(o);c.materials.append(m);return o
def words3d(t,size,m,loc,rot=(90,0,0),depth=.02,font=None,align='CENTER',parent=None):
    c=D.curves.new('t','FONT');c.body=t;c.size=size;c.extrude=depth;c.bevel_depth=depth*.25;c.align_x=align;c.align_y='CENTER';c.font=D.fonts.load(font or REPO+'/tools/video-factory/assets/Anton.ttf',check_existing=True);o=D.objects.new('t',c);S.collection.objects.link(o);c.materials.append(m);o.location=loc;o.rotation_euler=[math.radians(a) for a in rot]
    if parent: o.parent=parent
    return o
def show(o,on): 
    for q in ([o] if not isinstance(o,(list,tuple)) else o): q.hide_render=not on;[setattr(c,'hide_render',not on) for c in q.children_recursive]
# ---------------------------------------------------------------- lights
def light(kind,loc,tgt=(0,0,1),e=100,c='#ffffff',size=1,shadow=True,angle=.05,spot=60,soft=.3):
    l=D.lights.new('l',kind);l.energy=e;l.color=col(c)[:3];l.use_shadow=shadow;l.use_contact_shadow=False
    if kind=='AREA': l.size=size;l.use_custom_distance=False
    if kind=='SUN': l.angle=angle;l.shadow_cascade_max_distance=60;l.shadow_cascade_count=3;l.shadow_cascade_fade=.2
    if kind=='SPOT': l.spot_size=math.radians(spot);l.spot_blend=soft;l.shadow_soft_size=size*.3
    if kind=='POINT': l.shadow_soft_size=size*.3
    o=D.objects.new('l',l);S.collection.objects.link(o);o.location=loc;d=Vector(tgt)-Vector(loc);o.rotation_euler=(d if d.length else Vector((0,0,-1))).to_track_quat('-Z','Y').to_euler();return o
# ---------------------------------------------------------------- people
def _q(x): return Quaternion((float(x[3]),float(x[0]),float(-x[2]),float(x[1])))   # glTF xyzw, y up -> Blender wxyz, z up
_JS={}
def _nodes(b):
    if b in _JS: return _JS[b]
    raw=open(CH+b+'.glb','rb').read();n=struct.unpack('<I',raw[12:16])[0];j=json.loads(raw[20:20+n]);N={};par={}
    for i,q in enumerate(j['nodes']):
        for c in q.get('children',[]): par[c]=i
    for i,q in enumerate(j['nodes']): N[q.get('name')]=dict(r=_q(q.get('rotation',[0,0,0,1])),t=Vector((q.get('translation',[0,0,0])[0],-q.get('translation',[0,0,0])[2],q.get('translation',[0,0,0])[1])),s=q.get('scale',[1,1,1])[0],p=j['nodes'][par[i]].get('name') if i in par else None)
    _JS[b]=(N,j['scenes'][0].get('extras',{}));return _JS[b]
MEN=[]
class Man:
    def __init__(s,body='toon-p1',scale=1.,rim=.35,rough=.72,**wear):
        s.body=body;s.wear=wear;s.N,s.meta=_nodes(body);a=set(D.objects)
        bpy.ops.import_scene.gltf(filepath=CH+body+'.glb');new=[o for o in D.objects if o not in a];s.arm=next(o for o in new if o.type=='ARMATURE');s.me=next(o for o in new if o.type=='MESH' and o.find_armature());s.root=D.objects.new('root',None);S.collection.objects.link(s.root)
        for o in new:
            if o.type=='MESH' and o!=s.me: D.objects.remove(o)
        s.arm.parent=s.root;s.root.scale=(scale,)*3;s.scale=scale;s.faces={}
        t=wear.pop('texture',None) or dress_out(body,wear);s.mat=mat(tex=t,rough=rough,spec=.25,rim=rim,key=f'man{len(MEN)}{t}{rim}{FOG[0]}');s.me.data.materials.clear();s.me.data.materials.append(s.mat);s.tex0=t
        B=s.arm.data.bones;s.C={}
        def rest(n):
            q=s.N[n];p=q['p'];return (rest(p) if p in B else Matrix())@(Matrix.Translation(q['t'])@q['r'].to_matrix().to_4x4())
        for n in B.keys():
            if n in s.N: s.C[n]=(rest(n).to_quaternion().inverted()@B[n].matrix_local.to_quaternion()).normalized()
        for p in s.arm.pose.bones: p.rotation_mode='QUATERNION'
        s.fing=s.meta.get('fingers',{});s.k=1.;s.lift=0.;s.k=s._fit();MEN.append(s)
    def _fk(s,q,h):
        """where every joint is (armature space, cm), from local turns"""
        P={};R={}
        for n in ('Hips','Spine02','Spine01','Spine','neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase'):
            if n not in s.N: continue
            nd=s.N[n];p=nd['p'];t=h if n=='Hips' else nd['t'];r=q.get(n,nd['r'])
            if p in R: P[n]=P[p]+R[p]@t;R[n]=R[p]@r
            else: P[n]=Vector(t);R[n]=r.copy()
        return P,R
    def _fit(s):
        q,h=s._clip('mocap_idle',0);P,_=s._fk(q,h);low=min(P['LeftToeBase'][2],P['RightToeBase'][2]);rl=s._rest_toe();return (h[2]-(low-rl))/h[2]
    def _rest_toe(s):
        P,_=s._fk({},s.N['Hips']['t']);return min(P['LeftToeBase'][2],P['RightToeBase'][2])
    def _clip(s,c,t,loop=False,mirror=False):
        Q=CL['q_'+c];H=CL['h_'+c];F=len(Q);f=t*30.
        f=f%(F-1) if loop else min(max(f,0),F-1);i=int(f);k=f-i;i2=min(i+1,F-1);a=Q[i];b=Q[i2];sg=np.sign((a*b).sum(1,keepdims=True));sg[sg==0]=1;q=a*(1-k)+b*sg*k;q/=np.linalg.norm(q,axis=1,keepdims=True);h=H[i]*(1-k)+H[i2]*k
        o={}
        for n,v in zip(BN,q):
            if mirror: n=n.replace('Left','#').replace('Right','Left').replace('#','Right');v=(v[0],-v[1],-v[2],v[3])
            o[n]=_q(v)
        x=-h[0] if mirror else h[0];return o,Vector((x,-h[2],h[1]))
    def pose(s,clip,t,loop=None,speed=1.,mirror=False,mixin=None,look=(0,0),curl=.35,inplace=False,plant=False,lean=0,arms=None,turn=None):
        """clip at t. mixin=[(clip,t,weight[,bones])]; look=(yaw,pitch) deg for the head; curl 0 open hand .. 1 fist"""
        clip=clip if '_' in clip and 'q_'+clip in CL else ('mocap_'+clip if 'q_mocap_'+clip in CL else 'football_'+clip);loop=loop if loop is not None else clip.split('_',1)[1] in ('idle','walk','jog','run','sprint','dribble_run','side_step_l','side_step_r','shuffle_l','shuffle_r','slump_walk','walk_confident','walk_relaxed','walk_formal','jog_easy','seated_idle','seated_talk','idle_relaxed','idle_relaxed_m','idle_talk','talk','applause','juggle','cone_dribble','celebrate_safe','ready_shuffle','sit_idle','shirt_hold')
        q,h=s._clip(clip,t*speed,loop,mirror)
        for m in mixin or []:
            c2,t2,w=m[:3];c2=c2 if 'q_'+c2 in CL else ('mocap_'+c2 if 'q_mocap_'+c2 in CL else 'football_'+c2);q2,h2=s._clip(c2,t2,m[4] if len(m)>4 else False);B=m[3] if len(m)>3 and m[3] else None
            for n in q:
                if B is None or any(b in n for b in B): q[n]=q[n].slerp(q2[n],w)
            if B is None: h=h.lerp(h2,w)
        if inplace: h=Vector((0,0,h[2]))
        h=Vector((h[0]*s.k,h[1]*s.k,h[2]*s.k))
        if any(look) or lean or arms or turn:
            P,R=s._fk(q,h)
            def bend(n,ax,deg):
                p=s.N[n]['p'];Rp=R.get(p,Quaternion());A=Quaternion(ax,math.radians(deg));q[n]=Rp.inverted()@A@Rp@q.get(n,s.N[n]['r'])
            if lean: bend('Spine02',(1,0,0),lean);P,R=s._fk(q,h)
            for n,ax,d in turn or []: bend(n,ax,d);P,R=s._fk(q,h)
            if any(look):
                for n,w in (('neck',.4),('Head',.6)): bend(n,(0,0,1),look[0]*w);P,R=s._fk(q,h);bend(n,(1,0,0),look[1]*w);P,R=s._fk(q,h)
        if plant: P,R=s._fk(q,h);h[2]-=min(P['LeftToeBase'][2],P['RightToeBase'][2])-s._rest_toe()
        for n,p in s.arm.pose.bones.items():
            if n not in s.C: continue
            C=s.C[n];rr=s.N[n]['r'];b=q.get(n)
            if b is None: p.rotation_quaternion=(1,0,0,0)
            else: p.rotation_quaternion=C.inverted()@rr.inverted()@b@C
            if n=='Hips': p.location=C.inverted()@(rr.inverted()@(h-s.N[n]['t']))
        s.grip(curl);return s
    def grip(s,curl,side='LR'):
        cu=curl if isinstance(curl,(tuple,list)) else (curl,curl)
        for i,sd in enumerate('LR'):
            for f,g in (s.fing.get(sd) or {}).items():
                ax=Vector((g['axis'][0],-g['axis'][2],g['axis'][1]))
                for k,b in enumerate(g['bones']):
                    if b not in s.C: continue
                    B=s.arm.data.bones[b].matrix_local.to_quaternion();a=cu[i]*(38 if f=='thumb' else (62,78,55)[k]);s.arm.pose.bones[b].rotation_quaternion=B.inverted()@Quaternion(ax,math.radians(a))@B
    def at(s,x,y,face=0,z=0): s.root.location=(x,y,z);s.root.rotation_euler=(0,0,math.radians(face));return s
    def joint(s,n):
        bpy.context.view_layer.update();return s.arm.matrix_world@s.arm.pose.bones[n].head
    def hold(s,o,side='R',off=(0,0,0),rot=(0,0,0)):
        """put an object in his hand: off in metres along (fingers, palm, thumb)"""
        bpy.context.view_layer.update();h=s.meta.get('hands',{}).get(side);n='RightHand' if side=='R' else 'LeftHand';pb=s.arm.pose.bones[n];R=(s.arm.matrix_world@pb.matrix).to_quaternion()@s.arm.data.bones[n].matrix_local.to_quaternion().inverted();v=lambda a:(R@Vector((a[0],-a[2],a[1]))).normalized()
        al,pa,th=v(h['along']),v(h['palm']),v(h['thumb']);p=s.arm.matrix_world@pb.head;o.location=p+al*(off[0]+.09)*s.scale+pa*(off[1]+.03)*s.scale+th*off[2]*s.scale;M=Matrix((th,al,th.cross(al))).transposed().to_4x4();o.rotation_mode='QUATERNION';o.rotation_quaternion=M.to_quaternion()@Matrix.Rotation(math.radians(rot[2]),4,'Z').to_quaternion()@Matrix.Rotation(math.radians(rot[1]),4,'Y').to_quaternion()@Matrix.Rotation(math.radians(rot[0]),4,'X').to_quaternion()
    def on(s,o,bone,off=(0,0,0),rot=(0,0,0)):
        """fix an object to one of his bones: off in metres from the joint, his own x (his left), y back, z up"""
        bpy.context.view_layer.update();pb=s.arm.pose.bones[bone];R=(s.arm.matrix_world@pb.matrix).to_quaternion()@s.arm.data.bones[bone].matrix_local.to_quaternion().inverted();o.location=s.arm.matrix_world@pb.head+R@(Vector(off)*s.scale);o.rotation_mode='QUATERNION';o.rotation_quaternion=R@Matrix.Rotation(math.radians(rot[0]),4,'X').to_quaternion()
    def head(s,o,off=(0,0,0),rot=(0,0,0)): s.on(o,'Head',off,rot)   # hats, whistles, glasses
    def near(s,n,off=(0,0,0)):
        """a point beside one of his bones: off in metres, his own x (his left), y back, z up, turning with the bone"""
        bpy.context.view_layer.update();pb=s.arm.pose.bones[n];R=(s.arm.matrix_world@pb.matrix).to_quaternion()@s.arm.data.bones[n].matrix_local.to_quaternion().inverted();return s.arm.matrix_world@pb.head+R@(Vector(off)*s.scale)
    def reach(s,side,T,pole=(0,0,-1)):
        """bend an arm so the wrist gets to T (world). pole: which way the elbow points (world). call after pose()"""
        A='Left' if side=='L' else 'Right';pb=s.arm.pose.bones;M=s.arm.matrix_world;up=bpy.context.view_layer.update;up();w=lambda n:M@pb[n].head
        def turn(n,o,a,b): R=Matrix.Translation(o)@a.rotation_difference(b).to_matrix().to_4x4()@Matrix.Translation(-o);pb[n].matrix=M.inverted()@(R@(M@pb[n].matrix));up()
        S_,E,H=w(A+'Arm'),w(A+'ForeArm'),w(A+'Hand');a=(E-S_).length;b=(H-E).length;d=Vector(T)-S_;L=max(abs(a-b)+.01,min(d.length,(a+b)*.997));u=d.normalized();c=(a*a+L*L-b*b)/(2*a*L);p=Vector(pole);p=p-u*p.dot(u);p=p.normalized() if p.length>1e-4 else u.orthogonal().normalized()
        turn(A+'Arm',S_,E-S_,u*(a*c)+p*(a*math.sqrt(max(0,1-c*c))));E=w(A+'ForeArm');turn(A+'ForeArm',E,w(A+'Hand')-E,S_+u*L-E);return s
    def mouth(s,out=.0):
        """where his mouth is, for m.head(): the painted mouth, just in front of the lips"""
        j=s.meta['joints']['Head'];f=s.meta['face'];return (0,-(f['frontZ']-j[2]+out),f['chinY']+.062-j[1])
    def feel(s,f):
        """swap the painted face (faces.py)"""
        if f not in s.faces: s.faces[f]=D.images.load(dress_out(s.body,{**s.wear,'face':f}),check_existing=True) if f else D.images.load(s.tex0,check_existing=True)
        s.mat.node_tree.nodes['TEX'].image=s.faces[f];return s
    def see(s,on): s.me.hide_render=not on
DRY=None;import re as _re;_VER=_re.search(r"N,'(v\d+)'",open(HERE+'/dress.py').read())[1]
def dress_out(body,wear):
    """painting needs OpenCV: done by the normal python (prepaint.py) before Blender starts; here we only look it up"""
    p=W+'/tex/index.json';I=json.load(open(p)) if os.path.exists(p) else {};k=_VER+body+'|'+json.dumps(wear,sort_keys=True)
    if k in I and os.path.exists(I[k]): return I[k]
    if DRY is not None: (DRY.append([body,wear]) if [body,wear] not in DRY else None);return W+'/surf/tiles.png'
    import subprocess;o=subprocess.run(['/usr/local/bin/python3' if os.path.exists('/usr/local/bin/python3') else 'python3',HERE+'/paint1.py',body,json.dumps(wear)],capture_output=True,text=True,env={**os.environ,'PYTHONPATH':'','PYTHONHOME':''});r=o.stdout.strip().split('\n')[-1]
    if not r.endswith('.png'): raise RuntimeError(o.stderr[-900:])
    I=json.load(open(p)) if os.path.exists(p) else {};I[k]=r;json.dump(I,open(p,'w'));return r
def shoot(path):
    S.render.filepath=path;bpy.ops.render.render(write_still=True)
