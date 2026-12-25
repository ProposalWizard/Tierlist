"""Step 3. The toys: ball, barrel, bucket, bin and lid, gnome, tyre, rope, trampoline, robot mower, washing posts.
Sizes come from lib/toss/sizes.json, the file the physics uses. Each toy stands at 0,0,0 and gets its
own soft shading baked in (how open each point is to the sky), because toys move.

   python tools/toss/toys.py PACKS WORK [quality]      writes WORK/out/toys_raw.glb, ball and cloth pictures
   python tools/toss/toys.py PACKS WORK look           also renders WORK/out/look_toys.png
"""
import sys, os, json, math, time, io, contextlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE))
import numpy as np
from kit import *
import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFilter

PACKS, WORK = sys.argv[1], sys.argv[2]; ARG = sys.argv[3] if len(sys.argv) > 3 else "1"
Z = json.load(open(f"{ROOT}/lib/toss/sizes.json")); INFO = json.load(open(f"{WORK}/tex/info.json")); PLANKS = INFO["planks"]
quiet = lambda: contextlib.redirect_stdout(io.StringIO()); bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; SC.render.engine = "CYCLES"; SC.render.threads_mode = "FIXED"; SC.render.threads = int(os.environ.get("THREADS", "2"))
TOYS = {}
def bag(name): return TOYS.setdefault(name, Bag(name))   # name = toy.part@material
def model(folder, cell, want=None, ratio=1.0, pick=None):
    before = set(bpy.data.objects)
    with quiet(): bpy.ops.import_scene.gltf(filepath=f"{PACKS}/model_{folder}/{folder}.gltf")
    objs = [o for o in bpy.data.objects if o not in before]; ms = sorted([o for o in objs if o.type == "MESH" and (want is None or want in o.name)], key=lambda o: o.name); ms = ms if pick is None else [ms[i] for i in pick]
    for o in ms:
        if ratio < 1: v = o.modifiers.new("d", "DECIMATE"); v.ratio = ratio
    bpy.context.view_layer.update(); c = INFO["props"][cell]
    P, N, U, F = from_objects(ms, uvmap=lambda U, o: np.stack([c[0] + np.clip(U[:, 0] % 1.0001, 0, 1) * c[2], c[1] + np.clip(U[:, 1] % 1.0001, 0, 1) * c[2]], -1))
    for o in objs: bpy.data.objects.remove(o, do_unlink=True)
    return P, N, U, F
def centred(m, y0=True): P, N, U, F = m; lo, hi = P.min(0), P.max(0); return P - [(lo[0] + hi[0]) / 2, lo[1] if y0 else (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], N, U, F
def fit(m, x, y, z=None): P, N, U, F = m; s = P.max(0) - P.min(0); k = np.array([x / s[0], y / s[1], (z or x) / s[2]]); return P * k, unit(N / k), U, F
def put(b, m, M=I4, tint=WHITE): b.add(*m, tint, M)
OAK = (1.42, 1.58, 1.6, 0); BLACK, STEEL, RUBBER = (.02, .02, .022, 0), (.45, .46, .47, 0), (.028, .028, .03, 0)

# ------------------------------------------------------------ the ball: 32 panels, real seams
def ball():
    R = Z["ball"]; ph = (1 + 5 ** .5) / 2; V = []
    for a, b, c in ((0, 1, 3 * ph), (1, 2 + ph, 2 * ph), (ph, 2, 2 * ph + 1)):
        for sa in (1, -1) if a else (1,):
            for sb in (1, -1):
                for sc in (1, -1): v = (a * sa, b * sb, c * sc); V += [v, (v[2], v[0], v[1]), (v[1], v[2], v[0])]
    V = unit(np.array(V, float)); D = V @ V.T; e = np.sort(D, 1)[:, -4]; near = [[j for j in range(60) if j != i and D[i, j] > e[i] - 1e-6] for i in range(60)]; faces = set()
    def walk(i, j, n): # follow the edge round a flat face
        path = [i, j]
        while len(path) < n:
            p, q = path[-2], path[-1]; best = None
            for k in near[q]:
                if k == p: continue
                nrm = unit(np.cross(V[q] - V[p], V[k] - V[q])); flat = max(abs(nrm @ (V[m] - V[q])) for m in path[:-1] + [k]); 
                if len(path) == 2 or flat < 1e-6: best = k if best is None or len(path) > 2 else best
            if best is None: return None
            path.append(best)
        return path if path[0] in near[path[-1]] else None
    for i in range(60):
        for j in near[i]:
            for k in near[j]:
                if k == i: continue
                nrm = np.cross(V[j] - V[i], V[k] - V[j]); path = [i, j, k]
                while True:
                    nx = [m for m in near[path[-1]] if m not in path and abs(unit(nrm) @ (V[m] - V[i])) < 1e-6]
                    if not nx: break
                    path.append(nx[0])
                if path[0] in near[path[-1]] and len(path) in (5, 6): faces.add(tuple(sorted(path))) or None
    faces = [list(f) for f in faces if len(f) in (5, 6)]; b = bag("ball@ball"); rng = np.random.default_rng(2)
    rings = [0, .0009, .0022, .0045, .009, .019, None]; assert len([f for f in faces if len(f) == 5]) == 12 and len(faces) == 32
    for f in faces:
        c = unit(V[f].mean(0)); u = unit(V[f[0]] - c * (V[f[0]] @ c)); v = np.cross(c, u); f = sorted(f, key=lambda i: math.atan2(V[i] @ v, V[i] @ u)); n = len(f); C = V[f]; m = 5; edge = []
        for i in range(n):
            for k in range(m): edge.append(unit(C[i] * (1 - k / m) + C[(i + 1) % n] * (k / m)))
        edge = np.array(edge); inner = C.mean(0) / np.linalg.norm(C.mean(0)); apo = min(np.linalg.norm(p - inner) for p in (unit(C[i] + C[(i + 1) % n]) for i in range(n))) * R; black = n == 5
        P, T_, K = [], [], []; W = n * m; spin = rng.uniform(0, 6.28); cu, su = math.cos(spin), math.sin(spin); off = rng.uniform(0, 1, 2)
        for d in rings:
            s = 0 if d is None else 1 - d / apo; dd = apo if d is None else d; hgt = -.00125 * math.exp(-(dd / .0014) ** 1.4) + .0009 * min(1, dd / .02) ** .7
            row = unit(inner * (1 - s) + edge * s) * (R + hgt); P.append(row if d is not None else row[:1]); g = (.30 if dd == 0 else .6 if dd < .001 else .9 if dd < .003 else 1)
            t = np.array([.022, .022, .024]) if black else np.array([.80, .785, .74]); t = t * (g if not black else (.7 + .3 * g)) + (np.array([.05, .04, .025]) * (1 - g) if not black else 0); T_.append(np.tile(np.append(t, 0), (len(P[-1]), 1)))
        P = np.vstack(P); T_ = np.vstack(T_); F = []
        for r in range(len(rings) - 2):
            for j in range(W): a, q = r * W + j, r * W + (j + 1) % W; F += [(a, q, q + W), (a, q + W, a + W)]
        last = (len(rings) - 2) * W; k = len(P) - 1; F += [(last + j, last + (j + 1) % W, k) for j in range(W)]; F = np.array(F); N = np.zeros_like(P); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        for i in range(3): np.add.at(N, F[:, i], fn)
        N = unit(N); x, y = P @ u / .11, P @ v / .11; U = np.stack([(x * cu - y * su) * .5 + off[0], (x * su + y * cu) * .5 + off[1]], -1); b.add(P, N, U, F, T_)

# ------------------------------------------------------------ 240-litre wheelie bin
GREEN = (.028, .062, .040, 0)
def wheelie():
    q = Z["bin"]; b = bag("bin.body@plain"); l = bag("bin.lid@plain"); w, d, bw, bd, h = q["w"], q["d"], q["bw"], q["bd"], q["h"]; g = GREEN
    at = lambda y: (bw + (w - bw) * y / h, bd + (d - bd) * y / h); ring = lambda y, o=0., r=.05: rounded(at(y)[0] + o, at(y)[1] + o, r, 5, y)
    ys = [.03, .06, .2, .45, .70, .86, .885, .90, .935]; off = [-.02, 0, 0, 0, 0, 0, .004, .014, .014]
    loft(b, [ring(y, o) for y, o in zip(ys, off)] + [ring(.965, .034, .055), ring(.985, .036, .055), ring(.993, .028, .05), ring(.993, .002, .045), ring(.94, -.012, .04)], tint=g, crease=(1, 5, 7, 8, 9, 12), cap=(True, False))
    loft(b, [ring(.94, -.012, .04), ring(.5, -.014, .04), ring(.1, -.016, .04)], tint=shade(g, .6), flip=True, crease=()); loft(b, [ring(.1, -.016, .04), [(0, .1, 0)] * 24], tint=shade(g, .4), flip=True)
    M = T(0, .0, 0) @ RX(-math.degrees(math.atan2(d - bd, h))) if False else I4
    face = lambda y, x=0, o=0.: T(x, y, at(y)[1] + o) @ RX(math.degrees(math.atan2(d - bd, h)))
    for x in (-.17, .17): box(b, (.028, .60, .012), face(.45, x), .005, (0, 3, 0), tint=g, skip="-z") # moulded ribs
    box(b, (.31, .028, .012), face(.77), .005, (3, 0, 0), tint=g, skip="-z"); box(b, (.31, .028, .012), face(.14), .005, (3, 0, 0), tint=g, skip="-z")
    paint = (.70, .69, .64, 0) # number 17, done with a brush
    for args in (((.022, .165, .002), face(.50, -.062, .003) @ RZ(1.5)), ((.05, .02, .002), face(.572, -.082, .003) @ RZ(38)), ((.105, .022, .002), face(.572, .045, .003) @ RZ(-1)), ((.022, .165, .002), face(.497, .062, .003) @ RZ(-17))): box(b, args[0], args[1], .0008, tint=paint, skip="-z")
    for sx in (-1, 1): # wheels
        for r0, tn in ((.1, RUBBER), (.062, (.10, .10, .105, 0))): lathe(b, [(0, -.026), (r0 - .012, -.026), (r0, -.014), (r0, .014), (r0 - .012, .026), (0, .026)], 22, T(sx * .245, .1, -bd - .035) @ RZ(90) @ S(1, 1.0 if r0 > .08 else 1.12, 1), tint=tn)
    tube(b, [(-.25, .1, -bd - .035), (.25, .1, -bd - .035)], .012, 8, tint=STEEL)
    zb = -d - .055; tube(b, curve([(-w * .8, h - .03, -d + .01), (-w * .8, h - .015, zb), (0, h - .012, zb - .004), (w * .8, h - .015, zb), (w * .8, h - .03, -d + .01)], 18), .015, 10, tint=shade(g, .85)); 
    for sx in (-.2, .2): box(b, (.05, .05, .06), T(sx, h - .005, -d - .03), .008, tint=g)
    # lid: hinge line at 0,0,0, reaches +z
    L = q["lid"]; W = w + .03; prof = lambda z, k: [(-W * k, 0, z), (-W * k, .02, z), (-W * .93 * k, .036, z), (-W * .5 * k, .05, z), (0, .055, z), (W * .5 * k, .05, z), (W * .93 * k, .036, z), (W * k, .02, z), (W * k, 0, z)]
    zs = [(-.012, .94, .3), (.02, .98, .8), (.08, 1, 1), (.32, 1, 1.12), (.56, 1, 1), (.625, .99, .85), (.655, .95, .35)]; loft(l, [[(x, y * kk, z) for x, y, _ in prof(0, k)] for z, k, kk in zs], tint=shade(g, 1.08), closed=False, flip=True, crease=(1, 5)); loft(l, [[(x, -.004 + y * kk * .82, z) for x, y, _ in prof(0, k * .985)] for z, k, kk in zs], tint=shade(g, .7), closed=False)
    box(l, (.34, .018, .04), T(0, .002, L + .02), .006, (3, 0, 0), tint=g); 
    for sx in (-.2, 0, .2): box(l, (.06, .035, .05), T(sx, .0, -.012), .008, tint=g)

# ------------------------------------------------------------ robot mower with a box of cuttings
def mower():
    b = bag("mower@plain"); w = bag("mower@wood"); g = bag("mower.grass@plain"); r, h = Z["mower"]["r"], Z["mower"]["h"]; body, trim = (.075, .08, .085, 0), (.62, .20, .03, 0)
    el = lambda a, c, y, n=28, cz=0: [(a * math.copysign(abs(math.cos(t)) ** .72, math.cos(t)), y, cz + c * math.copysign(abs(math.sin(t)) ** .72, math.sin(t))) for t in np.linspace(0, -2 * math.pi, n + 1)[:-1]]
    loft(b, [el(.235, .31, .035), el(.262, .345, .05), el(.268, .352, .085), el(.262, .345, .1)], tint=shade(body, .55), cap=(True, False), crease=(1,)); loft(b, [el(.272, .356, .098), el(.275, .36, .125), el(.258, .335, .165), el(.215, .28, .198), el(.17, .23, .212)], tint=body, crease=(1,)); loft(b, [el(.17, .23, .212), el(.165, .225, .216), el(.05, .07, .222)], tint=shade(body, .8), cap=(False, True))
    loft(b, [el(.2765, .3615, .112), el(.2765, .3615, .12)], tint=trim)
    for sx in (-1, 1): lathe(b, [(0, -.035), (.085, -.035), (.1, -.02), (.1, .02), (.085, .035), (0, .035)], 24, T(sx * .255, .1, -.13) @ RZ(90), tint=RUBBER); lathe(b, [(0, -.038), (.045, -.038), (.05, .0), (.045, .038), (0, .038)], 16, T(sx * .255, .1, -.13) @ RZ(90), tint=trim)
    for x in (-.05, .05): lathe(b, [(0, 0), (.009, .002), (0, .008)], 10, T(x, .15, .352) @ RX(70), tint=(.75, .8, .7, 0))
    q = Z["box"]; y0 = h - .012 # an old slatted fruit tub, strapped on
    n = 18
    for i in range(n):
        a = 360 * i / n; mid = (q["top"] + q["foot"]) / 2 + .006; wd = 2 * math.pi * q["top"] / n; box(w, (wd * .985, q["h"] - .01, .014), RY(a) @ T(0, y0 + q["h"] / 2, mid) @ RX(math.degrees(math.atan2(q["top"] - q["foot"], q["h"]))), .004, (0, 2, 0), 1, (2, 2), None, vary((1.25, 1.02, .72, 0), .16), "", PLANKS[i % len(PLANKS)])
    for y, rr in ((.06, .012), (.235, .012)): R_ = q["foot"] + (q["top"] - q["foot"]) * y / q["h"] + .015; lathe(b, [(R_, y0 + y - .011), (R_ + .0025, y0 + y - .011), (R_ + .0025, y0 + y + .011), (R_, y0 + y + .011)], 36, tint=(.20, .21, .22, 0))
    lathe(w, [(0, .02), (q["foot"], .02)], 20, T(0, y0, 0), (2, 2), shade((1, .85, .65, 0), .5)); R = np.random.default_rng(4); lathe(g, [(q["foot"] + .02, -.03), (q["foot"] * .75, .012), (q["foot"] * .4, .03), (0, .036)], 22, T(0, y0 + q["water"] - .1, 0), tint=(.055, .105, .02, 0), hard=80)
    for i in range(420): # cuttings
        a, rr = R.uniform(0, 6.28), math.sqrt(R.uniform(0, 1)) * (q["foot"] + .012); ln = R.uniform(.03, .07); M = T(math.cos(a) * rr, y0 + q["water"] - .1 + .036 * (1 - (rr / .24) ** 2) + R.uniform(0, .012), math.sin(a) * rr) @ RY(R.uniform(0, 360)) @ RX(R.uniform(-35, 20)); k = R.uniform(.6, 1.5); t = (.085 * k, .15 * k, .03 * k, 0) if R.uniform() < .8 else (.24 * k, .20 * k, .07 * k, 0); g.add([(-.003, 0, 0), (.003, 0, 0), (0, .006, ln)], [(0, 1, 0)] * 3, [(0, 0)] * 3, [(0, 2, 1)], t, M)
    tube(b, [(-.268, .115, .02), (-.29, .2, .02), (-q["top"] - .02, y0 + .23, .02)], .006, 6, tint=trim); tube(b, [(.268, .115, .02), (.29, .2, .02), (q["top"] + .02, y0 + .23, .02)], .006, 6, tint=trim)

# ------------------------------------------------------------ trampoline
def trampoline():
    b = bag("trampoline@plain"); q = Z["trampoline"]; r, h, pad = q["r"], q["h"], q["pad"]; n = 72; blue = (.035, .16, .26, 0)
    tube(b, [((r + pad - .03) * math.cos(a), h - .055, (r + pad - .03) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n + 1)], .023, 10, tint=STEEL)
    rows = []
    for rr, y in ((r - .012, h - .012), (r - .006, h + .008), (r + .05, h + .018), (r + .12, h + .016), (r + pad - .02, h + .006), (r + pad + .006, h - .02), (r + pad + .01, h - .055)): rows.append([(rr * math.cos(a), y + .005 * math.sin(a * 9) * (1 if r < rr < r + pad else 0) + .003 * math.sin(a * 23 + rr * 9), rr * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n + 1)[:-1]])
    loft(b, rows[::-1], tint=blue, flip=True); loft(b, [[(x * .998, y - .012, z * .998) for x, y, z in rows[1]], [(x * .998, y - .02, z * .998) for x, y, z in rows[4]]], tint=shade(blue, .4), flip=True)
    for i in range(8): a = math.radians(i * 45); box(b, (.016, .004, pad + .01), RY(-i * 45 + 90) @ T(0, h + .02, r + pad / 2), .001, (0, 0, 2), tint=(.6, .6, .55, 0), skip="-y")
    for i in range(3): # W legs
        a0 = math.radians(i * 120 + 28.6); f = lambda da, y, o=0: ((r + pad - .03 + o) * math.cos(a0 + da), y, (r + pad - .03 + o) * math.sin(a0 + da)); tube(b, curve([f(-.42, h - .06), f(-.41, .2, .02), f(-.36, .035, .03), f(-.2, .022, .03), f(0, .022, .03), f(.2, .022, .03), f(.36, .035, .03), f(.41, .2, .02), f(.42, h - .06)], 36), .02, 8, tint=STEEL)
        for da in (-.42, .42): x, _, z = f(da, 0); tube(b, [(x, h - .22, z), (x, h - .05, z)], .026, 8, tint=shade(STEEL, .8))

def rope_and_posts():
    b = bag("rope@wood"); n = 40 # one metre, two strands twisted; the game stretches it
    for s in (0, 1): tube(b, [(math.cos(a * 9 + s * math.pi) * .008, a / 6.2832, math.sin(a * 9 + s * math.pi) * .008) for a in np.linspace(0, 6.2832, n + 1)], .0105, 5, tex=(.25, .25), tint=(1.45, 1.2, .8, .3))
    k = bag("knot@wood"); 
    for i in range(3): tube(k, [((.10 - i * .004) * math.cos(a), i * .022 + .01 * math.sin(a * 2), (.10 - i * .004) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 19)], .0125, 6, tex=(.25, .25), tint=(1.45, 1.2, .8, .3))
    p = bag("post@plain"); tube(p, [(0, 0, 0), (0, .7, 0), (0, 1.4, 0), (0, 2.02, 0)], .026, 12, tint=(.36, .40, .38, 0)); lathe(p, [(.0, 2.05), (.02, 2.045), (.03, 2.02), (.03, 2.0), (.026, 2.0)][::-1], 12, tint=(.25, .28, .27, 0)); lathe(p, [(.06, 0), (.055, .02), (.03, .03), (.028, .08)], 14, tint=(.2, .2, .2, 0)); tube(p, [(-.05, 1.93, 0), (.05, 1.93, 0)], .008, 6, tint=STEEL)
    q = bag("peg@plain")
    for s in (-1, 1): box(q, (.011, .075, .006), T(0, -.012, s * .0045) @ RX(s * 4), .002, tint=(.62, .44, .22, 0))
    lathe(q, [(.0, -.006), (.007, -.006), (.007, .006), (0, .006)], 8, T(0, .0, 0) @ RZ(90), tint=STEEL)

def pictures():
    """The ball's skin and the washing, painted from nothing."""
    R = np.random.default_rng(9); n = 512; yy, xx = np.mgrid[0:n, 0:n]
    def noise(f, o=4):
        out = np.zeros((n, n))
        for k in range(o):
            g = R.normal(size=(f * 2 ** k, f * 2 ** k)); im = Image.fromarray(np.tile(g, (3, 3)).astype(np.float32)).resize((n * 3, n * 3), Image.BICUBIC); out += np.asarray(im)[n:2 * n, n:2 * n] / 2 ** k
        return (out - out.min()) / (out.max() - out.min())
    pts = R.uniform(0, n, (2600, 2)); cell = np.full((n, n), 1e9)
    for px, py in pts: # pebbled leather
        x0, y0 = int(px) - 12, int(py) - 12; X, Y = np.meshgrid(np.arange(x0, x0 + 25), np.arange(y0, y0 + 25)); d = np.hypot(X - px, Y - py); np.minimum.at(cell, (Y % n, X % n), d)
    bump = np.clip(1 - (cell / 7.5) ** 2, 0, 1) * .5; scr = Image.new("L", (n, n), 0); dr = ImageDraw.Draw(scr)
    for i in range(130): x, y, a, l = R.uniform(0, n), R.uniform(0, n), R.normal(.6, .5), R.uniform(8, 60); dr.line((x, y, x + math.cos(a) * l, y + math.sin(a) * l), fill=int(R.uniform(60, 220)), width=int(R.integers(1, 3)))
    scr = np.asarray(scr.filter(ImageFilter.GaussianBlur(.6)), float) / 255; h = bump * .6 - scr * .5 + noise(6) * .6; gx = np.roll(h, -1, 1) - np.roll(h, 1, 1); gy = np.roll(h, -1, 0) - np.roll(h, 1, 0)
    dirt = np.clip((noise(3, 5) - .5) * 3.2, 0, 1); green = np.clip((noise(4, 5) - .60) * 5, 0, 1); col = np.ones((n, n, 3)) * .97; col *= (1 - .18 * scr[..., None]); col = col * (1 - dirt[..., None] * .30) + np.array([.50, .40, .24]) * dirt[..., None] * .30; col = col * (1 - green[..., None] * .22) + np.array([.34, .44, .12]) * green[..., None] * .22
    Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(f"{WORK}/tex/ball_d.png"); rough = .44 + .22 * dirt + .2 * scr + .06 * noise(20); Image.fromarray((np.clip(np.dstack([.5 - gx * 1.1, .5 + gy * 1.1, rough]), 0, 1) * 255).astype(np.uint8)).save(f"{WORK}/tex/ball_nr.png")
    # washing: four pictures in one sheet. sheet: faded stripes; towel: bold stripes; shirt: plain with a number; pants: spots
    S_ = 1024; im = Image.new("RGB", (S_, S_), (236, 232, 222)); d = ImageDraw.Draw(im)
    for i in range(0, 512, 32): d.rectangle((i, 0, i + 9, 511), fill=(150, 178, 196)); d.rectangle((i + 14, 0, i + 15, 511), fill=(196, 120, 104))
    d.rectangle((0, 0, 511, 22), fill=(232, 228, 218)); d.rectangle((0, 490, 511, 511), fill=(232, 228, 218))
    for i, c in enumerate([(205, 92, 52), (238, 226, 198), (38, 96, 116), (238, 226, 198), (222, 160, 60), (238, 226, 198)] * 2): d.rectangle((512, i * 43, 767, i * 43 + 43), fill=c)
    d.rectangle((0, 512, 511, 1023), fill=(212, 158, 40)); d.rectangle((0, 512, 511, 548), fill=(28, 44, 84)); d.rectangle((0, 512, 92, 1023), fill=(28, 44, 84)); d.rectangle((420, 512, 511, 1023), fill=(28, 44, 84)); d.rectangle((92, 988, 420, 1023), fill=(28, 44, 84))
    d.ellipse((192, 660, 320, 784), fill=(28, 44, 84)); d.ellipse((226, 694, 286, 750), fill=(212, 158, 40)); d.polygon([(286, 722), (320, 722), (262, 900), (222, 900)], fill=(28, 44, 84)) # a big 9
    d.rectangle((512, 512, 1023, 1023), fill=(240, 238, 232)); d.rectangle((512, 512, 1023, 566), fill=(206, 54, 44))
    for i in range(9):
        for j in range(9): x, y = 536 + i * 58 + (29 if j % 2 else 0), 600 + j * 50; d.ellipse((x - 15, y - 15, x + 15, y + 15), fill=(206, 54, 44))
    a = np.asarray(im, float) / 255; yy, xx = np.mgrid[0:S_, 0:S_]; weave = .955 + .045 * np.sin(xx * math.pi / 2) * np.sin(yy * math.pi / 2); Image.fromarray((np.clip(a * weave[..., None], 0, 1) * 255).astype(np.uint8)).save(f"{WORK}/tex/wash_d.png")

pictures(); ball(); wheelie(); mower(); trampoline(); rope_and_posts()
put(bag("barrel@props"), fit(centred(model("wooden_bucket_02", "barrel", "wooden_bucket_02", .62)), 2 * (Z["barrel"]["top"] + .022), Z["barrel"]["h"] + .006), tint=OAK); put(bag("bucket@props"), fit(centred(model("wooden_bucket_01", "bucket", ratio=.6, pick=[0])), 2 * (Z["bucket"]["top"] + .018), Z["bucket"]["h"] + .006), tint=OAK)
put(bag("gnome@props"), fit(centred(model("garden_gnome", "gnome", ratio=.2)), .265, Z["gnome"]["h"], .22)); ty = centred(model("old_tyre", "tyre"), False)
P, N, U, F_ = ty; print("tyre as given", (P.max(0) - P.min(0)).round(3), "hole", np.sort(np.hypot(P[:, 0], P[:, 1]))[:3].round(3), np.sort(np.hypot(P[:, 0], P[:, 2]))[:3].round(3)); up = int(np.argmin(P.max(0) - P.min(0))); M = {0: RZ(90), 1: I4, 2: RX(90)}[up]; k = Z["tyre"]["out"] * 2 / (P.max(0) - P.min(0)).max(); put(bag("tyre@props"), ty, S(k) @ M)
print({k: (v.tris(), v.n) for k, v in TOYS.items()}, "total", sum(v.tris() for v in TOYS.values()), flush=True)

# ------------------------------------------------------------ soft shading: how much sky each point sees
b_n = lambda b: b.arrays()[1][:, 1]
OBJ = {}; mat = bpy.data.materials.new("w"); mat.use_nodes = True; mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.4, .4, .4, 1); q = .5 if ARG == "look" else float(ARG)
for n, b in TOYS.items(): OBJ[n] = to_blender(b, mat, SC); OBJ[n].hide_render = True
bpy.ops.mesh.primitive_plane_add(size=6); FL = bpy.context.object; fm = bpy.data.materials.new("floor"); fm.use_nodes = True; fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.35, .35, .35, 1); FL.data.materials.append(fm); w = bpy.data.worlds.new("w"); SC.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1); SC.cycles.samples = int(256 * q); AO = {}; t0 = time.time()
for toy in sorted({n.split("@")[0].split(".")[0] for n in TOYS}):
    group = [n for n in TOYS if n.split("@")[0].split(".")[0] == toy]; FL.hide_render = toy in ("ball", "tyre", "rope", "knot", "peg")
    for n in group:
        for m in group: OBJ[m].hide_render = toy == "bin" and m != n # the lid is shaded alone: it swings
        me = OBJ[n].data; a = me.color_attributes.new("bake", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = a; me.color_attributes.render_color_index = list(me.color_attributes).index(me.color_attributes["bake"]); OBJ[n].hide_render = False
        bpy.ops.object.select_all(action="DESELECT"); OBJ[n].select_set(True); bpy.context.view_layer.objects.active = OBJ[n]; bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS"); c = np.zeros(len(me.vertices) * 4, np.float32); me.color_attributes["bake"].data.foreach_get("color", c); ny = b_n(TOYS[n]); up = .5 * (1 + ny); AO[n] = np.clip(c.reshape(-1, 4)[:, 0] / (up + (1 - up) * (1 if FL.hide_render else .35)), 0, 1)
    for m in group: OBJ[m].hide_render = True
print("shaded", f"{time.time() - t0:.0f}s", {k: (round(float(v.min()), 2), round(float(v.mean()), 2)) for k, v in AO.items()}, flush=True)
g = Glb()
for n, b in TOYS.items(): P, N, U, F_, C = b.arrays(); C = C.copy(); C[:, :3] /= 1.6; name, kind = n.split("@"); a = AO[n]; g.mesh(name if kind != "wood" or name in ("rope", "knot") else name + ".wood", kind, P, N, U, F_, C, np.stack([a, a, a, np.ones_like(a)], -1))
g.save(f"{WORK}/out/toys_raw.glb")
if ARG == "look":
    from garden_look import look_toys
    look_toys(TOYS, OBJ, FL, SC, WORK)
