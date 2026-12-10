# v48 scene: interview room + night pitch + bench. Renders stills; faces are drawn later in compose.py.
# Usage: blender -b -P scene.py -- <outdir> [shot ...]
import bpy, math, sys, os, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["/tmp/v48"]
OUT = a[0]; ONLY = a[1:]
os.makedirs(OUT, exist_ok=True)
FONT = "/usr/share/fonts/opentype/inter/Inter-Black.otf"

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
col = sc.collection
MATS = {}

def mat(name, c, rough=0.55, emit=0.0, metal=0.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*c, 1); b.inputs["Emission Strength"].default_value = emit
    MATS[name] = m; return m

def link(o, parent=None, m=None):
    col.objects.link(o) if o.name not in col.objects else None
    if m:
        o.data.materials.clear(); o.data.materials.append(m)
    if parent: o.parent = parent
    return o

def smooth(o):
    for p in o.data.polygons: p.use_smooth = True

def box(n, loc, size, m, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.name = n; o.scale = size
    if m: o.data.materials.append(m)
    if parent: o.parent = parent
    return o

def sph(n, loc, r, m, scale=(1, 1, 1), parent=None, seg=40):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=seg // 2)
    o = bpy.context.object; o.name = n; o.scale = scale; smooth(o)
    if m: o.data.materials.append(m)
    if parent: o.parent = parent
    return o

def cyl(n, loc, r, h, m, rot=(0, 0, 0), parent=None, v=24):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=rot, vertices=v)
    o = bpy.context.object; o.name = n; smooth(o)
    if m: o.data.materials.append(m)
    if parent: o.parent = parent
    return o

def limb(n, p0, p1, r, m, parent=None):
    p0 = Vector(p0); p1 = Vector(p1); d = p1 - p0
    o = cyl(n, (p0 + p1) / 2, r, d.length, m, parent=parent, v=12)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    return o

def text(n, s, loc, size, m, rot=(math.pi / 2, 0, 0), align='CENTER', parent=None):
    cu = bpy.data.curves.new(n, 'FONT'); cu.body = s; cu.size = size
    cu.font = bpy.data.fonts.load(FONT, check_existing=True); cu.align_x = align; cu.align_y = 'CENTER'
    cu.extrude = 0.002
    o = bpy.data.objects.new(n, cu); col.objects.link(o); o.location = loc; o.rotation_euler = rot
    o.data.materials.append(m)
    if parent: o.parent = parent
    return o

# ---------------------------------------------------------------- people
HEADS = {}   # name -> (head object, forward vector local)

def person(n, loc, yaw_deg, shirt, skin, hair, seated=False, cap=False, coat=False, arms="down", bib=None):
    root = bpy.data.objects.new(n, None); col.objects.link(root)
    root.location = loc; root.rotation_euler = (0, 0, math.radians(yaw_deg))
    ms = mat(n + "_shirt", shirt, 0.7); mk = mat("skin_" + n, skin, 0.5); mh = mat("hair_" + n, hair, 0.8)
    mw = mat("shorts", (0.92, 0.92, 0.92), 0.7); mso = mat("socks", (0.9, 0.9, 0.9), 0.7)
    mboot = mat("boot", (0.05, 0.05, 0.05), 0.4)
    hip = 0.52 if seated else 0.78
    # torso (rounded tee), forward is -Y
    sph(n + "_torso", (0, 0, hip + 0.27), 0.27, ms, (0.95, 0.62, 1.0), root)
    if bib: sph(n + "_bib", (0, 0, hip + 0.29), 0.275, mat("bib", bib, 0.8), (0.97, 0.64, 0.86), root)
    if coat:
        box(n + "_coat", (0, 0, hip - 0.1), (0.5, 0.34, 0.5), ms, root)
    # shorts
    sph(n + "_shorts", (0, 0, hip + 0.02), 0.2, mw if not coat else ms, (1.15, 0.8, 0.65), root)
    # legs
    for s in (-1, 1):
        x = 0.1 * s
        if seated:
            limb(n + f"_thigh{s}", (x, 0, hip), (x, -0.42, hip), 0.055, mw if not coat else ms, root)
            limb(n + f"_shin{s}", (x, -0.42, hip), (x, -0.45, 0.06), 0.04, mso if not coat else ms, root)
            sph(n + f"_boot{s}", (x, -0.5, 0.05), 0.07, mboot, (0.8, 1.5, 0.6), root)
        else:
            limb(n + f"_leg{s}", (x, 0, hip), (x * 1.2, 0, 0.08), 0.045, mk if not coat else ms, root)
            limb(n + f"_sock{s}", (x * 1.15, 0, 0.42), (x * 1.2, 0, 0.08), 0.05, mso if not coat else ms, root)
            sph(n + f"_boot{s}", (x * 1.2, -0.05, 0.05), 0.07, mboot, (0.8, 1.5, 0.6), root)
    # arms
    sh = hip + 0.44
    for s in (-1, 1):
        x = 0.25 * s
        sph(n + f"_sleeve{s}", (x, 0, sh - 0.03 + (0.045 if arms == "shrug" else 0)), 0.09, ms, (1, 1, 1.1), root)
        if arms == "table":
            e = (x * 1.15, -0.22, sh - 0.25); h = (x * 0.55, -0.55, sh - 0.2)
        elif arms == "shrug":
            e = (x * 1.75, -0.06, sh - 0.14); h = (x * 2.05, -0.2, sh + 0.06)
        elif arms == "armup" and s == -1:
            e = (x * 1.25, -0.03, sh + 0.24); h = (x * 1.3, -0.06, sh + 0.52)
        else:
            e = (x * 1.25, 0.02, sh - 0.28); h = (x * 1.3, 0.0, sh - 0.55)
        limb(n + f"_upper{s}", (x, 0, sh - 0.05), e, 0.04, mk if not coat else ms, root)
        limb(n + f"_fore{s}", e, h, 0.035, mk, root)
        sph(n + f"_hand{s}", h, 0.055, mk, parent=root)
    # head
    hz = hip + 0.86
    head = sph(n + "_head", (0, 0, hz), 0.3, mk, parent=root, seg=48)
    if cap:
        mc = mat("capnavy", (0.05, 0.06, 0.1), 0.5)
        cyl(n + "_cap", (0, 0.02, hz + 0.25), 0.29, 0.16, mc, parent=root, v=40)
        cyl(n + "_captop", (0, 0.04, hz + 0.33), 0.33, 0.05, mc, parent=root, v=40)
        cyl(n + "_band", (0, 0.02, hz + 0.19), 0.297, 0.04, mat("capgold", (0.75, 0.6, 0.2), 0.3, metal=0.6), parent=root, v=40)
        b = cyl(n + "_brim", (0, -0.25, hz + 0.17), 0.17, 0.02, mat("brim", (0.02, 0.02, 0.02), 0.2), parent=root, v=32)
        b.scale = (1.1, 0.75, 1); b.rotation_euler = (math.radians(-12), 0, 0)
    else:
        hr = sph(n + "_hair", (0, 0.045, hz + 0.06), 0.305, mh, (1.0, 1.0, 0.88), root, seg=48)
    HEADS[n] = head
    return root

def all_children(root):
    out = [root]
    for c in root.children: out += all_children(c)
    return out

def show(root, on):
    for o in all_children(root): o.hide_render = not on

# ---------------------------------------------------------------- world + render
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.012, 0.018, 0.04, 1); bg.inputs[1].default_value = 1.0
sc.render.engine = 'BLENDER_EEVEE'
sc.eevee.taa_render_samples = 24
sc.eevee.use_gtao = True; sc.eevee.gtao_distance = 0.6
sc.eevee.use_soft_shadows = True; sc.eevee.shadow_cube_size = '1024'; sc.eevee.shadow_cascade_size = '2048'
sc.eevee.use_bloom = True; sc.eevee.bloom_intensity = 0.04
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.render.resolution_x = 1080; sc.render.resolution_y = 1920; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 94

# ================================================================ ROOM (origin)
ROOM = []
def R(o): ROOM.append(o); return o
wall = mat("wall", (0.055, 0.06, 0.055), 0.85); floor = mat("floor", (0.07, 0.07, 0.07), 0.8)
R(box("r_floor", (0, -1, -0.05), (7, 8, 0.1), floor))
R(box("r_back", (0, 1.9, 1.6), (7, 0.1, 3.4), wall))
R(box("r_left", (-2.4, -1, 1.6), (0.1, 8, 3.4), wall))
R(box("r_right", (2.4, -1, 1.6), (0.1, 8, 3.4), wall))
R(box("r_ceil", (0, -1, 3.2), (7, 8, 0.1), wall))
panel = mat("panel", (0.085, 0.09, 0.085), 0.9)
for i, x in enumerate((-1.8, -0.6, 0.6, 1.8)):
    R(box(f"r_pan{i}", (x, 1.84, 1.3), (1.1, 0.03, 1.9), panel))
# radiator
rad = mat("rad", (0.75, 0.74, 0.7), 0.35, metal=0.3)
for i in range(9):
    R(cyl(f"r_rad{i}", (0.75 + i * 0.075, 1.72, 0.65), 0.028, 0.75, rad))
R(cyl("r_radpipe", (1.05, 1.72, 0.27), 0.02, 0.8, rad, rot=(0, math.pi / 2, 0)))
# door (left wall)
R(box("r_door", (-2.33, 0.6, 1.05), (0.06, 0.95, 2.1), mat("door", (0.07, 0.17, 0.2), 0.6)))
R(box("r_doorframe", (-2.36, 0.6, 1.07), (0.05, 1.08, 2.2), mat("frame", (0.6, 0.55, 0.42), 0.6)))
# table, chairs
tab = mat("table", (0.42, 0.43, 0.44), 0.55)
R(box("r_table", (0, -0.78, 0.76), (1.9, 0.95, 0.05), tab))
for sx in (-0.85, 0.85):
    for sy in (-1.15, -0.4):
        R(cyl(f"r_tleg{sx}{sy}", (sx, sy, 0.37), 0.025, 0.74, mat("steel", (0.3, 0.3, 0.3), 0.3, metal=0.8)))
wood = mat("wood", (0.45, 0.24, 0.1), 0.5)
R(box("r_chairseat", (0, 0.05, 0.47), (0.5, 0.46, 0.05), wood))
R(box("r_chairback", (0, 0.29, 0.85), (0.5, 0.04, 0.6), wood))
R(box("r_dchair", (0.9, -1.95, 0.47), (0.5, 0.46, 0.05), wood))
R(box("r_dchairback", (0.9, -2.2, 0.8), (0.5, 0.04, 0.6), wood))
# props on table
R(cyl("r_mug", (0.62, -0.55, 0.84), 0.05, 0.11, mat("mug", (0.1, 0.25, 0.6), 0.4)))
R(box("r_rec", (-0.7, -0.6, 0.82), (0.26, 0.16, 0.07), mat("rec", (0.85, 0.45, 0.08), 0.5)))
R(box("r_file", (0.05, -1.0, 0.79), (0.62, 0.44, 0.006), mat("manila", (0.85, 0.7, 0.42), 0.8), rot=(0, 0, math.radians(-6))))
ink = mat("ink", (0.08, 0.06, 0.04), 0.9)
R(text("r_file_t1", "CASE FILE", (0.05, -0.92, 0.795), 0.075, ink, rot=(0, 0, math.radians(-6))))
R(text("r_file_t2", "SUSPECT: GYÖKERES", (0.06, -1.03, 0.795), 0.045, ink, rot=(0, 0, math.radians(-6))))
R(text("r_file_t3", "BEST PLAYER IN THE WORLD?", (0.07, -1.12, 0.795), 0.032, mat("red_ink", (0.6, 0.05, 0.03), 0.9), rot=(0, 0, math.radians(-6))))
R(cyl("r_pen", (-0.25, -1.25, 0.79), 0.008, 0.16, ink, rot=(0, math.pi / 2, 0.3)))
# lamp
R(cyl("r_lampcord", (0, -0.6, 2.95), 0.01, 0.5, ink))
R(cyl("r_shade", (0, -0.6, 2.66), 0.22, 0.14, mat("shade", (0.05, 0.05, 0.05), 0.4)))
R(sph("r_bulb", (0, -0.6, 2.57), 0.06, mat("bulb", (1.0, 0.85, 0.55), 0.3, emit=25)))
lamp = bpy.data.lights.new("lamp", "SPOT"); lamp.energy = 260; lamp.spot_size = math.radians(95); lamp.spot_blend = 0.6
lamp.color = (1.0, 0.86, 0.66); lamp.shadow_soft_size = 0.25
lo = bpy.data.objects.new("lamp", lamp); col.objects.link(lo); lo.location = (0, -0.9, 2.55); lo.rotation_euler = (math.radians(-12), 0, 0); ROOM.append(lo)
fill = bpy.data.lights.new("rfill", "AREA"); fill.energy = 160; fill.size = 3; fill.color = (0.55, 0.65, 0.9)
fo = bpy.data.objects.new("rfill", fill); col.objects.link(fo); fo.location = (1.5, -4.0, 1.8)
fo.rotation_euler = (math.radians(75), 0, math.radians(20)); ROOM.append(fo)

SKIN = (0.72, 0.42, 0.27); HAIR = (0.09, 0.05, 0.02)
RED = (0.72, 0.04, 0.05)
sus = person("sus", (0, 0.05, 0), 0, RED, SKIN, HAIR, seated=True)
det = person("det", (0.8, -2.05, 0), 180, (0.22, 0.14, 0.07), (0.3, 0.16, 0.08), HAIR, cap=True, coat=True)
ROOM += all_children(sus) + all_children(det)

# ================================================================ PITCH (offset in y)
P = 200.0
PITCH = []
def Q(o): PITCH.append(o); return o
gm = bpy.data.materials.new("grass"); gm.use_nodes = True
nt = gm.node_tree; bsdf = nt.nodes["Principled BSDF"]; bsdf.inputs["Roughness"].default_value = 0.9
wave = nt.nodes.new("ShaderNodeTexWave"); wave.wave_profile = 'SAW'; wave.inputs["Scale"].default_value = 0.6
wave.bands_direction = 'Y'
ramp = nt.nodes.new("ShaderNodeValToRGB"); ramp.color_ramp.interpolation = 'CONSTANT'
ramp.color_ramp.elements[0].color = (0.10, 0.36, 0.09, 1); ramp.color_ramp.elements[1].position = 0.5
ramp.color_ramp.elements[1].color = (0.13, 0.44, 0.11, 1)
tc = nt.nodes.new("ShaderNodeTexCoord")
nt.links.new(tc.outputs["Object"], wave.inputs["Vector"]); nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
Q(box("p_grass", (0, P, -0.05), (80, 90, 0.1), gm))
white = mat("line", (0.95, 0.95, 0.95), 0.6)
GL = P + 12
Q(box("p_goalline", (0, GL, 0.002), (60, 0.12, 0.01), white))
Q(box("p_6yd", (0, GL - 5.5, 0.002), (18.3, 0.12, 0.01), white))
Q(box("p_box", (0, GL - 16.5, 0.002), (40.3, 0.12, 0.01), white))
for s in (-1, 1):
    Q(box(f"p_6side{s}", (9.15 * s, GL - 2.75, 0.002), (0.12, 5.5, 0.01), white))
    Q(box(f"p_boxside{s}", (20.15 * s, GL - 8.25, 0.002), (0.12, 16.5, 0.01), white))
post = mat("post", (0.97, 0.97, 0.97), 0.35)
for s in (-1, 1):
    Q(cyl(f"p_post{s}", (3.66 * s, GL, 1.22), 0.06, 2.44, post))
    Q(limb(f"p_back{s}", (3.66 * s, GL, 2.44), (3.66 * s, GL + 2.0, 0.0), 0.025, post))
Q(cyl("p_bar", (0, GL, 2.44), 0.06, 7.44, post, rot=(0, math.pi / 2, 0)))
netm = mat("net", (0.9, 0.9, 0.9), 0.6)
for i in range(25):
    x = -3.66 + i * 7.32 / 24
    Q(limb(f"p_netv{i}", (x, GL, 2.44), (x, GL + 2.0, 0.0), 0.006, netm))
for j in range(12):
    t = j / 11; y = GL + 2.0 * t; z = 2.44 * (1 - t)
    Q(cyl(f"p_neth{j}", (0, y, z), 0.006, 7.32, netm, rot=(0, math.pi / 2, 0), v=6))
for j in range(9):
    z = j * 0.3
    for s in (-1, 1):
        Q(limb(f"p_nets{s}{j}", (3.66 * s, GL, z), (3.66 * s, GL + 2.0 * (1 - z / 2.44), z), 0.005, netm))
# ad boards
ADS = [("KNOWITBALL.CO.UK", (0.85, 0.08, 0.06), (1, 1, 1)), ("TOP BINS TAXIS", (0.98, 0.8, 0.05), (0.1, 0.05, 0.0)),
       ("CHIPPY ON THE CORNER", (0.05, 0.45, 0.2), (1, 1, 1)), ("KNOWITBALL.CO.UK", (0.85, 0.08, 0.06), (1, 1, 1)),
       ("NUTMEG BANK", (0.08, 0.2, 0.6), (1, 1, 1))]
for i, (t, bc, tcol) in enumerate(ADS):
    x = -24 + i * 12
    Q(box(f"ad_b{i}", (x, GL + 4, 0.5), (11.8, 0.2, 1.0), mat(f"adm{i}", bc, 0.5, emit=0.6)))
    Q(text(f"ad_t{i}", t, (x, GL + 3.88, 0.5), 0.62, mat(f"adt{i}", tcol, 0.5, emit=1.2)))
# stands + crowd
standm = mat("stand", (0.12, 0.12, 0.14), 0.8)
CROWD_COLS = [(0.75, 0.05, 0.05), (0.92, 0.92, 0.92), (0.75, 0.05, 0.05), (0.1, 0.15, 0.5), (0.8, 0.6, 0.1), (0.1, 0.45, 0.15)]
SK = [(0.72, 0.42, 0.27), (0.4, 0.22, 0.12), (0.2, 0.1, 0.05), (0.8, 0.52, 0.36)]
bodies = []
for k, c in enumerate(CROWD_COLS):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.17, depth=0.5, vertices=10); b = bpy.context.object
    b.name = f"crowdb{k}"; b.data.materials.append(mat(f"cb{k}", c, 0.8)); bodies.append(b); b.hide_render = True
heads = []
for k, c in enumerate(SK):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.15, segments=10, ring_count=6); h = bpy.context.object
    h.name = f"crowdh{k}"; h.data.materials.append(mat(f"ch{k}", c, 0.7)); heads.append(h); h.hide_render = True
import random
random.seed(48)
for r in range(10):
    y = GL + 6.5 + r * 0.9; z = 0.6 + r * 0.62
    Q(box(f"stand{r}", (0, y, z - 0.3), (60, 0.9, 0.6 + 0.02), standm))
    for i in range(70):
        x = -30 + i * 0.86 + random.uniform(-0.15, 0.15)
        bo = bodies[random.randrange(len(bodies))]; ho = heads[random.randrange(len(heads))]
        o = bpy.data.objects.new("crowd_b", bo.data); col.objects.link(o); o.location = (x, y, z + 0.25); Q(o)
        o2 = bpy.data.objects.new("crowd_h", ho.data); col.objects.link(o2)
        o2.location = (x, y, z + 0.62 + random.uniform(-0.03, 0.08)); Q(o2)
Q(box("roof", (0, GL + 11, 8.0), (60, 10, 0.3), standm))
Q(box("standback", (0, GL + 15.5, 4), (60, 0.3, 9), standm))
# bench (front of camera side)
BY = P - 6
Q(box("bench_seat", (0, BY + 0.1, 0.45), (4.0, 0.45, 0.07), mat("benchm", (0.12, 0.12, 0.14), 0.5)))
Q(box("bench_back", (0, BY + 0.38, 0.85), (4.0, 0.06, 0.75), mat("benchb", (0.75, 0.06, 0.06), 0.5)))
#Q(box("bench_roofb", (0, BY + 0.6, 1.25), (4.3, 0.05, 2.5), mat("perspex", (0.6, 0.7, 0.8), 0.1)))
Q(box("bench_roof", (0, BY + 0.0, 2.45), (4.3, 1.3, 0.05), mat("perspex", (0.6, 0.7, 0.8), 0.1)))
# ball
ballm = mat("ball", (0.95, 0.95, 0.95), 0.4)
ball = Q(sph("ball", (2.2, GL + 1.3, 0.35), 0.11, ballm))
# night lights
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 2.6; sun.angle = math.radians(8); sun.color = (0.92, 0.95, 1.0)
so = bpy.data.objects.new("sun", sun); col.objects.link(so); so.rotation_euler = (math.radians(35), 0, math.radians(15)); PITCH.append(so)
sun.shadow_cascade_max_distance = 60
pfill = bpy.data.lights.new("pfill", "SUN"); pfill.energy = 1.0; pfill.color = (0.6, 0.7, 1.0)
pf = bpy.data.objects.new("pfill", pfill); col.objects.link(pf); pf.rotation_euler = (math.radians(60), 0, math.radians(190)); PITCH.append(pf)
for o in PITCH:
    if o.name.startswith(("crowd", "stand", "roof", "ad_")): o.visible_shadow = False

KIT_GREEN = (0.03, 0.42, 0.17)
pl = person("pl", (0, P + 3.5, 0), 0, RED, SKIN, HAIR)                       # facing camera, goal behind
plb = person("plb", (0.2, P + 4.5, 0), 180, RED, SKIN, HAIR)                 # from behind, at the miss
bn = person("bn", (0, BY, 0), 0, RED, SKIN, HAIR, seated=True)               # on the bench
mate1 = person("mate1", (-1.1, BY, 0), 0, RED, (0.3, 0.16, 0.08), (0.05, 0.04, 0.03), seated=True, bib=(1.0, 0.45, 0.05))
mate2 = person("mate2", (1.15, BY, 0), 0, RED, (0.8, 0.52, 0.36), (0.35, 0.2, 0.06), seated=True, bib=(1.0, 0.45, 0.05))
PEOPLE = {"sus": sus, "det": det, "pl": pl, "plb": plb, "bn": bn, "mate1": mate1, "mate2": mate2}
VAR = {}
for nm, args, kw in [("sus_shrug", ((0, 0.05, 0), 0, RED, SKIN, HAIR), dict(seated=True, arms="shrug")),
                     ("pl_armup", ((0, P + 3.5, 0), 0, RED, SKIN, HAIR), dict(arms="armup")),
                     ("pl_shrug", ((0, P + 3.5, 0), 0, RED, SKIN, HAIR), dict(arms="shrug")),
                     ("bn_shrug", ((0, BY, 0), 0, RED, SKIN, HAIR), dict(seated=True, arms="shrug"))]:
    VAR[nm] = person(nm, *args, **kw)
    if nm.startswith("sus"): ROOM.extend(all_children(VAR[nm]))
    else: PITCH.extend(all_children(VAR[nm]))
    show(VAR[nm], False)
LAYER_MODE = "--layers" in ONLY
if LAYER_MODE: ONLY = [o for o in ONLY if o != "--layers"]

# ---------------------------------------------------------------- cameras + shots
cam_d = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cam_d); col.objects.link(cam); sc.camera = cam
cam_d.sensor_fit = 'VERTICAL'; cam_d.sensor_height = 36

def aim(loc, tgt, lens, focus, fstop=2.8):
    cam.location = loc; d = Vector(tgt) - Vector(loc)
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    cam_d.lens = lens; cam_d.dof.use_dof = True; cam_d.dof.focus_distance = (Vector(focus) - Vector(loc)).length
    cam_d.dof.aperture_fstop = fstop

def head_c(n): return HEADS[n].matrix_world.translation.copy()

SHOTS = {
  # name: (set, cam loc, target, lens, focus-person, fstop, visible people, faces)
  "room_wide":  ("room", (0.5, -3.6, 1.5), (0.1, 0, 1.1), 32, "sus", 4.0, ["sus", "det"], ["sus"]),
  "room_close": ("room", (0.08, -1.75, 1.32), (0, 0.05, 1.2), 42, "sus", 5.6, ["sus", "det"], ["sus"]),
  "room_det":   ("room", (0.55, -0.55, 1.55), (0.8, -2.05, 1.5), 36, "det", 4.0, ["det"], ["det"]),
  "room_two":   ("room", (-1.9, -2.7, 1.6), (0.35, -0.8, 1.15), 24, "sus", 5.6, ["sus", "det"], ["sus"]),
  "room_file":  ("room", (0.15, -2.15, 1.75), (0.05, -0.45, 1.02), 30, "sus", 5.6, ["sus", "det"], ["sus"]),
  "pitch_front": ("pitch", (0.4, P + 0.3, 1.2), (0.0, P + 6.5, 1.75), 30, "pl", 4.0, ["pl"], ["pl"]),
  "pitch_close": ("pitch", (0.25, P + 0.9, 1.45), (0, P + 3.5, 1.5), 40, "pl", 4.0, ["pl"], ["pl"]),
  "pitch_miss": ("pitch", (1.2, P + 0.6, 1.35), (-0.4, P + 12, 2.4), 26, "plb", 8.0, ["plb"], []),
  "bench":      ("pitch", (0.3, BY - 3.4, 1.05), (0, BY, 1.0), 32, "bn", 4.0, ["bn", "mate1", "mate2"], ["bn", "mate1", "mate2"]),
  "bench_close": ("pitch", (0.1, BY - 1.8, 1.2), (0, BY, 1.1), 34, "bn", 2.4, ["bn", "mate1", "mate2"], ["bn"]),
}
info = {}
for name, (st, loc, tgt, lens, foc, fs, vis, faces) in SHOTS.items():
    if LAYER_MODE: break
    if ONLY and name not in ONLY and not any(o.startswith(name) for o in ONLY): continue
    for o in ROOM: o.hide_render = st != "room"
    for o in PITCH: o.hide_render = st != "pitch"
    for k, r in PEOPLE.items(): show(r, k in vis)
    bpy.context.view_layer.update()
    aim(loc, tgt, lens, head_c(foc), fs)
    variants = [("", RED)]
    if name in ("pitch_front", "pitch_close"): variants.append(("_green", KIT_GREEN))
    if name == "pitch_front":
        ball.location = (2.0, GL + 1.3, 0.35)
    if name == "pitch_miss":
        ball.location = (-1.6, GL + 3.0, 5.0)
    bpy.context.view_layer.update()
    # face anchors
    fd = {}
    up = cam.matrix_world.to_3x3() @ Vector((0, 1, 0))
    for n in faces:
        c = head_c(n); root = PEOPLE[n]
        fwd = root.matrix_world.to_3x3() @ Vector((0, -1, 0))
        p0 = world_to_camera_view(sc, cam, c); p1 = world_to_camera_view(sc, cam, c + up * 0.3)
        pf = world_to_camera_view(sc, cam, c + fwd * 0.3)
        W, H = 1080, 1920
        cx, cy = p0.x * W, (1 - p0.y) * H; r = abs((p1.y - p0.y) * H)
        fdx, fdy = (pf.x - p0.x) * W, -(pf.y - p0.y) * H
        fd[n] = {"cx": cx, "cy": cy, "r": r, "fx": fdx / max(r, 1), "fy": fdy / max(r, 1), "depth": p0.z}
    for suf, colr in variants:
        for k in ("pl",):
            MATS["pl_shirt"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*colr, 1)
        sc.render.filepath = f"{OUT}/{name}{suf}.jpg"
        bpy.ops.render.render(write_still=True)
        info[name + suf] = fd
    print("SHOT", name, fd, flush=True)
prev = {}
jp = f"{OUT}/faces.json"
if os.path.exists(jp): prev = json.load(open(jp))
prev.update(info); json.dump(prev, open(jp, "w"), indent=1)

# ================================================================ layers: clean plate + main-person RGBA layers per pose
LAY = {"room_wide": ("sus", ["base", "shrug"]), "room_close": ("sus", ["base", "shrug"]), "room_det": ("det", ["base"]),
       "room_two": ("sus", ["base", "shrug"]), "room_file": ("sus", ["base", "shrug"]), "pitch_front": ("pl", ["base"]),
       "pitch_close": ("pl", ["base", "armup", "shrug"]), "pitch_miss": ("plb", ["base"]), "bench": ("bn", ["base"]),
       "bench_close": ("bn", ["base", "shrug"])}
if LAYER_MODE:
    linfo = {}
    for name, (main, poses) in LAY.items():
        if ONLY and name not in ONLY: continue
        st, loc, tgt, lens, foc, fs, vis, faces = SHOTS[name]
        for o in ROOM: o.hide_render = st != "room"
        for o in PITCH: o.hide_render = st != "pitch"
        for k, r in PEOPLE.items(): show(r, k in vis and k != main)
        for r in VAR.values(): show(r, False)
        bpy.context.view_layer.update()
        aim(loc, tgt, lens, head_c(foc), fs)
        if name == "pitch_front": ball.location = (2.0, GL + 1.3, 0.35)
        if name == "pitch_miss": ball.hide_render = True
        else: ball.hide_render = st != "pitch"
        sc.render.film_transparent = False
        sc.render.image_settings.file_format = 'JPEG'
        sc.render.filepath = f"{OUT}/{name}_clean.jpg"; bpy.ops.render.render(write_still=True)
        root = PEOPLE[main]; hip = 0.52 if main in ("sus", "bn") else 0.78
        pv = world_to_camera_view(sc, cam, root.matrix_world.translation + Vector((0, 0, hip)))
        fv = world_to_camera_view(sc, cam, root.matrix_world.translation)
        linfo[name] = {"main": main, "poses": poses, "pivot": [pv.x * 1080, (1 - pv.y) * 1920], "feet": [fv.x * 1080, (1 - fv.y) * 1920]}
        others = [o for o in bpy.data.objects if o.type in ("MESH", "FONT") and not o.hide_render]
        for o in others: o.is_holdout = True
        sc.render.film_transparent = True
        sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
        for pose in poses:
            r = PEOPLE[main] if pose == "base" else VAR[f"{main}_{pose}"]
            show(r, True)
            for o in all_children(r): o.is_holdout = False
            cols = [("", RED)] + ([("_green", KIT_GREEN)] if name == "pitch_front" else [])
            for suf, colr in cols:
                for mn, m in MATS.items():
                    if mn.startswith("pl") and mn.endswith("_shirt"):
                        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*colr, 1)
                sc.render.filepath = f"{OUT}/{name}_L_{pose}{suf}.png"; bpy.ops.render.render(write_still=True)
            show(r, False)
        for o in bpy.data.objects:
            if o.type in ("MESH", "FONT"): o.is_holdout = False
        print("LAYER", name, linfo[name], flush=True)
    jp = f"{OUT}/layers.json"; prev = json.load(open(jp)) if os.path.exists(jp) else {}
    prev.update(linfo); json.dump(prev, open(jp, "w"), indent=1)
