# v45: the low-poly PREHISTORIC valley, the dinosaurs, the asteroids and Haaland. Reuses v22's scene.py helpers + player().
# Every builder returns handles the director (shots.py) animates. Local +X is "forward" for dinosaurs.
import bpy, math, random, json, os
from mathutils import Vector
import scene
from scene import mat, box, cyl, sph, plane
D = os.path.dirname(os.path.abspath(__file__))
rnd = random.Random(66)

ROCK_H = 0.6          # Haaland's flat rock
VOLCANO = (-170.0, 150.0)
SUN_DIR = Vector((0.55, -0.62, 0.30)).normalized()   # where the sun sits in the sky (the big one flies into it)

def flat(o):
    if o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = False

def lowsph(name, c, r, m, parent=None, scale=(1, 1, 1), seg=9, ring=6):
    o = sph(name, c, r, m, parent=parent, scale=scale, seg=seg, ring=ring); flat(o); return o

def ico(name, c, r, m, parent=None, scale=(1, 1, 1), sub=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=c)
    o = bpy.context.object; o.name = name; o.scale = scale; o.data.materials.append(m)
    if parent: o.parent = parent
    return o

def empty(name, parent=None, loc=(0, 0, 0), mode='XYZ'):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e)
    if parent: e.parent = parent
    e.location = loc; e.rotation_mode = mode; return e

# ---------------------------------------------------------------- sky + light
def world():
    sc = bpy.context.scene
    w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
    nt = w.node_tree; bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); ramp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(tc.outputs["Generated"], sp.inputs[0]); nt.links.new(sp.outputs["Z"], ramp.inputs[0])
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0; cr.elements[0].color = (0.98, 0.62, 0.38, 1)    # warm haze at the horizon
    cr.elements[1].position = 0.45; cr.elements[1].color = (0.22, 0.42, 0.78, 1)   # blue up high
    e = cr.elements.new(0.12); e.color = (0.95, 0.74, 0.52, 1)
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"]); bg.inputs["Strength"].default_value = 1.0
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 2.6; sun.angle = math.radians(12); sun.color = (1.0, 0.9, 0.76)
    so = bpy.data.objects.new("sun", sun); bpy.context.collection.objects.link(so)
    so.rotation_euler = Vector((-SUN_DIR.x, -SUN_DIR.y, -SUN_DIR.z)).to_track_quat('-Z', 'Y').to_euler()
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    ee = sc.eevee
    ee.use_soft_shadows = True; ee.shadow_cascade_size = '2048'; ee.use_gtao = True; ee.gtao_distance = 1.0
    ee.use_bloom = True; ee.bloom_threshold = 1.0; ee.bloom_intensity = 0.08; ee.bloom_radius = 5.0
    sun.shadow_cascade_max_distance = 150
    # the sun disc in the sky (emissive), far away along SUN_DIR
    s = lowsph("sundisc", tuple(SUN_DIR * 900), 38, mat("sundisc", (1.0, 0.78, 0.35), emit=6.0), seg=24, ring=12)
    s.visible_shadow = False
    return sun

# ---------------------------------------------------------------- land
def land():
    g = mat("ground", (0.24, 0.40, 0.10), rough=1.0)
    plane("ground", (0, 0, 0), 3000, 3000, g, rot=(0, 0, 0))
    dirt = mat("dirt", (0.42, 0.28, 0.14), rough=1.0); grass2 = mat("grass2", (0.30, 0.47, 0.12), rough=1.0)
    for i in range(40):
        x, y = rnd.uniform(-90, 90), rnd.uniform(-90, 90)
        if math.hypot(x, y) < 4: continue
        o = cyl(f"patch{i}", (x, y, 0.01 + i * 0.0004), rnd.uniform(2, 7), 0.02, rnd.choice([dirt, grass2, grass2]), verts=7); flat(o)
    # hills ring
    hm = [mat("hill1", (0.20, 0.36, 0.10)), mat("hill2", (0.27, 0.42, 0.13)), mat("hill3", (0.36, 0.33, 0.18))]
    for i in range(46):
        a = rnd.uniform(0, 2 * math.pi); r = rnd.uniform(160, 420); s = rnd.uniform(25, 70)
        o = ico(f"hill{i}", (r * math.cos(a), r * math.sin(a), -s * 0.35), s, rnd.choice(hm), scale=(1.4, 1.2, rnd.uniform(0.45, 0.8)))
        flat(o)
    # the volcano + lava + smoke
    vx, vy = VOLCANO
    bpy.ops.mesh.primitive_cone_add(vertices=11, radius1=75, radius2=11, depth=70, location=(vx, vy, 33))
    v = bpy.context.object; v.name = "volcano"; v.data.materials.append(mat("volc", (0.24, 0.17, 0.13), rough=1.0)); flat(v)
    o = cyl("lava", (vx, vy, 68.2), 10.5, 0.5, mat("lava", (1.0, 0.30, 0.03), emit=5.0), verts=11); flat(o)
    for i, k in enumerate([(0, 0, 80, 13), (4, 3, 95, 16), (-3, 7, 112, 19), (6, 12, 130, 22), (12, 18, 150, 24)]):
        o = ico(f"smoke{i}", (vx + k[0], vy + k[1], k[2]), k[3], mat("smoke", (0.40, 0.38, 0.38), rough=1.0), scale=(1, 1, 0.8)); flat(o)
        o.visible_shadow = False
    # rocks + Haaland's flat rock
    rk = mat("rock", (0.42, 0.40, 0.38), rough=0.95); rk2 = mat("rock2", (0.33, 0.31, 0.30), rough=0.95)
    o = cyl("hrock", (0, 0, ROCK_H / 2), 1.35, ROCK_H, rk, verts=7); flat(o)
    o = cyl("hrock2", (0.2, 0.3, ROCK_H - 0.03), 1.0, 0.12, rk2, verts=6); flat(o)
    for i in range(34):
        x, y = rnd.uniform(-60, 60), rnd.uniform(-60, 60)
        if math.hypot(x, y) < 5: continue
        s = rnd.uniform(0.4, 1.8)
        o = ico(f"rock{i}", (x, y, s * 0.3), s, rnd.choice([rk, rk2]), scale=(1.2, 1, 0.7), sub=1)
    # ferns and cycad trees
    fern = [mat("fern1", (0.12, 0.40, 0.08)), mat("fern2", (0.20, 0.50, 0.10)), mat("fern3", (0.10, 0.32, 0.10))]
    trunk = mat("palmtrunk", (0.36, 0.24, 0.12))
    spots = []
    for i in range(140):
        x, y = rnd.uniform(-70, 70), rnd.uniform(-70, 70)
        if math.hypot(x, y) < 3.2: continue
        spots.append((x, y))
    for i, (x, y) in enumerate(spots):
        fm = rnd.choice(fern); s = rnd.uniform(0.6, 1.4); n = rnd.randint(5, 8)
        root = empty(f"fernr{i}", loc=(x, y, 0))
        for k in range(n):
            a = 2 * math.pi * k / n + rnd.uniform(-0.2, 0.2)
            bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.22 * s, radius2=0.0, depth=1.5 * s, location=(0, 0, 0))
            o = bpy.context.object; o.name = f"fern{i}_{k}"; o.data.materials.append(fm); o.parent = root
            o.scale = (1.0, 0.25, 1.0)
            o.rotation_euler = (0, 1.0, a); o.location = (0.5 * s * math.cos(a), 0.5 * s * math.sin(a), 0.45 * s)
    for i in range(36):
        a = rnd.uniform(0, 2 * math.pi); r = rnd.uniform(18, 110); x, y = r * math.cos(a), r * math.sin(a)
        h = rnd.uniform(4, 9)
        o = cyl(f"palm{i}", (x, y, h / 2), 0.28, h, trunk, verts=6); flat(o)
        fm = rnd.choice(fern)
        for k in range(7):
            b = 2 * math.pi * k / 7
            bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.5, radius2=0.0, depth=3.6, location=(x + 1.4 * math.cos(b), y + 1.4 * math.sin(b), h - 0.3))
            o = bpy.context.object; o.name = f"palml{i}_{k}"; o.data.materials.append(fm); o.scale = (1, 0.22, 1)
            o.rotation_euler = (0, 1.9, b)

# ---------------------------------------------------------------- dinosaurs
def longneck(name, pos, face, S=1.0, col=(0.20, 0.42, 0.40)):
    skin = mat("ln_" + name, col, rough=0.9); belly = mat("lnb_" + name, tuple(min(1, c * 1.6 + 0.12) for c in col), rough=0.9)
    eye = mat("eye", (0.02, 0.02, 0.02), rough=0.3)
    root = empty(name, loc=(pos[0], pos[1], 0)); root.rotation_euler = (0, 0, face)
    body = empty(name + "_body", parent=root); body.scale = (S, S, S)
    lowsph(name + "_torso", (0, 0, 3.1), 1.0, skin, parent=body, scale=(2.4, 1.25, 1.25))
    lowsph(name + "_belly", (0.1, 0, 2.6), 1.0, belly, parent=body, scale=(2.0, 1.05, 0.75))
    for i, (lx, ly) in enumerate([(1.5, 0.75), (1.5, -0.75), (-1.4, 0.75), (-1.4, -0.75)]):
        o = cyl(f"{name}_leg{i}", (lx, ly, 1.25), 0.42, 2.5, skin, parent=body, verts=7); flat(o)
        o = cyl(f"{name}_foot{i}", (lx + 0.05, ly, 0.12), 0.5, 0.24, skin, parent=body, verts=7); flat(o)
    bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=0.75, radius2=0.08, depth=5.0, location=(-4.3, 0, 2.7))
    t = bpy.context.object; t.name = name + "_tail"; t.data.materials.append(skin); t.parent = body; t.rotation_euler = (0, -math.pi / 2 - 0.12, 0); flat(t)
    neck = empty(name + "_neck", parent=body, loc=(1.9, 0, 3.6))
    bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=0.62, radius2=0.3, depth=4.8, location=(0, 0, 2.3))
    n = bpy.context.object; n.name = name + "_neckm"; n.data.materials.append(skin); n.parent = neck; flat(n)
    head = empty(name + "_head", parent=neck, loc=(0, 0, 4.75))
    lowsph(name + "_skull", (0.35, 0, 0), 0.5, skin, parent=head, scale=(1.5, 0.8, 0.75))
    jaw = empty(name + "_jaw", parent=head, loc=(0.05, 0, -0.12))
    lowsph(name + "_jawm", (0.4, 0, -0.08), 0.42, belly, parent=jaw, scale=(1.45, 0.72, 0.4))
    for sy in (-0.33, 0.33):
        lowsph(f"{name}_eye{sy}", (0.45, sy, 0.15), 0.09, eye, parent=head, seg=8, ring=6)
    return dict(root=root, neck=neck, head=head, jaw=jaw, body=body, S=S)

def trex(name, pos, face, S=1.0):
    skin = mat("trex", (0.34, 0.40, 0.12), rough=0.9); belly = mat("trexb", (0.70, 0.66, 0.38), rough=0.9)
    eye = mat("eye", (0.02, 0.02, 0.02)); tooth = mat("tooth", (0.97, 0.95, 0.88))
    root = empty(name, loc=(pos[0], pos[1], 0)); root.rotation_euler = (0, 0, face)
    body = empty(name + "_body", parent=root); body.scale = (S, S, S)
    o = lowsph(name + "_torso", (0, 0, 2.6), 1.0, skin, parent=body, scale=(1.9, 0.95, 1.05)); o.rotation_euler = (0, -0.3, 0)
    o = lowsph(name + "_belly", (0.35, 0, 2.3), 1.0, belly, parent=body, scale=(1.3, 0.8, 0.8)); o.rotation_euler = (0, -0.3, 0)
    for sy in (-0.55, 0.55):
        o = lowsph(f"{name}_thigh{sy}", (-0.2, sy, 2.0), 0.62, skin, parent=body, scale=(1.1, 0.7, 1.2))
        o = cyl(f"{name}_shin{sy}", (-0.1, sy, 0.8), 0.27, 1.6, skin, parent=body, verts=7); flat(o)
        o = box(f"{name}_foot{sy}", (0.25, sy, 0.12), (1.0, 0.45, 0.24), skin, parent=body); flat(o)
    bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=0.8, radius2=0.06, depth=4.6, location=(-3.6, 0, 2.95))
    t = bpy.context.object; t.name = name + "_tail"; t.data.materials.append(skin); t.parent = body; t.rotation_euler = (0, -math.pi / 2 + 0.12, 0); flat(t)
    head = empty(name + "_head", parent=body, loc=(1.55, 0, 3.55))
    o = lowsph(name + "_neckm", (-0.3, 0, -0.2), 0.6, skin, parent=head, scale=(1.0, 0.9, 1.1))
    o = box(name + "_skull", (0.75, 0, 0.18), (1.7, 0.85, 0.75), skin, parent=head); flat(o)
    jaw = empty(name + "_jaw", parent=head, loc=(0.05, 0, -0.2))
    o = box(name + "_jawm", (0.7, 0, -0.08), (1.5, 0.72, 0.28), belly, parent=jaw); flat(o)
    for k in range(5):
        for sy in (-0.3, 0.3):
            bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.06, radius2=0, depth=0.16, location=(1.05 + k * 0.17 - 0.5 + 0.3, sy, -0.27))
            o = bpy.context.object; o.name = f"{name}_tooth{k}{sy}"; o.data.materials.append(tooth); o.parent = head; o.rotation_euler = (math.pi, 0, 0)
    for sy in (-0.43, 0.43):
        lowsph(f"{name}_eye{sy}", (0.95, sy, 0.38), 0.1, eye, parent=head, seg=8, ring=6)
        box(f"{name}_brow{sy}", (0.95, sy, 0.52), (0.32, 0.12, 0.1), skin, parent=head)
    arms = {}
    for side, sy in (("L", 0.5), ("R", -0.5)):
        a = empty(f"{name}_arm{side}", parent=body, loc=(1.72, sy * 0.8, 2.95))
        o = cyl(f"{name}_armm{side}", (0, 0, -0.25), 0.1, 0.5, skin, parent=a, verts=6); flat(o)
        lowsph(f"{name}_hand{side}", (0, 0, -0.52), 0.12, belly, parent=a, seg=6, ring=5)
        arms[side] = a
    return dict(root=root, head=head, jaw=jaw, armL=arms["L"], armR=arms["R"], body=body, S=S)

# ---------------------------------------------------------------- asteroids
def asteroid(name, big=False):
    rockm = mat("astrock", (0.20, 0.15, 0.12), rough=0.9)
    hot = mat("asthot", (1.0, 0.35, 0.05), emit=3.0)
    fireA = mat("fireA", (1.0, 0.55, 0.08), emit=7.0, alpha=0.75)
    fireB = mat("fireB", (1.0, 0.20, 0.02), emit=5.0, alpha=0.45)
    root = empty(name)
    spin = empty(name + "_spin", parent=root)
    o = ico(name + "_rock", (0, 0, 0), 1.0, rockm, parent=spin, sub=2)
    r2 = random.Random(hash(name) % 1000)
    for v in o.data.vertices: v.co *= r2.uniform(0.82, 1.12)
    flat(o)
    # glowing cracks: a few emissive chunks poking out
    for k in range(6):
        d = Vector((r2.uniform(-1, 1), r2.uniform(-1, 1), r2.uniform(-1, 1))).normalized()
        c = ico(f"{name}_hot{k}", tuple(d * 0.86), 0.22, hot, parent=spin, sub=1); flat(c)
    tr = empty(name + "_trail", parent=root, mode='QUATERNION')
    for k, (m, rad, L) in enumerate([(fireA, 1.0, 4.0), (fireB, 1.25, 6.5)]):
        bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=rad, radius2=0.04, depth=L, location=(0, 0, L / 2 - 0.3))
        c = bpy.context.object; c.name = f"{name}_fire{k}"; c.data.materials.append(m); c.parent = tr; c.visible_shadow = False
    for k in range(5):
        c = ico(f"{name}_blob{k}", (r2.uniform(-0.5, 0.5), r2.uniform(-0.5, 0.5), 1.2 + k * 1.1), 0.55 - k * 0.08, fireA, parent=tr, sub=1)
        c.visible_shadow = False
    return dict(root=root, spin=spin, trail=tr)

def haaland():
    P = json.load(open(D + "/players.json"))
    return {p["id"]: scene.player(p) for p in P}

def build_all():
    scene.clear(); sun = world(); land()
    actors = haaland()
    dinos = {
        "ln1": longneck("ln1", (13.0, 9.5), math.radians(200), 1.0),
        "ln2": longneck("ln2", (-14.0, 10.0), math.radians(30), 1.15, (0.24, 0.38, 0.46)),
        "ln3": longneck("ln3", (-9.0, 19.0), math.radians(-20), 0.6, (0.26, 0.46, 0.36)),
        "ln4": longneck("ln4", (-24.0, 2.0), math.radians(70), 1.3, (0.22, 0.36, 0.42)),
        "ln5": longneck("ln5", (24.0, -14.0), math.radians(150), 1.1, (0.24, 0.40, 0.44)),
        "rex": trex("rex", (6.0, 7.5), math.radians(-115), 1.0),
    }
    asts = {k: asteroid(k) for k in ["a0", "a1", "s0", "s1", "s2", "s3", "d0", "d1", "d2", "d3", "big"]}
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("camdata")); bpy.context.collection.objects.link(cam)
    cam.rotation_mode = 'QUATERNION'; cam.data.clip_end = 3000; cam.data.sensor_fit = 'VERTICAL'
    bpy.context.scene.camera = cam
    return actors, dinos, asts, cam, sun
