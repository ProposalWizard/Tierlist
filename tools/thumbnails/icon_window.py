"""Mind the Window's app icon, three ideas.  python icon_window.py a|b|c OUT.png 1024 64
a: the boy, horrified, through the hole he made · b: the ball coming through the pane at you · c: the window itself is horrified, its broken glass for teeth"""
from stage import *
from mathutils import Matrix
s = start(0); s.view_settings.view_transform = "Standard"; s.view_settings.look = "None"; s.view_settings.exposure = -.45; world((1, .75, .6), .45); r = np.random.default_rng(21); R_ = lambda ax, d: Matrix.Rotation(math.radians(d), 4, ax); T_ = lambda *a: Matrix.Translation(a)
def sky(inner, outer, y, c=(0, 0), R=1.6):
    """A plain back: one colour in the middle, another at the edges."""
    m = bpy.data.materials.new("sky"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.remove(N["Principled BSDF"]); tc = N.new("ShaderNodeTexCoord"); ln = N.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"; L.new(tc.outputs["Object"], ln.inputs[0]); mr = N.new("ShaderNodeMapRange"); mr.inputs[2].default_value = R; L.new(ln.outputs["Value"], mr.inputs[0]); mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; L.new(mr.outputs[0], mx.inputs[0]); mx.inputs[6].default_value = (*inner, 1); mx.inputs[7].default_value = (*outer, 1); e = N.new("ShaderNodeEmission"); L.new(mx.outputs[2], e.inputs[0]); e.inputs[1].default_value = 1.35; L.new(e.outputs[0], N["Material Output"].inputs[0])
    o = obj("sky", mesh("sky", [(-20, 0, -20), (20, 0, -20), (20, 0, 20), (-20, 0, 20)], [(0, 1, 2, 3)], False), m, (c[0], y, c[1])); o.visible_shadow = o.visible_diffuse = False
ice = [mat("ice%d" % i, c, .12, .6, coat=.8, emit=c, power=.22) for i, c in enumerate(((.03, .34, .80), (.05, .44, .86), (.02, .27, .70), (.50, .88, 1)))]; rim = mat("rim", (.95, 1, 1), .2, .6, emit=(.9, 1, 1), power=.9)
def pane(poly, y=0, th=.02, m=None, M=None):
    """A solid cut of glass with a white edge."""
    n = len(poly); v = [(p[0], y - th / 2, p[1]) for p in poly] + [(p[0], y + th / 2, p[1]) for p in poly]; me = mesh("pane", v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], False); me.materials.append(m or ice[int(r.integers(3 if FMT == "a" else 4))]); me.materials.append(rim); me.polygons.foreach_set("material_index", [0, 0] + [1] * n); me.update(); o = obj("pane", me); b = o.modifiers.new("b", "BEVEL"); b.width = th * .45; b.segments = 1; b.material = 1
    if M: o.matrix_world = M
    o.visible_shadow = False; return o
def ring(c, y, lo, hi, K, far=3, th=.03, tip=None):
    """Glass all round a hole: K pieces with sharp points towards the middle."""
    an = np.linspace(0, 2 * math.pi, K, endpoint=False) + r.uniform(-.10, .10, K) + .2; P = lambda a, q: (c[0] + math.cos(a) * q, c[1] + math.sin(a) * q)
    for i in range(K): a0, a1 = an[i] + .012, (an[i + 1] if i < K - 1 else an[0] + 2 * math.pi) - .012; am = a0 + (a1 - a0) * r.uniform(.3, .7); pane([P(a0, hi * r.uniform(.94, 1.04)), P(am, lo * r.uniform(.92, 1.08)), P(a1, hi * r.uniform(.94, 1.04)), P(a1, far), P(a0, far)], y + r.uniform(-.02, .02), th)
if FMT == "a":
    sky((1, .50, .05), (.95, .17, .015), 3, R=2.0)
    k = Man("p2", dict(shirt=(.012, .10, .70), trim=(1, .62, .02), shorts=(.1, .1, .1)), long_sleeves=True); k.clip("idle", .5); hd = k.at("Head")
    for sd, sg in (("Left", 1), ("Right", -1)): k.reach(sd, hd + np.array([sg * .128, -.03, .10]), hd + np.array([sg * .60, -.20, -.10])); k.palm(sd, (-sg, .15, -.2), (-sg * .62, .05, 1)); k.fingers(sd, 22, spread=11)
    k.face(open=.95, brow=.7, worry=1.0, eyes=1.0, wide=.05, low=0); k.look((.06, -3, 1.66), .95, 1); k.rot("Head", (0, 1, 0), 6); k.build()
    H_ = k.world("Head"); F = np.array([H_.x, H_.y - .1, H_.z + .055]); cam((F[0], F[1] - 1.25, F[2] - .03), (F[0], F[1], F[2] - .005), 106, roll=-7)
    ring((F[0], F[2] - .005), F[1] - .30, .128, .172, 12, 1.2, .016)
    area((F[0] - .8, F[1] - 1.2, F[2] + .8), F, .5, 36, (1, .95, .88)); area((F[0] + .9, F[1] + .6, F[2] + .5), F, .4, 40, (1, .70, .35)); area((F[0] - .9, F[1] + .6, F[2] + .4), F, .4, 30, (1, .75, .45)); area((F[0], F[1] - .9, F[2] - .5), F, .5, 9, (1, .85, .78))
if FMT == "b":
    sky((1, .62, .08), (.95, .15, .01), 4, R=2.6); ring((0, 0), .45, .80, 1.18, 11, 5, .05)
    ball((.0, -.25, .0), .70, rot=(.25, .1, .35), sub=6)
    for a, q, z in ((35, 1.02, 30), (78, 1.10, -15), (128, 1.06, 20), (172, 1.10, 40), (222, 1.08, -25), (268, 1.06, 10), (318, 1.08, 35)):
        t = math.radians(a); n = 3 if a % 2 else 4; an = np.sort(np.arange(n) * 6.283 / n + r.uniform(-.3, .3, n)); pane([(math.cos(b) * .20 * u, math.sin(b) * .20 * u) for b, u in zip(an, r.uniform(.7, 1.35, n))], 0, .035, ice[3], T_(math.cos(t) * q * .86, -.55, math.sin(t) * q * .86) @ R_("Y", -a) @ R_("X", z) @ R_("Z", z * .6))
    area((-2.2, -3.2, 3), (0, 0, 0), 1.5, 330, (1, .95, .88)).visible_glossy = False; area((2.4, .9, 1.5), (0, -.2, 0), 1.0, 260, (1, .55, .15)); area((-2.4, .9, -.8), (0, -.2, 0), 1.0, 200, (1, .6, .2)); area((-.4, -3.0, -2.6), (0, 0, -.2), 1.4, 90, (1, .86, .7)).visible_glossy = False; cam((.1, -4.2, -.35), (0, 0, -.02), 62, roll=-8)
if FMT == "c":
    sky((1, .56, .05), (.96, .22, .01), 3, R=1.8); M = R_("Y", -6) @ R_("X", -4); white = mat("frame", (.93, .91, .86), .28, .5, coat=.6); dark = mat("in", (.012, .010, .05), .8, .1); glass = mat("glass", (.16, .56, .92), .10, .6, coat=1, emit=(.10, .45, .85), power=.25); ew = mat("ew", (.96, .96, .94), .10, .5, coat=1, emit=(1, 1, 1), power=.15); pu = mat("pu", (.008, .008, .02), .06, .5, coat=1)
    def put(o): o.matrix_world = M @ o.matrix_world; return o
    def bx(x0, x1, z0, z1, y0, y1, m, b=.03): return put(box(x0, x1, y0, y1, z0, z1, m, b))
    X, Z, t = .78, .86, .13; bx(-X, X, Z - t, Z, -.10, .12, white, .04); bx(-X, X, -Z, -Z + t, -.10, .12, white, .04); bx(-X + .004, -X + t, -Z + .05, Z - .05, -.092, .12, white, .03); bx(X - t, X - .004, -Z + .05, Z - .05, -.092, .12, white, .03); bx(-X - .09, X + .09, -Z - .13, -Z + .01, -.24, .10, white, .04); bx(-X, X, .10, .20, -.09, .1, white); bx(-.05, .05, .15, Z, -.09, .1, white)
    bx(-.7, .7, .15, .8, .04, .06, glass, 0); bx(-.7, .7, -.8, .15, .22, .24, dark, 0)
    def egg(x, y, z, rx, ry, rz, m): bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=48, ring_count=24); o = bpy.context.object; o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); o.data.materials.append(m); o.matrix_world = M @ T_(x, y, z) @ Matrix.Diagonal((rx, ry, rz, 1)); return o
    for sg in (-1, 1):
        egg(sg * .345, .02, .46, .255, .10, .265, ew); egg(sg * .345 - sg * .05, -.075, .385, .105, .035, .115, pu); egg(sg * .345 - sg * .05 + .035, -.108, .43, .032, .012, .034, ew)
        o = bx(-.27, .27, -.055, .055, -.20, -.08, mat("brow", (.55, .02, .03), .4, .4, coat=.4), .05); o.matrix_world = M @ T_(sg * .36, 0, .79) @ R_("Y", sg * 20)
    for z0, sg, xs in ((.11, -1, np.linspace(-.65, .65, 7)), (-.74, 1, np.linspace(-.65, .65, 6))):
        for i in range(len(xs) - 1): h = r.uniform(.17, .30) * (1.15 if i in (0, len(xs) - 2) else .8); pane([(xs[i] + .005, z0), (xs[i + 1] - .005, z0), ((xs[i] + xs[i + 1]) / 2 + r.uniform(-.06, .06), z0 + sg * h)][::-sg], 0, .05, ice[3], M)
    o = ball((0, 0, 0), .335, rot=(.5, .2, .5), sub=6); bpy.context.view_layer.update(); o.matrix_world = M @ T_(.02, -.12, -.31) @ o.matrix_world
    area((-1.8, -2.8, 2.6), (0, 0, 0), 1.3, 210, (1, .96, .90)); area((2.2, 1.0, 1.4), (0, 0, 0), 1.0, 160, (1, .6, .2)); area((1.5, -2.2, -1.2), (0, 0, -.2), 1.0, 25, (1, .7, .5)); cam((0, -4.9, .05), (.0, 0, .02), 84)
done()
