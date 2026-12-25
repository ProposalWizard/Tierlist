"""Moss & Bramble: the two of them in the air over the meadow. Leo's own characters and first level (dump.mjs)."""
from stage import *
F_ = os.environ["DUMP"] + "/moss.json"; s = start(.05); world((.40, .62, 1), .42); r = np.random.default_rng(3); X = 13.2
def near(i, p, F): return F[:, 0].min() < X + 60 and F[:, 1].min() < 5.8 and not (p["emit"][0] > .1 and len(F) > 90000)
dumped(F_, "world", (0, 0, 0), 0, 1, keep=near, org=(X, 3, 0), xr=(X - 26, X + 34), sheen=.1, gain=.62)
mo, br = ((.52, -2.45, 1.42), (-.64, -1.35, 2.38)) if not WIDE else ((1.32, -2.3, 1.22), (2.42, -1.3, 2.45))
dumped(F_, "moss", mo, -46, 1.25, org=(12.8, 4.98, .28)); dumped(F_, "bramble", br, -42, 1.22, org=(10.3, 6.0, .28), keep=lambda i, p, F: len(F) > 6)
dew = mat("dew", (.30, .85, 1), .05, .6, coat=1, emit=(.02, .30, .60), power=.5); W0 = -1.75 if not WIDE else -.6
for i in range(6): a = i / 5; bpy.ops.mesh.primitive_uv_sphere_add(radius=.125, segments=32, ring_count=20, location=(W0 + a * 3.4 + (0 if not WIDE else a * .9), -1.75 - .5 * a, .55 + 1.0 * math.sin(a * 2.6 + .2) * .55 - .25 * a)); o = bpy.context.object; o.scale = (1, 1, 1.18); o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); o.data.materials.append(dew)
bits(70, ((-3, -3, .3), (4, .5, 3.6)), (.012, .03), mat("petal", (1, .42, .60), .6, .3), 5, "shard"); bits(90, ((-3, -3, .2), (4, 2, 3.6)), (.004, .012), glow("m", (1, .88, .45), 6), 6)
sky = np.zeros((256, 4, 3), np.float32); t = np.linspace(1, 0, 256); sky[:] = np.stack([np.interp(t, [.05, .22, .42, .8], c) for c in ((1.0, .50, .14, .03), (.72, .66, .40, .18), (.35, .78, .90, .72))], 1)[:, None]; picture("sky", sky, 420, 130, (0, 110, 40), power=1.0)
cl = mat("cloud", (1, 1, 1), 1, 0, emit=(1, .95, .9), power=.5)
for cx, cz, k in ((-24, 24, 1.0), (22, 30, 1.2), (44, 17, .9), (-46, 14, 1.0)):
    for _ in range(9): bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=24, ring_count=14, location=(cx + r.normal(0, 4 * k), 95, cz + abs(r.normal(0, 1.2 * k)))); o = bpy.context.object; q = r.uniform(1.8, 3.8) * k; o.scale = (q * 1.3, q, q * .75); o.data.materials.append(cl); o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 3.6; sun.angle = .02; sun.color = (1, .87, .64); so = bpy.data.objects.new("sun", sun); s.collection.objects.link(so); so.rotation_euler = Vector((.65, .60, -.75)).to_track_quat("-Z", "Y").to_euler()
area((2.8, .4, 3.8), mo, .9, 150, (1, .78, .42)); area((-1.5, -5.4, 2.0), mo, 1.4, 42, (.85, .95, 1)); area((-2.8, .3, 4.0), br, .9, 150, (.8, .9, 1))
if WIDE:
    c = cam((.35, -6.0, 1.45), (.35, 0, 1.92), 28, roll=2, focus=4.1, f=2.8)
    text("MOSS &", fixed(c, .035, .285, 2.8), .56, (0, 10, 0), depth=.28, face=(1, .98, .88), side=(.02, .28, .05), glow_=.12, font="baloo-800", parent=c); text("BRAMBLE", fixed(c, .035, .565, 2.8), .56, (0, 10, 0), depth=.28, face=(1, .98, .88), side=(.30, .06, .42), glow_=.12, font="baloo-800", parent=c)
else: cam((.0, -5.55, 1.45), (-.02, 0, 1.98), 36, roll=3, focus=3.7, f=2.8)
done()
