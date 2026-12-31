"""Mind the Window: from inside the classroom, the ball comes through the glass; outside, the boy who kicked it."""
from stage import *
s = start(.0); world((.30, .55, 1), 1.0); r = np.random.default_rng(6)
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 5.2; sun.angle = .02; sun.color = (1, .86, .66); so = bpy.data.objects.new("sun", sun); s.collection.objects.link(so); so.rotation_euler = (Vector((0, 0, 0)) - Vector((-5, -4.0, 6))).to_track_quat("-Z", "Y").to_euler()
X, Z0, Z1 = 1.02, .92, 2.42                                     # the opening
white = mat("paint", (.82, .80, .74), .35, .5, coat=.3); brick = tiled("brick", "tex_red_brick", 1.5, (1.15, .85, .75))
wall = mat("wall", (.40, .16, .03), .8, .2)                     # the warm wall inside
for a in ((-9, -X - .07, 0, 5), (X + .07, 9, 0, 5), (-X - .07, X + .07, 0, Z0 - .07), (-X - .07, X + .07, Z1 + .07, 5)): box(a[0], a[1], -.02, .02, a[2], a[3], wall); box(a[0], a[1], .02, .3, a[2], a[3], brick)
for a in ((-X - .09, -X, Z0 - .09, Z1 + .09), (X, X + .09, Z0 - .09, Z1 + .09), (-X, X, Z0 - .09, Z0), (-X, X, Z1, Z1 + .09)): box(a[0], a[1], -.07, .10, a[2], a[3], white, .012)
box(-X - .16, X + .16, -.26, .02, Z0 - .13, Z0 - .085, white, .012)
B = np.array([.255, -.86, 1.765]) if not WIDE else np.array([.40, -.70, 1.84]); C_ = np.array([.40, .03, 1.84])          # the ball, and where it came through
gl = mat("glass", (.75, .95, .92), .03, .6); N, L = gl.node_tree.nodes, gl.node_tree.links; tr = N.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (.90, .97, .96, 1); gs = N.new("ShaderNodeBsdfGlossy"); gs.inputs["Roughness"].default_value = .02; mx = N.new("ShaderNodeMixShader"); fr = N.new("ShaderNodeLayerWeight"); fr.inputs[0].default_value = .22; L.new(fr.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(gs.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N["Material Output"].inputs[0])
edge = mat("edge", (.55, .95, .88), .15, .6, emit=(.62, 1, .97), power=1.0)
def misty(name, k):                                             # glass you can see: a little white in it
    m = gl.copy(); m.name = name; N, L = m.node_tree.nodes, m.node_tree.links; o_ = N["Material Output"].inputs[0]; e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = (.72, .97, 1, 1); e.inputs[1].default_value = 1.0; q = N.new("ShaderNodeMixShader"); q.inputs[0].default_value = k; L.new(o_.links[0].from_socket, q.inputs[1]); L.new(e.outputs[0], q.inputs[2]); L.new(q.outputs[0], o_); return m
held, bit_ = misty("held", .02), misty("bit", .46); crack = mat("crack", (.9, 1, 1), .3, .5, emit=(.80, .98, 1), power=.95)
def pane(poly, at=(0, 0, 0), rot=None, thick=.006, gl=None):
    """One piece of glass with bright cut edges."""
    n = len(poly); v = [(p[0], -thick / 2, p[1]) for p in poly] + [(p[0], thick / 2, p[1]) for p in poly]; me = mesh("pane", v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], False); me.materials.append(gl or bit_); me.materials.append(edge if gl is None else gl); me.polygons.foreach_set("material_index", [0, 0] + [1] * n); me.update(); o = obj("pane", me); o.location = at
    if rot is not None: o.rotation_euler = rot
    o.visible_shadow = False
FX = -.30
# the pane breaks in rays from where the ball came through
K = 19; an = np.sort(np.linspace(0, 2 * math.pi, K, endpoint=False) + r.uniform(-.13, .13, K)); far = lambda a: min([abs((X if math.cos(a) > 0 else -X) - C_[0]) / max(1e-6, abs(math.cos(a))), abs((Z1 if math.sin(a) > 0 else Z0) - C_[2]) / max(1e-6, abs(math.sin(a)))]); P = lambda a, q: (C_[0] + math.cos(a) * q, C_[2] + math.sin(a) * q)
corners = [math.atan2(z - C_[2], x - C_[0]) % (2 * math.pi) for x in (-X, X) for z in (Z0, Z1)]
inn = []
for i in range(K):
    a0, a1 = an[i], an[(i + 1) % K] + (2 * math.pi if i == K - 1 else 0); q0, q1 = r.uniform(.30, .62), None; am = (a0 + a1) / 2; inner = [P(a0 + .02, r.uniform(.44, .56) * min(1, far(a0))), P(am + r.uniform(-.05, .05), r.uniform(.28, .38)), P(a1 - .02, r.uniform(.44, .56) * min(1, far(a1)))]; extra = [c + k for c in corners for k in (0, 2 * math.pi) if a0 < c + k < a1]; outer = [P(a, far(a)) for a in [a1 - .001] + sorted(extra, reverse=True) + [a0 + .001]]; pane(inner + outer, (0, .03, 0), gl=held); inn.append((inner, a0))
CAM = np.array([-.02, -1.60, 1.54]) if not WIDE else np.array([-.02, -1.72, 1.56]); FACES = [(-.34, .5, 1.60, .13)] + ([(.50, 1.5, 1.52, .15)] if WIDE else [])
def hides(p):                                                   # would this piece cover a face, seen from the camera?
    return any(math.hypot((p[0] - CAM[0]) / (p[1] - CAM[1]) - (x - CAM[0]) / (y_ - CAM[1]), (p[2] - CAM[2]) / (p[1] - CAM[1]) - (z - CAM[2]) / (y_ - CAM[1])) < q_ / (y_ - CAM[1]) + .06 / (p[1] - CAM[1]) for x, y_, z, q_ in FACES)
def strip(P_, w0, w1):                                          # a crack: wide at the hole, thin at its end
    A = np.array(P_, float); d = np.gradient(A, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; w = np.linspace(w0, w1, len(A))[:, None] / 2; q = np.c_[-d[:, 1], d[:, 0]] * w; v = [(x, .022, z) for x, z in A + q] + [(x, .022, z) for x, z in A - q]; n = len(A); obj("crack", mesh("crack", v, [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)], False), crack).visible_shadow = False
for inner, a0 in inn:                                           # the bright broken lip of the hole, and a crack running on from it (never over a face)
    ok = lambda q: not hides((q[0], .022, q[1]))
    if all(ok(q) for q in inner): strip(inner, .013, .013)
    L_ = r.uniform(.12, .42); q0 = math.hypot(inner[0][0] - C_[0], inner[0][1] - C_[2]); run = [P(a0 + (0 if j == 0 else r.normal(0, .035)), q0 + L_ * j / 4) for j in range(5)]; cut = next((j for j, q in enumerate(run) if not ok(q)), 5)
    if cut > 1 and all(ok(q) for q in inner): strip(run[:cut], .013, .001)
def shard(sz): n = int(r.integers(3, 5)); a = np.sort(r.uniform(0, 6.283, n) * .25 + np.arange(n) * 6.283 / n); return [(math.cos(t) * sz * q, math.sin(t) * sz * q) for t, q in zip(a, r.uniform(.45, 1.25, n))]
for i in range(95):                                            # and flies at you
    a = r.uniform(0, 6.283); t = r.uniform(0, 1); q = .12 + t * r.uniform(.25, .95); p = (C_[0] + math.cos(a) * q * 1.15, .0 - t * 1.05 - r.uniform(0, .2), C_[2] + math.sin(a) * q * .9 - .1 * t * t)
    if math.hypot(p[0] - B[0], p[2] - B[2]) < .22 and p[1] < B[1] + .1: continue
    if p[1] < CAM[1] + .25 or hides(p): continue     # keep his face clear
    pane(shard(r.uniform(.028, .080) * (1 + (.6 if r.random() < .15 else 0))), p, r.uniform(-1.2, 1.2, 3) + np.array([0, a, 0]), thick=.012)
ball(B, .165 if not WIDE else .155, rot=(.9, .4, .6), sub=6)
# outside: the playground, the wall, the terrace
ground(tiled("tarmac", "tex_asphalt_02", 2.2, (.62, .66, .74), .75), 60); y = mat("line", (.95, .72, .06), .7); 
for a in ((-3.6, 3.6, 3.4, 3.5), (-1.55, -1.45, .3, 9)): box(a[0], a[1], a[2], a[3], .001, .006, y)
box(-30, 30, 10.4, 10.75, 0, 1.25, brick); box(-30, 30, 10.35, 10.8, 1.25, 1.34, white); slate = tiled("slate", "tex_roof_slates_02", 2.5, (.6, .65, .8)); dark = mat("dk", (.05, .07, .10), .1, .6); H0 = 17
for i in range(-6, 7):
    x = i * 4.4; box(x - 2.2, x + 2.2, H0, H0 + 6, 0, 5.6, brick); d = [(.02, .22, .55), (.62, .04, .03), (.02, .30, .14), (.85, .55, .03)][i % 4]; box(x - 1.7, x - .7, H0 - .06, H0, 0, 2.2, mat("door", d, .3, coat=.5))
    for (u, w) in ((.1, .3), (.1, 3.2), (-1.7, 3.2)): box(x + u - .08, x + u + 1.38, H0 - .05, H0, w + .52, w + 1.98, white); box(x + u, x + u + 1.3, H0 - .08, H0, w + .6, w + 1.9, dark)
    box(x + 1.5, x + 2.2, H0 + 2, H0 + 2.8, 5.6, 8.6, brick)
v = [(-30, H0 - .3, 5.5), (30, H0 - .3, 5.5), (30, H0 + 3, 7.9), (-30, H0 + 3, 7.9)]; obj("roof", mesh("roof", v, [(0, 1, 2, 3)], False), slate)
school = lambda **k: {**dict(shirt=(.012, .075, .55), trim=(1, .62, .02), shorts=(.10, .11, .13), socks=(.10, .11, .13), boots=(.012, .012, .014)), **k}
k = Man("p2", school(), long_sleeves=True); k.clip("idle", .5); k.all((1, 0, 0), 0); hd = k.at("Head")          # hands on his head: he did it
for sd, sg in (("Left", 1), ("Right", -1)): k.reach(sd, hd + np.array([sg * .155, -.02, .13]), hd + np.array([sg * .62, -.28, .02])); k.palm(sd, (-sg, .1, -.25), (-sg * .35, .15, 1)); k.fingers(sd, 14, spread=10)
kx = -.34
k.rot("Spine", (1, 0, 0), 6); k.face(open=1.0, brow=1.0, eyes=1.1, wide=.2); k.look((.1, -2.4, 1.62), .9); k.build((kx, .56, .03), 0, .93)
if WIDE:                                                        # his mate gives him up
    f = Man("p1", school(), long_sleeves=True); f.clip("idle", 1.2); f.reach("Right", f.at("RightArm") + np.array([-.50, -.10, .06]), f.at("RightArm") + np.array([-.2, .3, -.5])); f.palm("Right", (0, .2, -1), (-1, -.1, .05)); f.fingers("Right", 75, only=("middle", "ring", "little")); f.fingers("Right", 4, only=("index",)); f.look((-.4, -3, 1.6), .8); f.face(brow=.5, smile=1, open=.35, wide=1); f.build((.50, 1.55, 0), -4, .9)
for l in (area((-.9, -2.6, 2.9), (.1, .2, 1.6), 1.0, 46, (1, .80, .55)), area((1.7, .6, 3.3), (kx, .7, 1.5), .7, 120, (1, .88, .70)), area((-1.9, .5, 2.2), (kx, .7, 1.6), .7, 60, (.70, .86, 1)), area((-.5, -.9, .75), (kx, .7, 1.5), .5, 9, (1, .9, .8))): l.visible_glossy = False
if WIDE: cam((-.02, -1.72, 1.56), (-.02, 1, 1.72), 24, roll=-3, focus=2.2, f=2.6, shift=(-.16, 0))
if WIDE:
    c = cam((-.02, -1.72, 1.56), (-.02, 1, 1.72), 22, roll=-3, focus=2.2, f=2.6, shift=(-.235, 0))
    for t, y, z in (("MIND", .405, .60), ("THE", .56, .25), ("WINDOW", .82, .42)): text(t, onto(c, .035, y, -.16), z, (90, 3, 0), depth=.16, face=(1, .97, .88), side=(.42, .02, .02), squeeze=.93)
else: cam((-.02, -1.60, 1.54), (-.04, 1, 1.72), 41, roll=-5, focus=2.05, f=2.4)
done()
