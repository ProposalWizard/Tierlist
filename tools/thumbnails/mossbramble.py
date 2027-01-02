"""Mo and Barry: the two of them leaping through their garden after the drops. Leo's own characters as the game wears them now (dump.mjs moss → DUMP/mo.json); the garden is built here to match its painted one."""
from stage import *
F_ = os.environ["DUMP"] + "/mo.json"; s = start(-.35); world((.42, .66, 1), .55); r = np.random.default_rng(3)
def clay_(name, c, rough=.55, **k): m = mat(name, c, rough, .35, **k); return m
def egg(at, rad, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=40, ring_count=24, location=at, rotation=rot); o = bpy.context.object; o.scale = rad; o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); o.data.materials.append(m); return o
def lathe(at, prof, m, n=48):
    v = [(a * math.cos(6.28319 * i / n), a * math.sin(6.28319 * i / n), b) for a, b in prof for i in range(n)]; o = obj("lathe", mesh("lathe", v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]), m, at); return o
lawn, lawn2, hill1, hill2, hill3 = clay_("lawn", (.17, .52, .035)), clay_("lawn2", (.30, .68, .06)), clay_("h1", (.10, .46, .06)), clay_("h2", (.16, .56, .20)), clay_("h3", (.28, .62, .48))
leafA, leafB, bark, white, cream = clay_("leafA", (.045, .34, .045)), clay_("leafB", (.10, .46, .05)), clay_("bark", (.28, .12, .045)), clay_("white", (.95, .93, .88)), clay_("cream", (.95, .78, .50))
# the lawn: soft waves, with round cushions of grass along it
n_ = 120; U = np.linspace(-14, 14, n_); V_ = np.linspace(-5, 12, 80); hz = lambda x, y: .22 * math.sin(x * .55 + 1) * math.cos(y * .4) + .08 * math.sin(x * 1.7 + y)
obj("lawn", mesh("lawn", [(x, y, hz(x, y)) for y in V_ for x in U], [(k * n_ + q, k * n_ + q + 1, (k + 1) * n_ + q + 1, (k + 1) * n_ + q) for k in range(len(V_) - 1) for q in range(n_ - 1)]), lawn)
tuft_ = [mesh("bl", [(-.035, 0, 0), (.035, 0, 0), (.026, .02, .11), (-.026, .02, .11), (0, .07, .20)], [(0, 1, 2, 3), (3, 2, 4)]) for _ in (0, 1)]; [q.materials.append(m) for q, m in zip(tuft_, (lawn2, hill1))]
for i in range(5200): x, y = r.uniform(-8, 8), r.uniform(-4.2, 6); o = bpy.data.objects.new("b", tuft_[i % 3 // 2]); s.collection.objects.link(o); o.location = (x, y, hz(x, y) - .01); o.rotation_euler = (r.uniform(-.25, .25), r.uniform(-.25, .25), r.uniform(0, 6.3)); o.scale = (1, 1, r.uniform(.5, 1.15))
for y, z, w, m, sd in ((15, -2.6, 5.4, hill1, 1), (24, -3.2, 9, hill2, 2), (40, -4, 15, hill3, 3)):
    q = np.random.default_rng(sd)
    for x in np.arange(-34, 35, w * 1.15): egg((x + q.uniform(-1, 1), y, z), (w * q.uniform(.85, 1.2), w * .6, w * q.uniform(.68, .92)), m)
def tree(x, y, k, a=leafA, b=leafB):
    z = hz(x, y) if y < 11 else .6; lathe((x, y, z), [(.34 * k, -.3), (.24 * k, .2 * k), (.17 * k, .9 * k), (.15 * k, 1.7 * k)], bark)
    for dx, dy, dz, rr, m in ((0, 0, 2.5, .95, a), (-.72, .1, 2.15, .68, a), (.74, .05, 2.2, .70, a), (-.35, -.35, 2.85, .66, b), (.38, -.3, 2.95, .62, b), (0, -.55, 2.3, .6, b)): egg((x + dx * k, y + dy * k, z + dz * k), (rr * k, rr * k, rr * k * .88), m)
for x, y, k in ((-5.6, 6.5, 1.15), (-3.3, 9, 1.0), (5.2, 6.8, 1.25), (7.6, 9, 1.1), (2.6, 11, 1.0), (-8.5, 9, 1.3), (-.8, 12, .95), (10.5, 8, 1.3)): tree(x, y, k)
def daisy(x, y, h, k, c, yaw=0, eye=(1, .55, .03)):
    """taller than they are: the game's garden is seen from the ground"""
    z = hz(x, y); tube("stem", [[(x, y, z - .1), (x + .06 * h, y, z + h * .5), (x, y - .05, z + h)]], .045 * k, hill1, res=8); p = clay_("petal%.2f%.2f" % c[:2], c); M = Vector((x, y - .08, z + h))
    for i in range(11): a = 6.283 * i / 11; o = egg(M + Vector((math.cos(a) * .44 * k, -.02, math.sin(a) * .44 * k)), (.30 * k, .05 * k, .125 * k), p, (0, -a, 0))
    egg(M + Vector((0, -.05, 0)), (.23 * k, .12 * k, .23 * k), clay_("eye", eye)); egg((x + .28 * k, y, z + h * .32), (.32 * k, .10 * k, .07 * k), lawn2, (0, -.5, 0)); egg((x - .26 * k, y, z + h * .42), (.30 * k, .10 * k, .07 * k), lawn2, (0, .5, 0))
def shroom(x, y, k, c):
    z = hz(x, y); lathe((x, y, z - .1), [(.26 * k, 0), (.20 * k, .25 * k), (.17 * k, .7 * k), (.2 * k, .95 * k)], cream); cp = clay_("cap%.2f" % c[0], c, .25, coat=.5); lathe((x, y, z + .62 * k), [(.0, .12 * k), (.55 * k, .10 * k), (.74 * k, .0), (.80 * k, .05 * k), (.78 * k, .20 * k), (.66 * k, .42 * k), (.42 * k, .60 * k), (.18 * k, .68 * k), (0, .70 * k)], cp)
    for a, e, q in ((-1.9, .5, .13), (-1.2, .75, .10), (-.7, .35, .11), (-2.5, .8, .09), (-1.5, 1.15, .12)): egg((x + .74 * k * math.cos(a) * math.cos(e), y + .74 * k * math.sin(a) * math.cos(e), z + .66 * k + .62 * k * math.sin(e)), (q * k, q * k, q * k * .6), white)
OFF = 0 if not WIDE else 1.5
daisy(-2.75 + OFF if not WIDE else 4.6, 2.3, 2.5, 1.0, (.95, .93, .90)); daisy(2.55 + OFF, 2.0, 2.2, .95, (1, .22, .42)); shroom(-1.95 + OFF, -.1, .62, (.85, .03, .03)); shroom(2.15 + OFF, .6, .85, (1, .42, .02)); daisy(1.55 + OFF, 3.4, 1.5, .7, (.50, .22, .95))
if WIDE: daisy(-3.6, 1.6, 1.15, .7, (1, .22, .42)); shroom(-2.6, .9, .6, (1, .42, .02)); daisy(-1.6, 2.6, .9, .6, (.95, .93, .90))
cloud = clay_("cloud", (1, 1, 1), .8, emit=(.85, .93, 1), power=.35)
for x, y, z, k in ((-7 if not WIDE else 1.5, 30, 15, 2.2), (6.5, 34, 18.5, 2.6), (15, 30, 12.5, 2.0), (-17, 33, 11 if not WIDE else 7, 2.3)):
    for dx, dz, q in ((-1.3, 0, .75), (0, .35, 1.1), (1.25, .05, .8), (.55, -.1, .9), (-.6, -.1, .85)): egg((x + dx * k, y, z + dz * k), (q * k, q * k * .7, q * k * .78), cloud)
# the two of them
mo, br = (.52 + OFF, -2.35, .72), (-.78 + OFF, -1.35, 1.32)
dumped(F_, "moss", mo, -66, 1.62); dumped(F_, "bramble", br, -58, 1.62)
dew = mat("dew", (.20, .75, 1), .05, .6, coat=1, emit=(.02, .30, .70), power=.6)
for i in range(6): a = i / 5; o = egg((-1.75 + OFF + a * 3.6, -1.9 - .6 * a, .62 + .55 * math.sin(a * 2.9 + .1) - .1 * a), (.105, .105, .125), dew)
bits(60, ((-3, -3, .3), (4.5, .5, 3.6)), (.012, .028), clay_("petalb", (1, .42, .60)), 5, "shard")
# a high clear sun, and a light on their faces
su = bpy.data.lights.new("sun", "SUN"); su.energy = 4.6; su.color = (1, .92, .74); su.angle = .03; o = bpy.data.objects.new("sun", su); s.collection.objects.link(o); o.rotation_euler = Vector((.55, .75, -.85)).to_track_quat("-Z", "Y").to_euler()
area((2.5 + OFF, -5, 2.0), (OFF, -1.5, 1.8), 1.6, 120, (1, .95, .88)); area((-3 + OFF, 2, 4), (OFF, -1.5, 2), 1.5, 260, (.75, .9, 1))
m = bpy.data.materials.new("sky"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.remove(N["Principled BSDF"]); tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Generated"], sp.inputs[0]); rp = N.new("ShaderNodeValToRGB"); e = rp.color_ramp.elements; e[0].position = .12; e[0].color = (.50, .86, 1, 1); e[1].position = .62; e[1].color = (.035, .30, .95, 1); L.new(sp.outputs[2], rp.inputs[0]); em = N.new("ShaderNodeEmission"); L.new(rp.outputs[0], em.inputs[0]); L.new(em.outputs[0], N["Material Output"].inputs[0]); o = box(-80, 80, 60, 60.1, -5, 50, m); o.visible_diffuse = False
if WIDE:
    c = cam((.35, -6.9, 1.25), (.35, 0, 2.15), 27.5, roll=2, focus=4.7, f=2.8); title(c, ("MO AND", "BARRY"), .06, .38, .385, 2.8, gap=.16, parts=(1, .86), depth=.28, face=(1, .74, .05), side=(.42, .03, .10), glow_=.75, font="baloo-800")
else: cam((.0, -6.4, 1.15), (-.02, 0, 2.05), 40, roll=3, focus=4.4, f=2.8)
done()
