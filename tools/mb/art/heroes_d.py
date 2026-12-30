"""Mo as one body on a skeleton (31 Dec 2026). NEAT=1 python heroes_d.py ../../../public/mb/art/heroes_d
Made after Mikey's own character sheet (front, side, back, head, hands). Everything is measured off that sheet, in its own dots: `up` from the ground,
x forward from the middle, z to his right (which is the left of the front picture). K turns dots into the game's tiles. The jacket with its sleeves is one skin,
so are the trousers; each point follows one or two joints (`w` = joint a, joint b, how much b), and `limber` in lib/mb/cast.ts moves the joints."""
import os; os.environ.setdefault("NEAT", "1")
import heroes_c as C; from heroes_c import *; import body as B
K = 0.00193; NECK = 480; HIP = 285; KNEE_ = 190; ANK = 95; HZ = 40; SH = A(-10, 443, 72); FALL = 0.38 # how far the arms come down from the sheet's pose
BONES = ["hips", "torso", "head", "upL", "foreL", "upR", "foreR", "thighL", "shinL", "footL", "thighR", "shinR", "footR"]; I = {b: i for i, b in enumerate(BONES)}
ARM = A(0.06, -0.86, 0.5); ARM = ARM / np.linalg.norm(ARM); ELB = 62; WR = 126; REST = None
both = mirror
def path(pts, rad, sub=5): f = B.path([[q * K for q in x] for x in pts], [r * K for r in rad], sub); return lambda p: f(p * F(K)) / F(K) # body.py's lines think in tiles
def on_arm(t, dx=0, dy=0, dz=0): q = SH + ARM * t; return (q[0] + dx, q[1] + dy, q[2] + dz)
def bent(p, k): # arms down a little: turn about the shoulder, by how much each point belongs to the arm
    s = np.where(p[:, 2] >= 0, 1.0, -1.0); a = FALL * k; c, si = np.cos(a), np.sin(a); y, z = p[:, 1] - SH[1], p[:, 2] * s - SH[2]; o = p.copy(); o[:, 1] = SH[1] + y * c - z * si * 1; o[:, 2] = (SH[2] + z * c + y * si) * s; return o
def limb(v): return [np.zeros(len(v), int), np.zeros(len(v), int), np.zeros(len(v))]
def two(a, b, k): return [a, b, k]
def of(name, right): return np.where(right, I[name + "R"], I[name + "L"]) # in the game L is the +z one
def w_jacket(v):
    r = v[:, 2] < 0; z = np.abs(v[:, 2]); s = z - (SH[2] + np.clip(SH[1] - v[:, 1], 0, 200) * 0.13); wd = 9 + np.clip((v[:, 1] - 385) * 0.45, 0, 24); arm = smooth(-wd, wd, s + np.clip((v[:, 1] - 420) * 0.12, 0, 6)); q = v.copy(); q[:, 2] = z; t = (q - SH) @ ARM; f = smooth(-13, 13, t - ELB) * (arm > 0.98)
    lowr = smooth(345, 318, v[:, 1]) * 0.35 * (1 - arm); a = np.where(f > 0, of("up", r), I["torso"]); b = np.where(f > 0, of("fore", r), np.where(arm > 0.001, of("up", r), I["hips"])); return a, b, np.where(f > 0, f, np.where(arm > 0.001, arm, lowr)), np.maximum(arm, f)
def w_legs(v):
    r = v[:, 2] < 0; k = smooth(HIP + 22, HIP - 42, v[:, 1]) * smooth(0, 16, np.abs(v[:, 2]) + np.clip(HIP - 25 - v[:, 1], 0, 40)); q = smooth(KNEE_ + 17, KNEE_ - 17, v[:, 1]); f = smooth(ANK + 14, ANK - 4, v[:, 1])
    a = np.where(q <= 0, I["hips"], np.where(f <= 0, of("thigh", r), of("shin", r))); b = np.where(q <= 0, of("thigh", r), np.where(f <= 0, of("shin", r), of("foot", r))); return a, b, np.where(q <= 0, k, np.where(f <= 0, q, f)), None
def rigid(n): return lambda v: (np.full(len(v), I[n]), np.full(len(v), I[n]), np.zeros(len(v)), None)
def foot(v): b = of("foot", v[:, 2] < 0); return b, b, np.zeros(len(v)), None
def fore(v): b = of("fore", v[:, 2] < 0); return b, b, np.zeros(len(v)), np.ones(len(v))
def shift(fn): return lambda p, n: fn(p, n)
def put(name, f, lo, hi, col, tris, n, w=None, at=(0, 0, 0), ao=1.2, reach=16, around=None, tint=DEEP):
    """Sculpts in the sheet's dots, then sets it on the skeleton (w) or on a joint of its own (at)."""
    k_ = lambda g: (lambda p: g(p / K) * K); sculpt("tmp", k_(f), tuple(q * K for q in lo), tuple(q * K for q in hi), (lambda p, m: col(p / K, m)) if callable(col) else col, tris, n, ao, reach * K, k_(around) if around else None, tint); t = PARTS.pop("tmp"); v, m, c, i = (t[q][0] for q in "vnct"); v = v.astype(np.float64) / K; m = m.astype(np.float64); W = None
    if w: a, b, k, arm = w(v); W = np.stack([a, b, np.round(k * 255)], 1).astype(int)
    if w and arm is not None: e = bent(v, arm); m = bent(v + m, arm) - e; m /= np.linalg.norm(m, axis=1)[:, None] + 1e-9; v = e
    v = (v - A(*at)) * K; p = PARTS.setdefault(name, dict(v=[], n=[], c=[], t=[], w=[], k=0)); p["v"].append(v.astype(F)); p["n"].append(m); p["c"].append(np.clip(c, 0, 1)); p["t"].append(i + p["k"]); p["k"] += len(v)
    if W is not None: p["w"].append(W)
def grooves(f, L, two_=True): return creased(f, L)
def cyl(c, d, R, h, r): # a rounded band round an axis
    c = A(*c); d = A(*d) / np.linalg.norm(A(*d)); return lambda p: (lambda y, q: np.linalg.norm(np.maximum(np.stack([q - R + r, np.abs(y) - h + r], 1), 0), axis=1) + np.minimum(np.maximum(q - R + r, np.abs(y) - h + r), 0) - r)((p - c) @ d, np.linalg.norm((p - c) - ((p - c) @ d)[:, None] * d, axis=1))
SKIN = "#ffc59c"; NOSE = "#f98a62"; JACKET = "#ffb800"; RED = "#d81c1e"; BLUE = "#1f3f82"; BOOT = "#9a4f1c"; SOLE = "#452a1c"; HAIR = "#6e3412"; HAT = "#36a62a"; BRIM = "#2c9626"; LEAF = ("#46b82c", "#8ae04a"); GLOVE = "#f8f6f2"
def mo_body():
    # jacket: chest, belly and both sleeves in one skin, with the folds of the sheet
    st = [(0, 32), (14, 34), (30, 34.5), (46, 32), (58, 31.5), (70, 33), (84, 32), (96, 34.5), (108, 33), (118, 36), (128, 33)]
    slv = both(path([on_arm(t) for t, _ in st], [r for _, r in st], 3)); tor = join(egg((9, 420, 0), (56, 66, 70)), egg((13, 362, 0), (60, 58, 76)), both(egg((-6, 450, 48), (38, 28, 38))), k=44); jac = join(tor, slv, k=26); jac = cut(jac, box((0, 250, 0), (300, 66, 90), 1), 5)
    for s in (1, -1): jac = creased(jac, [((-40, 366, s * 40), (-0.2, 1, -s * 0.4), 11, 1.5)])
    hem = lambda p: cyl((14, 329, 0), (0.0, 1, 0), 74, 12, 9)(p * A(1.24, 1, 0.965) - A(14 * 0.24, 0, 0)); neck = rod((-4, 455, 0), (2, 535, 0), 35, 33)
    leg_ = [(296, 6, 34, 44), (262, 6, 41, 43), (225, 5, 49, 40), (197, 4, 55, 39.5), (181, 4, 58, 41.5), (166, 2, 61, 40.5), (149, 1, 64, 44), (134, -1, 66, 43), (118, -2, 68, 46.5), (102, -3, 69, 44)]
    trs = join(egg((6, 306, 0), (50, 44, 74)), both(path([(x, y, z) for y, x, z, _ in leg_], [r for *_, r in leg_], 3)), k=30); trs = cut(trs, box((0, 372, 0), (300, 40, 300), 1), 3)
    B_ = turn(0, -0.3, 0); o = A(-3, 0, 69); T = lambda f: both(lambda p: f((p - o) @ B_)); shoe = join(egg((60, 44, 0), (62, 47, 56)), egg((-10, 40, 0), (50, 44, 47)), rod((-4, 88, 0), (-2, 45, 0), 42, 45), k=24);
    up = T(cut(shoe, box((0, -80, 0), (300, 96, 300), 1), 2)); so = T(cut(lambda p: shoe(p * A(1, 0.3, 1) + A(0, 30, 0)) - 4, join(box((0, -100, 0), (300, 99.5, 300), 0.5), box((0, 120, 0), (300, 98, 300), 1), box((8, 0, 0), (9, 5, 300), 1), k=1), 5)); cf = T(cyl((-4, 98, 0), (0.06, 1, 0), 52, 17, 13))
    red = both(ring(on_arm(WR + 3), 25, 14.5, turn(-math.atan2(ARM[2], -ARM[1]), 0, 0))); V_ = lambda p: p + np.stack([p[:, 0] * 0, 0.2 * np.clip(p[:, 0], 0, 80), p[:, 0] * 0], 1)
    sc = ring((5, 485, 0), 47, 18.5, turn(0, 0, 0.03), 1.25); sc_ = creased(lambda p: sc(V_(p)), [((50, 477, 20), (0.1, 1, -0.22), 5, 2.0), ((40, 490, -30), (0.1, 1, 0.3), 5, 1.8), ((-40, 487, 0), (0, 1, 0.12), 5, 1.8)]); kn = egg((-34, 487, 62), (17, 17, 16)); every = lambda p: np.minimum.reduce([jac(p), trs(p), neck(p), up(p), cf(p), red(p), sc_(p), hem(p)])
    jc = tone(JACKET, 0.72)
    L, H_ = (-120, 300, -190), (120, 500, 190); n = "mo.skin"
    put(n, jac, L, H_, jc, 9000, 200, w_jacket, around=every); put(n, hem, (-90, 300, -100), (110, 350, 100), tone(JACKET, 0.6), 1300, 110, w_jacket, around=every); put(n, neck, (-60, 440, -60), (60, 540, 60), tone(SKIN, 0.75), 400, 50, lambda v: (np.full(len(v), I["torso"]), np.full(len(v), I["head"]), smooth(482, 520, v[:, 1]), None), around=every, tint="#8a4438")
    put(n, trs, (-90, 80, -130), (100, 345, 130), tone(BLUE, 0.68), 5200, 170, w_legs, around=every); put(n, up, (-80, 0, -160), (150, 125, 160), tone(BOOT, 0.62), 3000, 150, foot, around=every); put(n, so, (-90, -5, -160), (160, 34, 160), tone(SOLE, 0.7), 1300, 160, foot, around=every, ao=0.8); put(n, cf, (-80, 70, -140), (80, 130, 140), tone("#8a4517", 0.66), 1300, 120, foot, around=every)
    put(n, red, (-50, 290, -190), (60, 380, 190), tone(RED, 0.66), 1300, 180, fore, around=every); put(n, sc_, (-80, 430, -80), (90, 520, 80), tone(RED, 0.62), 2600, 120, rigid("torso"), around=lambda p: np.minimum(every(p), kn(p))); put(n, kn, (-60, 460, 40), (-10, 510, 85), tone(RED, 0.62), 260, 40, rigid("torso"), around=every)
    coat = lambda p: np.minimum(jac(p), hem(p)); face = lambda y: float(np.interp(0, *(lambda x: (coat(np.stack([x, x * 0 + y, x * 0], 1)), x))(np.linspace(30, 110, 200)))) # the zip lies on the cloth, wherever that is
    zp = lambda p: np.maximum(np.maximum(coat(p) - 2.2, np.abs(p[:, 2]) - 3.4), np.maximum(np.abs(p[:, 1] - 389) - 69, 30 - p[:, 0])); put(n, zp, (30, 312, -8), (100, 464, 8), tone("#d09a34", 0.9), 1100, 160, rigid("torso"), ao=0.2)
    pl = join(cyl((face(434) + 5, 432, 0), (1, 0.05, 0), 12, 4.5, 3), box((face(450) + 4, 450, 0), (3, 8, 4.5), 1.5), k=2); put(n, pl, (45, 410, -20), (110, 470, 20), tone("#f2c84c", 0.75), 420, 44, rigid("torso"), ao=0.4)
    # the two ends of the scarf: puffed like a leaf, from the knot backwards
    for q, W, Hh in (((-132, 468, 150), 33, 13), ((-88, 408, 116), 26, 12)):
        a = A(-34, 487, 62); d = A(*q) - a; ln = np.linalg.norm(d); d /= ln; w = np.cross(d, A(0, 0.25, 1)); w /= np.linalg.norm(w); t = np.cross(d, w); M = np.stack([d, w, t], 1)
        def tail(p, a=a, M=M, ln=ln, W=W, Hh=Hh): s = (p - a) @ M; u = np.clip(s[:, 0] / ln, 0, 1); r = 0.16 + 0.95 * np.abs(np.sin(PI * u ** 0.8)) ** 0.9 * (1 - 0.25 * u); r = np.maximum(r * smooth(1.02, 0.86, u) ** 0.5, 0.04); e = np.sqrt((s[:, 1] / (W * r)) ** 2 + ((s[:, 2] + 3 * np.sin(s[:, 1] / 9) * u) / (Hh * np.maximum(r, 0.3))) ** 2); return np.maximum((e - 1) * Hh * r * 0.8, np.abs(s[:, 0] - ln / 2) - ln / 2)
        put("mo.tail", tail, (-190, 370, 20), (-10, 540, 190), tone(RED, 0.6), 800, 110, None, (-34, 487, 62), 0.8)
def mo_head():
    skull = join(egg((6, 598, 0), (93, 92, 88)), egg((22, 552, 0), (80, 48, 85)), egg((54, 523, 0), (36, 25, 42)), k=30); ear = both(join(cut(egg((-26, 568, 106), (28, 35, 21), turn(0, -0.35, 0)), egg((-20, 570, 126), (17, 23, 15), turn(0, -0.35, 0)), 7), k=1)); nose = egg((111, 571, 0), (20, 18.5, 21)); face_ = join(join(skull, nose, k=9), ear, k=6)
    st = tone(SKIN, 0.93)
    def sc(p, m):
        c = st(p, m); c = mix(c, NOSE, 0.55 * smooth(27, 14, near(p, (116, 571, 0))))
        for s in (1, -1): c = mix(c, "#ff8a64", 0.42 * smooth(30, 6, near(p, (78, 552, s * 60)))); c = mix(c, NOSE, 0.5 * smooth(20, 8, near(p, (-26, 567, s * 110))))
        return c
    r = np.random.RandomState(4); BL = [(58, 662, 74, 32), (26, 634, 106, 33), (-4, 606, 110, 27), (70, 668, -64, 25), (32, 638, -104, 33), (-4, 606, -111, 28)]
    for s in (1, -1): BL += [(-28, 636, s * 100, 31), (-58, 604, s * 98, 29), (-62, 566, s * 82, 27), (-88, 594, s * 72, 30), (-84, 556, s * 56, 27), (-56, 535, s * 62, 23), (-110, 604, s * 36, 30), (-108, 566, s * 24, 28), (-84, 530, s * 32, 24)]
    BL += [(-116, 598, 0, 28), (-98, 536, 0, 26), (-70, 640, 60, 30), (-70, 640, -60, 30)]
    curls = join(*[egg((x, y, z), (q, q * 0.95, q)) for x, y, z, q in BL], k=3.5); roll = join(path([(80, 660, 56), (102, 671, 32), (112, 679, 6), (107, 685, -20), (92, 684, -42)], (20, 23, 23, 21, 17), 5), path([(58, 690, 74), (92, 694, 40), (102, 697, 0), (92, 694, -40), (58, 690, -74)], (17, 18, 20, 18, 17), 5), k=2); side_ = both(path([(16, 625, 88), (24, 600, 88), (22, 578, 87)], (16, 14, 6))); base = cut(egg((-18, 600, 0), (92, 88, 92)), box((110, 560, 0), (108, 120, 200), 6), 6); hair = lambda p: np.minimum(join(base, side_, curls, k=5)(p), roll(p))
    g = turn(0, 0, 0.41); o = A(-6, 676, 0); brim_ = lambda p: ring((0, 0, 0), 119, 23, None, 1.16)((p - o) @ g * A(1.05, 1, 0.985)); dome = cut(join(egg((-12, 680, 0), (111, 96, 121)), egg((-30, 700, 0), (92, 80, 100)), k=20), lambda p: ((p - o) @ g)[:, 1] + 4, 3); hat = lambda p: np.minimum(dome(p), brim_(p)); lo, hi = (-150, 490, -150), (145, 800, 150); every = lambda p: np.minimum(np.minimum(face_(p), hair(p)), hat(p)); n = "mo.top"; at = (0, NECK, 0)
    put(n, face_, lo, hi, sc, 4200, 165, None, at, 0.8, 14, every, "#c07058"); hc = rgb(HAIR); hcol = lambda p, m: mix(mix(hc * 0.55, hc, smooth(-0.8, 0.1, m[:, 1])), hc * 1.55, 0.4 * smooth(0.5, 0.95, m[:, 1])); put(n, hair, lo, hi, hcol, 5600, 170, None, at, 1.6, 12, every)
    put(n, dome, lo, hi, tone(HAT, 0.7), 1800, 120, None, at, 1.2, 18, every, "#3a5040"); put(n, brim_, lo, hi, tone(BRIM, 0.62), 2200, 150, None, at, 1.2, 16, every, "#3a5040")
    for i, s in ((0, 1), (2, -1)): # the two leaves, each with a rib pressed in
        d = A(-0.45, 0.72, s * 0.66); d /= np.linalg.norm(d); w = np.cross(d, A(0.55, 0.6, -s * 0.6)); w /= np.linalg.norm(w); t = np.cross(d, w); M = np.stack([d, w, t], 1); a = A(-24, 768, s * 20); ln = 134
        def leaf_(p, a=a, M=M): q = (p - a) @ M; u = np.clip(q[:, 0] / ln, 0, 1); r = 41 * np.abs(np.sin(PI * u ** 0.72)) ** 0.85 * (1 - 0.1 * u) + 7 * (1 - u) ** 3 + 0.8; h = 11 * (0.35 + 0.65 * np.sin(PI * np.clip(u, 0.03, 0.97)) ** 0.6); z = q[:, 2] + 10 * np.sin(PI * u) - 0.010 * q[:, 1] ** 2; e = np.sqrt((q[:, 1] / r) ** 2 + (z / h) ** 2); return np.maximum((e - 1) * h * 0.7, np.abs(q[:, 0] - ln / 2) - ln / 2) + 1.8 * np.exp(-(q[:, 1] / 2.2) ** 2) * smooth(0.98, 0.8, u)
        put(f"mo.leaf{i}", leaf_, (-130, 740, -5 if s > 0 else -130), (30, 890, 130 if s > 0 else 5), lambda p, m, a=a, M=M: mix(LEAF[0], LEAF[1], smooth(0, 120, (p - a) @ M[:, 0])), 900, 110, None, tuple(a), 0.5)
def mo_face():
    e = (0.021, 0.0615, 0.052); eye("mo.eyed", (0, 0, 0), e, ("#1f7a18", "#5cc83a"), look=(0.0, -0.04), size=0.7)
    arc = lambda k, r, z0, z1: B.path([(0.0 + e[0] * k * math.sqrt(max(0, 1 - 0.80)), e[1] * math.sin(a), e[2] * math.cos(a)) for a in np.linspace(z0, z1, 9)], r, 2)
    sculpt("mo.eyed", arc(1.0, (0.001, 0.003, 0.004, 0.0046, 0.0048, 0.0046, 0.004, 0.003, 0.001), 0.25, PI - 0.25), (-0.03, -0.02, -0.08), (0.05, 0.085, 0.08), "#2a1410", 420, 70, 0)
    sk = tone(SKIN, 0.9); sculpt("mo.lidd", cut(egg((0, 0, 0), tuple(q + 0.005 for q in e)), box((-0.55, 0, 0), (0.55, 1, 1), 0.001)), (-0.02, -0.09, -0.08), (0.05, 0.09, 0.08), lambda p, q: np.where((p[:, 1] < -e[1] * 0.75)[:, None], rgb("#2a1410"), mix("#f0a478", SKIN, smooth(-0.05, 0.05, p[:, 1]))), 460, 56, 0)
    sculpt("mo.browd", B.path([(-0.004, -0.009, -0.052), (0.006, 0.006, -0.03), (0.009, 0.011, 0.0), (0.006, 0.006, 0.026), (-0.002, -0.004, 0.047)], (0.006, 0.011, 0.0135, 0.0125, 0.007)), (-0.04, -0.05, -0.08), (0.05, 0.05, 0.08), tone("#54260c"), 420, 60, 0)
    m = [(-0.014, 0.014, -0.07), (-0.004, 0.001, -0.048), (0.003, -0.006, -0.024), (0.005, -0.008, 0), (0.003, -0.006, 0.024), (-0.004, 0.001, 0.048), (-0.014, 0.014, 0.07)]; sculpt("mo.smiled", B.path(m, (0.002, 0.0036, 0.004, 0.004, 0.004, 0.0036, 0.002), 4), (-0.04, -0.03, -0.08), (0.03, 0.04, 0.08), "#a04a2c", 420, 80, 0)
    q = 0.6; half = lambda r: cut(egg((-0.012 * q, 0.03 * q, 0), tuple(x * q for x in r)), box((0, 0.26 * q, 0), (0.3 * q, 0.23 * q, 0.3 * q), 0.003), 0.005); lift = lambda f: (lambda p: f(p - np.stack([p[:, 0] * 0, 4.6 * p[:, 2] ** 2, p[:, 0] * 0], 1))); lo, hi = (-0.04, -0.08, -0.085), (0.04, 0.08, 0.085)
    sculpt("mo.opend", lift(half((0.034, 0.115, 0.112))), lo, hi, "#4a0f1c", 360, 52, 0); sculpt("mo.opend", lift(cut(egg((0.003, -0.075 * q, 0), (0.026 * q, 0.05 * q, 0.06 * q)), box((0, -0.2 * q, 0), (0.2 * q, 0.09 * q, 0.2 * q), 0.001))), lo, hi, "#ec6a7c", 260, 48, 0); sculpt("mo.opend", lift(box((0.007, 0.014 * q, 0), (0.014 * q, 0.015 * q, 0.078 * q), 0.007)), lo, hi, "#ffffff", 220, 52, 0)
def mo_hands():
    """Two for each side: a fist and an open hand. They hang from the wrist: fingers down, thumb forward, the back of the hand outwards."""
    g = tone(GLOVE, 0.8); W = 1.14
    for w, s in (("L", 1), ("R", -1)):
        m = lambda f, s=s: (lambda p: f(p * A(1, 1, s) / W) * W) # made for the +z side
        fx = (24, 8.5, -7, -22); L = (32, 37, 36, 29); fist = join(egg((1, -34, 2), (38, 31, 25)), egg((0, -8, 0), (24, 22, 21)), k=14)
        fing = [path([(fx[i], -44, 15), (fx[i] * 1.02, -63 - (i in (1, 2)) * 3, 8), (fx[i], -65 - (i in (1, 2)) * 3, -9), (fx[i] * 0.95, -48, -20)], (11.5, 11.5, 11, 10), 4) for i in range(4)]; th = path([(20, -18, -4), (36, -32, -10), (30, -50, -20), (14, -54, -26)], (11, 12.5, 11.5, 10), 4); f = join(join(fist, *fing, k=3.2), th, k=3.5)
        put(f"mo.fist{w}", m(f), (-70, -115, -70), (80, 35, 70), g, 2000, 100, None, (0, 0, 0), 1.6, 12, None, "#8c8ca4")
        palm = join(egg((0, -36, 3), (35, 34, 19)), egg((0, -8, 0), (23, 20, 19)), k=14); op = [path([(fx[i] * 1.02, -52, 3), (fx[i] * 1.2, -74, 1), (fx[i] * 1.16, -72 - L[i] * 0.75, -13)], (11.5, 12.6, 11.2), 5) for i in range(4)]; th = path([(18, -20, -2), (42, -38, -8), (50, -62, -15)], (12.5, 13.5, 12), 5); f = join(join(palm, *op, k=5), th, k=6)
        put(f"mo.open{w}", m(f), (-80, -160, -70), (105, 35, 70), g, 2200, 120, None, (0, 0, 0), 1.4, 12, None, "#8c8ca4")
if __name__ == "__main__": FINE[0] = 0.56; GENTLE[0] = True; together(sys.argv[1], [mo_body, mo_head, mo_face, mo_hands])
