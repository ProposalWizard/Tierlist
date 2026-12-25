"""Fans FC: Harry's crest, built for real, planted in the centre circle with the fans in front of it."""
from stage import *
s = start(.05); world((1, .42, .40), .55); r = np.random.default_rng(4); GREEN = (.012, .22, .045)
def smooth(P, n=14):
    P = np.array(P, float); out = []
    for i in range(len(P)): a, b, c, d = P[i - 1], P[i], P[(i + 1) % len(P)], P[(i + 2) % len(P)]; out += [tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)) for t in np.arange(n) / n]
    return out
# the outline, read off the picture on the site: half of it, from the top middle down to the tip
hf = [(0, 4.13), (.62, 4.10), (1.10, 3.98), (1.40, 3.70), (1.50, 3.25), (1.52, 2.3), (1.50, 1.55), (1.36, 1.05), (1.02, .68), (.60, .44), (.24, .13)]; tip = [(0, 0)]
C = smooth(hf + tip + [(-x, z) for x, z in hf[::-1][:-1]]); K = .92; T = np.array([0, 2.3, .62]) if not WIDE else np.array([1.05, 2.3, .62])
R = bpy.data.objects.new("crest", None); s.collection.objects.link(R); R.location = T; R.scale = (K,) * 3; R.rotation_euler = (math.radians(-5), 0, math.radians(5))
def put(o): o.parent = R; o.matrix_parent_inverse.identity(); return o
put(tube("rim", [(x, 0, z + .15) for x, z in C], .175, mat("rim", GREEN, .22, .55, coat=1), res=10, cyclic=True))
n = len(C); cy = 2.2; rings = [(1.0, .0), (.97, -.05), (.94, -.07), (.0, -.12)]; v = []; f = []
for q, y in rings[:-1]: v += [(x * q, y, (z - cy) * q + cy + .15) for x, z in C]
for a in range(len(rings) - 2): f += [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for i in range(n)]
f.append(tuple(range((len(rings) - 2) * n, (len(rings) - 1) * n))); f.append(tuple(range(n - 1, -1, -1))); v2 = v
put(obj("plate", mesh("plate", v, f, False), mat("plate", (.90, .90, .88), .30, .5, coat=.7)))
b = put(ball((0, -.30, 1.93), .74, rot=(.0, .0, 0), sub=6)); b.rotation_euler = (math.radians(-31.7), 0, 0)
gold = mat("gold", (1, .52, .07), .20, .5, coat=.6, metal=1.0, emit=(1, .4, .02), power=.05)
def star(x, z, q, tilt=0):
    a = [math.pi / 2 + i * math.pi / 5 for i in range(10)]; P = [(math.cos(t) * q * (1 if i % 2 == 0 else .47), math.sin(t) * q * (1 if i % 2 == 0 else .47)) for i, t in enumerate(a)]; V = [(0, -.13 * q / .3, 0)] + [(p[0], 0, p[1]) for p in P] + [(p[0], .06, p[1]) for p in P]; F = [(0, 1 + (i + 1) % 10, 1 + i) for i in range(10)] + [(1 + i, 1 + (i + 1) % 10, 11 + (i + 1) % 10, 11 + i) for i in range(10)]; o = put(obj("star", mesh("st", V, F, False), gold)); o.location = (x, -.13, z); o.rotation_euler = (0, math.radians(tilt), 0)
star(0, 3.55, .40); star(-.76, 3.27, .33, -10); star(.76, 3.27, .33, 10)
# the ground at sunset
sky = np.zeros((256, 8, 3), np.float32); t = np.linspace(0, 1, 256)[:, None]; stops = np.array([0, .30, .55, 1.0]); cols = np.array([(1.0, .50, .10), (1.0, .23, .10), (.80, .10, .22), (.26, .04, .30)])
sky = np.stack([np.interp(t[:, 0], stops, cols[:, i]) for i in range(3)], 1)[:, None].repeat(8, 1).astype(np.float32)[::-1]
picture("sky", sky, 90, 34, (0, 40, 16), power=1.0)
crowd("day" if False else "night", R=22, H_=9.5, reps=5, power=1.15, base=-.6, tint=(1.25, .85, .55))
def pylon(x, y, h, face):
    st = mat("steel", (.10, .06, .09), .5, .5); L_ = [[(x + a, y, 0), (x + a * .5, y, h)] for a in (-.55, .55)] + [[(x + (-.55 if i % 2 else .55) * (1 - .5 * i / 9), y, h * i / 9), (x + (.55 if i % 2 else -.55) * (1 - .5 * (i + 1) / 9), y, h * (i + 1) / 9)] for i in range(9)]; tube("py", L_, .07, st, res=2); box(x - 1.7, x + 1.7, y, y + .2, h, h + 2.0, st); lm = glow("lamp", (1, .80, .45), 14)
    for i in range(5):
        for j in range(3): bpy.ops.mesh.primitive_uv_sphere_add(radius=.25, segments=14, ring_count=8, location=(x - 1.3 + i * .65, y - .1, h + .38 + j * .62)); o = bpy.context.object; o.data.materials.append(lm); o.visible_diffuse = False
for x in ((-6.6, 6.6) if not WIDE else (-10.5, 9.8)): pylon(x, 18, 8.4, 0)
def paint(N, L, x, y):
    dx = N.new("ShaderNodeMath"); dx.operation = "SUBTRACT"; dx.inputs[1].default_value = T[0]; L.new(x, dx.inputs[0]); dy = N.new("ShaderNodeMath"); dy.operation = "SUBTRACT"; dy.inputs[1].default_value = T[1]; L.new(y, dy.inputs[0]); a = both(N, L, dx.outputs[0], dx.outputs[0]); b_ = both(N, L, dy.outputs[0], dy.outputs[0]); q = N.new("ShaderNodeMath"); q.operation = "SQRT"; L.new(both(N, L, a, b_, "ADD"), q.inputs[0]); return both(N, L, band(N, L, q.outputs[0], 2.35, 2.45), band(N, L, dx.outputs[0], -.05, .05), "MAXIMUM")
grass(-5.5, 6.5, -1.2, 9.5, step=.25, blades=300, high=.035, stripe=1.0, paint=paint, green=((.020, .16, .012), (.05, .27, .018)), under=(.012, .05, .006)); ground(mat("far", (.03, .15, .015), .8, .2), 60, -.002)
# the fans
GLD = (1, .56, .05); kit_ = lambda i: [dict(shirt=GREEN, sleeves=GLD, trim=(.9, .9, .88), num_col=(.9, .9, .88)), dict(shirt=GREEN, trim=GLD), dict(shirt=(.90, .90, .88), sleeves=GREEN, trim=GLD)][i % 3]       # the club's green, white and gold; not laid out like any real club's shirt
def fan(head, x, y, yaw, i, up=(1, 1), k=1., front=False, **o):
    m = Man(head, dict(kit_(i), shorts=(.02, .05, .03)), **o); m.clip("applause", .3 + .17 * i)
    for sd, sg, u in (("Left", 1, up[0]), ("Right", -1, up[1])):
        a = m.at(sd + "Arm")
        if u == 1: m.reach(sd, a + np.array([sg * .13, -.10, .50]), a + np.array([sg * .5, .1, .1])); m.palm(sd, (0, -1, 0), (0, -.1, 1)); m.fingers(sd, 82, thumb=40)
        elif u == 2: m.reach(sd, a + np.array([sg * .30, -.05, .44]), a + np.array([sg * .5, .2, .0])); m.palm(sd, (0, -1, 0), (sg * .2, 0, 1)); m.fingers(sd, 6, spread=16)
    if front: m.look((0, -3, 1.5), .8, .7); m.face(open=.95, smile=.8, wide=.7, brow=.3, eyes=.2)
    m.build((x, y, 0), yaw, k)
if WIDE:
    fan("p1", -.42, -.72, 10, 0, (0, 1), front=True); fan("p6", 2.12, -.78, 192, 1, (1, 0)); fan("p3", 2.78, -.15, 200, 0, (1, 1)); fan("p5", -1.12, -.10, 158, 1, (1, 1)); fan("p8", 3.35, .55, 205, 2, (1, 2)); fan("p2", -1.75, .55, 152, 2, (2, 1)); fan("p7", -.35, .75, 170, 1, (0, 1)); fan("p4", 2.0, .95, 190, 0, (1, 0))
else:
    fan("p1", -.92, -.55, 14, 0, (0, 1), front=True); fan("p6", .98, -.72, 192, 0, (1, 0)); fan("p3", 1.42, .15, 200, 1, (1, 1)); fan("p5", -1.55, .25, 158, 1, (1, 1)); fan("p8", .86, .95, 188, 2, (0, 1)); fan("p2", -.95, 1.05, 172, 2, (1, 0))
for i, c in enumerate([(1, .55, .05), (.93, .93, .9), (.02, .4, .08)]): bits(70, ((-3.2, -1.2, .8), (4, 3.6, 4.2)), (.010, .026), mat("cf%d" % i, c, .3, .5, metal=.8 if i == 0 else 0), 30 + i, "shard")
bits(90, ((-3.2, -1.0, .4), (4, 4, 3.8)), (.003, .008), glow("sp", (1, .55, .15), 9), 12)
area((T[0] - 3.4, -2.6, 4.4), (T[0], 2, 2.2), 1.6, 380, (1, .82, .68)); area((T[0] - 4.5, 5.0, 4.5), (T[0], .5, 1.6), 1.6, 900, (1, .42, .18)); area((T[0] + 4.5, 5.0, 4.5), (T[0], .5, 1.6), 1.6, 900, (1, .50, .20)); area((T[0] + 2.6, -2.8, 1.0), (T[0], 0, 1.5), 1.2, 70, (1, .55, .75))
mist((0, 12, 2.5), 34, 9, (1, .42, .12), .55, 2, .9, 2)
if WIDE:
    c = cam((.35, -3.35, 1.70), (.35, 2, 2.06), 25, roll=0, focus=4.3, f=4)
    for t, y in (("FANS", .335), ("FC", .655)): text(t, fixed(c, .035, y, 2.4), .70, (0, 10, 0), depth=.24, face=(.97, .98, .94), side=(.01, .20, .04), glow_=.14, parent=c)
else: cam((.0, -3.3, 1.68), (0, 2, 2.13), 34, focus=4.2, f=4)
done()
