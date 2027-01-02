"""Football Raiders: the six of them have been through a rival's ground, and out of it they come, straight at you.
The ground is the game's own win screen (tools/royale/win.py: a stand with a hole knocked through it, late sun); the six are posed by mob.py. MOB = the file mob.py wrote."""
from stage import *
RG = REPO + "/tools/royale"; src = open(RG + "/win.py").read().split("s.view_settings.exposure = 0.55")[0].replace('out = sys.argv[1]; SMALL = "small" in sys.argv; os.makedirs(out, exist_ok=True)', "SMALL = False")
mine = sys.modules.pop("kit"); sys.path.insert(0, RG); g = {"__name__": "win", "__file__": RG + "/win.py"}; exec(compile(src, "win.py", "exec"), g); sys.modules["kit"] = mine
s = bpy.context.scene; s.render.engine = "CYCLES"; c_ = s.cycles; c_.device = "CPU"; c_.samples = SPP; c_.use_adaptive_sampling = True; c_.adaptive_threshold = .03; c_.use_denoising = True; c_.denoiser = "OPENIMAGEDENOISE"; c_.max_bounces = 5; c_.sample_clamp_indirect = 4; s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("TH", 2)); s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = W, H, 100; s.render.film_transparent = False; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGB"; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = .25
s.world.node_tree.nodes["Background"].inputs[1].default_value = .55; X = g["HOLE"]
su = bpy.data.objects["sun"]; su.data.energy = 8.5; su.data.color = (1, .62, .30)                                # golden hour, and a golden sky
for e in bpy.data.materials["sky"].node_tree.nodes:
    if e.type == "MAP_RANGE": e.inputs[1].default_value, e.inputs[2].default_value = 2, 38
    if e.type == "EMISSION": e.inputs[1].default_value = .95
    if e.type == "VALTORGB": e.color_ramp.elements[0].color = (1, .36, .05, 1); e.color_ramp.elements[1].color = (.30, .36, .60, 1); e.color_ramp.elements[1].position = .95; q = e.color_ramp.elements.new(.45); q.color = (1, .47, .17, 1)
with bpy.data.libraries.load(os.environ["MOB"]) as (a, b): b.meshes = a.meshes
Q = 0 if not WIDE else 1.0                                         # the wide one has the name on the left
PUT = dict(badger=(Q + .0, -4.6, 2, 0), kitman=(Q - 1.12, -3.95, 14, 0), doris=(Q + 1.14, -4.0, -24, 0), half=(Q - .92, -2.5, 10, 1.22), ref=(Q + .84, -2.7, -4, 1.26), tea=(Q + 1.78, -2.1, -16, 1.40))
for n, (x, y, yaw, z) in PUT.items():
    o = obj(n, bpy.data.meshes[n], None, (x, y, z)); o.rotation_euler = (0, 0, math.radians(yaw))
    if n == "doris": o.scale = (-1, 1, 1)                           # her bag swings on the outside
r = np.random.default_rng(8)                                       # the heap of wall the back three come over
for i in range(420):
    x, y = r.normal(Q, 1.5), r.uniform(-2.9, 1.5); top = 1.0 * math.exp(-((y + 1.6) / 1.1) ** 2) * math.exp(-((x - Q) / 1.9) ** 4); k = r.uniform(.8, 1.7); o = box(-.15 * k, .15 * k, -.08 * k, .08 * k, -.05 * k, .05 * k, mat("heap", [(.30, .07, .03), (.22, .05, .025), (.36, .10, .045), (.30, .27, .22)][i % 4], .9, .2), .008); o.location = (x, y, top * r.uniform(.2, 1)); o.rotation_euler = r.uniform(-.5, .5, 3) + np.array([0, 0, r.uniform(0, 6)])
# dust at their heels and through the hole, bits of wall in the air
for i, (x, y, z, w, h, p) in enumerate(((X, 4, 1.6, 7, 4, .8), (X - 2, 1.0, .5, 5, 1.8, .55), (X + 2.4, .6, .5, 5, 1.8, .55), (X, -.4, .35, 7, 1.2, .45))): mist((x, y, z), w, h, (1, .66, .36), p, i, .6)
m = [mat("br%d" % i, c, .85, .2) for i, c in enumerate(((.36, .075, .03), (.27, .05, .022), (.45, .12, .05)))]; r = np.random.default_rng(5)
for i in range(60):
    k = r.uniform(.5, 1.15); p = (X + r.normal(0, 2.3), r.uniform(-3.2, 6), r.uniform(.3, 4.2)); o = box(-.15 * k, .15 * k, -.07 * k, .07 * k, -.045 * k, .045 * k, m[i % 3], .008); o.location = p; o.rotation_euler = r.uniform(0, 6.28, 3)
F_ = Q
area((F_ + .2, -5.6, 5.4), (F_, -2.4, 2.3), 1.3, 240, (1, .84, .62))      # the three at the back
area((F_ - 2.2, -7.2, 3.2), (F_, -4, 1.3), 1.6, 190, (1, .86, .68)); area((F_ + 2.6, -6.6, 1.2), (F_, -4, 1.2), 1.2, 60, (1, .80, .62)); area((F_ + 3.5, 1.2, 4.2), (F_, -3.6, 1.4), 1.4, 420, (1, .62, .28)); area((F_ - 3.5, 1.0, 4.0), (F_, -3.6, 1.4), 1.4, 300, (1, .66, .34))
if WIDE:
    c = cam((Q, -7.9, .80), (Q + .06, 0, 2.05), 25.5, roll=-2, focus=(Q, -4.3, 1.5), f=6, shift=(-.17, 0))
    title(c, ["FOOTBALL", "RAIDERS"], .055, .41, .315, 2.2, gap=.14, rot=(0, 9, 3), depth=.26, face=(1, .80, .22), side=(.30, .02, .01), glow_=.15)
else: cam((.02, -7.9, .80), (.06, 0, 2.12), 39, roll=-3, focus=(.05, -4.3, 1.5), f=6)
done()
