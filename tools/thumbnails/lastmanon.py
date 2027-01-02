"""Tackle Storm (it was Last Man On): one player, one ball, and an avalanche of defenders coming down the mountain on him in a blizzard."""
from stage import *
from mathutils import Matrix
from mathutils import noise
s = start(-.35); world((.10, .20, .50), .55); r = np.random.default_rng(11); CY = (.15, .85, 1)

# ---------- the place: a pitch in the snow, high up, pines and peaks behind it, a storm over the lot
snow = mat("snow", (.62, .74, .95), .8, .2); N, L = snow.node_tree.nodes, snow.node_tree.links; b = N["Principled BSDF"]; b.inputs["Subsurface Weight"].default_value = .15; b.inputs["Subsurface Radius"].default_value = (.05, .07, .10)
line = mat("line", (1, .26, .02), .7, .2); rock = mat("rock", (.035, .05, .095), .9, .2)
n_ = 220; U = np.linspace(-7, 7, n_); V_ = np.concatenate([np.linspace(-3.2, 3, 150), np.linspace(3.1, 12, 60)]); hz = lambda x, y: .035 * noise.noise(Vector((x * 2.2, y * 2.2, 0))) + .016 * noise.noise(Vector((x * 7, y * 7, 3)))
me = mesh("snow", [(x, y, hz(x, y)) for y in V_ for x in U], [(k * n_ + q, k * n_ + q + 1, (k + 1) * n_ + q + 1, (k + 1) * n_ + q) for k in range(len(V_) - 1) for q in range(n_ - 1)]); obj("snow", me, snow)
for A_, B_ in (((-7, -.95), (7, -.15)),):                          # the orange line of a winter pitch
    K_ = 200; q = [(A_[0] + (B_[0] - A_[0]) * t, A_[1] + (B_[1] - A_[1]) * t + d * (.055 + .01 * noise.noise(Vector((t * 60, d, 0))))) for t in np.linspace(0, 1, K_) for d in (-1, 1)]; obj("line", mesh("line", [(x, y, hz(x, y) + .004) for x, y in q], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(K_ - 1)]), line)
def peak(x, y, high, wide, seed, far):
    """one mountain: bare rock in its shadow, snow where the light falls"""
    n, K_ = 64, 30; v = []
    for k in range(K_):
        t = k / (K_ - 1); R_ = wide * (1 - t) ** 1.25
        for i in range(n): a = 2 * math.pi * i / n; q = Vector((math.cos(a) * 1.6, math.sin(a) * 1.6, t * 2.2 + seed * 7)); d = 1 + .55 * noise.noise(q) + .28 * noise.noise(q * 2.7); v.append((x + math.cos(a) * R_ * d, y + math.sin(a) * R_ * d, -2 + high * t + high * .05 * noise.noise(q * 3.1) * (1 - t)))
    o = obj("peak", mesh("peak", v, [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(K_ - 1) for i in range(n)], False)); o.visible_shadow = False
    m = bpy.data.materials.new("r"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.remove(N["Principled BSDF"]); g = N.new("ShaderNodeNewGeometry"); d = N.new("ShaderNodeVectorMath"); d.operation = "DOT_PRODUCT"; d.inputs[1].default_value = (-.80, -.30, .52); L.new(g.outputs["True Normal"], d.inputs[0]); rp = N.new("ShaderNodeValToRGB"); e = rp.color_ramp.elements; e[0].position = .42; e[0].color = (*[c * .30 for c in far], 1); e[1].position = .62; e[1].color = (*[min(1, c * 1.9) for c in far], 1); L.new(d.outputs["Value"], rp.inputs[0]); em = N.new("ShaderNodeEmission"); L.new(rp.outputs[0], em.inputs[0]); L.new(em.outputs[0], N["Material Output"].inputs[0]); o.data.materials.clear(); o.data.materials.append(m)
for i, (x, y, h_, w_) in enumerate(((9, 40, 19, 11), (24, 44, 22, 13), (-9, 46, 20, 12), (-25, 42, 23, 13), (40, 46, 20, 13), (-44, 44, 21, 13), (17, 33, 9, 8), (-16, 33, 10, 8), (-33, 33, 9, 8), (2, 48, 24, 12), (-62, 46, 24, 15))): peak(x, y, h_, w_, i + 2, (.13, .22, .46) if y > 38 else (.09, .16, .36))
sky = bpy.data.materials.new("sky"); sky.use_nodes = True; N, L = sky.node_tree.nodes, sky.node_tree.links; N.remove(N["Principled BSDF"]); tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (9, 1, 7); L.new(tc.outputs["Generated"], mp.inputs[0]); nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 1.6; nz.inputs["Detail"].default_value = 7; nz.inputs["Distortion"].default_value = .9; L.new(mp.outputs[0], nz.inputs[0]); rp = N.new("ShaderNodeValToRGB"); e = rp.color_ramp.elements; e[0].position = .36; e[0].color = (.010, .018, .055, 1); e[1].position = .68; e[1].color = (.16, .25, .50, 1); L.new(nz.outputs[0], rp.inputs[0]); em = N.new("ShaderNodeEmission"); L.new(rp.outputs[0], em.inputs[0]); L.new(em.outputs[0], N["Material Output"].inputs[0]); box(-260, 200, 90, 90.1, -5, 260, sky)
def bolt(a, b, w, seed, deep=0):
    q = np.random.default_rng(seed); K_ = 15; P_ = [np.array(a) + (np.array(b) - np.array(a)) * t + (0 if t in (0, 1) else 1) * np.array([q.normal(0, 1.1), 0, q.normal(0, .3)]) * (1 if deep == 0 else .5) for t in np.linspace(0, 1, K_)]; cu = bpy.data.curves.new("bolt", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = w; sp = cu.splines.new("POLY"); sp.points.add(K_ - 1); [(setattr(p, "co", (*v, 1)), setattr(p, "radius", 1.15 - i / K_)) for i, (p, v) in enumerate(zip(sp.points, P_))]; cu.materials.append(glow("bolt", (.72, .82, 1), 16)); bpy.context.scene.collection.objects.link(bpy.data.objects.new("bolt", cu))
    if deep < 2: [bolt(P_[k], P_[k] + np.array([q.choice((-1, 1)) * q.uniform(3, 7), 0, -q.uniform(4, 9)]), w * .5, seed * 7 + k, deep + 1) for k in (q.integers(3, 11, 2 if deep == 0 else 1))]
pine, white = mat("pine", (.010, .045, .040), .9, .1), snow
for i in range(46):
    x, y = r.uniform(-26, 20), r.uniform(13, 24); h_ = r.uniform(1.8, 3.6)
    for k in range(5):
        z = h_ * (.12 + .17 * k); R_ = h_ * .24 * (1 - k / 5.6)
        for dz, sc, m in ((0, 1, pine), (.05 * h_ * .5, .86, white)): bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=R_ * sc, radius2=0, depth=h_ * .30, location=(x, y, z + h_ * .15 + dz)); bpy.context.object.data.materials.append(m)
# the one man
X = 0 if not WIDE else .78
h = Man("p1", dict(shirt=(.72, .006, .012), trim=(.95, .95, .97), shorts=(.93, .93, .95), socks=(.72, .006, .012), boots=(.95, .95, .97), num=1, num_at="front", num_col=(.96, .96, .98))); h.clip("sprint", .17)
h.rot("Spine", (1, 0, 0), 13); H_ = h.at("Hips")                     # flat out: driving off the back toe, front knee up
h.reach("Left", H_ + np.array([.13, -.40, -.47]), H_ + np.array([.16, -1.2, .15]), "leg"); h.reach("Right", H_ + np.array([-.13, .52, -.60]), H_ + np.array([-.10, -.6, -.5]), "leg")
h.rot("LeftFoot", (1, 0, 0), -12); h.rot("RightFoot", (1, 0, 0), 48)
A = h.at("LeftArm"); h.reach("Left", A + np.array([.34, .16, -.20]), A + np.array([.5, .6, -.5])); h.palm("Left", (.2, -.6, -.9), (.9, -.3, .1)); A = h.at("RightArm"); h.reach("Right", A + np.array([-.20, -.40, .10]), A + np.array([-.6, -.1, -.5])); h.palm("Right", (.1, -1, -.2), (-.25, -.25, 1))
for sd in ("Left", "Right"): h.fingers(sd, 14, spread=13)
h.shift((0, 0, .035 - h.at("RightToeBase")[2])); YAW = 20 if not WIDE else 12
h.look((1.1, -3.4, 1.0), .95, .7); h.face(open=.8, wide=.8, brow=.9, eyes=1.0); h.build((X, 0, 0), YAW, 1.0); print("toes", h.world("RightToeBase"), h.world("LeftToeBase"))
B = np.array([X + .40, -.62, .118]); ball(B, .118, rot=(.4, .9, .2)); streaks(B + np.array([0, .04, .01]), B + np.array([.75, 2.0, .03]), 15, .10, (1, .80, .30), 3, .0042, bend=(.22, 0, .05), hollow=.7)
# the camera
if WIDE:
    c = cam((.60, -2.35, .42), (.02, 0, 1.03), 20.5, roll=-4, focus=2.3, f=6)
    title(c, ("TACKLE", "STORM"), .05, .44, .32, 1.45, depth=.26, face=(1, 1, 1), glow_=.95, side=(.72, .006, .012))
else: cam((.46, -1.80, .40), (.12, 0, 1.06), 22, roll=-6, focus=1.75, f=6)
bpy.context.view_layer.update(); _MI = s.camera.matrix_world.inverted()
def seen(p): q = _MI @ Vector(p); return .5 + q.x / -q.z * s.camera.data.lens / 36 if q.z < -.1 else -9          # how far across the picture a point stands
# the wave: a dozen men posed once, then stood in hundreds
GOLD_ = [(1, .66, .0), (1, .60, .0), (1, .74, .02)]; T = []
def made(head, clip, t, f=None, arms=None, tilt=0):
    m = Man(head, dict(shirt=GOLD_[len(T) % 3], trim=(.06, .015, .10), shorts=(.07, .015, .12), socks=GOLD_[len(T) % 3], boots=(.02, .01, .03)), long_sleeves=True); m.clip(clip, t, "football" if clip == "header_diving" else "mocap")
    if arms:
        for sd, sg in (("Left", 1), ("Right", -1)):
            if sd[0] in arms: m.reach(sd, m.at(sd + "Arm") + np.array([sg * .10, -.50, -.16 + .10 * sg]), m.at(sd + "Arm") + np.array([sg * .5, 0, -.3])); m.palm(sd, (0, -.35, -1), (0, -1, .1)); m.fingers(sd, 26, spread=12)
    if f: m.look(m.at("Head") + np.array([0, -3, -.3]), .95, .8); m.face(**f)
    m.build((0, 0, 0), 0, 1, 0); T.append([(o.data, o.matrix_world.copy()) for o in m.obj]); [bpy.data.objects.remove(o) for o in m.obj]
rage, yell, grit, fear = dict(open=.8, wide=1, brow=-1, eyes=.7), dict(open=1, wide=.5, brow=-.7, eyes=1), dict(brow=-1, smile=.9, eyes=.4), dict(open=.9, brow=1, eyes=1)
KEEP = os.environ.get("KEEP", "")                                    # a file to keep the posed men in between drafts
if KEEP and os.path.exists(KEEP):
    import json
    with bpy.data.libraries.load(KEEP) as (src, dst): dst.meshes = [q for q in src.meshes if q.startswith("T")]
    for me in sorted(dst.meshes, key=lambda q: q.name): i = int(me.name[1:3]); T.extend([[]] if i == len(T) else []); T[i].append((me, Matrix([me["m"][k * 4:k * 4 + 4] for k in range(4)])))
else:
    for a in (("p2", "sprint", .10, rage, "LR"), ("p3", "sprint", .30, yell, "L"), ("p4", "sprint", .52, rage, "LR"), ("p6", "sprint", .66, yell, "R"), ("p5", "sprint", .2, fear, "LR"), ("p8", "sprint", .45, grit, "LR"), ("p7", "sprint", .05, rage, ""), ("p6", "header_diving", .55, yell, "LR"), ("p4", "header_diving", .45, rage, "LR"), ("p2", "header_diving", .62, yell, "LR"), ("p3", "sliding_tackle", .50, rage, ""), ("p8", "sliding_tackle", .62, yell, "")): made(*a)
    if KEEP:
        for i, t in enumerate(T):
            for k, (me, m) in enumerate(t): me.name = "T%02d%d" % (i, k); me["m"] = [float(v) for q in m for v in q]
        bpy.data.libraries.write(KEEP, {me for t in T for me, _ in t}, fake_user=True)
def put(i, M):
    for me, m in T[i]: o = bpy.data.objects.new("def", me); bpy.context.scene.collection.objects.link(o); o.matrix_world = M @ m
# the wave seen from the side: along the ground, up its face, over its lip; higher on the left, where it is breaking
PW = np.array([(1.5, 0), (2.7, .05), (3.7, .7), (4.5, 1.9), (4.8, 3.3), (4.5, 4.7), (3.5, 5.6), (2.3, 5.75)])
def wave(u): k = u * (len(PW) - 1); i = min(int(k), len(PW) - 2); return PW[i] + (PW[i + 1] - PW[i]) * (k - i)
n = 0; rows = 21
for a in range(rows):
    u = a / (rows - 1); y, z = wave(u); d = wave(min(1, u + .03)) - wave(max(0, u - .03)); up = math.degrees(math.atan2(d[1], d[0])); half = 3.4 + 5.0 * u
    for x in np.arange(-half, half + .01, .80 if a < 2 else .56):
        x += r.uniform(-.13, .13) + (.28 if a % 2 else 0); tall = .16 + 1.12 / (1 + math.exp((x - (.1 if not WIDE else .25)) / .55)); lip = max(0, u - .6) * tall
        yy = y - .05 * x * x * (1 - .3 * u) + r.uniform(-.14, .14) + 0; x += lip * 2.6 * math.exp(-((x + .2) / 2.2) ** 2); yy -= lip * 1.3; zz = max(0, z * tall + (r.uniform(-.12, .16) if z > .3 else 0))
        if a == 0 and abs(x - .1) < .75: continue
        if WIDE and seen((X * .7 + x, yy, zz + 1)) < .40 - .10 * u ** 2: continue                                  # room for the title
        dive = u > .68 or (z > 1.2 and r.random() < .2); i = int(r.integers(7, 10)) if dive else int(r.integers(0, 7)); pitch = (18 + 50 * max(0, u - .7) + r.uniform(-22, 22)) if dive else min(28, up * .3) + r.uniform(-6, 8)
        put(i, Matrix.Translation((X * .7 + x, yy, zz)) @ Matrix.Rotation(math.radians(-math.degrees(math.atan2(x, 4.5)) * .8 + r.uniform(-16, 16)), 4, "Z") @ Matrix.Rotation(math.radians(pitch if z > .3 else 8), 4, "X")); n += 1
for i, x, y, a in ((10, -.95, .15, 38), (11, 1.05, .55, -30), (10, -1.75, -.1, 50), (11, 1.9, .2, -48)):    # the first of them slide in, throwing up snow
    if WIDE and x < -1.2: continue
    lo = min((m @ Vector(c)).z for me, m in T[i] for c in [v.co for v in me.vertices][::9]); put(i, Matrix.Translation((X + x, y, -lo - .01)) @ Matrix.Rotation(math.radians(a), 4, "Z")); d = np.array([math.sin(math.radians(a)), -math.cos(math.radians(a))]); bits(420, ((X + x + d[0] * .7 - .35, y + d[1] * .7 - .35, 0), (X + x + d[0] * .7 + .35, y + d[1] * .7 + .35, .34)), (.002, .009), snow, 20 + i + n); n += 1
print("men", n)
# light
bolt((23, 60, 56), (31, 60, 16), .34, 5) if not WIDE else bolt((-66, 60, 78), (-61, 60, 47), .34, 5, 1)
area((-2.6, -3.4, 4.0), (X, .2, 1.3), 1.2, 330, (1, .93, .84)); area((3.6, -2.5, 2.2), (X, 1, 1.5), 1.2, 130, (1, .80, .55)); area((6, 7, 6), (0, 2, 2.5), 1.5, 1900, (.50, .66, 1)); spot((0, -5, 7), (0, 3.6, 3.2), 2800, (1, .90, .76), 70, .6); area((-9, 9, 7), (0, 3, 1), 2, 1500, (.45, .62, 1))
for k, (x, y, z, w_, h_) in enumerate(((-3.5, 6.2, 1.2, 9, 4.5), (3.8, 6.4, 1.4, 9, 5), (0, 2.1, .25, 9, 1.5), (-4, 3.2, .6, 6, 2.6), (4.2, 3.2, .7, 6, 2.8))): mist((x, y, z), w_, h_, (.70, .82, 1), .42, k + 1, .8, 3.4)
area((X + .3, -1.3, .15), (X, 0, 1.2), .5, 4, (1, .95, .9)); area((X + 1.2, .9, 2.3), (X, 0, 1.2), .8, 110, (.6, .85, 1))
flake = glow("flake", (.85, .93, 1), 1.1); bits(520, ((X - 2.6, -1.5, .05), (X + 2.2, 2.6, 2.6)), (.002, .006), flake, 3, away=(X + .05, -.2, 1.45), near=.35); bits(700, ((-9, 3, .2), (9, 9, 7)), (.008, .022), flake, 4)
bits(120, ((X - .5, -.5, .0), (X + .6, .6, .25)), (.002, .008), snow, 9)
done()
