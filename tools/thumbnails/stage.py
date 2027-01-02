"""What the thumbnails share: the goal, the ground, sparks, the camera and the two picture shapes.
Every scene runs as: python <scene>.py square|wide OUT.png SIZE SAMPLES   (SIZE = the picture's width in dots)"""
import os, sys, math, numpy as np, bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../.."); sys.path[:0] = [HERE, REPO + "/tools/unsaveable/look"]
import kit; from kit import mat, obj, mesh, tube, ribbon, area, world, picture, ball, grass, band, both
from man import Man
FMT, OUT, W, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); WIDE = FMT == "wide"; H = W * 9 // 16 if WIDE else W; QUICK = SPP < 24
def start(exposure=0, look="AgX - Medium High Contrast", clear=False):
    s = kit.reset(W, H, SPP, threads=int(os.environ.get("TH", 2)), exposure=exposure, look=look, transparent=clear); s.cycles.max_bounces = 5; s.cycles.adaptive_threshold = .03; return s
def cam(at, look, mm, roll=0, focus=None, f=2.8, shift=(0, 0)):
    c = bpy.data.cameras.new("cam"); o = bpy.data.objects.new("cam", c); s = bpy.context.scene; s.collection.objects.link(o); s.camera = o; o.location = at; q = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y"); o.rotation_mode = "QUATERNION"; from mathutils import Quaternion; o.rotation_quaternion = q @ Quaternion((0, 0, 1), math.radians(roll)); c.lens = mm; c.sensor_width = 36; c.sensor_fit = "HORIZONTAL"; c.clip_start = .02; c.clip_end = 500; c.shift_x, c.shift_y = shift
    if focus: c.dof.use_dof = True; c.dof.focus_distance = (Vector(focus) - Vector(at)).length if not isinstance(focus, (int, float)) else focus; c.dof.aperture_fstop = f
    return o
def glow(name, col, power): return mat(name, (0, 0, 0), .5, 0, emit=col, power=power)
def spot(loc, look, power, col=(1, 1, 1), deg=40, size=.2, blend=.4):
    l = bpy.data.lights.new("s", "SPOT"); l.energy = power; l.color = col; l.spot_size = math.radians(deg); l.shadow_soft_size = size; l.spot_blend = blend; o = bpy.data.objects.new("s", l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o
def goal(W_=3.6, H_=2.67, deep=.8, R=.06, tape=None, power=1.2, pitch=.12, cells=3, cord=.0042, y=0):
    white = mat("post", (.86, .87, .88), .25, .5, coat=.6); tube("frame", [(-W_ / 2 - R, y, 0), (-W_ / 2 - R, y, H_ + R), (W_ / 2 + R, y, H_ + R), (W_ / 2 + R, y, 0)], R, white, res=8)
    for x in (-1, 1): bpy.ops.mesh.primitive_uv_sphere_add(radius=R, location=(x * (W_ / 2 + R), y, H_ + R)); bpy.context.object.data.materials.append(white)
    c = mat("cord", (.9, .92, .95), .5, .4); nx, nz = round(W_ / pitch), round(H_ / pitch); xs, zs = np.linspace(-W_ / 2, W_ / 2, nx + 1), np.linspace(0, H_, nz + 1); sag = lambda x, z: y + deep + .05 * math.sin(math.pi * z / H_); L = [[(x, sag(x, z), z) for z in np.linspace(0, H_, 20)] for x in xs] + [[(x, sag(x, z), z) for x in np.linspace(-W_ / 2, W_ / 2, 20)] for z in zs]; ys = np.linspace(y, y + deep, max(3, round(deep / pitch) + 1))
    for X in (-W_ / 2, W_ / 2): L += [[(X, q, z) for q in ys] for z in zs] + [[(X, q, z) for z in np.linspace(0, H_, 6)] for q in ys]
    L += [[(x, q, H_) for q in ys] for x in xs] + [[(x, q, H_) for x in np.linspace(-W_ / 2, W_ / 2, 8)] for q in ys]; tube("net", L, cord, c, res=1)
    if tape:
        t = glow("tape", tape, power)
        for k in range(1, cells): x = -W_ / 2 + W_ * k / cells; ribbon("tv", [(x, sag(x, z) - .02, z) for z in np.linspace(0, H_, 24)], .05, t, (1, 0, 0)); z = H_ * k / cells; ribbon("th", [(x, sag(x, z) - .02, z) for x in np.linspace(-W_ / 2, W_ / 2, 24)], .05, t, (0, 0, 1))
_ball = ball
def ball(loc, r=.11, rot=(.3, .5, .2), white=(.86, .87, .88), dark=(.012, .013, .017), sub=6):
    """The match ball, with clean panel edges: the black is drawn by the shader, not face by face."""
    o = _ball(loc, r, rot, white, dark, sub); me = o.data; f = (1 + 5 ** .5) / 2
    ico = np.array([q for a in (-1, 1) for b in (-1, 1) for q in ((0, a, b * f), (a, b * f, 0), (b * f, 0, a))], float); d = np.linalg.norm(ico[:, None] - ico[None], axis=2)
    hx = [ico[i] + ico[j] + ico[k] for i in range(12) for j in range(i + 1, 12) for k in range(j + 1, 12) if max(abs(d[i, j] - 2), abs(d[j, k] - 2), abs(d[i, k] - 2)) < 1e-6]; u = lambda q: q / np.linalg.norm(q, axis=1)[:, None]
    co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get("co", co); co = u(co.reshape(-1, 3)); a = me.attributes.new("pen", "FLOAT", "POINT"); a.data.foreach_set("value", ((co @ u(ico).T).max(1) / 2.32744 - (co @ u(np.array(hx)).T).max(1) / 2.26728).astype(np.float32))
    m = me.materials[0]; N, L = m.node_tree.nodes, m.node_tree.links; at = N.new("ShaderNodeAttribute"); at.attribute_name = "pen"; mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = -.0012; mr.inputs[2].default_value = .0012; L.new(at.outputs["Fac"], mr.inputs[0]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(mr.outputs[0], x.inputs[0]); x.inputs[6].default_value = (*white, 1); x.inputs[7].default_value = (*dark, 1); L.new(x.outputs[2], N["Principled BSDF"].inputs["Base Color"]); me.polygons.foreach_set("material_index", [0] * len(me.polygons)); me.update()
    return o
def bits(n, box, size, m, seed=1, shape="drop", away=None, near=.25):
    """Loose bits in the air: water, grass, glass or sparks."""
    r = np.random.default_rng(seed); lo, hi = np.array(box[0], float), np.array(box[1], float)
    if shape == "drop": bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=12, ring_count=8); o0 = bpy.context.object; o0.data.polygons.foreach_set("use_smooth", [True] * len(o0.data.polygons)); me = [o0.data]; bpy.data.objects.remove(o0)
    elif shape == "blade": me = [mesh("bl", [(-.12, 0, -1), (.12, 0, -1), (.09, .25, .1), (-.09, .25, .1), (0, .7, 1)], [(0, 1, 2, 3), (3, 2, 4)])]
    else: me = [mesh("sh%d" % k, [(math.cos(a) * q, 0, math.sin(a) * q) for a, q in zip(np.sort(r.uniform(0, 6.28, 4)), r.uniform(.5, 1.2, 4))] , [(0, 1, 2, 3)], False) for k in range(8)]
    for q in me: q.materials.clear(); q.materials.append(m)
    for i in range(n):
        p = r.uniform(lo, hi)
        if away is not None and np.linalg.norm(p - np.array(away)) < near: continue
        o = bpy.data.objects.new("bit", me[i % len(me)]); bpy.context.scene.collection.objects.link(o); o.location = p; k = r.uniform(size[0], size[1]) * (1 if r.random() > .06 else 1.8); o.scale = (k, k, k * (r.uniform(1, 2.2) if shape == "drop" else 1)); o.rotation_euler = r.uniform(0, 6.28, 3) if shape != "drop" else (r.normal(0, .3), r.normal(0, .3), 0)
def water(): m = mat("water", (1, 1, 1), .02, .5); b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Transmission Weight"].default_value = 1; b.inputs["IOR"].default_value = 1.33; return m
def done(): kit.render(OUT)
def crowd(mood="night", R=24, H_=15, reps=3, power=1.5, base=-.3, arc=220, turn=0, tint=None, at=(0, 0)):
    """The stands wrapped round the pitch."""
    from stands import stands; img = stands(mood=mood).astype(np.float32); img = img * np.array(tint, np.float32) if tint else img; h, w = img.shape[:2]; im = bpy.data.images.new("crowd", w, h, float_buffer=True, alpha=False); im.colorspace_settings.name = "Linear Rec.709"; px = np.ones((h, w, 4), np.float32); px[..., :3] = img[::-1]; im.pixels.foreach_set(px.ravel()); im.update()
    m = bpy.data.materials.new("crowd"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.remove(N["Principled BSDF"]); t = N.new("ShaderNodeTexImage"); t.image = im; t.extension = "MIRROR"; e = N.new("ShaderNodeEmission"); e.inputs[1].default_value = power; L.new(t.outputs[0], e.inputs[0]); L.new(e.outputs[0], N["Material Output"].inputs[0])
    n = 96; v = []; uv = []
    for i in range(n + 1): a = math.radians(90 + turn + arc * (.5 - i / n)); v += [(at[0] + R * math.cos(a), at[1] + R * math.sin(a), base), (at[0] + R * math.cos(a), at[1] + R * math.sin(a), base + H_)]; uv += [(i / n * reps, 0), (i / n * reps, 1)]
    f = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]; me = mesh("crowd", v, f, False); l = me.uv_layers.new(); l.data.foreach_set("uv", [c for q in f for k in q for c in uv[k]]); o = obj("crowd", me, m); o.visible_shadow = False; o.visible_diffuse = False; return o
def streaks(end, start_, n=14, r=.1, col=(1, 1, 1), power=6, thick=.004, seed=2, bend=(0, 0, 0), hollow=.05):
    """Light trails behind something fast: thin where it came from, thick at the ball."""
    rnd = np.random.default_rng(seed); e, s = np.array(end, float), np.array(start_, float); m = glow("streak", col, power); d = (e - s) / np.linalg.norm(e - s); u = np.cross(d, (0, .3, 1)); u /= np.linalg.norm(u); w = np.cross(d, u)
    for i in range(n):
        a = rnd.uniform(0, 6.283); q = r * math.sqrt(rnd.uniform(hollow, 1)); o = u * math.cos(a) * q + w * math.sin(a) * q; t0 = rnd.uniform(0, .55); cu = bpy.data.curves.new("st", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = thick; cu.bevel_resolution = 1; sp = cu.splines.new("POLY"); K = 14; sp.points.add(K - 1)
        for j in range(K): t = t0 + (1 - t0) * j / (K - 1); p = s + (e - s) * t + o * (.4 + .6 * t) + np.array(bend) * math.sin(math.pi * t); sp.points[j].co = (*p, 1); sp.points[j].radius = (j / (K - 1)) ** 1.5 * rnd.uniform(.4, 1.3)
        ob = bpy.data.objects.new("st", cu); bpy.context.scene.collection.objects.link(ob); cu.materials.append(m); ob.visible_diffuse = False
PACKS = os.environ.get("PACKS", "")
def tiled(name, folder, size, tint=(1, 1, 1), rough=.8, bump=.6, coat=0):
    """A photographed surface (Poly Haven, CC0), `size` metres a tile, laid by position so no unwrapping is needed."""
    m = mat(name, (1, 1, 1), rough, .3, coat=coat); N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; tc = N.new("ShaderNodeNewGeometry"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1 / size,) * 3; L.new(tc.outputs["Position"], mp.inputs[0])
    def im(f, cs): t = N.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(f"{PACKS}/{folder}/{f}.jpg", check_existing=True); t.image.colorspace_settings.name = cs; t.projection = "BOX"; t.projection_blend = .1; L.new(mp.outputs[0], t.inputs[0]); return t.outputs[0]
    x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; L.new(im("Diffuse", "sRGB"), x.inputs[6]); x.inputs[7].default_value = (*tint, 1); L.new(x.outputs[2], b.inputs["Base Color"])
    if not os.path.exists(f"{PACKS}/{folder}/Displacement.jpg"): return m
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .01; L.new(im("Displacement", "Non-Color"), bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"]); return m
def box(x0, x1, y0, y1, z0, z1, m, bevel=0):
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; o = obj("box", mesh("box", v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], False), m)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 3
    return o
def ground(m, r=60, z=0): return obj("ground", mesh("gr", [(-r, -r, z), (r, -r, z), (r, r, z), (-r, r, z)], [(0, 1, 2, 3)], False), m)
def mist(loc, w, h, col, power, seed=0, dens=1.0, scale=2.2, rot=(math.pi / 2, 0, 0), soft=True):
    """A sheet of lit haze: brighter in the middle, broken up by noise, nothing at its edges."""
    m = bpy.data.materials.new("mist"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.remove(N["Principled BSDF"]); tc = N.new("ShaderNodeTexCoord"); gr = N.new("ShaderNodeTexGradient"); gr.gradient_type = "SPHERICAL"; mp = N.new("ShaderNodeMapping"); mp.inputs["Location"].default_value = (-1, -1, 0); mp.inputs["Scale"].default_value = (2, 2, 1); L.new(tc.outputs["UV"], mp.inputs[0]); L.new(mp.outputs[0], gr.inputs[0])
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = scale; nz.inputs["Detail"].default_value = 5; nz.inputs["Distortion"].default_value = .6; m2 = N.new("ShaderNodeMapping"); m2.inputs["Location"].default_value = (seed * 3.1, seed * 1.7, seed); m2.inputs["Scale"].default_value = (w / max(w, h) * 1.0, h / max(w, h), 1); L.new(tc.outputs["UV"], m2.inputs[0]); L.new(m2.outputs[0], nz.inputs[0]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .36; r.inputs[2].default_value = .72; L.new(nz.outputs[0], r.inputs[0])
    a = N.new("ShaderNodeMath"); a.operation = "MULTIPLY"; L.new(gr.outputs[1], a.inputs[0]); L.new(r.outputs[0], a.inputs[1]); b = N.new("ShaderNodeMath"); b.operation = "MULTIPLY"; b.use_clamp = True; L.new(a.outputs[0] if soft else gr.outputs[1], b.inputs[0]); b.inputs[1].default_value = dens
    e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = power; t = N.new("ShaderNodeBsdfTransparent"); mx = N.new("ShaderNodeMixShader"); L.new(b.outputs[0], mx.inputs[0]); L.new(t.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N["Material Output"].inputs[0])
    me = mesh("mist", [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], False); uv = me.uv_layers.new(); uv.data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1]); o = obj("mist", me, m, loc); o.rotation_euler = rot; o.visible_shadow = o.visible_diffuse = False; return o
FONTS = os.environ.get("FONTS", "")
def text(t, loc, size, rot=(90, 0, 0), depth=.16, face=(1, 1, 1), side=(.1, .1, .1), glow_=0, font="anton", align="LEFT", squeeze=1.0, spacing=1.0, bevel=.012, rough=.35, lead=.86, parent=None):
    """The title as a real thing standing in the scene: solid letters with a face, a cut edge and sides."""
    cu = bpy.data.curves.new("title", "FONT"); cu.body = t; cu.font = bpy.data.fonts.load(f"{FONTS}/{font}.ttf", check_existing=True); cu.size = size; cu.extrude = depth * size / 2; cu.bevel_depth = bevel * size; cu.bevel_resolution = 2; cu.align_x = align; cu.space_character = spacing; cu.space_line = lead; cu.resolution_u = 6
    o = bpy.data.objects.new("title", cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(mat("tface", face, rough, .5, coat=.25, emit=face if glow_ else None, power=glow_)); me.materials.append(mat("tside", side, .4, .5, coat=.2)); me.materials.append(mat("tedge", tuple(min(1, c * .6 + .4) for c in face), .2, .7, coat=.5))
    nz = np.zeros(len(me.polygons) * 3); me.polygons.foreach_get("normal", nz); nz = nz.reshape(-1, 3)[:, 2]; me.polygons.foreach_set("material_index", np.where(nz > .97, 0, np.where(nz > .25, 2, 1)).astype(np.int32)); me.update(); q = obj("title", me, None, loc); q.rotation_euler = [math.radians(a) for a in rot]; q.scale = (squeeze, 1, 1)
    if parent: q.parent = parent; q.matrix_parent_inverse.identity()
    return q
def fixed(c, x, y, dist, w=None):
    """A point in the picture (x, y from 0..1, from the top left) `dist` metres from the camera, in the camera's own axes: for a title that sits square to the view."""
    a = c.data; hw = dist * 18 / a.lens; asp = H / W; return Vector(((x - .5) * 2 * hw + a.shift_x * 2 * hw, (.5 - y) * 2 * hw * asp + a.shift_y * 2 * hw, -dist))
def title(c, lines, x, y, wide, dist, gap=.2, rot=(0, 9, 2), parts=None, **k):
    """The title as one solid block: every line as wide as the last, `gap` of a letter's height between them. parts = each line's width as a part of the whole, when they should not all be as wide. x, wide = left edge and width as parts of the picture, y = the block's middle."""
    e = bpy.data.objects.new("title", None); bpy.context.scene.collection.objects.link(e); e.parent = c; e.location = fixed(c, x, y, dist); e.rotation_euler = [math.radians(a) for a in rot]; want = wide * 36 / c.data.lens * dist; ob, hs, los = [], [], []
    for t, pt in zip(lines, parts or [1] * len(lines)):
        o = text(t, (0, 0, 0), .3, (0, 0, 0), **k); co = np.array([v.co[:] for v in o.data.vertices]); lo, hi = co.min(0), co.max(0); q = want * pt / (hi[0] - lo[0]); o.parent = e; o.scale = (q, q, q); ob.append((o, q, lo)); hs.append((hi[1] - lo[1]) * q)
    g = gap * min(hs); top = (sum(hs) + g * (len(hs) - 1)) / 2
    for (o, q, lo), h in zip(ob, hs): top -= h; o.location = (-lo[0] * q, top - lo[1] * q, 0); top -= g
    fit(c, e); return e
def fit(c, e, edge=.055):
    """Keeps the words clear of the picture's edges: measured as the camera sees them, and moved in (or made smaller) until they are."""
    sh = lambda: (bpy.context.view_layer.update(), np.array([(.5 + q.x / -q.z * c.data.lens / 36 - c.data.shift_x, .5 - (q.y / -q.z * c.data.lens / 36 - c.data.shift_y) * W / H) for o in e.children for m in [c.matrix_world.inverted() @ o.matrix_world] for q in [m @ v.co for v in o.data.vertices]]))[1]
    for _ in range(6):
        p = sh(); lo, hi = p.min(0), p.max(0)
        if max(hi - lo) > 1 - 2 * edge: e.scale = [k * .9 for k in e.scale]; continue
        d = np.maximum(edge - lo, 0) - np.maximum(hi - 1 + edge, 0)
        if abs(d).max() < .0005: break
        z = -e.location.z; e.location.x += d[0] * 36 / c.data.lens * z; e.location.y -= d[1] * 36 / c.data.lens * z * H / W
    print("title from left %.3f to %.3f, from top %.3f to %.3f" % (*sh().min(0)[:1], sh().max(0)[0], sh().min(0)[1], sh().max(0)[1]))
def beam(a, b, w0, w1, col, power, dens=.5):
    """A shaft of light from a to b, facing the camera."""
    m = bpy.data.materials.new("beam"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.remove(N["Principled BSDF"]); uv = N.new("ShaderNodeAttribute"); uv.attribute_name = "bm"; sx = N.new("ShaderNodeSeparateXYZ"); L.new(uv.outputs["Vector"], sx.inputs[0])
    def M(op, p, q=0.): n = N.new("ShaderNodeMath"); n.operation = op; n.use_clamp = op != "SUBTRACT"; [L.new(v, n.inputs[i]) if hasattr(v, "is_output") else setattr(n.inputs[i], "default_value", v) for i, v in enumerate((p, q))]; return n.outputs[0]
    al = M("MULTIPLY", M("MULTIPLY", M("POWER", M("SUBTRACT", 1., sx.outputs[1]), 1.4), M("POWER", M("SUBTRACT", 1., M("ABSOLUTE", sx.outputs[0])), 1.3)), dens); e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = power; t = N.new("ShaderNodeBsdfTransparent"); mx = N.new("ShaderNodeMixShader"); L.new(al, mx.inputs[0]); L.new(t.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N["Material Output"].inputs[0])
    a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); s = np.cross(d, (0, 1, 0)); s /= np.linalg.norm(s); v, q, f = [], [], []; n = 16
    for i in range(n + 1):
        for j in range(n + 1): t_, u = i / n, j / n * 2 - 1; v.append(a + (b - a) * t_ + s * u * (w0 + (w1 - w0) * t_) / 2); q.append((u, t_, 0))
    f = [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(n) for j in range(n)]; me = mesh("beam", v, f); at = me.attributes.new("bm", "FLOAT_VECTOR", "POINT"); at.data.foreach_set("vector", np.array(q, np.float32).ravel()); o = obj("beam", me, m); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False; return o
def onto(c, x, y, plane_y):
    """Where the picture point (x, y) meets the upright plane at this depth."""
    bpy.context.view_layer.update(); p = c.matrix_world @ fixed(c, x, y, 1); o = c.matrix_world.translation; return o + (p - o) * ((plane_y - o.y) / (p - o).y)
_D = {}
def dumped(file, name, at=(0, 0, 0), yaw=0, k=1.0, keep=None, soft=42, sheen=0, gain=1.0, org=(0, 0, 0), xr=None):
    """A character or place handed over by dump.mjs, standing where asked."""
    import json, base64
    if file not in _D: _D[file] = json.load(open(file))
    e0 = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e0); e0.location = at; e0.rotation_euler = (0, 0, math.radians(yaw)); e0.scale = (k,) * 3; out = []
    for i, p in enumerate([q for q in _D[file] if q["name"] == name]):
        F = np.frombuffer(base64.b64decode(p["tri"]), np.float32).reshape(-1, 6)
        if not len(F) or keep and not keep(i, p, F): continue
        if xr: c = F[:, 0].reshape(-1, 3).mean(1); F = F[np.repeat((c > xr[0]) & (c < xr[1]), 3)]
        if not len(F): continue
        P = np.c_[F[:, 0] - org[0], org[2] - F[:, 2], F[:, 1] - org[1]]; u, ix = np.unique(np.round(P, 4), axis=0, return_inverse=True); T = ix.reshape(-1, 3); ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); T = T[ok]
        if not len(T): continue
        me = mesh(name, u, [tuple(int(a) for a in t) for t in T]); col = np.c_[np.clip(F[:, 3:] * gain, 0, 1), np.ones(len(F))].reshape(-1, 3, 4)[ok].reshape(-1, 4); a = me.color_attributes.new("col", "FLOAT_COLOR", "CORNER"); a.data.foreach_set("color", col.astype(np.float32).ravel()); me.set_sharp_from_angle(angle=math.radians(soft))
        m = mat(name, (1, 1, 1), p["rough"], .4, coat=.15, sheen=sheen); N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; q = N.new("ShaderNodeAttribute"); q.attribute_name = "col"; L.new(q.outputs[0], b.inputs["Base Color"])
        if p["emit"][0] == -1: L.new(q.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .6
        elif max(p["emit"]) > .001: b.inputs["Emission Color"].default_value = (*p["emit"], 1); b.inputs["Emission Strength"].default_value = 1
        if p["alpha"] < .99: b.inputs["Alpha"].default_value = p["alpha"]
        o = obj(name, me, m); o.parent = e0; out.append(o)
    e0["parts"] = len(out); return e0, out
