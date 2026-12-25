"""Step 2. The Back Garden: builds it, lights it with a real evening sky, bakes the light, writes the files.

   python tools/toss/garden.py PACKS WORK look g01 [samples]   a quick picture through a level's own camera
   python tools/toss/garden.py PACKS WORK bake [quality]       bake and write WORK/out/garden.glb and the light maps

Places and sizes come from lib/toss/sets/garden.json, the file the ball bounces off.
"""
import sys, os, json, math, time, io, contextlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE))
import numpy as np
from kit import *
import bpy
from mathutils import Vector

PACKS, WORK, MODE = sys.argv[1], sys.argv[2], sys.argv[3]
G = json.load(open(f"{ROOT}/lib/toss/sets/garden.json")); INFO = json.load(open(f"{WORK}/tex/info.json")); PLANKS = INFO["planks"]
os.makedirs(f"{WORK}/out", exist_ok=True)
quiet = lambda: contextlib.redirect_stdout(io.StringIO())
SUN_AZ, SUN_EL = math.radians(G["sun"]["az"]), math.radians(G["sun"]["el"]); SUNWARD = np.array([math.sin(SUN_AZ) * math.cos(SUN_EL), math.sin(SUN_EL), -math.cos(SUN_AZ) * math.cos(SUN_EL)])
F, H, SH, TR, KI = G["fence"], G["house"], G["shed"], G["tree"], G["kitchen"]; HZ = H["z"]

bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; SC.render.engine = "CYCLES"; SC.cycles.device = "CPU"; SC.render.threads_mode = "FIXED"; SC.render.threads = int(os.environ.get("THREADS", "2"))
BAGS = {}
def bag(name): return BAGS.setdefault(name, Bag(name))
#   name = material@zone. Zones let the game skip what a camera cannot see: n = the garden end, w and e = the side fences, t = the tree's leaves,
#   g = leaves on the ground, s = the house end, k = the kitchen, b = the houses beyond.

# ------------------------------------------------------------ paint and wood
BROWN = (0.86, 0.84, 0.80, 0); WORN = (0.74, 0.80, 0.90, 0); SAGE = (0.215, 0.275, 0.205, 0.94); CREAM = (0.72, 0.68, 0.58, 0.97); BLACK = (0.02, 0.02, 0.022, 0); STEEL = (0.42, 0.43, 0.44, 0); LEAD = (0.12, 0.125, 0.13, 0)
def plank(): return PLANKS[int(RNG.integers(len(PLANKS)))]
def wood(b, size, M=I4, grain=0, cuts=(0, 0, 0), tint=BROWN, bevel=0.004, skip="", spread=0.16): box(b, size, M, bevel, cuts, grain, (2.0, 2.0), None, vary(tint, spread), skip, plank())
def plain(b, size, M=I4, tint=CREAM, bevel=0.004, cuts=(0, 0, 0), skip=""): box(b, size, M, bevel, cuts, 0, (1, 1), None, tint, skip)

# ------------------------------------------------------------ fences
def fence(M, L, zone, lean=0.0, boards=True):
    """A run of closeboard fence along +x from 0 to L, its good side facing +z."""
    b = bag(f"wood@{zone}"); h = F["h"]; n = round(L / 1.83); w = L / n
    for i in range(n + 1): # posts with a little pyramid on top
        x = i * w; q = M @ T(x, 0, 0.012) @ RY(rnd(-1, 1)) @ RZ(rnd(-0.5, 0.5)); wood(b, (0.1, h + 0.06, 0.1), q @ T(0, (h + 0.06) / 2, 0), grain=1, cuts=(0, 5, 0), skip="-y", tint=shade(BROWN, 0.9))
        lathe(b, [(0.088, 0), (0.088, 0.02), (0.0, 0.06)], 4, q @ T(0, h + 0.06, 0) @ RY(45), (0.4, 0.4), shade(BROWN, 0.85))
    for i in range(n):
        x0 = i * w + 0.05; W = w - 0.1; a = rnd(.45, 1.0); tone = shade(tuple(BROWN[c] * (1 - a) + WORN[c] * a for c in range(3)) + (0,), rnd(0.84, 1.12)); k = round(W / 0.105); e = W / k; tip = rnd(-0.25, 0.25)
        P = M @ T(x0, 0, -0.012) @ RZ(tip)
        wood(b, (W, 0.15, 0.024), P @ T(W / 2, 0.075, -0.006), cuts=(3, 0, 0), tint=shade(tone, 0.72), skip="-y-z")
        for j in range(k):
            t = shade(tone, rnd(0.9, 1.1)); hh = h - 0.178 + rnd(-0.005, 0.005); a = RZ(rnd(-0.35, 0.35)) @ RY(-4.2)
            wood(b, (e + 0.030, hh, 0.011), P @ T(e * (j + 0.5), 0.140 + hh / 2, 0.012 + rnd(-0.002, 0.002)) @ a, grain=1, cuts=(0, 5, 0), tint=t, spread=0.12, skip="-z-y", bevel=0.003)
        wood(b, (W + 0.02, 0.03, 0.06), P @ T(W / 2, h - 0.018, 0.006), cuts=(3, 0, 0), tint=shade(tone, 1.05), skip="")
        nails = bag(f"plain@{zone}")
def build_fences():
    L = F["right"] - F["left"]; D = 6.5 - F["back"]
    fence(T(F["left"], 0, F["back"]), L, "n"); fence(T(F["left"], 0, 6.5) @ RY(90), D, "w"); fence(T(F["right"], 0, F["back"]) @ RY(-90), D, "e")

# ------------------------------------------------------------ shed
def build_shed():
    x0, x1 = SH["x"]; z0, z1 = SH["z"]; w, d = x1 - x0, z1 - z0; hf, hb = SH["front"], SH["back"]; b = bag("wood@n"); p = bag("plain@n"); e = 0.118
    M = T(x0, 0, z1)
    dx0, dx1, dh = 1.28, 2.04, 1.83; wx0, wx1, wy0, wy1 = 0.26, 0.94, 1.02, 1.62 # door and window on the front
    def shiplap(P, L, top0, top1, holes=(), cut=0.45):
        for i in range(30):
            y0, y1 = 0.06 + i * e, 0.06 + (i + 1) * e - 0.004
            if y0 > max(top0, top1): break
            spans = [(0, L)]
            for hx0, hx1, hy0, hy1 in holes:
                if y1 > hy0 and y0 < hy1: spans = [s for a, c in spans for s in ((a, min(c, hx0)), (max(a, hx1), c)) if s[1] - s[0] > 0.02]
            for a, c in spans:
                t = min(y1, min(top0 + (top1 - top0) * a / L, top0 + (top1 - top0) * c / L) if y1 > min(top0, top1) else y1); 
                if t - y0 < 0.02: continue
                wood(b, (c - a, t - y0, 0.018), P @ T((a + c) / 2, (y0 + t) / 2, 0) @ RX(-2.2), cuts=(max(0, round((c - a) / cut) - 1), 0, 0), tint=SAGE, spread=0.07, skip="-z", bevel=0.004)
    shiplap(M, w, hf, hf, [(dx0, dx1, 0, dh), (wx0, wx1, wy0, wy1)], 0.3); shiplap(M @ RY(90) @ T(0, 0, w), d, hf, hb, cut=0.22) # front, right side
    shiplap(M @ T(0, 0, -d) @ RY(-90), d, hb, hf, cut=0.16) # left side, the one the sun is on
    for x, z in ((0, 0), (w, 0), (0, -d)): wood(b, (0.055, hf - 0.02 if z == 0 else hb - 0.02, 0.055), M @ T(x, (hf if z == 0 else hb) / 2, z + 0.004), grain=1, cuts=(0, 5, 0), tint=shade(SAGE, 0.82), skip="-y")
    # door: tongue and groove, three ledges, a brace, T hinges and a hasp
    n = 6; dw = dx1 - dx0
    for i in range(n): wood(b, (dw / n - 0.004, dh - 0.03, 0.02), M @ T(dx0 + dw * (i + 0.5) / n, 0.07 + (dh - 0.03) / 2, 0.012), grain=1, cuts=(0, 5, 0), tint=shade(SAGE, 0.93), spread=0.05, skip="-z")
    for y in (0.3, 0.98, 1.62): wood(b, (dw - 0.08, 0.1, 0.018), M @ T((dx0 + dx1) / 2, y, 0.031), cuts=(1, 0, 0), tint=shade(SAGE, 0.86), skip="-z")
    wood(b, (0.92, 0.085, 0.017), M @ T((dx0 + dx1) / 2, 0.64, 0.031) @ RZ(43), cuts=(2, 0, 0), tint=shade(SAGE, 0.86), skip="-z")
    for y in (0.3, 1.62): plain(p, (0.36, 0.028, 0.006), M @ T(dx1 - 0.17, y, 0.044), BLACK, 0.002); plain(p, (0.03, 0.12, 0.008), M @ T(dx1 + 0.02, y, 0.03), BLACK, 0.002)
    plain(p, (0.13, 0.035, 0.008), M @ T(dx0 + 0.01, 1.05, 0.04), STEEL, 0.002); lathe(p, [(0, -0.012), (0.024, -0.012), (0.024, 0.012), (0, 0.012)], 12, M @ T(dx0 - 0.02, 1.0, 0.058) @ RX(90), tint=(0.62, 0.42, 0.13, 0))
    for (cx, cy, sx, sy) in ((dx0 - 0.03, dh / 2, 0.06, dh + 0.08), (dx1 + 0.03, dh / 2, 0.06, dh + 0.08), ((dx0 + dx1) / 2, dh + 0.045, dw + 0.12, 0.06)): wood(b, (sx, sy, 0.03), M @ T(cx, cy + 0.03, 0.016), grain=1 if sy > sx else 0, cuts=(0, 4, 0) if sy > sx else (2, 0, 0), tint=shade(SAGE, 0.8), skip="-z")
    # window: dark glass, a frame, a cross bar
    ww, wh, cx, cy = wx1 - wx0, wy1 - wy0, (wx0 + wx1) / 2, (wy0 + wy1) / 2; sheet(bag("glass@n"), (x0 + wx0, wy0, z1 - 0.012), (ww, 0, 0), (0, wh, 0), 2, 2, tint=(0.03, 0.035, 0.04, 1))
    for (x, y, sx, sy) in ((cx, wy0 - 0.02, ww + 0.1, 0.05), (cx, wy1 + 0.02, ww + 0.1, 0.05), (wx0 - 0.02, cy, 0.05, wh + 0.02), (wx1 + 0.02, cy, 0.05, wh + 0.02), (cx, cy, 0.03, wh)): wood(b, (sx, sy, 0.04), M @ T(x, y, 0.012), grain=0 if sx > sy else 1, cuts=(1, 1, 0), tint=CREAM, spread=0.04, skip="-z")
    wood(b, (ww + 0.18, 0.03, 0.09), M @ T(cx, wy0 - 0.055, 0.035), cuts=(2, 0, 0), tint=CREAM, spread=0.03, skip="-z")
    # roof: boards, felt that turns down over the edge, two battens
    o = SH["over"]; run = d + 2 * o; tilt = math.degrees(math.atan2(hf - hb, d)); R = M @ T(w / 2, (hf + hb) / 2 + 0.015, -d / 2) @ RX(-tilt) ; f = bag("felt@n")
    box(f, (w + 2 * o + 0.02, 0.022, run + 0.02), R @ T(0, 0.018, 0), 0.01, (8, 0, 6), 0, (1.2, 1.2), (0, 0)); 
    wood(b, (w + 2 * o, 0.1, 0.022), M @ T(w / 2, hf - 0.012, o + 0.002), cuts=(6, 0, 0), tint=shade(SAGE, 0.8), skip=""); 
    for sx in (-1, 1): wood(b, (0.022, 0.1, run), R @ T(sx * (w / 2 + o), -0.03, 0), grain=2, cuts=(0, 0, 5), tint=shade(SAGE, 0.8))
    plain(p, (w + 0.3, 0.07, d + 0.3), M @ T(w / 2, 0.0, -d / 2), (0.2, 0.19, 0.17, 0), 0.01, (6, 0, 0), "-y") # slab it stands on

# ------------------------------------------------------------ tree
LEAF = {  # tip, widest, stem of real leaves on the "broad" sheet, in 0..1 (y down): outline points going round
    "a": [(.145, .05), (.245, .12), (.262, .19), (.165, .262), (.055, .19), (.065, .12)], "b": [(.38, .125), (.475, .19), (.505, .27), (.425, .345), (.322, .27), (.335, .19)],
    "c": [(.165, .315), (.265, .40), (.31, .51), (.18, .605), (.033, .51), (.07, .40)], "d": [(.525, .385), (.575, .445), (.586, .505), (.535, .558), (.464, .505), (.48, .44)],
    "e": [(.35, .63), (.385, .685), (.395, .73), (.355, .768), (.302, .73), (.315, .68)], "f": [(.59, .61), (.695, .69), (.745, .79), (.62, .90), (.487, .81), (.51, .70)], "g": [(.12, .68), (.20, .73), (.235, .82), (.15, .90), (.055, .83), (.065, .74)],
}
def leaf(b, M, kind, size, tint, cup=0.18, lite=False):
    pts = np.array(LEAF[kind]); s = INFO["leaves"]["broad"]; U = np.stack([s[0] + pts[:, 0] * s[2], s[1] + (1 - pts[:, 1]) * s[2]], -1)
    q = pts - pts[3]; k = size / np.linalg.norm(pts[0] - pts[3]); ax = unit(pts[0] - pts[3]); perp = np.array([-ax[1], ax[0]]); y = q @ ax * k; x = q @ perp * k
    if lite: # half the points: a folded diamond
        m = lambda v: np.array([v[0], (v[1] + v[2]) / 2, v[3], (v[4] + v[5]) / 2]); U = m(U); x, y = m(x), m(y); P = np.stack([x * 1.15, np.abs(x) * cup * 2 - (y / size) ** 2 * size * 0.25, y], -1); N = unit(np.stack([-np.sign(np.round(x, 5)) * cup * 1.6, np.ones(4), np.zeros(4)], -1)); b.add(P, N, U, [(0, 1, 3), (1, 2, 3)], tint, M); return
    P = np.stack([x, np.abs(x) * cup * 2 - (y / size) ** 2 * size * 0.25, y], -1); N = unit(np.stack([-np.sign(x) * cup * 1.6, np.ones(6), np.zeros(6)], -1)); b.add(P, N, U, [(0, 1, 5), (1, 2, 5), (5, 2, 4), (2, 3, 4)], tint, M)
ROUND = {  # the same leaves, traced closely: tip, down the right side to the stem, up the left side (pixels of 768)
    "a": [(108, 28), (150, 50), (176, 90), (203, 132), (205, 174), (178, 200), (126, 204), (78, 200), (44, 178), (40, 130), (58, 92), (84, 52)], "g": [(86, 518), (124, 524), (158, 552), (184, 592), (184, 632), (154, 672), (116, 682), (76, 678), (44, 650), (36, 610), (46, 566), (62, 532)],
    "c": [(130, 242), (164, 266), (200, 314), (234, 368), (238, 410), (222, 444), (140, 466), (58, 462), (28, 438), (24, 392), (52, 332), (96, 274)], "f": [(456, 472), (498, 492), (542, 536), (578, 592), (574, 630), (544, 662), (478, 686), (404, 678), (370, 650), (367, 602), (382, 556), (416, 502)],
}
def dropped(b, M, kind, size, tint, curl, cup, twist):
    """A leaf that has been on the ground a day or two: twelve points round, a midrib, dried into a curl."""
    p = np.array(ROUND[kind], float) / 768; s = INFO["leaves"]["broad"]; tip, stem = p[0], p[6]; ax = unit(stem - tip); perp = np.array([-ax[1], ax[0]]); L = np.linalg.norm(stem - tip); rib = [tip + ax * L * t for t in (.22, .42, .62, .82)]
    pts = np.array(list(p) + rib); U = np.stack([s[0] + pts[:, 0] * s[2], s[1] + (1 - pts[:, 1]) * s[2]], -1); q = (pts - tip) / L; y = q @ ax; x = q @ perp
    z = curl * (y - .45) ** 2 + cup * np.abs(x) ** 1.4 * (1 + .5 * np.sign(x) * twist) + twist * x * (y - .5) * .5; P = np.stack([x, z - z.min(), y - .5], -1) * size
    F = [(0, 1, 12), (1, 2, 12), (2, 13, 12), (2, 3, 13), (3, 14, 13), (3, 4, 14), (4, 15, 14), (4, 5, 15), (5, 6, 15), (0, 12, 11), (11, 12, 10), (10, 12, 13), (10, 13, 9), (9, 13, 14), (9, 14, 8), (8, 14, 15), (8, 15, 7), (7, 15, 6)]
    F = [f if np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]])[1] > 0 else (f[0], f[2], f[1]) for f in F]; N = np.zeros_like(P)
    for f in F: n = np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]); N[list(f)] += n
    b.add(P, unit(N), U, F, tint, M)
def look(d, roll=0):
    """A turn that points +z along d."""
    z = unit(d); x = unit(np.cross((0, 1, 0), z) if abs(z[1]) < 0.98 else (1, 0, 0)); m = np.eye(4); m[:3, 0] = x; m[:3, 1] = np.cross(z, x); m[:3, 2] = z; return m @ RZ(roll)
def build_tree():
    b = bag("bark@n"); x, z = TR["at"]; r = TR["r"]; h = TR["h"]; hs = np.array([0, .06, .18, .4, .8, 1.3, 1.9, 2.5, 3.0, h]); rs = r * np.array([1.75, 1.45, 1.22, 1.08, 1.0, .97, .96, 1.05, .98, .8])
    pts = np.stack([x + 0.05 * np.sin(hs * 1.1), hs, z + 0.03 * np.sin(hs * 1.9 + 1)], -1); tube(b, pts, rs, 18, tex=(0.55, 0.7), wob=0.07, tint=(1, 1, 1, 0))
    bf, bt, br = np.array(TR["branch"]["from"]), np.array(TR["branch"]["to"]), TR["branch"]["r"]
    main = curve([bf + (0, -0.1, 0), bf * .7 + bt * .3 + (0, .02, 0), bf * .35 + bt * .65 + (0, .02, 0), bt, bt + (0.5, 0.12, 0.2)], 14); tube(b, main, np.linspace(br * 1.5, br * 0.5, 15), 10, tex=(0.5, 0.7), wob=0.06)
    limbs = [([x, h - .2, z], [x - .5, 3.9, z + .3], [x - 1.2, 4.5, z + .8], .1), ([x, h - .3, z], [x + .2, 4.2, z - .3], [x + .8, 5.0, z - .2], .11), ([x, h - .4, z], [x - .6, 3.7, z - .5], [x - 1.5, 4.0, z - .9], .085), ([x + .02, 2.6, z], [x - .4, 3.1, z + .7], [x - .7, 3.45, z + 1.7], .075)]
    twigs = [main[8:]]
    for a, c, e, w in limbs: q = curve([a, c, e], 8); tube(b, q, np.linspace(w, w * .45, 9), 8, tex=(0.5, 0.7), wob=0.05); twigs.append(q[3:])
    L = bag("leaf@t"); R = np.random.default_rng(3); kinds = list("abcdfg")
    def spray(p, d, n, size):
        """A drooping twig with leaves down both sides."""
        q = curve([p, p + d * .5 + (0, -.02, 0), p + d + (0, -.18 * np.linalg.norm(d), 0)], 6); tube(b, q[::2], np.linspace(.009, .003, 4), 3, tex=(.3, .3))
        for i in range(n):
            t = (i + 1) / n * 5.99; j = int(t); c = q[j] + (q[j + 1] - q[j]) * (t - j); side = 1 if i % 2 else -1; g = unit(d + np.cross(d, (0, 1, 0)) * side * 1.1 + (0, R.uniform(-.9, -.1), 0) + R.normal(0, .25, 3))
            a = R.uniform(0, 1); tone = (1.05, .95, .62, 0) if a < .24 else (.78, .9, .55, 0); leaf(L, T(*c) @ look(g, R.uniform(-50, 50)), kinds[int(R.integers(6))], size * R.uniform(.7, 1.15), vary(tone, .2))
    for k, q in enumerate(twigs):
        for i in range(len(q) * (5 if k == 0 else 11)): # thicker towards the ends, and side branches carry more
            p = q[min(len(q) - 1, int(len(q) * R.uniform(0, 1) ** .7))]; a = R.uniform(0, 2 * math.pi); d = np.array([math.cos(a), R.uniform(-.35, .45), math.sin(a)]) * R.uniform(.35, .85)
            spray(p + R.normal(0, .02, 3), d, int(R.integers(8, 13)), .1)
            if k and R.uniform() < .55: e = p + d * R.uniform(.5, .9); g = unit(d + R.normal(0, .8, 3)) * R.uniform(.3, .55); spray(e, g, int(R.integers(7, 12)), .095)
    fallen(R)
def fallen(R):
    """Leaves that have come down: on the lawn, thickest under the tree, a few on the slabs."""
    L = bag("leaf@g"); x, z = TR["at"]
    for i in range(300):
        if i < 170: a, r = R.uniform(0, 6.28), abs(R.normal(0, 1.7)) + .25; px, pz = x + math.cos(a) * r + .5, z + math.sin(a) * r + .9
        elif i < 260: px, pz = R.uniform(-4, 4), R.uniform(-5.4, 3.6)
        else: px, pz = R.uniform(-4, 4), R.uniform(3.8, 6.4) if R.uniform() < .5 else 6.35
        if not (-4.1 < px < 4.1 and -6.1 < pz < 6.42) or (SH["x"][0] - .1 < px < SH["x"][1] + .1 and pz < SH["z"][1] + .05): continue
        lawn = pz < G["lawn"]["z"][1]; tone = [(1.5, .82, .35, 0), (1.35, 1.05, .4, 0), (1.0, .55, .3, 0), (1.1, 1.1, .5, 0)][int(R.integers(4))]
        dropped(L if lawn else bag("leaf@s"), T(px, (.030 if lawn else .004) + R.uniform(0, .012), pz) @ RY(R.uniform(0, 360)) @ RX(R.uniform(-14, 14)) @ RZ(R.uniform(-18, 18)), "agcf"[int(R.integers(4))], R.uniform(.055, .085), vary(tone, .2), curl=R.uniform(-.1, .75), cup=R.uniform(.05, .75), twist=R.uniform(-.8, .8))

# ------------------------------------------------------------ patio
def build_patio():
    b = bag("slab@s"); (x0, x1), (z0, z1) = G["patio"]["x"], G["patio"]["z"]; n, m = 14, 5; w, d = (x1 - x0) / n, (z1 - 0.1 - z0) / m; z0 += 0.1
    for i in range(n):
        for j in range(m):
            u, v = (.126, .377, .627, .878)[int(RNG.integers(4))], (.121, .370, .620, .871)[int(RNG.integers(4))]; k = rnd(.84, 1.12); t = (k * rnd(.97, 1.03), k, k * rnd(.95, 1.03), 0); q = T(x0 + w * (i + .5), -.022 + rnd(-.002, .0018), z0 + d * (j + .5)) @ RX(rnd(-.18, .18)) @ RZ(rnd(-.18, .18))
            box(b, (w - .011, .044, d - .011), q @ RY(180 * int(RNG.integers(2))), .006, (2, 0, 2), 0, (w / .213, w / .213), (u, 1 - v - (.022 + (d - .011) / 2) * .213 / w), t, "-y")
    sheet(bag("soil@s"), (x0, -.016, z0 - .1), (x1 - x0, 0, 0), (0, 0, z1 - z0 + .1), 24, 8, (.8, .8), tint=(.75, .95, .5, 0), flip=True)
    e = bag("brick@s"); N = round((x1 - x0) / .075) # a row of bricks on edge where the slabs meet the lawn
    for i in range(N): k = rnd(.7, 1.15); box(e, (.066, .06, .1), T(x0 + (i + .5) * (x1 - x0) / N, -.02 + rnd(-.003, .004), z0 - .05) @ RY(rnd(-1.2, 1.2)), .005, (0, 0, 0), 2, (1.5, 1.5), (rnd(), .013 + int(RNG.integers(20)) / 20), (k, k * .98, k * .95, 0), "-y")

# ------------------------------------------------------------ beds, soil and plants
def imported(folder):
    before = set(bpy.data.objects)
    with quiet(): bpy.ops.import_scene.gltf(filepath=f"{PACKS}/model_{folder}/{folder}.gltf")
    return [o for o in bpy.data.objects if o not in before]
CACHE = {}
def model(key, folder, want=None, cell=None, sheet_="props", ratio=1.0, pick=None):
    """A free model → arrays standing on the ground at 0,0,0, its texture places moved onto the shared sheet."""
    k = (key, want, ratio)
    if k in CACHE: return CACHE[k]
    objs = imported(folder); ms = [o for o in objs if o.type == "MESH" and (want is None or any(w in o.name for w in want.split("|")))]; ms.sort(key=lambda o: o.name)
    if pick is not None: ms = [ms[i] for i in pick]
    for o in ms:
        if ratio < 1:
            v = o.modifiers.new("d", "DECIMATE"); v.ratio = ratio
    bpy.context.view_layer.update(); s = INFO[sheet_]
    def place(U, o):
        c = s[cell(o) if callable(cell) else (cell or key)]; q = U - np.floor(U.min(0) + 1e-4) * (U.max(0) > 1.001); return np.stack([c[0] + np.clip(q[:, 0], 0, 1) * c[2], c[1] + np.clip(q[:, 1], 0, 1) * c[2]], -1)
    P, N, U, Fc = from_objects(ms, uvmap=place); 
    for o in objs: bpy.data.objects.remove(o, do_unlink=True)
    P = P - [(P[:, 0].min() + P[:, 0].max()) / 2, P[:, 1].min(), (P[:, 2].min() + P[:, 2].max()) / 2]; CACHE[k] = (P, N, U, Fc); return CACHE[k]
def put(b, m, M, tint=WHITE): P, N, U, Fc = m; b.add(P, N, U, Fc, tint, M)

def bush(b, stem, at, r, h, n, tone, size=.075, seed=1, kinds="abcdfg", dense=.5):
    """A round bush: bare stems inside, leaves on its skin."""
    R = np.random.default_rng(seed); at = np.asarray(at, float)
    for i in range(7): a = R.uniform(0, 6.28); e = at + (math.cos(a) * r * .6, h * R.uniform(.55, .9), math.sin(a) * r * .6); tube(stem, curve([at, at * .5 + e * .5 + R.normal(0, .03, 3), e], 5), np.linspace(.012, .004, 6), 4, tex=(.3, .3))
    for i in range(n):
        u = R.uniform(-.25, 1); a = R.uniform(0, 6.28); s = math.sqrt(max(0, 1 - u * u)); d = np.array([math.cos(a) * s, u, math.sin(a) * s]); k = R.uniform(dense, 1.02) ** .5 * (1 + .12 * math.sin(a * 3 + seed) + .1 * math.sin(a * 5 + u * 7)); p = at + d * [r * k, h * .52 * k, r * k] + (0, h * .46, 0)
        dark = .45 + .55 * k * (.6 + .4 * max(0, d[1])); leaf(b, T(*p) @ look(unit(d * .8 + (0, .1, 0) + R.normal(0, .45, 3)), R.uniform(-60, 60)), kinds[int(R.integers(len(kinds)))], size * R.uniform(.75, 1.25), shade(vary(tone, .16), dark), lite=True)
def build_beds():
    b = bag("soil@n"); w = bag("wood@n"); lf = bag("leaf@n"); lw = bag("leaf@w"); st = bag("bark@n"); R = np.random.default_rng(11)
    for q in G["beds"]:
        (x0, x1), (z0, z1) = q["x"], q["z"]; nx, nz = max(3, round((x1 - x0) / .16)), max(3, round((z1 - z0) / .16)); xs, zs = np.linspace(x0, x1, nx + 1), np.linspace(z0, z1, nz + 1); X, Z = np.meshgrid(xs, zs, indexing="ij")
        edge = np.minimum.reduce([(X - x0 + .1) / .25, (x1 - X) / .16, (Z - z0 + .1) / .25, (z1 - Z) / .16]).clip(0, 1); Y = .01 + .05 * edge + R.normal(0, .009, X.shape) * edge; P = np.stack([X, Y, Z], -1).reshape(-1, 3); W = nz + 1; Fs = [t for i in range(nx) for j in range(nz) for a in [i * W + j] for t in ((a, a + 1, a + W + 1), (a, a + W + 1, a + W))]
        gx, gz = np.gradient(Y, xs, zs); N = unit(np.stack([-gx, np.ones_like(X), -gz], -1)).reshape(-1, 3); b.add(P, N, P[:, [0, 2]] / .7, Fs, (.95, .95, .95, 0))
    # split-log edging
    def edging(a, c, n):
        a, c = np.array(a, float), np.array(c, float); ang = math.degrees(math.atan2(c[0] - a[0], c[1] - a[1]))
        for i in range(n): p = a + (c - a) * (i + .5) / n; hh = .1 + rnd(-.02, .022); M = T(p[0], -.005, p[1]) @ RY(ang) @ RZ(rnd(-3, 3)) @ RX(rnd(-3, 3)); lathe(w, [(.036, 0), (.037, hh - .006), (.031, hh)], 8, M, (.16, .5), shade(BROWN, rnd(.7, 1.1)), 40); lathe(w, [(.031, hh), (0, hh + .002)], 8, M, (.16, .5), shade(BROWN, rnd(.28, .42)), 40) # sawn tops go dark with rain
    b0, b1 = G["beds"]; edging((b0["x"][1], b0["z"][1]), (b0["x"][1], b1["z"][1]), 98); edging((b0["x"][0] + .08, b0["z"][1]), (b0["x"][1], b0["z"][1]), 8); edging((b1["x"][0], b1["z"][1]), (b1["x"][1], b1["z"][1]), 66)
    # bushes, ferns, flowers
    green, lime, deep, rust = (.75, .95, .5, 0), (1.0, 1.15, .5, 0), (.42, .62, .42, 0), (1.25, .7, .35, 0)
    for i, (x, z, r, h, n, t) in enumerate([(-3.9, -5.6, .46, 1.05, 560, deep), (-3.92, -4.55, .36, .72, 400, lime), (-3.9, -3.1, .4, .86, 460, green), (-3.92, -1.55, .36, .62, 360, deep), (-3.9, -.3, .34, .74, 380, rust), (-3.93, 1.05, .33, .6, 330, green), (-2.75, -5.95, .36, .8, 420, green), (.9, -5.95, .33, .78, 380, deep), (-.45, -5.95, .3, .56, 300, rust)]): bush(lw if x < -3.5 else lf, st, (x, .04, z), r, h, n, t, seed=i + 2, size=.07 if i % 2 else .08)
    fern = [model(f"fern{k}", "fern_02", cell="fern", sheet_="leaves", pick=[k], ratio=.36) for k in (0, 1, 2)]; gaz = [model(f"gaz{k}", "flower_gazania", cell="gazania", sheet_="leaves", pick=[k], ratio=.32) for k in (3, 4, 5, 6)]; per = [model(f"per{k}", "periwinkle_plant", cell="wax", sheet_="leaves", pick=[k], ratio=.24) for k in (1, 3, 5)]
    for x, z, s, k in [(-3.72, -5.05, .8, 1), (-3.75, -3.85, .72, 0), (-1.95, -5.86, .85, 1), (.2, -5.88, .75, 0), (-3.72, -2.35, .7, 2), (-1.1, -5.84, .6, 2)]: put(lw if x < -3.5 else lf, fern[k], T(x, .04, z) @ RY(R.uniform(0, 360)) @ S(s), vary((1.0, 1.05, .8, 0), .1))
    for x, z in [(-3.68, -4.2), (-3.7, -2.85), (-3.66, -1.95), (-3.7, -.95), (-3.66, .35), (-3.68, .72), (-2.35, -5.8), (-1.5, -5.78), (-.1, -5.8), (.55, -5.8), (-3.68, -1.2)]: put(lw if x < -3.5 else lf, gaz[int(R.integers(4))], T(x + R.normal(0, .02), .045, z) @ RY(R.uniform(0, 360)) @ S(R.uniform(.62, .85)))
    for x, z in [(-3.7, -3.45), (-3.68, -.62), (-3.72, .1), (-3.05, -5.8), (-.75, -5.8), (1.05, -5.75)]: put(lw if x < -3.5 else lf, per[int(R.integers(3))], T(x, .04, z) @ RY(R.uniform(0, 360)) @ S(R.uniform(.95, 1.25)))
    # a climber that has got hold of the fence behind the tree, and one by the shed
    def climb(M, W, HH, n, seed, tone, lf=lf):
        R = np.random.default_rng(seed); vines = []
        for k in range(9): x = W * (.35 + .3 * R.uniform()); to = W * (k + .5) / 9; vines.append(np.clip(curve([(x + (to - x) * t ** .8 + R.normal(0, .07) * (t > 0), HH * t * R.uniform(.92, 1.08), 0) for t in (0, .2, .45, .7, 1)], 16), 0, None))
        for v in vines: tube(st, (v @ M[:3, :3].T) + M[:3, 3] + 0, np.linspace(.011, .004, 17), 4, tex=(.3, .6))
        for i in range(n):
            v = vines[int(R.integers(9))]; t = R.uniform(.12, 1) ** .7 * 15.9; j = int(t); p = v[j] + (v[j + 1] - v[j]) * (t - j) + [R.normal(0, .09), R.normal(0, .08), R.uniform(.015, .075)]
            if p[1] < .1: continue
            leaf(lf, M @ T(*p) @ look((R.normal(0, .5), -.9 + R.normal(0, .3), .35), R.uniform(-35, 35)) @ RX(-28), "bcdf"[int(R.integers(4))], R.uniform(.06, .105), shade(vary(tone, .22), .55 + p[2] * 6), lite=True)
    climb(T(-2.9, .05, F["back"] + .045), 2.3, 1.75, 620, 5, (.62, .85, .42, 0)); climb(T(F["left"] + .045, .05, -1.9) @ RY(90), 1.7, 1.7, 480, 8, (.95, .8, .38, 0), lw); climb(T(F["right"] - .045, .05, -4.4) @ RY(-90), 1.1, 1.5, 300, 9, (.7, .95, .45, 0))

# ------------------------------------------------------------ house
def build_house():
    b = bag("brick@s"); p = bag("plain@s"); g = bag("glass@s"); x0, x1 = H["x"]; W, D, O = H["window"], H["door"], H["opening"]; ho = lambda q: (q["x"][0] - x0, q["x"][1] - x0, q["y"][0], q["y"][1]); rev = .13
    sheet(b, (x0, 0, HZ), (x1 - x0, 0, 0), (0, H["h"], 0), 30, 19, (1.5, 1.5), (0, .0), holes=[ho(W), ho(D)] + [ho(u) for u in H["upper"]], flip=True)
    for q in [W, D] + H["upper"]: # the depth of the wall round every hole
        (a, c), (e, f) = q["x"], q["y"]; k = dict(tex=(1.5, 1.5), tint=(.95, .95, .95, 0))
        sheet(b, (a, e, HZ), (0, f - e, 0), (0, 0, rev), 5, 1, **k, flip=False); sheet(b, (c, e, HZ), (0, 0, rev), (0, f - e, 0), 1, 5, **k); sheet(b, (a, f, HZ), (0, 0, rev), (c - a, 0, 0), 1, 5, **k)
        n = round((c - a + .2) / .075) # soldier course over the hole
        for i in range(n): t = rnd(.8, 1.15); box(b, (.066, .215, .03), T(a - .1 + (i + .5) * (c - a + .2) / n, f + .112, HZ - .004), .004, (0, 0, 0), 1, (1.5, 1.5), (rnd(), .013 + int(RNG.integers(20)) / 20), (t, t * .97, t * .95, 0), "+z")
        if e > .1: box(bag("slab@s"), (c - a + .16, .07, .2), T((a + c) / 2, e - .035, HZ + .02) @ RX(4), .008, (6, 0, 0), 0, (9, 9), (.377, .378), (1.1, 1.08, 1.05, 0), "+z") # stone sill
    white = (.80, .79, .76, 0); fz = HZ + .09
    def frame(a, c, e, f, t=.055, z=fz, dep=.06, B=p, M=I4, tone=white):
        for (cx, cy, sx, sy) in (((a + c) / 2, e + t / 2, c - a, t), ((a + c) / 2, f - t / 2, c - a, t), (a + t / 2, (e + f) / 2, t, f - e - 2 * t), (c - t / 2, (e + f) / 2, t, f - e - 2 * t)): plain(B, (sx, sy, dep), M @ T(cx, cy, z), tone, .006, (max(0, round(sx / .3) - 1), max(0, round(sy / .3) - 1), 0))
    pane = lambda a, c, e, f, z=fz, t=(.05, .06, .07, .25), B=g, n=3: sheet(B, (a, e, z), (c - a, 0, 0), (0, f - e, 0), n, n, tint=t, flip=True)
    # kitchen window: a fixed light on one side, an opened one on the other
    (a, c), (e, f) = W["x"], W["y"]; frame(a, c, e, f); mx = O["x"][0] - .025; plain(p, (.06, f - e - .1, .06), T(mx, (e + f) / 2, fz), white, .006, (0, 3, 0)); pane(a + .05, mx - .02, e + .05, f - .05)
    sm = T(O["x"][1], 0, HZ + .03) @ RY(180 - H["sash"]); sw = O["x"][1] - O["x"][0]; frame(0, sw, O["y"][0], O["y"][1], .045, 0, .04, M=sm); q = Bag("t"); pane(.04, sw - .04, O["y"][0] + .04, O["y"][1] - .04, 0, B=q); A = q.arrays(); g.add(A[0], A[1], A[2], A[3], A[4], sm); plain(p, (.13, .018, .02), sm @ T(sw - .02, (e + f) / 2, -.03), STEEL, .003)
    # patio doors, curtains drawn back behind them
    (a, c), (e, f) = D["x"], D["y"]; m = (a + c) / 2
    for s0, s1 in ((a, m), (m, c)): frame(s0, s1, .02, f, .085); pane(s0 + .08, s1 - .08, .1, f - .08)
    for s in (-1, 1): plain(p, (.022, .2, .05), T(m + s * .045, 1.02, HZ + .05), STEEL, .006); 
    box(bag("slab@s"), (c - a + .1, .06, .24), T(m, .0, HZ + .02), .008, (6, 0, 0), 0, (9, 9), (.627, .378), (1, 1, 1, 0), "+z-y")
    for i, u in enumerate(H["upper"]): (a, c), (e, f) = u["x"], u["y"]; frame(a, c, e, f); m = (a + c) / 2; plain(p, (.05, f - e - .1, .055), T(m, (e + f) / 2, fz), white, .006, (0, 3, 0)); pane(a + .05, c - .05, e + .05, f - .05, n=4); curtains(a, c, e, f, i)
    curtains(*D["x"], 0.05, D["y"][1], 2)
    # gutter, eaves, a downpipe with brackets, an outside light
    plain(p, (x1 - x0 + .5, .2, .03), T(0, H["h"] - .02, HZ - .1), white, .004, (20, 0, 0)); q = curve([(x0 - .2, H["h"] - .05, HZ - .17), (0, H["h"] - .06, HZ - .17), (x1 + .2, H["h"] - .07, HZ - .17)], 16); tube(p, q, .055, 10, tint=BLACK)
    dx = 2.95; tube(p, curve([(dx, H["h"] - .1, HZ - .17), (dx, H["h"] - .25, HZ - .15), (dx, H["h"] - .45, HZ - .06), (dx, H["h"] - .7, HZ - .05), (dx, 3, HZ - .05), (dx, 1.5, HZ - .05), (dx, .12, HZ - .05), (dx, .04, HZ - .1)], 26), .034, 10, tint=BLACK)
    for y in (.6, 2.0, 3.4, 4.6): lathe(p, [(.034, -.02), (.044, -.02), (.044, .02), (.034, .02)], 10, T(dx, y, HZ - .05), tint=BLACK); plain(p, (.13, .03, .012), T(dx, y, HZ - .008), BLACK, .003)
    # roof edge above, so the top of the picture is never bare
    sheet(bag("felt@s"), (x0 - .3, H["h"] + .06, HZ - .16), (x1 - x0 + .6, 0, 0), (0, .9, 1.5), 12, 3, (1.2, 1.2), tint=(1.6, 1.3, 1.2, 0), flip=True)
    put(bag("props@s"), model("light", "security_light", ratio=.5), T(-.08, 2.32, HZ - .12) @ RY(180) @ S(.55))
def curtains(a, c, e, f, seed):
    b = bag("plain@s"); R = np.random.default_rng(seed); z = HZ + .26; tone = [(.52, .30, .20, 0), (.60, .56, .46, 0), (.34, .38, .32, 0)][seed % 3]; w = (c - a) * .27
    for s0 in (a - .05, c + .05 - w):
        us = np.linspace(0, w, 25); vs = np.linspace(e - .1, f + .05, 7); P, N = [], []
        for u in us:
            for v in vs: k = u / w * 9 * math.pi; P.append((s0 + u, v, z + .035 * math.sin(k) * (1 - .3 * (v - e)))); N.append(unit(np.array([.035 * 9 * math.pi / w * math.cos(k), 0, -1.0])))
        W = len(vs); b.add(P, N, [(p[0], p[1]) for p in P], [t for i in range(24) for j in range(W - 1) for q in [i * W + j] for t in ((q, q + 1, q + W + 1), (q, q + W + 1, q + W))], tone)
    b2 = bag("plain@s"); sheet(b2, (a - .3, e - .3, z + .5), (c - a + .6, 0, 0), (0, f - e + .5, 0), 3, 3, tint=(.30, .22, .15, 0), flip=True)

def build_kitchen():
    p = bag("plain@k"); q = bag("props@k"); x0, x1 = KI["x"]; z0 = HZ + H["wall"]; z1 = z0 + KI["depth"]; top = KI["top"]; O = H["opening"]; W = H["window"]; wall = (.70, .58, .40, 0); hh = 2.4
    k = dict(tint=wall)
    sheet(p, (x0, 0, z1), (x1 - x0, 0, 0), (0, hh, 0), 10, 7, **k, flip=True); sheet(p, (x0, 0, z0), (0, 0, z1 - z0), (0, hh, 0), 7, 7, **k, flip=True); sheet(p, (x1, 0, z0), (0, hh, 0), (0, 0, z1 - z0), 7, 7, **k, flip=True); sheet(p, (x0, hh, z0), (x1 - x0, 0, 0), (0, 0, z1 - z0), 8, 6, tint=(.75, .73, .68, 0)); sheet(p, (x0, .0, z0), (x1 - x0, 0, 0), (0, 0, z1 - z0), 8, 6, tint=(.22, .13, .07, 0), flip=True)
    sheet(p, (x0, 0, z0), (x1 - x0, 0, 0), (0, hh, 0), 12, 8, **k, holes=[(W["x"][0] - x0, W["x"][1] - x0, W["y"][0], W["y"][1])]); plain(p, (W["x"][1] - W["x"][0], .03, .2), T((W["x"][0] + W["x"][1]) / 2, W["y"][0] - .012, z0 - .03), (.75, .73, .68, 0), .005, (5, 0, 0))
    # worktop under the window, units under it, tiles behind the far one
    plain(p, (x1 - x0, .04, KI["worktop"]), T((x0 + x1) / 2, top - .02, z0 + KI["worktop"] / 2), (.28, .17, .09, 0), .006, (10, 0, 2)); plain(p, (x1 - x0, .85, .55), T((x0 + x1) / 2, .45, z0 + .28), (.30, .38, .36, 0), .004, (8, 2, 0))
    plain(p, (x1 - x0, .04, .6), T((x0 + x1) / 2, top - .02, z1 - .3), (.28, .17, .09, 0), .006, (10, 0, 2)); 
    n = 6; uw = (x1 - x0) / n
    for i in range(n):
        x = x0 + (i + .5) * uw; plain(p, (uw - .012, .78, .02), T(x, .48, z1 - .6), (.30, .38, .36, 0), .006, (1, 2, 0)); plain(p, (.12, .014, .02), T(x, .8, z1 - .625), (.5, .4, .2, 0), .004)
        if i not in (2, 3): plain(p, (uw - .012, .68, .32), T(x, 1.86, z1 - .16), (.30, .38, .36, 0), .006, (1, 2, 1)); plain(p, (.12, .014, .02), T(x, 1.56, z1 - .335), (.5, .4, .2, 0), .004)
    for i in range(26):
        for j in range(4): t = rnd(.85, 1.05); plain(p, (.132, .096, .012), T(x0 + .07 + i * .138, top + .055 + j * .101, z1 - .006), (.62 * t, .60 * t, .52 * t, 0), .004, skip="+z")
    for y in (1.62, 1.98): plain(p, (uw * 2 - .06, .03, .2), T((x0 + x1) / 2, y, z1 - .1), (.36, .22, .11, 0), .004, (3, 0, 0))
    R = np.random.default_rng(5)
    for y in (1.635, 1.995):
        for i in range(6): x = (x0 + x1) / 2 - uw + .17 + i * .19; r = R.uniform(.035, .075); h_ = R.uniform(.07, .16); c = [(.55, .16, .10, 0), (.75, .70, .60, 0), (.16, .26, .36, 0), (.62, .45, .14, 0)][int(R.integers(4))]; lathe(p, [(0, 0), (r * .8, 0), (r, h_ * .5), (r * .85, h_), (r * .75, h_), (0, h_ * .9)], 12, T(x, y, z1 - .1), tint=c)
    # the bowl of washing up, a tap, a rack
    bx, by, bz = KI["bowl"]["at"]; r, h_ = KI["bowl"]["r"], KI["bowl"]["h"]; lathe(p, [(r * .8, 0), (r, h_ - .01), (r + .018, h_), (r + .016, h_ + .006), (r - .004, h_ - .004), (r * .84, .02), (0, .02)], 28, T(bx, by, bz), tint=(.62, .11, .07, 0)); lathe(p, [(r * .92, .1), (0, .102)], 24, T(bx, by, bz), tint=(.75, .78, .76, 0))
    for i in range(34): a, rr, s = R.uniform(0, 6.28), math.sqrt(R.uniform(0, 1)) * r * .8, R.uniform(.012, .035); lathe(p, [(s, -.3 * s), (s * .9, .45 * s), (s * .5, .86 * s), (0, s)], 8, T(bx + math.cos(a) * rr, by + .102, bz + math.sin(a) * rr), tint=(.86, .88, .88, 0), hard=80)
    tube(p, curve([(bx, by, bz - .27), (bx, by + .24, bz - .27), (bx, by + .31, bz - .19), (bx, by + .30, bz - .1), (bx, by + .25, bz - .08)], 14), .012, 8, tint=(.62, .63, .64, 0))
    for key, folder, want, x, y, z, a, s in [("kettle", "vintage_electric_kettle", None, .35, top, z1 - .3, 200, .9), ("tea", "tea_set_01", "teapot|cup|saucer", 2.75, top, z0 + .3, 30, 1), ("jug", "jug_01", None, 2.55, top, z1 - .28, 90, 1), ("board", "wooden_cutting_board", None, 1.05, top, z0 + .32, 15, 1), ("pan", "brass_pan_01", None, 1.6, top, z1 - .3, 60, 1)]: put(q, model(key, folder, want, ratio=.35), T(x, y, z) @ RY(a) @ S(s))
    ap = model("apple", "food_apple_01", ratio=.12)
    for i in range(3): put(q, ap, T(1.0 + i * .085, top + .03, z0 + .3 + .03 * (i % 2)) @ RY(i * 70) @ S(.85), vary((1, .9, .8, 0), .2))
    put(bag("leaf@s"), model("small", "potted_plant_04", cell="small", sheet_="leaves", ratio=.5), T(.78, W["y"][0] + .004, z0 - .03) @ S(1.05))
    lathe(p, [(.0, .16), (.02, .16), (.03, .13), (.13, .02), (.135, 0), (.128, .0), (.02, .12)], 24, T(1.72, 1.78, z0 + 1.25), tint=(.55, .30, .08, 0)); tube(p, [(1.72, 1.92, z0 + 1.25), (1.72, hh, z0 + 1.25)], .004, 5, tint=BLACK); lathe(bag("glow@k"), [(0, -.03), (.03, -.02), (.04, .02), (.02, .06), (0, .06)], 12, T(1.72, 1.80, z0 + 1.25), tint=(1, .78, .45, 0), hard=80)

# ------------------------------------------------------------ the still things from garden.json
def build_props():
    chair = lambda o: "chairs" if "chair_01" in o.name.replace("set_01", "") or "chair" in o.data.materials[0].name.split("set_01")[-1] else "table"
    parts = {"table": ("table", "outdoor_table_chair_set_01", None, "table", .55), "chair_a": ("chair_a", "outdoor_table_chair_set_01", None, "chairs", .55), "chair_b": ("chair_b", "outdoor_table_chair_set_01", None, "chairs", .55)}
    order = ["chair_a", "table", "chair_b"]
    for pr in G["props"]:
        m, (x, y, z), a = pr["m"], pr["at"], pr["yaw"]; M = T(x, y, z) @ RY(a); s = bag("props@s" if z > 3.6 else "props@n")
        if m in parts: put(s, model(m, "outdoor_table_chair_set_01", cell=parts[m][3], pick=[order.index(m)], ratio=.6), M)
        elif m == "pot_big": put(s, model("pot_big", "potted_plant_01", "_01_pot", ratio=.4), M); bush(bag("leaf@s"), bag("bark@s"), (x, .5, z), .3, .62, 420, (.55, .8, .45, 0), .06, 21); sheet(bag("soil@s"), (x - .19, .5, z - .19), (.38, 0, 0), (0, 0, .38), 2, 2, (.8, .8), flip=True)
        elif m == "pot_low": put(s, model("pot_low", "potted_plant_02", "_02_pot", ratio=.35), M); sheet(bag("soil@s"), (x - .16, .3, z - .16), (.32, 0, 0), (0, 0, .32), 2, 2, (.8, .8), flip=True); [put(bag("leaf@s"), model(f"gaz{k}", "flower_gazania", cell="gazania", sheet_="leaves", pick=[k], ratio=.32), T(x + dx, .3, z + dz) @ RY(k * 80) @ S(.8)) for k, dx, dz in ((3, -.08, 0), (4, .08, .05), (5, .02, -.09))]
        elif m == "planter":
            put(s, model("planter", "planter_box_01", ratio=.4), M); sheet(bag("soil@s"), (x - .4, .36, z - .15), (.8, 0, 0), (0, 0, .3), 3, 2, (.8, .8), flip=True)
            for i in range(4): bush(bag("leaf@s"), bag("bark@s"), (x - .31 + i * .205, .35, z + (.03 if i % 2 else -.02)), .135, .27 + .05 * (i % 2), 120, [(.75, .95, .5, 0), (.95, 1.1, .5, 0)][i % 2], size=.05, seed=40 + i)
            for i in range(5): put(bag("leaf@s"), model(f"gaz{(3, 4, 5, 6)[i % 4]}", "flower_gazania", cell="gazania", sheet_="leaves", pick=[(3, 4, 5, 6)[i % 4]], ratio=.32), T(x - .36 + i * .18, .36, z - .1 - .02 * (i % 2)) @ RY(i * 77) @ S(.7))
        elif m == "boots": put(s, model("boots", "rubber_boots", pick=[2], ratio=.22), M @ T(-.075, 0, 0)); put(s, model("boot2", "rubber_boots", cell="boots", pick=[3], ratio=.22), M @ T(.075, 0, .03) @ RY(-14))
        elif m == "hose": put(s, model("hose", "garden_hose_wall_mounted_01", ratio=.35), M)
        elif m == "can": put(s, model("can", "watering_can_metal_01", ratio=.35), M)
        elif m == "spade": put(s, model("spade", "rusted_spade_01", ratio=.25), M @ RX(-9))
        elif m == "ladder": put(s, model("ladder", "wooden_ladder_02", ratio=.5), M @ T(0, 0, -.05) @ RX(0) @ S(1, 1, .32))
        elif m == "crate": put(s, model("crate", "plastic_crate_02", ratio=.5), M)

def build_ground():
    x0, x1 = G["lawn"]["x"]; z0, z1 = G["lawn"]["z"]; sheet(bag("lawn@n"), (x0, 0, z0), (x1 - x0, 0, 0), (0, 0, z1 - z0), 28, 33, (1.6, 1.6), flip=True)

def build_beyond():
    """Next road over: a pair of semis and a further roofline, soft and far away, one or two lights on."""
    b = bag("brick@b"); p = bag("plain@b"); f = bag("felt@b"); g = bag("glow@b"); white = (.6, .58, .54, 0); slate = (1.9, 1.7, 1.75, 0)
    def semi(x0, x1, z, eave, ridge, lit, deep=7.5, wins=4):
        w = x1 - x0; sheet(b, (x0, 0, z), (w, 0, 0), (0, eave, 0), 10, 5, (1.5, 1.5), tint=(.85, .85, .85, 0)); zm = z - deep / 2
        for x, fl in ((x0, True), (x1, False)): # gable ends
            P = [(x, 0, z), (x, 0, z - deep), (x, eave, z - deep), (x, ridge, zm), (x, eave, z)]; n = (-1 if fl else 1, 0, 0); b.add(P, [n] * 5, [(q[2] / 1.5, q[1] / 1.5) for q in P], [(0, 1, 2), (0, 2, 4), (4, 2, 3)] if fl else [(0, 2, 1), (0, 4, 2), (4, 3, 2)], (.95, .95, .95, 0))
        o = .3; sl = np.array([0, ridge - eave, zm - z]); u = unit(sl); L = np.linalg.norm(sl) + o; a = np.array([x0 - .15, eave, z]) - u * o; sheet(f, a, (w + .3, 0, 0), u * L, 14, 6, (1.4, 1.4), tint=slate); sheet(f, (x0 - .15, eave - .1, z - deep - o * .8), (w + .3, 0, 0), np.array([0, ridge - eave + .12, deep / 2 + o * .8]), 14, 6, (1.4, 1.4), tint=slate, flip=True)
        plain(p, (w + .3, .16, .06), T((x0 + x1) / 2, eave - .1, z + o * .75), white, .01, (6, 0, 0)); plain(p, (w + .3, .1, .16), T((x0 + x1) / 2, ridge + .02, zm), (.30, .13, .08, 0), .03, (10, 0, 0))
        cx = (x0 + x1) / 2; box(b, (1.15, 1.9, .62), T(cx, ridge + .45, zm), .02, (2, 3, 1), 0, (1.5, 1.5), tint=(.8, .8, .8, 0), skip="-y"); box(b, (1.27, .14, .74), T(cx, ridge + 1.36, zm), .02, tint=(.8, .8, .8, 0))
        for i in range(4): lathe(p, [(.11, 0), (.12, .32), (.15, .36), (.15, .42), (.1, .42)], 10, T(cx - .42 + i * .28, ridge + 1.42, zm), tint=(.40, .17, .09, 0))
        for i in range(wins): # upstairs and down
            wx = x0 + w * (i + .5) / wins
            for k, (y0, y1) in enumerate(((3.1, 4.3), (.9, 2.2))): on = (i, k) in lit; sheet(g if on else p, (wx - .62, y0, z + .02), (1.24, 0, 0), (0, y1 - y0, 0), 1, 1, tint=(.20, .125, .055, 0) if on else (.035, .04, .045, 0)); [plain(p, q, T(wx + dx, y, z + .04), white, .005) for q, dx, y in (((1.36, .08, .06), 0, y0 - .04), ((1.36, .08, .06), 0, y1 + .04), ((.07, y1 - y0, .06), -.65, (y0 + y1) / 2), ((.07, y1 - y0, .06), .65, (y0 + y1) / 2), ((.06, y1 - y0, .05), .1, (y0 + y1) / 2))]
    semi(3.6, 13.4, -25.0, 5.1, 7.9, {(1, 0), (0, 1)}); semi(-24.5, -14.5, -37.0, 5.1, 7.9, {(2, 0)}); semi(-9.0, 1.5, -47.0, 5.2, 8.2, {(3, 0), (1, 0)})

t0 = time.time()
build_beyond(); build_ground(); build_fences(); build_shed(); build_tree(); build_beds(); build_patio(); build_house(); build_kitchen(); build_props()
print("built", {k: (v.tris(), v.n) for k, v in BAGS.items()}, "total", sum(v.tris() for v in BAGS.values()), f"{time.time() - t0:.0f}s", flush=True)

if MODE == "write": from bake import write; write(globals()); sys.exit()
# ------------------------------------------------------------ light
def material(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]; bs.inputs["Roughness"].default_value = 1; bs.inputs["Specular IOR Level"].default_value = 0; L = nt.links
    at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "tint"
    if kind == "glow": em = nt.nodes.new("ShaderNodeEmission"); em.inputs[0].default_value = (1, .62, .3, 1); em.inputs[1].default_value = 90; L.new(em.outputs[0], nt.nodes["Material Output"].inputs[0]); return m
    if kind == "glass": tr = nt.nodes.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (.9, .92, .92, 1); L.new(tr.outputs[0], nt.nodes["Material Output"].inputs[0]); return m
    if kind == "plain": L.new(at.outputs["Color"], bs.inputs["Base Color"]); return m
    im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(f"{WORK}/tex/{dict(leaf='leaves').get(kind, kind)}_d.png", check_existing=True)
    mul = nt.nodes.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.inputs[0].default_value = 1; L.new(im.outputs[0], mul.inputs[6]); L.new(at.outputs["Color"], mul.inputs[7]); col = mul.outputs[2]
    if kind == "wood": mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; L.new(at.outputs["Alpha"], mx.inputs[0]); L.new(col, mx.inputs[6]); L.new(at.outputs["Color"], mx.inputs[7]); col = mx.outputs[2]
    if kind == "lawn": rgb = nt.nodes.new("ShaderNodeRGB"); rgb.outputs[0].default_value = (.085, .13, .03, 1); col = rgb.outputs[0]
    L.new(col, bs.inputs["Base Color"])
    if kind == "leaf": bs.inputs["Subsurface Weight"].default_value = 0; tl = nt.nodes.new("ShaderNodeBsdfTranslucent"); L.new(col, tl.inputs[0]); ad = nt.nodes.new("ShaderNodeMixShader"); ad.inputs[0].default_value = .4; L.new(bs.outputs[0], ad.inputs[1]); L.new(tl.outputs[0], ad.inputs[2]); L.new(ad.outputs[0], nt.nodes["Material Output"].inputs[0])
    return m
MATS = {}; OBJ = {}
for name, b in BAGS.items():
    k = name.split("@")[0]
    if k not in MATS: MATS[k] = material(k)
    OBJ[name] = to_blender(b, MATS[k], SC)

from sky import sky_image, SKY_GAIN
w = bpy.data.worlds.new("sky"); SC.world = w; w.use_nodes = True; nt = w.node_tree; env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = sky_image(PACKS, G["sun"]); nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0]); BG = nt.nodes["Background"]; BG.inputs[1].default_value = SKY_GAIN
sl = bpy.data.lights.new("sun", "SUN"); sl.angle = math.radians(1.6); sl.color = (1.0, .69, .40); SUN = bpy.data.objects.new("sun", sl); SC.collection.objects.link(SUN); SUN.rotation_mode = "QUATERNION"; SUN.rotation_quaternion = Vector(b3(SUNWARD)).to_track_quat("Z", "Y"); SUN_E = 7.5; sl.energy = SUN_E
kl = bpy.data.lights.new("lamp", "POINT"); kl.energy = 34; kl.color = (1, .66, .34); kl.shadow_soft_size = .06; OBJ["glow@b"].hide_render = True; KL = bpy.data.objects.new("lamp", kl); KL.location = b3([1.72, 1.7, HZ + H["wall"] + 1.25]); SC.collection.objects.link(KL)

if MODE == "look":
    src = open(f"{ROOT}/lib/toss/levels/garden.ts").read(); import re
    lv = {m[0]: (json.loads(m[1]), json.loads(m[2]), float(m[3])) for m in re.findall(r'id: "(g\d+)".*?cam: \{ at: (\[[^\]]+\]), look: (\[[^\]]+\]), fov: ([\d.]+)', src, re.S)}
    for id_ in sys.argv[4].split(","):
        if ":" in id_: a, l, fov = [float(x) for x in id_.split(":")[0:3]], [float(x) for x in id_.split(":")[3:6]], float(id_.split(":")[6]); id_ = "free"
        else: a, l, fov = lv[id_]
        cam = bpy.data.cameras.new("c"); cam.sensor_fit = "VERTICAL"; cam.angle_y = math.radians(fov); co = bpy.data.objects.new("c", cam); SC.collection.objects.link(co); co.location = b3(a); co.rotation_mode = "QUATERNION"; co.rotation_quaternion = Vector(b3(np.array(l) - np.array(a))).to_track_quat("-Z", "Y"); SC.camera = co
        SC.render.resolution_x, SC.render.resolution_y = (390, 844) if len(sys.argv) < 7 else (int(sys.argv[6].split("x")[0]), int(sys.argv[6].split("x")[1])); SC.cycles.samples = int(sys.argv[5]) if len(sys.argv) > 5 else 24; SC.cycles.use_denoising = True; SC.view_settings.view_transform = "AgX"; SC.view_settings.look = "AgX - Medium High Contrast"; SC.view_settings.exposure = .3; SC.render.filepath = f"{WORK}/out/look_{id_}.png"
        t = time.time()
        with quiet(): bpy.ops.render.render(write_still=True)
        print("look", id_, f"{time.time() - t:.0f}s", flush=True)
else:
    from bake import bake_all
    bake_all(globals())
