"""Shared pieces for the new look: ball, net, goal, grass, backdrop. Blender (bpy) + numpy."""
import bpy, math, random, numpy as np
from mathutils import Vector

def reset(w, h, spp, threads=4, transparent=False, exposure=0.0, look="AgX - Medium High Contrast"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"
    s.cycles.samples = spp; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = 0.02
    s.cycles.use_denoising = True; s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces = 6; s.cycles.diffuse_bounces = 3; s.cycles.glossy_bounces = 3; s.cycles.transparent_max_bounces = 16
    s.cycles.sample_clamp_indirect = 4.0; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
    s.render.threads_mode = "FIXED"; s.render.threads = threads
    s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100
    s.render.film_transparent = transparent
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    s.view_settings.view_transform = "AgX"
    try: s.view_settings.look = look
    except Exception as e: print("look", e)
    s.view_settings.exposure = exposure
    w_ = bpy.data.worlds.new("w"); s.world = w_; w_.use_nodes = True
    return s

def world(col, strength):
    n = bpy.context.scene.world.node_tree.nodes["Background"]
    n.inputs[0].default_value = (*col, 1); n.inputs[1].default_value = strength

def mat(name, col=(1, 1, 1), rough=0.5, spec=0.5, coat=0.0, emit=None, power=0.0, metal=0.0, sheen=0.0, sub=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = spec; b.inputs["Coat Weight"].default_value = coat; b.inputs["Metallic"].default_value = metal
    b.inputs["Sheen Weight"].default_value = sheen
    if emit: b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = power
    return m

def obj(name, me, m=None, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = loc
    if m and not me.materials: me.materials.append(m)
    return o

def mesh(name, v, f, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], [tuple(q) for q in f]); me.update()
    if smooth: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return me

def tube(name, pts, r, m, res=3, cyclic=False):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = res
    for line in (pts if isinstance(pts[0][0], (list, tuple, np.ndarray)) else [pts]):
        sp = cu.splines.new("POLY"); sp.points.add(len(line) - 1); sp.use_cyclic_u = cyclic
        for p, q in zip(sp.points, line): p.co = (*q, 1)
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m)
    return o

def ribbon(name, pts, w, m, across):
    """A flat tape along pts, w wide, lying in the plane that has `across` in it."""
    v, f = [], []; a = Vector(across).normalized() * (w / 2)
    for p in pts: p = Vector(p); v += [p - a, p + a]
    for i in range(len(pts) - 1): f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    return obj(name, mesh(name, v, f), m)

# ── the ball: 12 pentagons, 20 hexagons, real grooves ──
def ball(loc, r=0.11, rot=(0.3, 0.5, 0.2), white=(0.86, 0.87, 0.88), dark=(0.012, 0.013, 0.017), sub=7):
    P = (1 + 5 ** 0.5) / 2
    ico = np.array([(0, a, b * P) for a in (-1, 1) for b in (-1, 1)] + [(a, b * P, 0) for a in (-1, 1) for b in (-1, 1)] + [(b * P, 0, a) for a in (-1, 1) for b in (-1, 1)], float)
    d = np.linalg.norm(ico[:, None] - ico[None], axis=2); hexes = []
    for i in range(12):
        for j in range(i + 1, 12):
            for k in range(j + 1, 12):
                if abs(d[i, j] - 2) < 1e-6 and abs(d[j, k] - 2) < 1e-6 and abs(d[i, k] - 2) < 1e-6: hexes.append(ico[i] + ico[j] + ico[k])
    n = np.vstack([ico, np.array(hexes)]); n /= np.linalg.norm(n, axis=1)[:, None]
    inr = np.array([2.32744] * 12 + [2.26728] * 20)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1); o = bpy.context.object; me = o.data
    co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); co /= np.linalg.norm(co, axis=1)[:, None]
    s = (co @ n.T) / inr; so = np.sort(s, axis=1); gap = (so[:, -1] - so[:, -2]) * 2.3
    groove = np.exp(-(gap / 0.016) ** 2); puff = 1 - np.exp(-gap / 0.09)
    out = co * (r * (1 - 0.014 * groove + 0.010 * puff))[:, None]
    me.vertices.foreach_set("co", out.ravel()); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    fc = np.zeros(len(me.polygons) * 3); me.polygons.foreach_get("center", fc); fc = fc.reshape(-1, 3); fc /= np.linalg.norm(fc, axis=1)[:, None]
    pent = np.argmax((fc @ n.T) / inr, axis=1) < 12
    me.materials.append(mat("ballW", white, 0.32, 0.5, coat=0.35)); me.materials.append(mat("ballK", dark, 0.28, 0.5, coat=0.4))
    me.polygons.foreach_set("material_index", pent.astype(np.int32)); me.update()
    o.location = loc; o.rotation_euler = rot; o.name = "ball"
    return o

# ── grass: real blades, mown in stripes ──
def grass(x0, x1, y0, y1, step=0.2, blades=420, high=0.032, kinds=14, stripe=None, paint=None, seed=3, green=((0.035, 0.125, 0.012), (0.075, 0.21, 0.022)), under=(0.012, 0.03, 0.006), rough=0.38, axis="y", lean=0.55):
    """paint(nodes, links, x, y) -> a socket 0..1: where there is white line paint."""
    rnd = np.random.default_rng(seed); random.seed(seed)
    m = bpy.data.materials.new("grass"); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough; b.inputs["Specular IOR Level"].default_value = 0.45
    info = N.new("ShaderNodeObjectInfo"); geo = N.new("ShaderNodeNewGeometry"); sep = N.new("ShaderNodeSeparateXYZ"); L.new(geo.outputs["Position"], sep.inputs[0])
    noise = N.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 1.7; noise.inputs["Detail"].default_value = 5; L.new(geo.outputs["Position"], noise.inputs["Vector"])
    ramp = N.new("ShaderNodeMix"); ramp.data_type = "RGBA"; ramp.inputs[6].default_value = (*green[0], 1); ramp.inputs[7].default_value = (*green[1], 1)
    add = N.new("ShaderNodeMath"); add.operation = "ADD"; mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 0.35
    L.new(info.outputs["Random"], mul.inputs[0]); L.new(noise.outputs[0], add.inputs[0]); L.new(mul.outputs[0], add.inputs[1])
    sub = N.new("ShaderNodeMath"); sub.operation = "SUBTRACT"; sub.inputs[1].default_value = 0.2; sub.use_clamp = True; L.new(add.outputs[0], sub.inputs[0]); L.new(sub.outputs[0], ramp.inputs[0])
    col = ramp.outputs[2]
    if paint:
        p = paint(N, L, sep.outputs[0], sep.outputs[1]); mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; L.new(p, mx.inputs[0]); L.new(col, mx.inputs[6]); mx.inputs[7].default_value = (0.78, 0.8, 0.78, 1); col = mx.outputs[2]
    L.new(col, b.inputs["Base Color"])
    tr = N.new("ShaderNodeBsdfTranslucent"); L.new(col, tr.inputs[0]); ms = N.new("ShaderNodeMixShader"); ms.inputs[0].default_value = 0.28; L.new(b.outputs[0], ms.inputs[1]); L.new(tr.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], N["Material Output"].inputs[0])
    clumps = []
    for k in range(kinds):
        px = rnd.uniform(-step * 0.62, step * 0.62, blades); py = rnd.uniform(-step * 0.62, step * 0.62, blades)
        h = high * rnd.uniform(0.65, 1.15, blades); w = rnd.uniform(0.0016, 0.0030, blades); a = rnd.uniform(0, 6.283, blades)
        dirx = rnd.normal(0, 0.35, blades); diry = lean + rnd.normal(0, 0.35, blades)
        ex, ey = np.cos(a) * w, np.sin(a) * w; v = np.zeros((blades, 5, 3)); 
        v[:, 0] = np.c_[px - ex, py - ey, 0 * h]; v[:, 1] = np.c_[px + ex, py + ey, 0 * h]
        mx_, my_ = px + dirx * h * 0.35, py + diry * h * 0.35
        v[:, 2] = np.c_[mx_ - ex * 0.8, my_ - ey * 0.8, h * 0.6]; v[:, 3] = np.c_[mx_ + ex * 0.8, my_ + ey * 0.8, h * 0.6]
        v[:, 4] = np.c_[px + dirx * h, py + diry * h, h * 0.95]
        base = np.arange(blades)[:, None] * 5
        faces = [tuple(q) for q in (base + np.array([0, 1, 3, 2]))] + [tuple(q) for q in (base + np.array([2, 3, 4]))]
        me = mesh(f"clump{k}", v.reshape(-1, 3), faces, True); me.materials.append(m); clumps.append(me)
    xs = np.arange(x0, x1, step); ys = np.arange(y0, y1, step); col_ = bpy.context.scene.collection
    for x in xs:
        for y in ys:
            o = bpy.data.objects.new("g", random.choice(clumps)); o.location = (x + rnd.uniform(-.03, .03), y + rnd.uniform(-.03, .03), 0)
            turn = 0.0
            if stripe: t = (y if axis == "y" else x); turn = 0 if math.floor(t / stripe) % 2 else math.pi
            o.rotation_euler = (0, 0, turn + (math.pi / 2 if axis == "x" and False else 0) + rnd.uniform(-.25, .25)); o.scale = (1, 1, rnd.uniform(.85, 1.12)); col_.objects.link(o)
    pl = mesh("soil", [(x0 - 3, y0 - 3, 0.002), (x1 + 3, y0 - 3, 0.002), (x1 + 3, y1 + 3, 0.002), (x0 - 3, y1 + 3, 0.002)], [(0, 1, 2, 3)]); obj("soil", pl, mat("soil", under, 0.9, 0.2))
    return m

def band(N, L, s, lo, hi, soft=0.004):
    """1 where lo < s < hi."""
    mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = lo - soft; mr.inputs[2].default_value = lo + soft; L.new(s, mr.inputs[0])
    m2 = N.new("ShaderNodeMapRange"); m2.inputs[1].default_value = hi + soft; m2.inputs[2].default_value = hi - soft; L.new(s, m2.inputs[0])
    m = N.new("ShaderNodeMath"); m.operation = "MULTIPLY"; L.new(mr.outputs[0], m.inputs[0]); L.new(m2.outputs[0], m.inputs[1]); return m.outputs[0]
def both(N, L, a, b, op="MULTIPLY"):
    m = N.new("ShaderNodeMath"); m.operation = op; L.new(a, m.inputs[0]); L.new(b, m.inputs[1]); return m.outputs[0]

def area(loc, look, size, power, col=(1, 1, 1), spread=math.pi):
    l = bpy.data.lights.new("a", "AREA"); l.energy = power; l.size = size; l.color = col; l.spread = spread
    o = bpy.data.objects.new("a", l); bpy.context.scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o

def camera(loc, look, width_at, dist, shift=(0, 0), dof=None, f=2.8):
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); s = bpy.context.scene; s.collection.objects.link(o); s.camera = o
    o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    c.sensor_fit = "HORIZONTAL"; c.sensor_width = 36; c.lens = 36 * dist / width_at; c.shift_x, c.shift_y = shift; c.clip_end = 500
    if dof: c.dof.use_dof = True; c.dof.focus_distance = dof; c.dof.aperture_fstop = f
    return o

def picture(name, img, w, h, loc, rot=(math.pi / 2, 0, 0), power=1.0):
    """An emissive picture plane."""
    H, W = img.shape[:2]; im = bpy.data.images.new(name, W, H, float_buffer=True, alpha=False); im.colorspace_settings.name = "Linear Rec.709"
    px = np.ones((H, W, 4), np.float32); px[..., :3] = img[::-1]; im.pixels.foreach_set(px.ravel()); im.update()
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.remove(N["Principled BSDF"])
    t = N.new("ShaderNodeTexImage"); t.image = im; e = N.new("ShaderNodeEmission"); e.inputs[1].default_value = power; L.new(t.outputs[0], e.inputs[0]); L.new(e.outputs[0], N["Material Output"].inputs[0])
    me = mesh(name, [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], False)
    uv = me.uv_layers.new(); uv.data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1]); o = obj(name, me, m, loc); o.rotation_euler = rot; o.visible_shadow = False
    return o

def render(path):
    s = bpy.context.scene; s.render.filepath = path; bpy.ops.render.render(write_still=True)
