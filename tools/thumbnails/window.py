"""Mind the Window: the game's own Back Garden house at golden hour, and the ball going in through the kitchen window.
`python window.py icon OUT.png 1024 96` makes the app icon: one window, whole, with a bigger ball.
The house is built by the game's own script (tools/toss/garden.py); GARDEN = its work folder (with tex/ in it, see tools/toss/README.md)."""
from stage import *
import json
GT = REPO + "/tools/toss"; W_ = os.environ["GARDEN"]; src = open(GT + "/garden.py").read().split('if MODE == "look":')[0]
src = src.replace("; pane(a + .05, mx - .02, e + .05, f - .05)", "", 1)      # the pane that breaks is ours
src = src.replace('; INFO = json', '; G["house"]["door"]["x"] = [-4.15, -3.1]; [q.update(at=[-1.05, 0, 6.1]) for q in G["props"] if q["m"] == "pot_big"]; INFO = json', 1).replace("T(-.08, 2.32,", "T(-3.9, 2.32,", 1)      # bare brick beside the window, for the title
ICON = sys.argv[1] == "icon"
if ICON: src = src.replace("; INFO = json", '; G["house"]["window"]["x"] = [.50, 1.505]; G["house"]["opening"]["x"] = [30, 31]; INFO = json', 1)      # one window on its own, nothing open beside it
mine = sys.modules.pop("kit"); sys.path.insert(0, GT); argv, sys.argv = sys.argv, ["garden.py", PACKS, W_, "look"]; g = {"__name__": "garden", "__file__": GT + "/garden.py"}; exec(compile(src, "garden.py", "exec"), g); sys.argv = argv; sys.modules["kit"] = mine
b3, SC = g["b3"], bpy.context.scene; P3 = lambda x, y, z: Vector([float(q) for q in b3([x, y, z])])
c_ = SC.cycles; c_.samples = SPP; c_.use_denoising = True; c_.denoiser = "OPENIMAGEDENOISE"; c_.adaptive_threshold = .03; c_.max_bounces = 6; c_.sample_clamp_indirect = 4; c_.transparent_max_bounces = 24; SC.render.threads = int(os.environ.get("TH", 2)); SC.render.resolution_x, SC.render.resolution_y, SC.render.resolution_percentage = W, H, 100; SC.render.image_settings.file_format = "PNG"; SC.render.image_settings.color_mode = "RGB"; SC.view_settings.view_transform = "AgX"; SC.view_settings.look = "AgX - Medium High Contrast"; SC.view_settings.exposure = -.25
r = np.random.default_rng(11); HZ = 6.5
X0, X1, Y0, Y1 = .55, 1.455, 1.07, 2.09; C_ = np.array([1.02, 1.60])                      # the fixed pane, and where the ball meets it
gl = mat("glass", (.75, .95, .92), .03, .6); N, L = gl.node_tree.nodes, gl.node_tree.links; tr = N.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (.88, .96, .96, 1); gs = N.new("ShaderNodeBsdfGlossy"); gs.inputs["Roughness"].default_value = .02; mx = N.new("ShaderNodeMixShader"); fr = N.new("ShaderNodeLayerWeight"); fr.inputs[0].default_value = .25; L.new(fr.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(gs.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N["Material Output"].inputs[0])
def misty(name, k, col=(.80, .97, 1)):
    m = gl.copy(); m.name = name; N, L = m.node_tree.nodes, m.node_tree.links; o_ = N["Material Output"].inputs[0]; e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1); q = N.new("ShaderNodeMixShader"); q.inputs[0].default_value = k; L.new(o_.links[0].from_socket, q.inputs[1]); L.new(e.outputs[0], q.inputs[2]); L.new(q.outputs[0], o_); return m
held, bit_ = misty("held", .10 if not ICON else .02), misty("bit", .20); edge = mat("edge", (.6, .95, .9), .15, .6, emit=(.78, 1, .97), power=1.1); crack = mat("crack", (.9, 1, 1), .3, .5, emit=(.88, .99, 1), power=1.15)
def pane(poly, M=None, th=.006, m=None):
    """One piece of glass with bright cut edges. poly = (x, y) in metres on the wall."""
    n = len(poly); v = [P3(p[0], p[1], s * th / 2) for s in (-1, 1) for p in poly]; me = mesh("pane", v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], False); me.materials.append(m or bit_); me.materials.append(edge); me.polygons.foreach_set("material_index", [0, 0] + [1] * n); me.update(); o = obj("pane", me); o.visible_shadow = False
    if M is not None: o.location, o.rotation_euler = M
    return o
if ICON: q = [P3(x, y, HZ + .55) for x, y in ((.1, .6), (1.9, .6), (1.9, 2.5), (.1, 2.5))]; obj("dark", mesh("dark", q, [(0, 1, 2, 3)], False), mat("dark", (.012, .030, .065), .9, .1))      # a dark room, so the white ball and frame stand out small
# the pane breaks in rays from where the ball meets it
K = 17; an = np.sort(np.linspace(0, 2 * math.pi, K, endpoint=False) + r.uniform(-.12, .12, K)); P = lambda a, q: (C_[0] + math.cos(a) * q, C_[1] + math.sin(a) * q)
far = lambda a: min(abs((X1 if math.cos(a) > 0 else X0) - C_[0]) / max(1e-6, abs(math.cos(a))), abs((Y1 if math.sin(a) > 0 else Y0) - C_[1]) / max(1e-6, abs(math.sin(a)))); corners = [math.atan2(y - C_[1], x - C_[0]) % (2 * math.pi) for x in (X0, X1) for y in (Y0, Y1)]
def strip(A, w0, w1):
    A = np.array(A, float); d = np.gradient(A, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; w = np.linspace(w0, w1, len(A))[:, None] / 2; q = np.c_[-d[:, 1], d[:, 0]] * w; n = len(A); obj("crack", mesh("crack", [P3(x, y, HZ + .075) for x, y in list(A + q) + list(A - q)], [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)], False), crack).visible_shadow = False
for i in range(K):
    a0, a1 = an[i], an[(i + 1) % K] + (2 * math.pi if i == K - 1 else 0); am = (a0 + a1) / 2; q0, q1 = (min(.96 * far(a), r.uniform(.27, .35)) for a in (a0, a1)); inner = [P(a0 + .02, q0), P(am + r.uniform(-.05, .05), r.uniform(.20, .25)), P(a1 - .02, q1)]; extra = [c + k for c in corners for k in (0, 2 * math.pi) if a0 < c + k < a1]; outer = [P(a, far(a)) for a in [a1 - .001] + sorted(extra, reverse=True) + [a0 + .001]]
    pane(inner + outer, (P3(0, 0, HZ + .09), (0, 0, 0)), m=held); strip(inner, .011, .011); f = far(a0); L_ = min(f, q0 + r.uniform(.15, .5)); strip([P(a0 + (0 if j == 0 else r.normal(0, .03)), q0 + (L_ - q0) * j / 4) for j in range(5)], .010, .002)
    if f - q0 > .25: m0, m1 = q0 + (f - q0) * .55, None; f1 = far(a1); strip([P(a0, m0), P(a1, min(f1, .30 + (f1 - .30) * .5))], .005, .004)
E = np.array([1.00, 1.60, HZ - .03]) if not ICON else np.array([1.00, 1.585, HZ - .16]); R_ = .19 if not ICON else .335; D_ = np.array([.30, .16, 1.0]) if 0 else np.array([.20, .13, 1.0]); D_ /= np.linalg.norm(D_)
ball(P3(*E), R_, rot=(.95, .35, .6), sub=6)
SIDE = -1                                                        # the camera stands this side of the ball
CAM = np.array([.20, 1.12, 4.72]) if not WIDE else np.array([.05, 1.10, 4.35])
def shard(sz): n = int(r.integers(3, 5)); a = np.sort(r.uniform(0, 6.283, n) * .25 + np.arange(n) * 6.283 / n); return [(math.cos(t) * sz * q, math.sin(t) * sz * q) for t, q in zip(a, r.uniform(.45, 1.3, n))]
if ICON: CAM = np.array([.52, 1.10, 3.9])
for i in range(150 if not ICON else 30):                                            # the glass bursts back at you
    a = r.uniform(0, 6.283); t = r.uniform(0, 1) ** 1.3; q = .20 + t * r.uniform(.10, .75) + (.16 if ICON else 0); p = np.array([C_[0] + math.cos(a) * q, C_[1] + math.sin(a) * q * .9 - .10 * t * t, HZ - .05 - t * 1.25])
    u, v = p - CAM, E - CAM; s = np.linalg.norm(u) / np.linalg.norm(v)
    if np.linalg.norm(u / np.linalg.norm(u) - v / np.linalg.norm(v)) * np.linalg.norm(v) < R_ * 1.12 and s < 1: continue
    if u[2] < .35: continue
    pane(shard(r.uniform(.022, .060) * (2.5 if ICON else 1) * (1.7 if r.random() < .12 else 1)), (P3(*p), r.uniform(-1.3, 1.3, 3)), .009)
if not ICON: streaks(P3(*(E - D_ * .22)), P3(*(E - D_ * 1.9 + np.array([0, -.30, 0]))), 16, .185, (1, .93, .75), 1.3, .0042, bend=(0, 0, .10), hollow=.86)
g["SUN"].data.energy = 9.0; g["KL"].data.energy = 42 if not ICON else 7
area(P3(-1.2, 2.6, 3.4), P3(*E), 1.0, 28, (1, .80, .55)).visible_glossy = False; area(P3(1.05, 1.7, HZ + 1.3), P3(1.0, 1.6, HZ), .6, 9, (1, .66, .34)).visible_camera = False
if ICON: cam(P3(*CAM), P3(1.0, 1.585, HZ), 62, roll=-5, focus=P3(*E), f=6)
elif WIDE:
    c = cam(P3(*CAM), P3(.62, 1.62, HZ), 27, roll=-3, focus=P3(*E), f=5, shift=(.10, .0))
    title(c, ["MIND", "THE", "WINDOW"], .585, .47, .30, 1.75, gap=.14, parts=(.62, .46, 1), rot=(0, -13, 3), depth=.22, face=(1, .86, .62), side=(.34, .07, .02), glow_=.10)
else: cam(P3(*CAM), P3(1.02, 1.62, HZ), 44, roll=-5, focus=P3(*E), f=4)
done()
