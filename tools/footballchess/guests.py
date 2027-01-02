"""The eight regulars, made from our own people: aged, dressed, given things to hold and habits, then painted with baked light in Cycles.
  python guests.py SRC OUT name [look|bake] [frame...]     SRC: unpacked toon GLBs, as for men.py
bake = OUT/g-name.glb (skin, bones, three face shapes, one key pose a frame) + OUT/g-name.npz (colour with its light, slope).
Everything is built on the body at rest (arms out), in metres: z up, he faces -y. Poses: 0 calm, 1 and 2 his habit, 3 glad, 4 sorry, 5 thinking."""
import sys, os, math, time; ARGS = sys.argv[:]; SRC, OUT, WHO = ARGS[1:4]; MODE = ARGS[4] if len(ARGS) > 4 else "look"; SHOW = [int(x) for x in ARGS[5:]] or [0]
sys.argv = [ARGS[0], SRC, "", OUT, WHO]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import men; from men import *; T0 = time.time(); MODE = ARGS[4] if len(ARGS) > 4 else "look"
TOP = .135  # the table top, above his hips
FACE = {  # eyes: middle across, middle up, half wide, half high; then how far forward the eyes are, the brow, nose tip, mouth (across, up, half wide, forward), chin. Measured for the star game.
 "toon-mgr": [[-.0519, 1.6371, .0178, .0099], [.0467, 1.6384, .0214, .0106], .1652, 1.6615, [-.002, 1.5809, .2149], [0, 1.546, .022, .1881], 1.511],
 "toon-p21": [[-.048, 1.6541, .0161, .0115], [.042, 1.6542, .0189, .0104], .1418, 1.6848, [.002, 1.6147, .1915], [.0016, 1.5783, .0285, .1643], 1.5233],
 "toon-p22": [[-.0464, 1.6741, .0173, .0065], [.0381, 1.6744, .0163, .0071], .1553, 1.6953, [.004, 1.6322, .1977], [-.0039, 1.5931, .028, .1709], 1.5321],
 "toon-p6": [[-.0464, 1.6741, .0173, .0065], [.0381, 1.6744, .0163, .0071], .1553, 1.6953, [.004, 1.6322, .1977], [-.0039, 1.5931, .028, .1709], 1.5321],
 "toon-p8": [[-.0501, 1.6992, .0171, .0104], [.0427, 1.6992, .0188, .0104], .1458, 1.7284, [-.0054, 1.6348, .1931], [-.0001, 1.5915, .0293, .1734], 1.5209],
 "toon-w2": [[-.0328, 1.5279, .012, .0042], [.0296, 1.5279, .012, .0042], .0971, 1.551, [-.002, 1.5015, .1369], [-.0016, 1.4715, .027, .1245], 1.4191],
 "toon-w10": [[-.0372, 1.5511, .0131, .0076], [.0338, 1.5514, .0154, .0071], .0572, 1.5759, [-.0048, 1.5177, .0948], [0, 1.4885, .0214, .0767], 1.4428],
 "toon-w1": [[-.0352, 1.5431, .0109, .0045], [.0358, 1.5431, .0109, .0045], .0783, 1.5663, [0, 1.5112, .1088], [0, 1.481, .026, .0896], 1.4428],
 "toon-k1": [[-.0437, 1.3745, .0174, .0099], [.0432, 1.3746, .0176, .0098], .0945, 1.4041, [-.002, 1.3345, .1267], [.0032, 1.3051, .0101, .109], 1.2651],
 "toon-k2": [[-.0411, 1.6048, .0165, .0088], [.0412, 1.6049, .0164, .0086], .0816, 1.634, [.002, 1.5579, .1179], [-.0011, 1.5263, .009, .0998], 1.4833]}
def rgb(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return np.array([v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in c], np.float32)
G = lambda x, c, w: np.exp(-((x - c) / w) ** 2)

def pair(o):
    """his painted picture and his mask, both 1024 across whatever size they came in"""
    im = [n.image for n in o.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE" and n.image]; m = next((i for i in im if "mask" in i.name.lower()), None) or min(im, key=lambda i: i.size[0] if len({x.size[0] for x in im}) > 1 else -im.index(i)); c = next(i for i in im if i != m)
    def g(i): a = np.array(i.pixels[:], np.float32).reshape(i.size[1], i.size[0], 4)[:, :, :3]; k = np.arange(1024); return a[k * a.shape[0] // 1024][:, k * a.shape[1] // 1024]
    return g(c), g(m)
def zones(o):
    """for each point: how much of it is cloth, skin, hair"""
    me = o.data; K = pair(o)[1]; K = K / np.maximum(K.sum(-1, keepdims=True), .2); uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get("uv", uv); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", vi); x = np.clip((uv.reshape(-1, 2) * 1024).astype(int), 0, 1023); out = np.zeros((len(me.vertices), 3), np.float32); out[vi] = K[x[:, 1], x[:, 0]]; return out
class Guest(Man):
    def __init__(s, file, skin=None, hair="#777777", cloth="#445566", keep=False, bulk=0., cut=-.10, big=1.09):
        super().__init__(file); bpy.context.view_layer.update(); s.file = file; f = FACE[file]; s.eyes, s.eyeZ, s.brow, s.nose, s.mouth, s.chin = f[:2], f[2], f[3], f[4], f[5], f[6]
        for b in s.arm.pose.bones: b.matrix_basis.identity()
        bpy.context.view_layer.update(); W = s.arm.matrix_world.copy(); s.J = {b.name: np.array(W @ b.head_local) for b in s.arm.data.bones}; s.J["top"] = np.array(W @ s.arm.data.bones["head_end"].head_local)
        o = s.me; o.data.transform(s.me.matrix_world); o.parent = None; o.matrix_world = Matrix.Identity(4); [o.modifiers.remove(m) for m in list(o.modifiers)]; weld(o, 2e-4); hip = s.J["Hips"][2]; s.hip = hip; s.arms = min(1.02, float(np.linalg.norm(s.J["LeftForeArm"] - s.J["LeftArm"]) + np.linalg.norm(s.J["LeftHand"] - s.J["LeftForeArm"])) / .50); print("arms", s.arms, "chin", s.chin - hip, "neck", s.J["neck"][2] - hip)
        arms = {x.index for x in o.vertex_groups if "Arm" in x.name or "Hand" in x.name}; keep_ = [sum(q.weight for q in v.groups if q.group in arms) > .4 for v in o.data.vertices]; bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < hip + cut and not keep_[v.index]], context="VERTS"); bm.to_mesh(o.data); bm.free(); s.N = len(o.data.vertices)
        me = o.data; vg = {g.index: g.name for g in o.vertex_groups}; P = pts(o).copy(); w = np.array([min(1, sum(q.weight for q in v.groups if vg[q.group] in ("Head", "head_end", "headfront")) + .25 * sum(q.weight for q in v.groups if vg[q.group] == "neck")) for v in me.vertices], np.float32)[:, None]; n0 = s.J["Head"] + [0, 0, -.01]; B = lambda q: n0 + (np.asarray(q, np.float32) - n0) * big; setpts(o, P * (1 - w) + B(P) * w)  # a bigger head reads from further off
        bx = lambda x: float(B([x, 0, 0])[0]); by = lambda y: float(B([0, y, 0])[1]); bz = lambda z: float(B([0, 0, z])[2]); s.eyes = [[bx(a), bz(b), c * big, d * big] for a, b, c, d in s.eyes]; s.eyeZ = -by(-s.eyeZ); s.brow = bz(s.brow); s.nose = [bx(s.nose[0]), bz(s.nose[1]), -by(-s.nose[2])]; s.mouth = [bx(s.mouth[0]), bz(s.mouth[1]), s.mouth[2] * big, -by(-s.mouth[3])]; s.chin = bz(s.chin); s.J["top"] = B(s.J["top"])
        s.low = o; h = o.copy(); h.data = me.copy(); link(h); h.name = "body"; apply(h, "SUBSURF", levels=2, render_levels=2); s.hi = h; h["kind"] = "man"; n = len(h.data.vertices); s.w = {}
        for v in h.data.vertices:
            for g in v.groups: s.w.setdefault(vg.get(g.group, "?"), np.zeros(n, np.float32))[v.index] = g.weight
        s.head = np.clip(sum(s.w.get(x, 0) for x in ("Head", "head_end", "headfront", "neck")), 0, 1); s.K = zones(h); s.paint0(skin, hair, cloth, keep); s.dye = np.zeros((n, 4), np.float32); s.props = []; P = pts(h)
        if bulk: body = np.clip(1 - s.head - sum(s.w.get(f"{a}Hand", 0) for a in ("Left", "Right")), 0, 1); belly = G(P[:, 2], hip + .16, .17) * step(.05, -.10, P[:, 1]) * (np.abs(P[:, 0]) < .3); setpts(h, P + normals(h) * (body * (.35 + 1.1 * belly) * bulk)[:, None])
    def paint0(s, skin, hair, cloth, keep):
        """his own painted picture, with the cloth and the hair in new colours"""
        C, K = pair(s.low); lin = np.where(C < .04045, C / 12.92, ((C + .055) / 1.055) ** 2.4); lum = lin @ np.array([.3, .59, .11], np.float32); k = K / np.maximum(K.sum(-1, keepdims=True), .25)
        md = lambda q: max(.01, float(np.median(lum[q]))) if q.any() else .2
        S = lin * (rgb(skin) / np.median(lin[k[:, :, 1] > .8], axis=0) if skin else 1.); hl = np.clip(lum / md(k[:, :, 2] > .8), 0, 2.2)[:, :, None] ** .8; cl = np.clip(lum / md(k[:, :, 0] > .8), 0, 1.5)[:, :, None]; cc = lin if keep else rgb(cloth) * cl; T = S * k[:, :, 1:2] + cc * k[:, :, :1] + rgb(hair) * hl * k[:, :, 2:3]; q = bpy.data.images.new("paint", 1024, 1024, float_buffer=True); q.colorspace_settings.name = "Non-Color"; A = np.ones((1024, 1024, 4), np.float32); A[:, :, :3] = np.clip(T, 0, 1); q.pixels.foreach_set(A.ravel()); q.pack(); s.paint = q.name
        me = s.hi.data; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get("uv", uv); uv = np.clip((uv.reshape(-1, 2) * 1024).astype(int), 0, 1023); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", vi); s.seen = np.zeros((len(me.vertices), 3), np.float32); s.seen[vi] = lin[uv[:, 1], uv[:, 0]]
    def suit(s, coat, shirt=None, tie=None):
        """new cloth for the man whose suit is painted on: coat, shirt and tie told apart by how dark and where they are"""
        P = pts(s.hi); hands = sum(s.w.get(f"{a}Hand{b}", 0) for a in ("Left", "Right") for b in ("", "Index1", "Thumb1", "Middle1", "Ring1", "Little1", "Index2", "Thumb2", "Middle2", "Ring2", "Little2", "Index3", "Thumb3", "Middle3", "Ring3", "Little3")); body = step(.55, .35, s.head) * step(.6, .3, hands); l = s.seen @ np.array([.3, .59, .11]); pale = step(.10, .22, l); fr = (P[:, 1] < 0) * (abs(P[:, 0]) < .10); weave = .90 + .14 * (np.sin(P[:, 0] * 420 + np.abs((P[:, 2] * 60) % 2 - 1) * 5) > 0); s.put(rgb(coat) * (weave * (.72 + .5 * np.clip(l / .02, 0, 1.2)))[:, None], body * (1 - pale)); s.K[:, 0] = np.maximum(s.K[:, 0], body)
        if shirt: s.put(shirt, body * pale)
        if tie: t = fr * (abs(P[:, 0]) < .030) * (1 - pale) * (P[:, 2] > s.J["Spine01"][2] + .02); s.put(tie, body * step(.3, .7, t.astype(np.float32)))
    # ---- on the body
    def put(s, c, a):
        """dye some of him: colour, and how much at each point"""
        a = np.clip(a, 0, 1)[:, None]; c = rgb(c) if isinstance(c, str) else c; d = s.dye; k = d[:, 3:] * (1 - a) + a; d[:, :3] = np.where(k > 1e-5, (d[:, :3] * d[:, 3:] * (1 - a) + c * a) / np.maximum(k, 1e-5), 0); d[:, 3:] = k
    def push(s, d): setpts(s.hi, pts(s.hi) + normals(s.hi) * np.asarray(d)[:, None])
    def along(s, side):
        """how far down the arm each point is: 0 the shoulder, 1 the elbow, 2 the wrist; and whether it is on that arm"""
        P = pts(s.hi); a, b, c = (s.J[side + x] for x in ("Arm", "ForeArm", "Hand")); u = (P - a) @ (b - a) / ((b - a) @ (b - a)); v = (P - b) @ (c - b) / ((c - b) @ (c - b)); on = np.clip(s.w.get(side + "Arm", 0) + s.w.get(side + "ForeArm", 0) + s.w.get(side + "Hand", 0) + s.w.get(side + "Shoulder", 0) * .5, 0, 1); return np.where(v > 0, 1 + v, np.clip(u, -1, 1)), on
    def sleeves(s, colour, to=1.93, puff=.010, folds_=1., end=True):
        for side in ("Left", "Right"):
            t, on = s.along(side); P = pts(s.hi); bare = s.K[:, 1] * step(.3, .7, on); m = bare * (t < to) * (t > .2); s.put(colour, step(.35, .6, m)); ring = np.sin(t * 24 + nz(P, 7, 3) * 3.2) * .5 + .5; near = G(t, 1, .30) + .55 * G(t, 1.8, .22) + .3 * G(t, .35, .2); s.push(np.where(t < to, step(.3, .7, on) * (bare * puff + (ring ** 1.6 - .3) * near * .0075 * folds_), 0))
            if end: a, b = s.J[side + "ForeArm"], s.J[side + "Hand"]; s.ring(a + (b - a) * (to - 1 - .03), b - a, .0075, colour, side + "ForeArm", lift=.001)
    def ring(s, c, d, r, colour, bone=None, lift=.0, tone=1., n=36, flat=1.):
        """a hem: a tube laid on the cloth all the way round at c, across d"""
        tree = s.tree(); c = V(*c); d = V(*d).normalized(); u = d.orthogonal().normalized(); v = d.cross(u); q = []
        for a in np.linspace(0, 2 * math.pi, n + 1): e = u * math.cos(a) + v * math.sin(a); h = tree.ray_cast(c, e, .4); q.append((h[0] if h[0] else c + e * .05) + e * lift)
        return s.prop(tube("hem", q, r, 8, "man", tone, flat), colour, bone)
    def tree(s): s.hi.data.update(); return BVHTree.FromObject(s.hi, bpy.context.evaluated_depsgraph_get())
    def prop(s, o, colour, bone=None, rough=0.):
        """a thing he wears: painted, and hung on a bone or (None) on whatever part of him is nearest"""
        o["kind"] = "man"; o["colour"] = tuple(float(x) for x in (rgb(colour) if isinstance(colour, str) else colour)); s.props.append((o, bone)); return o
    def smooth(s, lines, amp=.0062):
        o = s.hi; old = men.cloth_of; men.cloth_of = lambda q: np.clip(s.K + np.stack([s.dye[:, 3] * (s.head < .3)] * 3, -1) * [1, 0, 0], 0, 1); folds(o, lines, amp); men.cloth_of = old
    def creases(s, more=()):
        J = s.J; L, R, h = J["LeftArm"], J["RightArm"], J["Hips"]; s.smooth([(R, h + [.10, -.05, .05], .13, 3.2, 1.0), (L, h + [-.10, -.05, .05], .13, 3.2, 1.0), (L + [-.02, 0, -.05], h + [.16, 0, .05], .09, 3, 1.1), (R + [.02, 0, -.05], h + [-.16, 0, .05], .09, 3, 1.1), *more])
    # ---- the face
    def front(s): P = pts(s.hi); return P, P[:, 0], P[:, 2], step(-.02, -.06, P[:, 1] + 0) * s.head
    def age(s, k=1.):
        """lines on the forehead, crow's feet, bags, and the two lines beside the mouth; cheeks sink, brow comes forward"""
        P, x, z, f = s.front(); d = np.zeros(len(P), np.float32); e = (s.eyes[0][0] + s.eyes[1][0]) / 2; gap = abs(s.eyes[1][0] - s.eyes[0][0]) / 2; U = gap / .046
        for i in range(3): d -= G(z - .006 * np.cos((x - e) / .05), s.brow + (.026 + i * .014) * U, .0028) * step(.075 * U, .03 * U, abs(x - e)) * .0032
        for ex, ez, ew, eh in s.eyes:
            sg = 1 if ex > e else -1; o = ex + sg * ew * 1.25
            for a in (-.5, 0, .5): q = (x - o) * sg; d -= G(z - ez - a * q, 0, .0024) * step(0, .004, q) * step(.030 * U, .012 * U, q) * .0030
            bag = G(np.hypot((x - ex) / (ew * 1.5), (z - ez + eh * 1.3) / (eh * 1.9)), 1., .17) * (z < ez - eh * .8); d -= bag * .0026; d += G(np.hypot((x - ex) / (ew * 1.2), (z - ez + eh * 1.6) / eh), 0, .7) * .0024
        nx, nz_, mx, mz, mw = s.nose[0], s.nose[1], s.mouth[0], s.mouth[1], max(s.mouth[2], .020 * U)
        for sg in (-1, 1): t = np.clip((nz_ + .012 - z) / (nz_ + .012 - mz + .012), 0, 1); q = (x - mx) * sg - (.019 * U + (mw + .014 * U - .019 * U) * t ** .8); d += (G(q, 0, .0035) * -.0052 + G(q, .008, .007) * .0030) * step(0, .12, t) * step(1, .8, t) * (z > mz - .016) * (z < nz_ + .014)
        d -= G(np.hypot((abs(x - e) - .058 * U) / .018, (z - (nz_ - .012)) / .024), 0, 1) * .0035; s.push(d * f * k); s.lines = d * f * k; s.put("#8a3d2a", np.clip(-d * f * 62 * k, 0, .42))
    def rosy(s, c="#c8452f", a=.30):
        P, x, z, f = s.front(); U = abs(s.eyes[1][0] - s.eyes[0][0]) / .092; e = (s.eyes[0][0] + s.eyes[1][0]) / 2; s.put(c, f * a * (G(np.hypot((abs(x - e) - .052 * U) / (.024 * U), (z - s.nose[1] - .004) / (.018 * U)), 0, 1) + .8 * G(np.hypot((x - s.nose[0]) / (.014 * U), (z - s.nose[1]) / (.014 * U)), 0, 1) * (P[:, 1] < -s.eyeZ - .01)))
    def brows(s, colour, fat=.006, drop=0.):
        """brows one can see from across the room"""
        t = s.tree(); e = (s.eyes[0][0] + s.eyes[1][0]) / 2
        for ex, ez, ew, eh in s.eyes:
            sg = 1 if ex > e else -1; q = []
            for i in range(9): u = i / 8; x = e + sg * (abs(ex - e) - ew * 1.05 + u * ew * 2.5); z = s.brow + .002 + .006 * math.sin(u * 2.6) - u * drop; h = t.ray_cast(V(x, -.5, z), V(0, 1, 0), 1.); q.append((h[0] if h[0] else V(x, -s.eyeZ, z)) + V(0, -.001, 0))
            o = tube("brow", curve(q, 18), [fat * (.55 + .6 * math.sin(.5 + 2.5 * i / 18)) for i in range(19)], 8, "man", 1., .8); P = pts(o); setpts(o, P + normals(o) * (nz(P, 190, 4) * .0016)[:, None]); s.prop(o, colour, "Head")
    def beard(s, colour, long=.045, wide=1., tash=True, full=True):
        P, x, z, f = s.front(); U = abs(s.eyes[1][0] - s.eyes[0][0]) / .092; mx, mz, mw = s.mouth[0], s.mouth[1], max(.026 * U, s.mouth[2]); y = P[:, 1]; ax = abs(x - mx); ear = s.nose[1] + .012; side = step(.02, .075 * U, ax)
        line = mz + .006 + side * (ear - mz); jaw = step(line + .004, line - .012, z) * step(s.chin - .05, s.chin - .022, z) * step(.055, .005, y) if full else 0 * z; lip = G(np.hypot(ax / (mw * .80), (z - mz + .003) / .0085), 0, 1.02); jaw = jaw * (1 - np.clip(lip * 1.5, 0, 1)); m = G(np.hypot((ax - .5 * mw) / (mw * .72), (z - mz - .0125 * U + ax * .20) / (.0080 * U)), 0, 1.05) * (tash and 1.) * (y < -.05); M = np.clip(np.maximum(jaw, 1.25 * m), 0, 1) * s.head
        lock = np.sin((x - mx) * 330 + nz(P, 22, 9) * 3.6 + z * 30) * .5 + .5; d = jaw * (.006 + long * .42 * step(ear, s.chin, z) * (1 - .5 * side)) + np.clip(m, 0, 1) * .0095; d = d * s.head * (.80 + .30 * lock); N = normals(s.hi).copy(); N[:, 2] -= jaw * 1.1 * step(mz, s.chin, z); N[:, 0] *= 1 - .3 * jaw; setpts(s.hi, P + N * d[:, None]); c = rgb(colour); s.put(c * (.62 + .50 * lock[:, None]), step(.16, .42, M)); s.hair = M
    def tuck(s, inside):
        """whatever of his hair would come through a hat is pushed in under it: inside(P) says where each point may be"""
        P = pts(s.hi); q = inside(P); w = s.head[:, None]; setpts(s.hi, P * (1 - w) + q * w)
    def glasses(s, colour="#c69a3e", r=.027, wire=.0021, drop=.004):
        e = (s.eyes[0][0] + s.eyes[1][0]) / 2; U = abs(s.eyes[1][0] - s.eyes[0][0]) / .092; r *= U; y = -s.eyeZ - .024 * U; c = [V(ex, y, ez - drop) for ex, ez, *_ in s.eyes]
        for k in c: s.prop(tube("rim", [k + V(math.cos(a) * r, .004 * abs(math.cos(a)) , math.sin(a) * r * .94) for a in np.linspace(0, 2 * math.pi, 33)], wire, 7, "man"), colour, "Head")
        s.prop(tube("bridge", curve([c[0] + V(r, 0, .003), V(e, y - .004, c[0].z + .009), c[1] + V(-r, 0, .003)], 10), wire, 7, "man"), colour, "Head"); ear = s.J["Head"][1] - .004
        for k, sg in zip(c, (-1, 1)): s.prop(tube("arm", curve([k + V(sg * r, .003, .006), k + V(sg * (r + .018 * U), .030, .009), V(e + sg * .088 * U, ear, k.z + .008)], 10), wire, 6, "man"), colour, "Head")
    def skull(s):
        """the middle of his head, and how wide, deep and high it is above the brow"""
        P = pts(s.hi)[(s.head > .9) & (s.K[:, 2] > .4) | (s.head > .95) & (pts(s.hi)[:, 2] > s.brow + .02)]; lo, hi = np.percentile(P, 2, axis=0), np.percentile(P, 98, axis=0); return (lo + hi) / 2, (hi - lo) / 2, P[:, 2].max()
    # ---- how he sits
    def reach(s, side, to, elbow=(0, 0, -1)):
        """puts the wrist at `to` (from the hips, metres, his left is +x); the elbow goes towards `elbow`"""
        a, _ = s.bone(side + "Arm"); b, _ = s.bone(side + "ForeArm"); c, _ = s.bone(side + "Hand"); t = V(to[0] * s.arms, to[1] * s.arms, s.hip + to[2]); L1, L2 = (b - a).length, (c - b).length; d = t - a; D = min(d.length, (L1 + L2) * .998); d.normalize(); k = (L1 * L1 - L2 * L2 + D * D) / (2 * D); h = math.sqrt(max(0, L1 * L1 - k * k)); e = V(*elbow); e = (e - d * e.dot(d)).normalized(); q = a + d * k + e * h; s.aim(side + "Arm", q - a); b, _ = s.bone(side + "ForeArm"); s.aim(side + "ForeArm", a + d * D - b)
    def hand(s, side, to, d, palm, elbow=(0, 0, -1), curl=12, thumb=10): s.reach(side, to, elbow); s.aim(side + "Hand", d); s.face(side, palm); s.curl(side, curl, thumb)
    def shot(s, frame, pose):
        for b in s.arm.pose.bones: b.matrix_basis.identity()
        bpy.context.view_layer.update(); s.turn("Spine02", (1, 0, 0), 4); pose(s)
        for b in s.arm.pose.bones: b.keyframe_insert("rotation_quaternion", frame=frame + 1)
    def hold(s, o, colour, bone, frame):
        """a thing built where it is at `frame`, handed to a bone"""
        SC.frame_set(frame + 1); bpy.context.view_layer.update(); b = s.arm.pose.bones[bone]; M = s.arm.matrix_world @ b.bone.matrix_local @ b.matrix.inverted() @ s.arm.matrix_world.inverted(); o.data.transform(M); return s.prop(o, colour, bone)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "guests_cast.py")).read())

# ---------- putting him together ----------
def finish(g):
    g.dye.shape; a = g.hi.data.color_attributes.new("dye", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", g.dye.ravel()); P = pts(g.hi); ld = np.zeros(len(P), np.float32)
    for ex, ez, ew, eh in g.eyes: u, v = (P[:, 0] - ex) / (ew * 1.18), (P[:, 2] - ez) / (eh * 1.25); inn = (u * u + v * v < 1) * (P[:, 1] < -.55 * g.eyeZ); ld = np.maximum(ld, inn * (.25 + .75 * np.clip(.5 + .5 * v, 0, 1)))
    a = g.hi.data.color_attributes.new("lid", "FLOAT_COLOR", "POINT"); q = np.ones((len(P), 4), np.float32); q[:, :3] = ld[:, None]; a.data.foreach_set("color", q.ravel()); top = (P[:, 1] < -.55 * g.eyeZ) * sum(G(np.hypot(P[:, 0] - e[0], P[:, 2] - e[1] - e[3] * 2.1), 0, e[3] * .5) for e in g.eyes); g.lidat = P[np.argmax(top)]; setpts(g.low, P[:g.N]); tree = BVHTree.FromObject(g.low, bpy.context.evaluated_depsgraph_get()); names = {x.index: x.name for x in g.low.vertex_groups}; lows = [g.low]
    def weigh(o, bone):
        for v in o.data.vertices:
            if bone: (o.vertex_groups.get(bone) or o.vertex_groups.new(name=bone)).add([v.index], 1, "REPLACE"); continue
            f = tree.find_nearest(v.co)[2]; w = {}
            for i in g.low.data.polygons[f].vertices:
                for x in g.low.data.vertices[i].groups: w[names[x.group]] = w.get(names[x.group], 0) + x.weight / len(g.low.data.polygons[f].vertices)
            for k, q in w.items(): (o.vertex_groups.get(k) or o.vertex_groups.new(name=k)).add([v.index], q, "REPLACE")
    for o, bone in g.props: weigh(o, bone); a = o.data.color_attributes.new("dye", "FLOAT_COLOR", "POINT"); n = len(o.data.vertices); c = np.ones((n, 4), np.float32); c[:, :3] = o["colour"]; t = np.empty(n * 4, np.float32); o.data.color_attributes["tone"].data.foreach_get("color", t); c[:, :3] *= t.reshape(-1, 4)[:, :1]; a.data.foreach_set("color", c.ravel())
    for o in [g.hi] + [p[0] for p in g.props]: m = o.modifiers.new("arm", "ARMATURE"); m.object = g.arm; o.data.materials.clear(); o.data.materials.append(stuff(g, o is g.hi))
def stuff(g, body):
    m = bpy.data.materials.new("m"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; a = N.new("ShaderNodeVertexColor"); a.layer_name = "dye"; b.inputs["Roughness"].default_value = .62; b.inputs["Specular IOR Level"].default_value = .3; nz_ = N.new("ShaderNodeTexNoise"); nz_.inputs["Scale"].default_value = 140; nz_.inputs["Detail"].default_value = 4; c = N.new("ShaderNodeTexCoord"); L.new(c.outputs["Object"], nz_.inputs[0]); hs = N.new("ShaderNodeHueSaturation"); mr = N.new("ShaderNodeMapRange"); mr.inputs[3].default_value, mr.inputs[4].default_value = .84, 1.16; L.new(nz_.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], hs.inputs["Value"]); L.new(hs.outputs[0], b.inputs["Base Color"])
    if body: t = N.new("ShaderNodeTexImage"); t.image = bpy.data.images[g.paint]; x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(a.outputs[1], x.inputs[0]); L.new(t.outputs[0], x.inputs[6]); L.new(a.outputs[0], x.inputs[7]); L.new(x.outputs[2], hs.inputs["Color"])
    else: L.new(a.outputs[0], hs.inputs["Color"])
    return m
def shapes(g, lo):
    """smile, sorry and brows-up, in the same numbers the star game's faces use"""
    P = pts(lo).copy(); lo.shape_key_add(name="Basis"); x, z = P[:, 0], P[:, 2]; e = (g.eyes[0][0] + g.eyes[1][0]) / 2; U = abs(g.eyes[1][0] - g.eyes[0][0]) / .092; mx, mz = g.mouth[:2]; mw = max(g.mouth[2], .024 * U); f = step(-.35 * g.eyeZ, -.75 * g.eyeZ, P[:, 1]) * (z > g.chin - .05) * (z < g.brow + .12); ax = abs(x - mx); sg = np.sign(x - mx); corner = G(np.hypot((ax - mw) / (.018 * U), (z - mz) / (.015 * U)), 0, 1) * f; cheek = G(np.hypot((ax - .050 * U) / (.022 * U), (z - g.nose[1] + .002) / (.020 * U)), 0, 1) * f; brow = G(np.hypot((abs(x - e) - .046 * U) / (.036 * U), (z - g.brow) / (.014 * U)), 0, 1) * f; inner = G(np.hypot((abs(x - e) - .022 * U) / (.018 * U), (z - g.brow) / (.014 * U)), 0, 1) * f; mid = G(np.hypot(ax / (mw * .7), (z - mz) / (.010 * U)), 0, 1) * f
    for name, d in (("smile", np.stack([sg * corner * .0070, -cheek * .0045 + corner * .002, corner * .0085 + cheek * .0050 - mid * .0016], -1)), ("sorry", np.stack([-sg * corner * .0015, 0 * x, -corner * .0075 + inner * .0070 - G(abs(x - e), .07 * U, .02 * U) * brow * .003], -1)), ("brows", np.stack([0 * x, 0 * x, brow * .0085], -1))): k = lo.shape_key_add(name=name); k.data.foreach_set("co", (P + d * U).astype(np.float32).ravel()); k.value = 0
def lights():
    w = bpy.data.worlds.new("w"); SC.world = w; w.use_nodes = True; b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (.62, .70, .80, 1); b.inputs[1].default_value = .50
    for p, e, s, c in (((-1.5, -1.9, 2.0), 42, 1.1, (1, .88, .70)), ((1.7, -.6, 1.3), 13, .9, (.70, .84, 1)), ((.9, 1.7, 1.7), 34, .7, (1, .76, .50)), ((0, -1.1, .05), 3.2, .9, (.75, .95, .78))): l = link(bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA"))); l.data.energy = e; l.data.size = s; l.data.color = c; q = V(p[0], p[1], GST.hip + p[2] - .35); l.location = q; l.rotation_euler = (V(0, -.1, GST.hip + .5) - q).to_track_quat("-Z", "Y").to_euler()
def sight(path):
    lights(); z = GST.hip + TOP; t = obj("table", [(-1, -1.2, z), (1, -1.2, z), (1, -.17, z), (-1, -.17, z), (-1, -1.2, z - .03), (1, -1.2, z - .03), (1, -.17, z - .03), (-1, -.17, z - .03)], [(0, 1, 2, 3), (2, 3, 7, 6)], smooth=False); m = bpy.data.materials.new("t"); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs[0].default_value = (.06, .03, .016, 1); t.data.materials.append(m); SC.cycles.samples = 14; SC.cycles.use_denoising = True; SC.view_settings.view_transform = "AgX"; SC.render.resolution_x = SC.render.resolution_y = 560; GST.low.hide_render = True; cen = V(0, -.08, GST.hip + .40)
    for f in SHOW:
        SC.frame_set(f + 1)
        for i, d in enumerate(((.12, -1, .20), (.9, -.8, .5)) if len(SHOW) == 1 else ((.12, -1, .20),)): c = link(bpy.data.objects.new("c", bpy.data.cameras.new("c"))); SC.camera = c; c.data.lens = 70; c.location = cen + V(*d).normalized() * 2.15; c.rotation_euler = (cen - c.location).to_track_quat("-Z", "Y").to_euler(); SC.render.filepath = f"{path}-{f}-{i}.png"; bpy.ops.render.render(write_still=True)
def card(path):
    """his portrait for the cards: the real light, clear behind him"""
    lights(); SC.frame_set(1); SC.cycles.samples = 64; SC.cycles.use_denoising = True; SC.view_settings.view_transform = "AgX"; SC.view_settings.look = "AgX - Medium High Contrast"; SC.view_settings.exposure = .25; SC.render.film_transparent = True; SC.render.resolution_x = SC.render.resolution_y = 560; GST.low.hide_render = True; cen = V(0, -.10, GST.chin - .005); c = link(bpy.data.objects.new("c", bpy.data.cameras.new("c"))); SC.camera = c; c.data.lens = 85; c.location = cen + V(.16, -1, .10).normalized() * (1.95 if WHO.startswith("twin") else 1.62); c.rotation_euler = (cen - c.location).to_track_quat("-Z", "Y").to_euler(); SC.render.filepath = path + "-card.png"; SC.render.image_settings.color_mode = "RGBA"; bpy.ops.render.render(write_still=True)
def bake_guest(path, size=1024):
    lights(); z = GST.hip + TOP; t = obj("table", [(-1, -1.2, z), (1, -1.2, z), (1, -.17, z), (-1, -.17, z)], [(0, 1, 2, 3)], smooth=False); m = bpy.data.materials.new("t"); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs[0].default_value = (.10, .055, .03, 1); t.data.materials.append(m); SC.frame_set(1); GST.low.hide_render = False; SC.render.film_transparent = False; his = [GST.hi] + [p[0] for p in GST.props]; lo = GST.low; lo.data.materials.clear(); lo.data.materials.append(bpy.data.materials.new("skin")); lo.data.uv_layers[0].name = "UVMap"; lows = [lo]
    def outward(q): # every small thing must face outwards, or its light is measured on the inside
        use(q); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT"); m = len(q.data.polygons) * 3; cs, ns = np.empty(m, np.float32), np.empty(m, np.float32); q.data.polygons.foreach_get("center", cs); q.data.polygons.foreach_get("normal", ns); cs, ns = cs.reshape(-1, 3), ns.reshape(-1, 3)
        if ((cs - cs.mean(0)) * ns).sum() < 0: q.data.flip_normals()
    for o, _ in GST.props:
        outward(o); q = o.copy(); q.data = o.data.copy(); link(q); [q.modifiers.remove(x) for x in list(q.modifiers)]; q.data.materials.clear(); q.data.materials.append(lo.data.materials[0])
        while q.data.uv_layers: q.data.uv_layers.remove(q.data.uv_layers[0])
        q.data.uv_layers.new(name="UVMap"); use(q); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.004); bpy.ops.object.mode_set(mode="OBJECT"); lows.append(q)
    # some hands come without a place in the picture of their own
    use(lo); uv = np.empty(len(lo.data.loops) * 2, np.float32); lo.data.uv_layers[0].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); bare = [float(np.ptp(uv[list(f.loop_indices)], axis=0).max()) < 1e-5 for f in lo.data.polygons]; print("bare", sum(bare))
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_mode(type="FACE"); bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.object.mode_set(mode="OBJECT"); lo.data.polygons.foreach_set("select", bare); bpy.ops.object.mode_set(mode="EDIT"); any(bare) and bpy.ops.uv.smart_project(angle_limit=math.radians(75), island_margin=.004); bpy.ops.object.mode_set(mode="OBJECT")
    for q in lows:
        n = len(q.data.polygons); c = np.empty(n * 3, np.float32); q.data.polygons.foreach_get("center", c); c = c.reshape(-1, 3); v = np.full(n, 1. if q is lo else .8, np.float32)
        if q is lo: v[c[:, 2] > GST.chin - .01] = 2.1; v[(c[:, 1] > .08) & (c[:, 2] > GST.chin)] = .9; v[c[:, 2] < GST.hip + .05] = .5
        q.data.attributes.new("room", "FLOAT", "FACE").data.foreach_set("value", v)
    bpy.ops.object.select_all(action="DESELECT"); [q.select_set(True) for q in lows]; bpy.context.view_layer.objects.active = lo; bpy.ops.object.join(); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode="OBJECT"); roomy(lo)
    # a sliver with no size can be blown up by the line above until nothing else has room
    uv = np.empty(len(lo.data.loops) * 2, np.float32); lo.data.uv_layers[0].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); big = np.array([np.ptp(uv[list(f.loop_indices)], axis=0).max() / math.sqrt(max(f.area, 1e-7)) for f in lo.data.polygons]); bad = np.nonzero((big > np.median(big) * 12) | ~np.isfinite(big))[0]; print("slivers", len(bad))
    for i in bad: l = list(lo.data.polygons[i].loop_indices); uv[l] = np.nan_to_num(uv[l[0]])
    lo.data.uv_layers[0].data.foreach_set("uv", uv.ravel()); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(margin=.003, rotate=True); bpy.ops.object.mode_set(mode="OBJECT")
    if len(bad): # it borrows the colour of its nearest neighbour
        uv = np.empty(len(lo.data.loops) * 2, np.float32); lo.data.uv_layers[0].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
        from mathutils.kdtree import KDTree
        off = set(bad.tolist()); ok = [f.index for f in lo.data.polygons if f.index not in off]; kd = KDTree(len(ok)); [kd.insert(lo.data.polygons[i].center, i) for i in ok]; kd.balance()
        for i in bad: q = lo.data.polygons[kd.find(lo.data.polygons[i].center)[1]]; uv[list(lo.data.polygons[i].loop_indices)] = uv[list(q.loop_indices)].mean(0)
        lo.data.uv_layers[0].data.foreach_set("uv", uv.ravel())
    lo.data.polygons.foreach_set("use_smooth", [True] * len(lo.data.polygons)); print("had", [x.type for x in lo.modifiers]); [lo.modifiers.remove(x) for x in list(lo.modifiers)]; mo = lo.modifiers.new("arm", "ARMATURE"); mo.object = GST.arm; print("triangles", sum(len(p.vertices) - 2 for p in lo.data.polygons), f"{time.time() - T0:.0f}s", flush=True); SC.cycles.max_bounces = 3; pics = {}
    for show, kind, n in (("slope", "NORMAL", 4), ("light", "DIFFUSE", 40), ("colour", "DIFFUSE", 4), ("lid", "EMIT", 4)):
        im = bpy.data.images.new(show, size, size, float_buffer=True); im.colorspace_settings.name = "Non-Color"; q = lo.data.materials[0]; q.use_nodes = True; t = q.node_tree.nodes.get("to") or q.node_tree.nodes.new("ShaderNodeTexImage"); t.name = "to"; t.image = im; q.node_tree.nodes.active = t; SC.cycles.samples = n
        if show == "lid":
            for o in his:
                for mm in o.data.materials: N_, L_ = mm.node_tree.nodes, mm.node_tree.links; at = N_.new("ShaderNodeVertexColor"); at.layer_name = "lid"; em = N_.new("ShaderNodeEmission"); L_.new(at.outputs[0], em.inputs[0]); L_.new(em.outputs[0], N_["Material Output"].inputs[0])
        bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in his]; lo.select_set(True); bpy.context.view_layer.objects.active = lo; lo.visible_shadow = lo.visible_diffuse = False; k = {} if kind == "NORMAL" else dict(pass_filter={"DIRECT", "INDIRECT"} if show == "light" else {"COLOR"}) if kind == "DIFFUSE" else {}; bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=.006, max_ray_distance=.02, margin=5, **k); a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); pics[show] = a.reshape(size, size, 4)[::-1].copy(); print(show, pics[show].mean((0, 1)), f"{time.time() - T0:.0f}s", flush=True)
    np.savez_compressed(path + ".npz", **pics); shapes(GST, lo); [bpy.data.objects.remove(o) for o in his]; bpy.ops.object.select_all(action="DESELECT"); lo.parent and setattr(lo, "parent", None); lo.matrix_world = Matrix(); GST.arm.select_set(True); bpy.context.view_layer.objects.active = GST.arm; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); lo.name = "who"; lo.parent = GST.arm; bpy.ops.object.select_all(action="DESELECT"); lo.select_set(True); GST.arm.select_set(True); lo["sit"] = float(GST.hip + TOP); SC.frame_start, SC.frame_end = 1, 6; SC.render.fps = 1; bpy.ops.export_scene.gltf(filepath=path + ".glb", use_selection=True, export_materials="PLACEHOLDER", export_yup=True, export_animations=True, export_force_sampling=True, export_extras=True, export_morph=True, export_morph_normal=False, export_skins=True, export_def_bones=False, export_optimize_animation_size=False)
if __name__ == "__main__":
    men.begin(); SC = men.SC; GST = CAST[WHO](); finish(GST); MODE == "look" and sight(f"{OUT}/g-{WHO}"); MODE in ("card", "bake") and card(f"{OUT}/g-{WHO}"); MODE == "bake" and bake_guest(f"{OUT}/g-{WHO}")
