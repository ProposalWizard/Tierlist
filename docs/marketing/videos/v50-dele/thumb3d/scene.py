"""The v50 Dele thumbnail scenes (layout + depth base for a later photoreal pass).
blender -b -P scene.py -- <shot.json> <out_prefix> <views: thumb,face,hand,...>
Shot B: hand-over-eye celebration, waist up, right third. Shot C: the Palace volley, low and wide.
Built on the v49 Haaland build (body, eyes, stadium); rig.py holds the body, face and poses."""
import bpy, sys, os, json, math, time, random
import numpy as np
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
T0 = time.time()
argv = sys.argv[sys.argv.index("--") + 1:]
CFG = json.load(open(argv[0])); OUT = argv[1]; VIEWS = argv[2].split(",")
bpy.ops.wm.read_factory_settings(use_empty=True)
import rig, hero  # noqa: E402
sc = bpy.context.scene
REC = "/home/user/Tierlist/.recordings/v50-dele/thumb3d"
os.makedirs(REC, exist_ok=True)


def lin(c):
    c = [x / 255.0 if max(c) > 1.0 else x for x in c]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1.0,)


def mat(name, color, rough=0.5, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color; b.inputs["Roughness"].default_value = rough
    for k, v in kw.items(): b.inputs[k].default_value = v
    return m, b


def setmat(obj, m):
    obj.data.materials.clear(); obj.data.materials.append(m)


def emit_mat(name, col, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == "BSDF_PRINCIPLED": nt.nodes.remove(n)
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs[0].default_value = col; em.inputs[1].default_value = strength
    nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs[0]); return m


def attr_int(obj, name):
    o = np.zeros(len(obj.data.vertices), dtype=np.int32); obj.data.attributes[name].data.foreach_get("value", o); return o


# ───────────────────────── body ─────────────────────────
P = rig.build(CFG["shapes"], CFG.get("sculpt", []), CFG.get("jaw", 0.0))
arm = P["arm"]
SK_BASE = rig.BASE[len(P["skin_rest"])]      # plain-body coords of every skin vertex (hairline, mouth)
# the chest skin under the shirt never shows: take it out so nothing pokes through the cloth
import bmesh
_sk = P["skin"]; _bm = bmesh.new(); _bm.from_mesh(_sk.data)
_pl = _bm.verts.layers.int["part"]; _ol = _bm.verts.layers.int["orig"]
_del = [v for v in _bm.verts if hero.PARTS[v[_pl]] == "skin.torso" and SK_BASE[v[_ol]][1] < CFG.get("torso_cut", 1.40)]
bmesh.ops.delete(_bm, geom=_del, context="VERTS"); _bm.to_mesh(_sk.data); _bm.free()

K = CFG.get("kit", {})
WHITE = lin(K.get("shirt", (238, 240, 244))); NAVY = lin(K.get("trim", (10, 16, 42)))

# skin: the body's texture, tinted to a warm light brown
skin_m, b = mat("SkinNew", (0.4, 0.25, 0.17, 1), 0.45)
nt = skin_m.node_tree
img = None
for n in P["skin"].data.materials[0].node_tree.nodes:
    if n.type == "TEX_IMAGE" and n.image and img is None: img = n.image
if img:
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = img
    ev_ = nt.nodes.new("ShaderNodeMix"); ev_.data_type = "RGBA"; ev_.blend_type = "MIX"; ev_.inputs[0].default_value = CFG.get("skin_even", 0.72)
    ev_.inputs[7].default_value = lin(CFG.get("skin_tone", (150, 98, 70)))
    nt.links.new(t.outputs[0], ev_.inputs[6])
    hs = nt.nodes.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = CFG.get("skin_sat", 1.0); hs.inputs["Value"].default_value = CFG.get("skin_val", 1.0)
    nt.links.new(ev_.outputs[2], hs.inputs["Color"])
    # the inside of the mouth: dark
    at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "mouth"
    mm = nt.nodes.new("ShaderNodeMix"); mm.data_type = "RGBA"; nt.links.new(at.outputs["Fac"], mm.inputs[0])
    nt.links.new(hs.outputs[0], mm.inputs[6]); mm.inputs[7].default_value = lin((40, 14, 14))
    nt.links.new(mm.outputs[2], b.inputs["Base Color"])
b.inputs["Subsurface Weight"].default_value = 0.15; b.inputs["Subsurface Radius"].default_value = (1.0, 0.35, 0.2)
b.inputs["Subsurface Scale"].default_value = 0.01; b.inputs["Specular IOR Level"].default_value = 0.5
setmat(P["skin"], skin_m)
so = attr_int(P["skin"], "orig"); sb = SK_BASE[so]
mouth = ((np.abs(sb[:, 0]) < 0.026) & (np.abs(sb[:, 1] - 1.630) < 0.03) & (sb[:, 2] < CFG.get("mouth_dark_z", 0.130)) & (sb[:, 2] > 0.02)).astype(np.float32)
mouth_del = (mouth > 0) & (sb[:, 2] < 0.130)
ma = P["skin"].data.attributes.new("mouth", "FLOAT", "POINT"); ma.data.foreach_set("value", mouth)
if CFG.get("jaw", 0):
    _bm = bmesh.new(); _bm.from_mesh(P["skin"].data); _ol = _bm.verts.layers.int["orig"]
    def _span(f):
        ys = [sb[v_.index, 1] for v_ in f.verts]
        return all(abs(sb[v_.index, 0]) < 0.032 and abs(sb[v_.index, 1] - 1.6331) < 0.014 and 0.06 < sb[v_.index, 2] < CFG.get('mouth_cut', 0.140) for v_ in f.verts)
    _strip = lambda f: all(abs(sb[v_.index, 0]) < CFG.get('strip_x', 0.030) and abs(sb[v_.index, 1] - 1.6325) < CFG.get('strip_y', 0.0042) and sb[v_.index, 2] > 0.06 for v_ in f.verts)
    _kill = [f for f in _bm.faces if all(mouth_del[v_.index] for v_ in f.verts) or _span(f) or _strip(f)]
    bmesh.ops.delete(_bm, geom=_kill, context="FACES"); _bm.to_mesh(P["skin"].data); _bm.free(); print("mouth faces removed", len(_kill))
if P.get("teeth"):
    bpy.data.objects.remove(P["teeth"], do_unlink=True); P["teeth"] = None

# shirt: white knit, navy collar and cuffs, a navy 20 on the chest
num_img_path = os.path.join(REC, "num20.png")
if not os.path.exists(num_img_path):
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new("RGBA", (512, 512), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype("/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf", 330)
    d.text((256, 262), "20", font=f, anchor="mm", fill=(9, 16, 58, 255))
    im.save(num_img_path)
m, b = mat("Shirt", WHITE, 0.7, **{"Sheen Weight": 0.0, "Specular IOR Level": 0.15})
nt = m.node_tree; N = nt.nodes; Lk = nt.links.new
tc = N.new("ShaderNodeTexCoord")
num_empty = bpy.data.objects.new("NumProj", None); sc.collection.objects.link(num_empty)
tc.object = num_empty
sep = N.new("ShaderNodeSeparateXYZ"); Lk(tc.outputs["Object"], sep.inputs[0])
NS = K.get("num_size", 0.17)
u = N.new("ShaderNodeMath"); u.operation = "MULTIPLY_ADD"; u.inputs[1].default_value = 1 / NS; u.inputs[2].default_value = 0.5; Lk(sep.outputs[0], u.inputs[0])
v = N.new("ShaderNodeMath"); v.operation = "MULTIPLY_ADD"; v.inputs[1].default_value = 1 / NS; v.inputs[2].default_value = 0.5; Lk(sep.outputs[2], v.inputs[0])
cmb = N.new("ShaderNodeCombineXYZ"); Lk(u.outputs[0], cmb.inputs[0]); Lk(v.outputs[0], cmb.inputs[1])
ti = N.new("ShaderNodeTexImage"); ti.image = bpy.data.images.load(num_img_path); ti.extension = "CLIP"; Lk(cmb.outputs[0], ti.inputs[0])
front = N.new("ShaderNodeMath"); front.operation = "LESS_THAN"; front.inputs[1].default_value = 0.0; Lk(sep.outputs[1], front.inputs[0])
al = N.new("ShaderNodeMath"); al.operation = "MULTIPLY"; Lk(ti.outputs["Alpha"], al.inputs[0]); Lk(front.outputs[0], al.inputs[1])
nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 900; nz.inputs["Detail"].default_value = 2
mixk = N.new("ShaderNodeMix"); mixk.data_type = "RGBA"; mixk.blend_type = "MULTIPLY"; mixk.inputs[0].default_value = 0.05
mixk.inputs[6].default_value = WHITE; Lk(nz.outputs["Fac"], mixk.inputs[7])
mixn = N.new("ShaderNodeMix"); mixn.data_type = "RGBA"; Lk(al.outputs[0], mixn.inputs[0]); Lk(mixk.outputs[2], mixn.inputs[6]); Lk(ti.outputs["Color"], mixn.inputs[7])
bm_ = N.new("ShaderNodeBump"); bm_.inputs["Strength"].default_value = 0.15; bm_.inputs["Distance"].default_value = 0.0005; Lk(nz.outputs["Fac"], bm_.inputs["Height"]); Lk(bm_.outputs[0], b.inputs["Normal"])
sh = P["shirt"]; sbase = rig.BASE[len(hero.REST["Body.tee"])]
so_ = attr_int(sh, "orig")
bb = bmesh.new(); bb.from_mesh(sh.data); bnd = {v.index for e_ in bb.edges if e_.is_boundary for v in e_.verts}; bb.free()
pr = sbase[so_]; bidx = np.array(sorted(bnd))
neck_b = bidx[pr[bidx][:, 1] > 1.42]; cuff_b = bidx[(np.abs(pr[bidx][:, 0]) > 0.17) & (pr[bidx][:, 1] > 1.1)]
trim = np.zeros(len(pr), dtype=np.float32)
for grp, wd in ((neck_b, K.get("collar_w", 0.010)), (cuff_b, K.get("cuff_w", 0.012))):
    if len(grp):
        dd = np.min(np.linalg.norm(pr[:, None, :] - pr[grp][None, :, :], axis=2), axis=1); trim = np.maximum(trim, np.clip((wd - dd) / 0.004 + 0.5, 0, 1).astype(np.float32))
ta = sh.data.attributes.new("trim", "FLOAT", "POINT"); ta.data.foreach_set("value", trim)
atn = N.new("ShaderNodeAttribute"); atn.attribute_name = "trim"
mixt = N.new("ShaderNodeMix"); mixt.data_type = "RGBA"; Lk(atn.outputs["Fac"], mixt.inputs[0]); Lk(mixn.outputs[2], mixt.inputs[6])
mixt.inputs[7].default_value = NAVY; Lk(mixt.outputs[2], b.inputs["Base Color"])
SHIRT_M = m
setmat(sh, m)
SHORTS_M = mat("Shorts", lin(K.get("shorts", (22, 30, 62))), 0.6)[0]
SOCKS_M = mat("Socks", lin(K.get("socks", (236, 238, 242))), 0.7)[0]
BOOTS_M = mat("Boots", lin(K.get("boots", (20, 20, 24))), 0.35)[0]
setmat(P["shorts"], SHORTS_M); setmat(P["socks"], SOCKS_M); setmat(P["boots"], BOOTS_M)
for o in (P["shirt"], P["shorts"], P["socks"], P["boots"]):
    o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
for mm_ in P["brows"].data.materials:
    for n in mm_.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            for l in [l for l in mm_.node_tree.links if l.to_socket == n.inputs["Base Color"]]: mm_.node_tree.links.remove(l)
            n.inputs["Base Color"].default_value = lin((28, 20, 16))


# ───────────────────────── hair: a short dark curly top, faded sides ─────────────────────────
HC = CFG.get("hair", {})
HCEN = np.array([0.0, 1.745, 0.015])
LINE = HC.get("line", [[0, 1.776], [28, 1.772], [40, 1.758], [52, 1.732], [62, 1.718], [100, 1.716], [125, 1.69], [155, 1.665], [180, 1.655]])


def hair_depth(p):
    """How far inside the hairline a plain-body point is (m); negative = outside."""
    phi = abs(math.degrees(math.atan2(p[0], p[2] - HCEN[2])))
    yl = np.interp(phi, [q[0] for q in LINE], [q[1] for q in LINE])
    d = p[1] - yl
    if abs(p[0]) > 0.068 and p[1] < 1.722 and 66 < phi < 125: d = min(d, -0.002)  # the ears
    return d, phi


def make_hair(skin_obj, base, name, style):
    """A hair shell over the scalp of a posed skin: thick on top, fading at the sides (style 'dele'),
    or a short even crop ('crop') for the players in the background."""
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(skin_obj.evaluated_get(dg))
    o = bpy.data.objects.new(name, me); o.matrix_world = skin_obj.matrix_world.copy(); sc.collection.objects.link(o)
    bm2 = bmesh.new(); bm2.from_mesh(me)
    bmesh.ops.remove_doubles(bm2, verts=bm2.verts, dist=0.05)
    ol = bm2.verts.layers.int["orig"]
    dep = {}
    for v_ in bm2.verts:
        dep[v_.index] = hair_depth(base[v_[ol]])
    bmesh.ops.delete(bm2, geom=[f for f in bm2.faces if all(dep[v_.index][0] < -0.002 for v_ in f.verts)], context="FACES")
    bmesh.ops.delete(bm2, geom=[v_ for v_ in bm2.verts if not v_.link_faces], context="VERTS")
    bm2.normal_update()
    fade = bm2.verts.layers.float.new("fade")
    for v_ in bm2.verts:
        p = base[v_[ol]]; d, phi = hair_depth(p)
        if style == "dele":
            top = np.clip((p[1] - 1.770) / 0.030, 0, 1) * np.clip((135 - phi) / 40, 0, 1)   # the high top
            th = HC.get("side", 0.0025) + (HC.get("top", 0.03) - HC.get("side", 0.0025)) * top ** 0.8
            if phi < 25: th *= 1.0 + 0.1 * (25 - phi) / 25
        else:
            th = 0.006
        th *= np.clip((d + 0.004) / 0.008, 0.15, 1)
        v_.co = v_.co + v_.normal * th * (1.0 / skin_obj.matrix_world.to_scale()[0])
        v_[fade] = float(np.clip((d + 0.003) / 0.010, 0, 1))
    bm2.to_mesh(me); bm2.free()
    for p_ in me.polygons: p_.use_smooth = True
    sm = o.modifiers.new("smooth", "SUBSURF"); sm.levels = 2; sm.render_levels = 2
    return o


def hair_mat(name, col):
    m, b = mat(name, lin(col), 0.75, **{"Specular IOR Level": 0.25})
    nt = m.node_tree; N = nt.nodes; Lk = nt.links.new
    tc = N.new("ShaderNodeTexCoord")
    vo = N.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = HC.get("curl_scale", 1400); vo.feature = "F1"
    Lk(tc.outputs["Object"], vo.inputs["Vector"])
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 3000; nz.inputs["Detail"].default_value = 4
    Lk(tc.outputs["Object"], nz.inputs["Vector"])
    mx = N.new("ShaderNodeMath"); mx.operation = "ADD"; Lk(vo.outputs["Distance"], mx.inputs[0]); Lk(nz.outputs["Fac"], mx.inputs[1])
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.6; bp.inputs["Distance"].default_value = 0.0015
    Lk(mx.outputs[0], bp.inputs["Height"]); Lk(bp.outputs[0], b.inputs["Normal"])
    cr = N.new("ShaderNodeValToRGB"); Lk(vo.outputs["Distance"], cr.inputs[0])
    cr.color_ramp.elements[0].color = lin(col); cr.color_ramp.elements[1].color = lin([c * 0.45 for c in col]); cr.color_ramp.elements[1].position = 0.6
    Lk(cr.outputs[0], b.inputs["Base Color"])
    at = N.new("ShaderNodeAttribute"); at.attribute_name = "fade"
    nz2 = N.new("ShaderNodeTexNoise"); nz2.inputs["Scale"].default_value = 4000
    Lk(tc.outputs["Object"], nz2.inputs["Vector"])
    mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; Lk(at.outputs["Fac"], mul.inputs[0])
    ramp = N.new("ShaderNodeMapRange"); ramp.inputs["From Min"].default_value = 0.3; ramp.inputs["From Max"].default_value = 0.7
    Lk(nz2.outputs["Fac"], ramp.inputs["Value"]); Lk(ramp.outputs[0], mul.inputs[1])
    mx2 = N.new("ShaderNodeMath"); mx2.operation = "MAXIMUM"; Lk(at.outputs["Fac"], mx2.inputs[0])
    sq = N.new("ShaderNodeMath"); sq.operation = "POWER"; sq.inputs[1].default_value = 3.0; Lk(at.outputs["Fac"], sq.inputs[0]); Lk(sq.outputs[0], mx2.inputs[1])
    mx3 = N.new("ShaderNodeMath"); mx3.operation = "MAXIMUM"; Lk(mul.outputs[0], mx3.inputs[0]); Lk(sq.outputs[0], mx3.inputs[1])
    Lk(mx3.outputs[0], b.inputs["Alpha"])
    m.blend_method = "HASHED"; m.shadow_method = "HASHED"
    return m


# ───────────────────────── extra players (posed, baked to still meshes) ─────────────────────────
EXTRA = []
KITS = {"white": (lin((236, 238, 242)), lin((22, 30, 62)), lin((236, 238, 242))),
        "dark": (lin(CFG.get("opp_shirt", (24, 40, 110))), lin(CFG.get("opp_shorts", (24, 40, 110))), lin((150, 20, 30))),
        "keeper": (lin((210, 230, 40)), lin((30, 30, 30)), lin((210, 230, 40)))}
SKINS = [(150, 98, 70), (205, 150, 120), (95, 62, 45), (180, 125, 95)]
for i, pl in enumerate(CFG.get("players", [])):
    rig.pose_simple(P, pl["pose"])
    root, objs = rig.bake(P, f"pl{i}")
    sh_c, sd_c, so_c = KITS[pl.get("kit", "white")]
    pm = mat(f"pshirt{i}", sh_c, 0.6, **{"Sheen Weight": 0.3})[0]
    sk = mat(f"pskin{i}", lin(SKINS[i % len(SKINS)]), 0.5)[0]
    for o in objs:
        k = o.name.split("_", 1)[1]
        setmat(o, {"skin": sk, "shirt": pm, "shorts": mat(f"pshorts{i}", sd_c, 0.6)[0], "socks": mat(f"psocks{i}", so_c, 0.7)[0], "boots": BOOTS_M}[k])
        for p_ in o.data.polygons: p_.use_smooth = True
    hh = make_hair(objs[0], SK_BASE, f"pl{i}_hair", "crop"); hh.parent = root; hh.matrix_parent_inverse = root.matrix_world.inverted()
    setmat(hh, mat(f"phair{i}", lin((22, 16, 12)), 0.7)[0])
    root.location = Vector(pl["at"])
    root.rotation_euler = (math.radians(pl.get("tilt", (0, 0))[0]), math.radians(pl.get("tilt", (0, 0))[1]), math.radians(pl.get("turn", 0)))
    EXTRA.append(root)

# ───────────────────────── the hero's pose ─────────────────────────
getattr(rig, "pose_" + CFG["shot"])(P, CFG["pose"])
HERO_ROT = math.radians(CFG.get("hero_turn", 0))
arm.rotation_mode = "XYZ"; arm.rotation_euler = (0, 0, HERO_ROT); arm.location = tuple(CFG.get("hero_at", (0, 0, 0)))
bpy.context.view_layer.update()
hair = make_hair(P["skin"], SK_BASE, "Hair", "dele")
hair.parent = None
setmat(hair, hair_mat("HairMat", HC.get("col", (26, 19, 15))) if not CFG.get("debug_hair") else emit_mat("dbg", (1, 0, 0, 1), 2))
_hb = SK_BASE[attr_int(hair, "orig")] if "orig" in hair.data.attributes else None
if _hb is not None:
    print("HAIR verts", len(_hb), "y range", round(float(_hb[:, 1].min()), 3), round(float(_hb[:, 1].max()), 3))
print("BUILT", round(time.time() - T0, 1), "s")

# the mouth: a dark ball behind the lips, and a band of upper teeth
if CFG.get("jaw", 0):
    sv_, _ = hero.eval_co(P["skin"]); sb_ = SK_BASE[attr_int(P["skin"], "orig")]
    ec0, ef0 = rig.eye_centre(P, 1); ec1, ef1 = rig.eye_centre(P, -1)
    fwd = Vector(((ef0 - ec0) + (ef1 - ec1)) / 2).normalized()
    up_ = sv_[(np.abs(sb_[:, 0]) < 0.008) & (np.abs(sb_[:, 1] - 1.6367) < 0.002) & (sb_[:, 2] > 0.12)]
    lo_ = sv_[(np.abs(sb_[:, 0]) < 0.008) & (sb_[:, 1] < 1.625) & (sb_[:, 1] > 1.6) & (sb_[:, 2] > 0.125)]
    mc = Vector((up_.mean(0) + lo_.mean(0)) / 2) if len(up_) and len(lo_) else Vector(up_.mean(0))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=mc - fwd * CFG.get("plug_back", 0.019)); plug = bpy.context.object
    plug.scale = tuple(CFG.get("plug_scale", (1.6, 0.6, 1.05))); setmat(plug, mat("MouthIn", lin((12, 3, 3)), 1.0, **{"Specular IOR Level": 0.0})[0])
    plug.rotation_euler = fwd.to_track_quat("Y", "Z").to_euler(); bpy.ops.object.shade_smooth()
    if CFG.get("teeth_band", 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=Vector(up_.mean(0)) - fwd * 0.011 - Vector((0, 0, 0.0035))); tb = bpy.context.object
        tb.scale = (0.018, 0.006, 0.0030); tb.rotation_euler = fwd.to_track_quat("Y", "Z").to_euler(); bpy.ops.object.shade_smooth()
        setmat(tb, mat("TeethBand", lin((170, 160, 146)), 0.45)[0])
    if False: bpy.ops.mesh.primitive_cylinder_add(radius=0.026, depth=0.009, location=Vector(up_.mean(0)) - fwd * 0.012 - Vector((0, 0, 0.004)), vertices=40); tb = bpy.context.object
    print("MOUTH", tuple(round(x, 3) for x in mc))

# eyes: brown irises
ev, _ = hero.eval_co(P["eyes"]); er = P["eyes_rest"]; eo = P["eyes"]; eorig = attr_int(eo, "orig")
for side, sg in (("L", 1), ("R", -1)):
    sel = (er[eorig][:, 0] * sg) > 0
    rz = er[eorig][sel][:, 2]
    cen = ev[sel].mean(0); fr = ev[sel][rz > rz.max() - 0.002].mean(0)
    rad = float(np.linalg.norm(fr - cen))
    e = bpy.data.objects.new("Eye" + side, None); sc.collection.objects.link(e)
    zax = Vector(fr - cen).normalized(); xax = Vector((0, 0, 1)).cross(zax).normalized(); yax = zax.cross(xax)
    Mx = Matrix((xax, yax, zax)).transposed().to_4x4(); Mx.translation = Vector(cen); e.matrix_world = Mx
    m = bpy.data.materials.new("Eye" + side); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; Lk = nt.links.new
    b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.08; b.inputs["Coat Weight"].default_value = 1.0; b.inputs["Coat Roughness"].default_value = 0.02
    tc = N.new("ShaderNodeTexCoord"); tc.object = e
    sp = N.new("ShaderNodeSeparateXYZ"); Lk(tc.outputs["Object"], sp.inputs[0])
    c2 = N.new("ShaderNodeCombineXYZ"); Lk(sp.outputs[0], c2.inputs[0]); Lk(sp.outputs[1], c2.inputs[1])
    vl = N.new("ShaderNodeVectorMath"); vl.operation = "LENGTH"; Lk(c2.outputs[0], vl.inputs[0])
    r_n = N.new("ShaderNodeMath"); r_n.operation = "DIVIDE"; Lk(vl.outputs["Value"], r_n.inputs[0]); r_n.inputs[1].default_value = rad
    ramp = N.new("ShaderNodeValToRGB"); Lk(r_n.outputs[0], ramp.inputs[0])
    E = ramp.color_ramp.elements
    E[0].position = 0.0; E[0].color = (0.004, 0.003, 0.003, 1); E[1].position = 0.19; E[1].color = (0.004, 0.003, 0.003, 1)
    for p_, c_ in ((0.22, lin((40, 22, 12))), (0.34, lin((70, 40, 20))), (0.44, lin((55, 32, 16))), (0.48, lin((30, 20, 15))), (0.53, lin((150, 135, 125))), (1.0, lin((200, 188, 178)))):
        el = E.new(p_); el.color = c_
    bk = N.new("ShaderNodeMath"); bk.operation = "LESS_THAN"; Lk(sp.outputs[2], bk.inputs[0]); bk.inputs[1].default_value = 0.0
    mb = N.new("ShaderNodeMix"); mb.data_type = "RGBA"; Lk(bk.outputs[0], mb.inputs[0]); Lk(ramp.outputs[0], mb.inputs[6]); mb.inputs[7].default_value = lin((200, 188, 178))
    Lk(mb.outputs[2], b.inputs["Base Color"])
    eo.data.materials.append(m)
for p_ in eo.data.polygons:
    xm = np.mean([er[eorig[i]][0] for i in p_.vertices]); p_.material_index = 1 if xm > 0 else 2; p_.use_smooth = True
eo.data.materials[0] = eo.data.materials[1]

# navy collar and cuffs: tubes along the shirt's own open edges (posed)
def edge_loops(obj, base_of):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
    bmx = bmesh.new(); bmx.from_mesh(me)
    bmesh.ops.remove_doubles(bmx, verts=bmx.verts, dist=0.05); bmx.verts.ensure_lookup_table()
    ol = bmx.verts.layers.int["orig"]
    bnd = [e for e in bmx.edges if e.is_boundary]
    adj = {}
    for e in bnd:
        a_, b_ = e.verts[0].index, e.verts[1].index
        adj.setdefault(a_, []).append(b_); adj.setdefault(b_, []).append(a_)
    seen = set(); loops = []
    for st in adj:
        if st in seen: continue
        lp = [st]; seen.add(st); cur = st
        while True:
            nx = [n for n in adj[cur] if n not in seen]
            if not nx: break
            cur = nx[0]; lp.append(cur); seen.add(cur)
        M = np.array(obj.matrix_world)
        pts = np.array([tuple(bmx.verts[i].co) for i in lp]) @ M[:3, :3].T + M[:3, 3]
        bs = np.array([base_of[bmx.verts[i][ol]] for i in lp])
        loops.append((pts, bs))
    bmx.free(); bpy.data.meshes.remove(me)
    return loops


def tube(name, pts, r, m, closed=True, push=1.0):
    c0 = pts.mean(0); dv = pts - c0; dv /= np.linalg.norm(dv, axis=1)[:, None] + 1e-9
    pts = pts + dv * r * push
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 3
    sp_ = cu.splines.new("POLY"); sp_.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp_.points[i].co = (*p, 1)
    sp_.use_cyclic_u = closed
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o); o.data.materials.append(m); return o


TRIM_M = mat("Trim", NAVY, 0.85, **{"Specular IOR Level": 0.1})[0]
for pts, bs in edge_loops(P["shirt"], sbase):
    if len(pts) < 12: continue
    print("loop", len(pts), np.round(bs.mean(0), 3))
    my = bs[:, 1].mean(); mxx = np.abs(bs[:, 0]).mean()
    if my > 1.40 and mxx < 0.12 and K.get("collar_r", 0.006):
        tube("Collar", pts, K.get("collar_r", 0.006), TRIM_M)
    elif mxx > 0.17 and my > 1.1 and K.get("cuff_r", 0.005):
        tube("Cuff", pts, K.get("cuff_r", 0.005), TRIM_M)

# number on the chest
shv, _ = hero.eval_co(P["shirt"])
mid = shv[(shv[:, 2] > np.percentile(shv[:, 2], 55)) & (shv[:, 2] < np.percentile(shv[:, 2], 80))]
num_empty.location = (float(np.median(mid[:, 0])), float(np.median(mid[:, 1])), float(np.percentile(shv[:, 2], K.get("num_pct", 62))))
num_empty.rotation_euler = (0, 0, HERO_ROT + math.radians(K.get("num_turn", 0)))

# ───────────────────────── the night stadium (v49's, with a goal for C) ─────────────────────────
ST = CFG.get("stadium", {})
pitch_y0 = ST.get("pitch_y", 40)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, pitch_y0, 0)); pitch = bpy.context.object; pitch.scale = (130, 150, 1)
pm = bpy.data.materials.new("Pitch"); pm.use_nodes = True; nt = pm.node_tree; N = nt.nodes; Lk = nt.links.new
b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.85
tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); Lk(tc.outputs["Object"], sp.inputs[0])
mm_ = N.new("ShaderNodeMath"); mm_.operation = "MULTIPLY"; mm_.inputs[1].default_value = 150 / 10.0; Lk(sp.outputs[1], mm_.inputs[0])
fr_ = N.new("ShaderNodeMath"); fr_.operation = "PINGPONG"; fr_.inputs[1].default_value = 1.0; Lk(mm_.outputs[0], fr_.inputs[0])
gt = N.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = 0.5; Lk(fr_.outputs[0], gt.inputs[0])
mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; Lk(gt.outputs[0], mx.inputs[0])
mx.inputs[6].default_value = lin((36, 88, 38)); mx.inputs[7].default_value = lin((50, 108, 48))
gn = N.new("ShaderNodeTexNoise"); gn.inputs["Scale"].default_value = 400
mx2 = N.new("ShaderNodeMix"); mx2.data_type = "RGBA"; mx2.blend_type = "MULTIPLY"; mx2.inputs[0].default_value = 0.25
Lk(mx.outputs[2], mx2.inputs[6]); Lk(gn.outputs["Color"], mx2.inputs[7]); Lk(mx2.outputs[2], b.inputs["Base Color"])
setmat(pitch, pm)
PC = np.array(ST.get("centre", [0.0, 46.0]))
ORI = math.radians(ST.get("orient", 0))
RX, RY = ST.get("rx", 1.25), ST.get("ry", 1.0)   # turn the whole stadium about its centre


def rot2(x, y):
    dx, dy = x - PC[0], y - PC[1]
    return PC[0] + dx * math.cos(ORI) - dy * math.sin(ORI), PC[1] + dx * math.sin(ORI) + dy * math.cos(ORI)


def ring(r0, r1, z0, z1, n=200):
    vs = []; fs = []
    for i in range(n + 1):
        a = 2 * math.pi * i / n
        for r, z in ((r0, z0), (r1, z1)):
            vs.append((*rot2(PC[0] + r * math.cos(a) * RX, PC[1] + r * math.sin(a) * RY), z))
    for i in range(n):
        a, b_, c, d = 2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2; fs.append((a, d, c, b_))
    me = bpy.data.meshes.new("ring"); me.from_pydata(vs, [], fs); o = bpy.data.objects.new("Stand", me); sc.collection.objects.link(o); return o


lower = ring(60, 78, 1.0, 13.0); upper = ring(80, 100, 15.0, 35.0)
crowd = bpy.data.materials.new("Crowd"); crowd.use_nodes = True; nt = crowd.node_tree; N = nt.nodes; Lk = nt.links.new
b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.9
tc = N.new("ShaderNodeTexCoord")
vo = N.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = ST.get("crowd_scale", 3.2); Lk(tc.outputs["Object"], vo.inputs[0])
hsv = N.new("ShaderNodeHueSaturation"); hsv.inputs["Saturation"].default_value = ST.get("crowd_sat", 0.3); hsv.inputs["Value"].default_value = ST.get("crowd_val", 0.4)
Lk(vo.outputs["Color"], hsv.inputs["Color"])
# a few seats lit up (phones, flashes): the small bright specks that turn to bokeh
vo2 = N.new("ShaderNodeTexVoronoi"); vo2.inputs["Scale"].default_value = ST.get("spark_scale", 2.0); Lk(tc.outputs["Object"], vo2.inputs[0])
sp2 = N.new("ShaderNodeMath"); sp2.operation = "LESS_THAN"; sp2.inputs[1].default_value = ST.get("spark_size", 0.12); Lk(vo2.outputs["Distance"], sp2.inputs[0])
sp3 = N.new("ShaderNodeMath"); sp3.operation = "GREATER_THAN"; sp3.inputs[1].default_value = ST.get("spark_cut", 0.8); Lk(vo2.outputs["Color"], sp3.inputs[0])
spk = N.new("ShaderNodeMath"); spk.operation = "MULTIPLY"; Lk(sp2.outputs[0], spk.inputs[0]); Lk(sp3.outputs[0], spk.inputs[1])
emi = N.new("ShaderNodeMath"); emi.operation = "MULTIPLY_ADD"; emi.inputs[1].default_value = ST.get("spark_glow", 25.0); emi.inputs[2].default_value = ST.get("crowd_glow", 0.12)
Lk(spk.outputs[0], emi.inputs[0])
ecol = N.new("ShaderNodeMix"); ecol.data_type = "RGBA"; Lk(spk.outputs[0], ecol.inputs[0]); Lk(hsv.outputs[0], ecol.inputs[6]); ecol.inputs[7].default_value = (1.0, 0.93, 0.8, 1)
Lk(hsv.outputs[0], b.inputs["Base Color"]); Lk(ecol.outputs[2], b.inputs["Emission Color"]); Lk(emi.outputs[0], b.inputs["Emission Strength"])
for o in (lower, upper): setmat(o, crowd)
roof = ring(76, 104, 38.0, 40.0); setmat(roof, mat("Roof", lin((14, 15, 18)), 0.8)[0])
adv = ring(59.5, 59.6, 0.0, 1.0); setmat(adv, emit_mat("Boards", lin((40, 70, 160)), 1.5))   # the lit advert boards
for i in range(ST.get("lamps", 140)):
    a = 2 * math.pi * i / ST.get("lamps", 140)
    x, y = rot2(PC[0] + 77 * math.cos(a) * RX, PC[1] + 77 * math.sin(a) * RY)
    side_w = np.interp(math.degrees(a) % 360, ST.get("lamp_a", [0, 360]), ST.get("lamp_w", [1, 1]))
    if side_w <= 0.01: continue
    bpy.ops.mesh.primitive_plane_add(size=ST.get("lamp_size", 1.2), location=(x, y, 37.2)); lp = bpy.context.object
    lp.rotation_euler = (math.radians(70), 0, a + ORI + math.pi / 2)
    setmat(lp, emit_mat("Lamp", (1.0, 0.97, 0.92, 1), ST.get("lamp_power", 40) * side_w))
for i, a in enumerate((0.35, 1.2, 1.95, 2.8, 3.6, 4.4, 5.3, 6.0)):
    x, y = rot2(PC[0] + 74 * math.cos(a) * RX, PC[1] + 74 * math.sin(a) * RY)
    ld = bpy.data.lights.new(f"flood{i}", "SPOT"); ld.energy = ST.get("flood", 2e5); ld.spot_size = math.radians(70); ld.color = (0.95, 0.97, 1.0)
    ld.shadow_soft_size = 2.0
    lo = bpy.data.objects.new(f"flood{i}", ld); sc.collection.objects.link(lo); lo.location = (x, y, 37)
    lo.rotation_euler = (Vector((PC[0], PC[1], 0)) - lo.location).to_track_quat("-Z", "Y").to_euler()

# floodlight banks: grids of bright lamps on a dark frame, placed to sit in the top corners
for bi, bk in enumerate(ST.get("banks", [])):
    cx, cy, cz, nx, ny, gap, pw = bk
    look = Vector((0, -3, 1.5)) - Vector((cx, cy, cz)); look.z = 0
    q = look.to_track_quat("-Z", "Y") if False else None
    for ix in range(nx):
        for iy in range(ny):
            u = (ix - (nx - 1) / 2) * gap; w_ = (iy - (ny - 1) / 2) * gap
            side = Vector((-look.y, look.x, 0)).normalized()
            p = Vector((cx, cy, cz)) + side * u + Vector((0, 0, w_))
            bpy.ops.mesh.primitive_circle_add(vertices=16, radius=gap * 0.36, fill_type="NGON", location=p); lp = bpy.context.object
            lp.rotation_euler = (look.normalized()).to_track_quat("Z", "Y").to_euler()
            setmat(lp, emit_mat("Bank", (1.0, 0.96, 0.9, 1), pw * (0.7 + 0.3 * random.random())))
    bpy.ops.mesh.primitive_plane_add(size=1, location=(cx, cy + 0.3, cz)); fr = bpy.context.object
    fr.scale = (nx * gap + 0.6, 1, ny * gap + 0.6); fr.rotation_euler = (math.pi / 2, 0, math.atan2(look.y, look.x) + math.pi / 2)
    setmat(fr, mat("BankFrame", lin((12, 12, 14)), 0.8)[0])

# the goal (shot C): posts, bar and a net, the keeper diving
if "goal" in CFG:
    G = CFG["goal"]; gx, gy = G["at"]; ga = math.radians(G.get("turn", 0))
    gm = mat("Post", lin((245, 245, 245)), 0.3)[0]
    def gpt(u, w, z):   # u along the goal line, w back into the net
        return (gx + u * math.cos(ga) - w * math.sin(ga), gy + u * math.sin(ga) + w * math.cos(ga), z)
    def bar(p, q, r=0.06):
        p, q = Vector(p), Vector(q); d = q - p
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length, location=(p + q) / 2, vertices=24); o = bpy.context.object
        o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); setmat(o, gm); return o
    for u in (-3.66, 3.66): bar(gpt(u, 0, 0), gpt(u, 0, 2.44))
    bar(gpt(-3.72, 0, 2.44), gpt(3.72, 0, 2.44))
    # net: a box of thin mesh, wire look by a grid alpha
    vs = [gpt(-3.66, 0, 2.44), gpt(3.66, 0, 2.44), gpt(3.66, 2.0, 2.2), gpt(-3.66, 2.0, 2.2), gpt(-3.66, 2.0, 0), gpt(3.66, 2.0, 0), gpt(-3.66, 0, 0), gpt(3.66, 0, 0)]
    fs = [(0, 1, 2, 3), (3, 2, 5, 4), (0, 3, 4, 6), (1, 7, 5, 2)]
    me = bpy.data.meshes.new("net"); me.from_pydata(vs, [], fs); net = bpy.data.objects.new("Net", me); sc.collection.objects.link(net)
    nm = bpy.data.materials.new("Net"); nm.use_nodes = True; nt = nm.node_tree; N = nt.nodes; Lk = nt.links.new
    bsd = N["Principled BSDF"]; bsd.inputs["Base Color"].default_value = (0.9, 0.9, 0.9, 1)
    tc = N.new("ShaderNodeTexCoord"); br = N.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 30; br.inputs["Mortar Size"].default_value = 0.02
    br.inputs["Color1"].default_value = (0, 0, 0, 1); br.inputs["Color2"].default_value = (0, 0, 0, 1); br.inputs["Mortar"].default_value = (1, 1, 1, 1)
    wv = N.new("ShaderNodeTexWave"); wv.inputs["Scale"].default_value = 6; Lk(tc.outputs["Object"], wv.inputs[0])
    Lk(tc.outputs["Object"], br.inputs[0])
    Lk(br.outputs["Color"], bsd.inputs["Alpha"]); nm.blend_method = "HASHED"; nm.shadow_method = "NONE"
    setmat(net, nm)

# the ball (shot C): at the foot, just leaving
if "ball" in CFG:
    Bc = CFG["ball"]
    if Bc.get("at_foot"):
        dg = bpy.context.evaluated_depsgraph_get(); dg.update()
        bv, _ = hero.eval_co(P["boots"])
        right = bv[bv[:, 0] < np.median(bv[:, 0])] if CFG.get("hero_turn", 0) == 0 else bv
        # the boot nearest the camera side is not known here: pick the boot whose centre is highest (the kicking one)
        bo = P["boots"]; bvo = bv
        lab = bvo[:, 2] > np.percentile(bvo[:, 2], 50)
        kick = bvo[lab]; c = kick.mean(0)
        loc = Vector(c) + Vector(Bc.get("off", (0, 0, 0)))
    else:
        loc = Vector(Bc["at"])
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11, location=loc, segments=48, ring_count=24); ball = bpy.context.object
    for p_ in ball.data.polygons: p_.use_smooth = True
    bmat, bb_ = mat("Ball", (0.85, 0.85, 0.85, 1), 0.35)
    nt = bmat.node_tree; vo = nt.nodes.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 5
    cr = nt.nodes.new("ShaderNodeValToRGB"); nt.links.new(vo.outputs["Distance"], cr.inputs[0])
    cr.color_ramp.elements[0].color = (0.85, 0.85, 0.85, 1); cr.color_ramp.elements[1].position = 0.75; cr.color_ramp.elements[1].color = (0.05, 0.05, 0.08, 1)
    cr.color_ramp.elements.new(0.7).color = (0.85, 0.85, 0.85, 1)
    nt.links.new(cr.outputs[0], bb_.inputs["Base Color"])
    setmat(ball, bmat); ball.rotation_euler = (0.4, 0.8, 0.2)
    print("BALL", tuple(round(x, 3) for x in loc))

# sky
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; N = nt.nodes; Lk = nt.links.new
bg = N["Background"]
tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); Lk(tc.outputs["Generated"], sp.inputs[0])
cr = N.new("ShaderNodeValToRGB"); Lk(sp.outputs[2], cr.inputs[0])
cr.color_ramp.elements[0].position = 0.5; cr.color_ramp.elements[0].color = lin(ST.get("sky_low", (30, 36, 52)))
cr.color_ramp.elements[1].position = 0.75; cr.color_ramp.elements[1].color = lin(ST.get("sky_high", (5, 7, 14)))
Lk(cr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = ST.get("sky_power", 1.0)

# ───────────────────────── lights on him ─────────────────────────
RSG = -1 if CFG.get("pose", {}).get("ring_side", "Left") == "Right" else 1
ec, ef = rig.eye_centre(P, RSG)
head_w = Vector(ec)


def area(name, loc, energy, col, size, tgt=None, spread=180):
    l = bpy.data.lights.new(name, "AREA"); l.energy = energy; l.color = col; l.size = size; l.shape = "DISK"; l.spread = math.radians(spread)
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    t = Vector(tgt) if tgt is not None else head_w - Vector((0, 0, 0.35))
    o.rotation_euler = (t - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o


for nm_, d in CFG.get("lights", {}).items():
    tg = d.get("tgt")
    if tg == "head": tg = tuple(head_w)
    area(nm_, d["loc"], d["e"], tuple(d.get("col", (1, 1, 1))), d.get("size", 1.0), tg, d.get("spread", 180))

# ───────────────────────── render ─────────────────────────
sc.render.engine = "BLENDER_EEVEE"; ee = sc.eevee
ee.taa_render_samples = CFG.get("samples", 64); ee.use_gtao = True; ee.gtao_distance = 0.25
ee.use_soft_shadows = True; ee.shadow_cube_size = "2048"; ee.shadow_cascade_size = "4096"; ee.sss_samples = 16
ee.use_ssr = True; ee.use_bloom = True; ee.bloom_threshold = 1.2; ee.bloom_intensity = CFG.get("bloom", 0.05); ee.bloom_radius = 6.5
ee.bokeh_max_size = 300; ee.bokeh_threshold = 0.8
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = CFG.get("look", "AgX - Punchy")
sc.view_settings.exposure = CFG.get("exposure", 0.0)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
CM = CFG.get("camera", {})


def frame(view):
    c = cam.data; c.sensor_width = 36; c.shift_x = c.shift_y = 0; c.dof.use_dof = False
    res = (640, 640)
    if view == "thumb":
        loc = Vector(CM["loc"]); tgt = Vector(CM["tgt"])
        c.lens = CM.get("lens", 50); c.shift_x = CM.get("shift_x", 0.0); c.shift_y = CM.get("shift_y", 0.0)
        c.dof.use_dof = True; c.dof.aperture_fstop = CM.get("fstop", 1.4)
        foc = Vector(CM["focus"]) if "focus" in CM else head_w
        c.dof.focus_distance = (foc - loc).length
        res = (CFG.get("w", 1280), CFG.get("h", 720))
    elif view == "face":
        loc = Vector(CM["loc"]); d = (head_w - loc).normalized(); loc = head_w - d * 0.9; tgt = head_w; c.lens = 60
    elif view == "hand":   # the ring, from the thumbnail camera's side, close
        loc = Vector(CM["loc"]); d = (head_w - loc).normalized(); loc = head_w - d * 0.35; tgt = head_w; c.lens = 60
    elif view == "handfront":   # straight at his face
        ec1, ef1 = rig.eye_centre(P, RSG); d = -Vector(ef1 - ec1).normalized(); loc = head_w - d * 0.35; tgt = head_w; c.lens = 60
    elif view == "mouth":
        loc = Vector(CM["loc"]); d = (head_w - loc).normalized(); loc = head_w - d * 0.3 - Vector((0, 0, 0.05)); tgt = head_w - Vector((0, 0, 0.07)); c.lens = 60
    elif view == "headside":
        loc = head_w + Vector((0.55, 0.15, 0.05)); tgt = head_w; c.lens = 60
    elif view == "handside":
        d = (head_w - Vector(CM["loc"])).normalized(); d = Matrix.Rotation(math.radians(-55), 3, "Z") @ d
        loc = head_w - d * 0.6; tgt = head_w; c.lens = 60
    elif view == "full":
        loc = Vector(CM["loc"]); tgt = Vector(CM["tgt"]); c.lens = CM.get("lens", 50) * 0.6; res = (960, 540)
    cam.location = loc; cam.rotation_euler = (tgt - loc).to_track_quat("-Z", "Y").to_euler()
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100


for v in VIEWS:
    frame(v)
    sc.render.filepath = f"{OUT}_{v}.png" if v == "thumb" else f"{OUT}_{v}.jpg"
    sc.render.image_settings.file_format = "PNG" if v == "thumb" else "JPEG"
    t = time.time(); bpy.ops.render.render(write_still=True); print("RENDER", v, round(time.time() - t, 1), "s")
print("TOTAL", round(time.time() - T0, 1), "s")
