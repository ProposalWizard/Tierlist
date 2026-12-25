"""Ten-A-Ball: a giant 10 in light bulbs, and ten balls coming at you."""
from stage import *
s = start(.05); world((1, .25, .03), .16); r = np.random.default_rng(11); OR = (1, .20, .005)
fl = mat("floor", (.35, .055, .002), .22, .5); ground(fl); back = mat("back", (.80, .085, .002), .8, .2); box(-20, 20, 5.0, 5.2, -1, 14, back)
def digit(outer, holes, x, z, k):
    """A sign letter: deep red box sides, cream face, a row of bulbs round it."""
    cu = bpy.data.curves.new("d", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = .20; cu.bevel_depth = .03; cu.bevel_resolution = 3
    for P in [outer] + holes: sp = cu.splines.new("POLY"); sp.points.add(len(P) - 1); [setattr(q, "co", (a * k, b * k, 0, 1)) for q, (a, b) in zip(sp.points, P)]; sp.use_cyclic_u = True
    o = bpy.data.objects.new("d", cu); s.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.materials.clear(); [me.materials.append(m) for m in (mat("face", (.62, .012, .008), .35, .5, coat=.4), mat("side", (1, .80, .42), .3, .5, coat=.5))]
    n = np.zeros(len(me.polygons) * 3); me.polygons.foreach_get("normal", n); n = n.reshape(-1, 3)[:, 2]; me.polygons.foreach_set("material_index", np.where(n > .97, 0, 1).astype(np.int32)); q = obj("digit", me, None, (x, 1.25, z)); q.rotation_euler = (math.pi / 2, 0, 0); return q
def arc(cx, cz, a, b, t0, t1, n): return [(cx + a * math.cos(t), cz + b * math.sin(t)) for t in np.linspace(math.radians(t0), math.radians(t1), n)]
K = 2.55; Z = .05; ONE = [(.16, 0), (.46, 0), (.46, 1), (.20, 1), (-.04, .80), (.06, .66), (.16, .74)]; el = lambda a, b, n=48: arc(0, .5, a, b, 0, 360, n + 1)[:-1]
x1, x0 = (-1.55, .72) if not WIDE else (-1.55, .72)
digit(ONE, [], x1, Z, K); digit(el(.37, .5), [el(.115, .235)], x0, Z, K)
bulb = glow("bulb", (1, .62, .22), 4.5); L = []
def lights(P, x, gap=.165):
    P = np.array(P + [P[0]]) * K; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = round(d[-1] / gap)
    for t in np.arange(n) / n * d[-1]: L.append((x + np.interp(t, d, P[:, 0]), .985, Z + np.interp(t, d, P[:, 1])))
lights([(.20, .04), (.42, .04), (.42, .96), (.215, .96), (.02, .795), (.07, .725), (.20, .80)], x1); lights(el(.325, .455), x0); lights(el(.16, .285), x0, .15)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.043, segments=16, ring_count=10); b0 = bpy.context.object; b0.data.materials.append(bulb); [b0.data.polygons.foreach_set("use_smooth", [True] * len(b0.data.polygons))]
for p in L: q = b0.copy(); s.collection.objects.link(q); q.location = p
bpy.data.objects.remove(b0)
k = Man("p6", dict(shirt=(.012, .022, .11), trim=(1, .62, .05), shorts=(.93, .93, .95), socks=(.012, .022, .11), boots=(.93, .93, .95), num=10, num_at="front", num_col=(1, .62, .05))); k.clip("celebrate_jump", .55)
hp = k.at("Hips"); k.shift(np.array([-.12 - hp[0], -.80 - hp[1], 1.22 - hp[2]]))
for sd, sg in (("Left", 1), ("Right", -1)): a = k.at(sd + "Arm"); k.reach(sd, a + np.array([sg * .30, -.16, .42]), a + np.array([sg * .55, .15, -.1])); k.palm(sd, (-sg * .75, -.8, .1), (sg * .12, -.15, 1)); k.fingers(sd, 6, spread=17)
k.look((-.1, -4, 1.3), .9, .6); k.face(open=1, smile=.9, wide=.8, brow=.6, eyes=.5); k.build()
BALLS = [(.62, -1.75, .86, .19), (-.98, -1.35, .92, .16), (.95, -.7, 2.35, .14), (-1.12, -.5, 2.2, .14), (.98, -.9, .45, .13), (-.62, -.95, .55, .13), (1.35, .2, 1.35, .14), (-1.62, .2, 1.5, .14), (.42, -.3, 2.62, .14), (-.62, -.1, 2.72, .13)]
for i, (x, y, z, q) in enumerate(BALLS):
    if WIDE: x = x * 1.15
    if i == 0: ball((x, y, z), q, rot=tuple(r.uniform(0, 3, 3)), white=(1, .55, .06), dark=(.35, .10, .0), sub=6); [setattr(m.node_tree.nodes["Principled BSDF"].inputs["Metallic"], "default_value", .9) for m in bpy.context.object.data.materials]
    else: ball((x, y, z), q, rot=tuple(r.uniform(0, 3, 3)), sub=6)
    e = np.array([x, y, z]); streaks(e, e + (np.array([-.15, 1.4, 1.35]) - e) * .42, 9, q * .8, (1, .60, .15), 1.0, .0035, i)
conf = [mat("c%d" % i, c, .4, .4) for i, c in enumerate([(1, .62, .02), (.93, .93, .95), (.62, .01, .01)])]
for i, m in enumerate(conf): bits(60, ((-2.4, -1.5, .3), (2.4, .9, 3.4)), (.010, .024), m, 20 + i, "shard")
area((-2.6, -3.4, 3.6), (0, 0, 1.4), 1.2, 170, (1, .93, .84)); area((2.8, .7, 3.0), (0, 0, 1.6), .7, 190, (1, .60, .25)); area((-2.8, .6, 2.6), (0, 0, 1.6), .7, 170, (1, .50, .2)); area((0, 3.2, 5), (0, 5, 2.2), 2.4, 90, (1, .40, .08)); area((1.4, -2.4, .2), (0, 0, 1.5), .8, 9, (1, .45, .15))
if WIDE:
    c = cam((-.15, -3.55, .90), (-.15, 0, 1.46), 25, roll=-3, focus=2.4, f=6.3, shift=(-.0, 0))
    text("TEN-A-BALL", fixed(c, .5, .965, 1.5), .40, (0, 0, 0), depth=.28, face=(1, .97, .90), side=(.45, .008, .006), glow_=.12, align="CENTER", parent=c)
else: cam((-.08, -3.15, .92), (-.12, 0, 1.45), 32, roll=-4, focus=2.4, f=6.3)
done()
