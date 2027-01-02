"""Tackle Storm: making a place. Shapes with bevels, photo surfaces, leaves, and the light baked on.

Blender's axes are the rules' axes: x across, y up the screen, z height, metres. People in this game stand about
2.6 m tall, so everything is built S times life size.
Two pictures come out of a place: the GROUND seen straight down (photo surfaces painted together here in numpy, times the
light Blender worked out) and the THINGS (every solid thing in one mesh, its light and surface baked into one picture).
"""
import math, os, random
import bpy, numpy as np
from PIL import Image

S = 1.45
PACKS = []
RND = random.Random(4)
def rnd(a=0.0, b=1.0): return RND.uniform(a, b)
def find(name):
    for p in PACKS:
        if os.path.isdir(f"{p}/{name}"): return f"{p}/{name}"
    raise SystemExit(f"no pack {name}")
def lin(c):
    if isinstance(c, str): c = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def smooth(P, shut=False, n=5):
    """a soft curve through points"""
    m = len(P); out = []
    for i in range(m if shut else m - 1):
        a, b, c, d = (np.array(P[(i + j) % m if shut else min(max(i + j, 0), m - 1)], float) for j in (-1, 0, 1, 2))
        for t in np.arange(n) / n: out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out if shut else out + [tuple(P[-1])]
def start(threads=3):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.render.threads_mode = "FIXED"; sc.render.threads = threads; sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3; sc.cycles.transparent_max_bounces = 5; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .06; sc.render.use_persistent_data = False; sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False; sc.view_settings.view_transform = "Raw"; return sc

# ---------------------------------------------------------------- surfaces
MATS = {}
def mat(key, tex=None, size=2.0, tint=(1, 1, 1), glow=None, mix=0.0, bump=.5, dirt=.35, rough=.9):
    """`tex`: a photo surface, one repeat every `size` metres, laid on from all sides. `mix`: how much of the tint hides the photo. `dirt`: dark patches and worn edges. `glow`: gives light."""
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new(key); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = rough; b.inputs["Specular IOR Level"].default_value = .2; t = lin(tint) if isinstance(tint, str) else tint; out = None
    co = N.new("ShaderNodeTexCoord")
    if tex:
        d = find(f"tex_{tex}"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1 / size,) * 3; L.new(co.outputs["Object"], mp.inputs["Vector"]); i = N.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(f"{d}/Diffuse.jpg", check_existing=True); i.projection = "BOX"; i.projection_blend = .15; L.new(mp.outputs[0], i.inputs[0]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; L.new(i.outputs[0], x.inputs[6]); x.inputs[7].default_value = (*t, 1); out = x.outputs[2]
        if mix: g = N.new("ShaderNodeRGBToBW"); L.new(i.outputs[0], g.inputs[0]); r = N.new("ShaderNodeMath"); r.operation = "MULTIPLY_ADD"; L.new(g.outputs[0], r.inputs[0]); r.inputs[1].default_value = 1.1; r.inputs[2].default_value = .55; f = N.new("ShaderNodeMix"); f.data_type = "RGBA"; f.blend_type = "MULTIPLY"; f.inputs[0].default_value = 1; f.inputs[6].default_value = (*t, 1); L.new(r.outputs[0], f.inputs[7]); q = N.new("ShaderNodeMix"); q.data_type = "RGBA"; q.inputs[0].default_value = mix; L.new(out, q.inputs[6]); L.new(f.outputs[2], q.inputs[7]); out = q.outputs[2]
        if bump: u = N.new("ShaderNodeBump"); u.inputs["Strength"].default_value = bump; u.inputs["Distance"].default_value = .05; L.new(i.outputs[0], u.inputs["Height"]); L.new(u.outputs[0], b.inputs["Normal"])
    if dirt:
        n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = .9; n.inputs["Detail"].default_value = 8; L.new(co.outputs["Object"], n.inputs["Vector"]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .35; r.inputs[2].default_value = .7; r.inputs[3].default_value = 1 - dirt; r.inputs[4].default_value = 1.06; L.new(n.outputs[0], r.inputs[0]); g = N.new("ShaderNodeNewGeometry"); e = N.new("ShaderNodeMapRange"); e.inputs[1].default_value = .46; e.inputs[2].default_value = .56; e.inputs[3].default_value = 1 - dirt * .5; e.inputs[4].default_value = 1 + dirt * .55; L.new(g.outputs["Pointiness"], e.inputs[0]); mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; L.new(r.outputs[0], mu.inputs[0]); L.new(e.outputs[0], mu.inputs[1]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1
        if out: L.new(out, x.inputs[6])
        else: x.inputs[6].default_value = (*t, 1)
        L.new(mu.outputs[0], x.inputs[7]); out = x.outputs[2]
    if out: L.new(out, b.inputs["Base Color"])
    else: b.inputs["Base Color"].default_value = (*t, 1)
    if glow: b.inputs["Emission Color"].default_value = (*lin(glow[0]), 1); b.inputs["Emission Strength"].default_value = glow[1]
    MATS[key] = m; return m

# ---------------------------------------------------------------- shapes. Everything lands in THINGS
THINGS = []; LEAVES = []
def _add(o, m, bevel=0.0, smooth=False):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if bevel: q = o.modifiers.new("b", "BEVEL"); q.width = bevel; q.segments = 2 if bevel > .05 else 1; q.limit_method = "ANGLE"
    if smooth: o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    THINGS.append(o); return o
def _mesh(name, V, F): me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in V], [], F); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def box(m, x, y, z, w, d, h, a=0.0, bevel=.03, tilt=(0, 0)):
    """w, d, h are full sizes; z is the underside."""
    V = [(sx * w / 2, sy * d / 2, sz * h) for sz in (0, 1) for sy in (-1, 1) for sx in (-1, 1)]; o = _mesh("box", V, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]); o.location = (x, y, z); o.rotation_euler = (tilt[0], tilt[1], a); return _add(o, m, min(bevel, w / 4, d / 4, h / 4) if min(w, d, h) > .13 else 0)
def tube(m, x, y, z, r0, r1, h, n=14, a=0.0, bevel=.02, tilt=(0, 0), smooth=True):
    V = [(math.cos(i / n * 2 * math.pi) * q, math.sin(i / n * 2 * math.pi) * q, zz) for q, zz in ((max(r0, .001), 0), (max(r1, .001), h)) for i in range(n)]; o = _mesh("tube", V, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]); o.location = (x, y, z); o.rotation_euler = (tilt[0], tilt[1], a); _add(o, m, bevel)
    if smooth:
        for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o
def ball(m, x, y, z, r, rz=None, n=14, lump=0.0):
    R = max(4, n // 2 + 1); V = [(0, 0, 1)] + [(math.sin(j / R * math.pi) * math.cos(i / n * 2 * math.pi) * (k := 1 + rnd(-lump, lump)), math.sin(j / R * math.pi) * math.sin(i / n * 2 * math.pi) * k, math.cos(j / R * math.pi) * k) for j in range(1, R) for i in range(n)] + [(0, 0, -1)]; at = lambda j, i: 1 + (j - 1) * n + i % n; o = _mesh("ball", V, [(0, at(1, i), at(1, i + 1)) for i in range(n)] + [(at(j, i), at(j + 1, i), at(j + 1, i + 1), at(j, i + 1)) for j in range(1, R - 1) for i in range(n)] + [(len(V) - 1, at(R - 1, i + 1), at(R - 1, i)) for i in range(n)])
    o.scale = (r, r, rz or r); o.location = (x, y, z); return _add(o, m, 0, True)
def rail(m, pts, r=.05, n=6):
    for a, b in zip(pts, pts[1:]):
        v = np.subtract(b, a); l = float(np.linalg.norm(v)); tube(m, *a, r, r, l, n, math.atan2(v[1], v[0]), 0, (0, math.acos(max(-1, min(1, v[2] / l)))))
def prism(m, pts, z, h, bevel=.03):
    n = len(pts); return _add(_mesh("prism", [(*p, z) for p in pts] + [(*p, z + h) for p in pts], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]), m, bevel)
def gable(m, x, y, z, w, d, h, a=0.0, over=.3):
    """a pitched roof, ridge along x"""
    w, d = w / 2 + over, d / 2 + over; t = .16; V = [(-w, -d, 0), (w, -d, 0), (w, 0, h), (-w, 0, h), (-w, d, 0), (w, d, 0)]; V += [(q[0], q[1], q[2] + t) for q in V]; o = _mesh("roof", V, [(6, 7, 8, 9), (9, 8, 11, 10), (0, 3, 2, 1), (3, 4, 5, 2), (0, 1, 7, 6), (4, 10, 11, 5), (0, 6, 9, 3), (3, 9, 10, 4), (1, 2, 8, 7), (2, 5, 11, 8)]); o.location = (x, y, z); o.rotation_euler = (0, 0, a); return _add(o, m, .02)
def lumpy(m, x, y, w, d, h, a=0.0, n=18, k=.25):
    """a heap: snow, sand, earth"""
    V, F = [], []; ph = rnd(0, 9)
    for i in range(7):
        t = i / 6; r = math.cos(t * math.pi / 2) ** .8; zz = math.sin(t * math.pi / 2) ** 1.3 * h
        for j in range(n): an = j / n * 2 * math.pi; q = 1 + k * .5 * math.sin(an * 3 + ph + t) + k * .4 * math.sin(an * 5 - ph * 2); V.append((math.cos(an) * w * r * q, math.sin(an) * d * r * q, zz * (1 + k * .4 * math.sin(an * 2 + ph)) - .03 * (i == 0)))
    for i in range(6):
        for j in range(n): F.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    o = _mesh("heap", V, F); o.location = (x, y, 0); o.rotation_euler = (0, 0, a); return _add(o, m, 0, True)
MODELS = {}
def model(name, x, y, z=0.0, a=0.0, scale=S, tris=1500, tint=None, tilt=(0, 0), fit=None):
    """A scanned CC0 thing, made lighter. `fit`: make it this tall instead."""
    if name not in MODELS:
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{find('model_' + name)}/{name}.gltf"); new = [o for o in bpy.data.objects if o not in before]; me = [o for o in new if o.type == "MESH"]
        bpy.ops.object.select_all(action="DESELECT")
        for o in me:
            o.select_set(True)
            if o.data.shape_keys: o.shape_key_clear()
        bpy.context.view_layer.objects.active = me[0]
        if len(me) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM"); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for q in new:
            try:
                if q.type != "MESH": bpy.data.objects.remove(q)
            except ReferenceError: pass
        c = np.array([v.co for v in o.data.vertices]); lo, hi = c.min(0), c.max(0); o.data.transform(__import__("mathutils").Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
        if o.data.uv_layers: o.data.uv_layers[0].name = "src"
        for mt in o.data.materials:
            for nd in mt.node_tree.nodes:
                if nd.type == "TEX_IMAGE" and not nd.inputs[0].is_linked: u = mt.node_tree.nodes.new("ShaderNodeUVMap"); u.uv_map = "src"; mt.node_tree.links.new(u.outputs[0], nd.inputs[0])
                if nd.type == "BSDF_PRINCIPLED": [mt.node_tree.links.remove(l) for l in list(nd.inputs["Metallic"].links)]; nd.inputs["Metallic"].default_value = 0
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=.0004); bpy.ops.object.mode_set(mode="OBJECT"); k = tris / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))
        if k < 1: q = o.modifiers.new("d", "DECIMATE"); q.ratio = k; bpy.ops.object.modifier_apply(modifier="d")
        MODELS[name] = (o.data, float(hi[2] - lo[2])); bpy.data.objects.remove(o)
    me, tall = MODELS[name]; o = bpy.data.objects.new(name, me.copy()); bpy.context.scene.collection.objects.link(o); k = fit / tall if fit else scale; o.scale = (k, k, k); o.location = (x, y, z); o.rotation_euler = (tilt[0], tilt[1], a)
    if tint:
        for i, mt in enumerate(o.data.materials):
            t = mt.copy(); b = next(q for q in t.node_tree.nodes if q.type == "BSDF_PRINCIPLED"); ln = b.inputs["Base Color"].links
            if ln: x = t.node_tree.nodes.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*lin(tint), 1); src = ln[0].from_socket; t.node_tree.links.new(src, x.inputs[6]); t.node_tree.links.new(x.outputs[2], b.inputs["Base Color"])
            o.data.materials[i] = t
    THINGS.append(o); return o

# ---------------------------------------------------------------- leaves: little pictures on cards
LEAF = {"broad": (0, 0), "fir": (1, 0), "flower": (0, 1), "blossom": (1, 1)}
def leaf_picture(path, n=512):
    """Four clumps in one picture, drawn leaf by leaf: broad leaves, fir twigs, flowers, heather."""
    from PIL import ImageDraw
    R = random.Random(9); k = 3; im = Image.new("RGBA", (n * k // 2 * 2, n * k // 2 * 2), (0, 0, 0, 0)); h = n * k // 2
    def leaf(d, x, y, l, w, a, c, rib):
        P = [];
        for i in range(13): t = i / 12; P.append((t * l, math.sin(t * math.pi) ** .8 * w))
        for i in range(12, -1, -1): t = i / 12; P.append((t * l, -math.sin(t * math.pi) ** .8 * w))
        P = [(x + px * math.cos(a) - py * math.sin(a), y + px * math.sin(a) + py * math.cos(a)) for px, py in P]; d.polygon(P, fill=c); d.line([P[0], P[12]], fill=rib, width=max(1, int(l * .03)))
    for name, (cx, cy) in LEAF.items():
        t = Image.new("RGBA", (h, h), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
        if name == "fir":
            for j in range(9):
                a = -math.pi / 2 + (j - 4) * .34; L = h * (.47 - abs(j - 4) * .03); x0, y0 = h / 2, h * .93
                for q in range(90): u = q / 90; x, y = x0 + math.cos(a) * L * u * 1.7, y0 + math.sin(a) * L * u * 1.7; l = h * .085 * (1.15 - u * .8); v = R.uniform(.55, 1.15); c = (int(120 * v), int(160 * v), int(118 * v), 255); [d.line([(x, y), (x + math.cos(a + s * .8) * l, y + math.sin(a + s * .8) * l)], fill=c, width=k * 2) for s in (-1, 1)]
        else:
            for i in range(150 if name == "broad" else 110):
                f = i / 150; r = h * .40 * math.sqrt(R.random()); an = R.random() * 6.283; x, y = h / 2 + math.cos(an) * r, h / 2 + math.sin(an) * r; v = .5 + .55 * f + R.uniform(-.1, .1); a = an + R.uniform(-1, 1); l = h * R.uniform(.09, .15); leaf(d, x - math.cos(a) * l / 2, y - math.sin(a) * l / 2, l, l * .3, a, (int(150 * v), int(178 * v), int(110 * v), 255), (int(190 * v), int(210 * v), int(150 * v), 255))
            if name != "broad":
                for i in range(34 if name == "flower" else 70):
                    r = h * .38 * math.sqrt(R.random()); an = R.random() * 6.283; x, y = h / 2 + math.cos(an) * r, h / 2 + math.sin(an) * r; q = h * (.045 if name == "flower" else .028); v = R.uniform(.85, 1)
                    for p in range(5): b = p * 1.257 + an; d.ellipse([x + math.cos(b) * q * .8 - q * .62, y + math.sin(b) * q * .8 - q * .62, x + math.cos(b) * q * .8 + q * .62, y + math.sin(b) * q * .8 + q * .62], fill=(int(255 * v), int(245 * v), int(250 * v), 255))
                    d.ellipse([x - q * .4, y - q * .4, x + q * .4, y + q * .4], fill=(250, 200, 60, 255))
        im.paste(t, (cx * h, cy * h))
    im = im.resize((n, n), Image.LANCZOS); a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255; s = a[..., :3] * al
    for _ in range(6): # colour runs out under the see-through part, so no dark rims
        w = np.maximum(al, 1e-3); q = sum(np.roll(s, p, (0, 1)) for p in ((1, 0), (-1, 0), (0, 1), (0, -1))); ww = sum(np.roll(al, p, (0, 1)) for p in ((1, 0), (-1, 0), (0, 1), (0, -1))); fill = al < .02; s = np.where(fill, q / np.maximum(ww, 1e-3) * .02, s); al = np.where(fill & (ww > .01), .02, al)
    rgb = np.clip(s / np.maximum(al, 1e-3), 0, 255); Image.fromarray(np.dstack([rgb, a[..., 3]]).astype(np.uint8)).save(path)
def leaves(kind, cards, tint):
    """cards: (place, out, up, size). Flat pictures that face every way; `out` is which way is outside, for soft light."""
    V, F, U, C, D = [], [], [], [], []; cx, cy = LEAF[kind]
    for p, out, size, c in cards:
        out = np.asarray(out, float); out /= np.linalg.norm(out) + 1e-9; f = out * .6 + np.array([rnd(-1, 1), rnd(-1, 1), rnd(-.2, 1.1)]); f /= np.linalg.norm(f); s = np.cross(f, [0, 0, 1]); s /= np.linalg.norm(s) + 1e-9; u = np.cross(s, f)
        if kind != "fir": r = rnd(0, 6.28); s, u = s * math.cos(r) + u * math.sin(r), u * math.cos(r) - s * math.sin(r)
        else: s = np.cross(out, [0, 0, 1]); s /= np.linalg.norm(s) + 1e-9; u = out * .93 + np.array([0, 0, -.38]); u /= np.linalg.norm(u)
        b = len(V); p = np.asarray(p, float); o = p - u * size * (.5 if kind != "fir" else 0)
        for i, j in ((-1, 0), (1, 0), (1, 1), (-1, 1)): V.append(o + s * size * .5 * i + u * size * j); U.append(((cx + .5 + .49 * i) / 2, 1 - (cy + 1 - (.01 + .98 * j)) / 2)); C.append((*[a * c for a in lin(tint)], 1)); D.append((*(out * .5 + .5), 1))
        F.append((b, b + 1, b + 2, b + 3))
    o = _mesh("leaves", V, F); uv = o.data.uv_layers.new(name="uv"); [setattr(uv.data[l], "uv", U[o.data.loops[l].vertex_index]) for l in range(len(o.data.loops))]; t = o.data.color_attributes.new("tint", "FLOAT_COLOR", "POINT"); t.data.foreach_set("color", np.asarray(C, np.float32).ravel()); t = o.data.color_attributes.new("out", "FLOAT_COLOR", "POINT"); t.data.foreach_set("color", np.asarray(D, np.float32).ravel()); LEAVES.append(o); return o
def crown(x, y, z, r, h, tint="#7fae3c", n=150, kind="broad", size=1.7):
    """a tree's head: lumps of leaves, darker inside"""
    L = [(rnd(-.5, .5) * r, rnd(-.5, .5) * r, rnd(-.28, .4) * h, rnd(.45, .7)) for _ in range(8)] + [(0, 0, .1 * h, .75)]; C = []
    for i in range(n): q = L[i % len(L)]; d = np.array([rnd(-1, 1), rnd(-1, 1), rnd(-.7, 1)]); d /= np.linalg.norm(d); p = np.array([x + q[0], y + q[1], z + q[2]]) + d * np.array([r, r, h * .62]) * q[3] * rnd(.72, 1); C.append((p, p - np.array([x, y, z - h * .3]), size * rnd(.75, 1.2), rnd(.8, 1.2)))
    return leaves(kind, C, tint)

# ---------------------------------------------------------------- light
def sun(toward, strength, colour, soft=1.5):
    """toward: where the light comes from"""
    d = bpy.data.lights.new("sun", "SUN"); d.energy = strength; d.color = lin(colour) if isinstance(colour, str) else colour; d.angle = math.radians(soft); o = bpy.data.objects.new("sun", d); bpy.context.scene.collection.objects.link(o); o.rotation_euler = __import__("mathutils").Vector(toward).to_track_quat("Z", "Y").to_euler()
def lamp(x, y, z, power, colour, r=.3): d = bpy.data.lights.new("lamp", "POINT"); d.energy = power; d.color = lin(colour); d.shadow_soft_size = r; o = bpy.data.objects.new("lamp", d); bpy.context.scene.collection.objects.link(o); o.location = (x, y, z)
def panel(x, y, z, w, h, power, colour, at): d = bpy.data.lights.new("panel", "AREA"); d.shape = "RECTANGLE"; d.size = w; d.size_y = h; d.energy = power; d.color = lin(colour); o = bpy.data.objects.new("panel", d); bpy.context.scene.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = __import__("mathutils").Vector((x - at[0], y - at[1], z - at[2])).to_track_quat("Z", "Y").to_euler()
def sky(top, low, strength):
    """blue from above, warmer round the edge"""
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; b = N["Background"]; b.inputs[1].default_value = strength; c = N.new("ShaderNodeTexCoord"); s = N.new("ShaderNodeSeparateXYZ"); L.new(c.outputs["Generated"], s.inputs[0]); r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = (*lin(low), 1); r.color_ramp.elements[1].color = (*lin(top), 1); r.color_ramp.elements[1].position = .55; L.new(s.outputs[2], r.inputs[0]); L.new(r.outputs[0], b.inputs[0])

# ---------------------------------------------------------------- baking
def film(x, ev=1.0, sat=1.08, warm=(1, 1, 1)):
    """light to picture: soft shoulder, a touch more colour, then the screen's own curve"""
    x = np.maximum(x * ev * np.asarray(warm, np.float32), 0); l = (x @ np.array([.2126, .7152, .0722], np.float32))[..., None]; x = np.maximum(l + (x - l) * sat, 0); y = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14); y = np.clip(y, 0, 1); return np.where(y <= .0031308, y * 12.92, 1.055 * np.power(np.maximum(y, 1e-6), 1 / 2.4) - .055)
def pixels(im): a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[::-1].copy()
def floor_light(work, win, ppm, samples):
    """what the light does to white ground, seen from straight above. `win`: x0, y0, x1, y1"""
    sc = bpy.context.scene; x0, y0, x1, y1 = win; bpy.ops.mesh.primitive_plane_add(size=2); f = bpy.context.object; f.scale = ((x1 - x0) / 2 + 60, (y1 - y0) / 2 + 60, 1); f.location = ((x0 + x1) / 2, (y0 + y1) / 2, 0); m = bpy.data.materials.new("white"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (.5, .5, .5, 1); b.inputs["Roughness"].default_value = 1; b.inputs["Specular IOR Level"].default_value = 0; f.data.materials.append(m)
    for o in THINGS + LEAVES: o.visible_camera = False
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = max(x1 - x0, y1 - y0); c.clip_end = 300; o = bpy.data.objects.new("c", c); sc.collection.objects.link(o); o.location = ((x0 + x1) / 2, (y0 + y1) / 2, 100); sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = int((x1 - x0) * ppm), int((y1 - y0) * ppm); sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"; sc.render.filepath = f"{work}.exr"; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f"{work}.exr", check_existing=False); im.colorspace_settings.name = "Non-Color"; a = pixels(im)[..., :3] * 2
    for o in THINGS + LEAVES: o.visible_camera = True
    f.hide_set(False); return a, f
def join():
    dg = bpy.context.evaluated_depsgraph_get(); bpy.ops.object.select_all(action="DESELECT")
    for o in THINGS:
        o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH"); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o
def bake_things(size, samples, light=768, margin=4):
    """One mesh, one picture: surface and light together."""
    sc = bpy.context.scene; o = join(); me = o.data; bake = me.uv_layers.new(name="bake"); me.uv_layers.active = bake; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.mesh.select_all(action="DESELECT"); bpy.context.tool_settings.mesh_select_mode = (False, False, True); bpy.ops.object.mode_set(mode="OBJECT"); nr = np.empty(len(me.polygons) * 3, np.float32); me.polygons.foreach_get("normal", nr); nr = nr.reshape(-1, 3); ct = np.empty(len(me.polygons) * 3, np.float32); me.polygons.foreach_get("center", ct); ct = ct.reshape(-1, 3); see = (nr @ np.array([0, -.5, .87], np.float32) > -.3) & (ct[:, 2] > -.02); me.polygons.foreach_set("select", see); me.uv_layers["bake"].data.foreach_set("uv", np.full(len(me.loops) * 2, -1, np.float32)); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=2.6 / size, area_weight=0, correct_aspect=False); bpy.ops.object.mode_set(mode="OBJECT")
    b = sc.render.bake; b.use_pass_glossy = b.use_pass_transmission = False; b.margin_type = "EXTEND"; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    def one(kind, px, spp, direct, colour, emit=False):
        im = bpy.data.images.new("bake", px, px, float_buffer=True)
        for m in me.materials:
            n = m.node_tree.nodes.get("baketo") or m.node_tree.nodes.new("ShaderNodeTexImage"); n.name = "baketo"; n.image = im; m.node_tree.nodes.active = n
        sc.cycles.samples = spp; b.use_pass_direct = b.use_pass_indirect = direct; b.use_pass_color = colour; bpy.ops.object.bake(type=kind, use_clear=True, margin=margin if px == size else 2); a = pixels(im)[..., :3]; bpy.data.images.remove(im); return a
    # the surface in full, the light coarser and smoothed: light is soft, and it is the light that takes the time
    L = calm(calm(one("DIFFUSE", light, samples, True, False))); L = np.dstack([np.asarray(Image.fromarray(L[..., i]).resize((size, size), Image.BICUBIC)) for i in range(3)]); return o, one("DIFFUSE", size, 4, False, True) * np.maximum(L, 0) + one("EMIT", size, 1, False, False)
def calm(a):
    """single bright or dark specks out of a baked picture"""
    b = np.sort(np.stack([np.roll(a, p, (0, 1)) for p in ((1, 0), (-1, 0), (0, 1), (0, -1))]), 0); return np.clip(a, b[0], b[3])
def leaf_mat(path):
    m = bpy.data.materials.new("leaf"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; i = N.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(path); u = N.new("ShaderNodeUVMap"); u.uv_map = "uv"; L.new(u.outputs[0], i.inputs[0]); t = N.new("ShaderNodeAttribute"); t.attribute_name = "tint"; x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; L.new(i.outputs[0], x.inputs[6]); L.new(t.outputs[0], x.inputs[7]); L.new(x.outputs[2], b.inputs["Base Color"]); L.new(i.outputs[1], b.inputs["Alpha"]); b.inputs["Roughness"].default_value = 1
    for o in LEAVES: o.data.materials.append(m)
def bake_leaves(samples):
    """light for every corner of every card, felt by a speck of white that faces the way the clump does (the corners themselves are see-through)"""
    if not LEAVES: return None
    bpy.ops.object.select_all(action="DESELECT")
    for o in LEAVES: o.select_set(True)
    bpy.context.view_layer.objects.active = LEAVES[0]; bpy.ops.object.join() if len(LEAVES) > 1 else None; o = LEAVES[0]; me = o.data; n = len(me.vertices); V = np.empty(n * 3, np.float32); me.vertices.foreach_get("co", V); V = V.reshape(-1, 4, 3); mid = V.mean(1, keepdims=True); W = np.empty(n * 4, np.float32); me.color_attributes["out"].data.foreach_get("color", W); W = W.reshape(-1, 4, 4)[..., :3] * 2 - 1; W[..., 2] += .25; W /= np.linalg.norm(W, axis=2, keepdims=True) + 1e-6; P = (mid + (V - mid) * .7 + W * .12).reshape(-1, 3); W = W.reshape(-1, 3); a = np.cross(W, [.31, .2, .93]); a /= np.linalg.norm(a, axis=1, keepdims=True) + 1e-6; c = np.cross(W, a); k = .02; T = np.stack([P + a * k, P - a * k * .5 + c * k * .87, P - a * k * .5 - c * k * .87], 1).reshape(-1, 3)
    pm = bpy.data.meshes.new("specks"); pm.from_pydata(T.tolist(), [], [(i * 3, i * 3 + 1, i * 3 + 2) for i in range(n)]); po = bpy.data.objects.new("specks", pm); bpy.context.scene.collection.objects.link(po); m = bpy.data.materials.new("speck"); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.8, .8, .8, 1); pm.materials.append(m)
    for q in ("visible_shadow", "visible_diffuse", "visible_glossy", "visible_transmission"): setattr(po, q, False)
    t = pm.color_attributes.new("bake", "FLOAT_COLOR", "POINT"); pm.color_attributes.active_color = t; bpy.ops.object.select_all(action="DESELECT"); po.select_set(True); bpy.context.view_layer.objects.active = po; bpy.context.scene.cycles.samples = samples; b = bpy.context.scene.render.bake; bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS"); c = np.empty(n * 12, np.float32); pm.color_attributes["bake"].data.foreach_get("color", c); return o, c.reshape(n, 3, 4)[..., :3].mean(1)

# ---------------------------------------------------------------- the ground, painted
class Ground:
    def __init__(self, win, ppm, seed=1):
        self.win, self.ppm = win, ppm; x0, y0, x1, y1 = win; w, h = int((x1 - x0) * ppm), int((y1 - y0) * ppm); self.X, self.Y = np.meshgrid(np.linspace(x0, x1, w, endpoint=False, dtype=np.float32) + .5 / ppm, np.linspace(y1, y0, h, endpoint=False, dtype=np.float32) - .5 / ppm); self.R = np.random.default_rng(seed); self.c = None; self.n = np.zeros((h, w, 2), np.float32); self.special = np.ones((h, w), np.float32)
    def _quick(self, f, step=4):
        """smooth things worked out on every 4th dot and filled in between: same picture, a sixteenth of the sums"""
        h, w = self.X.shape; x, y = self.X, self.Y; self.X, self.Y = x[::step, ::step], y[::step, ::step]
        try: a = f()
        finally: self.X, self.Y = x, y
        v, u = np.arange(h, dtype=np.float32) / step, np.arange(w, dtype=np.float32) / step; a = np.pad(a, ((0, 1), (0, 1)), "edge"); i, j = np.minimum(v.astype(int), a.shape[0] - 2), np.minimum(u.astype(int), a.shape[1] - 2); fv, fu = (v - i).astype(np.float32)[:, None], (u - j).astype(np.float32)[None]; r = a[:, j] * (1 - fu) + a[:, j + 1] * fu; return (r[i] * (1 - fv) + r[i + 1] * fv).astype(np.float32)
    def noise(self, size, octaves=4, seed=0): return self._quick(lambda: self._noise(size, octaves, seed))
    def _noise(self, size, octaves, seed):
        """0 to 1, blobs about `size` metres"""
        R = np.random.default_rng(seed + 100); out = np.zeros_like(self.X); amp, tot = 1.0, 0.0
        for o in range(octaves):
            g = R.random((64, 64), np.float32); u, v = self.X / size + 31.7 * o, self.Y / size + 17.3 * o; i, j = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u - i, v - j; fu = fu * fu * (3 - 2 * fu); fv = fv * fv * (3 - 2 * fv); q = lambda a, b: g[b % 64, a % 64]; out += amp * ((q(i, j) * (1 - fu) + q(i + 1, j) * fu) * (1 - fv) + (q(i, j + 1) * (1 - fu) + q(i + 1, j + 1) * fu) * fv); tot += amp; amp *= .5; size /= 2
        return out / tot
    def _photo(self, tex, size, turn, name="Diffuse"):
        a = np.asarray(Image.open(f"{find('tex_' + tex)}/{name}.jpg").convert("RGB")).astype(np.float32) / 255; n = a.shape[0]
        step = self.ppm * size / n
        if step < 1: a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((max(8, int(n * step)),) * 2, Image.LANCZOS)).astype(np.float32) / 255; n = a.shape[0]
        c, s = math.cos(turn), math.sin(turn); u, v = (self.X * c + self.Y * s) / size, (-self.X * s + self.Y * c) / size; return a[(np.floor(-v * n).astype(int) % n), (np.floor(u * n).astype(int) % n)]
    def photo(self, tex, size, tint=(1, 1, 1), turn=.0, twice=True, relief=1.0, flat=0.0):
        """(colour, tilt): a photo surface; laid twice at different turns and blended so the repeat never shows. `flat`: pull it towards its own average"""
        d = lambda q, t: np.where((p := self._photo(tex, q, t)) <= .04045, p / 12.92, ((p + .055) / 1.055) ** 2.4); a = d(size, turn); n = self._photo(tex, size, turn, "nor_gl")[..., :2] * 2 - 1
        if twice: k = np.clip((self.noise(size * 2.3, 3, 5) - .42) * 7, 0, 1)[..., None]; a = a * (1 - k) + d(size * 1.37, turn + 1.1) * k; n = n * (1 - k)
        if flat: a = a * (1 - flat) + a.mean((0, 1)) * flat
        return a * np.asarray(lin(tint) if isinstance(tint, str) else tint, np.float32), n * relief
    def lay(self, photo, mask=None):
        a, n = photo if isinstance(photo, tuple) else (np.broadcast_to(np.asarray(lin(photo) if isinstance(photo, str) else photo, np.float32), (*self.X.shape, 3)), 0)
        if self.c is None: self.c, self.n = a.astype(np.float32).copy(), (n + np.zeros_like(self.n)).astype(np.float32); return
        m = (np.ones_like(self.X) if mask is None else np.clip(mask, 0, 1))[..., None]; self.c = self.c * (1 - m) + a * m; self.n = self.n * (1 - m) + n * m
    def mul(self, k): self.c = self.c * (k[..., None] if k.ndim == 2 else k)
    # masks, all 1 inside with a soft edge `e` metres wide
    def soft(self, d, e=.08): return np.clip(.5 - d / (2 * e), 0, 1)
    def circle(self, x, y, r): return np.hypot(self.X - x, self.Y - y) - r
    def rect(self, x, y, w, d, a=0.0, r=0.0): c, s = math.cos(a), math.sin(a); u, v = np.abs((self.X - x) * c + (self.Y - y) * s) - w + r, np.abs(-(self.X - x) * s + (self.Y - y) * c) - d + r; return np.hypot(np.maximum(u, 0), np.maximum(v, 0)) + np.minimum(np.maximum(u, v), 0) - r
    def line(self, pts, shut=False): return self._quick(lambda: self._line(pts, shut))
    def _line(self, pts, shut=False):
        """how far from a line through points"""
        d = np.full_like(self.X, 1e9); P = list(pts) + ([pts[0]] if shut else [])
        for (ax, ay), (bx, by) in zip(P, P[1:]): ux, uy = bx - ax, by - ay; k = np.clip(((self.X - ax) * ux + (self.Y - ay) * uy) / (ux * ux + uy * uy), 0, 1); d = np.minimum(d, np.hypot(self.X - ax - ux * k, self.Y - ay - uy * k))
        return d
    def poly(self, pts): return self._quick(lambda: self._poly(pts))
    def _poly(self, pts):
        """below 0 inside"""
        on = np.zeros(self.X.shape, bool); j = len(pts) - 1
        for i in range(len(pts)):
            (ax, ay), (bx, by) = pts[i], pts[j]
            if ay != by: on ^= ((ay > self.Y) != (by > self.Y)) & (self.X < (bx - ax) * (self.Y - ay) / (by - ay) + ax)
            j = i
        d = self._line(pts, True); return np.where(on, -d, d)
    def scatter(self, n, r, where=None, seed=3, e=.5):
        """spots lying about: petals, leaves, litter. Gives a mask"""
        R = np.random.default_rng(seed); m = np.zeros_like(self.X); h, w = self.X.shape
        for _ in range(n):
            x, y = R.random() * w, R.random() * h; q = r * self.ppm * (.6 + .8 * R.random()); a = R.random() * 3.14; k = int(q + 2); i, j = int(x), int(y)
            if i < k or j < k or i >= w - k or j >= h - k or (where is not None and where[j, i] < .5): continue
            yy, xx = np.mgrid[-k:k + 1, -k:k + 1]; u, v = xx * math.cos(a) + yy * math.sin(a), -xx * math.sin(a) + yy * math.cos(a); m[j - k:j + k + 1, i - k:i + k + 1] = np.maximum(m[j - k:j + k + 1, i - k:i + k + 1], np.clip((q - np.hypot(u, v * 1.9)) * e + .5, 0, 1))
        return m
    def marking(self, mask, colour="#f4f2e6", worn=.45, seed=2): k = np.clip((self.noise(1.1, 4, seed) - worn + .28) * 4, 0, 1); self.lay(colour, mask * k * .92)
    def pitch(self, x, y, w, l, col="#f4f2e6", worn=.45, t=.11, a=0.0):
        """an old pitch's lines, w across and l along y (full sizes)"""
        m = np.zeros_like(self.X); add = lambda d: np.maximum(m, self.soft(np.abs(d) - t, .05)); m = add(self.rect(x, y, w / 2, l / 2)); m = add(self.circle(x, y, 6)); inn = self.rect(x, y, w / 2, l / 2) < 0; m = np.maximum(m, self.soft(np.abs(self.Y - y) - t, .05) * inn)
        for s in (-1, 1): m = np.maximum(m, self.soft(np.abs(self.rect(x, y + s * (l / 2 - 5.5), 11, 5.5)) - t, .05)); m = np.maximum(m, self.soft(np.abs(self.rect(x, y + s * (l / 2 - 2.3), 5.5, 2.3)) - t, .05)); m = np.maximum(m, self.soft(self.circle(x, y + s * (l / 2 - 8), .22), .05))
        m = np.maximum(m, self.soft(self.circle(x, y, .28), .05)); self.marking(m, col, worn)
    def finish(self, light, toward, ev, sat, warm=(1, 1, 1), bumps=.55):
        """surface times light, small bumps lit from the sun's side"""
        h, w = self.X.shape; L = np.dstack([np.asarray(Image.fromarray(light[..., i]).resize((w, h), Image.BICUBIC)) for i in range(3)]); k = 1 + bumps * (self.n[..., 0] * toward[0] + self.n[..., 1] * toward[1]); return film(self.c * np.maximum(L, 0) * np.clip(k, .35, 1.8)[..., None], ev, sat, warm)
