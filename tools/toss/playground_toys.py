"""School Playground, step 3. The playground's own toys, each at 0,0,0 the way the physics holds it, with its own soft shading.
Sizes: lib/toss/toys/playground.sizes.json, the file the physics uses.

   python -I tools/toss/playground_toys.py WORK [quality]       writes WORK/out/playground_toys_raw.glb
"""
import sys, os, json, math, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.abspath(os.path.join(HERE, "../.."))
import numpy as np
from kit import *
import bpy

WORK = sys.argv[1]; Q = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0; Z = json.load(open(f"{ROOT}/lib/toss/toys/playground.sizes.json"))
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; SC.render.engine = "CYCLES"; SC.render.threads_mode = "FIXED"; SC.render.threads = int(os.environ.get("THREADS", "1"))
TOYS = {}
def bag(name): return TOYS.setdefault(name, Bag(name)) # toy.part@material
WHITE_P, RED, YELLOW, BLUE, GREEN = (.66, .66, .63, 0), (.46, .030, .022, 0), (.66, .37, .025, 0), (.022, .11, .36, 0), (.03, .20, .07, 0)
STEEL, DARK, RUBBER, ORANGE, BRASS = (.40, .41, .43, 0), (.05, .052, .058, 0), (.028, .028, .03, 0), (.74, .17, .018, 0), (.62, .37, .10, 0); OAK = (1.35, 1.12, .82, 0)
def plain(b, size, M=I4, tint=WHITE_P, bevel=.004, cuts=(0, 0, 0), skip=""): box(b, size, M, bevel, cuts, 0, (1, 1), None, tint, skip)
def pipe(b, a, c, r, tint, segs=10, caps=True): tube(b, [a, c], r, segs, tint=tint, caps=caps)
def ball(b, at, r, tint, segs=14, rings=8, sy=1.0): lathe(b, [(r * math.cos(a), r * sy * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, rings + 1)], segs, T(*at), tint=tint)
def ring(b, r, th, tint, n=32, segs=8, M=I4, a0=0, a1=360): tube(b, [(r * math.cos(math.radians(a)), 0, r * math.sin(math.radians(a))) for a in np.linspace(a0, a1, n + 1)], th, segs, M, tint=tint)
def bolt(b, M, r=.012, tint=STEEL): lathe(b, [(r, 0), (r, r * .6), (r * .5, r * .9), (0, r * .9)], 6, M, tint=tint)

def hoop():
    q = Z["hoop"]; b = bag("hoop.body@paint"); s = bag("hoop.body@plain"); R, B, bz, up = q["rim"], q["board"], -q["reach"], q["up"]
    ring(b, R, q["wire"], ORANGE, 36); ring(s, R + .003, .005, STEEL, 36, 5, T(0, -.018, 0)); [tube(s, curve([(R * math.cos(a), -.012, R * math.sin(a)), (R * 1.02 * math.cos(a), -.036, R * 1.02 * math.sin(a)), (R * .97 * math.cos(a), -.03, R * .97 * math.sin(a))], 4), .0035, 4, tint=STEEL) for a in np.linspace(0, 6.283, 13)[:-1]]
    plain(b, (.12, .10, .012), T(0, -.02, bz + .006), ORANGE); [pipe(b, (x, -.012, bz + .01), (x * 1.9, -.004, -R * .97), .010, ORANGE, 8) for x in (-.05, .05)]; pipe(b, (0, -.055, bz + .01), (0, -.012, -R - .02), .008, ORANGE, 8)
    plain(b, (B[0] * 2, B[1] * 2, B[2] * 2), T(0, up, bz - B[2]), WHITE_P, .006, (6, 5, 0)); f = bz + .0015
    for sz, x, y in (((B[0] * 2 - .02, .045, .003), 0, up + B[1] - .035), ((B[0] * 2 - .02, .045, .003), 0, up - B[1] + .035), ((.045, B[1] * 2 - .02, .003), -B[0] + .035, up), ((.045, B[1] * 2 - .02, .003), B[0] - .035, up)): plain(b, sz, T(x, y, f), RED, .001, (4 if sz[0] > .1 else 0, 4 if sz[1] > .1 else 0, 0))
    for sz, x, y in (((.52, .04, .003), 0, .46), ((.52, .04, .003), 0, .06), ((.04, .44, .003), -.24, .26), ((.04, .44, .003), .24, .26)): plain(b, sz, T(x, y, f), DARK, .001, (3 if sz[0] > .1 else 0, 3 if sz[1] > .1 else 0, 0))
    for x in (-.42, .42):
        for y in (up - .28, up + .28): bolt(s, T(x, y, bz) @ RX(90))
    pz = bz - q["back"]; pipe(b, (0, -2.6, pz), (0, up + .1, pz), q["pole"], GREEN, 16); lathe(b, [(q["pole"] + .004, 0), (q["pole"] + .004, .02), (0, .04)], 14, T(0, up + .1, pz), tint=GREEN)
    for y in (up - .22, up + .06): [pipe(b, (0, y, pz), (x, y + .02, bz - B[2] * 2), .014, GREEN, 8) for x in (-.26, .26)]; lathe(s, [(q["pole"] + .002, -.03), (q["pole"] + .012, -.026), (q["pole"] + .012, .026), (q["pole"] + .002, .03)], 14, T(0, y, pz), tint=STEEL)

def seesaw():
    q = Z["seesaw"]; w = bag("seesaw.plank@paint"); s = bag("seesaw.plank@plain"); H, t, seat = q["half"], q["plank"], q["seat"]
    plain(w, (2 * H, 2 * t, .26), I4, BLUE, .012, (14, 0, 1)); [plain(w, (.30, .004, .262), T(x, t + .001, 0), YELLOW, .002, (2, 0, 0)) for x in (-.36, .36)]; [plain(w, (.05, 2 * t + .012, .272), T(x, 0, 0), (.30, .31, .33, 0), .006) for x in (-H + .03, H - .03, -.10, .10)]
    lathe(w, [(.05, t + .004), (q["catch"] * .72, t + .012), (q["catch"] - .02, t + .05), (q["catch"], t + q["deep"]), (q["catch"] + .022, t + q["deep"]), (q["catch"] - .01, t + .02), (q["catch"] * .7, t - .002)], 28, T(-seat, 0, 0), tint=RED); lathe(w, [(0, t + .003), (.05, t + .004)], 28, T(-seat, 0, 0), tint=RED)
    hx = seat - .22; pipe(s, (hx, t, 0), (hx, t + .27, 0), .018, STEEL, 12); pipe(s, (hx, t + .27, -.15), (hx, t + .27, .15), .018, STEEL, 12); [lathe(s, [(.024, -.05), (.026, -.045), (.026, .045), (.024, .05)], 10, T(hx, t + .27, z) @ RX(90), tint=RUBBER) for z in (-.11, .11)]
    f = bag("seesaw.foot@paint"); g = bag("seesaw.foot@plain"); P = q["pivot"]; [pipe(f, (sx * .20, .02, sz * .20), (0, P - .05, sz * .085), .026, GREEN, 10) for sx in (-1, 1) for sz in (-1, 1)]; [plain(g, (.52, .03, .09), T(0, .016, sz * .20), (.30, .31, .33, 0), .008) for sz in (-1, 1)]
    tube(g, [(0, P - .045, -.17), (0, P - .045, .17)], .022, 10, tint=STEEL, caps=True); [lathe(g, [(.034, 0), (.034, .012), (0, .02)], 10, T(0, P - .045, z) @ RX(90 if z > 0 else -90), tint=STEEL) for z in (-.17, .17)]
    tube(g, [(.055 * math.cos(a), .04 + (P - .12) * a / 40.8, .055 * math.sin(a)) for a in np.linspace(0, 40.8, 80)], .008, 5, tint=DARK)
    ice = bag("seesaw.ice@ice"); R = np.random.default_rng(3); lo = -math.sin(math.radians(q["low"])) * H + P; ex = -math.cos(math.radians(q["low"])) * H
    for i in range(26): # it has frozen to the ground
        a, r = R.uniform(0, 6.283), R.uniform(0, .20); x, z, h = ex + .04 + r * math.cos(a) * .8, r * math.sin(a), R.uniform(.05, .16) * (1.2 - r * 3); lathe(ice, [(R.uniform(.03, .06), 0), (R.uniform(.02, .035), h * .5), (0, max(.03, h + .03))], 5, T(x, 0, z) @ RX(R.uniform(-14, 14)) @ RZ(R.uniform(-14, 14)), tint=(.62, .72, .80, 0), hard=20)

def carousel():
    q = Z["carousel"]; b = bag("carousel.deck@paint"); s = bag("carousel.deck@plain"); R, h = q["r"], q["h"]; cols = [RED, YELLOW, BLUE, YELLOW] * 2
    for i in range(8): lathe(b, [(R, h - .002), (R * .66, h + .002), (R * .33, h + .003), (0.04, h + .003)], 6, tint=cols[i], turn=(i * 45, i * 45 + 45))
    lathe(b, [(R - .05, h - .22), (R - .02, h - .14), (R + .012, h - .05), (R + .018, h - .015), (R, h + .006), (R - .012, h + .002)], 48, tint=(.30, .31, .33, 0)); ribs = 48
    for i in range(ribs): a = i * 360 / ribs; plain(s, (.17, .004, .012), RY(a) @ T(R * (.80 if i % 2 else .52), h + .004, 0) @ RY(45 if i % 4 < 2 else -45), (.24, .25, .27, 0), .0015) # tread plate
    pipe(b, (0, h, 0), (0, q["top"], 0), q["post"], GREEN, 16); ball(b, (0, q["top"], 0), q["post"] * 1.1, GREEN, 14, 6)
    r = bag("carousel.rails@paint"); ring(r, q["rail"], .02, RED, 48, 8, T(0, q["top"] - .06, 0))
    for i in range(6): M = RY(i * 60); tube(r, (curve([(q["rail"], q["top"] - .06, 0), (q["rail"] + .10, h + .40, 0), (R - .16, h + .16, 0), (R - .10, h, 0)], 8)), .018, 8, M, tint=RED if i % 2 else YELLOW); tube(r, [(0.03, q["top"] - .06, 0), (q["rail"], q["top"] - .06, 0)], .014, 8, M, tint=RED)
    lo = bag("carousel.wheel@paint"); ring(lo, .24, .018, RED, 28, 8, T(0, q["top"] - .06, 0)); [tube(lo, [(.03, q["top"] - .06, 0), (.24, q["top"] - .06, 0)], .012, 8, RY(i * 60), tint=RED) for i in range(6)]
    t = Z["tub"]; g = bag("tub@plain"); C = (.02, .30, .20, 0); lathe(g, [(0, .004), (t["foot"] * .96, .004), (t["foot"] + .01, .02), (t["top"] + .012, t["h"] - .02), (t["top"] + .026, t["h"]), (t["top"] + .02, t["h"] + .012), (t["top"] - .004, t["h"] + .008), (t["top"] - .01, t["h"] - .02), (t["foot"] - .004, .04), (t["foot"] * .9, .03), (0, .03)], 36, tint=C, hard=60)
    for a in (0, 180): M = RY(a); tube(g, curve([(t["top"], t["h"] - .02, -.10), (t["top"] + .035, t["h"] + .05, -.08), (t["top"] + .04, t["h"] + .075, 0), (t["top"] + .035, t["h"] + .05, .08), (t["top"], t["h"] - .02, .10)], 12), .013, 8, M, tint=C)

def swing():
    q = Z["swing"]; b = bag("swing.frame@paint"); s = bag("swing.frame@plain"); X, H = q["span"], q["frame"]; pipe(b, (-X - .06, H, 0), (X + .06, H, 0), .034, YELLOW, 14)
    for x in (-X, X):
        for z in (-.7, .7): pipe(b, (x * 1.06, 0, z), (x, H, 0), .03, BLUE, 14); lathe(s, [(.034, 0), (.05, .004), (.05, .02), (.034, .03)], 12, T(x * 1.06, 0, z), tint=(.3, .3, .31, 0))
        pipe(b, (x * 1.045, .55, -.54), (x * 1.045, .55, .54), .02, BLUE, 10); ball(s, (x, H, 0), .05, (.30, .31, .33, 0), 12, 6)
    L = H - .48; sx, sy, sz = q["seat"]; g = bag("swing.seat@plain"); plain(g, (2 * sx, 2 * sy, 2 * sz), T(0, -L, 0), RUBBER, .014, (4, 0, 1)); [plain(g, (.03, .06, 2 * sz + .01), T(x, -L, 0), STEEL, .006) for x in (-sx + .02, sx - .02)]
    for x in (-sx + .02, sx - .02): # chain: every other link turned
        n = 44
        for i in range(n): y = -L + .03 + (L - .03) * (i + .5) / n; ln = (L - .03) / n * .62; M = T(x, y, 0) @ RY(90 * (i % 2)); tube(g, [(.009, -ln, 0), (0, -ln - .008, 0), (-.009, -ln, 0), (-.009, ln, 0), (0, ln + .008, 0), (.009, ln, 0), (.009, -ln, 0)], .003, 3, M, tint=STEEL)

def hopper():
    q = Z["hopper"]; b = bag("hopper@plain"); p = q["body"]; pts = [(p[i], p[i + 1]) for i in range(0, len(p), 2)][::-1]; C = (.80, .125, .010, 0); c = curve([(x, y, 0) for x, y in [(0.0, .004)] + pts], 34)[:, :2]; lathe(b, [tuple(v) for v in c], 40, tint=C, hard=80)
    for s in (-1, 1): # ribbed handles like ears
        path = curve([(s * .10, .56, 0), (s * .13, .66, 0), (s * .12, .76, 0), (s * .085, .84, 0)], 12); tube(b, path, [.040, .036, .031, .033, .028, .031, .026, .029, .024, .026, .021, .020, .012][:len(path)], 12, tint=C, caps=True)
    up_ = sorted((float(v[1]), float(v[0])) for v in c); R_ = lambda y: float(np.interp(y, [v[0] for v in up_], [v[1] for v in up_])) # how wide it is at that height
    def printed(pts, w): # black paint on the front, following the curve
        rows = [[((R_(y) + .005) * math.sin(x), y, (R_(y) + .005) * math.cos(x)) for x, y in ((px, py + w * k), (px, py - w * k))] for px, py, k in pts]
        P_ = np.array([p for r in rows for p in r]); N_ = unit(P_ * [1, 0, 1]); F_ = []
        for i in range(len(rows) - 1): j = i * 2; F_ += [(j, j + 1, j + 3), (j, j + 3, j + 2)]
        F_ = np.array(F_); fn = np.cross(P_[F_[:, 1]] - P_[F_[:, 0]], P_[F_[:, 2]] - P_[F_[:, 0]]); bad = (fn * N_[F_[:, 0]]).sum(1) < 0; F_[bad] = F_[bad][:, ::-1]; b.add(P_, N_, np.zeros((len(P_), 2)), F_, (.012, .012, .014, 0))
    printed([(x, .235 + .085 * (x / .62) ** 2, 1 - .75 * abs(x / .62) ** 4) for x in np.linspace(-.62, .62, 19)], .017); printed([(x, .335 - .02 * (x / .3) ** 2 * 0, 1) for x in (-.62, -.60)], .02); printed([(x, .335, 1) for x in (.60, .62)], .02)
    for s in (-1, 1): printed([(s * .30 + .085 * x, .415, math.sqrt(max(0, 1 - x * x))) for x in np.linspace(-1, 1, 11)], .046); printed([(s * .30 + .13 * x, .492 - .018 * x * x + .006 * x * s, 1 - .6 * abs(x)) for x in np.linspace(-1, 1, 7)], .009)
    lathe(b, [(.02, 0), (.02, .006), (0, .008)], 10, T(0, .30, -R_(.30)) @ RX(-90), tint=(.5, .5, .46, 0))

def bell():
    q = Z["bell"]; b = bag("bell@brass"); r, d, h = q["r"], q["drop"], q["h"]; lathe(b, [(.0, -d + h * .62), (.035, -d + h * .60), (r * .55, -d + h * .46), (r * .70, -d + h * .20), (r * .78, -d), (r * .90, -d - h * .30), (r + .012, -d - h * .47), (r + .004, -d - h * .50), (r * .86, -d - h * .40), (r * .66, -d), (r * .5, -d + h * .36), (0, -d + h * .44)], 36, tint=BRASS, hard=70)
    pipe(b, (0, -d + h * .5, 0), (0, -.01, 0), .014, BRASS, 10); tube(b, [(0, -d + h * .3, 0), (0, -d - h * .42, 0)], .007, 6, tint=DARK); ball(b, (0, -d - h * .42, 0), .032, DARK, 12, 8)
    s = bag("bell.arm@paint"); G_ = (.03, .032, .036, 0); tube(s, curve([(0, .0, 0), (0, .05, -.02), (0, .09, -.14), (0, .07, -.38)], 14), .018, 10, tint=G_, caps=True); tube(s, curve([(0, .06, -.18), (0, -.06, -.24), (0, -.18, -.37)], 10), .012, 8, tint=G_); plain(s, (.11, .42, .02), T(0, -.04, -.375), G_, .006); [bolt(s, T(0, y, -.365) @ RX(90), .014) for y in (-.20, .13)]

def doors():
    w, h = .743, 2.07; C = (.022, .10, .20, 0)
    for side, s in (("l", 1), ("r", -1)):
        b = bag(f"door.{side}@paint"); g = bag(f"door.{side}@plain"); q = lambda sz, x, y, z=0, c=C, bv=.004, cu=(0, 0, 0): plain(b, sz, T(s * x, y, z), c, bv, cu)
        q((.11, h, .04), .056, h / 2 + .01, cu=(0, 8, 0)); q((.12, h, .04), w - .06, h / 2 + .01, cu=(0, 8, 0)); q((w - .22, .24, .04), w / 2, .13, cu=(4, 0, 0)); q((w - .22, .13, .04), w / 2, h - .055, cu=(4, 0, 0)); q((w - .22, .10, .04), w / 2, 1.0, cu=(4, 0, 0)); q((w - .22, .72, .022), w / 2, .60, cu=(3, 4, 0))
        plain(g, (w - .22, .94, .008), T(s * w / 2, 1.52, 0), (.07, .09, .11, 0), .001, (3, 4, 0)); [plain(g, (.003, .94, .010), T(s * (.11 + (w - .22) * k / 6), 1.52, 0), (.2, .22, .24, 0), .0005) for k in range(1, 6)]; [plain(g, (w - .22, .003, .010), T(s * w / 2, 1.05 + .94 * k / 8, 0), (.2, .22, .24, 0), .0005) for k in range(1, 8)] # wired glass
        [plain(g, (.075, .34, .003), T(s * (w - .06), 1.14, z), STEEL, .001) for z in (.0215, -.0215)]; plain(g, (w - .03, .20, .003), T(s * w / 2, .13, .0215), STEEL, .001, (3, 0, 0))

def mats():
    b = bag("mat@plain"); h = Z["mat"]["h"]; plain(b, (1.26, h - .02, 1.26), T(0, h / 2, 0), (.020, .075, .26, 0), .035, (6, 1, 6)); plain(b, (1.27, .022, 1.27), T(0, h * .52, 0), (.012, .04, .14, 0), .008, (6, 0, 6)); [plain(b, (.16, .035, .012), T(x, h * .5, s * .64), WHITE_P, .004) for x in (-.35, .35) for s in (1, -1)]
    # a drift of leaves the wind has left: thick in the middle, ragged at the edge, a few strays further out. One metre across; the view stretches it
    l = bag("leaves@leafy"); R = np.random.default_rng(9); P, N, U, F, C = [], [], [], [], []; cols = np.array([(.24, .080, .018), (.30, .135, .025), (.13, .052, .020), (.34, .20, .05), (.19, .10, .035), (.11, .065, .035)])
    beech = [(0, 0), (.30, .22), (.62, .30), (.95, .17), (1.18, 0)]; oak = [(0, 0), (.16, .10), (.34, .25), (.46, .15), (.66, .33), (.80, .18), (1.0, .20), (1.15, 0)]; ph = R.uniform(0, 6.283, 5)
    edge = lambda a: .47 * (1 + sum(k * math.sin(n * a + p) for n, k, p in zip((2, 3, 5, 8, 13), (.10, .11, .08, .06, .05), ph)))
    i = 0
    while i < 760:
        a, rr = R.uniform(0, 6.283), math.sqrt(R.uniform(0, 1)); stray = i > 690; e = edge(a) * (R.uniform(1.0, 1.38) if stray else rr); x, z = e * math.cos(a), e * math.sin(a) * 1.02; i += 1
        thick = 0 if stray else .115 * (1 - (e / edge(a)) ** 3); y = .008 + thick * R.uniform(.45, 1.0); L_ = R.uniform(.060, .105); shape = beech if R.uniform() < .55 else oak; curl = R.uniform(.05, .55) * (1 if R.uniform() < .8 else -1); roll = R.uniform(.1, .7); tilt = R.normal(0, .32 if thick > .03 else .16); lean = R.normal(0, .32 if thick > .03 else .16)
        d = np.array([math.cos(a * 7), tilt, math.sin(a * 7)]); d = unit(d); up = unit(np.array([lean, 1, R.normal(0, .25)]) - d * (d[1] + lean * d[0])); w = np.cross(up, d); c = cols[R.integers(6)] * R.uniform(.65, 1.3); k = len(P); o = np.array([x, y, z])
        for t, h in shape:
            lift = up * (curl * (t - .55) ** 2 * L_ * .9); mid = o + d * (t - .55) * L_ + lift; P.append(mid); N.append(unit(up - d * curl * (t - .55) * 1.6)); C.append((*(c * .72), 0)); U.append((t * .1, .5))
            for s_ in (-1, 1): P.append(mid + w * s_ * h * L_ + up * (h * roll * L_ * .75)); N.append(unit(up - d * curl * (t - .55) * 1.6 - w * s_ * roll * .8)); C.append((*(c * (1.0 + .25 * t)), 0)); U.append((t * .1, .5 + s_ * h * .1))
        for q in range(len(shape) - 1): m0, l0, r0, m1, l1, r1 = (k + q * 3 + v for v in range(6)); F += [(m0, l0, l1), (m0, l1, m1), (m0, m1, r1), (m0, r1, r0)]
    F = np.array(F); P = np.array(P); N = np.array(N); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F[np.linalg.norm(fn, axis=1) > 1e-9]; fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); bad = (fn * N[F[:, 0]]).sum(1) < 0; F[bad] = F[bad][:, ::-1]; P[:, 1] = np.maximum(P[:, 1], .003); l.parts.append([P, N, np.array(U, float), F, np.array(C)]); l.n += len(P)

def lost():
    b = bag("lost@plain"); r = Z["lost"]["r"]
    for k in range(6): lathe(b, [(r * math.cos(a), r * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 13)], 5, RZ(20), tint=vary((.50, .07, .035, 0) if k % 2 else (.60, .56, .46, 0), .1), turn=(k * 60, k * 60 + 60))

def pigeon():
    b = bag("pigeon.body@plain"); G1, G2, NK = (.17, .18, .21, 0), (.09, .095, .11, 0), (.045, .10, .085, 0)
    rows = [(-.17, .088, .006, .020), (-.10, .095, .022, .022), (-.04, .105, .048, .042), (.03, .115, .056, .052), (.08, .135, .044, .046), (.105, .165, .028, .030), (.115, .195, .024, .025), (.125, .212, .022, .021), (.140, .218, .010, .010)] # along z: height, half width, half height
    ring_ = lambda z, y, w, h: [(w * math.cos(a), y + h * math.sin(a), z) for a in np.linspace(0, 2 * math.pi, 13)[:-1]]
    c = np.concatenate([np.tile(G2 if i < 2 else NK if i in (4, 5, 6) else G1, (12, 1)) for i in range(len(rows))]); loft(b, [ring_(*r) for r in rows], tint=G1, cap=(True, True)); P = b.parts[-1]; z = P[0][:, 2]; P[4][:] = np.where((z > .07)[:, None] & (z < .118)[:, None], NK, np.where((z < -.08)[:, None], G2, G1))
    lathe(b, [(.0065, 0), (0, .022)], 5, T(0, .213, .142) @ RX(100), tint=(.05, .045, .045, 0)); [ball(b, (s * .0195, .216, .124), .0042, (.55, .16, .02, 0), 6, 4) for s in (-1, 1)]; [tube(b, [(s * .02, .07, .0), (s * .022, .006, .01), (s * .022, .004, .035)], .0045, 4, tint=(.45, .09, .07, 0)) for s in (-1, 1)]
    for side, s in (("l", -1), ("r", 1)): # a wing, hinged at its root, spread out along x
        w = bag(f"pigeon.{side}@plain"); prof = [(0, .055, -.075), (.07, .070, -.080), (.15, .060, -.070), (.23, .030, -.060), (.29, -.03, -.065)]; P, N, F, C = [], [], [], []
        for sd in (1, -1):
            k = len(P)
            for x, f, r in prof: P += [(s * x, .004 * sd, f), (s * x, .004 * sd, (f + r) / 2), (s * x, .002 * sd, r)]; N += [(0, sd, 0)] * 3; C += [G1, G1 if x < .1 else (.12, .125, .145, 0), G2]
            for i in range(len(prof) - 1):
                for j in range(2): a = k + i * 3 + j; F += [(a, a + 3, a + 4), (a, a + 4, a + 1)] if sd * s < 0 else [(a, a + 4, a + 3), (a, a + 1, a + 4)]
        w.add(P, N, [(0, 0)] * len(P), F, np.array(C))
    f = bag("pigeon.fold@plain"); [loft(f, [[(s * (.045 + .014 * math.sin(a)), y + h * math.cos(a), z) for a in np.linspace(0, 2 * math.pi, 9)[:-1]] for z, y, h in ((.06, .125, .012), (.02, .118, .040), (-.06, .108, .034), (-.15, .098, .008))], tint=(.21, .22, .25, 0), cap=(True, True)) for s in (-1, 1)]

def hula():
    q = Z["ring"]; b = bag("ring@plain"); n = 16
    for i in range(n): ring(b, q["r"], q["t"], (.70, .06, .20, 0) if i % 2 else (.72, .70, .66, 0), 4, 8, RX(90), i * 360 / n, (i + 1) * 360 / n)

for f in (hoop, seesaw, carousel, swing, hopper, bell, doors, mats, lost, pigeon, hula): f()
print({k: v.tris() for k, v in TOYS.items()}, "total", sum(v.tris() for v in TOYS.values()), flush=True)

# ------------------------------------------------------------ soft shading: how much sky each point sees
OBJ = {}; mat = bpy.data.materials.new("w"); mat.use_nodes = True; mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.4, .4, .4, 1)
for n, b in TOYS.items(): OBJ[n] = to_blender(b, mat, SC); OBJ[n].hide_render = True
bpy.ops.mesh.primitive_plane_add(size=6); FL = bpy.context.object; FL.data.materials.append(mat); w = bpy.data.worlds.new("w"); SC.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1); SC.cycles.samples = int(220 * Q); AO = {}; t0 = time.time()
FREE = {"hoop", "swing.seat", "bell", "lost", "pigeon", "ring", "door", "seesaw.plank"} # nothing under these to speak of
def fam(n): n = n.split("@")[0]; return n if n in ("seesaw.plank", "swing.seat", "carousel.rails", "pigeon.l", "pigeon.r", "pigeon.fold", "seesaw.ice") else n.split(".")[0] + (".r" if n == "door.r" else "")
for toy in sorted({fam(n) for n in TOYS}):
    group = [n for n in TOYS if fam(n) == toy]; free = toy in FREE or toy.split(".")[0] in ("pigeon", "door"); FL.hide_render = free
    for n in group: OBJ[n].hide_render = False
    for n in group:
        me = OBJ[n].data; a = me.color_attributes.new("bake", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = a; me.color_attributes.render_color_index = list(me.color_attributes).index(me.color_attributes["bake"])
        bpy.ops.object.select_all(action="DESELECT"); OBJ[n].select_set(True); bpy.context.view_layer.objects.active = OBJ[n]; bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS"); c = np.zeros(len(me.vertices) * 4, np.float32); me.color_attributes["bake"].data.foreach_get("color", c); up = .5 * (1 + TOYS[n].arrays()[1][:, 1]); AO[n] = np.clip(c.reshape(-1, 4)[:, 0] / (up + (1 - up) * (1 if free else .35)), 0, 1)
    for n in group: OBJ[n].hide_render = True
print("shaded", f"{time.time() - t0:.0f}s", {k: round(float(v.mean()), 2) for k, v in AO.items()}, flush=True); g = Glb()
for n, b in TOYS.items(): P, N, U, F_, C = b.arrays(); C = C.copy(); C[:, :3] /= 1.6; C[:, 3] = 1; name, kind = n.split("@"); a = np.ones_like(AO[n]) if kind in ("ice",) or "wing" in n else np.maximum(AO[n], .34); g.mesh(name, kind, P, N, U, F_, C, np.stack([a, a, a, np.ones_like(a)], -1))
g.save(f"{WORK}/out/playground_toys_raw.glb"); print("saved")
