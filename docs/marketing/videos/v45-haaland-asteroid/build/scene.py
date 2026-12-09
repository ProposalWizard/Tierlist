# Builds the low-poly TRAINING GROUND, cones, bibs, goals, players, coach and ball in Blender (no files needed but tex/).
import bpy, bmesh, math, random, json, os
from mathutils import Vector, Matrix
D = os.path.dirname(os.path.abspath(__file__))
T = D + "/tex/"
rnd = random.Random(7)

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

_mats = {}
def mat(name, col, rough=0.75, emit=0.0, alpha=1.0):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = emit
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha; m.blend_method = 'BLEND'; m.shadow_method = 'NONE'
    _mats[name] = m; return m

def img_mat(name, path, alpha=False, rough=0.8, repeat=None, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    tx = nt.nodes.new("ShaderNodeTexImage"); tx.image = bpy.data.images.load(path)
    tx.interpolation = 'Linear'
    nt.links.new(tx.outputs["Color"], b.inputs["Base Color"])
    if emit:
        nt.links.new(tx.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = emit
    if alpha:
        nt.links.new(tx.outputs["Alpha"], b.inputs["Alpha"]); m.blend_method = 'CLIP'; m.shadow_method = 'CLIP'
    b.inputs["Roughness"].default_value = rough
    if repeat:
        mp = nt.nodes.new("ShaderNodeMapping"); tc = nt.nodes.new("ShaderNodeTexCoord")
        mp.inputs["Scale"].default_value = (repeat[0], repeat[1], 1)
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], tx.inputs["Vector"])
    return m

def vcol_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    a = nt.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Col"
    nt.links.new(a.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.9
    return m

def obj_from(name, verts, faces, m=None, parent=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if m: o.data.materials.append(m)
    if parent: o.parent = parent
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o

def box(name, c, s, m, parent=None, bevel=0.0, rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c)
    o = bpy.context.object; o.name = name; o.scale = s
    if rot: o.rotation_euler = rot
    if bevel:
        bpy.ops.object.transform_apply(scale=True)
        md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = 4; md.harden_normals = True
        for p in o.data.polygons: p.use_smooth = True
        try: o.data.use_auto_smooth = True
        except Exception: pass
    o.data.materials.append(m)
    if parent: o.parent = parent
    return o

def cyl(name, c, r, depth, m, parent=None, verts=20, rot=None, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=c)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=c)
    o = bpy.context.object; o.name = name
    if rot: o.rotation_euler = rot
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    if parent: o.parent = parent
    return o

def sph(name, c, r, m, parent=None, scale=(1, 1, 1), seg=28, ring=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=r, location=c)
    o = bpy.context.object; o.name = name; o.scale = scale
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    if parent: o.parent = parent
    return o

def plane(name, c, w, h, m, rot=(math.pi / 2, 0, 0), parent=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=c, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = (w, h, 1)
    o.data.materials.append(m)
    if parent: o.parent = parent
    return o

# ---------------------------------------------------------------- world (overcast training-ground daylight)
def world():
    sc = bpy.context.scene
    w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.70, 0.75, 0.80, 1); bg.inputs[1].default_value = 1.15
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 2.2; sun.angle = math.radians(22)
    so = bpy.data.objects.new("sun", sun); bpy.context.collection.objects.link(so)
    so.rotation_euler = (math.radians(40), math.radians(-14), math.radians(35))
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.eevee.use_soft_shadows = True; sc.eevee.shadow_cascade_size = '2048'
    sc.eevee.use_gtao = True; sc.eevee.gtao_distance = 1.0
    sc.eevee.use_bloom = False
    sun.shadow_cascade_max_distance = 120
    # soft mist so the far trees sit back
    sc.eevee.use_volumetric_lights = False

def pitch():
    m = img_mat("pitch", T + "pitch.png", rough=0.95)
    plane("pitch", (0, 0, 0), 120, 80, m, rot=(0, 0, 0))
    outer = mat("grass_out", (0.24, 0.52, 0.24))
    plane("apron", (0, 0, -0.02), 400, 400, outer, rot=(0, 0, 0))

def goal(X, s, name):
    """Full-size goal, goal line at x=X, net out towards s (+1 = +x)."""
    w = mat("post", (0.97, 0.97, 0.97), rough=0.4); netm = mat("net", (0.95, 0.95, 0.95), rough=0.6)
    for yy in (-3.66, 3.66):
        cyl(f"{name}_post{yy}", (X, yy, 1.22), 0.07, 2.44, w)
    cyl(f"{name}_bar", (X, 0, 2.44), 0.07, 7.46, w, rot=(math.pi / 2, 0, 0))
    dpt = 2.2
    vs = []; fs = []
    def grid(p0, u, v, nu, nv):
        b = len(vs)
        for i in range(nu + 1):
            for j in range(nv + 1):
                vs.append(tuple(p0[k] + u[k] * i / nu + v[k] * j / nv for k in range(3)))
        for i in range(nu):
            for j in range(nv):
                a = b + i * (nv + 1) + j
                fs.append((a, a + nv + 1, a + nv + 2, a + 1))
    Xb = X + s * dpt
    grid((Xb, -3.66, 0), (0, 7.32, 0), (0, 0, 2.0), 34, 9)
    grid((X, -3.66, 2.44), (s * dpt, 0, -0.44), (0, 7.32, 0), 10, 34)
    for yy in (-3.66, 3.66):
        grid((X, yy, 0), (s * dpt, 0, 0), (0, 0, 2.44), 10, 11)
    o = obj_from(f"{name}_net", vs, fs, netm)
    md = o.modifiers.new("w", "WIREFRAME"); md.thickness = 0.025
    for yy in (-3.66, 3.66):
        cyl(f"{name}_np{yy}", (Xb, yy, 1.0), 0.03, 2.0, w)
        # ground bar of a portable goal
        cyl(f"{name}_gb{yy}", (X + s * dpt / 2, yy, 0.03), 0.03, dpt, w, rot=(0, math.pi / 2, 0))

def fence():
    """Low green mesh fence round the pitch + tall ball-stop netting behind the goals."""
    post = mat("fpost", (0.10, 0.20, 0.12), rough=0.6)
    mesh = mat("fmesh", (0.12, 0.30, 0.16), rough=0.9, alpha=0.55)
    X0, Y0 = 62.0, 41.0
    for (a, b, horiz) in (((-X0, -Y0), (X0, -Y0), 1), ((-X0, Y0), (X0, Y0), 1), ((-X0, -Y0), (-X0, Y0), 0), ((X0, -Y0), (X0, Y0), 0)):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1]); c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        hgt = 1.2 if horiz else 4.5
        box(f"fence_{c[0]:.0f}_{c[1]:.0f}", (c[0], c[1], hgt / 2), (L, 0.04, hgt) if horiz else (0.04, L, hgt), mesh)
        box(f"frail_{c[0]:.0f}_{c[1]:.0f}", (c[0], c[1], hgt), (L, 0.08, 0.08) if horiz else (0.08, L, 0.08), post)
        n = int(L / 4)
        for i in range(n + 1):
            x = a[0] + (b[0] - a[0]) * i / n; y = a[1] + (b[1] - a[1]) * i / n
            cyl(f"fp_{x:.0f}_{y:.0f}", (x, y, hgt / 2), 0.05, hgt, post, verts=6)

def trees():
    trunk = mat("trunk", (0.30, 0.20, 0.12)); leaves = [mat("leaf1", (0.13, 0.33, 0.14)), mat("leaf2", (0.17, 0.40, 0.16)), mat("leaf3", (0.10, 0.27, 0.12))]
    r = random.Random(3)
    spots = []
    for i in range(70):
        side = r.choice(["n", "s", "e", "w", "n", "s"])
        if side == "n": p = (r.uniform(-85, 85), r.uniform(48, 70))
        elif side == "s": p = (r.uniform(-85, 85), r.uniform(-70, -47))
        elif side == "e": p = (r.uniform(68, 90), r.uniform(-60, 60))
        else: p = (r.uniform(-90, -68), r.uniform(-60, 60))
        if -36 < p[0] < -4 and p[1] > 44 and p[1] < 60: continue   # the clubhouse
        spots.append(p)
    for i, (x, y) in enumerate(spots):
        s = r.uniform(0.8, 1.5)
        cyl(f"trunk{i}", (x, y, 1.4 * s), 0.22 * s, 2.8 * s, trunk, verts=6)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=2.4 * s, location=(x, y, 4.2 * s))
        o = bpy.context.object; o.name = f"tree{i}"; o.scale = (1, 1, r.uniform(1.1, 1.5)); o.data.materials.append(r.choice(leaves))
        if r.random() < 0.5:
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.7 * s, location=(x + 0.6, y - 0.3, 6.3 * s))
            o = bpy.context.object; o.name = f"treet{i}"; o.data.materials.append(r.choice(leaves))

def clubhouse():
    wall = mat("cwall", (0.80, 0.80, 0.78)); roofm = mat("croof", (0.25, 0.26, 0.28)); win = mat("cwin", (0.12, 0.16, 0.22), rough=0.2)
    red = mat("cred", (0.70, 0.04, 0.06))
    box("club_body", (-20, 52, 2.6), (26, 9, 5.2), wall)
    box("club_roof", (-20, 52, 5.35), (27, 10, 0.3), roofm)
    box("club_band", (-20, 47.45, 4.6), (26.1, 0.1, 0.7), red)
    for i in range(7):
        box(f"club_win{i}", (-31 + i * 3.6, 47.44, 2.4), (2.2, 0.1, 1.4), win)
    box("club_door", (-20, 47.43, 1.1), (1.6, 0.1, 2.2), win)
    # a cabin / container by the far fence
    box("cabin", (40, -46, 1.3), (7, 2.6, 2.6), mat("cabin", (0.22, 0.30, 0.42)))

def ground():
    pitch(); fence(); trees(); clubhouse()
    goal(52.5, 1, "goalF")          # the goal at the end of the zigzag
    goal(9.5, -1, "goalU")          # United's portable goal at the start of the drill (net towards -x)
    goal(-52.5, -1, "goalB")        # the real far goal, just set dressing

# ---------------------------------------------------------------- cones + bibs
def cone(i):
    org = mat("cone_or", (1.0, 0.33, 0.02), rough=0.55, emit=0.12); wht = mat("cone_wh", (0.97, 0.97, 0.97), rough=0.5)
    root = bpy.data.objects.new(f"cone{i}", None); bpy.context.collection.objects.link(root); root.rotation_mode = 'XYZ'
    box(f"cone{i}_base", (0, 0, 0.02), (0.42, 0.42, 0.04), org, parent=root)
    cyl(f"cone{i}_body", (0, 0, 0.37), 0.18, 0.66, org, parent=root, verts=10, r2=0.035)
    # white reflective band (a slightly larger slice of the same cone)
    z0, z1 = 0.36, 0.48
    r0 = 0.18 + (0.035 - 0.18) * (z0 - 0.04) / 0.66 + 0.006; r1 = 0.18 + (0.035 - 0.18) * (z1 - 0.04) / 0.66 + 0.006
    cyl(f"cone{i}_band", (0, 0, (z0 + z1) / 2), r0, z1 - z0, wht, parent=root, verts=10, r2=r1)
    for p in bpy.data.objects[f"cone{i}_body"].data.polygons: p.use_smooth = False
    for p in bpy.data.objects[f"cone{i}_band"].data.polygons: p.use_smooth = False
    return root

def bib(i, col):
    m = mat(f"bib{i}", col, rough=0.8, emit=0.05)
    root = bpy.data.objects.new(f"bib{i}", None); bpy.context.collection.objects.link(root); root.rotation_mode = 'XYZ'
    box(f"bib{i}_a", (0, 0.14, 0.012), (0.48, 0.28, 0.018), m, parent=root)
    hinge = bpy.data.objects.new(f"bib{i}_h", None); bpy.context.collection.objects.link(hinge); hinge.parent = root; hinge.rotation_mode = 'XYZ'
    box(f"bib{i}_b", (0, -0.14, 0.012), (0.48, 0.28, 0.018), m, parent=hinge)
    return root, hinge

# ---------------------------------------------------------------- players
KIT = {
    "home": dict(shirt=(0.80, 0.03, 0.06), shorts=(0.96, 0.96, 0.96), socks=(0.05, 0.05, 0.05), sleeve=(0.80, 0.03, 0.06)),
    "gk": dict(shirt=(0.12, 0.75, 0.28), shorts=(0.05, 0.35, 0.12), socks=(0.12, 0.75, 0.28), sleeve=(0.12, 0.75, 0.28)),
    "coach": dict(shirt=(0.05, 0.07, 0.16), shorts=(0.05, 0.07, 0.16), socks=(0.05, 0.07, 0.16), sleeve=(0.05, 0.07, 0.16)),
    "city": dict(shirt=(0.20, 0.50, 0.85), shorts=(0.95, 0.95, 0.95), socks=(0.20, 0.50, 0.85), sleeve=(0.20, 0.50, 0.85)),
    "ref": dict(shirt=(0.06, 0.06, 0.07), shorts=(0.06, 0.06, 0.07), socks=(0.06, 0.06, 0.07), sleeve=(0.06, 0.06, 0.07)),
}

def player(p):
    pid = p["id"]; k = KIT[p.get("kit", "home")]; H = p.get("h", 1.0)
    skin = mat("skin_" + pid, tuple(p["skin"]), rough=0.6)
    shirt = mat("shirt_" + p.get("kit", "home"), k["shirt"], rough=0.7)
    shorts = mat("shorts_" + p.get("kit", "home"), k["shorts"])
    socks = mat("socks_" + p.get("kit", "home"), k["socks"])
    boot = mat("boot", (0.04, 0.04, 0.04), rough=0.4)
    hairm = mat("hair_" + pid, tuple(p["hairc"]), rough=0.9)
    eye = mat("eye", (0.02, 0.02, 0.02), rough=0.3)
    root = bpy.data.objects.new(pid, None); bpy.context.collection.objects.link(root)
    root.rotation_mode = 'XYZ'
    body = bpy.data.objects.new(pid + "_body", None); bpy.context.collection.objects.link(body)
    body.parent = root; body.scale = (H, H, H)
    # torso (rounded box) forward = +Y
    box(pid + "_torso", (0, 0, 1.22), (0.5, 0.3, 0.6), shirt, parent=body, bevel=0.12)
    cyl(pid + "_shorts", (0, 0, 0.86), 0.21, 0.24, shorts, parent=body, verts=12)
    # back name + number
    if p.get("num") != "" or p.get("name"):
        bm = img_mat("back_" + pid, T + f"back_{pid}.png", alpha=True)
        plane(pid + "_num", (0, -0.1535, 1.22), 0.34, 0.40, bm, rot=(math.pi / 2, 0, math.pi), parent=body)
    coach = p.get("kit") == "coach"
    legs = {}
    for side, sx in (("L", -0.1), ("R", 0.1)):
        piv = bpy.data.objects.new(f"{pid}_leg{side}", None); bpy.context.collection.objects.link(piv)
        piv.parent = body; piv.location = (sx, 0, 0.86); piv.rotation_mode = 'XYZ'
        cyl(f"{pid}_thigh{side}", (0, 0, -0.2), 0.08 if coach else 0.075, 0.28, shorts if coach else skin, parent=piv)
        cyl(f"{pid}_sock{side}", (0, 0, -0.55), 0.072, 0.48, socks, parent=piv)
        box(f"{pid}_boot{side}", (0, 0.05, -0.8), (0.13, 0.26, 0.1), boot, parent=piv, bevel=0.03)
        legs[side] = piv
    arms = {}
    for side, sx in (("L", -0.335), ("R", 0.335)):
        piv = bpy.data.objects.new(f"{pid}_arm{side}", None); bpy.context.collection.objects.link(piv)
        piv.parent = body; piv.location = (sx, 0, 1.44); piv.rotation_mode = 'XYZ'
        sph(f"{pid}_shoulder{side}", (0, 0, -0.02), 0.1, shirt, parent=piv)
        cyl(f"{pid}_sleeve{side}", (0, 0, -0.1), 0.085, 0.16, shirt, parent=piv)
        gl = skin if p.get("kit") != "gk" else mat("glove", (0.95, 0.95, 0.95))
        cyl(f"{pid}_forearm{side}", (0, 0, -0.3), 0.07 if coach else 0.06, 0.32, shirt if coach else skin, parent=piv)
        if coach: cyl(f"{pid}_cuff{side}", (0, 0, -0.44), 0.074, 0.03, mat("stripe", (0.95, 0.95, 0.95)), parent=piv, verts=14)
        sph(f"{pid}_hand{side}", (0, 0, -0.5), 0.075 if p.get("kit") != "gk" else 0.095, gl, parent=piv)
        if p.get("capt") and side == "L":
            cyl(f"{pid}_armband", (0, 0, -0.13), 0.095, 0.08, mat("armband", (1.0, 0.82, 0.05), emit=0.2), parent=piv, verts=14)
        if p.get("clipboard") and side == "L":
            # clipboard gripped in the left hand: board along the forearm, face toward the body front
            cg = bpy.data.objects.new(f"{pid}_clipg", None); bpy.context.collection.objects.link(cg); cg.parent = piv
            cb = box(f"{pid}_clip", (0, 0.07, -0.6), (0.24, 0.02, 0.32), mat("clipboard", (0.45, 0.28, 0.12)), parent=cg)
            box(f"{pid}_paper", (0, 0.082, -0.62), (0.2, 0.006, 0.25), mat("paper", (0.97, 0.97, 0.95)), parent=cg)
            box(f"{pid}_clipm", (0, 0.084, -0.47), (0.09, 0.012, 0.04), mat("clipmetal", (0.75, 0.75, 0.78), rough=0.3), parent=cg)
        arms[side] = piv
    # head
    hp = bpy.data.objects.new(pid + "_headp", None); bpy.context.collection.objects.link(hp)
    hp.parent = body; hp.location = (0, 0, 1.55); hp.rotation_mode = 'XYZ'
    cyl(pid + "_neck", (0, 0, 0.04), 0.07, 0.12, skin, parent=hp)
    sph(pid + "_head", (0, 0, 0.3), 0.22, skin, parent=hp, scale=(1, 0.95, 1.12))
    sph(pid + "_earL", (-0.215, 0, 0.29), 0.05, skin, parent=hp, scale=(0.6, 1, 1.2))
    sph(pid + "_earR", (0.215, 0, 0.29), 0.05, skin, parent=hp, scale=(0.6, 1, 1.2))
    for sx in (-0.075, 0.075):
        sph(pid + f"_eye{sx}", (sx, 0.195, 0.33), 0.03, eye, parent=hp, scale=(1, 0.6, 1.3), seg=14, ring=10)
        box(pid + f"_brow{sx}", (sx, 0.19, 0.41), (0.08, 0.03, 0.022), hairm, parent=hp)
    hs = p.get("hair")
    if hs == "short":
        sph(pid + "_hair", (0, -0.025, 0.37), 0.232, hairm, parent=hp, scale=(1.0, 1.0, 0.86))
    elif hs == "swept":   # Bruno: fuller swept-back hair, a bit of volume on top
        sph(pid + "_hair", (0, -0.035, 0.39), 0.236, hairm, parent=hp, scale=(1.0, 1.02, 0.86))
        sph(pid + "_quiff", (0, 0.04, 0.53), 0.16, hairm, parent=hp, scale=(1.05, 1.15, 0.55))
    elif hs == "bun":     # long blond hair pulled back, tied in a bun at the back of the head
        sph(pid + "_hair", (0, -0.03, 0.37), 0.236, hairm, parent=hp, scale=(1.0, 1.02, 0.88))
        sph(pid + "_hairback", (0, -0.09, 0.27), 0.2, hairm, parent=hp, scale=(1.0, 0.9, 1.0))
        sph(pid + "_bun", (0, -0.22, 0.48), 0.1, hairm, parent=hp, scale=(1.0, 0.95, 1.0))
        cyl(pid + "_tie", (0, -0.17, 0.45), 0.06, 0.04, mat("hairtie", (0.05, 0.05, 0.06)), parent=hp, verts=10, rot=(1.1, 0, 0))
    elif hs == "buzz":
        sph(pid + "_hair", (0, -0.01, 0.34), 0.226, hairm, parent=hp, scale=(1, 0.97, 0.95))
    elif hs == "curly":   # Zirkzee: tight dark curls on top
        sph(pid + "_hair", (0, -0.02, 0.4), 0.235, hairm, parent=hp, scale=(1, 1, 0.8))
        for i in range(10):
            a = 2 * math.pi * i / 10
            sph(pid + f"_curl{i}", (0.15 * math.cos(a), 0.15 * math.sin(a) - 0.02, 0.53), 0.07, hairm, parent=hp, seg=8, ring=6)
    if hs not in ("bald",):
        # hide hair from covering the face: shift caps back handled by placement
        pass
    if p.get("beard"):
        sph(pid + "_beard", (0, 0.035, 0.2), 0.205, hairm, parent=hp, scale=(1.01, 0.96, 0.56))
    sph(pid + "_nose", (0, 0.22, 0.28), 0.035, skin, parent=hp)
    d = dict(root=root, legL=legs["L"], legR=legs["R"], armL=arms["L"], armR=arms["R"], head=hp, body=body)
    if p.get("clipboard"): d["clip"] = bpy.data.objects[pid + "_clipg"]
    return d

def ball():
    wm = mat("ballw", (0.97, 0.97, 0.97), rough=0.35); bm = mat("ballb", (0.03, 0.03, 0.03), rough=0.35)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.17)
    o = bpy.context.object; o.name = "ball"; o.rotation_mode = 'XYZ'
    o.data.materials.append(wm); o.data.materials.append(bm)
    # black patches around the 12 icosahedron vertices
    ico = [v.co.copy().normalized() for v in o.data.vertices][:12]
    bpy.ops.object.mode_set(mode='OBJECT')
    me = o.data
    for poly in me.polygons:
        c = poly.center.normalized()
        poly.material_index = 1 if any((c - v).length < 0.36 for v in ico) else 0
        poly.use_smooth = False
    md = o.modifiers.new("s", "SUBSURF"); md.levels = 1; md.render_levels = 1
    return o


def build_all():
    clear(); world(); ground()
    P = json.load(open(D + "/players.json"))
    actors = {p["id"]: player(p) for p in P}
    b = ball()
    cones = [cone(i) for i in range(10)]
    bibs = [bib(i, c) for i, c in enumerate([(0.75, 1.0, 0.05), (0.75, 1.0, 0.05), (1.0, 0.45, 0.6), (0.75, 1.0, 0.05)])]
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("camdata")); bpy.context.collection.objects.link(cam)
    cam.rotation_mode = 'QUATERNION'; cam.data.clip_end = 600; cam.data.sensor_fit = 'VERTICAL'
    bpy.context.scene.camera = cam
    return actors, b, cam, cones, bibs
