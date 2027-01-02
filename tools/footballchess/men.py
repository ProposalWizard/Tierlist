"""The six men, carved from our own footballers. Each is posed, dressed up, folded, set on a turned foot, and baked in Cycles.
  python men.py SRC WOOD OUT name [look|bake]     SRC: toon-p*.glb unpacked (plain.mjs) · WOOD: a fine_grained_wood colour picture · OUT: a folder
look = a quick picture; bake = OUT/name.glb with two pictures: (light, grain, tone) and (slope x, slope y, wear).
Blender's axes: z up, he faces -y. 1 = one square of the board."""
import bpy, bmesh, sys, os, math, time, numpy as np; T0 = time.time()
from mathutils import Vector, Matrix, Quaternion, noise
from mathutils.bvhtree import BVHTree
HEAD = [9.]; SRC, WOOD, OUT, WHO = sys.argv[1:5]; MODE = sys.argv[5] if len(sys.argv) > 5 else "look"; SC = None
V = lambda *a: Vector(a)

# ---------- small tools ----------
def link(o): bpy.context.scene.collection.objects.link(o); return o
def obj(name, verts, faces, kind="wood", tone=1., smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update(); o = link(bpy.data.objects.new(name, me)); o["kind"] = kind; paint(o, tone)
    if smooth: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return o
def paint(o, tone):
    me = o.data; a = me.color_attributes.get("tone") or me.color_attributes.new("tone", "FLOAT_COLOR", "POINT"); n = len(me.vertices); t = np.ones((n, 4), np.float32); t[:, :3] = np.asarray(tone, np.float32).reshape(-1, 1) if np.ndim(tone) else tone; a.data.foreach_set("color", t.ravel())
def pts(o): a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get("co", a); return a.reshape(-1, 3)
def setpts(o, P): o.data.vertices.foreach_set("co", np.asarray(P, np.float32).ravel()); o.data.update()
def normals(o): a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertex_normals.foreach_get("vector", a); return a.reshape(-1, 3)
def use(o): bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
def apply(o, kind, **k):
    use(o); m = o.modifiers.new("m", kind)
    for a, b in k.items(): setattr(m, a, b)
    bpy.ops.object.modifier_apply(modifier=m.name); return o
def nz(P, f, seed=0.): return np.array([noise.noise(Vector(p * f) + Vector((seed, seed * 1.7, -seed))) for p in P], np.float32)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lathe(name, prof, n=96, kind="wood", tone=1., at=(0, 0, 0)):
    """prof = [(radius, height)...] from the bottom up; corners get a small round of their own"""
    P = []
    for i, (r, z, *b) in enumerate(prof):
        b = b[0] if b else .006
        if 0 < i < len(prof) - 1 and b > 0:
            a, c, e = np.array([r, z]), np.array(prof[i - 1][:2]), np.array(prof[i + 1][:2]); u, v = c - a, e - a; lu, lv = np.linalg.norm(u), np.linalg.norm(v); k = min(b, lu * .45, lv * .45); p0, p1 = a + u / lu * k, a + v / lv * k
            for t in (0, .33, .67, 1): P.append(tuple((1 - t) ** 2 * p0 + 2 * t * (1 - t) * a + t * t * p1))
        else: P.append((r, z))
    vs = [(r * math.cos(2 * math.pi * j / n) + at[0], r * math.sin(2 * math.pi * j / n) + at[1], z + at[2]) for r, z in P for j in range(n)]; m = len(P); fs = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)]; fs += [tuple(range(n))[::-1], tuple((m - 1) * n + j for j in range(n))]; return obj(name, vs, fs, kind, tone)
def tube(name, path, rad, n=16, kind="wood", tone=1., flat=1.):
    path = [Vector(p) for p in path]; vs, fs = [], []; up = V(0, 0, 1); last = None
    for i, p in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized(); s = (t.cross(up) if last is None else last - t * last.dot(t)); s = (s if s.length > 1e-4 else t.cross(V(1, 0, 0))).normalized(); last = s; q = t.cross(s); r = rad[i] if hasattr(rad, "__len__") else rad
        vs += [p + s * math.cos(a) * r + q * math.sin(a) * r * flat for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    for i in range(len(path) - 1): fs += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    fs += [tuple(range(n))[::-1], tuple((len(path) - 1) * n + j for j in range(n))]; return obj(name, vs, fs, kind, tone)
def curve(ps, n=24):
    ps = [Vector(p) for p in ps]; q = [ps[0] * 2 - ps[1]] + ps + [ps[-1] * 2 - ps[-2]]; out = []
    for i in range(n + 1):
        u = i / n * (len(ps) - 1); k = min(int(u), len(ps) - 2); t = u - k; a, b, c, d = q[k:k + 4]; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out

def weld(o, d=1e-5):
    """close the cracks along the picture's seams"""
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=d); bm.to_mesh(o.data); bm.free(); q = o.data.attributes.get("custom_normal"); q and o.data.attributes.remove(q); q = o.data.attributes.get("sharp_edge"); q and o.data.attributes.remove(q); o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); o.data.update()
# ---------- the man ----------
class Man:
    """one of our footballers, posed bone by bone (which way each bone points), then frozen"""
    def __init__(s, file, head=1.5, hands=1.3, feet=1.25, bulk=1.2, high=1.04):
        old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, file + ".glb")); new = [o for o in bpy.data.objects if o not in old]; s.arm = next(o for o in new if o.type == "ARMATURE"); s.me = max((o for o in new if o.type == "MESH"), key=lambda o: len(o.data.polygons)); s.new = new
        if s.arm.animation_data: s.arm.animation_data_clear()
        s.size = dict(Head=head, LeftHand=hands, RightHand=hands, LeftFoot=feet, RightFoot=feet); s.bulk, s.high = bulk, high
        for b in s.arm.pose.bones: b.rotation_mode = "QUATERNION"
        s.rest = {a: (s.bone(a + "ToeBase")[0] - s.bone(a + "Foot")[0]).normalized() for a in ("Left", "Right")}
    def bone(s, n): bpy.context.view_layer.update(); b = s.arm.pose.bones[n]; return s.arm.matrix_world @ b.head, b
    KID = dict(LeftArm="LeftForeArm", LeftForeArm="LeftHand", RightArm="RightForeArm", RightForeArm="RightHand", LeftUpLeg="LeftLeg", LeftLeg="LeftFoot", RightUpLeg="RightLeg", RightLeg="RightFoot", LeftFoot="LeftToeBase", RightFoot="RightToeBase", Hips="Spine02", Spine02="Spine01", Spine01="Spine", Spine="neck", neck="Head", Head="head_end", LeftHand="LeftHandMiddle1", RightHand="RightHandMiddle1", LeftShoulder="LeftArm", RightShoulder="RightArm")
    def spin(s, n, q):
        """turn a bone (and all that hangs on it) about its own root, in the world's axes"""
        p, b = s.bone(n); M = s.arm.matrix_world; W = M @ b.matrix; W = Matrix.Translation(p) @ q.to_matrix().to_4x4() @ Matrix.Translation(-p) @ W; b.matrix = M.inverted() @ W; bpy.context.view_layer.update()
    def turn(s, n, axis, deg): s.spin(n, Quaternion(V(*axis), math.radians(deg)))
    def aim(s, n, d, roll=0):
        p, b = s.bone(n); e, _ = s.bone(s.KID[n]); d = V(*d).normalized(); s.spin(n, (e - p).normalized().rotation_difference(d)); roll and s.spin(n, Quaternion(d, math.radians(roll)))
    def curl(s, side, deg, thumb=20, but=()):
        """close the fingers; `but` = fingers left straight"""
        h, m, i, l = (s.bone(f"{side}Hand{x}")[0] for x in ("", "Middle1", "Index1", "Little1")); u = (m - h).normalized(); ax = (i - l).normalized(); k = -1 if ax.cross(u).dot(s.palm(side)) > 0 else 1
        for f in ("Index", "Middle", "Ring", "Little"):
            if f in but: continue
            for j, w in ((1, .9), (2, 1.1), (3, .8)):
                a, _ = s.bone(f"{side}Hand{f}{j}"); s.spin(f"{side}Hand{f}{j}", Quaternion(ax, math.radians(-deg * w * k)))
        for j in (2, 3): s.spin(f"{side}HandThumb{j}", Quaternion((m - h).normalized(), math.radians(thumb * k)))
    def palm(s, side):
        h, m, i, l = (s.bone(f"{side}Hand{x}")[0] for x in ("", "Middle1", "Index1", "Little1")); n = (i - l).cross(m - h).normalized(); return n if n.dot(s.bone(f"{side}HandThumb3")[0] - (i + l) / 2) > 0 else -n
    def flat(s, side, out):
        """the boot flat on the ground, turned out a little"""
        r = s.rest[side]; h = math.hypot(r.x, r.y); d = V(out, -1, 0).normalized(); s.aim(f"{side}Foot", (d.x * h, d.y * h, r.z))
    def face(s, side, d):
        """turn the hand about its own length until the palm looks at d"""
        h, m, i, l = (s.bone(f"{side}Hand{x}")[0] for x in ("", "Middle1", "Index1", "Little1")); u = (m - h).normalized(); t, _ = s.bone(f"{side}HandThumb3"); n = (i - l).cross(u).normalized(); n = n if n.dot(t - (i + l) / 2) > 0 else -n; d = V(*d); d = (d - u * d.dot(u)).normalized(); n = (n - u * n.dot(u)).normalized(); a = math.atan2(u.dot(n.cross(d)), n.dot(d)); s.spin(f"{side}Hand", Quaternion(u, a))
    def fan(s, side, deg):
        h, m, i, l = (s.bone(f"{side}Hand{x}")[0] for x in ("", "Middle1", "Index1", "Little1")); n = (i - l).cross(m - h).normalized()
        for f, k in (("Index", -1), ("Middle", -.3), ("Ring", .5), ("Little", 1.4)): s.spin(f"{side}Hand{f}1", Quaternion(n, math.radians(deg * k)))
    def freeze(s, tall, at=(0, 0), yaw=0):
        """bake the pose into a mesh, standing with his lowest boot at 0, `tall` high"""
        for n, k in s.size.items(): s.arm.pose.bones[n].scale = (k, k, k)
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(s.me.evaluated_get(dg)); me.transform(s.me.matrix_world); s.heads = {b.name: np.array(s.arm.matrix_world @ b.head) for b in s.arm.pose.bones}; s.ups = {b.name: np.array(((s.arm.matrix_world @ b.tail) - (s.arm.matrix_world @ b.head)).normalized()) for b in s.arm.pose.bones}
        o = link(bpy.data.objects.new("man", me))
        for g in s.me.vertex_groups: o.vertex_groups.new(name=g.name)
        weld(o, 2e-4); me = o.data
        vg = {g.index: g.name for g in s.me.vertex_groups}; n = len(me.vertices); s.w = {}
        for v in me.vertices:
            for g in v.groups: s.w.setdefault(vg.get(g.group, "?"), np.zeros(n, np.float32))[v.index] = g.weight
        P = pts(o); a = math.radians(yaw); R = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); lo, hi = P[:, 2].min(), P[:, 2].max(); k = tall / (hi - lo); c = s.heads["Hips"]; B = np.diag([s.bulk, s.bulk, 1.]) if s.bulk else np.eye(3)
        s.to = lambda q: ((np.asarray(q) - [c[0], c[1], lo]) @ B.T * k) @ R.T + [at[0], at[1], 0]; w = np.clip(sum(s.w.get(x, 0) for x in ("Head", "head_end", "headfront")) + .5 * s.w.get("neck", 0), 0, 1); w = np.broadcast_to(w, (n,))[:, None]; hp = s.heads["Head"]; Q = (P - hp) / np.array([s.bulk, s.bulk, 1.]) * np.array([1.04, 1.04, 1.]) + hp; setpts(o, s.to(P * (1 - w) + Q * w)); s.heads = {k2: s.to(v) for k2, v in s.heads.items()}; s.ups = {k2: R @ v for k2, v in s.ups.items()}; o["kind"] = "man"; s.o = o; s.k = k
        for q in s.new: bpy.data.objects.remove(q)
        d = sum(s.w.get(f"{a}{b}", 0) for a in ("Left", "Right") for b in ("Foot", "ToeBase")); paint(o, 1 - .42 * step(.25, .6, d)); return o
    def at(s, n): return V(*s.heads[n])

def pictures(o):
    """his painted face and his mask (red cloth, green skin, blue hair), as how dark each place is stained"""
    im = [n.image for n in o.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE" and n.image]; c = next(i for i in im if i.size[0] == 1024); m = next(i for i in im if i.size[0] == 512); g = lambda i: np.array(i.pixels[:], np.float32).reshape(i.size[1], i.size[0], 4)[:, :, :3]; C, K = g(c), g(m).repeat(2, 0).repeat(2, 1)
    lum = C @ [.3, .59, .11]; skin = np.median(lum[(K[:, :, 1] > .8)]); cloth = np.median(lum[K[:, :, 0] > .8]); k = K / np.maximum(K.sum(-1, keepdims=True), .2); ds = np.clip(lum / skin, .0, 1.15) ** 1.25; dc = np.clip(lum / cloth, 0, 1.2) ** 1.6; dh = np.clip(lum / skin, 0, 1.2)
    return c, m, (ds, dc, dh, k)
def tones(o, skin=1., cloth=.66, hair=.36):
    c, m, (ds, dc, dh, k) = pictures(o); T = k[:, :, 1] * ds * skin + k[:, :, 0] * dc * cloth + k[:, :, 2] * dh * hair; im = bpy.data.images.new("tone", 1024, 1024, float_buffer=True); im.colorspace_settings.name = "Non-Color"; A = np.ones((1024, 1024, 4), np.float32); A[:, :, :3] = np.clip(T, 0, 1.2)[:, :, None]; im.pixels.foreach_set(A.ravel()); im.pack(); o["tone"] = im.name; return k
def cloth_of(o):
    """for each point: how much of it is cloth, skin, hair (read from his mask)"""
    me = o.data; K = pictures(o)[2][3]; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", vi); x = np.clip((uv * 1024).astype(int), 0, 1023); out = np.zeros((len(me.vertices), 3), np.float32); out[vi] = K[x[:, 1], x[:, 0]]; return out
def folds(o, lines, amp=.0062, loose=.0016, seed=3.):
    """pulls in the cloth: each line = (from, to, how wide, how many, how deep). Creases run along it and die away at both ends."""
    P, N, K = pts(o), normals(o), cloth_of(o)[:, 0]; d = np.zeros(len(P), np.float32)
    for i, (a, b, wide, many, deep) in enumerate(lines):
        a, b = np.array(a), np.array(b); u = b - a; L = np.linalg.norm(u); u /= L; q = P - a; t = q @ u / L; side = np.cross(u, N); side /= np.linalg.norm(side, axis=1, keepdims=True) + 1e-6; off = q - np.outer(t * L, u); r = np.linalg.norm(off, axis=1); s = np.einsum("ij,ij->i", off, side); warp = nz(P, 5, seed + i) * .035; w = step(-.12, .18, t) * step(1.12, .7, t) * np.exp(-(r / wide) ** 2); f = np.sin((s + warp) / wide * many * math.pi + i * 1.3); crease = np.sign(f) * np.abs(f) ** .7 * (1 - .35 * (f < 0)); d += crease * w * deep
    d = d * amp + (nz(P, 9, seed) + .5 * nz(P, 19, seed)) * loose; setpts(o, P + N * (d * step(.3, .9, K))[:, None])

def number(o, word, y_side, c, size, lift=.006):
    """his number: gold leaf letters laid on the cloth"""
    t = bpy.data.curves.new("n", "FONT"); t.body = word; t.align_x = "CENTER"; t.align_y = "CENTER"; t.size = size; t.extrude = .006; t.bevel_depth = .0022; t.resolution_u = 3; f = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"; t.font = bpy.data.fonts.load(f) if os.path.exists(f) else t.font; q = link(bpy.data.objects.new("n", t)); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(q.evaluated_get(dg)); bpy.data.objects.remove(q); n = link(bpy.data.objects.new("number", me)); n["kind"] = "gold"; apply(n, "REMESH", mode="VOXEL", voxel_size=size * .022); P = pts(n).copy(); tree = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()); c = V(*c); f = V(*y_side).normalized(); r = V(0, 0, 1).cross(f).normalized(); up = f.cross(r); out = []
    for x, y, z in P: p = c + r * x + up * y; h = tree.ray_cast(p + f * .3, -f, .6); out.append((h[0] if h[0] else p) + f * (z + lift))
    setpts(n, out); paint(n, 1.); n.data.polygons.foreach_set("use_smooth", [True] * len(n.data.polygons)); return n

def foot(r=.37):
    """the turned foot: felt, a heavy step, a hollow, a gold line, and the round he stands on. Returns how high its top is"""
    k = r / .37; lathe("foot", [(.20 * k, .004, 0), (.345 * k, 0, .004), (.378 * k, .014, .012), (.378 * k, .050, .012), (.356 * k, .064, .004), (.344 * k, .066, .003), (.340 * k, .084, .004), (.326 * k, .092, .010), (.306 * k, .104, .012), (.300 * k, .122, .008), (.312 * k, .134, .005), (.320 * k, .146, .008), (.313 * k, .160, .006), (.296 * k, .1615, .003), (.20 * k, .1625, 0), (.10 * k, .163, 0), (0, .163)], n=72, tone=.70); lathe("line", [(.337 * k, .068), (.3485 * k, .0685, .002), (.3500 * k, .0815, .003), (.335 * k, .0825)], n=72, kind="gold"); return .163

def wing(side, root, size=1., up=62, back=38):
    """a real wing: an arm of small feathers over a row of long ones, each with its own rib, lapping over the next"""
    out = []; n = 9; X = Vector((side, 0, 0))
    def feather(p, d, face, L, W, tone):
        d = d.normalized(); s = d.cross(face).normalized(); f = s.cross(d).normalized(); nu, nv = 14, 8; vs, fs = [], []
        for sh in (1, -1):
            for i in range(nu + 1):
                u = i / nu; w = W * (min(1, u / .22) ** .6) * (1 - max(0, (u - .62) / .38) ** 2.2) ** .5 if u < 1 else 0
                for j in range(nv + 1):
                    v = j / nv * 2 - 1; rib = .0055 * size * math.exp(-(v / .16) ** 2) * (1 - u * .7); vane = .0016 * math.sin((u * 1.0 - abs(v) * .22) * 58) * (abs(v) > .15); bow = -.05 * L * u * u * 1.6; h = sh * (.0085 * size * (1 - v * v) ** .5 * (1 - .6 * u) + .0025) + (rib + vane if sh > 0 else -rib); vs.append(p + d * L * u + s * (w * v) + f * (h + bow - .012 * v * v))
        m = nv + 1; q = (nu + 1) * m
        for i in range(nu):
            for j in range(nv): a = i * m + j; fs += [(a, a + 1, a + m + 1, a + m), (q + a, q + a + m, q + a + m + 1, q + a + 1)]
        for i in range(nu): a, b = i * m, i * m + nv; fs += [(a, a + m, q + a + m, q + a), (b, q + b, q + b + m, b + m)]
        fs += [tuple(range(0)) or (0, q, q + 1, 1)]; o = obj("feather", vs, [x for x in fs if len(x) > 2], tone=tone); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); out.append(o)
    a, b = math.radians(up), math.radians(back); top = Vector((side * math.cos(a) * math.cos(b), math.cos(a) * math.sin(b), math.sin(a))); face = Vector((side * .18, -.78, .42)); face = (face - top * face.dot(top)).normalized() * 1; arm = curve([root, root + top * .17 * size + X * .03 * size, root + top * .31 * size], 24)
    low = (Vector((side * .50, .42, -.62))).normalized(); tip = (top * .9 + Vector((side * .45, .25, .0))).normalized()
    for i in range(n): t = i / (n - 1); p = arm[int(t * 22) + 1]; feather(p - face * .004 * (n - i) * size, low.lerp(tip, t ** .9), face, size * (.20 + .17 * math.sin(.5 + t * 1.7)), .037 * size, .92 - .05 * (i % 2))
    for i in range(7): t = i / 6; p = arm[int(t * 21) + 1] + face * .014 * size; feather(p, low.lerp(tip, t ** .9), face, size * (.10 + .08 * math.sin(.5 + t * 1.7)), .030 * size, .78)
    out.append(tube("spar", arm, [(.026 - .010 * i / 24) * size for i in range(25)], kind="gold")); return out

# ---------- who is who ----------
def winger():
    """flat out, leaning into it, two carved wings swept back"""
    m = Man("toon-p2", head=1.24, hands=1.2, feet=1.16, bulk=1.14); m.turn("Hips", (1, 0, 0), 20); m.turn("Spine01", (0, 0, 1), -14); m.turn("Spine", (0, 0, 1), -10); m.turn("neck", (1, 0, 0), -12); m.turn("Head", (0, 0, 1), 16); m.turn("Head", (1, 0, 0), -10)
    m.aim("LeftUpLeg", (.07, -.86, -.48)); m.aim("LeftLeg", (.02, .18, -1)); m.aim("LeftFoot", (.05, -.95, -.10)); m.aim("RightUpLeg", (-.05, .36, -1)); m.aim("RightLeg", (-.02, .62, -.78)); m.aim("RightFoot", (0, -.30, -.95))
    m.aim("LeftArm", (.52, .62, -.50)); m.aim("LeftForeArm", (.10, -.55, -.62)); m.aim("RightArm", (-.50, -.42, -.62)); m.aim("RightForeArm", (.06, -.62, .80)); m.aim("RightHand", (.04, -.50, .86), 40); m.curl("Left", 66); m.curl("Right", 66)
    top = foot(); o = m.freeze(1.17, yaw=0); K = tones(o); P = pts(o); P[:, 2] += top - .012; P[:, 1] -= .02; setpts(o, P); up = np.array([0, -.02, top - .012]); h = {k: v + up for k, v in m.heads.items()}
    apply(o, "SUBSURF", levels=2, render_levels=2); HEAD[0] = h["neck"][2] + .03; hips, ne, ls, rs, lk, rk = (h[k] for k in ("Hips", "neck", "LeftArm", "RightArm", "LeftLeg", "RightLeg")); lh, rh = h["LeftUpLeg"], h["RightUpLeg"]
    folds(o, [(rs, lh, .13, 3.2, 1.5), (ls, rh, .13, 3.2, 1.3), (ls + [0, 0, -.06], hips + [.10, 0, .02], .09, 3, 1.1), (rs + [0, 0, -.06], hips + [-.10, 0, .02], .09, 3, 1.1), (lh, lk, .10, 3, 1.2), (rh, rk, .10, 3, 1.2), (rh, lh, .10, 3, .9)])
    chest = (ls + rs) / 2; number(o, "7", (0, 1, .32), chest + [0, .05, -.10], .20); 
    for s in (1, -1): wing(s, Vector(chest) + V(s * .05, .082, .0), .92, 36, 34)
    return m
def stand(m, tall, r=.37, y=0., deep=.012, skin=1., cloth=.66, hair=.36, extra=()):
    """freeze him, set him on his foot, fold his kit. Returns the man and where his joints are"""
    top = foot(r); o = m.freeze(tall); tones(o, skin, cloth, hair); P = pts(o); P[:, 2] += top - deep; P[:, 1] += y; setpts(o, P); up = np.array([0, y, top - deep]); h = {k: v + up for k, v in m.heads.items()}; HEAD[0] = h["neck"][2] + .03; apply(o, "SUBSURF", levels=2, render_levels=2)
    hips, ls, rs, lk, rk, lh, rh = (h[k] for k in ("Hips", "LeftArm", "RightArm", "LeftLeg", "RightLeg", "LeftUpLeg", "RightUpLeg")); folds(o, [(rs, lh, .13, 3.2, 1.2), (ls, rh, .13, 3.2, 1.2), (ls + [0, 0, -.06], hips + [.10, 0, .02], .09, 3, 1.1), (rs + [0, 0, -.06], hips + [-.10, 0, .02], .09, 3, 1.1), (lh, lk, .10, 3, 1.1), (rh, rk, .10, 3, 1.1), *extra]); h["chest"] = (ls + rs) / 2; return o, h
def split(o, near, name, kind="gold", fat=.0, tone=1.):
    """takes the part of him where `near` says so and makes it a thing of its own (gloves)"""
    q = o.copy(); q.data = o.data.copy(); link(q); q.name = name; q["kind"] = kind
    for a, keep in ((o, False), (q, True)):
        bm = bmesh.new(); bm.from_mesh(a.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if (sum(near[v.index] for v in f.verts) / len(f.verts) > .5) != keep], context="FACES"); bm.to_mesh(a.data); bm.free()
    if fat: setpts(q, pts(q) + normals(q) * fat)
    if "tone" in q: del q["tone"]
    paint(q, tone); return q
def cuff(a, b, t, r, wide=.035, thick=.016, kind="gold", tone=1., name="cuff"):
    """a band round a limb, `t` of the way from a to b"""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); c = a.lerp(b, t); return tube(name, [c - d * wide, c - d * wide * .8, c - d * wide * .3, c + d * wide * .3, c + d * wide * .8, c + d * wide], [r, r + thick * .8, r + thick, r + thick, r + thick * .8, r], 28, kind, tone)
def keeper():
    """set for the penalty: knees bent, arms wide, gloves like dinner plates"""
    m = Man("toon-p1", head=1.26, hands=1.9, feet=1.2, bulk=1.24); m.turn("Spine01", (1, 0, 0), 10); m.turn("Head", (1, 0, 0), -6)
    for s, a in ((1, "Left"), (-1, "Right")): m.aim(a + "UpLeg", (s * .40, -.44, -.90)); m.aim(a + "Leg", (s * .10, .34, -1)); m.flat(a, s * .36); m.aim(a + "Arm", (s * .95, -.16, .05)); m.aim(a + "ForeArm", (s * .30, -.22, 1)); m.aim(a + "Hand", (s * .10, -.10, 1), 0); m.face(a, (0, -1, .1)); m.fan(a, 9)
    o, h = stand(m, 1.20, .385, .02); g = split(o, vmap(m, o, "Hand"), "gloves", fat=.014)
    for a in ("Left", "Right"): cuff(h[a + "ForeArm"], h[a + "Hand"], .88, .036, .040)
    number(o, "1", (0, 1, .12), h["chest"] + [0, .05, -.11], .22); number(o, "1", (0, -1, .1), h["chest"] + [0, -.05, -.10], .12); return m
def stopper():
    """a wall with its arms folded"""
    m = Man("toon-p7", head=1.20, hands=1.2, feet=1.25, bulk=1.50); m.turn("Head", (1, 0, 0), 4)
    for s, a in ((1, "Left"), (-1, "Right")): m.aim(a + "UpLeg", (s * .25, -.02, -1)); m.aim(a + "Leg", (s * .08, .05, -1)); m.flat(a, s * .42); m.aim(a + "Arm", (s * .16, -.52, -.84))
    m.aim("LeftForeArm", (-.95, -.06, .22)); m.aim("RightForeArm", (.93, -.34, .16)); m.aim("LeftHand", (-.75, .5, .4)); m.aim("RightHand", (.8, .45, .35)); m.curl("Left", 30); m.curl("Right", 26)
    o, h = stand(m, 1.17, .40); H = Vector(h["Head"]); up = (Vector(h["head_end"]) - H).normalized(); f = V(0, -1, 0); f = (f - up * f.dot(up)).normalized(); sd = f.cross(up).normalized(); tree = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()); c = H + up * .080; ring = []
    for a in np.linspace(0, 2 * math.pi, 49): d = f * math.cos(a) + sd * math.sin(a); q = tree.ray_cast(c + up * (-.012 * math.cos(a)) + d * .4, -d, .6)[0]; ring.append((q if q else c + d * .1) + d * .002)
    for z in (-.011, 0, .011): tube("headband", [q + up * z for q in ring], .0095, 10, "gold")
    number(o, "5", (0, 1, .1), h["chest"] + [0, .05, -.13], .26); return m
def playmaker():
    """upright, and pointing where the pass goes"""
    m = Man("toon-p4", head=1.24, hands=1.25, feet=1.18, bulk=1.14); m.turn("Spine", (0, 0, 1), 10); m.turn("Head", (0, 0, 1), 22); m.turn("Head", (1, 0, 0), -5)
    m.aim("LeftUpLeg", (.20, -.22, -1)); m.aim("LeftLeg", (.06, .10, -1)); m.flat("Left", .35); m.aim("RightUpLeg", (-.16, .12, -1)); m.aim("RightLeg", (-.05, .18, -1)); m.flat("Right", -.5)
    m.aim("LeftArm", (.74, -.34, -.16)); m.aim("LeftForeArm", (.36, -.90, .30)); m.aim("LeftHand", (.34, -.90, .22)); m.face("Left", (-.3, -.1, -1)); m.curl("Left", 74, but=("Index",)); m.aim("RightArm", (-.80, .22, -.66)); m.aim("RightForeArm", (.62, -.34, -.60)); m.aim("RightHand", (.5, -.6, -.5)); m.curl("Right", 40)
    o, h = stand(m, 1.30, .36); cuff(h["RightArm"], h["RightForeArm"], .60, .066, .032, .012); cuff(h["LeftForeArm"], h["LeftHand"], .90, .034, .014, .010); number(o, "10", (0, 1, .1), h["chest"] + [0, .05, -.11], .19); number(o, "10", (.1, -1, .1), h["chest"] + [0, -.05, -.10], .10); return m
def trickster():
    """a jester on one leg, all bells"""
    m = Man("toon-p5", head=1.26, hands=1.35, feet=1.2, bulk=1.24); m.turn("Hips", (0, 1, 0), -6); m.turn("Spine01", (0, 1, 0), 12); m.turn("Head", (0, 1, 0), -14); m.turn("Head", (1, 0, 0), -4)
    m.aim("RightUpLeg", (-.10, .02, -1)); m.aim("RightLeg", (.02, .12, -1)); m.flat("Right", -.25); m.aim("LeftUpLeg", (.42, -.88, -.10)); m.aim("LeftLeg", (-.10, -.20, -1)); m.aim("LeftFoot", (.05, -1, .12))
    m.aim("LeftArm", (.92, .10, .18)); m.aim("LeftForeArm", (.20, -.25, .95)); m.aim("LeftHand", (.55, -.2, .75)); m.aim("RightArm", (-.95, .08, -.22)); m.aim("RightForeArm", (-.25, -.55, -.72)); m.aim("RightHand", (-.75, -.5, -.2)); m.curl("Left", 14); m.curl("Right", 14)
    o, h = stand(m, 1.10, .36, hair=.40); H, N = Vector(h["Head"]), Vector(h["neck"]); up = (Vector(h["head_end"]) - H).normalized(); R = .104; c = H + up * .088; f = V(0, -1, 0); f = (f - up * f.dot(up)).normalized(); sd = f.cross(up).normalized()
    ring = [c + up * .030 + (f * math.cos(a) * 1.07 + sd * math.sin(a)) * R * 1.07 for a in np.linspace(0, 2 * math.pi, 40)]; tube("brim", ring, .017, 12, "gold")
    for i, (d, tone) in enumerate((((sd * 1, .0), .66), ((sd * -1, .0), .30), ((f * -1, 0), .50))):
        d = d[0]; path = curve([c + up * .01 + d * .015, c + up * .105 + d * .050, c + up * .185 + d * .135, c + up * .160 + d * .235, c + up * .070 + d * .285], 30); tube("horn", path, [R * (1.02 - .0 * t) * (1 - t) ** .75 * .96 + .016 for t in np.linspace(0, 1, 31)], 26, "wood", tone); e = path[-1]; bell(e - up * .026 + d * .004, .036)
    for i in range(9):
        a = 2 * math.pi * i / 9; d = V(math.cos(a), math.sin(a), 0); q = N + V(0, 0, -.005); tube("ruff", curve([q + d * .070 + V(0, 0, .012), q + d * .125 + V(0, 0, .004), q + d * .185 - V(0, 0, .040)], 8), [.030, .036, .038, .036, .032, .026, .019, .012, .004], 14, "wood", .66 if i % 2 else .32, .45); bell(q + d * .192 - V(0, 0, .046), .017)
    number(o, "8", (0, 1, .1), h["chest"] + [0, .05, -.15], .20); return m
def bell(c, r):
    o = obj("bell", *ball(c, r), kind="gold"); return o
def ball(c, r, n=20, k=12):
    v = [tuple(Vector(c) + V(math.sin(math.pi * i / k) * math.cos(2 * math.pi * j / n), math.sin(math.pi * i / k) * math.sin(2 * math.pi * j / n), math.cos(math.pi * i / k)) * r * (1 - .07 * math.exp(-((i - k * .58) / .7) ** 2))) for i in range(1, k) for j in range(n)]; t, b = len(v), len(v) + 1; v += [tuple(Vector(c) + V(0, 0, r)), tuple(Vector(c) - V(0, 0, r))]; f = [(a * n + j, (a + 1) * n + j, (a + 1) * n + (j + 1) % n, a * n + (j + 1) % n) for a in range(k - 2) for j in range(n)]; f += [(t, j, (j + 1) % n) for j in range(n)] + [(b, (k - 2) * n + (j + 1) % n, (k - 2) * n + j) for j in range(n)]; return v, f
def striker():
    """he has just scored: fist in the air, a king's crown"""
    m = Man("toon-p6", head=1.24, hands=1.45, feet=1.2, bulk=1.22); m.turn("Spine01", (1, 0, 0), -7); m.turn("Spine", (0, 1, 0), 5); m.turn("Head", (1, 0, 0), -8); m.turn("Head", (0, 0, 1), -8)
    m.aim("LeftUpLeg", (.26, -.30, -1)); m.aim("LeftLeg", (.06, .18, -1)); m.flat("Left", .35); m.aim("RightUpLeg", (-.24, .18, -1)); m.aim("RightLeg", (-.08, .16, -1)); m.flat("Right", -.35)
    m.aim("RightArm", (-.52, -.10, .85)); m.aim("RightForeArm", (.06, -.16, 1)); m.aim("RightHand", (0, -.05, 1)); m.face("Right", (.4, -1, 0)); m.curl("Right", 88, 75); m.aim("LeftArm", (.66, .30, -.66)); m.aim("LeftForeArm", (-.10, -.74, .46)); m.aim("LeftHand", (-.12, -.74, .5)); m.face("Left", (-1, -.1, .2)); m.curl("Left", 88, 75)
    o, h = stand(m, 1.40, .385); H = Vector(h["Head"]); up = (Vector(h["head_end"]) - H).normalized(); c = H + up * .086; f = V(0, -1, 0); f = (f - up * f.dot(up)).normalized(); sd = f.cross(up).normalized(); crown(c - f * .012, f, sd, up, .108)
    cuff(h["RightForeArm"], h["RightHand"], .80, .040, .022, .010); number(o, "9", (0, 1, .1), h["chest"] + [0, .05, -.12], .23); number(o, "9", (0, -1, .1), h["chest"] + [0, -.05, -.10], .12); return m
def crown(c, f, sd, up, R, n=8):
    """a band, eight points with a bead on each, and a dip between"""
    vs, fs, N = [], [], n * 8
    for z, r in ((0, 0), (0, .014), (1, .014), (1, 0)):
        for i in range(N): a = 2 * math.pi * i / N; t = abs((i / 8) % 1 - .5) * 2; top = .058 + .095 * t ** 1.5; q = R * (1 + .30 * (z * top) / .15) + r; vs.append(c + (f * math.cos(a) * 1.06 + sd * math.sin(a)) * q + up * (z * top))
    for k in range(4): fs += [(k * N + i, k * N + (i + 1) % N, ((k + 1) % 4) * N + (i + 1) % N, ((k + 1) % 4) * N + i) for i in range(N)]
    o = obj("crown", vs, fs, "gold"); apply(o, "BEVEL", width=.003, segments=2, limit_method="ANGLE")
    for z in (.006, .040): tube("crown-line", [c + (f * math.cos(a) * 1.06 + sd * math.sin(a)) * (R * (1 + .3 * z / .15) + .014) + up * z for a in np.linspace(0, 2 * math.pi, 49)], .0075, 10, "gold")
    for i in range(n): a = 2 * math.pi * i / n; bell(c + (f * math.cos(a) * 1.06 + sd * math.sin(a)) * (R * 1.306 + .007) + up * .160, .019)
def vmap(m, o, part):
    """after smoothing, which points belong to the hands"""
    d = np.zeros(len(o.data.vertices), np.float32); ns = {g.index: g.name for g in o.vertex_groups}
    for v in o.data.vertices:
        for g in v.groups:
            if part in ns.get(g.group, ""): d[v.index] += g.weight
    return d
MEN = dict(keeper=keeper, stopper=stopper, winger=winger, playmaker=playmaker, trickster=trickster, striker=striker)

# ---------- pictures ----------
def begin():
    global SC
    bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; SC.render.engine = "CYCLES"; SC.cycles.device = "CPU"; SC.render.threads_mode = "FIXED"; SC.render.threads = 3
def wood_nodes(m, o, show):
    """`show`: 'look' a finished light-wood piece; or one thing to bake: tone, grain, wear"""
    m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); out = N.new("ShaderNodeOutputMaterial")
    def nd(t, **k):
        n = N.new("ShaderNode" + t)
        for a, b in k.items(): setattr(n, a, b)
        return n
    if o.get("tone"): t = nd("TexImage"); t.image = bpy.data.images[o["tone"]]; a = nd("Attribute"); a.attribute_name = "tone"; x = nd("Math", operation="MULTIPLY"); L.new(t.outputs[0], x.inputs[0]); L.new(a.outputs[0], x.inputs[1]); tone = x.outputs[0]
    else: t = nd("Attribute"); t.attribute_name = "tone"; tone = t.outputs[0]
    g = nd("TexImage", projection="BOX", projection_blend=.35); g.image = bpy.data.images.load(WOOD, check_existing=True); g.image.colorspace_settings.name = "Non-Color"; c = nd("TexCoord"); mp = nd("Mapping"); mp.inputs["Scale"].default_value = (2.6, 2.6, 1.5); mp.inputs["Rotation"].default_value = (.05, .07, .3); L.new(c.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], g.inputs[0]); geo = nd("NewGeometry"); md = nd("Mapping"); md.inputs["Location"].default_value = (.43, .31, 0); md.inputs["Rotation"].default_value = (.10, .07, 0); md.inputs["Scale"].default_value = (1, 1, .16); L.new(c.outputs["Object"], md.inputs[0]); wv = nd("TexWave", wave_type="RINGS", rings_direction="Z", wave_profile="SAW"); wv.inputs["Scale"].default_value = 7.5; wv.inputs["Distortion"].default_value = 2.6; wv.inputs["Detail"].default_value = 3; wv.inputs["Detail Scale"].default_value = 1.4; L.new(md.outputs[0], wv.inputs[0]); fb = nd("TexNoise"); fm = nd("Mapping"); fm.inputs["Scale"].default_value = (46, 46, 3); L.new(c.outputs["Object"], fm.inputs[0]); L.new(fm.outputs[0], fb.inputs[0]); fb.inputs["Scale"].default_value = 1; bw = nd("RGBToBW"); L.new(g.outputs[0], bw.inputs[0])
    def ma(op, a, b):
        n = nd("Math", operation=op)
        for i, q in enumerate((a, b)):
            if hasattr(q, "links"): L.new(q, n.inputs[i])
            else: n.inputs[i].default_value = q
        return n.outputs[0]
    rings = ma("POWER", wv.outputs[1], 2.2); gr = ma("ADD", ma("ADD", ma("MULTIPLY", bw.outputs[0], .40), ma("MULTIPLY", fb.outputs[0], .20)), ma("MULTIPLY", rings, -.15)); return nd, L, out, tone, ma("ADD", gr, .31), geo.outputs["Pointiness"]
def dress(show="look", dark=False):
    for o in [o for o in bpy.data.objects if o.type == "MESH" and o.get("kind")]:
        m = bpy.data.materials.new("m"); nd, L, out, tone, grain, edge = wood_nodes(m, o, show); gold = o["kind"] == "gold"
        if show == "look":
            b = nd("BsdfPrincipled"); r = nd("ValToRGB"); e = r.color_ramp.elements; stops = [(0, (.030, .010, .006)), (.38, (.10, .032, .016)), (.68, (.40, .18, .066)), (1, (.80, .54, .27))] if not dark else [(0, (.006, .002, .002)), (.38, (.022, .004, .004)), (.68, (.155, .010, .010)), (1, (.30, .050, .030))]
            e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1); e[1].position, e[1].color = stops[3][0], (*stops[3][1], 1)
            for p, q in stops[1:3]: x = e.new(p); x.color = (*q, 1)
            mr = nd("MapRange"); mr.inputs[1].default_value, mr.inputs[2].default_value, mr.inputs[3].default_value, mr.inputs[4].default_value = .28, .62, .62, 1.10; L.new(grain, mr.inputs[0]); mu = nd("Math", operation="MULTIPLY"); L.new(tone, mu.inputs[0]); L.new(mr.outputs[0], mu.inputs[1]); L.new(mu.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .38; b.inputs["Coat Weight"].default_value = .25; b.inputs["Coat Roughness"].default_value = .18
            if gold: b.inputs["Base Color"].default_value = (.78, .46, .13, 1); [L.remove(l) for l in list(b.inputs["Base Color"].links)]; b.inputs["Metallic"].default_value = 1; b.inputs["Roughness"].default_value = .28
            L.new(b.outputs[0], out.inputs[0])
        o.data.materials.clear(); o.data.materials.append(m)
def look(path, views=((-.9, -3.0, 1.9), (0.0, -2.2, 3.0), (1.6, 2.4, 1.5)), size=420, samples=14):
    dress("look"); w = bpy.data.worlds.new("w"); SC.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.30, .36, .42, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .6
    for p, e, s, c in (((-2.5, -2.5, 3.6), 170, 1.2, (1, .93, .82)), ((3, 2.2, 2.2), 130, .8, (.75, .87, 1)), ((2.6, -2.6, 1.4), 28, 2, (1, .9, .8))):
        l = link(bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA"))); l.data.energy = e; l.data.size = s; l.data.color = c; l.location = p; l.rotation_euler = (V(0, 0, .6) - V(*p)).to_track_quat("-Z", "Y").to_euler()
    f = obj("ground", [(-4, -4, 0), (4, -4, 0), (4, 4, 0), (-4, 4, 0)], [(0, 1, 2, 3)]); f["kind"] = ""; fm = bpy.data.materials.new("f"); fm.use_nodes = True; fm.node_tree.nodes["Principled BSDF"].inputs[0].default_value = (.05, .16, .09, 1); fm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .3; f.data.materials.append(fm)
    c = link(bpy.data.objects.new("c", bpy.data.cameras.new("c"))); SC.camera = c; c.data.lens = 70; SC.cycles.samples = samples; SC.cycles.use_denoising = True; SC.render.resolution_x, SC.render.resolution_y = size, int(size * 1.45); SC.view_settings.view_transform = "AgX"
    for i, v in enumerate(views): d = V(*v) - V(0, 0, .62); c.location = V(0, 0, .70) + d.normalized() * 3.9; c.rotation_euler = (V(0, 0, .70) - c.location).to_track_quat("-Z", "Y").to_euler(); SC.render.filepath = f"{path}-{i}.png"; bpy.ops.render.render(write_still=True)
# ---------- the bake ----------
def pass_of(show):
    """every part shines with just the one thing being baked"""
    for o in [o for o in bpy.data.objects if o.type == "MESH" and o.get("kind") in ("wood", "gold", "man")]:
        m = bpy.data.materials.new("m"); nd, L, out, tone, grain, edge = wood_nodes(m, o, show)
        if show in ("light", "slope"): b = nd("BsdfDiffuse"); b.inputs[0].default_value = (.62, .62, .62, 1); L.new(b.outputs[0], out.inputs[0])
        else:
            c = nd("CombineColor"); e = nd("Emission"); L.new(tone, c.inputs[0]); L.new(grain, c.inputs[1]); L.new(edge, c.inputs[2]); L.new(c.outputs[0], e.inputs[0]); L.new(e.outputs[0], out.inputs[0])
        o.data.materials.clear(); o.data.materials.append(m)
def bake(path, tris=7000, size=1024, samples=48):
    hi = [o for o in bpy.data.objects if o.type == "MESH" and o.get("kind") in ("wood", "gold", "man")]; low = []; total = sum(area(o) for o in hi)
    for o in hi:  # fewer triangles, shared out by how much of him each part is; the face keeps more
        q = o.copy(); q.data = o.data.copy(); q["gold"] = int(o["kind"] == "gold"); q["kind"] = ""; link(q); apply(q, "TRIANGULATE"); n = len(q.data.polygons); share = {"man": .56, "foot": .15}.get(o.name.split(".")[0], .29 * area(o) / max(1e-6, sum(area(x) for x in hi if x.name not in ("man", "foot")))); want = max(40, tris * share)
        if n > want: apply(q, "DECIMATE", ratio=want / n)
        bm = bmesh.new(); bm.from_mesh(q.data); hid = [f for f in bm.faces if q.name.startswith("foot") and f.calc_center_median().z < .006 and f.normal.z < -.9]; bmesh.ops.delete(bm, geom=hid, context="FACES"); bm.to_mesh(q.data); bm.free()  # nobody sees under the foot
        q.data.materials.clear(); q.data.materials.append(bpy.data.materials.get("gold" if q["gold"] else "body") or bpy.data.materials.new("gold" if q["gold"] else "body")); low.append(q)
    for q in low:  # the man keeps his own tailor's pattern; everything else is laid out flat
        if q.name.split(".")[0] != "man":
            while q.data.uv_layers: q.data.uv_layers.remove(q.data.uv_layers[0])
            q.data.uv_layers.new(name="UVMap"); use(q); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=.003); bpy.ops.object.mode_set(mode="OBJECT")
        else: q.data.uv_layers[0].name = "UVMap"
        n = len(q.data.polygons); w = q.data.attributes.new("room", "FLOAT", "FACE"); c = np.empty(n * 3, np.float32); q.data.polygons.foreach_get("center", c); v = np.full(n, {"man": 1., "foot": .62}.get(q.name.split(".")[0], .8), np.float32)
        if q.name.split(".")[0] == "man": v[c.reshape(-1, 3)[:, 2] > HEAD[0]] = 1.75
        w.data.foreach_set("value", v)
    bpy.ops.object.select_all(action="DESELECT")
    for q in low: q.select_set(True)
    low.sort(key=lambda q: q["gold"]); bpy.context.view_layer.objects.active = low[0]; bpy.ops.object.join(); lo = low[0]; lo.name = WHO; lo.data.polygons.foreach_set("use_smooth", [True] * len(lo.data.polygons))
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode="OBJECT"); roomy(lo); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(margin=.003, rotate=True); bpy.ops.object.mode_set(mode="OBJECT")
    print("triangles", len(lo.data.polygons), f"{time.time() - T0:.0f}s", flush=True); pics = {}; w = bpy.data.worlds.new("sky"); SC.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; tc = N.new("ShaderNodeTexCoord"); sx = N.new("ShaderNodeSeparateXYZ"); mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value, mr.inputs[2].default_value, mr.inputs[3].default_value, mr.inputs[4].default_value = -.1, 1, .45, 1.5; L.new(tc.outputs["Generated"], sx.inputs[0]); L.new(sx.outputs[2], mr.inputs[0]); L.new(mr.outputs[0], N["Background"].inputs[1]); N["Background"].inputs[0].default_value = (1, 1, 1, 1); g = obj("ground", [(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [(0, 1, 2, 3)]); g["kind"] = ""; gm = bpy.data.materials.new("g"); gm.use_nodes = True; gm.node_tree.nodes["Principled BSDF"].inputs[0].default_value = (.3, .3, .3, 1); g.data.materials.append(gm); SC.cycles.max_bounces = 3
    for show, kind, n in (("slope", "NORMAL", 4), ("stuff", "EMIT", 4), ("light", "DIFFUSE", samples)):
        im = bpy.data.images.new(show, size, size, float_buffer=True); im.colorspace_settings.name = "Non-Color"
        for m in lo.data.materials:
            m.use_nodes = True; t = m.node_tree.nodes.get("to") or m.node_tree.nodes.new("ShaderNodeTexImage"); t.name = "to"; t.image = im; m.node_tree.nodes.active = t
        pass_of(show); SC.cycles.samples = n; lo.hide_render = False; bpy.ops.object.select_all(action="DESELECT")
        for o in hi: o.select_set(True)
        lo.select_set(True); bpy.context.view_layer.objects.active = lo; k = dict(pass_filter={"DIRECT", "INDIRECT"}) if kind == "DIFFUSE" else {}; lo.visible_shadow = lo.visible_diffuse = False; bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=.007, max_ray_distance=.018, margin=6, **k); a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); pics[show] = a.reshape(size, size, 4)[::-1, :, :3].copy(); print(show, pics[show].mean((0, 1)), f'{time.time() - T0:.0f}s', flush=True)
    np.savez_compressed(path + ".npz", **pics); print("light", np.percentile(pics["light"][:, :, 0], [5, 50, 95, 99]), "grain", np.percentile(pics["stuff"][:, :, 1], [5, 50, 95]), "edge", np.percentile(pics["stuff"][:, :, 2], [5, 50, 95]))
    bpy.ops.object.select_all(action="DESELECT"); lo.select_set(True); bpy.ops.export_scene.gltf(filepath=path + ".glb", use_selection=True, export_materials="PLACEHOLDER", export_yup=True, export_apply=True, export_tangents=False)
def roomy(o):
    """gives the face more of the picture and the foot less, a whole patch at a time"""
    me = o.data; L = len(me.loops); uv = np.empty(L * 2, np.float32); me.uv_layers[0].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); vi = np.empty(L, np.int32); me.loops.foreach_get("vertex_index", vi); w = np.empty(len(me.polygons), np.float32); me.attributes["room"].data.foreach_get("value", w); up = list(range(len(me.polygons))); key = {}
    def top(i):
        while up[i] != i: up[i] = up[up[i]]; i = up[i]
        return i
    for p in me.polygons:
        for l in p.loop_indices: k = (vi[l], round(float(uv[l, 0]), 5), round(float(uv[l, 1]), 5)); q = key.setdefault(k, p.index); up[top(p.index)] = top(q)
    big = {}
    for p in me.polygons: a = big.setdefault(top(p.index), [0, 0]); a[0] += w[p.index]; a[1] += 1
    print("patches", len(big)); 
    for p in me.polygons: a = big[top(p.index)]; uv[list(p.loop_indices)] *= a[0] / a[1]
    me.uv_layers[0].data.foreach_set("uv", uv.ravel()); me.attributes.remove(me.attributes["room"])
def area(o): return sum(p.area for p in o.data.polygons)

if __name__ == "__main__":
    begin(); MEN[WHO](); MODE == "bake" and bake(f"{OUT}/{WHO}"); print({o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH"}); look(f"{OUT}/{WHO}") if MODE == "look" else None
