"""Last Man On: one man, one ball, and a tidal wave of defenders breaking over him.
Its name is changing: TITLE="LAST/MAN ON" puts words in the wide one (a slash starts a new line), nothing leaves the space empty."""
from stage import *
from mathutils import Matrix
s = start(.35); world((.16, .20, .55), .5); r = np.random.default_rng(11); CY = (.15, .85, 1)
g = mat("ground", (.010, .075, .030), .75, .2); ground(g, r=120); grass(-3.0, 3.0, -2.4, 2.6, step=.2, high=.032, green=((.012, .085, .020), (.030, .17, .035)), under=(.008, .03, .012))
# the one man
X = 0 if not WIDE else .78
h = Man("p1", dict(shirt=(.004, .035, .62), trim=(.95, .95, .97), shorts=(.93, .93, .95), socks=(.004, .035, .62), boots=(.95, .95, .97), num=1, num_at="front", num_col=(.96, .96, .98))); h.clip("sprint", .17)
h.rot("Spine", (1, 0, 0), 13); H_ = h.at("Hips")                     # flat out: driving off the back toe, front knee up
h.reach("Left", H_ + np.array([.13, -.40, -.47]), H_ + np.array([.16, -1.2, .15]), "leg"); h.reach("Right", H_ + np.array([-.13, .52, -.60]), H_ + np.array([-.10, -.6, -.5]), "leg")
h.rot("LeftFoot", (1, 0, 0), -12); h.rot("RightFoot", (1, 0, 0), 48)
A = h.at("LeftArm"); h.reach("Left", A + np.array([.34, .16, -.20]), A + np.array([.5, .6, -.5])); h.palm("Left", (.2, -.6, -.9), (.9, -.3, .1)); A = h.at("RightArm"); h.reach("Right", A + np.array([-.20, -.40, .10]), A + np.array([-.6, -.1, -.5])); h.palm("Right", (.1, -1, -.2), (-.25, -.25, 1))
for sd in ("Left", "Right"): h.fingers(sd, 14, spread=13)
h.shift((0, 0, .035 - h.at("RightToeBase")[2])); YAW = 20 if not WIDE else 12
h.look((1.1, -3.4, 1.0), .95, .7); h.face(open=.8, wide=.8, brow=.9, eyes=1.0); h.build((X, 0, 0), YAW, 1.0); print("toes", h.world("RightToeBase"), h.world("LeftToeBase"))
B = np.array([X + .40, -.62, .118]); ball(B, .118, rot=(.4, .9, .2)); streaks(B + np.array([0, .04, .01]), B + np.array([.75, 2.0, .03]), 15, .10, (.10, .62, 1), 4, .0042, bend=(.22, 0, .05))
# the camera
if WIDE:
    c = cam((.60, -2.35, .42), (.02, 0, 1.03), 20.5, roll=-4, focus=2.3, f=6)
    if os.environ.get("TITLE"): title(c, os.environ["TITLE"].split("/"), .062, .46, .272, 1.45, depth=.26, face=(1, 1, 1), glow_=.95, side=(.004, .035, .62))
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
    for a in (("p2", "sprint", .10, rage, "LR"), ("p3", "sprint", .30, yell, "L"), ("p4", "sprint", .52, rage, "LR"), ("p6", "sprint", .66, yell, "R"), ("p5", "sprint", .2, fear, "LR"), ("p8", "sprint", .45, grit, "LR"), ("p7", "sprint", .05, rage, ""), ("p6", "header_diving", .55, yell, "LR"), ("p4", "header_diving", .45, rage, "LR"), ("p2", "header_diving", .62, yell, "LR")): made(*a)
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
        x += r.uniform(-.13, .13) + (.28 if a % 2 else 0); tall = .30 + 1.05 / (1 + math.exp((x - .9) / .75)); lip = max(0, u - .6) * tall
        yy = y - .05 * x * x * (1 - .3 * u) + r.uniform(-.14, .14) + 0; x += lip * 2.6 * math.exp(-((x + .2) / 2.2) ** 2); yy -= lip * 1.3; zz = max(0, z * tall + (r.uniform(-.12, .16) if z > .3 else 0))
        if a == 0 and abs(x - .1) < .75: continue
        if WIDE and seen((X * .7 + x, yy, zz + 1)) < .40 - .10 * u ** 2: continue                                  # room for the title
        dive = u > .68 or (z > 1.2 and r.random() < .2); i = int(r.integers(7, 10)) if dive else int(r.integers(0, 7)); pitch = (18 + 50 * max(0, u - .7) + r.uniform(-22, 22)) if dive else min(28, up * .3) + r.uniform(-6, 8)
        put(i, Matrix.Translation((X * .7 + x, yy, zz)) @ Matrix.Rotation(math.radians(-math.degrees(math.atan2(x, 4.5)) * .8 + r.uniform(-16, 16)), 4, "Z") @ Matrix.Rotation(math.radians(pitch if z > .3 else 8), 4, "X")); n += 1
print("men", n)
# light
crowd(power=.5, R=40, H_=26, reps=5, base=-1, tint=(.5, .45, 1.0))
area((-2.6, -3.4, 4.0), (X, .2, 1.3), 1.2, 380, (1, .95, .88)); area((3.6, -2.5, 2.2), (X, 1, 1.5), 1.2, 170, (1, .86, .6)); area((6, 7, 6), (0, 2, 2.5), 1.5, 2200, (.55, .65, 1)); spot((0, -5, 7), (0, 3.6, 3.2), 3200, (1, .92, .8), 70, .6)
area((X + .3, -1.3, .15), (X, 0, 1.2), .5, 4, (1, .95, .9)); area((X + 1.2, .9, 2.3), (X, 0, 1.2), .8, 110, (.6, .85, 1))
bits(90, ((X - 1.1, -1.1, .03), (X + 1.1, .9, .7)), (.006, .018), mat("turf", (.03, .20, .03), .8, .2), 3, "blade")
done()
