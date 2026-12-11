"""The thumbnail scene: the hero (hero.py) + face, eyes, hair, kit, the night stadium, the lights, the camera.
blender -b -P scene.py -- <round.json> <out_prefix> <views: thumb,face,side,hands,...>
round.json holds the settings for one round (shapes, sculpt brushes, pose, lights, camera)."""
import bpy, sys, os, json, math, time, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import hero

T0 = time.time()
argv = sys.argv[sys.argv.index("--") + 1:]
CFG = json.load(open(argv[0])); OUT = argv[1]; VIEWS = argv[2].split(",")
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def lin(c):  # sRGB 0..255 or 0..1 -> linear
    c = [x / 255.0 if max(c) > 1.0 else x for x in c]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1.0,)


def conv(a):
    a = np.asarray(a, dtype=np.float64); return np.stack([a[..., 0], -a[..., 2], a[..., 1]], -1)


# ───────────────────────── hero ─────────────────────────
W = dict(hero.SHAPES); W.update(CFG.get("shapes", {}))
H = hero.build(weights=W, brushes=[tuple(b) for b in CFG.get("sculpt", [])], posep=CFG.get("pose", {}))
arm = H["arm"]
# the chest skin under the shirt never shows: take it out so nothing pokes through the cloth
import bmesh as _b0
_sk = H["skin"]; _bm = _b0.new(); _bm.from_mesh(_sk.data)
_pl = _bm.verts.layers.int["part"]; _ol = _bm.verts.layers.int["orig"]; _rr = H["skin_rest"]
_del = [v for v in _bm.verts if hero.PARTS[v[_pl]] == "skin.torso" and _rr[v[_ol]][1] < CFG.get("torso_cut", 1.43)]
_b0.ops.delete(_bm, geom=_del, context="VERTS"); _bm.to_mesh(_sk.data); _bm.free(); print("torso verts cut", len(_del))
print("BUILT", round(time.time() - T0, 1), "s", H["fit"])


def eval_with(obj, attr="orig"):
    dg = bpy.context.evaluated_depsgraph_get(); e = obj.evaluated_get(dg); me = e.to_mesh()
    v = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get("co", v); v = v.reshape(-1, 3)
    M = np.array(obj.matrix_world); v = v @ M[:3, :3].T + M[:3, 3]
    o = np.zeros(len(me.vertices), dtype=np.int32); me.attributes[attr].data.foreach_get("value", o)
    e.to_mesh_clear(); return v, o


# glTF rest (head) -> posed world: a least-squares affine map fitted on the head's own vertices
rest = H["skin_rest"]; parts = hero.PARTS
sv, so = eval_with(H["skin"])
head_ids = so[np.isin(np.arange(len(so)), np.arange(len(so)))]
pt_all = None
import bmesh
partattr = np.zeros(len(H["skin"].data.vertices), dtype=np.int32); H["skin"].data.attributes["part"].data.foreach_get("value", partattr)
hm = (partattr == parts.index("skin.head")) & (rest[so][:, 1] > 1.69) & (np.abs(rest[so][:, 0]) < 0.065)
Xr = np.c_[rest[so[hm]], np.ones(hm.sum())]; A, *_ = np.linalg.lstsq(Xr, sv[hm], rcond=None)
print("head map residual mm", round(float(np.abs(Xr @ A - sv[hm]).max() * 1000), 2))
def to_world(p): p = np.atleast_2d(p); return np.c_[p, np.ones(len(p))] @ A
L3 = A[:3, :3].T   # columns = images of glTF x, y, z
scale = np.linalg.norm(L3[:, 0])

# ───────────────────────── materials ─────────────────────────
def mat(name, color, rough=0.5, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color; b.inputs["Roughness"].default_value = rough
    for k, v in kw.items(): b.inputs[k].default_value = v
    return m, b


def setmat(obj, m):
    obj.data.materials.clear(); obj.data.materials.append(m)


K = CFG.get("kit", {})
SKY = lin(K.get("shirt", (108, 171, 221)))
# skin: keep the body's own texture, add subsurface and a little warmth
for o in (H["skin"],):
    old = o.data.materials[0]; img = None
    for n in old.node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image and img is None: img = n.image
    m, b = mat("SkinNew", (0.6, 0.4, 0.3, 1), 0.48)
    nt = m.node_tree
    if img:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = img
        hs = nt.nodes.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = CFG.get("skin_sat", 0.9)
        hs.inputs["Value"].default_value = CFG.get("skin_val", 1.05)
        ev_ = nt.nodes.new("ShaderNodeMix"); ev_.data_type = "RGBA"; ev_.inputs[0].default_value = CFG.get("skin_even", 0.35)
        ev_.inputs[7].default_value = lin(CFG.get("skin_tone", (226, 170, 145)))
        nt.links.new(t.outputs[0], ev_.inputs[6]); nt.links.new(ev_.outputs[2], hs.inputs["Color"]); nt.links.new(hs.outputs[0], b.inputs["Base Color"])
    b.inputs["Subsurface Weight"].default_value = 0.2; b.inputs["Subsurface Radius"].default_value = (1.0, 0.35, 0.2)
    b.inputs["Subsurface Scale"].default_value = 0.012; b.inputs["Specular IOR Level"].default_value = 0.45
    setmat(o, m)

# shirt: sky blue, a soft knit, the number 9 projected on the chest
m, b = mat("Shirt", SKY, 0.62, **{"Sheen Weight": 0.25})
nt = m.node_tree; N = nt.nodes; Lk = nt.links.new
tc = N.new("ShaderNodeTexCoord")
num_empty = bpy.data.objects.new("NumProj", None); sc.collection.objects.link(num_empty)
num_img_path = os.path.join(hero.REC, "num9.png")
if not os.path.exists(num_img_path):
    from subprocess import run
    run(["python3", os.path.join(HERE, "number.py"), num_img_path], check=True)
nimg = bpy.data.images.load(num_img_path)
tc.object = num_empty
sep = N.new("ShaderNodeSeparateXYZ"); Lk(tc.outputs["Object"], sep.inputs[0])
NS = K.get("num_size", 0.20)
u = N.new("ShaderNodeMath"); u.operation = "MULTIPLY_ADD"; u.inputs[1].default_value = 1 / NS; u.inputs[2].default_value = 0.5; Lk(sep.outputs[0], u.inputs[0])
v = N.new("ShaderNodeMath"); v.operation = "MULTIPLY_ADD"; v.inputs[1].default_value = 1 / NS; v.inputs[2].default_value = 0.5; Lk(sep.outputs[2], v.inputs[0])
cmb = N.new("ShaderNodeCombineXYZ"); Lk(u.outputs[0], cmb.inputs[0]); Lk(v.outputs[0], cmb.inputs[1])
ti = N.new("ShaderNodeTexImage"); ti.image = nimg; ti.extension = "CLIP"; Lk(cmb.outputs[0], ti.inputs[0])
front = N.new("ShaderNodeMath"); front.operation = "LESS_THAN"; front.inputs[1].default_value = 0.0; Lk(sep.outputs[1], front.inputs[0])
al = N.new("ShaderNodeMath"); al.operation = "MULTIPLY"; Lk(ti.outputs["Alpha"], al.inputs[0]); Lk(front.outputs[0], al.inputs[1])
# knit: fine noise on colour and bump
nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 900; nz.inputs["Detail"].default_value = 2
mixk = N.new("ShaderNodeMix"); mixk.data_type = "RGBA"; mixk.blend_type = "MULTIPLY"; mixk.inputs[0].default_value = 0.08
mixk.inputs[6].default_value = SKY; Lk(nz.outputs["Fac"], mixk.inputs[7])
mixn = N.new("ShaderNodeMix"); mixn.data_type = "RGBA"; Lk(al.outputs[0], mixn.inputs[0]); Lk(mixk.outputs[2], mixn.inputs[6]); Lk(ti.outputs["Color"], mixn.inputs[7])
Lk(mixn.outputs[2], b.inputs["Base Color"])
bm_ = N.new("ShaderNodeBump"); bm_.inputs["Strength"].default_value = 0.15; bm_.inputs["Distance"].default_value = 0.0005; Lk(nz.outputs["Fac"], bm_.inputs["Height"]); Lk(bm_.outputs[0], b.inputs["Normal"])
sh = H["shirt"]; srest = REST_SHIRT = hero.REST["Body.tee"]
so_ = np.zeros(len(sh.data.vertices), dtype=np.int32); sh.data.attributes["orig"].data.foreach_get("value", so_)
import bmesh as _bm
bb = _bm.new(); bb.from_mesh(sh.data); bnd = {v.index for e_ in bb.edges if e_.is_boundary for v in e_.verts}; bb.free()
pr = srest[so_]; bidx = np.array(sorted(bnd))
neck_b = bidx[pr[bidx][:, 1] > 1.45]; cuff_b = bidx[(np.abs(pr[bidx][:, 0]) > 0.17) & (pr[bidx][:, 1] > 1.1)]
trim = np.zeros(len(pr), dtype=np.float32)
for grp, wd in ((neck_b, K.get("collar_w", 0.016)), (cuff_b, K.get("cuff_w", 0.018))):
    if len(grp):
        dd = np.min(np.linalg.norm(pr[:, None, :] - pr[grp][None, :, :], axis=2), axis=1); trim = np.maximum(trim, (dd < wd).astype(np.float32))
ta = sh.data.attributes.new("trim", "FLOAT", "POINT"); ta.data.foreach_set("value", trim)
atn = N.new("ShaderNodeAttribute"); atn.attribute_name = "trim"
mixt = N.new("ShaderNodeMix"); mixt.data_type = "RGBA"; Lk(atn.outputs["Fac"], mixt.inputs[0]); Lk(mixn.outputs[2], mixt.inputs[6])
mixt.inputs[7].default_value = lin(K.get("trim", (28, 44, 80))); Lk(mixt.outputs[2], b.inputs["Base Color"])
print("trim verts", int(trim.sum()), "neck", len(neck_b), "cuffs", len(cuff_b))
setmat(H["shirt"], m)
H["shirt"].data.polygons.foreach_set("use_smooth", [True] * len(H["shirt"].data.polygons))
# place the number on the chest (posed world): x = body middle, height = chest
shv, _ = eval_with(H["shirt"])
chest_h = float(to_world([0, K.get("num_y", 1.33), 0])[0][2])
num_empty.location = (float(np.median(shv[:, 0])), float(np.median(shv[:, 1])), chest_h)
num_empty.rotation_euler = (0, 0, math.radians(K.get("num_turn", 0)))
sm, _ = mat("Shorts", lin(K.get("shorts", (240, 242, 245))), 0.65); setmat(H["shorts"], sm)
km, _ = mat("Socks", SKY, 0.7); setmat(H["socks"], km)
bt, _ = mat("Boots", lin((25, 25, 28)), 0.35); setmat(H["boots"], bt)
for o in (H["shorts"], H["socks"], H["boots"]):
    o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))

# brows: his own alpha, tinted dark blond
for mm in H["brows"].data.materials:
    for n in mm.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            lnk = [l for l in mm.node_tree.links if l.to_socket == n.inputs["Base Color"]]
            for l in lnk: mm.node_tree.links.remove(l)
            n.inputs["Base Color"].default_value = lin(CFG.get("brow_col", (120, 90, 55)))

# eyes: split per side, a procedural iris on each, aimed by an empty riding the head
er = H["eyes_rest"]
eo = H["eyes"]; eorig = np.zeros(len(eo.data.vertices), dtype=np.int32); eo.data.attributes["orig"].data.foreach_get("value", eorig)
for side, sg in (("L", 1), ("R", -1)):
    sel = (er[eorig][:, 0] * sg) > 0
    cen = er[eorig][sel].mean(0)
    front_pt = er[eorig][sel][np.argmax(er[eorig][sel][:, 2])]
    e = bpy.data.objects.new("Eye" + side, None); sc.collection.objects.link(e)
    zax = Vector(L3[:, 2] / scale); yax = Vector(L3[:, 1] / scale); xax = yax.cross(zax).normalized(); yax = zax.cross(xax)
    Mx = Matrix((xax, yax, zax)).transposed().to_4x4(); Mx.translation = Vector(to_world(cen)[0])
    e.matrix_world = Mx
    rad = float(np.linalg.norm(front_pt - cen))
    m = bpy.data.materials.new("Eye" + side); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; Lk = nt.links.new
    b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.08; b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.02
    tc = N.new("ShaderNodeTexCoord"); tc.object = e
    sp = N.new("ShaderNodeSeparateXYZ"); Lk(tc.outputs["Object"], sp.inputs[0])
    vl = N.new("ShaderNodeVectorMath"); vl.operation = "LENGTH"
    c2 = N.new("ShaderNodeCombineXYZ"); Lk(sp.outputs[0], c2.inputs[0]); Lk(sp.outputs[1], c2.inputs[1]); Lk(c2.outputs[0], vl.inputs[0])
    r_n = N.new("ShaderNodeMath"); r_n.operation = "DIVIDE"; Lk(vl.outputs["Value"], r_n.inputs[0]); r_n.inputs[1].default_value = rad * scale
    ramp = N.new("ShaderNodeValToRGB"); Lk(r_n.outputs[0], ramp.inputs[0])
    iris = lin(CFG.get("iris", (95, 125, 150))); irisd = lin(CFG.get("iris_dark", (45, 65, 85)))
    E = ramp.color_ramp.elements
    E[0].position = 0.0; E[0].color = (0.005, 0.005, 0.005, 1)
    E[1].position = 0.17; E[1].color = (0.005, 0.005, 0.005, 1)
    for p_, c_ in ((0.20, irisd), (0.30, iris), (0.42, iris), (0.47, irisd), (0.50, lin((60, 55, 55))), (0.56, lin((200, 190, 180))), (1.0, lin((215, 205, 195)))):
        el = E.new(p_); el.color = c_
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 3000; nz.inputs["Distortion"].default_value = 2
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "OVERLAY"; mx.inputs[0].default_value = 0.35
    Lk(ramp.outputs[0], mx.inputs[6]); Lk(nz.outputs["Color"], mx.inputs[7])
    bk = N.new("ShaderNodeMath"); bk.operation = "LESS_THAN"; Lk(sp.outputs[2], bk.inputs[0]); bk.inputs[1].default_value = 0.0
    mb = N.new("ShaderNodeMix"); mb.data_type = "RGBA"; Lk(bk.outputs[0], mb.inputs[0]); Lk(mx.outputs[2], mb.inputs[6]); mb.inputs[7].default_value = lin((200, 190, 180))
    Lk(mb.outputs[2], b.inputs["Base Color"])
    eo.data.materials.append(m)
# assign per face by side (rest x of the face's verts)
eo_part = np.zeros(len(eo.data.vertices), dtype=np.int32); eo.data.attributes["orig"].data.foreach_get("value", eo_part)
for p in eo.data.polygons:
    xm = np.mean([er[eo_part[i]][0] for i in p.vertices]); p.material_index = 1 if xm > 0 else 2
    p.use_smooth = True
eo.data.materials[0] = eo.data.materials[1]

# ───────────────────────── hair ─────────────────────────
HC = CFG.get("hair", {})
rs = rest
skin_polys = H["skin_polys"]
tri = []
for p in skin_polys:
    for i in range(1, len(p) - 1): tri.append((p[0], p[i], p[i + 1]))
tri = np.array(tri)
bvh_rest = BVHTree.FromPolygons([Vector(x) for x in rs.tolist()], [tuple(t) for t in tri.tolist()])
C = np.array(HC.get("centre", [0.0, 1.715, 0.035]))


def is_scalp(p, inset=0.0):
    """Hairline by the angle round the head (0 = middle of the forehead, 180 = the nape)."""
    phi = abs(math.degrees(math.atan2(p[0], p[2] - C[2])))
    pts = HC.get("hairline2", [[0, 1.797], [30, 1.791], [48, 1.768], [62, 1.738], [72, 1.705], [82, 1.705], [92, 1.738], [118, 1.705], [150, 1.665], [180, 1.645]])
    y = np.interp(phi, [q[0] for q in pts], [q[1] for q in pts])
    if p[1] < y + inset: return False
    if abs(p[0]) > HC.get("ear_x", 0.071) and p[1] < HC.get("ear_top", 1.735) and 72 < phi < 120: return False
    return True


def surf(d, off):
    """Point on the scalp in direction d from the head centre, pushed out by off."""
    d = d / np.linalg.norm(d)
    o = C + d * 0.4
    hit = bvh_rest.ray_cast(Vector(o), Vector(-d))
    if hit[0] is None: return C + d * 0.09
    return np.array(hit[0]) + d * off


def slerp(a, b, t):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b)
    om = math.acos(max(-1, min(1, float(a @ b))))
    if om < 1e-4: return a
    return (math.sin((1 - t) * om) * a + math.sin(t * om) * b) / math.sin(om)


rng = np.random.default_rng(7)
scalp_tris = [t for t in tri if all(is_scalp(rs[i], HC.get("cap_inset", 0.004)) for i in t)]
st = np.array([t for t in tri if any(is_scalp(rs[i]) for i in t)])
areas = np.linalg.norm(np.cross(rs[st[:, 1]] - rs[st[:, 0]], rs[st[:, 2]] - rs[st[:, 0]]), axis=1) / 2
NSTR = HC.get("strands", 9000)
pick = rng.choice(len(st), NSTR * 2, p=areas / areas.sum())
ab = rng.random((NSTR * 2, 2)); flip = ab.sum(1) > 1; ab[flip] = 1 - ab[flip]
roots = rs[st[pick, 0]] + ab[:, :1] * (rs[st[pick, 1]] - rs[st[pick, 0]]) + ab[:, 1:] * (rs[st[pick, 2]] - rs[st[pick, 0]])
roots = np.array([r for r in roots if is_scalp(r)])[:NSTR]
bdir = np.array(HC.get("bun_dir", [0.0, 0.72, -0.69])); bdir /= np.linalg.norm(bdir)
BR = HC.get("bun_r", 0.034)
Sb = surf(bdir, 0.0); Tie = Sb + bdir * 0.006; Bc = Sb + bdir * (BR * 0.95)
KP = 22
strands = []
vol = HC.get("volume", 0.0035)
for r in roots:
    dr = r - C; ang = math.acos(max(-1, min(1, float(dr @ bdir / np.linalg.norm(dr)))))
    if ang < 0.12: continue
    jit = rng.normal(0, 1, 3) * 0.0012; ph = rng.random() * 6.28
    pts = []
    for k in range(KP):
        t = k / (KP - 1)
        d = slerp(dr, bdir, t)
        off = HC.get("lift", 0.0010) + vol * math.sin(math.pi * min(1, t * 1.1)) * min(1, t * 3) + 0.004 * t ** 3
        p = surf(d, off) + jit * math.sin(math.pi * t) + 0.0006 * math.sin(ph + t * 9) * np.cross(d, bdir) / (np.linalg.norm(np.cross(d, bdir)) + 1e-6)
        pts.append(p)
    pts[-1] = Tie + (pts[-2] - Tie) * 0.2
    strands.append(np.array(pts))
# the bun: a ball of coiled strands
NB = HC.get("bun_strands", 1400)
bx = np.cross(bdir, [1, 0, 0]); bx /= np.linalg.norm(bx); by = np.cross(bdir, bx)
for i in range(NB):
    ax = rng.normal(0, 1, 3); ax /= np.linalg.norm(ax)
    u0 = np.cross(ax, rng.normal(0, 1, 3)); u0 /= np.linalg.norm(u0); w0 = np.cross(ax, u0)
    rr = BR * (0.72 + 0.28 * rng.random() ** 0.5); a0 = rng.random() * 6.28; span = 3.5 + rng.random() * 2
    pts = []
    for k in range(KP):
        a = a0 + span * k / (KP - 1)
        q = (math.cos(a) * u0 + math.sin(a) * w0)
        # squash: a bun is wider than it is deep
        qq = q[0] * 1.0, q[1], q[2]
        loc = np.array(qq) * rr
        lb = (loc @ bx) * 1.12 * bx + (loc @ by) * 1.0 * by + (loc @ bdir) * 0.82 * bdir
        pts.append(Bc + lb)
    strands.append(np.array(pts))
print("hair strands", len(strands), "bun centre", Bc.round(3))

hc = bpy.data.hair_curves.new("Hair")
hc.add_curves([KP] * len(strands))
allp = to_world(np.concatenate(strands))
hc.position_data.foreach_set("vector", allp.astype(np.float32).reshape(-1))
rad = hc.attributes.get("radius") or hc.attributes.new("radius", "FLOAT", "POINT")
tt = np.tile(np.linspace(0, 1, KP), len(strands))
radv = (HC.get("strand_r", 0.00045) * (0.35 + 0.65 * np.minimum(1, tt * 6)) * (1 - 0.6 * tt ** 2)).astype(np.float32)
rad.data.foreach_set("value", radv)
ho = bpy.data.objects.new("Hair", hc); sc.collection.objects.link(ho)
hm_ = bpy.data.materials.new("HairMat"); hm_.use_nodes = True; nt = hm_.node_tree; N = nt.nodes; Lk = nt.links.new
b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = HC.get("rough", 0.38); b.inputs["Specular IOR Level"].default_value = 0.6
hi = N.new("ShaderNodeHairInfo")
cr = N.new("ShaderNodeValToRGB"); Lk(hi.outputs["Random"], cr.inputs[0])
cr.color_ramp.elements[0].color = lin(HC.get("col_dark", (120, 88, 50))); cr.color_ramp.elements[1].color = lin(HC.get("col_light", (205, 170, 112)))
b.inputs["Coat Weight"].default_value = 0.0
Lk(cr.outputs[0], b.inputs["Base Color"])
hc.materials.append(hm_)
# an under-layer: the scalp itself in hair colour, so no skin shows between strands
cap_tris = [tuple(t) for t in st.tolist()]
cap_ids = sorted({i for t in cap_tris for i in t})
remap = {i: k for k, i in enumerate(cap_ids)}
nrm = rs[cap_ids] - C; nrm /= np.linalg.norm(nrm, axis=1)[:, None]
capv = to_world(rs[cap_ids] + nrm * HC.get("cap_off", 0.0016))
cm = bpy.data.meshes.new("Cap"); cm.from_pydata([tuple(x) for x in capv], [], [tuple(remap[i] for i in t) for t in cap_tris])
for p in cm.polygons: p.use_smooth = True
def above_line(p):
    for k in range(0, 41):
        if not is_scalp(p + np.array([0, -0.001 * k, 0])): return k * 0.001
    return 0.04
def below_line(p):
    for k in range(0, 41):
        if is_scalp(p + np.array([0, 0.001 * k, 0])): return -k * 0.001
    return -0.04
hl = np.array([above_line(rs[i]) if is_scalp(rs[i]) else below_line(rs[i]) for i in cap_ids], dtype=np.float32)
ha = cm.attributes.new("hl", "FLOAT", "POINT"); ha.data.foreach_set("value", hl)
co = bpy.data.objects.new("Cap", cm); sc.collection.objects.link(co)
cmat, cb = mat("CapMat", lin(HC.get("col_cap", (110, 80, 45))), 0.55)
cnz = cmat.node_tree.nodes.new("ShaderNodeTexWave"); cnz.wave_type = "BANDS"; cnz.inputs["Scale"].default_value = 260; cnz.inputs["Distortion"].default_value = 6
cmx = cmat.node_tree.nodes.new("ShaderNodeMix"); cmx.data_type = "RGBA"; cmx.inputs[0].default_value = 0.5
cmx.inputs[6].default_value = lin(HC.get("col_cap", (110, 80, 45))); cmx.inputs[7].default_value = lin(HC.get("col_dark", (120, 88, 50)))
cmat.node_tree.links.new(cnz.outputs["Fac"], cmx.inputs[0]); cmat.node_tree.links.new(cmx.outputs[2], cb.inputs["Base Color"])
han = cmat.node_tree.nodes.new("ShaderNodeAttribute"); han.attribute_name = "hl"
mr = cmat.node_tree.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = HC.get("fade0", 0.0); mr.inputs["From Max"].default_value = HC.get("fade1", 0.007)
cmat.node_tree.links.new(han.outputs["Fac"], mr.inputs["Value"]); cmat.node_tree.links.new(mr.outputs[0], cb.inputs["Alpha"])
cmat.blend_method = "HASHED"; cmat.shadow_method = "HASHED"
setmat(co, cmat)
# the bun's core and the band
bpy.ops.mesh.primitive_uv_sphere_add(radius=BR * 0.8, location=tuple(to_world(Bc)[0])); core = bpy.context.object
core.scale = (scale * 1.05, scale * 1.05, scale * 1.05); setmat(core, mat("BunCore", lin(HC.get("col_cap", (110, 80, 45))), 0.55)[0])
bpy.ops.mesh.primitive_torus_add(major_radius=0.011, minor_radius=0.0028, location=tuple(to_world(Tie + bdir * 0.002)[0]))
band = bpy.context.object
band.rotation_euler = Vector(L3 @ bdir).to_track_quat("Z", "Y").to_euler()
bm2, _ = mat("Band", lin((20, 20, 22)), 0.5); setmat(band, bm2)
sc.render.hair_type = "STRIP"; sc.render.hair_subdiv = 1

# ───────────────────────── the night stadium ─────────────────────────
ST = CFG.get("stadium", {})
def emit_mat(name, col, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == "BSDF_PRINCIPLED": nt.nodes.remove(n)
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs[0].default_value = col; em.inputs[1].default_value = strength
    nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs[0]); return m

# pitch with mowing stripes
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 40, 0)); pitch = bpy.context.object; pitch.scale = (110, 130, 1)
pm = bpy.data.materials.new("Pitch"); pm.use_nodes = True; nt = pm.node_tree; N = nt.nodes; Lk = nt.links.new
b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.85
tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); Lk(tc.outputs["Object"], sp.inputs[0])
mm_ = N.new("ShaderNodeMath"); mm_.operation = "MULTIPLY"; mm_.inputs[1].default_value = 130 / 11.0; Lk(sp.outputs[1], mm_.inputs[0])
fr = N.new("ShaderNodeMath"); fr.operation = "PINGPONG"; fr.inputs[1].default_value = 1.0; Lk(mm_.outputs[0], fr.inputs[0])
gt = N.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = 0.5; Lk(fr.outputs[0], gt.inputs[0])
mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; Lk(gt.outputs[0], mx.inputs[0])
mx.inputs[6].default_value = lin((38, 92, 40)); mx.inputs[7].default_value = lin((52, 112, 50)); Lk(mx.outputs[2], b.inputs["Base Color"])
setmat(pitch, pm)
# stands: a ring of tiers round the pitch centre, the crowd as coloured specks
PC = np.array(ST.get("centre", [0.0, 46.0]))
def ring(r0, r1, z0, z1, n=160):
    vs = []; fs = []
    for i in range(n + 1):
        a = 2 * math.pi * i / n
        for r, z in ((r0, z0), (r1, z1)):
            vs.append((PC[0] + r * math.cos(a) * 1.25, PC[1] + r * math.sin(a), z))
    for i in range(n):
        a, b_, c, d = 2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2; fs.append((a, d, c, b_))
    me = bpy.data.meshes.new("ring"); me.from_pydata(vs, [], fs); o = bpy.data.objects.new("Stand", me); sc.collection.objects.link(o); return o
lower = ring(62, 78, 1.0, 12.0); upper = ring(80, 100, 14.0, 34.0)
crowd = bpy.data.materials.new("Crowd"); crowd.use_nodes = True; nt = crowd.node_tree; N = nt.nodes; Lk = nt.links.new
b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.9
tc = N.new("ShaderNodeTexCoord"); vo = N.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = ST.get("crowd_scale", 2.2)
Lk(tc.outputs["Generated"], vo.inputs[0]) if False else Lk(tc.outputs["Object"], vo.inputs[0])
hsv = N.new("ShaderNodeHueSaturation"); hsv.inputs["Saturation"].default_value = 0.55; hsv.inputs["Value"].default_value = ST.get("crowd_val", 0.35)
Lk(vo.outputs["Color"], hsv.inputs["Color"]); Lk(hsv.outputs[0], b.inputs["Base Color"])
b.inputs["Emission Strength"].default_value = ST.get("crowd_glow", 0.25); Lk(hsv.outputs[0], b.inputs["Emission Color"])
for o in (lower, upper): setmat(o, crowd)
# roof and its lights: a dark band with a row of bright lamps along its edge
roof = ring(76, 104, 38.0, 40.0); setmat(roof, mat("Roof", lin((14, 15, 18)), 0.8)[0])
lamp = emit_mat("Lamp", (1.0, 0.97, 0.92, 1), ST.get("lamp_power", 60))
rng2 = random.Random(3)
lamps = []
for i in range(ST.get("lamps", 120)):
    a = 2 * math.pi * i / ST.get("lamps", 120)
    x = PC[0] + 77 * math.cos(a) * 1.25; y = PC[1] + 77 * math.sin(a)
    side_w = np.interp(x, ST.get("lamp_x", [-60, 0, 60]), ST.get("lamp_w", [0.25, 0.6, 1.0]))
    if side_w <= 0.01: continue
    bpy.ops.mesh.primitive_plane_add(size=ST.get("lamp_size", 1.6), location=(x, y, 37.2)); lp = bpy.context.object
    lp.rotation_euler = (math.radians(70), 0, a + math.pi / 2)
    setmat(lp, emit_mat("Lamp", (1.0, 0.97, 0.92, 1), ST.get("lamp_power", 60) * side_w)); lamps.append(lp)
# a few players far off, and a ball
team_a = lin(ST.get("team_a", (108, 171, 221))); team_b = lin(ST.get("team_b", (150, 25, 35)))
def player(x, y, col, lean=0.0):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.22, depth=0.75, location=(x, y, 1.25)); body = bpy.context.object
    bpy.ops.mesh.primitive_cylinder_add(radius=0.16, depth=0.85, location=(x, y, 0.45)); legs = bpy.context.object
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.12, location=(x, y + 0.05 * lean, 1.75)); head = bpy.context.object
    pm_, pb_ = mat("pa", col, 0.6); pb_.inputs["Emission Color"].default_value = col; pb_.inputs["Emission Strength"].default_value = ST.get("player_glow", 0.4)
    setmat(body, pm_); setmat(legs, mat("pl", lin((230, 230, 230)), 0.6)[0]); setmat(head, mat("ph", lin((170, 120, 90)), 0.6)[0])
    for o in (body, legs, head): o.rotation_euler = (lean, 0, 0)
CMc = CFG.get("camera", {}); _az = math.radians(CMc.get("az", 24)); _d = CMc.get("dist", 3.3)
_cam = np.array([_d * math.sin(_az), -_d * math.cos(_az)]); _dir = -_cam / np.linalg.norm(_cam)
def from_cam(D, Lr): q = _cam + _dir * D + np.array([_dir[1], -_dir[0]]) * Lr; return float(q[0]), float(q[1])
for (D, Lr, t, l) in ST.get("players_cam", []):
    x, y = from_cam(D, Lr); player(x, y, team_a if t == 0 else team_b, l)
if "ball_cam" in ST:
    bx_, by_ = from_cam(*ST["ball_cam"]); bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11, location=(bx_, by_, 0.11)); setmat(bpy.context.object, mat("Ball2", (0.9, 0.9, 0.9, 1), 0.4)[0])
for (x, y, t, l) in ST.get("players", [[-14, 34, 0, 0.15], [-8, 42, 1, 0.1], [-19, 47, 1, -0.1], [-3, 52, 0, 0.2], [6, 39, 1, 0.12], [11, 48, 0, -0.1], [-26, 56, 0, 0.1], [2, 60, 1, 0.0]]):
    player(x, y, team_a if t == 0 else team_b, l)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11, location=tuple(ST.get("ball", [-10, 40, 0.11]))); setmat(bpy.context.object, mat("Ball", (0.9, 0.9, 0.9, 1), 0.4)[0])
# floodlight beams (spots) light the pitch and the haze
for i, a in enumerate((0.35, 1.2, 1.95, 2.8, 3.6, 4.4, 5.3, 6.0)):
    x = PC[0] + 74 * math.cos(a) * 1.2; y = PC[1] + 74 * math.sin(a)
    ld = bpy.data.lights.new(f"flood{i}", "SPOT"); ld.energy = ST.get("flood", 2.5e6); ld.spot_size = math.radians(70); ld.color = (0.95, 0.97, 1.0)
    ld.shadow_soft_size = 2.0
    lo = bpy.data.objects.new(f"flood{i}", ld); sc.collection.objects.link(lo); lo.location = (x, y, 37)
    lo.rotation_euler = (Vector((0, 40, 0)) - lo.location).to_track_quat("-Z", "Y").to_euler()
    lo["bg"] = 1
# sky
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; N = nt.nodes; Lk = nt.links.new
bg = N["Background"]
tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); Lk(tc.outputs["Generated"], sp.inputs[0])
cr = N.new("ShaderNodeValToRGB"); Lk(sp.outputs[2], cr.inputs[0])
cr.color_ramp.elements[0].position = 0.5; cr.color_ramp.elements[0].color = lin(ST.get("sky_low", (34, 40, 58)))
cr.color_ramp.elements[1].position = 0.75; cr.color_ramp.elements[1].color = lin(ST.get("sky_high", (6, 8, 16)))
Lk(cr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = ST.get("sky_power", 1.0)
if ST.get("haze", 0.0) > 0:
    vs = N.new("ShaderNodeVolumeScatter"); vs.inputs["Density"].default_value = ST["haze"]; vs.inputs["Anisotropy"].default_value = 0.6
    Lk(vs.outputs[0], N["World Output"].inputs["Volume"])

# ───────────────────────── lights on him ─────────────────────────
LT = CFG.get("lights", {})
head_w = to_world([0, 1.70, 0.04])[0]
def area(name, loc, energy, col, size, tgt=None, spread=180):
    l = bpy.data.lights.new(name, "AREA"); l.energy = energy; l.color = col; l.size = size; l.shape = "DISK"; l.spread = math.radians(spread)
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    t = Vector(tgt if tgt is not None else (head_w[0], head_w[1], head_w[2] - 0.35))
    o.rotation_euler = (t - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o
for nm, d in LT.items():
    tg = d.get("tgt")
    if tg == "head": tg = tuple(head_w)
    area(nm, d["loc"], d["e"], tuple(d.get("col", (1, 1, 1))), d.get("size", 1.0), tg, d.get("spread", 180))

# ───────────────────────── render ─────────────────────────
sc.render.engine = "BLENDER_EEVEE"; ee = sc.eevee
ee.taa_render_samples = CFG.get("samples", 64); ee.use_gtao = True; ee.gtao_distance = 0.25
ee.use_soft_shadows = True; ee.shadow_cube_size = "2048"; ee.shadow_cascade_size = "4096"; ee.sss_samples = 16
ee.use_ssr = True; ee.use_bloom = True; ee.bloom_threshold = 1.2; ee.bloom_intensity = CFG.get("bloom", 0.06); ee.bloom_radius = 6.5
ee.use_volumetric_lights = True; ee.volumetric_end = 160; ee.volumetric_tile_size = "8"
ee.bokeh_max_size = 200; ee.bokeh_threshold = 0.8
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = CFG.get("look", "AgX - Medium High Contrast")
sc.view_settings.exposure = CFG.get("exposure", 0.0)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
hz = H["head_z"]
CM = CFG.get("camera", {})
def frame(view):
    c = cam.data; c.sensor_width = 36; c.shift_x = c.shift_y = 0; c.dof.use_dof = False
    if view == "thumb":
        az = math.radians(CM.get("az", 24)); d = CM.get("dist", 3.3)
        loc = Vector((d * math.sin(az), -d * math.cos(az), CM.get("h", 0.72)))
        tgt = Vector((0, 0, CM.get("tgt_z", 1.33)))
        c.lens = CM.get("lens", 45); c.shift_x = CM.get("shift_x", -0.2); c.shift_y = CM.get("shift_y", 0.0)
        c.dof.use_dof = True; c.dof.aperture_fstop = CM.get("fstop", 1.8)
        c.dof.focus_distance = (Vector(head_w) - loc).length
        res = (CFG.get("w", 1280), CFG.get("h", 720))
    else:
        hw = Vector(head_w); fwd = Vector(-(L3[:, 2] / scale))  # he looks along +glTF z
        side = {"face": 0.55, "front": 0.0, "side": 1.6, "back": 3.1}.get(view, 0.55)
        if view == "hands":
            loc = Vector((0.6, -1.7, 1.05)); tgt = Vector((0, 0, 1.08)); c.lens = 55; res = (720, 480)
        elif view == "full":
            loc = Vector((1.2, -5.2, 1.0)); tgt = Vector((0, 0, 1.0)); c.lens = 50; res = (400, 700)
        else:
            dirv = Matrix.Rotation(side, 3, "Z") @ Vector((0, -1, 0.05))
            tgt = hw + Vector((0, 0, 0.03)); loc = tgt + dirv * 0.85; c.lens = 75; res = (640, 640)
    cam.location = loc; cam.rotation_euler = (tgt - loc).to_track_quat("-Z", "Y").to_euler()
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
for v in VIEWS:
    frame(v)
    bg_only = v == "thumb"
    for o in sc.objects:
        if o.get("bg"): o.hide_render = not bg_only
    sc.render.filepath = f"{OUT}_{v}.jpg"; sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 92
    t = time.time(); bpy.ops.render.render(write_still=True); print("RENDER", v, round(time.time() - t, 1), "s")
print("TOTAL", round(time.time() - T0, 1), "s")
