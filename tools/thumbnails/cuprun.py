"""Cup Run: the best card in your hand comes alive, and he has the cup."""
from stage import *
from mathutils import Matrix
s = start(.1); world((.35, .8, .85), .35); r = np.random.default_rng(8); CARDS = os.environ["CARDS"]; R_ = lambda ax, d: Matrix.Rotation(math.radians(d), 4, ax); T_ = lambda *a: Matrix.Translation(a)
gold = mat("gold", (1, .58, .10), .25, .6, metal=1.0, coat=.4, emit=(1, .36, .02), power=.16); rim = mat("rim", (1, .52, .07), .30, .6, metal=.35, coat=.5)
def foil(name, col, k=.35, rough=.28):
    """Card foil: a deep colour that breaks into other colours where the light slides over it."""
    m = mat(name, col, rough, .6, coat=.35, metal=.25); N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; tc = N.new("ShaderNodeTexCoord"); lw = N.new("ShaderNodeLayerWeight"); w = N.new("ShaderNodeTexWave"); w.bands_direction = "DIAGONAL"; w.inputs["Scale"].default_value = 1.3; w.inputs["Distortion"].default_value = 1.5; L.new(tc.outputs["Object"], w.inputs[0])
    hs = N.new("ShaderNodeHueSaturation"); hs.inputs["Color"].default_value = (*col, 1); ad = N.new("ShaderNodeMapRange"); ad.inputs[3].default_value = .5 - .05 * k; ad.inputs[4].default_value = .5 + .09 * k; L.new(w.outputs[1], ad.inputs[0]); L.new(ad.outputs[0], hs.inputs["Hue"]); v = N.new("ShaderNodeMapRange"); v.inputs[3].default_value = .8; v.inputs[4].default_value = 1.7; L.new(w.outputs[1], v.inputs[0]); L.new(v.outputs[0], hs.inputs["Value"]); L.new(hs.outputs[0], b.inputs["Base Color"])
    vo = N.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 26; L.new(tc.outputs["Object"], vo.inputs[0]); bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .10; bp.inputs["Distance"].default_value = .01; L.new(vo.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"]); return m
def edge(w, h, rad, a):
    """Where a ray at angle a leaves a card w by h with round corners."""
    lo, hi = 0, 3
    for _ in range(26):
        t = (lo + hi) / 2; x, y = abs(t * math.cos(a)) - (w / 2 - rad), abs(t * math.sin(a)) - (h / 2 - rad); d = math.hypot(max(x, 0), max(y, 0)) + min(max(x, y), 0) - rad; lo, hi = (t, hi) if d < 0 else (lo, t)
    return lo * math.cos(a), lo * math.sin(a)
def slab(w, h, rad, y, d, m, M, hole=None, n=180):
    """A flat card piece facing -Y, `d` thick; hole(a) = how far the hole reaches."""
    A = [2 * math.pi * i / n for i in range(n)]; E = [edge(w, h, rad, a) for a in A]
    if hole: I = [(hole(a) * math.cos(a), hole(a) * math.sin(a)) for a in A]; v = [(x, y, z) for x, z in E] + [(x, y, z) for x, z in I]; f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    else: v = [(x, y, z) for x, z in E]; f = [tuple(range(n))]
    o = obj("slab", mesh("slab", v, f, False), m); o.matrix_world = M
    if d: q = o.modifiers.new("s", "SOLIDIFY"); q.thickness = d; q.offset = 0; b = o.modifiers.new("b", "BEVEL"); b.width = d * .3; b.segments = 2; b.limit_method = "ANGLE"
    return o
def photo(path, w, h, M):
    im = bpy.data.images.load(path, check_existing=True); m = mat("ph", (1, 1, 1), .35, .4, coat=.6); N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; t = N.new("ShaderNodeTexImage"); t.image = im; L.new(t.outputs[0], b.inputs["Base Color"]); L.new(t.outputs[1], b.inputs["Alpha"]); L.new(t.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .12
    me = mesh("ph", [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], False); uv = me.uv_layers.new(); uv.data.foreach_set("uv", [.08, .22, .92, .22, .92, 1, .08, 1]); o = obj("ph", me, m); o.matrix_world = M; o.visible_shadow = False
def figure(t, x, z, size, M, face=(1, .97, .88), side=(.03, .02, .04)): o = text(t, (0, 0, 0), size, (0, 0, 0), depth=.06, face=face, side=side, align="CENTER", bevel=.004); o.matrix_world = M @ T_(x, -.018, z) @ R_("X", 90)
def card(M, col, num, img, a, w=.98, h=1.38):
    slab(w, h, .07, 0, .020, rim, M); slab(w - .07, h - .07, .05, -.012, .006, foil("f" + str(num), col), M); slab(w - .17, h - .34, .05, -.017, .004, foil("g" + str(num), tuple(min(1, c * 1.6 + .03) for c in col), .8), M @ T_(0, 0, -.05)); photo(img, .84, 1.04, M @ T_(.03 if a > 0 else -.03, -.022, -.05)) ; figure(num, (-1 if a < 0 else 1) * (w / 2 - .155), h / 2 - .245, .24, M)
# his card, torn open from the inside
HZ = 1.02; MC = T_(0, 0, HZ) @ R_("Y", 5) @ R_("X", -7); RED = (.72, .010, .018); red = foil("red", RED, .12)
q = np.random.default_rng(3); J = 17; jag = q.uniform(.0, .085, J * 2); hole = lambda a: (.385 + .03 * math.sin(a * 2)) * (1 + .10 * abs(math.sin(a))) + np.interp((a / 6.28319 * J * 2) % (J * 2), np.arange(J * 2 + 1), np.r_[jag * np.tile([1, .1], J), jag[0]])
slab(1.30, 1.80, .09, 0, .024, rim, MC, hole); slab(1.21, 1.71, .07, -.015, .006, red, MC, lambda a: hole(a) + .004); slab(1.30, 1.80, .09, .016, .002, mat("back", (.9, .9, .92), .3, .5, metal=.6), MC, hole)
ln = mat("line", (1, .80, .40), .25, .6, metal=.8); o = slab(1.12, 1.62, .05, -.020, .004, ln, MC, lambda a: math.hypot(*edge(1.10, 1.60, .045, a)))
figure("10", -.415, .565, .30, MC); figure("10", .415, -.80, .30, MC)
silver = mat("torn", (.85, .86, .90), .22, .6, metal=.9)
for i in range(J):                                                  # the torn foil, peeled out towards us
    a0, a1 = [2 * math.pi * (i + u) / J for u in (.04, .96)]; am = (a0 + a1) / 2; L_ = q.uniform(.17, .36); bend_ = q.uniform(.2, 1.1); v, f = [], []
    for k in range(6):
        t = k / 5; w = 1 - t; c = .5 + t * bend_; rr = hole(am) + L_ * t * math.cos(c) - .012; yy = -.012 - L_ * t * math.sin(c)
        for a in (am + (a0 - am) * w, am + (a1 - am) * w): v.append((rr * math.cos(a), yy, rr * math.sin(a)))
        if k: f.append((2 * k - 2, 2 * k - 1, 2 * k + 1, 2 * k))
    o = obj("flap", mesh("flap", v, f, False), silver if i % 3 else red); o.matrix_world = MC; z = o.modifiers.new("s", "SOLIDIFY"); z.thickness = .004; z.offset = 1
# the man and the cup
k = Man("p4", dict(shirt=(.93, .92, .90), trim=(.72, .01, .02), shorts=(.72, .01, .02), num=10, num_at="front", num_col=(.72, .01, .02))); k.clip("walk_confident", .1); k.rot("Hips", (1, 0, 0), 32); k.rot("Spine", (1, 0, 0), -4); k.rot("Spine01", (1, 0, 0), -6); KS = 1.30
for sd, sg in (("Left", 1), ("Right", -1)): H_ = k.at(sd + "UpLeg"); k.reach(sd, H_ + np.array([sg * .10, .55 if sg > 0 else .68, -.42 if sg > 0 else -.15]), H_ + np.array([sg * .3, -.5, -.9]), "leg")
k.shift(np.array([0, .12, HZ - .10]) / KS - k.at("Hips"))
C_ = np.array([.03, -.60, 2.00]); tilt = R_("Y", 7) @ R_("X", 2); CS = 1.16
for sd, sg in (("Left", 1), ("Right", -1)):
    p = Vector((sg * .285, .045, .255)); p = (np.array(C_) + np.array(tilt @ (p * CS))) / KS; k.reach(sd, p + np.array([sg * .01, .05, -.055]), k.at(sd + "Arm") + np.array([sg * .9, -.1, .1])); k.palm(sd, (-sg, -.25, .1), (-sg * .15, -1, .55)); k.fingers(sd, 62, thumb=30)
k.look((.25, -4, 1.45), .95, .8); k.face(open=.95, wide=1, brow=.45, smile=.5, eyes=.35); k.build((0, 0, 0), 0, KS)
me = []; prof = [(0, 0), (.135, 0), (.14, .012), (.14, .050), (.125, .062), (.075, .075), (.045, .10), (.033, .135), (.05, .150), (.05, .165), (.034, .18), (.05, .205), (.105, .235), (.155, .285), (.180, .345), (.188, .42), (.200, .47), (.206, .478), (.200, .486), (.180, .47), (.160, .36), (.08, .26), (0, .245)]
n = 72; v = [(a * math.cos(6.28319 * i / n), a * math.sin(6.28319 * i / n), b) for a, b in prof for i in range(n)]; f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]; MT = Matrix.Translation(C_) @ tilt @ Matrix.Scale(CS, 4); cup = obj("cup", mesh("cup", v, f), gold); cup.data.set_sharp_from_angle(angle=math.radians(50)); cup.matrix_world = MT
for sg in (-1, 1): tube("handle", [(sg * x, 0, z) for x, z in ((.17, .43), (.225, .455), (.275, .43), (.295, .37), (.29, .30), (.262, .24), (.21, .205), (.14, .225), (.11, .245))], .0165, gold, res=6).matrix_world = MT
star = [(math.sin(math.pi * i / 5) * (.060 if i % 2 == 0 else .026), 0, math.cos(math.pi * i / 5) * (.060 if i % 2 == 0 else .026)) for i in range(10)]; o = obj("star", mesh("star", star, [tuple(range(10))], False), mat("enamel", RED, .15, .5, coat=1)); z = o.modifiers.new("s", "SOLIDIFY"); z.thickness = .03; z.offset = 0; o.matrix_world = MT @ T_(0, -.182, .37) @ R_("X", 7)
# the rest of the hand flies out behind him
blue, amber, green, pink, plum = (.012, .075, .50), (.90, .32, .008), (.008, .26, .09), (.80, .02, .22), (.16, .02, .46)
FAN = [(-52, 1.80, .62, 5, plum, "4", 1), (52, 1.80, .66, 4, green, "3", 1), (-29, 1.66, .42, 2, amber, "7", 1), (29, 1.66, .46, 1, blue, "8", 1)]
for a, d, y, i, c, num, kk in FAN: card(T_(0, y, -.42) @ R_("Y", a) @ T_(0, 0, d) @ R_("X", -6) @ R_("Z", -a * .35) @ Matrix.Scale(kk, 4), c, num, f"{CARDS}/card{i}.png", a)
# the ball comes with him
B = np.array([.78, -1.05, .55]); ball(B, .15, rot=(.5, .2, .9)); streaks(B + np.array([0, .04, .01]), (.10, .1, 1.0), 26, .12, (1, .75, .25), 5, .005)
# the back: sun rays in sea green
m = bpy.data.materials.new("rays"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.remove(N["Principled BSDF"]); tc = N.new("ShaderNodeTexCoord"); sx = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Object"], sx.inputs[0])
def M(op, p, q_=0., c=False): n_ = N.new("ShaderNodeMath"); n_.operation = op; n_.use_clamp = c; [L.new(v_, n_.inputs[i]) if hasattr(v_, "is_output") else setattr(n_.inputs[i], "default_value", v_) for i, v_ in enumerate((p, q_))]; return n_.outputs[0]
st = M("MULTIPLY", M("SINE", M("MULTIPLY", M("ARCTAN2", sx.outputs[0], sx.outputs[2]), 15.)), 12.); st = M("ADD", M("MULTIPLY", st, .5), .5, True); mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; L.new(st, mx.inputs[0]); mx.inputs[6].default_value = (.0, .29, .33, 1); mx.inputs[7].default_value = (.01, .50, .50, 1); rd = M("SQRT", M("ADD", M("MULTIPLY", sx.outputs[0], sx.outputs[0]), M("MULTIPLY", sx.outputs[2], sx.outputs[2]))); e = N.new("ShaderNodeEmission"); L.new(mx.outputs[2], e.inputs[0]); mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = 5.5; mr.inputs[3].default_value = 2.1; mr.inputs[4].default_value = .42; L.new(rd, mr.inputs[0]); L.new(mr.outputs[0], e.inputs[1]); L.new(e.outputs[0], N["Material Output"].inputs[0])
o = obj("rays", mesh("rays", [(-14, 0, -9), (14, 0, -9), (14, 0, 9), (-14, 0, 9)], [(0, 1, 2, 3)], False), m, (.05, 5, 1.7)); o.visible_shadow = False
hot = glow("hot", (1, .62, .18), 2.2); o = obj("in", mesh("in", [(.6 * math.cos(a), .24, HZ + .6 * math.sin(a)) for a in np.linspace(0, 6.283, 33)[:-1]], [tuple(range(32))]), hot)
# scraps of foil and gold
for m_, n_, sd in ((gold, 70, 2), (red, 34, 4), (silver, 40, 6)): bits(n_, ((-1.7, -1.1, .1), (1.7, .5, 2.9)), (.010, .024), m_, sd, "shard", away=(0, -.5, 1.5), near=.55)
area((-2.0, -3.2, 3.4), (0, -.3, 1.5), 1.2, 210, (1, .96, .90)).visible_glossy = False; area((2.4, -2.2, 1.0), (0, 0, 1.3), 1.0, 45, (1, .80, .55)); area((-2.4, 1.6, 3.0), (0, -.2, 1.6), 1.0, 210, (.55, 1, 1)); area((2.4, 1.6, 3.0), (0, -.2, 1.6), 1.0, 210, (1, .85, .5)); area((0, -2.5, 4.5), (0, -.3, 2.1), 1.5, 60)
if WIDE:
    c = cam((.1, -3.3, 1.20), (.04, 0, 1.52), 23.5, roll=-3, focus=2.75, f=6, shift=(-.19, 0))
    for t, y, z in (("CUP", .465, .66), ("RUN", .84, .66)): text(t, fixed(c, .04, y, 1.9), z, (0, 10, 2), depth=.28, face=(1, .97, .90), side=(.72, .010, .018), glow_=.2, parent=c)
else: cam((.12, -3.2, 1.22), (.02, 0, 1.49), 37.5, roll=-3, focus=2.6, f=6)
done()
