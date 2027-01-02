"""
Clay: shapes that melt into each other, for the people of the raid. Each shape is a distance sum (numpy); `skin()` finds the surface and gives Blender a mesh.
A man is sculpted again for every pose, so elbows, coats and jowls never crack. He faces +X, +Y is his left, +Z up, one unit is about a metre.
"""
import bpy, math
import numpy as np
from mathutils import Vector
F32 = np.float32
v3 = lambda *a: np.array(a, F32)
def rot(rx=0, ry=0, rz=0):
    """turn about X, then Y (positive = nods forward), then Z"""
    a, b, c = (math.cos(rx), math.sin(rx)), (math.cos(ry), math.sin(ry)), (math.cos(rz), math.sin(rz))
    X = np.array([[1, 0, 0], [0, a[0], -a[1]], [0, a[1], a[0]]]); Y = np.array([[b[0], 0, b[1]], [0, 1, 0], [-b[1], 0, b[0]]]); Z = np.array([[c[0], -c[1], 0], [c[1], c[0], 0], [0, 0, 1]]); return (Z @ Y @ X).astype(F32)
class Frame:
    """a place and a turn; `f(x, y, z)` is that point out in the world, `f.sub(...)` a frame inside it"""
    def __init__(s, o=(0, 0, 0), R=None, k=1.0): s.o = np.array(o, F32); s.R = np.eye(3, dtype=F32) if R is None else R; s.k = k
    def __call__(s, x, y, z): return s.o + s.R @ v3(x, y, z) * s.k
    def sub(s, x=0, y=0, z=0, k=1.0, **r): return Frame(s(x, y, z), s.R @ rot(**r), s.k * k)
    def inv(s, P): return ((P - s.o) @ s.R) / s.k
L2 = lambda q: np.sqrt((q * q).sum(-1))
HERE = []
class S:
    """a shape: f(points) -> distance, and the box it lives in"""
    def __init__(s, f, lo, hi):
        s.lo, s.hi = np.array(lo, F32), np.array(hi, F32)
        def far(P):   # a whole handful of points nowhere near it: no need to ask
            if HERE: g = float(np.maximum(np.maximum(s.lo - HERE[1], HERE[0] - s.hi), 0).max())
            return np.full(P.shape[:-1], g, F32) if HERE and g > 0.17 else f(P)
        s.f = far
    def __or__(s, o): return S(lambda P: np.minimum(s.f(P), o.f(P)), np.minimum(s.lo, o.lo), np.maximum(s.hi, o.hi))
    def melt(s, o, k=0.05):
        def f(P): a, b = s.f(P), o.f(P); h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * 0.25
        return S(f, np.minimum(s.lo, o.lo) - k * 0.3, np.maximum(s.hi, o.hi) + k * 0.3)
    def cut(s, o, k=0.02):
        def f(P): a, b = s.f(P), -o.f(P); h = np.maximum(k - np.abs(a - b), 0) / k; return np.maximum(a, b) + h * h * k * 0.25
        return S(f, s.lo, s.hi)
    def keep(s, o, k=0.02): return s.cut(S(lambda P: -o.f(P), o.lo, o.hi), k)
    def grow(s, r): return S(lambda P: s.f(P) - r, s.lo - r, s.hi + r)
    def shell(s, t): return S(lambda P: np.abs(s.f(P)) - t, s.lo - t, s.hi + t)
    def rough(s, g, by): return S(lambda P: s.f(P) - g(P), s.lo - by, s.hi + by)
def around(c, r): c = np.array(c, F32); return c - r, c + r
def ball(c, r): c = np.array(c, F32); return S(lambda P: L2(P - c) - r, *around(c, r))
def egg(f, x, y, z, lx, ly, lz, **t):
    """an egg inside frame f"""
    g = f.sub(x, y, z, **t); r = v3(lx, ly, lz)
    def d(P): q = g.inv(P); a = L2(q / r); b = L2(q / (r * r)); return a * (a - 1) / np.maximum(b, 1e-5) * g.k
    return S(d, *around(g.o, max(lx, ly, lz) * g.k))
def limb(a, b, ra, rb):
    """a tapering limb"""
    a, b = np.array(a, F32), np.array(b, F32); ba = b - a; l2 = max(1e-9, float(ba @ ba)); m = max(ra, rb)
    def d(P): h = np.clip(((P - a) @ ba) / l2, 0, 1); return L2(P - a - h[..., None] * ba) - (ra + (rb - ra) * h)
    return S(d, np.minimum(a, b) - m, np.maximum(a, b) + m)
def tube(pts, r, k=0.0):
    """a rope through the points; r may change along it"""
    rs = r if hasattr(r, "__len__") else [r] * len(pts); s = None
    for i in range(len(pts) - 1): q = limb(pts[i], pts[i + 1], rs[i], rs[i + 1]); s = q if s is None else (s.melt(q, k) if k else s | q)
    return s
def block(f, x, y, z, hx, hy, hz, r=0.02, taper=0.0, **t):
    """a rounded box; taper narrows it upward"""
    g = f.sub(x, y, z, **t); h = v3(hx, hy, hz) - r
    def d(P): q = g.inv(P); w = 1 - taper * np.clip(q[..., 2] / hz, -1, 1) * 0.5; q = np.stack([q[..., 0] / w, q[..., 1] / w, q[..., 2]], -1); a = np.abs(q) - h; return (L2(np.maximum(a, 0)) + np.minimum(a.max(-1), 0) - r) * g.k
    return S(d, *around(g.o, math.sqrt(hx * hx + hy * hy + hz * hz) * (1 + taper * 0.5) * g.k))
def ring(f, x, y, z, R, r, sx=1.0, sy=1.0, **t):
    """a ring lying flat in its frame, squashed by sx, sy"""
    g = f.sub(x, y, z, **t)
    def d(P): q = g.inv(P); a = np.sqrt((q[..., 0] / sx) ** 2 + (q[..., 1] / sy) ** 2) - R; return (np.sqrt(a * a * min(sx, sy) ** 2 + q[..., 2] ** 2) - r) * g.k
    return S(d, *around(g.o, (R * max(sx, sy) + r) * g.k))
def half(f, x, y, z, **t):
    """everything below a flat cut"""
    g = f.sub(x, y, z, **t); return S(lambda P: g.inv(P)[..., 2] * g.k, (-9,) * 3, (9,) * 3)
def noise(P, scale, seed=0):
    """soft lumps, -1 to 1"""
    q = P * scale + seed * 7.31; i = np.floor(q).astype(np.int32); f = q - i; f = f * f * (3 - 2 * f); out = 0
    def h(a, b, c): n = (a * 374761393 + b * 668265263 + c * 2147483647 * 3 + seed * 1274126177) & 0x7FFFFFFF; n = ((n ^ (n >> 13)) * 1274126177) & 0x7FFFFFFF; return (n ^ (n >> 16)) % 65536 / 32768.0 - 1
    i = i.astype(np.int64)
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): out = out + h(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c) * np.where(a, f[..., 0], 1 - f[..., 0]) * np.where(b, f[..., 1], 1 - f[..., 1]) * np.where(c, f[..., 2], 1 - f[..., 2])
    return out.astype(F32)
def surface(s, h):
    """the surface as points and squares: looks only in the blocks it passes through"""
    B = 8; lo = s.lo - 2 * h; n = np.maximum(1, np.ceil((s.hi + 2 * h - lo) / (h * B)).astype(int)); c = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing="ij"), -1).reshape(-1, 3)
    d = s.f((lo + (c + 0.5) * h * B).astype(F32)); near = np.abs(d) < h * B * 1.15 + 0.02; N = n * B + 1; V = np.ones(N, F32) * 9
    big = np.repeat(np.repeat(np.repeat(d.reshape(n), B, 0), B, 1), B, 2); V[:-1, :-1, :-1] = np.where(big < 0, -9, 9)
    o = np.stack(np.meshgrid(*[np.arange(B + 1)] * 3, indexing="ij"), -1).reshape(-1, 3); k = c[near]
    k = k[np.lexsort((k[:, 2] // 3, k[:, 1] // 3, k[:, 0] // 3))]
    for a in range(0, len(k), 27): q = (k[a:a + 27, None] * B + o[None]).reshape(-1, 3); p = (lo + q * h).astype(F32); HERE[:] = [p.min(0), p.max(0)]; V[q[:, 0], q[:, 1], q[:, 2]] = s.f(p)
    HERE.clear()
    neg = V < 0; M = tuple(x - 1 for x in N); acc = np.zeros(M + (3,), F32); cnt = np.zeros(M, F32)
    for ax in range(3):
        e = [slice(None)] * 3; g = [slice(None)] * 3; e[ax] = slice(0, -1); g[ax] = slice(1, None); a, b = V[tuple(e)], V[tuple(g)]; w = np.argwhere(neg[tuple(e)] != neg[tuple(g)]); t = a[tuple(w.T)] / (a[tuple(w.T)] - b[tuple(w.T)]); p = w.astype(F32); p[:, ax] += t; u, v = (ax + 1) % 3, (ax + 2) % 3
        for i in (0, 1):
            for j in (0, 1): q = w.copy(); q[:, u] -= i; q[:, v] -= j; ok = (q >= 0).all(1) & (q < np.array(M)).all(1); np.add.at(acc, tuple(q[ok].T), p[ok]); np.add.at(cnt, tuple(q[ok].T), 1)
    idx = np.full(M, -1, np.int64); use = cnt > 0; idx[use] = np.arange(use.sum()); P = lo + acc[use] / cnt[use][:, None] * h; Q = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3; e = [slice(None)] * 3; g = [slice(None)] * 3; e[ax] = slice(0, -1); g[ax] = slice(1, None); w = np.argwhere(neg[tuple(e)] != neg[tuple(g)]); w = w[(w[:, u] > 0) & (w[:, v] > 0) & (w[:, u] < M[u]) & (w[:, v] < M[v])]; f = neg[tuple(w.T)]
        def at(i, j): q = w.copy(); q[:, u] -= i; q[:, v] -= j; return idx[tuple(q.T)]
        q = np.stack([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], 1); Q.append(np.where(f[:, None], q, q[:, ::-1]))
    return P.astype(F32), np.concatenate(Q)
def normals(s, P, e=0.004): return (lambda g: g / np.maximum(L2(g)[:, None], 1e-6))(np.stack([s.f(P + v3(*(e if i == a else 0 for i in range(3)))) - s.f(P - v3(*(e if i == a else 0 for i in range(3)))) for a in range(3)], -1))
hexa = lambda h: np.array([(lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)], F32)
DONE = []
def skin(s, mat, col="#ffffff", h=0.01, paint=None, smooth=True, fine=1.0):
    """put a shape on the stage. `paint(points, colour)` may change the colour point by point"""
    P, Q = surface(s, h * DETAIL[0]); me = bpy.data.meshes.new("c"); me.vertices.add(len(P)); me.vertices.foreach_set("co", P.ravel()); me.loops.add(Q.size); me.loops.foreach_set("vertex_index", Q.ravel().astype(np.int32)); me.polygons.add(len(Q)); me.polygons.foreach_set("loop_start", np.arange(0, Q.size, 4, dtype=np.int32)); me.update(calc_edges=True)
    me.polygons.foreach_set("use_smooth", np.full(len(Q), smooth)); c = np.tile(hexa(col), (len(P), 1)).astype(F32)
    if paint is not None: c = paint(P, c)
    a = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.concatenate([c, np.ones((len(c), 1), F32)], 1).ravel()); me.materials.append(material(mat)); o = bpy.data.objects.new("c", me); bpy.context.scene.collection.objects.link(o); DONE.append(o); return o
DETAIL = [1.0]
mixc = lambda a, b, k: a + (b - a) * np.clip(k, 0, 1)[..., None]
step = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1)
def fuzz(s, n, length, rad, col, paint=None, comb=(0, 0, -0.5), curl=0.35, seed=1, h=0.02, where=None, mat="hair", seg=4):
    """real hairs standing on a shape"""
    P, Q = surface(s, h); R = np.random.default_rng(seed); A = L2(np.cross(P[Q[:, 1]] - P[Q[:, 0]], P[Q[:, 2]] - P[Q[:, 0]])) + 1e-9; i = R.choice(len(Q), n, p=A / A.sum()); u, v = R.random((2, n, 1)).astype(F32); q = P[Q[i]]; p = (q[:, 0] * (1 - u) + q[:, 1] * u) * (1 - v) + (q[:, 3] * (1 - u) + q[:, 2] * u) * v
    if where is not None: p = p[where(p)]
    n = len(p); N = normals(s, p); c = np.tile(hexa(col), (n, 1)).astype(F32); c = paint(p, c) if paint is not None else c; c = c * (0.72 + 0.5 * R.random((n, 1)).astype(F32)); L = length * (0.55 + 0.6 * R.random((n, 1)).astype(F32)); D = N + np.array(comb, F32) + R.normal(0, curl, (n, 3)).astype(F32); D /= L2(D)[:, None]
    t = np.linspace(0, 1, seg, dtype=F32); bend = np.array(comb, F32) * 0.6; X = p[:, None] + (N[:, None] * (0.6 * t[None, :, None]) + D[:, None] * (0.5 * t[None, :, None]) + bend * (t[None, :, None] ** 2) * 0.5) * L[:, None]
    hc = bpy.data.hair_curves.new("h"); hc.add_curves([seg] * n); hc.points.foreach_set("position", X.ravel()); hc.points.foreach_set("radius", np.tile(np.linspace(rad, rad * 0.25, seg, dtype=F32), n)); a = hc.attributes.new("Col", "FLOAT_COLOR", "CURVE"); a.data.foreach_set("color", np.concatenate([c, np.ones((n, 1), F32)], 1).ravel())
    hc.materials.append(material(mat)); o = bpy.data.objects.new("h", hc); bpy.context.scene.collection.objects.link(o); DONE.append(o); return o
# ── what things are made of: worn, never one flat colour
MAT = dict(  # roughness, bump kind, size, strength, sheen, under-skin light, metal, colour change
    skin=(0.48, "pore", 55, 0.10, 0, 0.16, 0, 0.16), wool=(0.95, "knit", 62, 0.55, 0.5, 0, 0, 0.3), cloth=(0.85, "weave", 130, 0.22, 0.2, 0, 0, 0.25), felt=(1.0, "lump", 90, 0.35, 0.6, 0, 0, 0.35), leather=(0.42, "crack", 34, 0.3, 0, 0, 0, 0.4), rubber=(0.38, "lump", 30, 0.06, 0, 0, 0, 0.2),
    brick=(0.95, "lump", 70, 0.7, 0, 0, 0, 0.5), metal=(0.32, "lump", 40, 0.08, 0, 0, 1, 0.3), brass=(0.3, "lump", 40, 0.08, 0, 0, 1, 0.3), eye=(0.08, None, 1, 0, 0, 0, 0, 0), teeth=(0.25, None, 1, 0, 0, 0.1, 0, 0.1), foam=(0.95, "lump", 60, 0.5, 0, 0.1, 0, 0.15), hair=(0.55, None, 1, 0, 0.1, 0, 0, 0), glass=(0.05, None, 1, 0, 0, 0, 0, 0), glow=(0.5, None, 1, 0, 0, 0, 0, 0), plain=(0.6, None, 1, 0, 0, 0, 0, 0.1))
def material(name):
    if name in bpy.data.materials: return bpy.data.materials[name]
    ro, kind, size, st, sheen, sss, metal, var = MAT[name]; m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes.new, t.links.new; b = t.nodes["Principled BSDF"]; I = b.inputs
    if name == "glass":   # spectacle lenses: a shine and nothing else
        t.nodes.clear(); o = N("ShaderNodeOutputMaterial"); mx = N("ShaderNodeMixShader"); g = N("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = 0.03; tr = N("ShaderNodeBsdfTransparent"); fr = N("ShaderNodeFresnel"); fr.inputs[0].default_value = 1.35; L(fr.outputs[0], mx.inputs[0]); L(tr.outputs[0], mx.inputs[1]); L(g.outputs[0], mx.inputs[2]); L(mx.outputs[0], o.inputs[0]); return m
    if name == "glow": I["Emission Color"].default_value = (1, 0.85, 0.5, 1); I["Emission Strength"].default_value = 2.5; return m
    a = N("ShaderNodeAttribute"); a.attribute_name = "Col"; co = N("ShaderNodeTexCoord"); col = a.outputs["Color"]; I["Roughness"].default_value = ro; I["Metallic"].default_value = metal; I["Specular IOR Level"].default_value = 0.5 if name not in ("wool", "felt", "foam", "brick") else 0.15
    def mul(c, k, f=1.0, typ="MULTIPLY"): x = N("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = typ; x.inputs[0].default_value = f; L(c, x.inputs[6]); (L(k, x.inputs[7]) if not isinstance(k, tuple) else setattr(x.inputs[7], "default_value", k)); return x.outputs[2]
    def ramp(v, p0, c0, p1, c1): r = N("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position, e[0].color, e[1].position, e[1].color = p0, c0, p1, c1; L(v, r.inputs[0]); return r.outputs[0]
    if sheen: I["Sheen Weight"].default_value = sheen; I["Sheen Roughness"].default_value = 0.4
    if sss: I["Subsurface Weight"].default_value = sss; I["Subsurface Radius"].default_value = (0.06, 0.02, 0.012); I["Subsurface Scale"].default_value = 1.0
    if var:   # patches: faded, rubbed, mottled
        n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 7; n.inputs["Detail"].default_value = 6; L(co.outputs["Object"], n.inputs["Vector"]); col = mul(col, ramp(n.outputs[0], 0.3, (1 - var, 1 - var * (1.15 if name == "skin" else 1), 1 - var, 1), 0.7, (1.06, 1.06, 1.06, 1)))
        ao = N("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = 0.09; ao.samples = 2; dirt = (0.5, 0.2, 0.14, 1) if name == "skin" else (0.3, 0.24, 0.2, 1); col = mul(col, ramp(ao.outputs["AO"], 0.15, dirt, 0.8, (1, 1, 1, 1)))
        if name not in ("skin", "teeth", "foam"):   # rubbed pale on the corners, muddy near the ground
            g = N("ShaderNodeNewGeometry"); col = mul(col, ramp(g.outputs["Pointiness"], 0.52, (0, 0, 0, 1), 0.62, (0.16, 0.15, 0.13, 1)), 1.0, "ADD")
        if name not in ("teeth", "foam", "brass"):
            g2 = N("ShaderNodeNewGeometry"); s = N("ShaderNodeSeparateXYZ"); L(g2.outputs["Position"], s.inputs[0]); n2 = N("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 16; n2.inputs["Detail"].default_value = 5; L(co.outputs["Object"], n2.inputs["Vector"]); q = N("ShaderNodeMath"); q.operation = "MULTIPLY_ADD"; q.inputs[1].default_value = 0.5; L(n2.outputs[0], q.inputs[0]); L(s.outputs[2], q.inputs[2]); x = N("ShaderNodeMix"); x.data_type = "RGBA"; L(ramp(q.outputs[0], 0.3, (1, 1, 1, 1), 0.46, (0, 0, 0, 1)), x.inputs[0]); L(col, x.inputs[6]); x.inputs[7].default_value = (0.085, 0.048, 0.024, 1); col = x.outputs[2]
    L(col, I["Base Color"])
    if kind:
        if kind == "knit": n = N("ShaderNodeTexVoronoi"); n.inputs["Scale"].default_value = size; o = n.outputs["Distance"]
        elif kind == "crack": n = N("ShaderNodeTexVoronoi"); n.feature = "DISTANCE_TO_EDGE"; n.inputs["Scale"].default_value = size; o = n.outputs["Distance"]
        else: n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = size; n.inputs["Detail"].default_value = 4; o = n.outputs[0]
        L(co.outputs["Object"], n.inputs["Vector"]); bp = N("ShaderNodeBump"); bp.inputs["Strength"].default_value = st; bp.inputs["Distance"].default_value = 0.01; L(o, bp.inputs["Height"]); L(bp.outputs[0], I["Normal"])
    return m
# ── the stage
def reset():
    DONE.clear(); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = "CYCLES"; c = s.cycles; c.samples = 48; c.use_denoising = True; c.max_bounces = 3; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.06; s.render.threads_mode = "FIXED"; s.render.threads = 3; s.render.film_transparent = True
    s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Punchy"; s.view_settings.exposure = 0.35; w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.72, 1.0, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.75
    def lamp(d, e, col, ang): l = bpy.data.objects.new("l", bpy.data.lights.new("l", "SUN")); l.data.energy = e; l.data.color = col; l.data.angle = ang; l.rotation_euler = Vector(d).to_track_quat("Z", "Y").to_euler(); s.collection.objects.link(l)
    lamp((0.75, -0.55, 0.85), 4.2, (1.0, 0.86, 0.66), 0.05); lamp((-0.9, 0.5, 0.45), 2.6, (0.55, 0.72, 1.0), 0.3)   # late sun, and the sky on his back edge
def camera(w, h, scale, at=(0, 0, 0.7), elev=40, turn=45, lens=None):
    s = bpy.context.scene; cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); s.collection.objects.link(cam); s.camera = cam; e, a = math.radians(elev), math.radians(turn); f = Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e))); far = 12
    if lens: cam.data.lens = lens; far = scale * lens / 36
    else: cam.data.type = "ORTHO"; cam.data.ortho_scale = scale
    cam.location = Vector(at) + f * far; cam.rotation_euler = f.to_track_quat("Z", "Y").to_euler(); s.render.resolution_x, s.render.resolution_y = w, h
def ground():
    """grass and mud under him, for a portrait"""
    bpy.ops.mesh.primitive_plane_add(size=30); o = bpy.context.object; m = bpy.data.materials.new("turf"); m.use_nodes = True; t = m.node_tree; N, L = t.nodes.new, t.links.new; n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 2.2; n.inputs["Detail"].default_value = 10; c = N("ShaderNodeTexCoord"); L(c.outputs["Object"], n.inputs["Vector"]); r = N("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position, e[0].color, e[1].position, e[1].color = 0.42, (0.10, 0.058, 0.03, 1), 0.56, (0.075, 0.13, 0.03, 1); L(n.outputs[0], r.inputs[0]); b = t.nodes["Principled BSDF"]; L(r.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.95; q = N("ShaderNodeBump"); q.inputs["Strength"].default_value = 0.9; q.inputs["Distance"].default_value = 0.05; L(n.outputs[0], q.inputs["Height"]); L(q.outputs[0], b.inputs["Normal"]); o.data.materials.append(m); return o
def snap(path, samples=48): s = bpy.context.scene; s.cycles.samples = samples; s.render.filepath = path; s.render.image_settings.file_format = "PNG"; bpy.ops.render.render(write_still=True)
