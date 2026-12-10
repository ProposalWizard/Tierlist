# v46 The keeper town: the whole toy town, the cast and the rig helpers (Blender 4.0, EEVEE).
# Imported by shots.py inside Blender. Everything is made of boxes; no outside models.
import bpy, bmesh, math, random, os
from mathutils import Vector, Euler

PICK = (5.4, 6.0)
WORK = "/home/user/Tierlist/.recordings/v46-keeper-town"
TEX = WORK + "/tex/"
R = random.Random(7)

def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1.0,)

# ---------------------------------------------------------------- materials
_M = {}
def mat(col, rough=0.6, emit=0.0):
    k = (col, rough, emit)
    if k in _M: return _M[k]
    m = bpy.data.materials.new(f"m_{col}_{rough}_{emit}"); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = lin(col)
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = lin(col); b.inputs["Emission Strength"].default_value = emit
    _M[k] = m; return m

def imat(name, img, tile=1.0, proj="BOX", alpha=False, rough=0.7, emit=0.0, coords="Object"):
    k = ("img", name)
    if k in _M: return _M[k]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = rough
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(TEX + img)
    t.projection = proj; t.projection_blend = 0.0; t.interpolation = "Cubic"
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1 / tile, 1 / tile, 1 / tile)
    nt.links.new(tc.outputs[coords], mp.inputs["Vector"]); nt.links.new(mp.outputs[0], t.inputs["Vector"])
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    if emit:
        nt.links.new(t.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = emit
    if alpha:
        nt.links.new(t.outputs["Alpha"], b.inputs["Alpha"]); m.blend_method = "CLIP"; m.shadow_method = "CLIP"
    _M[k] = m; return m

# ---------------------------------------------------------------- meshes
_MESH = {}
def boxmesh(sx, sy, sz, org="bottom"):
    k = ("box", round(sx, 4), round(sy, 4), round(sz, 4), org)
    if k in _MESH: return _MESH[k]
    me = bpy.data.meshes.new("box"); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    oz = {"bottom": 0.5, "center": 0.0, "top": -0.5}[org]
    for v in bm.verts: v.co = Vector((v.co.x * sx, v.co.y * sy, (v.co.z + oz) * sz))
    bm.to_mesh(me); bm.free(); me.materials.append(None); _MESH[k] = me; return me

def spheremesh():
    if "sph" in _MESH: return _MESH["sph"]
    me = bpy.data.meshes.new("sph"); bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=0.5)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.materials.append(None); _MESH["sph"] = me; return me

def cylmesh(r, h, seg=20):
    k = ("cyl", r, h, seg)
    if k in _MESH: return _MESH[k]
    me = bpy.data.meshes.new("cyl"); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h)
    for v in bm.verts: v.co.z += h / 2
    bm.to_mesh(me); bm.free(); me.materials.append(None); _MESH[k] = me; return me

COL = bpy.data.collections.new("town")
def _obj(name, me, m, loc, parent, rot, bevel):
    o = bpy.data.objects.new(name, me); COL.objects.link(o)
    o.material_slots[0].link = "OBJECT"; o.material_slots[0].material = m
    if parent: o.parent = parent
    o.location = loc; o.rotation_euler = rot
    if bevel:
        md = o.modifiers.new("bv", "BEVEL"); md.width = bevel; md.segments = 3; md.limit_method = "NONE"
    return o

def box(size, loc, m, org="bottom", parent=None, rot=(0, 0, 0), bevel=0.0, name="b"):
    return _obj(name, boxmesh(*size, org), m, loc, parent, rot, bevel)

def sph(scale, loc, m, parent=None, name="s"):
    o = _obj(name, spheremesh(), m, loc, parent, (0, 0, 0), 0); o.scale = scale; return o

def cyl(r, h, loc, m, parent=None, rot=(0, 0, 0), name="c", seg=20):
    return _obj(name, cylmesh(r, h, seg), m, loc, parent, rot, 0)

def plane(sx, sy, loc, m, rot=(0, 0, 0), parent=None, name="p"):
    k = ("pl", sx, sy)
    if k not in _MESH:
        me = bpy.data.meshes.new("pl"); bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
        for v in bm.verts: v.co.x *= sx; v.co.y *= sy
        bm.to_mesh(me); bm.free(); me.uv_layers.new(); me.materials.append(None)
        # uv = 0..1 corners
        for li, l in enumerate(me.loops):
            co = me.vertices[l.vertex_index].co; me.uv_layers[0].data[li].uv = (co.x / sx + 0.5, co.y / sy + 0.5)
        _MESH[k] = me
    return _obj(name, _MESH[k], m, loc, parent, rot, 0)

def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); COL.objects.link(o)
    if parent: o.parent = parent
    o.location = loc; return o

def uvmat(name, img, alpha=False, emit=0.0, rough=0.7):
    return imat(name, img, proj="FLAT", alpha=alpha, emit=emit, rough=rough, coords="UV")

# ---------------------------------------------------------------- keyframes
ACTORS = []          # every animated object: (obj, rest_loc, rest_rot, rest_scale)
def reg(o):
    ACTORS.append((o, tuple(o.location), tuple(o.rotation_euler), tuple(o.scale))); return o

def K(o, f, loc=None, rot=None, sc=None):
    if loc is not None: o.location = loc; o.keyframe_insert("location", frame=f)
    if rot is not None: o.rotation_euler = rot; o.keyframe_insert("rotation_euler", frame=f)
    if sc is not None:
        o.scale = sc if hasattr(sc, "__len__") else (sc, sc, sc); o.keyframe_insert("scale", frame=f)

def rest_all(f):
    for o, l, r, s in ACTORS:
        K(o, f, l, r, s)

# ---------------------------------------------------------------- people
SKINS = ["#F2C9A0", "#E0AC82", "#C68A5E", "#8D5A3B", "#F5D6B8", "#B67A52"]
CLOTH = ["#E63946", "#457B9D", "#2A9D8F", "#F4A261", "#E9C46A", "#8E44AD", "#3D5A80", "#F28482", "#06D6A0", "#FF7F11",
         "#1D3557", "#9B5DE5", "#00B4D8", "#FB5607", "#588157"]
HAIRS = ["#2B1D14", "#4A2F1D", "#8C5A2B", "#D9A441", "#1A1A1A", "#6E4B2E"]
BLACK = None

class Person:
    def __init__(s, name, loc=(0, 0, 0), face=0.0, shirt="#E63946", pants="#1D3557", skin="#F2C9A0", hair="#2B1D14",
                 style="short", scale=1.0, simple=False, stone=False, kid=False, glove_scale=1.0):
        global BLACK
        BLACK = mat("#151515", 0.3)
        s.name = name
        S = stone
        ms = mat(shirt, 0.65); mp = mat(pants, 0.65); mk = mat(skin, 0.55); mh = mat(hair, 0.7)
        if S:
            ms = mp = mk = imat("stone", "stone.png", tile=0.9, rough=0.9); mh = ms
        s.root = reg(empty(name, loc)); s.root.rotation_euler = (0, 0, face); reg_fix(s.root)
        s.root.scale = (scale, scale, scale); reg_fix(s.root)
        legl = 0.62 if kid else 0.8
        tor = 0.58 if kid else 0.7
        hip = legl + 0.02
        s.legs = []
        for side in (-1, 1):
            lg = box((0.27, 0.3, legl), (side * 0.155, 0, hip), mp, "top", s.root, name=name + "_leg")
            if not simple: box((0.29, 0.38, 0.12), (0, -0.04, -legl), mat("#2B2B2B", 0.5) if not S else ms, "bottom", lg, name=name + "_shoe")
            s.legs.append(reg(lg))
        s.torso = reg(box((0.64, 0.36, tor), (0, 0, hip - 0.05), ms, "bottom", s.root, bevel=0.03, name=name + "_torso"))
        sh = hip - 0.05 + tor - 0.06
        s.arms = []; s.hands = []
        for side in (-1, 1):
            a = box((0.21, 0.25, tor - 0.02), (side * 0.43, 0, sh), ms, "top", s.root, name=name + "_arm")
            g = glove_scale
            hnd = box((0.22 * g, 0.24 * g, 0.17 * g), (0, 0, -(tor - 0.02)), (mat("#ECE7DC", 0.8) if g > 1 and not S else mk) if not S else imat("stoneg", "stone.png", tile=0.6, rough=0.95),
                      "top", a, bevel=0.03 * g, name=name + "_hand")
            s.arms.append(reg(a)); s.hands.append(hnd)
        hz = sh + 0.04
        s.head = reg(box((0.5, 0.46, 0.46), (0, 0, hz), mk, "bottom", s.root, bevel=0.11, name=name + "_head"))
        s.top = hz + 0.46
        # face
        s.eye_l = []
        if S: eyem = mat("#2E2C29", 0.9)
        else: eyem = BLACK
        for side in (-1, 1):
            e = sph((0.085, 0.04, 0.12), (side * 0.105, -0.225, 0.25), eyem, s.head, name=name + "_eye")
            if not simple and not S:
                sph((0.03, 0.02, 0.03), (side * 0.105 + 0.018, -0.245, 0.275), mat("#FFFFFF", 0.2, 0.3), s.head, name=name + "_hl")
            s.eye_l.append(reg(e))
        s.brw = []
        if not simple:
            for side in (-1, 1):
                b = box((0.13, 0.03, 0.03), (side * 0.105, -0.232, 0.36), mh if not S else mat("#5E5A53", 0.9), "center", s.head, name=name + "_brow")
                s.brw.append(reg(b))
            s.mouth = reg(box((0.12, 0.02, 0.025), (0, -0.232, 0.12), mat("#7A2E2E", 0.6) if not S else mat("#4A4740", 0.9), "center", s.head, name=name + "_mouth"))
        # hair
        if style == "short":
            box((0.54, 0.5, 0.12), (0, 0.01, 0.42), mh, "bottom", s.head, bevel=0.05, name=name + "_hair")
            box((0.54, 0.16, 0.2), (0, 0.17, 0.26), mh, "bottom", s.head, bevel=0.04)
        elif style == "messy":
            box((0.56, 0.52, 0.14), (0, 0.0, 0.41), mh, "bottom", s.head, bevel=0.05, name=name + "_hair")
            for i in range(5):
                box((0.12, 0.14, 0.12), (-0.22 + i * 0.11, -0.2 + (i % 2) * 0.03, 0.42), mh, "bottom", s.head, rot=(0.3, 0, 0.2 * (i - 2)), bevel=0.03)
            box((0.56, 0.16, 0.24), (0, 0.17, 0.22), mh, "bottom", s.head, bevel=0.04)
        elif style == "bald":
            for side in (-1, 1): box((0.07, 0.3, 0.16), (side * 0.26, 0.05, 0.2), mh, "bottom", s.head, bevel=0.03)
            box((0.5, 0.08, 0.16), (0, 0.235, 0.22), mh, "bottom", s.head, bevel=0.03)
            box((0.22, 0.03, 0.05), (0, -0.235, 0.06), mh, "center", s.head, bevel=0.015)  # moustache
            # glasses
        elif style == "long":
            box((0.56, 0.52, 0.13), (0, 0.0, 0.41), mh, "bottom", s.head, bevel=0.05)
            box((0.58, 0.2, 0.6), (0, 0.2, -0.12), mh, "bottom", s.head, bevel=0.05)
        elif style == "pigtails":
            box((0.54, 0.5, 0.12), (0, 0.01, 0.42), mh, "bottom", s.head, bevel=0.05)
            box((0.54, 0.16, 0.2), (0, 0.17, 0.26), mh, "bottom", s.head, bevel=0.04)
            for side in (-1, 1): sph((0.16, 0.16, 0.2), (side * 0.32, 0.08, 0.3), mh, s.head)
        elif style == "cap":
            box((0.54, 0.5, 0.14), (0, 0.01, 0.42), mh, "bottom", s.head, bevel=0.05)
            box((0.5, 0.2, 0.04), (0, -0.3, 0.44), mh, "bottom", s.head)
        s.stone = S

    # ---- poses (angles in radians); f = frame
    def rest(s, f):
        for o in [s.root] + s.legs + s.arms + [s.torso, s.head] + s.eye_l + s.brw + ([s.mouth] if hasattr(s, "mouth") else []):
            for (oo, l, r, sc) in ACTORS:
                if oo is o: K(o, f, l, r, sc)

    def at(s, f, loc=None, face=None, z=None):
        l = Vector(loc) if loc else s.root.location.copy()
        if z is not None: l.z = z
        z_ = face if face is not None else s.root.rotation_euler.z
        K(s.root, f, tuple(l), (0.0, 0.0, z_))

    def arm(s, f, i, x=0.0, y=0.0, z=0.0):  # i: 0 = the figure's right side (-X), 1 = left (+X)
        K(s.arms[i], f, rot=(x, y, z))

    def leg(s, f, i, x=0.0, y=0.0):
        K(s.legs[i], f, rot=(x, y, 0))

    def look(s, f, z=0.0, x=0.0):
        K(s.head, f, rot=(x, 0, z))

    def brows(s, f, mood="flat"):
        a = {"flat": 0.0, "worried": 0.35, "angry": -0.35, "sly": -0.2}[mood]
        for i, b in enumerate(s.brw):
            side = (-1, 1)[i]; zz = 0.36 + (0.02 if mood == "worried" else 0)
            K(b, f, loc=(side * 0.105, -0.232, zz), rot=(0, side * a, 0))

    def eyes(s, f, h=1.0, dx=0.0):
        for i, e in enumerate(s.eye_l):
            side = (-1, 1)[i]
            m_ = getattr(s, "eye_mul", 1.0)
            K(e, f, loc=(side * 0.105 + dx, -0.225, 0.25), sc=(0.085 * m_, 0.04, 0.12 * h * m_))

    def smile(s, f, w=1.0):
        if hasattr(s, "mouth"): K(s.mouth, f, sc=(w, 1, 1))

    def walk(s, f0, f1, p0, p1, step=7, amp=0.55, face=None):
        p0 = Vector(p0); p1 = Vector(p1)
        if face is None: face = math.atan2(p1.x - p0.x, -(p1.y - p0.y))
        n = max(1, (f1 - f0) // step)
        for k in range(n + 1):
            f = f0 + (f1 - f0) * k // n; t = k / n; sgn = 1 if k % 2 else -1
            s.at(f, tuple(p0.lerp(p1, t)), face)
            s.leg(f, 0, sgn * amp); s.leg(f, 1, -sgn * amp)
            s.arm(f, 0, -sgn * amp * 0.8); s.arm(f, 1, sgn * amp * 0.8)

    def sit(s, f):
        s.leg(f, 0, -1.5); s.leg(f, 1, -1.5)


def reg_fix(o):
    # update the rest record of o (it was registered before its final transform was set)
    for i, (oo, l, r, sc) in enumerate(ACTORS):
        if oo is o: ACTORS[i] = (o, tuple(o.location), tuple(o.rotation_euler), tuple(o.scale))


def crowd_person(loc, face, rnd, kid=False):
    n = len(ACTORS)
    p = Person("cr", loc, face, shirt=rnd.choice(CLOTH), pants=rnd.choice(["#1D3557", "#3A3A3A", "#5C4033", "#2F4858", "#6C757D"]),
               skin=rnd.choice(SKINS), hair=rnd.choice(HAIRS), style=rnd.choice(["short", "short", "long", "cap", "messy"]),
               simple=False, scale=(0.72 if kid else rnd.uniform(0.95, 1.05)), kid=kid)
    del ACTORS[n:]
    return p

# ---------------------------------------------------------------- set pieces
def tree(x, y, s=1.0):
    cyl(0.18 * s, 1.6 * s, (x, y, 0), mat("#7A4E2D"))
    sph((2.2 * s, 2.2 * s, 2.4 * s), (x, y, 2.6 * s), mat(R.choice(["#4CAF50", "#43A047", "#66BB6A"]), 0.8))

def building(x0, x1, y0, y1, h, tex, roof="#C0504D", flat=False):
    m = imat("f_" + tex, tex + ".png", tile=3.0)
    o = box((x1 - x0, y1 - y0, h), ((x0 + x1) / 2, (y0 + y1) / 2, 0), m, "bottom")
    if flat:
        box((x1 - x0 + 0.4, y1 - y0 + 0.4, 0.5), ((x0 + x1) / 2, (y0 + y1) / 2, h), mat("#E9E4D8"), "bottom")
    else:
        # simple pitched roof: a rotated box ridge
        w = x1 - x0; d = y1 - y0
        rm = mat(roof, 0.7)
        if w >= d:
            for side in (-1, 1):
                box((w + 0.4, d * 0.62, 0.3), ((x0 + x1) / 2, (y0 + y1) / 2 + side * d * 0.25, h + d * 0.2), rm, "center", rot=(side * 0.6, 0, 0))
        else:
            for side in (-1, 1):
                box((w * 0.62, d + 0.4, 0.3), ((x0 + x1) / 2 + side * w * 0.25, (y0 + y1) / 2, h + w * 0.2), rm, "center", rot=(0, -side * 0.6, 0))
    return o

def lamp(x, y):
    cyl(0.07, 3.4, (x, y, 0), mat("#2E3440", 0.4)); sph((0.35, 0.35, 0.35), (x, y, 3.5), mat("#FFF4C2", 0.3, 0.6))

def ball(name, loc):
    me = bpy.data.meshes.new("ball"); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.15)
    ico = [Vector(v) for v in [(0, 1, 1.618), (0, -1, 1.618), (0, 1, -1.618), (0, -1, -1.618), (1, 1.618, 0), (-1, 1.618, 0), (1, -1.618, 0),
                               (-1, -1.618, 0), (1.618, 0, 1), (-1.618, 0, 1), (1.618, 0, -1), (-1.618, 0, -1)]]
    ico = [v.normalized() for v in ico]
    bm.to_mesh(me); bm.free()
    me.materials.append(mat("#FAFAFA", 0.4)); me.materials.append(mat("#1E1E1E", 0.4))
    for p in me.polygons:
        n = p.normal; p.material_index = 1 if max(n.dot(v) for v in ico) > 0.94 else 0
    o = bpy.data.objects.new(name, me); COL.objects.link(o); o.location = loc
    return reg(o)

def goal_frame(cx, y, w, h, depth, post=0.18, parent=None):
    wm = mat("#FFFFFF", 0.35)
    for side in (-1, 1): box((post, post, h), (cx + side * w / 2, y, 0), wm, "bottom")
    box((w + post, post, post), (cx, y, h), wm, "bottom")
    nm = imat("net", "net.png", tile=0.25, alpha=True, rough=0.8)
    box((w, 0.02, h), (cx, y + depth, 0), nm, "bottom"); box((w, depth, 0.02), (cx, y + depth / 2, h), nm, "bottom")
    for side in (-1, 1): box((0.02, depth, h), (cx + side * w / 2, y + depth / 2, 0), nm, "bottom")


# ================================================================= THE WORLD
def build():
    sc = bpy.context.scene
    sc.collection.children.link(COL)
    W = {}
    # ground + sky
    box((600, 600, 1), (0, 0, -1), mat("#7CC35A", 0.9), "bottom")
    for (x, y, s) in [(-120, 160, 60), (40, 190, 80), (150, 140, 55), (-200, 60, 70), (200, -40, 60), (-60, -200, 70), (120, -190, 60)]:
        sph((s * 2, s * 2, s * 0.9), (x, y, -s * 0.2), mat("#8FD16B", 0.9))
    # ---------- the square (origin). Goal line y=30, penalty spot (0,16)
    box((64, 64, 0.04), (0, 12, 0), imat("paving", "paving.png", tile=2.0, rough=0.8), "bottom")
    W["ring"] = reg(sph((5.0, 5.0, 0.01), (0, 16, 0.045), mat("#F6EFE2", 0.8)))          # the round plaza ring
    cyl(0.16, 0.02, (0, 16, 0.07), mat("#FFFFFF", 0.4), seg=16)          # penalty spot
    goal_frame(0, 30, 16, 7, 3.0, post=0.32)
    # buildings flanking the goal gap
    building(-30, -8.6, 30, 42, 16, "fac_cream", flat=True)
    building(8.6, 30, 30, 42, 14, "fac_lilac", flat=True)
    building(-8.6, 8.6, 34.5, 44, 22, "fac_blue", flat=True)
    # clock tower behind, left
    building(-22, -15, 26, 33, 26, "fac_stone", flat=True)
    box((7.6, 7.6, 1.0), (-18.5, 29.5, 26), mat("#E9E4D8"), "bottom")
    box((5.2, 5.2, 4.5), (-18.5, 29.5, 27), mat("#D9D2C3"), "bottom")
    box((6.2, 6.2, 0.6), (-18.5, 29.5, 31.5), mat("#9E3D32"), "bottom")
    clk = plane(4.6, 4.6, (-18.5, 25.97, 21.0), uvmat("clock", "clock.png", rough=0.4), rot=(math.pi / 2, 0, 0))
    W["clock"] = Vector((-18.5, 25.9, 21.0))
    # town hall on the right (front faces -X at x=20)
    th = box((10, 26, 13), (25, 10, 0), mat("#B9573F", 0.75), "bottom")
    box((10.8, 27, 0.8), (25, 10, 13), mat("#D8CDB5"), "bottom")
    for k in range(6): cyl(0.45, 11.5, (19.6, -1.5 + k * 4.6, 0), mat("#FFFFFF", 0.5))
    box((1.2, 27, 1.0), (19.6, 10, 11.5), mat("#D8CDB5"), "bottom")
    gm = uvmat("glove", "glove.png", alpha=True, rough=0.6)
    gl = []
    rr = random.Random(3)
    for zi in range(9):
        for yi in range(22):
            y = -1.8 + yi * 1.15 + rr.uniform(-0.2, 0.2); z = 0.8 + zi * 1.2 + rr.uniform(-0.15, 0.15)
            if any(abs(y - (-1.5 + k * 4.6)) < 0.5 for k in range(6)) and z < 11.4: continue
            gl.append(plane(0.95, 0.95, (19.94, y, z), gm, rot=(math.pi / 2, rr.uniform(-0.4, 0.4), -math.pi / 2)))
    # gloves spilling onto the pavement in front of the town hall
    W["pave_gloves"] = []
    for k in range(40):
        x = 19.3 - (k % 6) * 1.1 - rr.uniform(0, 0.3); y = 0 + (k // 6) * 1.5 + rr.uniform(-0.3, 0.3)
        g = plane(0.95, 0.95, (x, y, 0.06), gm, rot=(0, 0, rr.uniform(-1, 1)))
        W["pave_gloves"].append(g)
    W["new_glove"] = reg(plane(0.95, 0.95, (12.0, 4.5, 0.065), gm, rot=(0, 0, 0.3)))
    W["ladder"] = []
    for side in (-1, 1): box((0.1, 0.1, 9), (18.3, 13 + side * 0.35, 0), mat("#B5651D"), "bottom", rot=(0, 0.12, 0))
    for k in range(13): box((0.08, 0.7, 0.08), (18.3 + (0.6 + k * 0.62) * 0.12, 13, 0.6 + k * 0.62), mat("#B5651D"), "center")
    # scoreboard
    box((3.2, 0.8, 4.4), (-11.5, 27.5, 0), imat("stone", "stone.png", tile=0.9, rough=0.9), "bottom", bevel=0.08)
    plane(2.8, 3.5, (-11.5, 27.08, 2.35), uvmat("score", "score.png"), rot=(math.pi / 2, 0, 0))
    # side houses + trees + lamps around the square
    building(-34, -24, -6, 4, 9, "fac_peach", roof="#B5523B"); building(-34, -24, 8, 18, 11, "fac_mint", roof="#3D5A80")
    building(-36, -26, -22, -10, 8, "fac_pink", roof="#8E3B46")
    W["roof_edge"] = Vector((-24.0, 0, 9))
    building(34, 44, -12, 0, 9, "fac_blue", roof="#C0504D"); building(-14, -4, -40, -30, 8, "fac_peach", roof="#5B8E7D")
    building(6, 16, -40, -30, 10, "fac_mint", roof="#B5523B")
    for (x, y) in [(-18, -16), (14, -18), (-20, 2), (30, -20), (-6, -26), (26, 26)]: tree(x, y, 1.1)
    for (x, y) in [(-14, 4), (14, 4), (-14, 22), (14, 22)]: lamp(x, y)
    # the stone keeper
    K_ = Person("keeper", (0, 29.2, 0), 0.0, stone=True, scale=4.2, glove_scale=1.9)
    # a pointing finger on its right glove (hidden until it points)
    fing = reg(box((0.08, 0.08, 0.3), (0.0, 0.0, -0.3), imat("stoneg", "stone.png", tile=0.6), "top", K_.hands[1], bevel=0.02, name="finger"))
    fing.scale = (1, 1, 0.001); reg_fix(fing)
    W["finger"] = fing
    box((0.5, 0.02, 0.36), (0, -0.19, 0.38), mat("#6E6A62", 0.9), "center", K_.torso, name="kp_num")   # carved chest band
    W["keeper"] = K_
    # crowd: arcs around the square, facing the goal
    rnd = random.Random(11); W["crowd"] = []
    for k in range(64):
        a = -1.1 + 2.05 * (k % 16) / 15; r = 15.5 + (k // 16) * 1.25 + rnd.uniform(-0.25, 0.25)
        x = math.sin(a) * r; y = 18 - math.cos(a) * r * 0.75
        if abs(x) < 2.6 and y < 9 and y > -2: continue   # keep a lane open behind the spot
        if (x - PICK[0]) ** 2 + (y - PICK[1]) ** 2 < 2.4 ** 2: continue   # a gap where the picked person stands
        face = math.atan2(0 - x, -(29 - y))
        W["crowd"].append(crowd_person((x, y, 0), face, rnd, kid=(rnd.random() < 0.15)))
    # ---------- SCHOOL yard (x=-80): chalk goal on a wall, a row of kids
    box((40, 30, 0.05), (-80, 0, 0), mat("#8E9AA6", 0.9), "bottom")
    box((40, 1, 5), (-80, 9, 0), imat("f_fac_peach", "fac_peach.png", tile=3.0), "bottom")
    chalk = mat("#FAFAFA", 0.9, 0.2)
    for i in range(6):
        cx = -87 + i * 2.8
        for side in (-1, 1): box((0.1, 0.02, 1.5), (cx + side * 1.0, 8.48, 0.05), chalk, "bottom")
        box((2.1, 0.02, 0.1), (cx, 8.48, 1.55), chalk, "bottom")
    W["kids"] = []
    for i in range(6):
        k = Person("kid%d" % i, (-87 + i * 2.8, 4.0, 0), math.pi, shirt="#FFFFFF", pants="#1D3557", skin=SKINS[i % 6],
                   hair=HAIRS[i % 6], style=["short", "pigtails", "messy", "long", "cap", "short"][i], kid=True, scale=0.75)
        W["kids"].append(k)
    W["kid_balls"] = [ball("kb%d" % i, (-87 + i * 2.8, 4.55, 0.15)) for i in range(6)]
    # bench + homework table in the yard
    box((3.0, 0.6, 0.5), (-70, -6, 0), mat("#B5651D"), "bottom"); box((3.0, 0.15, 0.6), (-70, -5.75, 0.5), mat("#B5651D"), "bottom")
    box((2.2, 1.2, 0.9), (-92, -6, 0), mat("#C79A5B"), "bottom")
    plane(0.5, 0.65, (-91.6, -6.1, 0.91), uvmat("hw", "homework.png")); plane(0.5, 0.65, (-92.5, -6.0, 0.91), uvmat("hw", "homework.png"), rot=(0, 0, 0.2))
    # ---------- RACE track (x=-80, y=50)
    box((50, 14, 0.04), (-80, 50, 0), mat("#C2563F", 0.85), "bottom")
    for k in range(5): box((50, 0.1, 0.01), (-80, 44 + k * 3, 0.04), mat("#FFFFFF"), "bottom")
    for side in (-1, 1): box((0.12, 0.12, 1.3), (-70, 50 + side * 6.5, 0), mat("#FFFFFF"), "bottom")
    W["tape"] = [reg(box((0.04, 6.5, 0.06), (-70, 50 + side * 6.5, 1.1), mat("#E63946", 0.5), "center", name="tape")) for side in (-1, 1)]
    for t, side in zip(W["tape"], (-1, 1)):
        t.location.y = 50 + side * 3.25; reg_fix(t)
    # bike
    bk = reg(empty("bike", (-90, 50, 0)))
    for dx in (-0.55, 0.55):
        w = bpy.data.objects.new("wheel", bpy.data.meshes.new("wheel")); COL.objects.link(w)
        bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=False, radius=0.34, segments=24); bm.to_mesh(w.data); bm.free()
        md = w.modifiers.new("sk", "SKIN") if False else None
        w.parent = bk; w.location = (dx, 0, 0.36); w.rotation_euler = (0, 0, 0)
        tor = bpy.data.meshes.new("tor"); bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=False, segments=24, radius1=0.36, radius2=0.36, depth=0.06); bm.to_mesh(tor); bm.free()
        tob = bpy.data.objects.new("tyre", tor); COL.objects.link(tob); tob.parent = bk; tob.location = (dx, 0, 0.36); tob.rotation_euler = (math.pi / 2, 0, 0)
        tor.materials.append(mat("#222222", 0.6))
    for (l, r) in [((-0.55, 0, 0.36), (0.1, 0, 0.75)), ((0.1, 0, 0.75), (0.55, 0, 0.36)), ((-0.1, 0, 0.42), (0.1, 0, 0.75)), ((0.55, 0, 0.36), (0.5, 0, 1.0))]:
        a = Vector(l); b = Vector(r); d = b - a
        o = box((0.06, 0.06, d.length), tuple(a), mat("#1E88E5", 0.4), "bottom", bk)
        o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    box((0.5, 0.06, 0.06), (0.5, 0, 1.0), mat("#222222"), "center", bk, rot=(0, 0, math.pi / 2))
    W["bike"] = bk
    W["runners"] = [Person("run%d" % i, (-92 - i * 1.5, 46 + i * 3, 0), -math.pi / 2, shirt=CLOTH[i + 3], kid=True, scale=0.75,
                           skin=SKINS[i], hair=HAIRS[i]) for i in range(3)]
    # ---------- STREET with a red light (x=80)
    box((60, 8, 0.03), (80, 0, 0), mat("#4A4E57", 0.9), "bottom")
    for k in range(10): box((2.0, 0.2, 0.01), (55 + k * 6, 0, 0.03), mat("#F2F2F2"), "bottom")
    box((60, 3, 0.15), (80, 5.5, 0), mat("#CFCAC0", 0.9), "bottom"); box((60, 3, 0.15), (80, -5.5, 0), mat("#CFCAC0", 0.9), "bottom")
    cyl(0.1, 4.2, (86, -4.4, 0), mat("#2E3440", 0.4))
    box((0.6, 0.5, 1.5), (86, -4.4, 4.2), mat("#20242B", 0.4), "bottom")
    W["redlight"] = sph((0.36, 0.2, 0.36), (86, -4.68, 5.35), mat("#FF2A2A", 0.3, 6.0))
    sph((0.36, 0.2, 0.36), (86, -4.68, 4.92), mat("#4A3A12", 0.5)); sph((0.36, 0.2, 0.36), (86, -4.68, 4.49), mat("#123A1A", 0.5))
    def car(x, y, col):
        e = empty("car", (x, y, 0))
        box((4.2, 1.9, 0.9), (0, 0, 0.35), mat(col, 0.35), "bottom", e, bevel=0.15)
        box((2.4, 1.7, 0.75), (-0.2, 0, 1.25), mat(col, 0.35), "bottom", e, bevel=0.15)
        box((2.2, 1.75, 0.55), (-0.2, 0, 1.33), mat("#2D4157", 0.15), "bottom", e)
        for dx in (-1.3, 1.3):
            for dy in (-0.95, 0.95): cyl(0.38, 0.3, (dx, dy - 0.15 * (1 if dy > 0 else -1) * -1, 0.38), mat("#1A1A1A"), e, rot=(math.pi / 2, 0, 0))
        return e
    car(80, -2, "#F4C430"); car(73.5, -2, "#E63946"); car(66.5, -2, "#2A9D8F")
    building(55, 65, 8, 16, 8, "fac_pink", roof="#8E3B46"); building(67, 77, 8, 16, 10, "fac_mint", roof="#3D5A80")
    building(79, 89, 8, 16, 8, "fac_peach", roof="#B5523B"); building(91, 101, 8, 16, 9, "fac_blue", roof="#C0504D")
    W["driver"] = Person("driver", (80, -3.6, 0), 0.0, shirt="#3D5A80", pants="#2B2B2B", skin="#C68A5E", hair="#1A1A1A", style="short")
    # ---------- BARBER (y=-80)
    box((12, 10, 0.05), (0, -80, 0), imat("checker", "checker.png", tile=2.0, rough=0.5), "bottom")
    box((12, 0.3, 5), (0, -75, 0), mat("#A8E0D9", 0.8), "bottom")
    box((0.3, 10, 5), (-6, -80, 0), mat("#A8E0D9", 0.8), "bottom"); box((0.3, 10, 5), (6, -80, 0), mat("#A8E0D9", 0.8), "bottom")
    box((12, 0.32, 0.3), (0, -75, 4.0), mat("#F28482", 0.6), "bottom")
    box((12.4, 10.4, 0.2), (0, -80, 5.0), mat("#F4F1EA", 0.8), "bottom")   # ceiling (v2)
    plane(4.2, 2.6, (-0.3, -75.16, 2.8), uvmat("tally", "tally.png"), rot=(math.pi / 2, 0, 0))
    box((1.6, 0.1, 1.8), (2.8, -75.2, 1.2), mat("#BFD9E8", 0.05), "bottom")       # mirror
    box((0.9, 0.9, 0.55), (2.8, -77.0, 0), mat("#D0D0D0", 0.3), "bottom"); box((1.0, 1.0, 0.25), (2.8, -77.0, 0.55), mat("#D62828", 0.4), "bottom", bevel=0.08)
    box((1.0, 0.25, 1.0), (2.8, -76.5, 0.8), mat("#D62828", 0.4), "bottom", bevel=0.08)
    W["customer"] = Person("customer", (2.8, -77.0, 0.45), math.pi, shirt="#FFFFFF", pants="#3A3A3A", skin="#E0AC82", hair="#6E4B2E")
    W["barber"] = Person("barber", (1.6, -77.6, 0), 2.03, shirt="#F4F4F4", pants="#1D3557", skin="#8D5A3B", hair="#1A1A1A", style="cap")
    # ---------- GARDEN (x=80, y=-80): fence, little goal, house
    box((40, 30, 0.05), (80, -80, 0), mat("#86C95E", 0.9), "bottom")
    for k in range(40): box((0.5, 0.1, 2.0), (66 + k * 0.62, -72, 0), mat("#E8D5B0", 0.8), "bottom", bevel=0.03)
    box((25, 0.12, 0.15), (78.4, -72.08, 1.5), mat("#D9C39A"), "bottom"); box((25, 0.12, 0.15), (78.4, -72.08, 0.5), mat("#D9C39A"), "bottom")
    W["fence_glove"] = reg(plane(1.3, 1.3, (79, -72.17, 1.1), gm, rot=(math.pi / 2, 0, 0.0)))
    W["fence_glove"].scale = (0.001, 0.001, 0.001); reg_fix(W["fence_glove"])
    goal_frame(86, -76, 4.0, 2.0, 1.2, post=0.1)
    building(60, 70, -95, -86, 6, "fac_peach", roof="#8E3B46")
    W["porch"] = None
    tree(70, -70, 0.9); tree(94, -74, 1.0)
    # ---------- LIBRARY (x=-80, y=-80)
    box((14, 12, 0.05), (-80, -80, 0), mat("#B98A5E", 0.6), "bottom")
    box((14, 0.4, 6), (-80, -74, 0), mat("#E8D9C0", 0.8), "bottom")
    for k in range(3):
        box((3.6, 0.5, 4.2), (-85 + k * 4, -74.5, 0), imat("books", "books.png", tile=1.2), "bottom")
    box((3.0, 1.6, 0.1), (-80, -79, 0.85), mat("#8B5A2B", 0.6), "bottom")
    for dx in (-1.3, 1.3):
        for dy in (-0.6, 0.6): box((0.1, 0.1, 0.85), (-80 + dx, -79 + dy, 0), mat("#6B4426"), "bottom")
    W["news"] = plane(0.8, 1.0, (-80.2, -79.15, 0.96), uvmat("news", "news.png", rough=0.9), rot=(0, 0, 0.12))
    box((0.6, 0.6, 0.5), (-80, -80.4, 0), mat("#8B5A2B"), "bottom")
    cyl(0.04, 0.5, (-78.9, -78.6, 0.95), mat("#2E3440")); sph((0.3, 0.3, 0.2), (-78.9, -78.6, 1.5), mat("#F4D35E", 0.4, 1.5))
    # ---------- LENSES studio (x=-80, y=90)
    W["studio"] = [reg(box((30, 30, 0.05), (-80, 90, 0), mat("#20232A", 0.7), "bottom")), reg(box((30, 0.5, 14), (-80, 97, 0), mat("#252A33", 0.8), "bottom"))]
    for o in W["studio"]: o.scale = (0.001, 0.001, 0.001); reg_fix(o)
    rig = box((3.4, 1.2, 1.6), (-80, 92, 2.2), mat("#B8BEC6", 0.35), "bottom", bevel=0.12)
    W["lenses"] = []
    for dx in (-0.8, 0.8):
        cyl(0.5, 0.5, (-80 + dx, 91.65, 3.0), mat("#2B2F36", 0.3), rot=(math.pi / 2, 0, 0))
        cyl(0.36, 0.06, (-80 + dx, 91.13, 3.0), mat("#0E1C3A", 0.05), rot=(math.pi / 2, 0, 0))
        W["lenses"].append(sph((0.16, 0.05, 0.16), (-80 + dx + 0.1, 91.05, 3.1), mat("#9CC9FF", 0.05, 0.6)))
    W["rec"] = reg(sph((0.12, 0.06, 0.12), (-78.7, 91.38, 3.55), mat("#FF2020", 0.3, 8.0)))
    W["film"] = reg(plane(9.0, 1.5, (-80, 89.5, 1.0), uvmat("film", "film.png", rough=0.5, emit=0.6), rot=(math.pi / 2, 0, 0)))
    # ---------- cast
    W["theo"] = Person("theo", (-60, -30, 0), 0.0, shirt="#FF7F11", pants="#1D3557", skin="#F2C9A0", hair="#7A4A23", style="messy", kid=True, scale=0.82)
    W["grandad"] = Person("grandad", (-60, -34, 0), 0.0, shirt="#8E2B4A", pants="#6C757D", skin="#F5D6B8", hair="#ECECEC", style="bald")
    W["sister"] = Person("sister", (-60, -38, 0), 0.0, shirt="#F9D342", pants="#F28482", skin="#F2C9A0", hair="#7A4A23", style="pigtails", kid=True, scale=0.62)
    W["man"] = Person("man", (-60, -42, 0), 0.0, shirt="#2E86DE", pants="#2E86DE", skin="#E0AC82", hair="#2B1D14", style="short")
    W["mum"] = Person("mum", (-60, -46, 0), 0.0, shirt="#2A9D8F", pants="#3A3A3A", skin="#F2C9A0", hair="#7A4A23", style="long")
    W["painter"] = Person("painter", (-60, -50, 0), 0.0, shirt="#F4F1EA", pants="#F4F1EA", skin="#C68A5E", hair="#1A1A1A", style="cap")
    W["kid_a"] = Person("kid_a", (-60, -54, 0), 0.0, shirt="#06D6A0", skin="#E0AC82", hair="#2B1D14", kid=True, scale=0.78)
    W["kid_b"] = Person("kid_b", (-60, -58, 0), 0.0, shirt="#9B5DE5", skin="#8D5A3B", hair="#1A1A1A", style="pigtails", kid=True, scale=0.78)
    W["bag"] = reg(box((0.7, 0.35, 0.4), (-60, -62, 0), mat("#E63946", 0.6), "bottom", bevel=0.08, name="bag"))
    W["ball"] = ball("ball", (0, 16, 0.15))
    W["ball2"] = ball("ball2", (86, -82, 0.11))
    # cards prop (table + sleeve cards) next to the library
    box((1.8, 1.2, 0.8), (-60, -80, 0), mat("#2E7D4F", 0.8), "bottom")
    W["cards_sleeve"] = []
    cm = uvmat("card", "card.png", rough=0.5)
    for k in range(3):
        W["cards_sleeve"].append(plane(0.14, 0.2, (0, 0, 0), cm))
    for k in range(5): plane(0.14, 0.2, (-60.3 + k * 0.08, -79.8, 0.81 + k * 0.001), cm, rot=(0, 0, k * 0.2))
    # light + world
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 3.6; sun.angle = 0.12; sun.color = (1.0, 0.96, 0.9)
    so = bpy.data.objects.new("sun", sun); COL.objects.link(so); so.rotation_euler = (math.radians(48), math.radians(12), math.radians(-35))
    W["sun"] = sun
    fill = bpy.data.lights.new("porch", "POINT"); fill.energy = 0.0; fill.color = (1.0, 0.75, 0.45); fill.shadow_soft_size = 0.5
    fo = bpy.data.objects.new("porch", fill); COL.objects.link(fo); fo.location = (79, -74.5, 3.2); W["porch"] = fill
    world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True
    bg = world.node_tree.nodes["Background"]; bg.inputs[0].default_value = lin("#9FD3F5"); bg.inputs[1].default_value = 0.9
    W["bg"] = bg
    cam = bpy.data.cameras.new("cam"); cam.lens = 30; cam.clip_end = 900; cam.sensor_width = 36
    co = bpy.data.objects.new("cam", cam); COL.objects.link(co); sc.camera = co
    W["cam"] = co
    return W
