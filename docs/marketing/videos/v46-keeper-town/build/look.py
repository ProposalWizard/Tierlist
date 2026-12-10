# v46 look pass: lighting, density and detail on top of town.build(). Call enhance(W) right after build().
#   - warm low sun, Nishita sky, AO, soft shadows, bloom, AgX (setup_look)
#   - detailed facades (6 m tiles), shingle roofs, ledges/cornices/roof clutter on every building
#   - roads, kerbs, grass verges, many trees, lamps, benches, planters, bins, parked cars
#   - market stalls with striped awnings and fruit crates
#   - a dense crowd (~300) of extras around the square
#   - the keeper as a cracked, mossy stone statue rising out of a crater with broken slabs and rubble
import bpy, bmesh, math, random
from mathutils import Vector
import town
from town import mat, imat, uvmat, box, sph, cyl, plane, empty, Person, lin, CLOTH, SKINS, HAIRS, TEX, PICK

R = random.Random(21)
KS = 7.4                         # the keeper's scale (was 4.2): about 13 m of it stands out of the ground
KZ = -1.1 * KS / 4.2             # how far it is sunk into its crater
KF = KS / 4.2

# ------------------------------------------------------------------ node helpers
def _nt(m):
    nt = m.node_tree; return nt, nt.nodes, nt.links

def noise_bump(m, scale=40.0, strength=0.12, dist=0.02):
    nt, N, L = _nt(m); b = N["Principled BSDF"]
    if b.inputs["Normal"].is_linked: return
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = scale; nz.inputs["Detail"].default_value = 6
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = strength; bp.inputs["Distance"].default_value = dist
    L.new(nz.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"])

def grass_mat():
    m = bpy.data.materials.new("grass2"); m.use_nodes = True; nt, N, L = _nt(m); b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord")
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.08; nz.inputs["Detail"].default_value = 4
    L.new(tc.outputs["Object"], nz.inputs["Vector"])
    cr = N.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].color = lin("#5FA83F"); cr.color_ramp.elements[1].color = lin("#8FCB55")
    L.new(nz.outputs["Fac"], cr.inputs["Fac"])
    fn = N.new("ShaderNodeTexNoise"); fn.inputs["Scale"].default_value = 3.0
    L.new(tc.outputs["Object"], fn.inputs["Vector"])
    mx = N.new("ShaderNodeMixRGB"); mx.blend_type = "OVERLAY"; mx.inputs["Fac"].default_value = 0.25
    L.new(cr.outputs["Color"], mx.inputs[1]); L.new(fn.outputs["Fac"], mx.inputs[2]); L.new(mx.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.95
    noise_bump(m, 60, 0.25)
    return m

def tinted(name, img, col, tile=2.0, rough=0.75):
    m = imat(name, img, tile=tile, rough=rough); nt, N, L = _nt(m); b = N["Principled BSDF"]
    t = [n for n in N if n.type == "TEX_IMAGE"][0]
    mx = N.new("ShaderNodeMixRGB"); mx.blend_type = "MULTIPLY"; mx.inputs["Fac"].default_value = 1.0
    mx.inputs[2].default_value = lin(col); L.new(t.outputs["Color"], mx.inputs[1]); L.new(mx.outputs[0], b.inputs["Base Color"])
    return m

def stone_statue_nodes(m, scale=1.0):
    """rebuild m as cracked grey stone with moss on up-facing surfaces and chipped bump"""
    nt, N, L = _nt(m)
    for n in list(N):
        if n.type not in ("BSDF_PRINCIPLED", "OUTPUT_MATERIAL"): N.remove(n)
    b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.92
    tc = N.new("ShaderNodeTexCoord")
    mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (scale, scale, scale); L.new(tc.outputs["Object"], mp.inputs["Vector"])
    # base colour variation
    n1 = N.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 2.5; n1.inputs["Detail"].default_value = 8; n1.inputs["Roughness"].default_value = 0.6
    L.new(mp.outputs[0], n1.inputs["Vector"])
    r1 = N.new("ShaderNodeValToRGB"); r1.color_ramp.elements[0].position = 0.3; r1.color_ramp.elements[0].color = lin("#403D39")
    r1.color_ramp.elements[1].position = 0.75; r1.color_ramp.elements[1].color = lin("#78736B")
    L.new(n1.outputs["Fac"], r1.inputs["Fac"])
    # cracks: where a wandering noise field crosses 0.5 -> thin, irregular, branching lines (never a tiled cell pattern)
    lines = []
    for sc_, det, dist, off in [(1.3, 3.0, 0.9, 0.0), (3.1, 4.0, 1.4, 7.3)]:
        nn = N.new("ShaderNodeTexNoise"); nn.inputs["Scale"].default_value = sc_; nn.inputs["Detail"].default_value = det
        nn.noise_dimensions = "4D"; nn.inputs["Distortion"].default_value = dist; nn.inputs[1].default_value = off
        L.new(mp.outputs[0], nn.inputs["Vector"])
        sb = N.new("ShaderNodeMath"); sb.operation = "SUBTRACT"; sb.inputs[1].default_value = 0.5; L.new(nn.outputs["Fac"], sb.inputs[0])
        ab = N.new("ShaderNodeMath"); ab.operation = "ABSOLUTE"; L.new(sb.outputs[0], ab.inputs[0]); lines.append(ab)
    w2 = N.new("ShaderNodeMath"); w2.operation = "MULTIPLY"; w2.inputs[1].default_value = 1.8; L.new(lines[1].outputs[0], w2.inputs[0])
    mn = N.new("ShaderNodeMath"); mn.operation = "MINIMUM"; L.new(lines[0].outputs[0], mn.inputs[0]); L.new(w2.outputs[0], mn.inputs[1])
    cr = N.new("ShaderNodeMapRange"); cr.inputs["From Min"].default_value = 0.0; cr.inputs["From Max"].default_value = 0.026
    L.new(mn.outputs[0], cr.inputs["Value"])           # 0 on the crack, 1 away from it
    dark = N.new("ShaderNodeMixRGB"); dark.blend_type = "MULTIPLY"
    L.new(cr.outputs[0], dark.inputs["Fac"]); dark.inputs[1].default_value = lin("#0F0E0D")
    # (Fac 1 = colour 2 = stone, Fac 0 = colour 1 = crack)
    dark.blend_type = "MIX"; L.new(r1.outputs["Color"], dark.inputs[2])
    # moss: up-facing normals x noise
    geo = N.new("ShaderNodeNewGeometry"); sep = N.new("ShaderNodeSeparateXYZ"); L.new(geo.outputs["Normal"], sep.inputs[0])
    n2 = N.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 3.5; n2.inputs["Detail"].default_value = 10; L.new(mp.outputs[0], n2.inputs["Vector"])
    mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; L.new(sep.outputs["Z"], mul.inputs[0]); L.new(n2.outputs["Fac"], mul.inputs[1])
    mr = N.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = 0.43; mr.inputs["From Max"].default_value = 0.5
    L.new(mul.outputs[0], mr.inputs["Value"])
    # moss also creeps up from the bottom
    n3 = N.new("ShaderNodeTexNoise"); n3.inputs["Scale"].default_value = 6.0; L.new(mp.outputs[0], n3.inputs["Vector"])
    mx2 = N.new("ShaderNodeMath"); mx2.operation = "MAXIMUM"; L.new(mr.outputs[0], mx2.inputs[0])
    ramp_m = N.new("ShaderNodeValToRGB"); ramp_m.color_ramp.elements[0].color = lin("#3F5E2A"); ramp_m.color_ramp.elements[1].color = lin("#7C9B45")
    L.new(n3.outputs["Fac"], ramp_m.inputs["Fac"])
    zero = N.new("ShaderNodeValue"); zero.outputs[0].default_value = 0.0; L.new(zero.outputs[0], mx2.inputs[1])
    moss = N.new("ShaderNodeMixRGB"); L.new(mx2.outputs[0], moss.inputs["Fac"]); L.new(dark.outputs[0], moss.inputs[1]); L.new(ramp_m.outputs["Color"], moss.inputs[2])
    L.new(moss.outputs[0], b.inputs["Base Color"])
    # bump: cracks cut in + chipped surface
    n4 = N.new("ShaderNodeTexNoise"); n4.inputs["Scale"].default_value = 9.0; n4.inputs["Detail"].default_value = 12; n4.inputs["Roughness"].default_value = 0.7
    L.new(mp.outputs[0], n4.inputs["Vector"])
    hsum = N.new("ShaderNodeMath"); hsum.operation = "MULTIPLY"; L.new(n4.outputs["Fac"], hsum.inputs[0]); L.new(cr.outputs[0], hsum.inputs[1])
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 1.0; bp.inputs["Distance"].default_value = 0.08
    L.new(hsum.outputs[0], bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"])

# ------------------------------------------------------------------ meshes
_LM = {}
def rock_mesh(seed):
    k = ("rock", seed)
    if k in _LM: return _LM[k]
    r = random.Random(seed); me = bpy.data.meshes.new("rock"); bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.5)
    for v in bm.verts: v.co *= r.uniform(0.75, 1.15)
    bm.to_mesh(me); bm.free(); me.materials.append(None); _LM[k] = me; return me

def ico_mesh(seed):
    k = ("ico", seed)
    if k in _LM: return _LM[k]
    r = random.Random(seed); me = bpy.data.meshes.new("leaf"); bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.5)
    for v in bm.verts: v.co *= r.uniform(0.9, 1.08)
    bm.to_mesh(me); bm.free(); me.materials.append(None); _LM[k] = me; return me

def obj(me, m, loc, rot=(0, 0, 0), sc=(1, 1, 1), name="x"):
    o = bpy.data.objects.new(name, me); town.COL.objects.link(o)
    o.material_slots[0].link = "OBJECT"; o.material_slots[0].material = m
    o.location = loc; o.rotation_euler = rot; o.scale = sc; return o

# ------------------------------------------------------------------ props
LEAF = None
def tree2(x, y, s=1.0, kind=None):
    k = kind if kind is not None else R.randint(0, 2)
    cyl(0.2 * s, 2.2 * s, (x, y, 0), mat("#6B4A32", 0.9))
    if k == 2:   # pine
        for i in range(3):
            o = obj(ico_mesh(10 + i), LEAF[3], (x, y, (2.0 + i * 1.3) * s), sc=((2.6 - i * 0.7) * s, (2.6 - i * 0.7) * s, 1.6 * s))
        return
    for i in range(R.randint(3, 5)):
        dx, dy, dz = R.uniform(-0.9, 0.9) * s, R.uniform(-0.9, 0.9) * s, R.uniform(2.6, 4.0) * s
        r_ = R.uniform(1.5, 2.1) * s
        obj(ico_mesh(R.randint(0, 6)), LEAF[R.randint(0, 2)], (x + dx, y + dy, dz), (R.random(), R.random(), R.random()), (r_, r_, r_ * 0.9))

def lamp2(x, y, rot=0.0):
    pm = mat("#262B33", 0.35)
    cyl(0.12, 0.5, (x, y, 0), pm); cyl(0.06, 4.0, (x, y, 0), pm)
    e = empty("lamp", (x, y, 0)); e.rotation_euler = (0, 0, rot)
    box((0.05, 0.9, 0.05), (0, 0.4, 4.0), pm, "center", e)
    box((0.34, 0.34, 0.5), (0, 0.85, 3.6), pm, "bottom", e, bevel=0.03)
    box((0.26, 0.26, 0.36), (0, 0.85, 3.65), mat("#FFF1C8", 0.2, 1.2), "bottom", e)

def bench(x, y, rot=0.0):
    e = empty("bench", (x, y, 0)); e.rotation_euler = (0, 0, rot)
    wd = mat("#A0643A", 0.7); ir = mat("#2E3238", 0.4)
    for dx in (-0.8, 0.8): box((0.08, 0.5, 0.45), (dx, 0, 0), ir, "bottom", e)
    for k in range(3): box((1.9, 0.12, 0.05), (0, -0.18 + k * 0.15, 0.45), wd, "bottom", e)
    for k in range(2): box((1.9, 0.05, 0.12), (0, 0.27, 0.6 + k * 0.17), wd, "bottom", e)

def planter(x, y, s=1.0):
    box((1.6 * s, 1.6 * s, 0.6), (x, y, 0), mat("#B9AE9A", 0.8), "bottom", bevel=0.05)
    box((1.4 * s, 1.4 * s, 0.1), (x, y, 0.55), mat("#4E3B2A", 0.9), "bottom")
    for k in range(9):
        sph((0.3, 0.3, 0.3), (x + R.uniform(-0.5, 0.5) * s, y + R.uniform(-0.5, 0.5) * s, 0.75), mat(R.choice(["#E63946", "#F4D35E", "#F28482", "#FFFFFF", "#9B5DE5"]), 0.6))
    sph((0.9 * s, 0.9 * s, 0.6), (x, y, 0.8), LEAF[1])

def bin_(x, y):
    cyl(0.28, 0.9, (x, y, 0), mat("#2F5D3A", 0.5)); cyl(0.31, 0.06, (x, y, 0.9), mat("#20402A", 0.5))

def car2(x, y, rot, col):
    e = empty("car", (x, y, 0)); e.rotation_euler = (0, 0, rot)
    body = mat(col, 0.25)
    box((4.2, 1.9, 0.75), (0, 0, 0.32), body, "bottom", e, bevel=0.18)
    box((2.3, 1.7, 0.7), (-0.25, 0, 1.0), body, "bottom", e, bevel=0.2)
    box((2.36, 1.74, 0.46), (-0.25, 0, 1.1), mat("#1F2E3D", 0.08), "bottom", e, bevel=0.1)
    for dx in (-2.1, 2.1):
        for dy in (-0.6, 0.6): box((0.06, 0.32, 0.18), (dx, dy, 0.7), mat("#FFF5D6" if dx > 0 else "#C1121F", 0.2, 0.4), "center", e)
    box((4.3, 1.95, 0.12), (0, 0, 0.3), mat("#3A3A3A", 0.5), "bottom", e)
    for dx in (-1.35, 1.35):
        for dy in (-0.92, 0.92):
            cyl(0.36, 0.26, (dx, dy - 0.13, 0.36), mat("#1A1A1A", 0.6), e, rot=(math.pi / 2, 0, 0), seg=16)
            cyl(0.2, 0.28, (dx, dy - 0.14, 0.36), mat("#C9CED6", 0.3), e, rot=(math.pi / 2, 0, 0), seg=12)

AWN = ["aw_red", "aw_blue", "aw_green", "aw_yellow", "aw_pink"]
FRUIT = ["#E63946", "#F4A261", "#E9C46A", "#6A994E", "#9B2226", "#FFB703"]
def stall(x, y, rot, k):
    e = empty("stall", (x, y, 0)); e.rotation_euler = (0, 0, rot)
    wd = mat("#8B5A2B", 0.8)
    for dx in (-1.4, 1.4):
        for dy in (-0.8, 0.8): box((0.1, 0.1, 2.5 if dy < 0 else 2.2), (dx, dy, 0), wd, "bottom", e)
    box((3.0, 1.4, 0.9), (0, 0.05, 0), mat("#C79A5B", 0.8), "bottom", e)
    box((3.1, 1.5, 0.08), (0, 0.05, 0.9), mat("#E8DCC4", 0.7), "bottom", e)
    aw = uvmat(AWN[k % len(AWN)], AWN[k % len(AWN)] + ".png", alpha=True, rough=0.8)
    p = plane(3.4, 2.0, (0, -0.05, 2.45), aw, rot=(-0.38, 0, 0), parent=e)
    p.rotation_euler = (math.pi - 0.38, 0, math.pi)   # stripes run front to back, scallops hang at the front
    for c in range(4):
        cx = -1.05 + c * 0.7
        box((0.6, 0.5, 0.22), (cx, -0.15, 0.98), mat("#A9773F", 0.8), "bottom", e)
        col = FRUIT[(k + c) % len(FRUIT)]
        for i in range(6): sph((0.13, 0.13, 0.13), (cx - 0.18 + (i % 3) * 0.18, -0.27 + (i // 3) * 0.22, 1.23), mat(col, 0.45), e)
    return e

# ------------------------------------------------------------------ building dressing
def dress_buildings():
    """ledges every storey, cornice, roof clutter on flat roofs, for every big facade box"""
    ledge = mat("#F2EEE6", 0.6); dark = mat("#8F8A80", 0.7)
    for o in list(town.COL.objects):
        if o.type != "MESH" or not o.material_slots or not o.material_slots[0].material: continue
        mn = o.material_slots[0].material.name
        if not mn.startswith("f_"): continue
        bb = [Vector(c) for c in o.bound_box]; sx = max(v.x for v in bb) - min(v.x for v in bb); sy = max(v.y for v in bb) - min(v.y for v in bb)
        h = max(v.z for v in bb)
        if h < 4.5 or sx < 3 or sy < 0.9: continue
        x, y = o.matrix_world.translation.x, o.matrix_world.translation.y
        for z in range(3, int(h) - 1, 3):
            box((sx + 0.25, sy + 0.25, 0.16), (x, y, z - 0.05), ledge, "bottom")
        box((sx + 0.6, sy + 0.6, 0.35), (x, y, h - 0.35), ledge, "bottom")
        box((sx + 0.3, sy + 0.3, 0.5), (x, y, 0), dark, "bottom")
        if sx > 6 and sy > 6 and h > 10:   # flat-roof clutter: parapet, water tank, vents
            rr = random.Random(int(x * 7 + y * 13))
            box((sx * 0.7, sy * 0.7, 0.6), (x, y, h), mat("#9C978C", 0.8), "bottom")
            tx, ty = x + rr.uniform(-sx * 0.25, sx * 0.25), y + rr.uniform(-sy * 0.25, sy * 0.25)
            for dx in (-0.7, 0.7):
                for dy in (-0.7, 0.7): box((0.12, 0.12, 1.4), (tx + dx, ty + dy, h + 0.6), mat("#5A4632", 0.8), "bottom")
            cyl(1.1, 1.8, (tx, ty, h + 2.0), mat("#8A6A4A", 0.85), seg=16)
            cyl(1.2, 0.5, (tx, ty, h + 3.8), mat("#5A4632", 0.8), seg=16)
            for k in range(3): box((0.9, 0.9, 0.7), (x + rr.uniform(-sx * 0.3, sx * 0.3), y + rr.uniform(-sy * 0.3, sy * 0.3), h + 0.6), mat("#C9C9C9", 0.4), "bottom", bevel=0.05)

def apt(x0, x1, y0, y1, h, tex):
    o = town.building(x0, x1, y0, y1, h, tex, flat=True); return o

def house(x, y, rot, tex, roof):
    e = empty("house", (x, y, 0)); e.rotation_euler = (0, 0, rot)
    w, d, h = 8.0, 7.0, 6.0
    box((w, d, h), (0, 0, 0), imat("f_" + tex, tex + ".png", tile=6.0), "bottom", e)
    rm = ROOF.get(roof) or tinted("roof_" + roof, "shingle.png", roof, tile=2.0)
    for side in (-1, 1): box((w + 0.6, d * 0.62, 0.25), (0, side * d * 0.25, h + d * 0.2), rm, "center", e, rot=(side * 0.6, 0, 0))
    box((0.8, 0.8, 2.5), (w * 0.3, 1.0, h + 0.5), mat("#8E3B2E", 0.8), "bottom", e)       # chimney
    box((1.3, 0.15, 2.3), (0, -d / 2 - 0.05, 0), mat("#6B3E26", 0.6), "bottom", e)        # door
    box((w + 0.2, 0.3, 0.15), (0, -d / 2 - 0.1, 2.9), mat("#F4F1EA"), "bottom", e)

ROOF = {}

# ------------------------------------------------------------------ the crowd
_CLOTH = {}
def cloth(col):
    """soft clothing: darker towards the hem, stretched-noise folds as a gentle bump"""
    if col in _CLOTH: return _CLOTH[col]
    m = bpy.data.materials.new("cloth_" + col); m.use_nodes = True; nt, N, L = _nt(m); b = N["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.85
    try: b.inputs["Sheen Weight"].default_value = 0.4
    except KeyError: pass
    tc = N.new("ShaderNodeTexCoord"); sep = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Generated"], sep.inputs[0])
    rp = N.new("ShaderNodeValToRGB"); c0 = lin(col); rp.color_ramp.elements[0].color = tuple(v * 0.62 for v in c0[:3]) + (1,)
    rp.color_ramp.elements[1].position = 0.7; rp.color_ramp.elements[1].color = c0
    L.new(sep.outputs["Z"], rp.inputs["Fac"]); L.new(rp.outputs["Color"], b.inputs["Base Color"])
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 6.0; nz.inputs["Detail"].default_value = 3
    mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.0, 1.0, 0.25); L.new(tc.outputs["Object"], mp.inputs["Vector"]); L.new(mp.outputs[0], nz.inputs["Vector"])
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.35; bp.inputs["Distance"].default_value = 0.03
    L.new(nz.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"])
    _CLOTH[col] = m; return m

def dress(pr, style, hair, shirt, pants, old=False, rnd=R, far=False, necklace=None, glasses=None):
    mh = mat(hair, 0.75)
    H = pr.head
    if style == "curly":
        box((0.54, 0.5, 0.1), (0, 0.01, 0.4), mh, "bottom", H, bevel=0.04)
        for i in range(12 if not far else 6):
            sph((0.17, 0.17, 0.15), (rnd.uniform(-0.22, 0.22), rnd.uniform(-0.16, 0.2), rnd.uniform(0.44, 0.54)), mh, H)
        for side in (-1, 1): sph((0.14, 0.2, 0.22), (side * 0.27, 0.08, 0.3), mh, H)
    elif style == "bun":
        box((0.54, 0.5, 0.12), (0, 0.01, 0.41), mh, "bottom", H, bevel=0.05)
        box((0.56, 0.18, 0.34), (0, 0.17, 0.12), mh, "bottom", H, bevel=0.05)
        sph((0.26, 0.24, 0.24), (0, 0.16, 0.6), mh, H)
    if far: return
    for part in pr.arms + [pr.torso]: part.material_slots[0].material = cloth(shirt)
    for part in pr.legs: part.material_slots[0].material = cloth(pants)
    if glasses if glasses is not None else (old or rnd.random() < 0.12):     # glasses: two frames and a bridge
        fm = mat("#2B2B2B", 0.3)
        for side in (-1, 1): box((0.15, 0.02, 0.12), (side * 0.105, -0.245, 0.25), fm, "center", H, bevel=0.015)
        for side in (-1, 1): box((0.11, 0.025, 0.08), (side * 0.105, -0.25, 0.25), mat("#DDEEFF", 0.05), "center", H)
        box((0.06, 0.02, 0.02), (0, -0.245, 0.27), fm, "center", H)
    if necklace if necklace is not None else (old and style in ("bun", "curly", "long")):   # a pearl necklace for the older women
        pm = mat("#F4EFE6", 0.2)
        for i in range(9):
            t = (i - 4) / 4.0
            sph((0.045, 0.045, 0.045), (t * 0.2, -0.19, 0.58 - 0.07 * (1 - t * t)), pm, pr.torso)

EXTRA_SHIRTS = CLOTH + ["#FFFFFF", "#F1FAEE", "#264653", "#E76F51", "#B5179E", "#4CC9F0", "#80B918", "#FFD166"]
def extras(W, n=540, seed=5):
    rnd = random.Random(seed); out = []
    kp = Vector((0, 29.2))
    tries = 0
    while len(out) < n and tries < 6000:
        tries += 1
        a = rnd.uniform(-1.45, 1.45); r = rnd.uniform(10.8, 22.0)            # an arc wrapped round the keeper
        x = math.sin(a) * r; y = 29.2 - math.cos(a) * r
        if abs(x) < 3.0 and y < 26: continue                  # the run-up lane, spot to keeper
        if abs(x) < 7.0 and y > 19.0: continue                # the box in front of the goal stays clear
        if y > 26.5: continue
        if (x - PICK[0]) ** 2 + (y - PICK[1]) ** 2 < 2.6 ** 2: continue
        if x < -16.5 and 5 < y < 28: continue                   # the market
        if x > 17.5: continue                                   # town hall steps
        if PICK[0] - 2.4 < x < PICK[0] + 2.0 and PICK[1] + 0.7 < y < PICK[1] + 5.5: continue   # sight line onto the picked family
        if any((Vector((x, y)) - p).length < 0.85 for p in out): continue
        if any((Vector((x, y)) - Vector(c.root.location[:2])).length < 0.95 for c in W["crowd"]): continue
        out.append(Vector((x, y)))
    people = []
    for i, p in enumerate(out):
        face = math.atan2(0 - p.x, -(29 - p.y)) + rnd.uniform(-0.25, 0.25)
        n0 = len(town.ACTORS)
        far = (p - Vector((0, 10))).length > 16
        hair = rnd.choice(HAIRS + ["#9E9E9E", "#E0E0E0", "#9E9E9E"]); style = rnd.choice(["short", "long", "cap", "messy", "pigtails", "curly", "curly", "bun", "bun", "cap"])
        shirt = rnd.choice(EXTRA_SHIRTS); pants = rnd.choice(["#1D3557", "#3A3A3A", "#5C4033", "#2F4858", "#6C757D", "#A68A64", "#264653"])
        pr = Person("ex", (p.x, p.y, 0), face, shirt=shirt, pants=pants, skin=rnd.choice(SKINS), hair=hair,
                    style=style if style in ("short", "long", "cap", "messy", "pigtails") else "none",
                    simple=far, scale=(0.74 if rnd.random() < 0.15 else rnd.uniform(0.94, 1.07)), kid=False)
        del town.ACTORS[n0:]
        dress(pr, style, hair, shirt, pants, old=hair in ("#9E9E9E", "#E0E0E0"), rnd=rnd, far=far)
        # a few poses: hands up, hand on head, arms crossed, looking at a neighbour
        q = rnd.random()
        if q < 0.12:
            for a_ in pr.arms: a_.rotation_euler = (math.pi * 0.95, 0, 0)
        elif q < 0.2:
            pr.arms[1].rotation_euler = (math.pi * 0.8, 0, 0.3)
        elif q < 0.32:
            for s_, a_ in zip((-1, 1), pr.arms): a_.rotation_euler = (1.2, 0, s_ * 0.6)
        pr.head.rotation_euler = (0, 0, rnd.uniform(-0.4, 0.4))
        people.append(pr)
    return people

# ------------------------------------------------------------------ the family, dressed for close-ups
def dress_family(W):
    GD, TH = W["grandad"], W["theo"]
    hm = town._M.get(("#ECECEC", 0.7, 0.0))
    for c in list(GD.head.children):        # take off the bald rim (keep the moustache)
        if c.material_slots and c.material_slots[0].material is hm and c.location.y > -0.2: c.hide_render = True; c.hide_viewport = True
    dress(GD, "curly", "#D9D9D9", "#7A5A3A", "#6C757D", old=True, rnd=random.Random(2), necklace=False, glasses=True)
    # cardigan: shirt showing down the front, three buttons
    box((0.18, 0.02, 0.62), (0, -0.185, 0.04), cloth("#F1ECE0"), "bottom", GD.torso, name="gd_shirt")
    for k in range(3): sph((0.035, 0.02, 0.035), (0.11, -0.19, 0.16 + k * 0.16), mat("#3A2A1A", 0.4), GD.torso)
    for c in (W["theo"], W["sister"], W["mum"], W["man"], W["painter"], W["kid_a"], W["kid_b"]):
        sh = c.torso.material_slots[0].material; pa = c.legs[0].material_slots[0].material
        col = lambda m: "#%02X%02X%02X" % tuple(int(255 * (v ** (1 / 2.2))) for v in m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value[:3])
        cs, cp = cloth(col(sh)), cloth(col(pa))
        for part in c.arms + [c.torso]: part.material_slots[0].material = cs
        for part in c.legs: part.material_slots[0].material = cp
    # Theo: a slightly bigger head, bigger eyes, heavier brows
    TH.head.scale = (1.15, 1.15, 1.15); town.reg_fix(TH.head)
    TH.eye_mul = 1.3
    for e in TH.eye_l: e.scale = tuple(v * 1.3 for v in e.scale); town.reg_fix(e)
    for b in TH.brw: b.scale = (1.25, 1.6, 2.2); town.reg_fix(b)

# ------------------------------------------------------------------ the statue + crater
def _desc(o):
    for c in o.children:
        yield c; yield from _desc(c)

CHIP = None
def sculpt_keeper(K_):
    global CHIP
    CHIP = bpy.data.textures.new("chip", "VORONOI"); CHIP.noise_scale = 0.09; CHIP.distance_metric = "DISTANCE"
    CHIP.color_mode = "INTENSITY"
    """soft, carved forms: own mesh copies, big bevel + subdivision, smooth shading; heavy brow, chunky jaw, knuckled fists"""
    st = bpy.data.materials["stone"]; stg = bpy.data.materials.get("stoneg") or st
    # carved features first (they get the same rounding)
    for b in K_.brw: b.scale = (0.001, 0.001, 0.001); town.reg_fix(b)
    for c in list(K_.head.children):          # no hair: a smooth carved skull
        if c.name == "keeper_hair" or c.name.startswith("b"): c.hide_render = True; c.hide_viewport = True
    for side in (-1, 1):   # a frowning brow ridge: two slabs angled down towards the nose
        box((0.27, 0.12, 0.09), (side * 0.12, -0.215, 0.355), st, "center", K_.head, rot=(0, side * 0.32, 0), name="keeper_brow")
    box((0.46, 0.16, 0.16), (0, -0.19, 0.03), st, "center", K_.head, name="keeper_jaw")         # chunky jaw
    box((0.12, 0.1, 0.13), (0, -0.25, 0.19), st, "center", K_.head, name="keeper_nose")
    em = mat("#E8E2D2", 0.35, 0.25)                 # pale carved eyes with a dark pupil: they read from across the square
    for e in K_.eye_l:
        e.location.y = -0.21; e.scale = (0.095, 0.05, 0.085); town.reg_fix(e); e.material_slots[0].material = em
        sph((0.45, 0.5, 0.5), (0, -0.55, 0), mat("#141210", 0.4), e, name="keeper_pupil")
    groove = mat("#141210", 0.95)
    for h in K_.hands:
        h.scale = (1.75, 1.75, 1.75)          # the gloves are the hero: bigger than its head
        for i in range(4):   # four fingers with dark grooves between them, knuckles on top
            fx = -0.15 + i * 0.1
            box((0.085, 0.09, 0.2), (fx, -0.17, -0.3), stg, "center", h, name="keeper_finger")
            sph((0.1, 0.1, 0.09), (fx, -0.2, -0.2), stg, h, name="keeper_knuckle")
            if i < 3: box((0.02, 0.07, 0.17), (fx + 0.05, -0.17, -0.3), groove, "center", h, name="keeper_groove")
        sph((0.13, 0.12, 0.12), (0.17, -0.12, -0.1), stg, h, name="keeper_thumb")
        box((0.5, 0.5, 0.08), (0, 0, -0.03), stg, "center", h, name="keeper_cuff")   # glove cuff
    for a_ in K_.arms: a_.scale = (1.3, 1.3, 1.0); town.reg_fix(a_)
    for l_ in K_.legs: l_.scale = (1.25, 1.2, 1.0); town.reg_fix(l_)
    K_.torso.scale = (1.22, 1.35, 1.0)
    for o in [K_.root] + list(_desc(K_.root)):
        if o.type != "MESH" or not o.data.polygons: continue
        if o.material_slots and o.material_slots[0].material and o.material_slots[0].material.name not in ("stone", "stoneg") and not o.name.startswith("keeper_eye"):
            if not o.name.startswith("keeper_mouth"): continue
        o.data = o.data.copy()
        for p in o.data.polygons: p.use_smooth = True
        for md in list(o.modifiers): o.modifiers.remove(md)
        dims = [max(v.co[i] for v in o.data.vertices) - min(v.co[i] for v in o.data.vertices) for i in range(3)]
        bw = max(0.01, min(dims) * (0.14 if (o.parent is K_.head or o is K_.head) else 0.3))
        md = o.modifiers.new("bv", "BEVEL"); md.width = bw; md.segments = 2; md.limit_method = "NONE"
        ss = o.modifiers.new("ss", "SUBSURF"); ss.levels = 2; ss.render_levels = 2
        if not o.name.startswith(("keeper_eye", "keeper_mouth", "keeper_groove")):   # chipped, carved surface
            dp = o.modifiers.new("chip", "DISPLACE"); dp.texture = CHIP; dp.texture_coords = "LOCAL"; dp.strength = 0.022; dp.mid_level = 0.6
    # a menacing lean
    K_.torso.rotation_euler = (0.12, 0, 0); town.reg_fix(K_.torso)
    K_.head.rotation_euler = (0.1, 0, 0); town.reg_fix(K_.head)

def statue(W):
    for n in ("stone", "stoneg"):
        m = bpy.data.materials.get(n)
        if m: stone_statue_nodes(m, 1.0)
    K_ = W["keeper"]
    # sink it: it rises out of the ground
    K_.root.location.z = KZ; K_.root.scale = (KS, KS, KS); town.reg_fix(K_.root)
    for o in bpy.data.objects:
        if o.name.startswith("kp_num"): o.hide_render = True
    sculpt_keeper(K_)
    cx, cy = 0.0, 29.2
    hole = mat("#1C1814", 0.95)
    cyl(3.4 * KF, 0.02, (cx, cy, 0.03), hole, seg=48)
    # broken slabs tipped up around the rim
    SLAB = mat("#A8A196", 0.88); noise_bump(SLAB, 18, 0.4, 0.05)
    rr = random.Random(4)
    for k in range(26):
        a = k / 26 * 2 * math.pi + rr.uniform(-0.06, 0.06); r = rr.uniform(3.3, 3.9) * KF
        x, y = cx + math.cos(a) * r, cy + math.sin(a) * r * 0.85
        if y > 30.6 and abs(x) < 8.3: continue               # inside the goal: the net is there
        tilt = rr.uniform(0.35, 0.95)
        o = box((rr.uniform(1.0, 1.6) * KF, rr.uniform(0.8, 1.2) * KF, 0.32), (x, y, rr.uniform(0.0, 0.35)), SLAB, "center", bevel=0.03)
        o.rotation_euler = (0, -tilt, a + rr.uniform(-0.25, 0.25))
    # rubble
    rk = mat("#8E8A82", 0.9); rk2 = mat("#B4AC9C", 0.85)
    for k in range(70):
        a = rr.uniform(0, 2 * math.pi); r = rr.uniform(3.0, 4.8) * KF
        x, y = cx + math.cos(a) * r, cy + math.sin(a) * r * 0.8
        if y > 31.5 and abs(x) < 8.3: continue
        s = rr.uniform(0.12, 0.55) * KF * (1.0 if r < 4.6 * KF else 0.6)
        obj(rock_mesh(k % 9), rk if k % 3 else rk2, (x, y, s * 0.3), (rr.random(), rr.random(), rr.random()), (s, s * rr.uniform(0.7, 1.2), s * 0.7))
    # radial cracks in the paving
    cm = uvmat("cracks", "cracks.png", alpha=True, rough=0.9)
    plane(16 * KF, 16 * KF, (cx, cy - 0.4, 0.05), cm)

# ------------------------------------------------------------------ the whole pass
def enhance(W):
    global LEAF
    LEAF = [mat("#4E9A3A", 0.85), mat("#3E8A34", 0.85), mat("#6AAF45", 0.85), mat("#2F6B3A", 0.85)]
    for m in LEAF: noise_bump(m, 8, 0.35, 0.1)
    # textures: 6 m facade tiles, new paving
    pv = bpy.data.materials["paving"]
    t = [n for n in pv.node_tree.nodes if n.type == "TEX_IMAGE"][0]; t.image = bpy.data.images.load(TEX + "paving2.png")
    [n for n in pv.node_tree.nodes if n.type == "MAPPING"][0].inputs["Scale"].default_value = (1 / 8, 1 / 8, 1 / 8)
    noise_bump(pv, 30, 0.08)
    # roofs -> tinted shingles
    for col in ["#C0504D", "#B5523B", "#3D5A80", "#8E3B46", "#5B8E7D"]:
        old = town._M.get((col, 0.7, 0.0))
        new = tinted("roof_" + col, "shingle.png", col, tile=2.0); ROOF[col] = new
        if old:
            for o in bpy.data.objects:
                for s in o.material_slots:
                    if s.material == old: s.material = new
    # grass
    g = grass_mat()
    for o in bpy.data.objects:
        for s in o.material_slots:
            if s.material and s.material.name.startswith("m_#7CC35A") or (s.material and s.material.name.startswith("m_#8FD16B")): s.material = g
    # subtle cloth/paint texture on every flat colour
    for m in list(town._M.values()):
        if m.name.startswith("m_") and (m.name.endswith("_0.0") or m.name.endswith("_0")): noise_bump(m, 55, 0.06, 0.01)
    # ---- more town: apartment blocks behind and around the square
    apt(-44, -31, 30, 44, 18, "fac_brick"); apt(31, 44, 30, 44, 20, "fac_sand")
    apt(-30, -14, 46, 60, 24, "fac_lilac"); apt(-12, 6, 47, 62, 28, "fac_cream"); apt(8, 24, 46, 60, 22, "fac_peach")
    apt(26, 42, 47, 61, 17, "fac_mint"); apt(-48, -32, 47, 61, 15, "fac_blue")
    apt(-56, -46, 8, 26, 14, "fac_sand"); apt(46, 58, 6, 24, 16, "fac_brick"); apt(46, 58, -30, -16, 12, "fac_pink")
    apt(-58, -46, -30, -12, 12, "fac_cream")
    for (x, y, r_, t_, rf) in [(-20, -34, 0, "fac_mint", "#3D5A80"), (26, -36, 0, "fac_pink", "#8E3B46"), (-40, -38, 0, "fac_peach", "#B5523B"),
                               (38, -38, 0, "fac_cream", "#5B8E7D"), (-2, -50, 0, "fac_blue", "#C0504D")]:
        house(x, y, r_, t_, rf)
    for m in bpy.data.materials:
        if m.name.startswith("f_"):
            mp = [n for n in m.node_tree.nodes if n.type == "MAPPING"][0]; mp.inputs["Scale"].default_value = (1 / 6, 1 / 6, 1 / 6)
    bpy.context.view_layer.update()
    dress_buildings()
    # roads ring + kerbs + verges
    asphalt = mat("#4B4F57", 0.9); kerb = mat("#CFCAC0", 0.8); line = mat("#F2F2F2", 0.6); verge = g
    noise_bump(asphalt, 20, 0.15)
    box((110, 7, 0.03), (0, -24.5, 0), asphalt, "bottom")
    for k in range(18): box((2.5, 0.18, 0.01), (-51 + k * 6, -24.5, 0.03), line, "bottom")
    for yy in (-20.9, -28.1): box((110, 0.25, 0.18), (0, yy, 0), kerb, "bottom")
    box((7, 75, 0.03), (-41, 13, 0), asphalt, "bottom"); box((7, 75, 0.03), (41.5, 13, 0), asphalt, "bottom")
    box((110, 2.4, 0.12), (0, -30.5, 0), mat("#D9D3C6", 0.85), "bottom")        # far pavement
    # trees: square edges, verges, between buildings, out on the hills
    for (x, y) in [(-28, -16), (-22, -16), (22, -16), (28, -16), (-30, 24), (30, 22), (-12, 28), (12, 27), (-16, -18), (16, -18), (-6, -18), (6, -18)]:
        tree2(x, y, R.uniform(0.85, 1.1), kind=R.randint(0, 1))
    for k in range(70):
        x = R.uniform(-110, 110); y = R.uniform(-60, 120)
        if -60 < x < 60 and -32 < y < 64: continue
        if (abs(abs(x) - 80) < 26 and (abs(y) < 22 or abs(y + 80) < 18 or abs(y - 50) < 12 or abs(y - 90) < 18)): continue
        tree2(x, y, R.uniform(0.9, 1.4))
    for k in range(26):
        x = R.uniform(-60, 60); y = R.uniform(62, 80); tree2(x, y, R.uniform(0.9, 1.3))
    # lamps, benches, planters, bins around the square
    for (x, y, r_) in [(-26, -14, 0), (-10, -16, 0), (10, -16, 0), (26, -14, 0), (-28, 6, -1.57), (28, 8, 1.57)]: lamp2(x, y, r_)
    for (x, y, r_) in [(-24, -18, 0), (24, -18, 0), (-20, 26, 3.14), (-2, -18, 0)]: bench(x, y, r_)
    for (x, y) in [(-12, -12), (12, -12), (-26, 26), (24, -6)]: planter(x, y)
    for (x, y) in [(-8, -18.5), (8, -18.5), (-30, 14)]: bin_(x, y)
    # parked cars
    cols = ["#E63946", "#F4C430", "#2A9D8F", "#FFFFFF", "#3D5A80", "#F28482", "#6C757D", "#264653"]
    for k in range(9): car2(-44 + k * 9.5 + R.uniform(-1, 1), -26.6, 0.0 if k % 2 else math.pi, cols[k % len(cols)])
    for k in range(5): car2(-43.2, -6 + k * 9, math.pi / 2, cols[(k + 3) % len(cols)])
    # market on the west side of the square
    k = 0
    for row in range(2):
        for i in range(4):
            stall(-22.8 + row * 4.4, 8.5 + i * 5.4, math.pi / 2 if row == 0 else -math.pi / 2, k); k += 1
    statue(W)
    dress_family(W)
    W["ring"].material_slots[0].material = mat("#D9CCB2", 0.8)      # the plaza ring: a paler stone, not a white disc
    W["extras"] = extras(W)
    return W

# ------------------------------------------------------------------ render settings for the look
def setup_look(scale=1.0, samples=16, dof=True):
    sc = bpy.context.scene; r = sc.render
    r.engine = "BLENDER_EEVEE"; r.resolution_x = int(1080 * scale); r.resolution_y = int(1920 * scale); r.resolution_percentage = 100
    r.image_settings.file_format = "JPEG"; r.image_settings.quality = 93; r.film_transparent = False
    ee = sc.eevee
    ee.taa_render_samples = samples
    ee.use_gtao = True; ee.gtao_distance = 2.5; ee.gtao_factor = 1.3; ee.use_gtao_bent_normals = True
    ee.use_soft_shadows = True; ee.shadow_cascade_size = "2048"; ee.shadow_cube_size = "1024"; ee.use_shadow_high_bitdepth = True
    ee.use_bloom = True; ee.bloom_threshold = 0.9; ee.bloom_intensity = 0.04; ee.bloom_radius = 5.0
    ee.use_ssr = False
    for o in list(bpy.data.objects):
        if o.name in ("Cube", "Light", "Camera"): bpy.data.objects.remove(o)
    sun_o = bpy.data.objects["sun"]; sun = sun_o.data
    sun.energy = 4.2; sun.angle = math.radians(3.0); sun.color = (1.0, 0.9, 0.76)
    sun.shadow_cascade_count = 4; sun.shadow_cascade_max_distance = 110; sun.shadow_cascade_exponent = 0.8
    sun.use_contact_shadow = True; sun.contact_shadow_distance = 0.4
    sun_o.rotation_euler = (math.radians(52), 0, math.radians(-38))     # ~38 deg sun from the front-left: long shadows
    # Nishita sky
    w = sc.world; nt = w.node_tree; N = nt.nodes
    bg = N["Background"]
    # toy sky: deep blue overhead, pale warm haze at the horizon (view-direction gradient)
    tc = N.new("ShaderNodeTexCoord"); sep = N.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    ramp = N.new("ShaderNodeValToRGB"); el = ramp.color_ramp.elements
    el[0].position = 0.0; el[0].color = lin("#E8EEF0"); el[1].position = 0.55; el[1].color = lin("#3F8EE0")
    e2 = el.new(0.12); e2.color = lin("#BFDDF3")
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"]); nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 0.8
    sc.view_settings.view_transform = "AgX"
    for lk in ("AgX - Punchy", "AgX - Medium High Contrast", "None"):
        try: sc.view_settings.look = lk; break
        except Exception: pass
    sc.view_settings.exposure = 0.15
    print("LOOK", sc.view_settings.view_transform, sc.view_settings.look)
    cam = sc.camera.data; cam.dof.use_dof = dof
