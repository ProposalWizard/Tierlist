"""
The drawing kit for Football Raiders: plain shapes in Blender, printed like a 1970s match programme.
Each thing is rendered four times with one sample (its inks, its edges, its depth, its light), then `ink()` prints it: line, colour, halftone shade.
Blender +X is the face on the left, +Y the face on the right, as the game's camera sees it. One unit is one square of the map.
"""
import bpy, math, os, sys, random
import numpy as np
from mathutils import Vector, Matrix
from PIL import Image, ImageFilter
ELEV = math.radians(40); PPU = 72; SS = 2
INK = dict(navy="#1c2442", cream="#fbf0d6", white="#fffaf0", tomato="#e8432e", mustard="#f6b52e", pitch="#5aa84a", lawn="#74bb52", bottle="#1f6250", blue="#2d73bd", sky="#9fd3e0", brick="#c4573b", wood="#d3954f", plank="#b5743a", stone="#d9c9a5", slate="#7f8796", iron="#475069", skin="#f0b184", skin2="#a5673f", skin3="#6d4029", hair="#3a2a25", fair="#e9b64b", ginger="#cf6427", pink="#f0609a", mud="#8a5f3c", tar="#353c58", gold="#ffc93c", teal="#2aa198", red="#e8432e", glass="#bfe4e6", leaf="#2f7d4e", leaf2="#1f6250", leaf3="#4c9950")
rgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
MATS = {}; PARTS = []; LOW = [1.0]  # fewer sides for the parts the 3D match draws
low = lambda n: n if LOW[0] == 1 or n <= 6 else max(6, int(n * LOW[0]))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); PARTS.clear(); s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.samples = 1; s.cycles.use_denoising = False; s.cycles.max_bounces = 0; s.cycles.pixel_filter_type = "BOX"; s.cycles.filter_width = 0.01; s.render.film_transparent = True; s.render.threads_mode = "FIXED"; s.render.threads = 1
    s.render.dither_intensity = 0; s.view_settings.view_transform = "Raw"; s.display_settings.display_device = "sRGB"; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = 0
    l = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); l.data.energy = math.pi; l.data.angle = 0; l.rotation_euler = Vector((0.5, -0.72, 0.95)).to_track_quat("Z", "Y").to_euler(); s.collection.objects.link(l)
def mat(ink):
    """One material an ink: node sockets for each of the four prints, switched in `mode`."""
    if ink in MATS: return MATS[ink]
    m = bpy.data.materials.new(ink); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; L = t.links.new; out = N("ShaderNodeOutputMaterial"); out.name = "out"
    def em(name, sock=None, col=None):
        e = N("ShaderNodeEmission"); e.name = name
        if sock: L(sock, e.inputs[0])
        else: e.inputs[0].default_value = (*col, 1)
    em("ink", col=rgb(INK.get(ink, ink))); g = N("ShaderNodeNewGeometry"); v = N("ShaderNodeVectorMath"); v.operation = "MULTIPLY_ADD"; v.inputs[1].default_value = v.inputs[2].default_value = (0.5, 0.5, 0.5); L(g.outputs["Normal"], v.inputs[0]); em("normal", v.outputs[0])
    c = N("ShaderNodeCameraData"); d = N("ShaderNodeMath"); d.operation = "MULTIPLY_ADD"; d.inputs[1].default_value = 1 / 40; d.inputs[2].default_value = -1.0; L(c.outputs["View Z Depth"], d.inputs[0]); o = N("ShaderNodeObjectInfo"); k = N("ShaderNodeCombineColor"); fr = N("ShaderNodeMath"); fr.operation = "FRACT"; m8 = N("ShaderNodeMath"); m8.operation = "MULTIPLY"; m8.inputs[1].default_value = 64; L(d.outputs[0], m8.inputs[0]); L(m8.outputs[0], fr.inputs[0]); L(d.outputs[0], k.inputs[0]); L(fr.outputs[0], k.inputs[1]); L(o.outputs["Random"], k.inputs[2]); em("depth", k.outputs[0])
    b = N("ShaderNodeBsdfDiffuse"); b.name = "light"; b.inputs[0].default_value = (1, 1, 1, 1); MATS[ink] = m; return m
def mode(name):
    for m in bpy.data.materials:
        t = m.node_tree
        if t and "out" in t.nodes: t.links.new(t.nodes[name].outputs[0], t.nodes["out"].inputs[0])
STACK = [Matrix()]
class at:
    """with at(x, y, z, turn, scale): everything inside moves together"""
    def __init__(s, x=0, y=0, z=0, rz=0, rx=0, ry=0, k=1): s.m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Rotation(ry, 4, "Y") @ Matrix.Rotation(rx, 4, "X") @ Matrix.Diagonal((*(k if isinstance(k, tuple) else (k, k, k)), 1))
    def __enter__(s): STACK.append(STACK[-1] @ s.m)
    def __exit__(s, *a): STACK.pop()
def mesh(vs, fs, ink, smooth=False, inks=None, line=None):
    m = bpy.data.meshes.new("m"); m.from_pydata([tuple(v) for v in vs], [], fs); m.update(); o = bpy.data.objects.new("o", m); names = inks or [ink]; [m.materials.append(mat(i)) for i in names]
    if inks: [setattr(p, "material_index", i % len(names)) for i, p in enumerate(m.polygons)]
    for p in m.polygons: p.use_smooth = smooth
    o.matrix_world = STACK[-1].copy(); bpy.context.scene.collection.objects.link(o); PARTS.append(o); return o
def box(x, y, z, w, d, h, ink, top=None, taper=1.0, tx=None, ty=None, lean=(0, 0)):
    """Centre of the base at x, y, z. `taper` shrinks (or grows) the top."""
    a, b = w / 2, d / 2; p, q = a * (tx if tx is not None else taper), b * (ty if ty is not None else taper); l, k = lean
    vs = [(x - a, y - b, z), (x + a, y - b, z), (x + a, y + b, z), (x - a, y + b, z), (x - p + l, y - q + k, z + h), (x + p + l, y - q + k, z + h), (x + p + l, y + q + k, z + h), (x - p + l, y + q + k, z + h)]
    fs = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]; o = mesh(vs, fs, ink)
    if top: o.data.materials.append(mat(top)); o.data.polygons[1].material_index = 1
    return o
def cyl(x, y, z, r, h, ink, r2=None, n=20, top=None, axis="Z", smooth=True):
    n = low(n); r2 = r if r2 is None else r2; vs = [(math.cos(i / n * math.tau) * r, math.sin(i / n * math.tau) * r, 0) for i in range(n)] + [(math.cos(i / n * math.tau) * r2, math.sin(i / n * math.tau) * r2, h) for i in range(n)]
    fs = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    R = {"Z": Matrix(), "X": Matrix.Rotation(math.pi / 2, 4, "Y"), "Y": Matrix.Rotation(-math.pi / 2, 4, "X")}[axis]
    with_m = Matrix.Translation((x, y, z)) @ R; vs = [with_m @ Vector(v) for v in vs]; o = mesh(vs, fs, ink, smooth); o.data.polygons[-1].use_smooth = o.data.polygons[-2].use_smooth = False
    if top: o.data.materials.append(mat(top)); o.data.polygons[-1].material_index = 1
    return o
def ball(x, y, z, r, ink, k=(1, 1, 1), n=18):
    n = low(n); vs = [(0, 0, 1)]; m = n // 2
    for j in range(1, m): vs += [(math.sin(j / m * math.pi) * math.cos(i / n * math.tau), math.sin(j / m * math.pi) * math.sin(i / n * math.tau), math.cos(j / m * math.pi)) for i in range(n)]
    vs.append((0, 0, -1)); fs = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    for j in range(m - 2): fs += [(1 + j * n + i, 1 + (j + 1) * n + i, 1 + (j + 1) * n + (i + 1) % n, 1 + j * n + (i + 1) % n) for i in range(n)]
    e = len(vs) - 1; fs += [(e, 1 + (m - 2) * n + (i + 1) % n, 1 + (m - 2) * n + i) for i in range(n)]
    return mesh([(x + a * r * k[0], y + b * r * k[1], z + c * r * k[2]) for a, b, c in vs], fs, ink, True)
def prism(x, y, z, w, d, h, ink, axis="X", end=None, over=0):
    """A pitched roof, ridge along `axis`."""
    a, b = w / 2, d / 2
    vs = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0)] + ([(-a + over, 0, h), (a - over, 0, h)] if axis == "X" else [(0, -b + over, h), (0, b - over, h)])
    fs = [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (3, 2, 1, 0)] if axis == "X" else [(1, 2, 5, 4), (3, 0, 4, 5), (0, 1, 4), (2, 3, 5), (3, 2, 1, 0)]
    o = mesh([(x + p, y + q, z + r) for p, q, r in vs], fs, ink)
    if end: o.data.materials.append(mat(end)); o.data.polygons[2].material_index = o.data.polygons[3].material_index = 1
    return o
def rod(a, b, r, ink, n=8, r2=None):
    n = low(n); a, b = Vector(a), Vector(b); d = b - a; q = d.to_track_quat("Z", "Y").to_matrix().to_4x4(); r2 = r if r2 is None else r2
    vs = [a + q @ Vector((math.cos(i / n * math.tau) * r, math.sin(i / n * math.tau) * r, 0)) for i in range(n)] + [b + q @ Vector((math.cos(i / n * math.tau) * r2, math.sin(i / n * math.tau) * r2, 0)) for i in range(n)]
    return mesh(vs, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))], ink, n > 6)
def plate(pts, z, h, ink):
    """A flat shape of any outline, h thick."""
    n = len(pts); return mesh([(x, y, z) for x, y in pts] + [(x, y, z + h) for x, y in pts], [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], ink)
def football(x, y, z, r, a=0.4):
    """A round ball with five-sided patches that read at any size."""
    ball(x, y, z, r, "white"); t = (1 + 5 ** 0.5) / 2; vs = [Vector(v).normalized() for v in [(0, 1, t), (0, -1, t), (0, 1, -t), (0, -1, -t), (1, t, 0), (-1, t, 0), (1, -t, 0), (-1, -t, 0), (t, 0, 1), (-t, 0, 1), (t, 0, -1), (-t, 0, -1)]]; R = Matrix.Rotation(a, 3, "Z") @ Matrix.Rotation(0.5, 3, "X")
    for v in vs:
        v = R @ v; q = v.to_track_quat("Z", "Y").to_matrix(); ps = [Vector((x, y, z)) + (v * 0.94 + q @ Vector((math.cos(i / 5 * math.tau) * 0.36, math.sin(i / 5 * math.tau) * 0.36, 0))).normalized() * r * 1.012 for i in range(5)]; mesh(ps + [Vector((x, y, z)) + v * r * 1.03], [(i, (i + 1) % 5, 5) for i in range(5)], "navy")

SUN, SUN_MEN = (0.5, -0.72, 0.95), (0.8, 0.12, 0.8)
def sun(v): bpy.data.objects["sun"].rotation_euler = Vector(v).to_track_quat("Z", "Y").to_euler()
def shoot(tmp, w, h, cz=0.0, ppu=PPU, ss=SS, men=False, plane=True, cx=0.0):
    """Four prints of what stands at the origin. w, h: picture in pixels at 1x; the origin lands cz pixels above the middle... returns arrays."""
    s = bpy.context.scene; cam = bpy.data.objects.get("cam")
    if not cam: cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); s.collection.objects.link(cam); s.camera = cam; cam.data.type = "ORTHO"; cam.data.clip_end = 200
    f = Vector((-math.cos(ELEV) * math.sqrt(0.5), -math.cos(ELEV) * math.sqrt(0.5), -math.sin(ELEV))); up = Vector((-math.sin(ELEV) * math.sqrt(0.5),) * 2 + (math.cos(ELEV),)); cam.rotation_euler = f.to_track_quat("-Z", "Y").to_euler(); cam.location = -f * 60 + up * (cz / ppu) + Vector((-1, 1, 0)).normalized() * (cx / ppu)
    s.render.resolution_x, s.render.resolution_y = w * ss, h * ss; s.render.resolution_percentage = 100; cam.data.ortho_scale = max(w, h) / ppu; out = {}
    floor = None
    for k in ("ink", "normal", "depth", "light"):
        if k == "light" and plane: floor = mesh([(-40, -40, -0.001), (40, -40, -0.001), (40, 40, -0.001), (-40, 40, -0.001)], [(0, 1, 2, 3)], "white"); floor.matrix_world = Matrix(); PARTS.remove(floor)
        mode(k); s.render.filepath = f"{tmp}/{k}.png"; bpy.ops.render.render(write_still=True); out[k] = np.asarray(Image.open(s.render.filepath).convert("RGBA")).astype(np.float32) / 255
    if floor: bpy.data.objects.remove(floor)
    if men:   # a face is lit from the front; his shadow still falls like every other
        sun(SUN_MEN); s.render.filepath = f"{tmp}/light.png"; bpy.ops.render.render(write_still=True); q = np.asarray(Image.open(s.render.filepath).convert("RGBA")).astype(np.float32) / 255; a = out["ink"][..., 3] > 0.5; out["light"] = np.where(a[..., None], q, out["light"])
    return out
def dilate(m, r):
    """grow a thin line to a round brush of radius r"""
    g = max(0.45, r * 0.62); k = math.exp(-r * r / (2 * g * g)) / (g * math.sqrt(math.tau)) * 255 * 0.9; return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(g))) > max(1, k)
NAVY = np.array(rgb(INK["navy"]))
def ink(p, ss=SS, line=1.0, dots=5.2, shadow=True, wobble=0.5, seed=1, thin=1.0):
    """line: thickness of the outer line in pixels at 1x."""
    a = p["ink"][..., 3] > 0.5; H, W = a.shape; yy, xx = np.mgrid[0:H, 0:W]
    col = p["ink"][..., :3].copy(); n = p["normal"][..., :3] * 2 - 1; d = p["depth"]; z = d[..., 0]; oid = d[..., 2]; lit = p["light"][..., 0]
    lit = np.where(lit <= 0.0031308, lit * 12.92, 1.055 * np.power(np.maximum(lit, 1e-6), 1 / 2.4) - 0.055) ** 2.2 if False else lit
    hard = np.zeros_like(a); soft = np.zeros_like(a)
    for ax in (0, 1):
        q = lambda v: np.roll(v, 1, ax); b = a & q(a); dz = np.abs(z - q(z)) * 40; dn = (n * q(n)).sum(-1); other = np.abs(oid - q(oid)) > 0.004; paint = np.abs(col - q(col)).sum(-1) > 0.12
        hard |= b & (dz > 0.5); soft |= b & (((other) & ((dn < 0.9) | (dz > 0.06) | paint)) | (dn < 0.72) | ((dz > 0.2)))
    sil = a & ~(np.roll(a, 1, 0) & np.roll(a, -1, 0) & np.roll(a, 1, 1) & np.roll(a, -1, 1))
    ln = dilate(sil, line * ss * 0.85) | dilate(hard & a, line * ss * 0.55) | dilate(soft & a, thin * line * ss * 0.3)
    # tone: paper-bright top, plain ink, shade printed as dots, solid where it is turned right away
    u, v = (xx + yy) / math.sqrt(2), (xx - yy) / math.sqrt(2); P = dots * ss; r = np.hypot((u % P) - P / 2, (v % P) - P / 2) / P; L = lit[..., None]
    shade = col * (1 - 0.56) + col * NAVY * 0.56 * 1.35; bright = col + (1 - col) * 0.2; out = np.where(L > 0.66, bright, col); mid = (lit > 0.14) & (lit <= 0.5) & (r < 0.2); out = np.where(mid[..., None], col * 0.8 + shade * 0.2, out); dark = lit <= 0.14; out = np.where(dark[..., None], np.where((r < 0.46)[..., None], shade, col * 0.62 + shade * 0.38), out)
    alpha = (a | ln).astype(np.float32); out = np.where(ln[..., None], NAVY, out)
    if shadow:
        g = (~a) & (~ln) & (p["light"][..., 3] > 0.5) & (lit < 0.1); out = np.where(g[..., None], NAVY, out); alpha = np.where(g, np.where(r < 0.45, 0.5, 0.26), alpha)
    rgba = np.concatenate([out * alpha[..., None], alpha[..., None]], -1); h, w = H // ss, W // ss; rgba = rgba[: h * ss, : w * ss].reshape(h, ss, w, ss, 4).mean((1, 3)); al = rgba[..., 3:]; rgba[..., :3] = np.where(al > 0, rgba[..., :3] / np.maximum(al, 1e-4), 0); return Image.fromarray((np.clip(rgba, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
def size_for(s, tall): 
    """picture big enough for a footprint of s and a height of `tall`, and where its centre sits"""
    w = int((s * math.sqrt(2) + 0.5) * PPU); side = int(min(tall, 3.4) * 0.72 * PPU) if s > 1 else 50; w += side; g = s * math.sqrt(2) * math.sin(ELEV) * PPU; up = tall * math.cos(ELEV) * PPU; h = int(g + up + 1.1 * PPU); return w, h, up / 2, side / 2
