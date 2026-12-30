"""Shared parts of the Hall of Fame pictures (card E5): gold, marble, soft lights, and the Golden Ball itself.
Run inside Blender:  blender -b -noaudio --python tools/hall/<file>.py -- <out dir> [names]"""
import bpy, math, os, sys
import numpy as np
from mathutils import Vector, Matrix

PHI = (1 + 5 ** 0.5) / 2


def args():
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    return a[0] if a else "/tmp", a[1:]


def fresh(w, h, samples=96, alpha=True, exposure=0.0, look="AgX - Medium High Contrast"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = False      # (its own denoiser is missing here: a bake comes out black with it on)
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.03
    s.cycles.max_bounces = 7
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.cycles.sample_clamp_indirect = 4
    s.render.threads_mode = "FIXED"
    s.render.threads = 3
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.film_transparent = alpha
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA" if alpha else "RGB"
    try:
        s.view_settings.view_transform = "AgX"
        s.view_settings.look = look
    except Exception:
        s.view_settings.view_transform = "Filmic"
    s.view_settings.exposure = exposure
    w_ = bpy.data.worlds.new("w")
    w_.use_nodes = True
    w_.node_tree.nodes["Background"].inputs[0].default_value = (0.012, 0.010, 0.009, 1)
    s.world = w_
    return s


def studio(k=1.0, top=(1.0, 0.9, 0.74), side=(0.20, 0.13, 0.07), low=(0.05, 0.03, 0.016)):
    """What shiny things see round them: a bright warm ceiling, dark walls, a warm floor."""
    w = bpy.context.scene.world; nt = w.node_tree; N, L = nt.nodes, nt.links
    c = N.new("ShaderNodeTexCoord"); sep = N.new("ShaderNodeSeparateXYZ"); mr = N.new("ShaderNodeMapRange")
    mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1
    r = N.new("ShaderNodeValToRGB"); e = r.color_ramp.elements
    e[0].position = 0.0; e[0].color = (*low, 1); e[1].position = 1.0; e[1].color = (*top, 1)
    a = e.new(0.46); a.color = (*side, 1); b = e.new(0.74); b.color = tuple(x * .55 for x in top) + (1,)
    L.new(c.outputs["Generated"], sep.inputs[0]); L.new(sep.outputs[2], mr.inputs[0]); L.new(mr.outputs[0], r.inputs[0]); L.new(r.outputs[0], N["Background"].inputs[0])
    N["Background"].inputs[1].default_value = k


def mat(name, color, rough=0.4, metal=0.0, coat=0.0, emit=None, power=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if "Coat Weight" in b.inputs:
        b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = power
    return m


def bumpy(m, scale, strength, dist=0.002, detail=4):
    nt = m.node_tree
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = detail
    c = nt.nodes.new("ShaderNodeTexCoord")
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = strength
    b.inputs["Distance"].default_value = dist
    nt.links.new(c.outputs["Object"], n.inputs["Vector"])
    nt.links.new(n.outputs["Fac"], b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    return m


GOLD = (0.83, 0.50, 0.13)


def gold(rough=0.16):
    return bumpy(mat("gold", GOLD, rough, 1.0), 9, 0.05, 0.004)


def silver(rough=0.15):
    return bumpy(mat("silver", (0.80, 0.82, 0.86), rough, 1.0), 9, 0.05, 0.004)


def marble(base=(0.012, 0.012, 0.014), vein=(0.42, 0.30, 0.14), scale=1.6, rough=0.12, amount=0.55):
    """Black marble with thin gold veins."""
    m = mat("marble", base, rough, 0.0, 0.4)
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    c = N.new("ShaderNodeTexCoord")
    warp = N.new("ShaderNodeTexNoise"); warp.inputs["Scale"].default_value = scale * 1.3; warp.inputs["Detail"].default_value = 6
    add = N.new("ShaderNodeVectorMath"); add.operation = "MULTIPLY_ADD"
    add.inputs[1].default_value = (0.9, 0.9, 0.9)
    L.new(c.outputs["Object"], warp.inputs["Vector"])
    L.new(warp.outputs["Color"], add.inputs[0]); L.new(c.outputs["Object"], add.inputs[2])
    v = N.new("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = scale
    L.new(add.outputs[0], v.inputs["Vector"])
    r = N.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position = 0.0; r.color_ramp.elements[0].color = (amount, amount, amount, 1)
    r.color_ramp.elements[1].position = 0.018; r.color_ramp.elements[1].color = (0, 0, 0, 1)
    L.new(v.outputs["Distance"], r.inputs["Fac"])
    # the veins come and go
    fade = N.new("ShaderNodeTexNoise"); fade.inputs["Scale"].default_value = scale * 0.9
    L.new(c.outputs["Object"], fade.inputs["Vector"])
    fr = N.new("ShaderNodeValToRGB"); fr.color_ramp.elements[0].position = 0.45; fr.color_ramp.elements[1].position = 0.62
    L.new(fade.outputs["Fac"], fr.inputs["Fac"])
    mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
    L.new(r.outputs["Color"], mul.inputs[0]); L.new(fr.outputs["Color"], mul.inputs[1])
    mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"
    mix.inputs[6].default_value = (*base, 1); mix.inputs[7].default_value = (*vein, 1)
    L.new(mul.outputs[0], mix.inputs[0]); L.new(mix.outputs[2], N["Principled BSDF"].inputs["Base Color"])
    return m


def put(ob, m=None, smooth=True):
    if ob.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(ob)
    if m:
        ob.data.materials.clear(); ob.data.materials.append(m)
    if smooth:
        for p in ob.data.polygons: p.use_smooth = True
    return ob


def lathe(profile, m, seg=96, bevel=0.0, name="lathe"):
    """profile: [(radius, height)] bottom to top; corners rounded by `bevel`."""
    pts = [Vector((r, z)) for r, z in profile]
    if bevel:
        out = [pts[0]]
        for i in range(1, len(pts) - 1):
            a, b, c = pts[i - 1], pts[i], pts[i + 1]
            u, v = (a - b), (c - b)
            k = min(bevel, u.length * 0.45, v.length * 0.45)
            if k < 1e-6: out.append(b); continue
            p, q = b + u.normalized() * k, b + v.normalized() * k
            for t in (0, 0.25, 0.5, 0.75, 1): out.append(p * (1 - t) ** 2 + b * 2 * t * (1 - t) + q * t * t)
        out.append(pts[-1]); pts = out
    vs, fs = [], []
    for r, z in pts:
        for k in range(seg):
            a = k / seg * 2 * math.pi; vs.append((max(r, 1e-5) * math.cos(a), max(r, 1e-5) * math.sin(a), z))
    for i in range(len(pts) - 1):
        for k in range(seg):
            a, b = i * seg + k, i * seg + (k + 1) % seg; fs.append((a, b, b + seg, a + seg))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    return put(bpy.data.objects.new(name, me), m)


def smoothline(ctrl, n=60):
    """A smooth profile through control points (Catmull-Rom)."""
    P = [ctrl[0], *ctrl, ctrl[-1]]; out = []
    per = max(2, n // (len(ctrl) - 1))
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (np.array(P[j], float) for j in (i - 1, i, i + 1, i + 2))
        for k in range(per):
            t = k / per
            out.append(tuple(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)))
    out.append(tuple(ctrl[-1])); return [(max(0.0, a), b) for a, b in out]


def tube(points, radius, m, name="tube", closed=False):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_resolution = 6; cu.resolution_u = 24
    sp = cu.splines.new("NURBS"); sp.points.add(len(points) - 1); sp.use_endpoint_u = True; sp.order_u = 4; sp.use_cyclic_u = closed
    for p, q in zip(sp.points, points): p.co = (*q[:3], 1); p.radius = q[3] if len(q) > 3 else 1
    cu.bevel_depth = radius
    ob = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(ob); cu.materials.append(m); return ob


def box(size, at, m, bevel=0.0, name="box", rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 4; b.harden_normals = False
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = bool(bevel)
    if bevel: o.data.use_auto_smooth = True; o.data.auto_smooth_angle = math.radians(40)
    return o


def area(at, look, size, power, color=(1, 1, 1), shape="RECTANGLE", spread=180, cam=False):
    l = bpy.data.lights.new("a", "AREA"); l.energy = power; l.color = color; l.shape = shape
    l.size = size[0]; l.size_y = size[1] if len(size) > 1 else size[0]; l.spread = math.radians(spread)
    o = bpy.data.objects.new("a", l); bpy.context.scene.collection.objects.link(o)
    o.location = at; o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = cam
    return o


def camera(at, look, lens=None, fov=None, shift=(0, 0)):
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.scene.collection.objects.link(o)
    if fov: c.sensor_fit = "VERTICAL"; c.angle = math.radians(fov)
    else: c.lens = lens or 85
    c.shift_x, c.shift_y = shift
    o.location = at; o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = o; return o


def clean(color, albedo=None, normal=None):
    """Take the grain out (Intel's Open Image Denoise; this Blender has none built in: pip install --target <dir> pyoidn cffi, HALL_OIDN=<dir>)."""
    if not os.environ.get("HALL_OIDN"): return color[..., :3]
    import subprocess, tempfile
    with tempfile.TemporaryDirectory() as d:
        np.savez(d + "/i.npz", c=color, **({"a": albedo, "n": normal} if normal is not None else {}))
        subprocess.run(["python3.12", os.path.join(os.path.dirname(os.path.abspath(__file__)), "denoise.py"), os.environ["HALL_OIDN"], d + "/i.npz", d + "/o.npy"], check=True)
        return np.load(d + "/o.npy")


def pixels(im):
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)


def write(a, path):
    """Light (linear) to a finished picture, through the scene's own film look."""
    im = bpy.data.images.new("o", a.shape[1], a.shape[0], alpha=True, float_buffer=True); im.alpha_mode = "PREMUL"
    im.pixels.foreach_set(np.ascontiguousarray(a, dtype=np.float32).ravel()); im.update()
    im.save_render(path, scene=bpy.context.scene); print("Saved", path)


def shoot(path):
    s = bpy.context.scene; tmp = path[:-4] + "_"
    bpy.context.view_layer.cycles.denoising_store_passes = True
    s.cycles.use_denoising = False
    s.use_nodes = True; nt = s.node_tree; nt.nodes.clear()
    rl = nt.nodes.new("CompositorNodeRLayers"); f = nt.nodes.new("CompositorNodeOutputFile")
    f.base_path = os.path.dirname(path); f.format.file_format = "OPEN_EXR"; f.format.color_mode = "RGBA"; f.format.color_depth = "32"
    names = ("Image", "Denoising Albedo", "Denoising Normal"); f.file_slots.clear()
    for n in names: f.file_slots.new(os.path.basename(tmp) + n.split()[-1]); nt.links.new(rl.outputs[n], f.inputs[-1])
    bpy.ops.render.render(write_still=False)
    got = []
    for n in names:
        q = f"{tmp}{n.split()[-1]}{s.frame_current:04d}.exr"; im = bpy.data.images.load(q); im.colorspace_settings.name = "Non-Color"; got.append(pixels(im)); os.remove(q)
    out = got[0].copy(); out[..., :3] = clean(*got); s.use_nodes = False
    write(out, path)


# ── the ball ──────────────────────────────────────────────────────────────

def panels():
    """The 32 panels of a football: (direction, how far out its plane is), 12 pentagons then 20 hexagons."""
    ico = np.array([(0, s, t * PHI) for s in (1, -1) for t in (1, -1)] + [(s, t * PHI, 0) for s in (1, -1) for t in (1, -1)] + [(t * PHI, 0, s) for s in (1, -1) for t in (1, -1)], float)
    faces = [(i, j, k) for i in range(12) for j in range(i + 1, 12) for k in range(j + 1, 12)
             if all(abs(np.linalg.norm(ico[a] - ico[b]) - 2) < 1e-6 for a, b in ((i, j), (j, k), (i, k)))]
    corner = (2 * ico[faces[0][0]] + ico[faces[0][1]]) / 3
    pent = ico / np.linalg.norm(ico, axis=1)[:, None]
    hexa = np.array([ico[list(f)].mean(0) for f in faces]); hexa /= np.linalg.norm(hexa, axis=1)[:, None]
    # (each panel's plane as far out as makes the corners meet)
    R = np.linalg.norm(corner)
    h5 = max(corner @ p for p in pent) / R; h6 = max(corner @ h for h in hexa) / R
    return np.vstack([pent, hexa]), np.array([h5] * 12 + [h6] * 20)


def football(radius, m, m5=None, detail=7, groove=0.034, wide=0.050, puff=0.012, name="ball", turn=(0.35, 0.0, 0.25)):
    """A real football's panels, pressed into gold: the seams are cut in and each panel swells a little."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=1)
    o = bpy.context.object; o.name = name; me = o.data
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", v); v = v.reshape(-1, 3)
    v /= np.linalg.norm(v, axis=1)[:, None]
    N, H = panels(); val = v @ N.T / H
    order = np.argsort(-val, axis=1)[:, :2]; i = np.arange(len(v)); a, b = order[:, 0], order[:, 1]
    d = (val[i, a] - val[i, b]) / np.linalg.norm(N[a] / H[a][:, None] - N[b] / H[b][:, None], axis=1)
    r = 1 - groove * np.exp(-(d / (wide * 0.42)) ** 2) + puff * (1 - np.exp(-(d / 0.11) ** 1.5))
    me.vertices.foreach_set("co", (v * r[:, None] * radius).ravel()); me.update()
    me.materials.append(m); me.materials.append(m5 or m)
    if m5:
        c = np.empty(len(me.polygons) * 3); me.polygons.foreach_get("center", c); c = c.reshape(-1, 3); c /= np.linalg.norm(c, axis=1)[:, None]
        me.polygons.foreach_set("material_index", ((c @ N.T / H).argmax(1) < 12).astype(np.int32))
    for p in me.polygons: p.use_smooth = True
    o.rotation_euler = turn
    return o


def golden_ball(detail=7):
    """KNOWITBALL'S GOLDEN BALL, the awards night's trophy (lib/star/ballonDor3d.ts): the panelled ball in a small cup on a slim
    neck, a black band and a gold foot. Stands on z = 0; about 0.48 tall; the ball's middle is at 0.33 + R."""
    R = 0.15; z = 0.33
    g = gold(0.13); g5 = gold(0.2)
    black = mat("band", (0.008, 0.008, 0.010), 0.12, 0.0, 1.0)
    football(R, g, g5, detail).location = (0, 0, z + R)
    lathe([(0, 0), (0.125, 0), (0.125, 0.018), (0.112, 0.034), (0, 0.034)], g, bevel=0.005)
    lathe([(0, 0.034), (0.104, 0.034), (0.100, 0.082), (0, 0.082)], black, bevel=0.004)
    lathe([(0, 0.082), (0.092, 0.082), (0.092, 0.092), *smoothline([(0.080, 0.097), (0.036, 0.125), (0.020, 0.190), (0.024, 0.240)], 40)], g, bevel=0.002)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.026, minor_radius=0.009, major_segments=64, minor_segments=20, location=(0, 0, 0.243)); put(bpy.context.object, g)
    lathe(smoothline([(0.022, 0.25), (0.036, 0.275), (0.070, 0.318), (0.094, 0.372), (0.098, 0.380), (0.090, 0.378)], 50), g)
    return z + R
