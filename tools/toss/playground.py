"""School Playground, step 2: builds it, lights it with a low winter sun and a cold blue sky, bakes the soft light, writes the files.

   python -I tools/toss/playground.py OWNPACKS WORK look p01[,p04] [samples] [390x664]   quick pictures through a level's own cameras (p03.2 = its second kick)
   python -I tools/toss/playground.py OWNPACKS WORK bake [quality]                       WORK/out/playground_raw.glb, ground.png, pano.png, light.json

Places and sizes come from lib/toss/sets/playground.json, the file the ball bounces off. The sun itself is
not baked: the game draws one big shadow picture of the whole set when it opens (components/toss/worlds/playground).
"""
import sys, os, json, math, time, io, contextlib, re
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.abspath(os.path.join(HERE, "../.."))
import numpy as np
from kit import *
import bpy
from mathutils import Vector

PACKS, WORK, MODE = sys.argv[1], sys.argv[2], sys.argv[3]
G = json.load(open(f"{ROOT}/lib/toss/sets/playground.json")); os.makedirs(f"{WORK}/out", exist_ok=True)
quiet = lambda: contextlib.redirect_stdout(io.StringIO())
SUN_AZ, SUN_EL = math.radians(G["sun"]["az"]), math.radians(G["sun"]["el"]); SUNWARD = np.array([math.sin(SUN_AZ) * math.cos(SUN_EL), math.sin(SUN_EL), -math.cos(SUN_AZ) * math.cos(SUN_EL)])
SKY_GAIN, SUN_E, SUN_COL = 3.0, 6.8, (1.0, .88, .72)
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; SC.render.engine = "CYCLES"; SC.cycles.device = "CPU"; SC.render.threads_mode = "FIXED"; SC.render.threads = int(os.environ.get("THREADS", "1"))
BAGS = {}
def bag(name): return BAGS.setdefault(name, Bag(name))
#   name = material@zone, so the game can skip what a camera cannot see: s = school outside, i = classroom, a = the flat-roofed block, h = its corridor,
#   w / e = the walls and railings left and right, n = far wall and slide, f = climbing frame, t = trees, b = beyond

# ------------------------------------------------------------ paint and stuff (r, g, b, how much is paint / exposed)
WHITE_P = (.72, .72, .70, 0); STONE = (.50, .44, .35, 0); IRON = (.018, .020, .024, 0); STEEL = (.42, .43, .45, 0); GREEN = (.022, .085, .055, 0); CREAM = (.62, .55, .40, 0); NAVY = (.022, .040, .105, 0)
RED = (.42, .030, .022, 0); YELLOW = (.62, .36, .025, 0); BLUE = (.022, .11, .34, 0); OAK = (1.35, 1.12, .82, 0); DARKWOOD = (.55, .50, .46, 0); SLATE = (1, 1, 1, 0); TILE = (.2, .075, .045, 0)
PLANKS = [[0.884765625, 0.9609375], [0.8076171875, 0.884765625], [0.73046875, 0.8076171875], [0.6533203125, 0.73046875], [0.576171875, 0.6533203125], [0.5, 0.576171875], [0.423828125, 0.5], [0.3466796875, 0.423828125], [0.26953125, 0.3466796875], [0.193359375, 0.26953125], [0.115234375, 0.193359375], [0.037109375, 0.115234375]] # where each plank is in the shared wood picture
def plank(): return PLANKS[int(RNG.integers(len(PLANKS)))]
def wood(b, size, M=I4, grain=0, cuts=(0, 0, 0), tint=OAK, bevel=.004, skip="", spread=.1): box(b, size, M, bevel, cuts, grain, (2, 2), None, vary(tint, spread), skip, plank())
def plain(b, size, M=I4, tint=CREAM, bevel=.004, cuts=(0, 0, 0), skip=""): box(b, size, M, bevel, cuts, 0, (1, 1), None, tint, skip)
def cuts(size, step): return tuple(max(0, round(s / step) - 1) for s in size)
def brick(b, a, c, tint=WHITE, step=.45, skip="", bevel=.006): a, c = np.array(a, float), np.array(c, float); sz = c - a; box(b, sz, T(*((a + c) / 2)), bevel, cuts(sz, step), 0, (1.7, 1.7), (0, 0), tint, skip)
def pipe(b, a, c, r, tint, segs=8, caps=False): tube(b, [a, c], r, segs, tint=tint, caps=caps)
def rail_pipe(b, pts, r, tint, segs=8): tube(b, pts, r, segs, tint=tint, caps=True)

S_, W_, A_, D_, Y_, TW, LA = G["school"], G["school"]["windows"], G["annexe"], G["desks"], G["yard"], G["tower"], G["landing"]
(X0, X1), (Z0, Z1), TH, FL, EA, RI, OV = S_["x"], S_["z"], S_["wall"], S_["floor"], S_["eave"], S_["ridge"], S_["over"]; ZM = (Z0 + Z1) / 2
roof_y = lambda z: RI - (RI - EA) * abs(z - ZM) / ((Z1 - Z0) / 2)

def paper(b, cell, w, h, M, curl=.012):
    """One picture of the art sheet on the wall, facing +z, held at the top, its bottom edge lifting a little."""
    cx, cy = cell % 4, cell // 4; P, U, F = [], [], []; n = 3
    for j in range(n + 1):
        for i in (0, 1): t = j / n; P.append(((i - .5) * w, (.5 - t) * h, .004 + curl * t * t)); U.append(((cx + .02 + .96 * i) / 4, 1 - (cy + .02 + .96 * t) / 4))
    for j in range(n): a = j * 2; F += [(a, a + 2, a + 1), (a + 1, a + 2, a + 3)]
    b.parts.append([np.array(P) @ M[:3, :3].T + M[:3, 3], np.tile(M[:3, 2], (len(P), 1)), np.array(U), np.array(F) + b.n, np.tile(np.asarray(WHITE, float), (len(P), 1))]); b.n += len(P)

# ------------------------------------------------------------ the school, 1890s: red brick, stone, tall windows
def gable(b, x, face, hole, tint, tex=(1.7, 1.7), y0=0.0, inset=0.0, z0=Z0, z1=Z1, top=0.0, paint=None):
    """An end wall with one hole in it: columns of cells from `y0` up to the roof line. `paint`: height → colour, for the plastered inside."""
    zs = sorted(set(np.linspace(z0, z1, 17).tolist() + [hole[0], hole[1], ZM])); ys = sorted(set(np.linspace(y0, EA, 9 if y0 < .5 else 8).tolist() + [hole[2], hole[3]] + [EA + (RI - EA) * k / 7 for k in range(1, 8)] + ([2.1, 2.16] if paint else [])))
    P, F, C = [], [], []; W = len(ys)
    for z in zs:
        for y in ys: h = min(y, roof_y(z) - top); P.append((x, h, z)); C.append(paint(h) if paint else tint)
    for i in range(len(zs) - 1):
        for j in range(W - 1):
            zc, yc = (zs[i] + zs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
            if hole[0] < zc < hole[1] and hole[2] < yc < hole[3]: continue
            a = i * W + j; q = [(a, a + 1, a + W + 1), (a, a + W + 1, a + W)]
            for t in q:
                p = [np.array(P[k]) for k in t]; n = np.cross(p[1] - p[0], p[2] - p[0])
                if np.linalg.norm(n) > 1e-6: F.append(t if n[0] * face > 0 else t[::-1])
    b.add(P, [(face, 0, 0)] * len(P), [(p[2] / tex[0], p[1] / tex[1]) for p in P], F, np.array(C))

def window(x, open_, b, g, inner):
    """A tall school window: stone sill and lintel, white frame, twelve small panes and three on top. The open one has its lower sash pushed up."""
    w, (y0, y1) = W_["w"], W_["y"]; z = Z1 - TH / 2; st = bag("plain@s"); a, c = x - w / 2, x + w / 2
    plain(st, (w + .34, .13, .17), T(x, y0 - .065, Z1 + .005), STONE, .012, (3, 0, 0)); plain(st, (w + .42, .24, .07), T(x, y1 + .12, Z1 + .008), STONE, .012, (3, 0, 0)); plain(st, (.22, .30, .10), T(x, y1 + .13, Z1 + .012), shade(STONE, 1.05), .012)
    for sx, n in ((a, 1), (c, -1)): sheet(bag("pbrick@s"), (sx, y0, Z1), (0, 0, -TH), (0, y1 - y0, 0), 1, 5, (1.7, 1.7), tint=WHITE, flip=n < 0)
    sheet(st, (a, y1, Z1), (w, 0, 0), (0, 0, -TH), 3, 1, tint=shade(STONE, .9)); sheet(st, (a, y0, Z1), (w, 0, 0), (0, 0, -TH), 3, 1, tint=shade(STONE, .95), flip=True)
    f = .055; p = lambda sz, X, Y, Z: plain(st, sz, T(X, Y, Z), WHITE_P, .006, (0, 2, 0) if sz[1] > .5 else (1, 0, 0))
    for X in (a + f / 2, c - f / 2): p((f, y1 - y0, .11), X, (y0 + y1) / 2, z)
    p((w, f, .11), x, y1 - f / 2, z); p((w, f * 1.2, .13), x, y0 + f * .6, z); mid = y0 + W_["gap"] + .04; p((w - .1, .055, .07), x, mid, z)
    def panes(ya, yb, nz, rows, cols=3):
        for i in range(1, cols): p((.024, yb - ya, .035), a + w * i / cols, (ya + yb) / 2, nz)
        for j in range(1, rows): p((w - .1, .024, .035), x, ya + (yb - ya) * j / rows, nz)
        sheet(g, (a + .05, ya, nz), (w - .1, 0, 0), (0, yb - ya, 0), 2, 2, tint=(.03, .035, .045, 1))
    panes(mid, y1 - f, z - .012, 3)
    if open_: panes(mid + .05, mid + W_["gap"] - .12, z + .035, 3); p((w - .1, .07, .045), x, mid + .06, z + .04)
    else: panes(y0 + f, mid, z + .012, 3)
    if inner: plain(bag("plain@i"), (w + .3, .05, .30), T(x, y0 - .02, Z1 - TH - .10), CREAM, .01, (3, 0, 0))

def build_school():
    b = bag("pbrick@s"); st = bag("plain@s"); g = bag("glass@s"); L = X1 - X0; w = W_["w"]; hs = [(x - w / 2 - X0, x + w / 2 - X0, W_["y"][0], W_["y"][1]) for x in W_["x"]]
    sheet(b, (X0, 0, Z1), (L, 0, 0), (0, EA, 0), 20, 13, (1.7, 1.7), holes=hs); sheet(b, (X0, 0, Z0), (L, 0, 0), (0, EA, 0), 6, 5, (1.7, 1.7), flip=True)
    D, GA, BY = S_["door"], S_["gable"], S_["bay"]; gable(b, X1, 1, (*D["z"], *D["y"]), WHITE); gable(b, X0, -1, (*BY["z"], *BY["y"]), WHITE)
    for i, x in enumerate(W_["x"]): window(x, i == W_["open"], st, g, True)
    # a plinth of dark engineering brick, a stone band over it, another under the eaves
    brick(b, (X0 - .03, 0, Z1 - .02), (X1 + .03, .86, Z1 + .05), (.42, .40, .48, 0), skip="-z-y"); brick(b, (X1 - .02, 0, Z0), (X1 + .05, .86, Z1 + .05), (.42, .40, .48, 0), skip="-x-y")
    for y, h, o in ((.90, .11, .075), (EA - .20, .16, .05)): plain(st, (L + 2 * o, h, .1), T((X0 + X1) / 2, y, Z1 + o - .05), STONE, .012, (12, 0, 0)); 
    plain(st, (.1, .11, Z1 - Z0 + .1), T(X1 + .025, .90, ZM), STONE, .012, (0, 0, 8))
    # brick piers between the windows, with a stone cap
    for x in (X0 + .22, -2.925, -.575, X1 - .22): brick(b, (x - .19, .86, Z1 - .02), (x + .19, EA - .28, Z1 + .075), skip="-z", step=.5); plain(st, (.42, .10, .12), T(x, EA - .30, Z1 + .05), STONE, .015)
    # the roof: slates, ridge tiles, white boards down the gables, iron gutter and drainpipes, a chimney and a little louvred turret
    f = bag("pslate@s"); run = (Z1 - Z0) / 2; sl = (RI - EA) / run; o = OV; tilt = math.atan(sl); up = np.array([0, math.sin(tilt), -math.cos(tilt)]); Ln = (run + o) / math.cos(tilt)
    sheet(f, (X0 - .12, EA - sl * o + .03, Z1 + o), (L + .24, 0, 0), up * Ln, 18, 9, (2.6, 2.6)); sheet(f, (X0 - .12, EA - sl * o + .03, Z0 - o), (L + .24, 0, 0), np.array([up[0], up[1], -up[2]]) * Ln, 10, 5, (2.6, 2.6), flip=True)
    for i in range(16): x = X0 - .12 + (L + .24) * (i + .5) / 16; tube(st, [(x - .235, RI - .01, ZM), (x + .225, RI - .01, ZM)], .11, 10, tint=vary(TILE, .15), caps=True)
    for x in (X0 - .13, X1 + .13):
        for s in (1, -1): a = np.array([x, EA - sl * o - .05, ZM + s * (run + o)]); c = np.array([x, RI - .05, ZM]); d = c - a; n = np.linalg.norm(d); ang = math.degrees(math.atan2(d[1], -d[2] * s)); plain(st, (.045, .22, n), T(*((a + c) / 2)) @ RX(ang * s), WHITE_P, .008, (0, 0, 7))
    for x in (X0 - .13, X1 + .13): plain(st, (.07, .52, .20), T(x, RI - .06, ZM), WHITE_P, .012); lathe(st, [(.03, 0), (.055, .05), (.02, .09), (.05, .15), (0, .24)], 10, T(x, RI + .18, ZM), tint=WHITE_P)
    plain(st, (L + .24, .16, .03), T((X0 + X1) / 2, EA - sl * o - .06, Z1 + o - .03), WHITE_P, .006, (14, 0, 0)); tube(st, [(X0 - .16, EA - .16, Z1 + o + .05), (X1 + .16, EA - .16, Z1 + o + .05)], .062, 8, tint=IRON, caps=True)
    for x in (X0 + .06, X1 - .07): tube(st, curve([(x, EA - .2, Z1 + o + .03), (x, EA - .42, Z1 + .2), (x, EA - .62, Z1 + .11), (x, EA - 1.1, Z1 + .10)], 8).tolist() + [(x, .12, Z1 + .10)], .045, 8, tint=IRON); [plain(st, (.13, .06, .07), T(x, y, Z1 + .08), IRON, .008) for y in (1.4, 2.7)]
    cx, cz = .95, ZM - .9; brick(b, (cx - .45, 6.0, cz - .32), (cx + .45, 8.55, cz + .32), skip="-y"); brick(b, (cx - .52, 8.55, cz - .39), (cx + .52, 8.72, cz + .39)); [lathe(st, [(.13, 0), (.12, .45), (.155, .5), (.155, .56), (.1, .56)], 12, T(cx - .22 + i * .44, 8.72, cz), tint=(.34, .15, .08, 0)) for i in (0, 1)]
    tx = -1.75; plain(st, (.86, .5, .86), T(tx, RI + .12, ZM), WHITE_P, .015); [plain(st, (.09, .72, .09), T(tx + sx * .33, RI + .72, ZM + sz * .33), WHITE_P, .008) for sx in (-1, 1) for sz in (-1, 1)]
    for i in range(6): y = RI + .42 + i * .11; [plain(st, (.6, .02, .1), T(tx, y, ZM + s * .33) @ RX(s * 38), WHITE_P, .004) for s in (1, -1)]; [plain(st, (.1, .02, .6), T(tx + s * .33, y, ZM) @ RZ(-s * 38), WHITE_P, .004) for s in (1, -1)]
    plain(st, (.9, .09, .9), T(tx, RI + 1.12, ZM), WHITE_P, .01); lathe(st, [(.66, 0), (.60, .04), (.34, .24), (.16, .55), (.05, .9), (.0, 1.0)], 4, T(tx, RI + 1.16, ZM) @ RY(45), tint=(.12, .14, .16, 0), hard=20); tube(st, [(tx, RI + 2.1, ZM), (tx, RI + 2.75, ZM)], .012, 5, tint=IRON, caps=True); [plain(st, (.42, .02, .02), T(tx, RI + 2.55, ZM) @ RY(a), IRON, .003) for a in (20, 110)]
    # the big window over the flat roof: stone round it, white bars, and two casements thrown wide open in the middle
    (za, zb), (ya, yb) = GA["z"], GA["y"]; (wa, wb), (va, vb) = BY["z"], BY["y"]; xg = X0 + TH * .45
    for z, fl in ((wa, True), (wb, False)): sheet(b, (X0, va, z), (TH, 0, 0), (0, vb - va, 0), 1, 5, (1.7, 1.7), flip=not fl)
    sheet(st, (X0, va, wa), (TH, 0, 0), (0, 0, wb - wa), 1, 6, tint=STONE, flip=True); sheet(st, (X0, vb, wa), (TH, 0, 0), (0, 0, wb - wa), 1, 6, tint=STONE)
    plain(st, (.16, .13, wb - wa + .34), T(X0 - .03, va - .065, (wa + wb) / 2), STONE, .014, (0, 0, 5)); plain(st, (.07, .26, wb - wa + .5), T(X0 - .012, vb + .13, (wa + wb) / 2), STONE, .014, (0, 0, 5)); plain(st, (.10, .34, .26), T(X0 - .018, vb + .15, (wa + wb) / 2), shade(STONE, 1.08), .014)
    for z in (wa - .07, wb + .07): [plain(st, (.05, .24, .14 if k % 2 else .24), T(X0 - .008, va + .12 + k * .262, z), vary(STONE, .06), .01) for k in range(10)]
    bar = lambda sy, sz, y, z, x=xg, sx=.10: plain(st, (sx, sy, sz), T(x, y, z), WHITE_P, .008, (0, 3, 0) if sy > .5 else (0, 0, 3))
    for z, w in ((wa + .035, .07), (wb - .035, .07), (za - .03, .06), (zb + .03, .06)): bar(vb - va, w, (va + vb) / 2, z)
    bar(.07, wb - wa, vb - .035, (wa + wb) / 2); bar(.075, wb - wa, yb + .035, (wa + wb) / 2, sx=.12)
    for a, c in ((wa, za), (zb, wb)):
        bar(.06, c - a, va + .03, (a + c) / 2)
        for k in range(1, 4): bar(.026, c - a, va + (yb - va) * k / 4, (a + c) / 2, sx=.045)
        sheet(g, (xg, va, a + .05), (0, 0, c - a - .1), (0, vb - va - .06, 0), 1, 3, tint=(.03, .035, .045, 1), flip=True)
    sheet(g, (xg, yb + .06, za), (0, 0, zb - za), (0, vb - yb - .12, 0), 2, 1, tint=(.03, .035, .045, 1), flip=True); mid = (yb + vb) / 2
    bar(.026, wb - wa, mid, (wa + wb) / 2, sx=.045); [bar(vb - yb, .026, mid, za + (zb - za) * k / 4, sx=.045) for k in (1, 2, 3)]; [bar(vb - va, .026, (va + vb) / 2, z, sx=.045) for z in ((wa + za) / 2, (zb + wb) / 2)]
    for s in (1, -1): # the casements, out past square so the ball has a clear way in
        lf, h = BY["leaf"], yb - ya - .02; M = T(X0 - .01, (ya + yb) / 2, za if s > 0 else zb) @ RY((-1 if s > 0 else 1) * BY["swing"]) @ S(1, 1, s) @ T(0, 0, lf / 2)
        for y in (h / 2 - .03, -h / 2 + .04): plain(st, (.045, .06 if y > 0 else .08, lf), M @ T(0, y, 0), WHITE_P, .006, (0, 0, 2))
        for z in (lf / 2 - .03, -lf / 2 + .03): plain(st, (.045, h, .06), M @ T(0, 0, z), WHITE_P, .006, (0, 4, 0))
        plain(st, (.03, h - .1, .024), M, WHITE_P, .004, (0, 4, 0)); [plain(st, (.03, .024, lf - .1), M @ T(0, -h / 2 + h * k / 4, 0), WHITE_P, .004) for k in (1, 2, 3)]
        t = Bag("t"); sheet(t, (0, -h / 2 + .06, -lf / 2 + .04), (0, 0, lf - .08), (0, h - .1, 0), 2, 3, tint=(.03, .035, .045, 1), flip=True); a_ = t.arrays(); g.add(a_[0], a_[1], a_[2], a_[3], a_[4], M); plain(st, (.02, .02, .30), M @ T(.03 * s, -h / 2 + .10, .05), (.5, .34, .1, 0), .004)
    # the classroom door and what is round it
    (dz0, dz1), (dy0, dy1) = D["z"], D["y"]
    for z, fl in ((dz0, False), (dz1, True)): sheet(b, (X1, dy0, z), (-TH, 0, 0), (0, dy1 - dy0, 0), 1, 4, (1.7, 1.7), flip=fl)
    sheet(st, (X1, dy1, dz0), (-TH, 0, 0), (0, 0, dz1 - dz0), 1, 3, tint=STONE, flip=True); sheet(bag("wood@i"), (X1, dy0 + .004, dz0), (-TH - .0, 0, 0), (0, 0, dz1 - dz0), 1, 3, (2, 2), tint=OAK)
    plain(st, (.07, .24, dz1 - dz0 + .4), T(X1 + .012, dy1 + .12, (dz0 + dz1) / 2), STONE, .012, (0, 0, 3))
    for z in (dz0 + .03, dz1 - .03): plain(st, (.1, dy1 - dy0, .06), T(X1 - .1, (dy0 + dy1) / 2, z), GREEN, .006, (0, 3, 0))
    dw = dz1 - dz0 - .1; M = T(X1 + .08, dy0 + .02, dz0 + .03) @ RY(9) @ T(0, 0, -dw / 2) # the door itself, pushed right back against the wall
    plain(st, (.045, dy1 - dy0 - .08, dw), M @ T(0, (dy1 - dy0) / 2 - .04, 0), GREEN, .006, (0, 5, 2)); [plain(st, (.06, h, dw - .24), M @ T(0, y, 0), shade(GREEN, 1.25), .01) for y, h in ((.42, .55), (1.05, .40))]; plain(st, (.05, .55, dw - .3), M @ T(0, 1.62, 0), (.05, .06, .075, 0), .004); plain(st, (.09, .03, .13), M @ T(.04, 1.02, dw / 2 - .1), (.5, .34, .1, 0), .008)

# ------------------------------------------------------------ the classroom
DADO, UPPER = (.075, .19, .14, 0), (.68, .61, .46, 0)
def model(key, folder, cell, ratio):
    before = set(bpy.data.objects)
    with quiet(): bpy.ops.import_scene.gltf(filepath=f"{PACKS}/model_{folder}/{folder}.gltf")
    objs = [o for o in bpy.data.objects if o not in before]; ms = [o for o in objs if o.type == "MESH"]
    for o in ms: v = o.modifiers.new("d", "DECIMATE"); v.ratio = ratio
    bpy.context.view_layer.update(); P, N, U, Fc = from_objects(ms, uvmap=lambda U, o: np.stack([cell + np.clip(U[:, 0], 0, 1) * .5, np.clip(U[:, 1], 0, 1)], -1))
    for o in objs: bpy.data.objects.remove(o, do_unlink=True)
    return P - [(P[:, 0].min() + P[:, 0].max()) / 2, P[:, 1].min(), (P[:, 2].min() + P[:, 2].max()) / 2], N, U, Fc
def put(b, m, M, tint=WHITE): P, N, U, Fc = m; b.parts.append([P @ M[:3, :3].T + M[:3, 3], unit(N @ np.linalg.inv(M[:3, :3])), U, Fc + b.n, np.tile(np.asarray(tint, float), (len(P), 1))]); b.n += len(P)
def painted(y): return DADO if y < 2.13 else UPPER
def room_wall(b, o, d, h, n, holes=(), flip=False):
    """Plaster: green gloss to the waist, cream above."""
    t = Bag("t"); sheet(t, o, d, (0, h, 0), n, 8, holes=list(holes) + [(-9, -8, 2.10 - o[1], 2.16 - o[1])], flip=flip); P, N, U, F, C = t.arrays(); C = np.array([painted(p[1]) for p in P]); b.add(P, N, U, F, C)
def build_classroom():
    b = bag("plain@i"); wd = bag("wood@i"); x0, x1, z0, z1 = X0 + TH, X1 - TH, Z0 + TH, Z1 - TH; L, W = x1 - x0, z1 - z0; w = W_["w"]
    sheet(bag("parquet@i"), (x0, FL + .002, z0), (L, 0, 0), (0, 0, W), 16, 14, (1.5, 1.5), flip=True)
    room_wall(b, (x0, FL, z1), (L, 0, 0), EA - FL, 16, [(x - w / 2 - x0, x + w / 2 - x0, W_["y"][0] - FL, W_["y"][1] - FL) for x in W_["x"]], True); room_wall(b, (x0, FL, z0), (L, 0, 0), EA - FL, 14)
    D, GA = S_["door"], S_["gable"]; gable(b, x0, 1, (*S_["bay"]["z"], *S_["bay"]["y"]), CREAM, y0=FL, z0=z0, z1=z1, top=.16, paint=painted); gable(b, x1, -1, (*D["z"], *D["y"]), CREAM, y0=FL, z0=z0, z1=z1, top=.16, paint=painted)
    sl = (RI - EA) / ((Z1 - Z0) / 2); y = roof_y(z1) - .16
    for s in (1, -1): zz = ZM + s * W / 2; sheet(b, (x0, y, zz), (L, 0, 0), (0, RI - .16 - y, ZM - zz), 12, 6, tint=(.60, .58, .52, 0), flip=s > 0)
    for i in range(5): # timber trusses, high enough to kick under
        x = x0 + L * (i + .5) / 5; wood(wd, (.13, .2, 3.3), T(x, 5.85, ZM), 2, (0, 0, 6), DARKWOOD); wood(wd, (.11, 1.35, .13), T(x, 6.5, ZM), 1, (0, 2, 0), DARKWOOD)
        for s in (1, -1): a = np.array([x, y - .06, ZM + s * W / 2]); c = np.array([x, RI - .28, ZM]); d = c - a; wood(wd, (.13, .16, np.linalg.norm(d)), T(*((a + c) / 2)) @ RX(math.degrees(math.atan2(d[1], abs(d[2]))) * s), 2, (0, 0, 6), DARKWOOD)
    for a, c, n in (((x0, z0 + .02), (x1, z0 + .02), 9), ((x0, z1 - .02), (x1, z1 - .02), 9)): plain(b, (L, .16, .025), T((x0 + x1) / 2, FL + .08, a[1]), DARKWOOD, .005, (9, 0, 0)); plain(b, (L, .05, .03), T((x0 + x1) / 2, 2.13, a[1]), shade(DADO, .55), .008, (9, 0, 0))
    # four long tables end to end, steel legs, and a kerb of books down both sides that keeps a ball on them
    (dx0, dx1), dz, dw, dt, kh = D_["x"], D_["z"], D_["w"], D_["top"], D_["kerb"]; n = 4; e = (dx1 - dx0) / n
    for i in range(n):
        x = dx0 + e * (i + .5); [wood(wd, (e - .012, .035, dw / 6 - .0015), T(x, dt - .0175, dz + (k - 2.5) * dw / 6), 0, (4, 0, 0), OAK, .003, spread=.05) for k in range(6)]; plain(b, (e - .1, .05, dw - .1), T(x, dt - .06, dz), (.16, .17, .18, 0), .004, (2, 0, 0))
        for sx in (-1, 1):
            for sz in (-1, 1): pipe(b, (x + sx * (e / 2 - .09), FL, dz + sz * (dw / 2 - .07)), (x + sx * (e / 2 - .11), dt - .05, dz + sz * (dw / 2 - .08)), .016, (.16, .17, .18, 0), 8)
    R = np.random.default_rng(11); cols = [RED, BLUE, GREEN, YELLOW, NAVY, (.30, .10, .03, 0), (.09, .20, .22, 0), (.45, .40, .33, 0), (.25, .03, .09, 0), (.05, .22, .10, 0)]
    for s in (-1, 1):
        x = dx0 + .01
        while x < dx1 - .10:
            l = min(R.uniform(.17, .27), dx1 - x); m = int(R.integers(3, 6)); ys = np.sort(R.uniform(.2, .8, m - 1)); ys = np.concatenate([[0], ys, [1]]) * kh; c0 = int(R.integers(len(cols)))
            if R.uniform() < .45: # stood up, spines to the ball
                k = max(3, round(l / .036)); [plain(b, (l / k - .002, kh * R.uniform(.88, 1.0), .15), T(x + l * (j + .5) / k, dt + kh * .47, dz + s * (dw / 2 - .08)) @ RY(R.uniform(-2, 2)), vary(cols[(c0 + j * 3 + j * j) % len(cols)], .2), .003, skip="-y") for j in range(k)]
            else:
                for j in range(m): h = ys[j + 1] - ys[j]; q = T(x + l / 2, dt + (ys[j] + ys[j + 1]) / 2, dz + s * (dw / 2 - .08)) @ RY(R.uniform(-3, 3)); c = vary(cols[(c0 + j * 3) % len(cols)], .2); plain(b, (l - .012, max(.008, h - .002), .15), q, c, .003); plain(b, (l - .008, max(.004, h - .012), .143), q, (.62, .57, .46, 0), .001)
            x += l + .004
    ch = model("chair", "SchoolChair_01", .5, .13); H = ch[0][:, 1].max(); k = .84 / H; sc = bag("school@i")
    for i in range(7): s = 1 if i % 2 else -1; x = dx0 + .45 + i * .82; put(sc, ch, T(x, FL, dz + s * (dw / 2 + .30 + .1 * (i % 3))) @ RY((180 if s > 0 else 0) + [8, -14, 4, 22, -6, 12, -18][i]) @ S(k))
    # blackboard with the plan for break time, radiators, a clock, pictures, a paper chain
    bx = -1.75; plain(b, (3.0, 1.25, .03), T(bx, 2.95, z0 + .025), (.016, .026, .022, 0), .004, (6, 3, 0)); [plain(b, s_, T(bx + a, 2.95 + c, z0 + .035), DARKWOOD, .008) for s_, a, c in (((3.14, .08, .05), 0, .66), ((3.14, .08, .09), 0, -.66), ((.08, 1.4, .05), -1.54, 0), ((.08, 1.4, .05), 1.54, 0))]
    chalk = lambda pts, r=.007, c=(.66, .68, .66, 0): tube(b, [(bx + p[0], 2.95 + p[1], z0 + .043) for p in pts], r, 3, tint=c)
    arc = curve([(-1.2, -.35, 0), (-.7, .28, 0), (-.05, .42, 0), (.55, .05, 0), (.95, -.2, 0)], 26); [chalk(arc[i:i + 2]) for i in range(0, 26, 2)]; chalk([(.85, -.05), (.95, -.2), (.78, -.2)])
    [chalk([(cx + .09 * math.cos(t), cy + .09 * math.sin(t)) for t in np.linspace(0, 6.6, 14)]) for cx, cy in ((-1.25, -.42), (-.2, -.1), (.3, .33))]; [(chalk([(cx - .08, cy - .08), (cx + .08, cy + .08)]), chalk([(cx - .08, cy + .08), (cx + .08, cy - .08)])) for cx, cy in ((-.75, -.25), (.1, -.35), (.62, .38))]
    chalk([(1.0, -.45), (1.0, .05), (1.35, .05), (1.35, -.45)], .009, (.65, .55, .18, 0)); [chalk([(1.0 + .07 * i, -.45), (1.0 + .07 * i, .05)], .003) for i in range(1, 5)]; [chalk([(1.0, -.45 + .1 * i), (1.35, -.45 + .1 * i)], .003) for i in range(1, 5)]
    for x in W_["x"]: # iron radiators under the windows
        for i in range(12): plain(b, (.055, .62, .13), T(x - .5 + i * .091, FL + .42, z1 - .13), (.50, .47, .40, 0), .02, (0, 2, 0))
    lathe(b, [(.2, 0), (.2, .03), (.17, .05), (0, .05)], 28, T(x1 - .02, 3.75, -9.6) @ RZ(90), tint=(.72, .72, .68, 0)); lathe(b, [(.215, 0), (.215, .05), (.19, .055), (.185, .048)], 28, T(x1 - .015, 3.75, -9.6) @ RZ(90), tint=DARKWOOD)
    for a, l, t in ((-50, .1, .014), (70, .15, .009)): q = T(x1 - .078, 3.75, -9.6) @ RX(a) @ T(0, l / 2, 0); plain(b, (.004, l, t), q, IRON, .001)
    art = bag("art@i"); k_ = 0 # their paintings, in rows on two walls
    for y_ in (2.66, 3.24, 3.82):
        for i in range(8):
            z = z0 + .42 + i * .72
            if S_["door"]["z"][0] - .32 < z < S_["door"]["z"][1] + .32 and y_ < 3.4 or abs(z + 9.6) < .42 and y_ > 3.4: continue
            paper(art, [0, 2, 1, 5, 10, 3, 6, 8, 4, 11, 7, 9][k_ % 12], .52, .46, T(x1 - .012, y_ + R.uniform(-.03, .03), z) @ RY(-90) @ RZ(R.uniform(-3, 3))); k_ += 1
    for i in range(4): paper(art, [2, 1, 0, 8][i], .46, .42, T(x0 + .42 + i * .56, 3.0 + .5 * (i % 2), z0 + .012) @ RZ(R.uniform(-4, 4)))
    for k in range(2): # paper chains, for the last week of term
        a, c = np.array([x0 + .1, 4.95, z1 - .2 if k else z0 + .2]), np.array([x1 - .1, 4.95, z1 - .2 if k else z0 + .2]); n = 34
        for i in range(n): t = (i + .5) / n; p = a + (c - a) * t; p[1] -= .55 * (1 - (abs(t * 2 % 1 * 2 - 1)) ** 2); q = T(*p) @ RX(90 * (i % 2)) @ RZ((t * 2 % 1 - .5) * -60); lathe(b, [(.075, -.016), (.075, .016)], 10, q @ RX(90) @ S(1.25, 1, .8), tint=[RED, YELLOW, GREEN, WHITE_P, BLUE][i % 5]); lathe(b, [(.073, .016), (.073, -.016)], 10, q @ RX(90) @ S(1.25, 1, .8), tint=[RED, YELLOW, GREEN, WHITE_P, BLUE][i % 5])
    for x in (-3.5, -.3): # opal globes on brass rods
        for z in (-6.25, -10.0): pipe(b, (x, 3.98, z), (x, 5.62, z), .012, (.45, .30, .10, 0), 6); lathe(b, [(.03, .14), (.085, .1), (.09, 0)], 14, T(x, 3.88, z), tint=(.45, .30, .10, 0)); lathe(bag("glow@i"), [(0, -.17), (.09, -.15), (.15, -.09), (.17, 0), (.15, .08), (.085, .145)], 18, T(x, 3.75, z), tint=(.9, .82, .66, 0))

# ------------------------------------------------------------ the 1960s block with the flat roof, and its corridor
BUFF = (1.35, 1.75, 1.75, 0)
def build_annexe():
    b = bag("pbrick@a"); p = bag("plain@a"); f = bag("felt@a"); (x0, x1), (z0, z1), h = A_["x"], A_["z"], A_["h"]; d = A_["door"]; (d0, d1), dh = d["x"], d["h"]; L = x1 - x0
    wins = [(x0 + .25, d0 - .22), (d1 + .24, x1 - .22)]
    sheet(b, (x0, 0, z1), (L, 0, 0), (0, h - .28, 0), 10, 7, (1.7, 1.7), tint=BUFF, holes=[(d0 - x0, d1 - x0, 0, dh)])
    plain(p, (L + .1, .30, .14), T((x0 + x1) / 2, h - .13, z1 + .03), (.60, .61, .60, 0), .012, (9, 0, 0)); plain(p, (L + .1, A_["lip"] + .02, .2), T((x0 + x1) / 2, h + A_["lip"] / 2 - .01, z1 - .07), (.36, .37, .39, 0), .012, (9, 0, 0)); plain(p, (.2, A_["lip"] + .02, z1 - z0), T(x0 + .02, h + A_["lip"] / 2 - .01, (z0 + z1) / 2), (.36, .37, .39, 0), .012, (0, 0, 9))
    sheet(f, (x0, h, z0), (L, 0, 0), (0, 0, z1 - z0), 12, 18, (1.6, 1.6), flip=True); brick(b, (x0 - .3, h, z0 - .3), (x1, h + 1.2, z0 + .14), BUFF, skip="-y"); plain(p, (L + .4, .07, .52), T((x0 + x1) / 2 - .1, h + 1.23, z0 - .08), STONE, .012, (8, 0, 0))
    for a, c in wins: # high windows either side of the doors
        w = c - a; plain(p, (w, .95, .02), T((a + c) / 2, 1.62, z1 + .006), (.035, .045, .06, 0), .002, (2, 2, 0)); [plain(p, s_, T((a + c) / 2 + dx, 1.62 + dy, z1 + .02), (.60, .61, .60, 0), .006) for s_, dx, dy in (((w + .05, .05, .05), 0, .47), ((w + .1, .06, .09), 0, -.48), ((.05, .95, .05), -w / 2, 0), ((.05, .95, .05), w / 2, 0), ((w, .035, .04), 0, .12))]
        plain(p, (w, .75, .03), T((a + c) / 2, .70, z1 + .008), (.03, .12, .20, 0), .004, (2, 1, 0))
    for x in (d0 - .04, d1 + .04): plain(p, (.09, dh + .06, .16), T(x, dh / 2 + .02, z1 + .0), (.60, .61, .60, 0), .008, (0, 4, 0))
    plain(p, (d1 - d0 + .16, .09, .16), T((d0 + d1) / 2, dh + .045, z1), (.60, .61, .60, 0), .008, (3, 0, 0)); plain(p, (d1 - d0 + .1, .03, .5), T((d0 + d1) / 2, .012, z1 + .02), STONE, .006, (3, 0, 0))
    # things that live on a flat roof: a vent, a skylight, two shuttlecocks, a flat ball, a flying ring, a trainer
    lathe(p, [(.07, 0), (.07, .34), (.13, .36), (.13, .42), (.02, .5)], 14, T(-9.1, h, -10.4), tint=(.30, .31, .33, 0)); plain(p, (.95, .26, 1.1), T(-6.15, h + .13, -10.35), (.45, .46, .46, 0), .02); plain(p, (.84, .05, .98), T(-6.15, h + .275, -10.35), (.16, .21, .26, 0), .02)
    lathe(p, [(.13, .0), (.135, .012), (.125, .026), (.09, .03)], 22, T(-9.15, h, -7.2), tint=RED); lathe(p, [(0, .03), (.09, .03)], 22, T(-9.15, h, -7.2), tint=shade(RED, .8)); 
    for x, z, a in ((-5.75, -8.9, 20), (-9.2, -9.3, 200)): M = T(x, h + .03, z) @ RY(a) @ RZ(76); lathe(p, [(.013, 0), (.016, .02), (.034, .075)], 10, M, tint=WHITE_P); lathe(p, [(0, -.012), (.013, -.004), (.013, .004)], 8, M, tint=(.5, .1, .06, 0))
    lathe(p, [(0, .0), (.075, .004), (.105, .03), (.1, .055), (.05, .062), (.0, .045)], 18, T(-5.8, h, -9.6), tint=(.55, .27, .03, 0))
    pipe(p, (-9.33, h + .05, -10.9), (-9.33, h + .05, -5.35), .032, (.30, .31, .33, 0), 8); [plain(p, (.12, .05, .06), T(-9.33, h + .025, z), (.30, .31, .33, 0), .006) for z in (-10.3, -8.6, -6.9, -5.6)]
    tube(p, curve([(-9.33, h + .05, -8.95), (-9.2, h + .05, -8.95), (-9.12, h + .10, -8.95), (-9.12, h + .7, -8.95)], 8), .032, 8, tint=(.30, .31, .33, 0)); lathe(p, [(.034, 0), (.075, .03), (.075, .10), (.0, .15)], 12, T(-9.12, h + .7, -8.95), tint=(.30, .31, .33, 0))
    for x, z, r, c1, c2 in ((-5.72, -7.05, .105, RED, WHITE_P), (-6.9, -10.75, .115, (.45, .16, .02, 0), (.45, .16, .02, 0)), (-5.62, -10.75, .034, (.42, .50, .05, 0), (.42, .50, .05, 0))): # balls nobody could reach
        for k in range(6): lathe(p, [(r * math.cos(a), r * math.sin(a)) for a in np.linspace(-1.5707, 1.5707, 9)], 4, T(x, h + r, z) @ RZ(24) @ RX(17), tint=vary(c1 if k % 2 else c2, .08), turn=(k * 60, k * 60 + 60))
    f2 = bag("felt@a"); plain(p, (.62, .5, .62), T(-8.75, h + .25, -9.35), (.46, .47, .47, 0), .015, (2, 1, 2)); [plain(p, (.5, .022, .06), T(-8.75, h + .1 + i * .075, -9.03) @ RX(-35), (.34, .35, .36, 0), .003) for i in range(5)]; plain(p, (.70, .05, .70), T(-8.75, h + .52, -9.35), (.40, .41, .42, 0), .012) # the kitchen fan
def build_hall():
    b = bag("plain@h"); (x0, x1), z0 = A_["hall"]["x"], A_["hall"]["z"]; z1 = A_["z"][1] - .25; H = A_["h"] - .3; L = z1 - z0; low, high = (.05, .17, .27, 0), (.62, .60, .52, 0)
    sheet(b, (x0, .004, z0), (x1 - x0, 0, 0), (0, 0, L + .28), 6, 14, tint=(.105, .045, .03, 0), flip=True); sheet(b, (x0, H, z0), (x1 - x0, 0, 0), (0, 0, L), 4, 10, tint=(.6, .6, .57, 0))
    def wall(o, d, n, fl): t = Bag("t"); sheet(t, o, d, (0, H, 0), n, 8, holes=[(-9, -8, 1.15, 1.19)], flip=fl); P, N, U, F, C = t.arrays(); b.add(P, N, U, F, np.array([low if p[1] < 1.17 else high for p in P]))
    wall((x0, 0, z1), (0, 0, -L), 12, False); wall((x1, 0, z0), (0, 0, L), 12, False); wall((x0, 0, z0), (x1 - x0, 0, 0), 6, False)
    dx0, dx1 = A_["door"]["x"]; sheet(b, (x0, 0, z1), (x1 - x0, 0, 0), (0, H, 0), 6, 5, tint=high, holes=[(dx0 - x0, dx1 - x0, 0, A_["door"]["h"])], flip=True)
    for x, n in ((dx0, 1), (dx1, -1)): sheet(b, (x, 0, z1), (0, 0, .25), (0, A_["door"]["h"], 0), 1, 3, tint=high, flip=n > 0)
    sheet(b, (dx0, A_["door"]["h"], z1), (dx1 - dx0, 0, 0), (0, 0, .25), 2, 1, tint=high)
    for i in range(3): z = z1 - .9 - i * 1.75; plain(b, (.16, .05, 1.2), T((x0 + x1) / 2, H - .03, z), (.62, .63, .64, 0), .01); lathe(bag("glow@h"), [(.028, -.55), (.028, .55)], 8, T((x0 + x1) / 2, H - .085, z) @ RX(90), tint=(.95, .95, .88, 0))
    R = np.random.default_rng(4); c = [RED, YELLOW, BLUE, GREEN, WHITE_P, (.5, .22, .03, 0)]
    for s, x in ((1, x0 + .02), (-1, x1 - .02)): # pegs with a few coats and bags, and a board of notices
        wood(bag("wood@h"), (.03, .12, 2.4), T(x, 1.42, -9.0), 2, (0, 0, 4), OAK)
        for i in range(8):
            z = -10.1 + i * .31; pipe(b, (x, 1.42, z), (x + s * .09, 1.45, z), .008, (.45, .30, .10, 0), 5)
            if R.uniform() < .62: k = c[int(R.integers(6))]; h = R.uniform(.45, .75); loft(b, [[(x + s * (.05 + .055 * w * math.cos(a)), 1.44 - q * h, z + .10 * w * math.sin(a)) for a in np.linspace(0, 6.2832, 9)[:-1]] for q, w in ((0, .25), (.12, .75), (.55, .95), (1, 1.15))], tint=vary(shade(k, .75), .2), flip=s > 0)
        plain(b, (.03, .85, 1.5), T(x, 1.75, -6.6), (.20, .10, .045, 0), .006, (0, 2, 4)); [paper(bag("art@h"), [12, 2, 13, 0, 14, 5, 15, 1][(i + (s > 0) * 3) % 8], .23, .25, T(x + s * .02, 1.75 + (.2 if i % 2 else -.2) + R.uniform(-.03, .03), -7.2 + i * .165) @ RY(90 * s) @ RZ(R.uniform(-5, 5)), .02) for i in range(8)]

# ------------------------------------------------------------ walls, railings, grass, trees
def railing(b, a, c, y0, y1, ends=True):
    a, c = np.array(a, float), np.array(c, float); L = np.linalg.norm(c - a); n = round(L / .125); d = (c - a) / L; ang = math.degrees(math.atan2(-d[2], d[0]))
    for y in (y0 + .10, y1 - .16): plain(b, (L, .035, .018), T((a[0] + c[0]) / 2, y, (a[2] + c[2]) / 2) @ RY(ang), IRON, .003, (max(2, round(L / 1.2)), 0, 0))
    for i in range(n + 1):
        p = a + d * L * i / n; big = i % 18 == 0; r = .026 if big else .0095; tube(b, [(p[0], y0, p[2]), (p[0], y1 - (.02 if not big else -.02), p[2])], r, 6 if big else 4, tint=IRON)
        if big: lathe(b, [(.03, 0), (.045, .03), (.04, .065), (0, .10)], 8, T(p[0], y1 + .02, p[2]), tint=IRON)
        else: lathe(b, [(.010, 0), (.020, .025), (0, .10)], 4, T(p[0], y1 - .03, p[2]), tint=IRON)
def low_wall(zone, a, c, axis):
    b = bag(f"pbrick@{zone}"); p = bag(f"plain@{zone}"); w = G["wall"]; t = w["t"]; n = 2 if axis == 2 else 0; lo, hi = (a[0] - t / 2, 0, min(a[2], c[2])) if axis == 2 else (min(a[0], c[0]), 0, a[2] - t / 2), (a[0] + t / 2, w["h"] - .08, max(a[2], c[2])) if axis == 2 else (max(a[0], c[0]), w["h"] - .08, a[2] + t / 2)
    brick(b, lo, hi, step=.6, skip="-y"); L = abs(c[axis] - a[axis]); k = round(L / .9)
    for i in range(k): q = a[axis] + (c[axis] - a[axis]) * (i + .5) / k; M = T(a[0], w["h"] - .04, q) if axis == 2 else T(q, w["h"] - .04, a[2]); plain(p, (t + .09, .085, L / k - .008) if axis == 2 else (L / k - .008, .085, t + .09), M, vary(STONE, .08), .014, (0, 0, 1) if axis == 2 else (1, 0, 0))
    railing(p, a, c, w["h"], w["rail"])
def build_walls():
    (x0, x1), (z0, z1) = Y_["x"], Y_["z"]; w = G["wall"]; low_wall("w", (x0, 0, A_["z"][1]), (x0, 0, z1), 2); low_wall("e", (x1, 0, z0), (x1, 0, z1), 2); low_wall("so", (x0, 0, z1), (x1, 0, z1), 0)
    b = bag("pbrick@n"); p = bag("plain@n"); brick(b, (X1, 0, z0 - .12), (x1 + .12, w["back"] - .08, z0 + .12), skip="-y"); n = 9; L = x1 + .12 - X1; [plain(p, (L / n - .008, .09, .34), T(X1 + L * (i + .5) / n, w["back"] - .04, z0), vary(STONE, .08), .014, (1, 0, 0)) for i in range(n)]
    q = lambda sx, sy, x, y: plain(p, (sx, sy, .004), T(x, y, z0 + .122), (.55, .55, .53, 0), .001, (2, 2, 0)) # a goal and three stumps in white paint
    q(.07, 1.35, 6.2, .675); q(.07, 1.35, 8.7, .675); q(2.57, .07, 7.45, 1.35); s_ = bag("plain@s"); [plain(s_, (.045, .72, .004), T(1.33 + i * .115, .36, Z1 + .053), (.55, .55, .53, 0), .001) for i in range(3)]; plain(s_, (.33, .035, .004), T(1.445, .745, Z1 + .053), (.55, .55, .53, 0), .001)
    gx, gz = G["grass"]["x"], G["grass"]["z"]; L = gz[1] - gz[0]; k = 14 # the kerb round the grass
    for i in range(k): plain(bag("plain@e"), (.10, .09, L / k - .008), T(gx[0], .025, gz[0] + L * (i + .5) / k), vary(STONE, .1), .012)
    for i in range(3): plain(bag("plain@e"), ((gx[1] - gx[0]) / 3 - .008, .09, .10), T(gx[0] + (gx[1] - gx[0]) * (i + .5) / 3, .025, gz[0]), vary(STONE, .1), .012)
def tree(at, r, seed, h=8.6, zone="t", most=6):
    b = bag(f"bark@{zone}"); R = np.random.default_rng(seed); x, z = at
    def limb(p, d, l, r0, depth):
        n = 5 if depth < 2 else 3 if depth < 4 else 2; pts = [p]; q = p.copy(); v = d.copy()
        for i in range(n): v = unit(v + R.normal(0, .10 + .03 * depth, 3) + (0, .06 if depth > 1 else 0, 0)); q = q + v * l / n; pts.append(q.copy())
        r1 = r0 * (.62 if depth else .72); tube(b, pts, np.linspace(r0, r1, n + 1), (14, 8, 6, 4, 3, 3, 3)[depth], tex=(.55, .7), wob=.05 if depth < 2 else 0)
        if depth >= most or r1 < .004: return
        k = (3, 3, 3, 3, 2, 2)[depth]
        for i in range(k): a = R.uniform(0, 6.283) if depth else i * 2.1 + .4; s = unit(np.cross(v, (math.cos(a), .3, math.sin(a)))); sp = R.uniform(.45, .85) if i else R.uniform(.12, .35); limb(q - v * l * R.uniform(0, .22) * (i > 0), unit(v * math.cos(sp) + s * math.sin(sp)), l * R.uniform(.62, .84), r1 * (.88 if i == 0 else R.uniform(.55, .74)), depth + 1)
    hs = np.array([0, .06, .2, .5, 1.2, 2.2, 3.0]); tube(b, np.stack([x + .03 * np.sin(hs), hs, z + .02 * np.sin(hs * 1.7)], -1), r * np.array([1.9, 1.5, 1.2, 1.05, .98, .93, .95]), 16, tex=(.55, .7), wob=.06)
    for i in range(4): a = i * 1.62 + seed; limb(np.array([x, 2.75 + .12 * i, z]), unit(np.array([math.cos(a) * .55, 1, math.sin(a) * .55])), h * .20 * R.uniform(.9, 1.15), r * .58, 1)
def build_trees():
    for i, t in enumerate(G["trees"]): tree(t["at"], t["r"], 3 + i * 4)
    for i, at in enumerate(G["farTrees"]): tree(at, .24, 20 + i, 10.5, "b", 5)

# ------------------------------------------------------------ slides, landing, climbing frame
def chute(c, zone, side):
    b = bag(f"paint@{zone}"); a, e = np.array(c["from"], float), np.array(c["to"], float); d = e - a; L = np.linalg.norm(d); h = c["w"] / 2; z = unit(d); x = unit(np.cross((0, 1, 0), z)); y = np.cross(z, x); M = np.eye(4); M[:3, 0] = x; M[:3, 1] = y; M[:3, 2] = z; M[:3, 3] = a
    n = 9; ring = lambda k: [(M @ np.array([px, py, L * k, 1]))[:3] for px, py in ((-h - .012, c["side"]), (-h, .02), (-h + .03, .0), (h - .03, .0), (h, .02), (h + .012, c["side"]))]; bed = bag(f"steel@{zone}")
    loft(bed, [ring(k / n) for k in range(n + 1)], tint=STEEL, closed=False, flip=True); loft(b, [[(M @ np.array([px, py, L * k / n, 1]))[:3] for px, py in ((-h - .03, c["side"]), (-h - .03, -.03), (h + .03, -.03), (h + .03, c["side"]))] for k in range(n + 1)], tint=side, closed=False)
    for s in (-1, 1): tube(b, [(M @ np.array([s * (h + .02), c["side"], L * k, 1]))[:3] for k in np.linspace(0, 1, 6)], .024, 8, tint=side, caps=True)
    for k in (.45, .97): p = a + d * k; [tube(b, [(p[0], 0, p[2] + s * (h + .02)), (p[0], p[1] + .05, p[2] + s * (h + .02))], .022, 8, tint=side) for s in (-1, 1)]
def build_slides():
    c0, c1 = G["chutes"]; chute(c0, "n", (.30, .31, .33, 0)); chute(c1, "f", RED); b = bag("wood@n"); p = bag("plain@n"); (x0, x1), (z0, z1), y = LA["x"], LA["z"], LA["y"]
    for i in range(8): w = (z1 - z0) / 8; wood(b, (x1 - x0, .035, w - .006), T((x0 + x1) / 2, y - .018, z0 + w * (i + .5)), 0, (2, 0, 0), OAK)
    for z in (z0 + .06, z1 - .06): [wood(b, (.09, y, .09), T(x, y / 2 - .02, z), 1, (0, 2, 0), DARKWOOD) for x in (x0 + .08, x1 - .06)]; wood(b, (x1 - x0, .12, .05), T((x0 + x1) / 2, y - .1, z), 0, (2, 0, 0), DARKWOOD)
    cz, h = c0["from"][2], c0["w"] / 2 + .02 # the boards that lead to the slide
    for z, to in ((z0 + .03, cz - h), (z1 - .03, cz + h)):
        a, e = np.array([x0, y, z]), np.array([x1, y, to]); d = e - a; L = np.linalg.norm(d); M = T(*((a + e) / 2)) @ RY(math.degrees(math.atan2(-d[2], d[0])))
        for k in range(4): wood(b, (L + .02, .135, .03), M @ T(0, .08 + k * .15, 0), 0, (3, 0, 0), (.75, 1.1, .95, 0))
        for q in (a, e): wood(b, (.06, .72, .06), T(q[0], y + .33, q[2]), 1, (0, 2, 0), DARKWOOD)
def build_tower():
    p = bag("paint@f"); w = bag("wood@f"); (x0, x1), (z0, z1), dk, r, top, rl = TW["x"], TW["z"], TW["deck"], TW["post"], TW["top"], TW["rail"]
    for x in (x0, x1):
        for z in (z0, z1): tube(p, [(x, 0, z), (x, top, z)], r, 14, tint=BLUE); lathe(p, [(r + .008, -.01), (r + .012, .02), (r * .7, .05), (0, .062)], 14, T(x, top, z), tint=YELLOW)
    for i in range(9): W = (z1 - z0) / 9; wood(w, (x1 - x0, .045, W - .012), T((x0 + x1) / 2, dk - .022, z0 + W * (i + .5)), 0, (2, 0, 0), OAK)
    for z in (z0, z1): plain(p, (x1 - x0, .09, .05), T((x0 + x1) / 2, dk - .09, z), BLUE, .01, (2, 0, 0))
    for h in (rl / 2, rl): y = dk + h; [rail_pipe(p, q, .024, YELLOW) for q in ([(x0, y, z0), (x1, y, z0)], [(x0, y, z1), (x1, y, z1)], [(x0, y, z0), (x0, y, z1)])]
    c = G["chutes"][1]; sz, h = c["from"][2], c["w"] / 2
    for a, e in ((z0, sz - h), (sz + h, z1)): # a plywood panel in a tube frame, bolted on, with a round hole's worth of yellow
        m, L = (a + e) / 2, e - a - .05; plain(p, (.022, .42, L - .05), T(x1, dk + .26, m), RED, .006, (0, 5, 4)); tube(p, [(x1, dk + .03, a + .04), (x1, dk + .49, a + .04), (x1, dk + .49, e - .02), (x1, dk + .03, e - .02), (x1, dk + .03, a + .04)], .017, 8, tint=BLUE)
        for y in (dk + .09, dk + .43): [lathe(p, [(.016, 0), (.016, .008), (.008, .013), (0, .013)], 6, T(x1 + s * .011, y, z) @ RZ(-90 * s), tint=(.32, .33, .34, 0)) for z in (a + .11, e - .09) for s in (1, -1)]
        for s in (1, -1): lathe(p, [(.085, 0), (.085, .004), (0, .004)], 20, T(x1 + s * .0112, dk + .26, m) @ RZ(-90 * s), tint=YELLOW)
    for x in (x0, x1): # clamps and bolts where the bars meet the posts
        for z in (z0, z1):
            for y in (dk - .09, dk + rl / 2, dk + rl): lathe(p, [(r + .004, -.035), (r + .013, -.03), (r + .013, .03), (r + .004, .035)], 14, T(x, y, z), tint=(.30, .31, .33, 0)); o_ = 1 if z == z1 else -1; lathe(p, [(.013, 0), (.013, .012), (0, .016)], 6, T(x, y, z + o_ * (r + .012)) @ RX(90 * o_), tint=(.36, .37, .38, 0))
    # rungs up the back, an arch of bars and a pole to slide down
    for i in range(6): rail_pipe(p, [(x0, .25 + i * .26, z0 + .3), (x0, .25 + i * .26, z1 - .3)], .02, RED)
    for z in (z0 + .3, z1 - .3): tube(p, [(x0, 0, z), (x0, dk, z)], .022, 10, tint=RED)
    for s in (0, 1): z = z0 - s * 1.05; tube(p, curve([(x1 - .05, dk - .1 if not s else 0, z0), (x1 - .05, dk - .25, z0 - .45), (x1 - .05, dk - .95, z0 - .95), (x1 - .05, 0, z0 - 1.15)], 10) - [(x1 - x0 - .1) * s, 0, 0], .022, 10, tint=YELLOW)
    arc = curve([(0, dk - .1, z0), (0, dk - .25, z0 - .45), (0, dk - .95, z0 - .95), (0, 0, z0 - 1.15)], 10); [rail_pipe(p, [(x0 + .05, *arc[i][1:]), (x1 - .05, *arc[i][1:])], .018, YELLOW) for i in (2, 4, 5, 7, 8)]

# ------------------------------------------------------------ over the wall
def build_beyond():
    b = bag("pbrick@b"); p = bag("plain@b"); f = bag("pslate@b"); far = (.95, 1.0, 1.05, 0)
    def terrace(M, n, w=5.2, eave=5.2, ridge=8.0, deep=8):
        """A row of small brick houses with chimneys."""
        L = n * w; add = lambda bg, *a, **k: bg.add(*(lambda t: (t[0], t[1], t[2], t[3], t[4], M))(k["t"]))
        t = Bag("t"); sheet(t, (0, 0, 0), (L, 0, 0), (0, eave, 0), n * 3, 4, (1.7, 1.7), tint=far); [t.add([(x, 0, 0), (x, 0, -deep), (x, eave, -deep), (x, ridge, -deep / 2), (x, eave, 0)], [(-s, 0, 0)] * 5, [(0, 0), (4, 0), (4, 3), (2, 4.6), (0, 3)], [(0, 2, 1), (0, 4, 2), (4, 3, 2)] if s < 0 else [(0, 1, 2), (0, 2, 4), (4, 2, 3)], far) for x, s in ((0, 1), (L, -1))]
        for i in range(n + 1): x = min(L - .5, max(.5, i * w)); brick(t, (x - .5, ridge - .7, -deep / 2 - .3), (x + .5, ridge + 1.0, -deep / 2 + .3), far, step=1, skip="-y")
        add(b, t=t.arrays()); t = Bag("t"); o = .3; sl = np.array([0, ridge - eave, -deep / 2]); u = unit(sl); sheet(t, np.array([-.15, eave, 0]) - u * o, (L + .3, 0, 0), sl + u * o, n * 3, 4, (2.6, 2.6)); sheet(t, np.array([-.15, eave, -deep]) - [0, u[1] * o, -u[2] * o], (L + .3, 0, 0), np.array([0, sl[1], -sl[2]]) + [0, u[1] * o, -u[2] * o], n * 2, 3, (2.6, 2.6), flip=True); add(f, t=t.arrays())
        t = Bag("t"); plain(t, (L + .3, .14, .1), T(L / 2, eave - .16, .25), WHITE_P, .01, (n * 2, 0, 0)); plain(t, (L + .3, .12, .2), T(L / 2, ridge + .02, -deep / 2), TILE, .03, (n * 2, 0, 0))
        for i in range(n + 1): x = min(L - .5, max(.5, i * w)); [lathe(t, [(.12, 0), (.11, .4), (.15, .44), (.15, .5), (.09, .5)], 7, T(x + dx, ridge + 1.0, -deep / 2), tint=(.36, .15, .08, 0)) for dx in (-.3, 0, .3)]
        for i in range(n):
            for x, y0, y1, ww in ((i * w + 1.4, 3.05, 4.55, 1.0), (i * w + 3.6, 3.05, 4.55, 1.0), (i * w + 1.7, .9, 2.4, 1.5)):
                plain(t, (ww, y1 - y0, .03), T(x, (y0 + y1) / 2, .0), (.05, .065, .085, 0), .002); [plain(t, q, T(x + dx, y, .03), WHITE_P, .006) for q, dx, y in (((ww + .16, .1, .1), 0, y0 - .04), ((ww + .16, .16, .05), 0, y1 + .07), ((ww, .05, .05), 0, (y0 + y1) / 2), ((.07, y1 - y0, .05), -ww / 2, (y0 + y1) / 2), ((.07, y1 - y0, .05), ww / 2, (y0 + y1) / 2))]
            plain(t, (.9, 2.1, .05), T(i * w + 3.9, 1.05, .02), [RED, NAVY, GREEN, (.10, .10, .11, 0)][i % 4], .01)
        add(p, t=t.arrays())
    terrace(T(20.5, 0, -17.5) @ RY(-90), 7); terrace(T(3.0, 0, -27) @ RY(0), 3); terrace(T(-31, 0, -14) @ RY(28), 4); terrace(T(21, 0, 33) @ RY(180), 8)
    x0, x1, z0, z1 = Y_["x"][0], Y_["x"][1], Y_["z"][0], Y_["z"][1]; g = bag("field@b") # frosty ground all round the outside
    for a, d, e in (((-70, -.03, -80), (140, 0, 0), (0, 0, 80 + z0)), ((-70, -.03, z1), (140, 0, 0), (0, 0, 50)), ((-70, -.03, z0), (70 + x0, 0, 0), (0, 0, z1 - z0)), ((x1, -.03, z0), (70 - x1, 0, 0), (0, 0, z1 - z0))): sheet(g, a, d, e, 8, 5, (9, 9), flip=True)

def build_ice():
    """Icicles: along the gutter, the edge of the flat roof, the sills and the bars, in clumps where the water ran."""
    R = np.random.default_rng(31)
    def row(zone, a, c, n, most, every=.11):
        b = bag(f"ice@{zone}"); a, c = np.array(a, float), np.array(c, float); L = np.linalg.norm(c - a); x = 0
        while x < L:
            t = x / L; clump = max(0, math.sin(t * n * 3.1 + 1.3 * math.sin(t * n * 7)) * .7 + .35); x += R.uniform(.35, 1.4) * every
            if R.uniform() > clump + .15: continue
            h = most * clump * R.uniform(.25, 1) + .02; r = .006 + h * .045; p = a + (c - a) * t; w = R.uniform(-.004, .004, 2); lathe(b, [(0, -h), (r * .30, -h * .72), (r * .62, -h * .35), (r, -.01), (r * 1.5, .008)], 5, T(p[0] + w[0], p[1], p[2] + w[1]), tint=(.60, .70, .80, 0), hard=100)
    e = EA - .215; row("s", (X0 - .1, e, Z1 + OV + .06), (X1 + .1, e, Z1 + OV + .06), 9, .30); [row("s", (x - .72, W_["y"][0] - .10, Z1 + .13), (x + .72, W_["y"][0] - .10, Z1 + .13), 3, .13, .09) for x in W_["x"]]
    h = A_["h"] - .28; row("a", (A_["x"][0], h, A_["z"][1] + .085), (A_["x"][1], h, A_["z"][1] + .085), 7, .20); row("s", (X0 - .06, S_["bay"]["y"][0] - .1, S_["bay"]["z"][0] - .1), (X0 - .06, S_["bay"]["y"][0] - .1, S_["bay"]["z"][1] + .1), 4, .12, .09); row("s", (X0 - .055, S_["bay"]["y"][1] + .02, S_["bay"]["z"][0]), (X0 - .055, S_["bay"]["y"][1] + .02, S_["bay"]["z"][1]), 4, .16, .1)
    q = G["tower"]; row("f", (q["x"][0], q["deck"] - .10, q["z"][1] + .05), (q["x"][1], q["deck"] - .10, q["z"][1] + .05), 3, .15, .08)
def build_ground(): (x0, x1), (z0, z1) = Y_["x"], Y_["z"]; sheet(bag("ground@g"), (x0, 0, z0), (x1 - x0, 0, 0), (0, 0, z1 - z0), 1, 1, (3, 3), flip=True)

t0 = time.time()
build_beyond(); build_ground(); build_school(); build_classroom(); build_annexe(); build_hall(); build_walls(); build_trees(); build_slides(); build_tower(); build_ice()
print("built", {k: (v.tris(), v.n) for k, v in BAGS.items()}, "total", sum(v.tris() for v in BAGS.values()), f"{time.time() - t0:.0f}s", flush=True)
if MODE == "write": from playground_bake import write; write(globals()); sys.exit()

# ------------------------------------------------------------ light
def material(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]; bs.inputs["Roughness"].default_value = 1; bs.inputs["Specular IOR Level"].default_value = 0; L = nt.links; N = nt.nodes.new
    at = N("ShaderNodeAttribute"); at.attribute_name = "tint"
    if kind == "glow": em = N("ShaderNodeEmission"); em.inputs[0].default_value = (1, .74, .44, 1); em.inputs[1].default_value = 5; L.new(em.outputs[0], nt.nodes["Material Output"].inputs[0]); return m
    if kind == "glass":
        tr = N("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (.86, .89, .90, 1)
        if MODE == "look": gl = N("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = .02; mx = N("ShaderNodeMixShader"); fr = N("ShaderNodeFresnel"); fr.inputs[0].default_value = 1.5; L.new(fr.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], nt.nodes["Material Output"].inputs[0])
        else: L.new(tr.outputs[0], nt.nodes["Material Output"].inputs[0])
        return m
    if kind == "field": bs.inputs["Base Color"].default_value = (.36, .42, .42, 1); return m
    if kind in ("plain", "steel", "paint", "ice"):
        L.new(at.outputs["Color"], bs.inputs["Base Color"]); col = at.outputs["Color"]
    else:
        im = N("ShaderNodeTexImage"); im.image = bpy.data.images.load(f"{WORK}/tex/{'tarmac' if kind == 'ground' else kind}_d.png", check_existing=True); mul = N("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.inputs[0].default_value = 1; L.new(im.outputs[0], mul.inputs[6]); L.new(at.outputs["Color"], mul.inputs[7]); col = mul.outputs[2]
    if kind == "ground": # paint, frost and wet, roughly as the game draws them
        x0, x1 = Y_["x"]; z0, z1 = Y_["z"]; ge = N("ShaderNodeNewGeometry"); sep = N("ShaderNodeSeparateXYZ"); L.new(ge.outputs["Position"], sep.inputs[0]); mu, mv = N("ShaderNodeMapRange"), N("ShaderNodeMapRange"); L.new(sep.outputs[0], mu.inputs[0]); L.new(sep.outputs[1], mv.inputs[0]); mu.inputs[1].default_value, mu.inputs[2].default_value = x0, x1; mv.inputs[1].default_value, mv.inputs[2].default_value = -z1, -z0
        cb = N("ShaderNodeCombineXYZ"); L.new(mu.outputs[0], cb.inputs[0]); L.new(mv.outputs[0], cb.inputs[1]); pt = N("ShaderNodeTexImage"); pt.image = bpy.data.images.load(f"{WORK}/tex/paint.png"); pt.image.colorspace_settings.name = "Non-Color"; L.new(cb.outputs[0], pt.inputs[0]); sp = N("ShaderNodeSeparateColor"); L.new(pt.outputs[0], sp.inputs[0])
        def over(c, k, col_): x = N("ShaderNodeMix"); x.data_type = "RGBA"; L.new(k, x.inputs[0]); L.new(c, x.inputs[6]); x.inputs[7].default_value = (*col_, 1); return x.outputs[2]
        def m_(op, a, b_): x = N("ShaderNodeMath"); x.operation = op; [L.new(v, x.inputs[i]) if hasattr(v, "links") else setattr(x.inputs[i], "default_value", v) for i, v in enumerate((a, b_))]; x.use_clamp = True; return x.outputs[0]
        ns = N("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = .8; ns.inputs["Detail"].default_value = 8; L.new(ge.outputs["Position"], ns.inputs["Vector"]); fr = m_("SUBTRACT", 1, sp.outputs[2])
        col = over(over(over(over(col, sp.outputs[0], (.62, .62, .60)), sp.outputs[1], (.62, .36, .03)), m_("MULTIPLY", fr, .10), (.62, .68, .75)), m_("MULTIPLY", sp.outputs[2], .7), (.012, .013, .015)); ro = N("ShaderNodeMapRange"); L.new(sp.outputs[2], ro.inputs[0]); ro.inputs[3].default_value = .9; ro.inputs[4].default_value = .06; bs.inputs["Specular IOR Level"].default_value = .5; L.new(ro.outputs[0], bs.inputs["Roughness"])
        gr = N("ShaderNodeMath"); gr.operation = "GREATER_THAN"; L.new(sep.outputs[0], gr.inputs[0]); gr.inputs[1].default_value = G["grass"]["x"][0]; g2 = N("ShaderNodeMath"); g2.operation = "LESS_THAN"; L.new(sep.outputs[1], g2.inputs[0]); g2.inputs[1].default_value = -G["grass"]["z"][0]; col = over(col, m_("MULTIPLY", gr.outputs[0], g2.outputs[0]), (.23, .30, .22))
    if kind == "steel" and MODE == "look": bs.inputs["Metallic"].default_value = 1; bs.inputs["Roughness"].default_value = .25
    L.new(col, bs.inputs["Base Color"]); return m
MATS = {}; OBJ = {}
for name, b in BAGS.items():
    k = name.split("@")[0]
    if k not in MATS: MATS[k] = material(k)
    OBJ[name] = to_blender(b, MATS[k], SC)
env = np.load(f"{WORK}/tex/env.npy"); eh, ew = env.shape[:2]; ei = bpy.data.images.new("morning", ew, eh, float_buffer=True); ei.colorspace_settings.name = "Linear Rec.709"; ei.pixels.foreach_set(np.dstack([env, np.ones((eh, ew))])[::-1].astype(np.float32).ravel()); ei.update()
w = bpy.data.worlds.new("sky"); SC.world = w; w.use_nodes = True; nt = w.node_tree; en = nt.nodes.new("ShaderNodeTexEnvironment"); en.image = ei; nt.links.new(en.outputs[0], nt.nodes["Background"].inputs[0]); BG = nt.nodes["Background"]; BG.inputs[1].default_value = SKY_GAIN
sl = bpy.data.lights.new("sun", "SUN"); sl.angle = math.radians(1.0); sl.color = SUN_COL; SUN = bpy.data.objects.new("sun", sl); SC.collection.objects.link(SUN); SUN.rotation_mode = "QUATERNION"; SUN.rotation_quaternion = Vector(b3(SUNWARD)).to_track_quat("Z", "Y"); sl.energy = SUN_E

LAMPS = [] # the classroom globes and the corridor tubes: they are baked as a light of their own, which the game can turn up and down
def lamp(at, e, r): k = bpy.data.lights.new("lamp", "POINT"); k.energy = e; k.color = (1, .74, .44); k.shadow_soft_size = r; k["e"] = e; o = bpy.data.objects.new("lamp", k); o.location = b3(at); SC.collection.objects.link(o); LAMPS.append(o)
[lamp((x, 3.5, z), 170, .15) for x in (-3.5, -.3) for z in (-6.25, -10.0)]; [lamp(((A_["hall"]["x"][0] + A_["hall"]["x"][1]) / 2, 2.35, A_["z"][1] - 1.15 - i * 1.75), 36, .12) for i in range(3)]

if MODE == "look":
    src = open(f"{ROOT}/lib/toss/levels/playground.ts").read(); lv = {}
    for m in re.finditer(r'id: "(p\d+)".*?(?=\n  \},)', src, re.S):
        for i, c in enumerate(re.findall(r'cam: \{ at: (\[[^\]]+\]), look: (\[[^\]]+\]), fov: ([\d.]+)', m[0])): lv[m[1] + (f".{i + 1}" if i else "")] = (json.loads(c[0]), json.loads(c[1]), float(c[2]))
    size = sys.argv[6] if len(sys.argv) > 6 else "390x664"
    for id_ in sys.argv[4].split(","):
        if ":" in id_: v = [float(x) for x in id_.split(":")[:7]]; a, l, fov = v[:3], v[3:6], v[6]; id_ = id_.split(":")[7] if id_.count(":") > 6 else "free"
        else: a, l, fov = lv[id_]
        cam = bpy.data.cameras.new("c"); cam.sensor_fit = "VERTICAL"; cam.angle_y = math.radians(fov); co = bpy.data.objects.new("c", cam); SC.collection.objects.link(co); co.location = b3(a); co.rotation_mode = "QUATERNION"; co.rotation_quaternion = Vector(b3(np.array(l) - np.array(a))).to_track_quat("-Z", "Y"); SC.camera = co
        SC.render.resolution_x, SC.render.resolution_y = (int(x) for x in size.split("x")); SC.cycles.samples = int(sys.argv[5]) if len(sys.argv) > 5 else 16; SC.cycles.use_denoising = True; SC.view_settings.view_transform = "AgX"; SC.view_settings.look = "AgX - Medium High Contrast"; SC.view_settings.exposure = .25; SC.render.filepath = f"{WORK}/out/look_{id_}.png"; t = time.time()
        with quiet(): bpy.ops.render.render(write_still=True)
        print("look", id_, f"{time.time() - t:.0f}s", flush=True)
else:
    from playground_bake import bake_all
    bake_all(globals())
