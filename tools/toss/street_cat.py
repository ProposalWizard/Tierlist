import bpy, math, sys
from mathutils import Vector, Matrix
def clear(): bpy.ops.wm.read_factory_settings(use_empty=True)
def ball(p,r,s=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=r,location=p,rotation=[math.radians(a) for a in rot]); bpy.context.object.scale=s
def limb(pts,rs):
    for (a,ra),(b,rb) in zip(list(zip(pts,rs))[:-1],list(zip(pts,rs))[1:]):
        a,b=Vector(a),Vector(b); n=max(2,int((b-a).length/0.008))
        for i in range(n+1): t=i/n; ball(a.lerp(b,t),ra+(rb-ra)*t)
def ear(p,yaw,pitch=0):
    bpy.ops.mesh.primitive_cone_add(vertices=14,radius1=.021,radius2=.002,depth=.05,location=p,rotation=(math.radians(-10+pitch),math.radians(yaw),0)); bpy.context.object.scale=(1,.55,1)
# blender z up, the cat faces -y
def head(x,y,z,ear_back=0):
    ball((x,y,z),.052,(1,.95,.9)); ball((x,y-.042,z-.014),.024,(1.15,.9,.8)); ball((x-.022,y-.02,z-.01),.026); ball((x+.022,y-.02,z-.01),.026); ear((x-.03,y+.004,z+.058),-16,ear_back); ear((x+.03,y+.004,z+.058),16,ear_back)
def sit():
    ball((0,.06,.085),.088,(.95,1.1,.98)); ball((0,.02,.15),.068,(.9,.9,1.3)); ball((0,-.02,.21),.052,(.9,.9,1.2)); head(0,-.045,.30)
    for s in (-1,1): limb([(s*.03,-.045,.18),(s*.032,-.06,.10),(s*.03,-.062,.02)],[.03,.022,.016]); ball((s*.03,-.075,.014),.018,(1,1.4,.75)); ball((s*.07,.05,.06),.05,(.7,1.2,1.1)); ball((s*.07,-.02,.016),.019,(1,1.7,.8))
    limb([(0,.14,.03),(.06,.20,.022),(.14,.18,.02),(.17,.10,.02),(.15,.03,.024)],[.022,.02,.018,.016,.012])
def leap():
    limb([(0,-.12,.20),(0,0,.215),(0,.13,.20)],[.058,.056,.062]); limb([(0,-.15,.215),(0,-.21,.25)],[.046,.036]); head(0,-.25,.275,-25)
    for s in (-1,1): limb([(s*.035,-.13,.18),(s*.035,-.22,.13),(s*.035,-.31,.11)],[.03,.02,.014]); ball((s*.035,-.325,.108),.016,(1,1.4,.8)); limb([(s*.04,.14,.18),(s*.045,.21,.12),(s*.042,.25,.145),(s*.04,.34,.09)],[.045,.03,.02,.014]); ball((s*.04,.355,.085),.016,(1,1.5,.8))
    limb([(0,.18,.215),(0,.27,.27),(0,.36,.33),(0,.44,.35)],[.02,.018,.017,.012])
def make(f,name):
    for o in list(bpy.data.objects): 
        if o.name not in done: pass
    f(); obs=[o for o in bpy.data.objects if o.name not in done]; 
    for o in bpy.data.objects: o.select_set(o in obs)
    bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); o=bpy.context.object; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    m=o.modifiers.new("r","REMESH"); m.mode="VOXEL"; m.voxel_size=.0055; m.use_smooth_shade=True; s=o.modifiers.new("s","SMOOTH"); s.iterations=5; s.factor=.5; d=o.modifiers.new("d","DECIMATE"); d.ratio=.055
    bpy.ops.object.convert(target="MESH"); o=bpy.context.object; o.name=name; o.data.name=name; bpy.ops.object.shade_smooth(); done.add(o.name); print(name,len(o.data.polygons),[round(v,2) for v in o.dimensions])
clear(); done=set(); make(sit,"cat.sit"); make(leap,"cat.leap")
bpy.ops.object.select_all(action="SELECT"); bpy.ops.export_scene.gltf(filepath=sys.argv[1],export_format="GLB",export_texcoords=False,export_materials="NONE")
