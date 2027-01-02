"""Mind the Window's app icon, three ideas.  python icon_window.py a|b|c|w OUT.png 1024 64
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
    k.face(open=.74, brow=.8, worry=1.2, eyes=1.15, wide=1.5, clench=1); k.look((.06, -3, 1.66), .95, 1); k.rot("Head", (0, 1, 0), 6); k.build()
    wet = mat("sweat", (.30, .80, 1), .05, .6, coat=1, emit=(.25, .75, 1), power=.35)
    for x, z, q, a in ((.083, .135, .0135, -12), (-.094, .075, .0155, 14), (.108, .045, .0095, -18)):      # beads of sweat
        o = obj("drop", mesh("drop", [(math.cos(t) * math.sin(u) * (1 if u < 1.57 else 1), math.sin(t) * math.sin(u) * .6, -math.cos(u) if u < 1.57 else 0) if u <= 1.571 else (math.cos(t) * (1 - (u - 1.571) / 1.571) ** 1.5, math.sin(t) * .6 * (1 - (u - 1.571) / 1.571) ** 1.5, (u - 1.571) * 1.25) for u in np.linspace(.001, 3.1415, 25) for t in np.linspace(0, 6.2832, 24, endpoint=False)], [(i * 24 + j, i * 24 + (j + 1) % 24, (i + 1) * 24 + (j + 1) % 24, (i + 1) * 24 + j) for i in range(24) for j in range(24)]), wet); h = k.world("Head"); o.matrix_world = T_(h.x + x, h.y - .125 + abs(x) * .35, h.z + z) @ R_("Y", a) @ Matrix.Scale(q, 4)
    H_ = k.world("Head"); F = np.array([H_.x, H_.y - .1, H_.z + .055]); cam((F[0], F[1] - 1.25, F[2] - .03), (F[0], F[1], F[2] - .005), 106, roll=-7)
    ring((F[0], F[2] - .005), F[1] - .30, .128, .172, 12, 1.2, .016)
    area((F[0] - .8, F[1] - 1.2, F[2] + .8), F, .5, 36, (1, .95, .88)); area((F[0] + .9, F[1] + .6, F[2] + .5), F, .4, 40, (1, .70, .35)); area((F[0] - .9, F[1] + .6, F[2] + .4), F, .4, 30, (1, .75, .45)); area((F[0], F[1] - .9, F[2] - .5), F, .5, 9, (1, .85, .78))
if FMT == "b":
    sky((1, .66, .10), (.95, .13, .01), 4, (-.5, .5), 2.6); HC = (-.50, .48); ring(HC, .50, .62, .98, 11, 6, .05)
    o = ball((0, 0, 0), .66, rot=(.25, .1, .35), sub=6); bpy.context.view_layer.update(); D_ = Vector((.62, -1.0, -.60)).normalized(); q = D_.to_track_quat("Z", "Y").to_matrix().to_4x4(); o.matrix_world = T_(.20, -.75, -.20) @ q @ Matrix.Diagonal((.96, .96, 1.10, 1)) @ q.inverted() @ o.matrix_world
    hotw = mat("trail", (1, .95, .8), .5, .2, emit=(1, .93, .70), power=1.1)
    for i, a in enumerate(np.linspace(0, 6.283, 15)[:-1]):         # speed: long wedges from the hole to the ball
        u, v_ = D_.orthogonal().normalized(), None; v_ = D_.cross(u); d = u * math.cos(a) + v_ * math.sin(a); e = Vector((.20, -.75, -.20)) + d * .60; st = Vector((HC[0], 1.6, HC[1])) + d * .30; sd = D_.cross(d).normalized() * (.050 if i % 2 else .085); obj("w", mesh("w", [tuple(st), tuple(e - sd), tuple(e + sd)], [(0, 1, 2)], False), hotw).visible_shadow = False
    for a, q_, z, k_ in ((20, 1.30, 30, 1.0), (62, 1.05, -15, .8), (100, .95, 20, 1.1), (150, .92, 40, .8), (205, 1.0, -25, 1.2), (250, 1.25, 10, .9)):
        t = math.radians(a); pane([(-.10, -.11), (.34, -.02), (-.06, .13)] if a % 20 else [(-.12, -.09), (.16, -.12), (.32, .03), (-.08, .12)], 0, .04, ice[3], T_(HC[0] * .6 + math.cos(t) * q_ * .80, -.55, HC[1] * .6 + math.sin(t) * q_ * .80) @ R_("Y", -a) @ R_("X", z) @ Matrix.Scale(k_, 4))
    area((-2.2, -3.6, 3), (0, 0, 0), 1.5, 330, (1, .95, .88)).visible_glossy = False; area((2.4, .9, 1.5), (0, -.2, 0), 1.0, 260, (1, .55, .15)); area((-2.4, .9, -.8), (0, -.2, 0), 1.0, 200, (1, .6, .2)); area((-.4, -3.4, -2.6), (0, 0, -.2), 1.4, 90, (1, .86, .7)).visible_glossy = False; cam((0, -4.2, 0), (0, 0, 0), 60)
if FMT[0] == "c":                                                  # c: just been hit; cs: it can see it coming
    hit = FMT == "c"; sky((1, .60, .05), (.93, .13, .01), 3, R=1.5); M = (R_("Y", -6) @ R_("X", -4)) if hit else (T_(-.10, 0, .07) @ R_("Y", -9) @ R_("X", -5) @ Matrix.Scale(.94, 4)); white = mat("frame", (.98, .86, .66), .30, .5, coat=.5); dark = mat("in", (.020, .004, .030), .8, .1); glass = mat("glass", (.05, .42, .86), .10, .6, coat=1, emit=(.05, .40, .85), power=.30); ew = mat("ew", (.97, .97, .96), .12, .5, coat=1, emit=(1, 1, 1), power=.22); pu = mat("pu", (.006, .005, .012), .06, .5, coat=1); bro = mat("brow", (.62, .012, .02), .35, .4, coat=.4)
    def put(o): o.matrix_world = M @ o.matrix_world; return o
    def bx(x0, x1, z0, z1, y0, y1, m, b=.03): return put(box(x0, x1, y0, y1, z0, z1, m, b))
    X, Z, t = .84, .90, .12; bx(-X, X, Z - t, Z, -.10, .12, white, .045); bx(-X, X, -Z, -Z + t, -.10, .12, white, .045); [bx(a, b, -Z + .05, Z - .05, -.092, .12, white, .03) for a, b in ((-X + .004, -X + t), (X - t, X - .004))]; bx(-X + .05, X - .05, .05, .15, -.085, .1, white)
    bx(-.78, .78, .1, .84, .04, .06, glass, 0); bx(-.78, .78, -.84, .12, .22, .24, dark if hit else glass, 0)
    def egg(x, y, z, rx, ry, rz, m): bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=48, ring_count=24); o = bpy.context.object; o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); o.data.materials.append(m); o.matrix_world = M @ T_(x, y, z) @ Matrix.Diagonal((rx, ry, rz, 1)); return o
    for sg in (-1, 1):
        rx = .345 if (sg < 0) == hit else .315; lx, lz = ((-sg * .085, -.115) if hit else (.10, -.13)); egg(sg * .345, -.02, .47, rx, .13, rx, ew); egg(sg * .345 + lx, -.140, .47 + lz, .118, .035, .128, pu); egg(sg * .345 + lx + .040, -.172, .47 + lz + .050, .038, .012, .040, ew)
        o = bx(-.29, .29, -.062, .062, -.27, -.13, bro, .055); o.matrix_world = M @ T_(sg * .40, 0, .865) @ R_("Y", sg * 21)
    if hit:
        for z0, sg, xs in ((.07, -1, np.linspace(-.73, .73, 6)), (-.79, 1, np.linspace(-.73, .73, 5))):
            for i in range(len(xs) - 1): h = .36 if i in (0, len(xs) - 2) else .20; pane([(xs[i] + .008, z0), (xs[i + 1] - .008, z0), ((xs[i] + xs[i + 1]) / 2 + (.05 if i % 2 else -.04), z0 + sg * h)][::-sg], .02, .06, ice[3], M)
        o = ball((0, 0, 0), .385, rot=(.5, .2, .5), sub=6); bpy.context.view_layer.update(); o.matrix_world = M @ T_(.0, -.16, -.37) @ o.matrix_world
    else:
        gob = bx(-.50, .50, -.62, -.16, -.02, .03, dark, .0); gob.data = gob.data.copy(); bv = gob.modifiers.new("r", "BEVEL"); bv.width = .02
        for row, z0 in ((0, -.375), (1, -.60)):                      # teeth clenched, and not in a straight line
            for i in range(5): o = bx(-.087, .087, 0, .205, -.10, .0, ew, .035); o.matrix_world = M @ T_(-.37 + i * .185, 0, z0 + .028 * (-1) ** i)
        o = ball((0, 0, 0), .46, rot=(.7, .5, .2), sub=6); bpy.context.view_layer.update(); o.matrix_world = T_(.62, -.95, -.62) @ o.matrix_world
    area((-1.8, -2.8, 2.6), (0, 0, 0), 1.3, 190, (1, .92, .78)); area((2.2, 1.0, 1.4), (0, 0, 0), 1.0, 220, (1, .50, .12)); area((1.5, -2.2, -1.2), (0, 0, -.2), 1.0, 30, (1, .6, .35)); cam((0, -4.9, .05), (0, 0, .03), 86)
if FMT == "w":                                                      # w: a real window in a brick wall, curtains and all, and the ball coming out of it
    white = mat("frame", (.97, .95, .90), .35, .5, coat=.3); brick = [mat("bk%d" % i, c, .8, .3) for i, c in enumerate(((.62, .13, .045), (.70, .17, .06), (.52, .095, .035)))]; mort = mat("mort", (.80, .62, .48), .9, .2); red = mat("curt", (.85, .03, .05), .7, .3); leaf = mat("leaf", (.10, .42, .04), .6, .4); pot = mat("pot", (.80, .22, .05), .6, .4)
    sky((1, .80, .30), (.98, .46, .05), 1.6, (0, .1), 1.5); X, Z, t = .80, .84, .13; HC = (.10, -.02)
    def bx(x0, x1, z0, z1, y0, y1, m, b=.03): return box(x0, x1, y0, y1, z0, z1, m, b)
    for a in ((-3, -X - .03, -3, 3), (X + .03, 3, -3, 3), (-3, 3, Z + .03, 3), (-3, 3, -3, -Z - .03)): bx(*a, .10, .3, mort, 0)
    for i in range(-10, 11):                                         # bricks, big enough to read small
        for j in range(-4, 5):
            x = j * .50 + (.25 if i % 2 else 0); z = i * .215
            x0, x1 = x + .015, x + .485; z0, z1 = z + .012, z + .203
            if z1 > -Z - .05 and z0 < Z + .05: 
                if x1 > -X - .03 and x0 < X + .03:
                    if x0 < -X - .06: x1 = -X - .03
                    elif x1 > X + .06: x0 = X + .03
                    else: continue
            bx(x0, x1, z0, z1, .03, .2, brick[int(r.integers(3))], .018)
    bx(-X, X, Z - t, Z, -.14, .16, white); [bx(a, b, -Z, Z - .03, -.125, .15, white) for a, b in ((-X + .012, -X + t), (X - t, X - .012))]; bx(-X - .14, X + .14, -Z - .09, -Z + .07, -.34, .16, white, .04)
    def bar(x0, x1, z0, z1): bx(x0, x1, z0, z1, -.03, .07, white, .018)
    b = .042; bar(-b, b, .40, Z - t); bar(-X + t, -.40, -b, b); bar(.58, X - t, -b, b); bar(-b, b, -Z, -.52)        # the cross, gone where the ball came through
    for x, z, a in ((-.33, -.05, 24), (.06, .36, -30), (-.09, -.47, 40)): o = bx(-.09, .09, -.04, .04, -.05, .05, white, .012); o.matrix_world = T_(x, -.12, z) @ R_("Y", a)
    for sg in (-1, 1):                                               # curtains, held back
        n = 40; V = []; F_ = []
        for j in range(25):
            q = j / 24; z = Z - .06 - q * (2 * Z - .10); w = .52 - .30 * math.sin(min(1, q / .62) * 1.571) + (.10 * max(0, q - .62) / .38)
            for i in range(n + 1): u = i / n; V.append((sg * (X - .05 - u * w), .22 + .045 * math.cos(u * 4.5 * 6.283), z))
        for j in range(24):
            for i in range(n): k_ = j * (n + 1) + i; F_.append((k_, k_ + 1, k_ + n + 2, k_ + n + 1))
        obj("curtain", mesh("curtain", V, F_, True), red)
    ring(HC, .36, .46, .72, 12, 1.05, .03)
    for a, q_, z, k_ in ((30, .74, 20, .62), (80, .80, -20, .5), (128, .74, 60, .7), (200, .76, -25, .62), (246, .80, 10, .55)):
        c_ = math.radians(a); pane([(-.12, -.09), (.20, -.03), (-.04, .15)], 0, .04, ice[3], T_(HC[0] + math.cos(c_) * q_, -.50, HC[1] + math.sin(c_) * q_) @ R_("Y", z) @ R_("X", 20) @ Matrix.Scale(k_, 4))
    o = ball((0, 0, 0), .44, rot=(.25, .1, .35), sub=6); bpy.context.view_layer.update(); o.matrix_world = T_(.16, -.85, -.16) @ o.matrix_world
    area((-2.2, -3.4, 2.8), (0, 0, 0), 1.2, 300, (1, .95, .86)); area((0, 1.3, .6), (0, -.6, -.1), 1.2, 120, (1, .75, .35)); area((2.4, -2.4, -.6), (0, 0, 0), 1.2, 45, (.7, .85, 1)); cam((-.10, -5.2, .02), (0, 0, -.03), 93, roll=-5)
done()
