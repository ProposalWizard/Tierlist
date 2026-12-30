"""World 4, the Rooftops: builds the roofs, lights them with a real red sunset, bakes the light, writes the files.

   python rooftops.py PACKS WORK look "ax,ay,az,lx,ly,lz,fov" [samples] [size]   a quick picture
   python rooftops.py PACKS WORK bake [quality]
   python rooftops.py PACKS WORK write
   python rooftops.py PACKS WORK sky                       the sky picture

The sun goes down along -z, between two tower blocks. Only the roofs are here: everything below the gutters, and the
whole city, is drawn by components/toss/worlds/rooftops/city.ts. Places come from lib/toss/sets/rooftops.json.
"""
import sys, os, json, math, time, io, contextlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE))
import numpy as np
from kit import *
import bpy
from mathutils import Vector
import rooftops_toys

PACKS, WORK, MODE = sys.argv[1], sys.argv[2], sys.argv[3]; NAME = "rooftops"; RECT = None; PANO = (0, 1.8, 3)
G = json.load(open(f"{ROOT}/lib/toss/sets/rooftops.json")); R = G["roofs"]; quiet = lambda: contextlib.redirect_stdout(io.StringIO())
AZ, EL = math.radians(G["sun"]["az"]), math.radians(G["sun"]["el"]); SUNWARD = np.array([math.sin(AZ) * math.cos(EL), math.sin(EL), -math.cos(AZ) * math.cos(EL)])
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; SC.render.engine = "CYCLES"; SC.cycles.device = "CPU"; SC.render.threads_mode = "FIXED"; SC.render.threads = int(os.environ.get("THREADS", "2"))
BAGS = {}
def bag(n): return BAGS.setdefault(n, Bag(n))   # material@which roof (x = the crane, v = the railway)
WHITE_, CREAM, BLACK, STEEL, LEAD, STONE, DARK, RUST = (.70, .69, .66, 0), (.60, .54, .42, 0), (.02, .02, .022, 0), (.40, .41, .43, 0), (.17, .175, .185, 0), (1.0, .95, .88, 0), (.05, .05, .055, 0), (.22, .10, .055, 0)
YEL, RED, POT = (.60, .33, .015, 0), (.50, .03, .02, 0), (.36, .13, .065, 0); WARM = (1.0, .66, .34, 0)
def plain(b, size, M, tint, bevel=.006, cuts=(0, 0, 0), skip=""): box(b, size, M, bevel, cuts, 0, (1, 1), None, tint, skip)
def brick(b, size, M, tint=(1, 1, 1, 0), cuts=(0, 0, 0), skip="", bevel=.008): box(b, size, M, bevel, cuts, 0, (1.35, 1.35), None, tint, skip)
def slab(b, size, M, tint=STONE, cuts=(0, 0, 0), skip=""): box(b, size, M, .014, cuts, 0, (2.2, 2.2), None, tint, skip)
def rod(b, a, c, r=.02, tint=STEEL, n=8): tube(b, [a, c], r, n, tint=tint, caps=True)
BRICKS = {"a": (1, .96, .92, 0), "b": (1.05, .82, .72, 0), "c": (.92, .92, .95, 0), "d": (1.1, .95, .8, 0), "e": (.95, .85, .8, 0)}

def roof(z, inner=True):
    q = R[z]; (x0, x1), (z0, z1), y = q["x"], q["z"], q["y"]; h, t = G["parapet"]["h"], G["parapet"]["t"]; f, br, co = bag(f"roof@{z}"), bag(f"brick@{z}"), bag(f"slab@{z}"); tint = BRICKS.get(z, (.9, .9, .92, 0)); fine = z in "abct"
    holes = []; s = G["skylight"]
    if z == "b": holes = [(s["x"] - s["w"] - x0, s["x"] + s["w"] - x0, s["z"] - s["d"] - z0, s["z"] + s["d"] - z0)]
    n = .55 if fine else 1.4; sheet(f, (x0, y, z0), (x1 - x0, 0, 0), (0, 0, z1 - z0), int((x1 - x0) / n), int((z1 - z0) / n), (3.1, 3.1), holes=holes, flip=True)
    # felt laid in strips, and turned up the wall with a lead edge
    for i in range(1, int((x1 - x0) / 1.0)):
        if fine and z != "b": box(f, (.10, .012, z1 - z0 - 2 * t), T(x0 + i * 1.0, y + .004, (z0 + z1) / 2), .004, (0, 0, 10 if fine else 0), 2, (3.1, 3.1), tint=(.9, .9, .9, 0), skip="-y")
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; w, d = x1 - x0, z1 - z0; cu = int(w / .8), int(d / .8)
    for M_, L, k in ((T(cx, 0, z0 + t / 2), w, cu[0]), (T(cx, 0, z1 - t / 2), w, cu[0]), (T(x0 + t / 2, 0, cz) @ RY(90), d - 2 * t, cu[1]), (T(x1 - t / 2, 0, cz) @ RY(90), d - 2 * t, cu[1])):
        brick(br, (L, h + .9, t), T(0, y + h / 2 - .45 - .03, 0) @ M_, tint, (k, 3, 0), "+y-y"); n_ = max(2, round(L / .9))
        for i in range(n_): slab(co, (L / n_ - .008, .07, t + .10), T(0, y + h - .025, 0) @ M_ @ T(-L / 2 + (i + .5) * L / n_, 0, 0), vary(STONE, .10))
        if fine: plain(bag(f"plain@{z}"), (L, .16, .012), T(0, y + .09, 0) @ M_ @ T(0, 0, (t / 2 + .006) * (1 if (M_[2, 3] < cz if abs(M_[0, 0]) > .5 else M_[0, 3] < cx) else -1)), LEAD, .004, (k, 0, 0))
    slab(co, (w + .30, .16, d + .30), T(cx, y - .55, cz), shade(STONE, .85), (cu[0], 0, cu[1]), "+y-y"); slab(co, (w + .16, .10, d + .16), T(cx, y - .70, cz), shade(STONE, .8), (cu[0], 0, cu[1]), "+y-y") # a stone band under the gutter
for z in R: roof(z)

def pots(z, x, y, zz, w, h, d):
    b, c = bag(f"brick@{z}"), bag(f"clay@{z}"); brick(b, (w, h - .30, d), T(x, y + (h - .30) / 2, zz), (1, .9, .85, 0), (2, 6, 3), "-y")
    for k, (o, hh) in enumerate(((.05, .09), (.09, .10), (.05, .07))): brick(b, (w + o, hh, d + o), T(x, y + h - .26 + k * .085, zz), (1, .9, .85, 0), (2, 0, 3))
    slab(bag(f"slab@{z}"), (w - .02, .05, d - .02), T(x, y + h - .01, zz), shade(STONE, .8)); n = round(d / .42)
    for i in range(n): lathe(c, [(.13, 0), (.14, .03), (.115, .07), (.10, .34), (.115, .37), (.12, .43), (.10, .44), (.085, .43), (.08, .2)], 18, T(x, y + h, zz - d / 2 + (i + .5) * d / n), tint=vary(POT, .15))
    plain(bag(f"plain@{z}"), (w + .05, .20, d + .05), T(x, y + .10, zz), LEAD, .01, (2, 0, 3))
def aerial(z, x, y, zz, h=1.7, yaw=20):
    b = bag(f"plain@{z}"); rod(b, (x, y, zz), (x, y + h, zz), .017); M = T(x, y + h - .1, zz) @ RY(yaw); rod(b, *[(M @ np.array([0, 0, s, 1]))[:3] for s in (-.5, .6)], .01)
    for i in range(8): s = -.45 + i * .14; l = .26 - i * .014; rod(b, *[(M @ np.array([e * l, 0, s, 1]))[:3] for e in (-1, 1)], .005, STEEL, 5)
def ac(z, x, y, zz, w, h, d):
    b = bag(f"plain@{z}"); g = (.50, .51, .50, 0); plain(b, (w, h - .10, d), T(x, y + .10 + (h - .10) / 2, zz), g, .02, (4, 3, 3), "-y"); [plain(b, (.08, .10, d), T(x + s * (w / 2 - .12), y + .05, zz), DARK, .01) for s in (-1, 1)]
    for s in (1, -1):
        M = T(x - .16, y + .56, zz + s * d / 2) @ RX(90 * s); lathe(b, [(.0, -.05), (.30, -.05), (.31, .008), (.34, .012), (.35, 0)], 30, M, tint=DARK); lathe(b, [(.055, -.03), (.055, .0), (0, .006)], 14, M, tint=g)
        for k in range(5): a = k * 72; plain(b, (.23, .006, .10), M @ RY(a) @ T(.16, -.028, 0) @ RX(24), shade(STEEL, .8), .002)
        for r_ in (.10, .17, .24, .30): tube(b, [(M @ np.array([r_ * math.cos(a), .016, r_ * math.sin(a), 1]))[:3] for a in np.linspace(0, 2 * math.pi, 25)], .005, 5, tint=STEEL)
        for i in range(9): plain(b, (.22, .012, .02), T(x + .38, y + .30 + i * .06, zz + s * (d / 2 + .004)) @ RX(-30 * s), DARK, .003)
    rod(b, (x + w / 2 - .1, y + .3, zz + .1), (x + w / 2 + .22, y + .3, zz + .1), .022, LEAD); rod(b, (x + w / 2 + .22, y + .3, zz + .1), (x + w / 2 + .22, y, zz + .1), .022, LEAD)
for q in G["things"]:
    (x, y, zz), (w, h, d), k = q["at"], q["size"], q["kind"]; z = next(n for n, r in R.items() if r["x"][0] < x < r["x"][1] and r["z"][0] < zz < r["z"][1])
    if k == "stack": pots(z, x, y, zz, w, h, d); aerial(z, x + .05, y + h - .2, zz - d / 2 - .03, 2.0, 25 if x < 0 else -30)
    elif k == "ac": ac(z, x, y, zz, w, h, d)
    else: # the hut at the top of the stairs: a door, a lamp, and the city's big red button
        b, p, s = bag(f"brick@{z}"), bag(f"plain@{z}"), bag(f"slab@{z}"); brick(b, (w, h, d), T(x, y + h / 2, zz), (1.05, .86, .76, 0), (5, 5, 4), "-y"); slab(s, (w + .30, .14, d + .30), T(x, y + h + .05, zz), STONE, (4, 0, 4)); fz = zz + d / 2
        plain(p, (.02, 1.96, .84), T(x - w / 2 - .005, y + .98, zz + .2), (.05, .11, .12, 0), .01, (0, 4, 1)); plain(p, (.05, .04, .16), T(x - w / 2 - .03, y + 1.0, zz + .48), STEEL, .01)
        bx, by, bz = G["switch"]["at"]; r_ = G["switch"]["r"]
        plain(p, (.05, 1.2, .05), T(bx + .30, by + r_ + .55, fz + .03), DARK, .01, (0, 4, 0)); rod(p, (bx - .34, y, fz + .03), (bx - .34, by - r_, fz + .03), .018, STEEL)
        plain(p, (.34, .06, .14), T(bx, by + r_ + .30, fz + .07), DARK, .015); plain(bag(f"glow@{z}"), (.26, .03, .09), T(bx, by + r_ + .262, fz + .07), WARM, .006)
        aerial(z, x + .8, y + h + .1, zz - .8, 2.4, 60); rod(p, (x - .9, y + h, zz - .9), (x - .9, y + h + 1.1, zz - .9), .03)
        lathe(p, [(.0, 0), (.36, .09), (.40, .13), (.38, .12), (0, .02)], 26, T(x - .9, y + h + 1.05, zz - .85) @ RX(-60) @ RZ(20), tint=WHITE_)
def skylight():
    s = G["skylight"]; x, z, w, d, c, deep = s["x"], s["z"], s["w"], s["d"], s["curb"], s["deep"]; y = R["b"]["y"]; p, r = bag("plain@b"), bag("inside@b"); k = .09
    for a, b_, sx, sz in ((x - w - k / 2, z, k, 2 * d + 2 * k), (x + w + k / 2, z, k, 2 * d + 2 * k), (x, z - d - k / 2, 2 * w, k), (x, z + d + k / 2, 2 * w, k)): plain(p, (sx, c + .12, sz), T(a, y + c / 2 - .06, b_), LEAD, .012, (3, 1, 3))
    # the bedroom underneath: warm walls, a bed, a lamp
    yb = y - deep; wall = (.62, .40, .27, 0); W, D = w + .9, d + 1.0
    for o, du, dv, f in (((x - W, yb - .4, z - D), (2 * W, 0, 0), (0, deep + .2, 0), False), ((x + W, yb - .4, z + D), (-2 * W, 0, 0), (0, deep + .2, 0), False), ((x - W, yb - .4, z + D), (0, 0, -2 * D), (0, deep + .2, 0), False), ((x + W, yb - .4, z - D), (0, 0, 2 * D), (0, deep + .2, 0), False)): sheet(r, o, du, dv, 8, 6, tint=wall, flip=f)
    sheet(r, (x - W, yb - .4, z - D), (2 * W, 0, 0), (0, 0, 2 * D), 8, 8, tint=(.30, .15, .075, 0), flip=True); sheet(r, (x - W, y - .2, z - D), (2 * W, 0, 0), (0, 0, 2 * D), 1, 1, tint=(.7, .66, .6, 0), holes=[(W - w, W + w, D - d, D + d)])
    for sx in (-1, 1): sheet(r, (x + sx * w, y - .22, z - d), (0, 0, 2 * d), (0, .3, 0), 4, 2, tint=(.7, .66, .6, 0), flip=sx > 0)
    for sz in (-1, 1): sheet(r, (x - w, y - .22, z + sz * d), (2 * w, 0, 0), (0, .3, 0), 4, 2, tint=(.7, .66, .6, 0), flip=sz > 0)
    cloth = bag("cloth@b"); NX, NZ = 26, 22; X_ = np.linspace(-1.02, 1.02, NX); Z_ = np.linspace(-.92, .92, NZ); P = []; 
    H = lambda u, v: .03 * math.sin(u * 5 + v * 2.2) + .022 * math.sin(v * 8 - u * 3) - .22 * max(0, abs(u) - .85) / .17 - .22 * max(0, abs(v) - .78) / .14
    for u in X_:
        for v in Z_: P.append((x + u, yb - .02 + H(u, v), z + v))
    P = np.array(P); N = []
    for u in X_:
        for v in Z_: e = .01; N.append(unit(np.array([-(H(u + e, v) - H(u - e, v)) / (2 * e), 1, -(H(u, v + e) - H(u, v - e)) / (2 * e)])))
    F = []; 
    for i in range(NX - 1):
        for j in range(NZ - 1): a = i * NZ + j; F += [(a, a + 1, a + NZ + 1), (a, a + NZ + 1, a + NZ)]
    C = np.array([(.10, .20, .34, 0) if (int((u + 2) / .17) + int((v + 2) / .17)) % 2 else (.62, .58, .50, 0) for u in X_ for v in Z_]); cloth.add(P, N, P[:, [0, 2]], F, C)
    for sx in (-1, 1): plain(cloth, (.62, .15, .36), T(x + sx * .45, yb + .10, z - .74), (.72, .70, .66, 0), .06, (5, 2, 4))
    plain(p, (2.1, .5, .07), T(x, yb + .1, z - D + .06), (.22, .10, .045, 0), .02); lx = x + w + .3; plain(p, (.4, .5, .4), T(lx, yb - .15, z - .72), (.22, .10, .045, 0), .02); lathe(bag("glow@bed"), [(.13, 0), (.085, .17), (.08, .17), (.12, 0)], 18, T(lx, yb + .32, z - .72), tint=(.9, .5, .22, 0)); rod(p, (lx, yb + .1, z - .72), (lx, yb + .32, z - .72), .015)
skylight()

def tank(q=G["tank"], on="c"):
    x, y, z = q["at"]; r, leg, h = q["r"], q["leg"], q["h"]; w, p = bag(f"wood@{on}"), bag(f"plain@{on}"); y1 = y + leg; n = 26
    for i in range(n): a = 2 * math.pi * (i + .5) / n; box(w, (h, .05, 2 * math.pi * r / n - .012), T(x + r * math.cos(a), y1 + h / 2, z + r * math.sin(a)) @ RY(-math.degrees(a)) @ RZ(90), .008, (3, 0, 0), 0, (2.2, 2.2), None, vary((.55, .40, .30, .25), .16))
    lathe(p, [(r - .03, .02), (0, .02)], n, T(x, y1, z), tint=DARK)
    for k in (.12, .5, .95, 1.4, h - .12): lathe(p, [(r + .024, k - .02), (r + .036, k), (r + .024, k + .02)], 40, T(x, y1, z), tint=RUST)
    lathe(p, [(r + .14, h - .02), (r + .12, h + .02), (.10, h + .62), (.06, h + .72), (0, h + .74)], 30, T(x, y1, z), tint=(.13, .13, .14, 0), hard=25); lathe(p, [(r + .12, h - .03), (.0, h + .3)], 30, T(x, y1, z), tint=DARK)
    c = r * .74
    for sx in (-1, 1):
        for sz in (-1, 1): plain(p, (.11, leg, .11), T(x + sx * c, y + leg / 2, z + sz * c), RUST, .008, (0, 3, 0)); plain(p, (.26, .04, .26), T(x + sx * c, y + .02, z + sz * c), RUST, .008)
    for s in (-1, 1):
        plain(p, (2 * c + .3, .12, .10), T(x, y1 - .06, z + s * c), RUST, .008, (4, 0, 0)); plain(p, (.10, .12, 2 * c + .3), T(x + s * c, y1 - .16, z), RUST, .008, (0, 0, 4))
        rod(p, (x - c, y + .15, z + s * c), (x + c, y1 - .2, z + s * c), .015, RUST, 6); rod(p, (x + c, y + .15, z + s * c), (x - c, y1 - .2, z + s * c), .015, RUST, 6)
    for i in range(9): rod(p, (x - r - .13, y + .3 + i * .36, z - .17), (x - r - .13, y + .3 + i * .36, z + .17), .012, STEEL, 6)
    for s in (-1, 1): rod(p, (x - r - .13, y, z + s * .17), (x - r - .13, y1 + h, z + s * .17), .018)
tank(); tank({"at": [-6.6, R["s"]["y"], -27.6], "r": 1.35, "leg": 1.7, "h": 2.4}, "s")
def linen(b, x, y, z, w, h, c, k=0): # one thing hung out to dry, seen from both sides
    n = 7; P = [(x + w * i / (n - 1), y - h * j / 4 - .02 * math.sin(i * 1.3) * j, z + .05 * math.sin(i * 1.7 + k) * j / 4) for i in range(n) for j in range(5)]; F = []
    for i in range(n - 1):
        for j in range(4): a = i * 5 + j; F += [(a, a + 1, a + 6), (a, a + 6, a + 5)]
    F = np.array(F); N = np.tile([0, .1, 1.0], (len(P), 1)); b.add(P, N, np.array(P)[:, :2], F, c); b.add(P, -N, np.array(P)[:, :2], F[:, ::-1], c)
def towers(): # what people leave outside their windows, storey by storey (they line up with the windows in city.ts)
    rng = np.random.default_rng(8); q = R["t"]; b = bag("iron@t"); z = q["z"][1]; w, d, x, ST_ = 3.0, .95, 7.7, 1.95; top = q["y"] - 1.37; n = 14; I = (.045, .04, .04, 0)
    for k in range(n): # the iron stairs down the front of the short one
        y = top - ST_ * (k + 1) + .02; box(b, (w, .05, d), T(x, y, z + d / 2), .008, (4, 0, 1), tint=I)
        for yy in (.45, .9): rod(b, (x - w / 2, y + yy, z + d), (x + w / 2, y + yy, z + d), .018, I, 4); [rod(b, (x + s * w / 2, y + yy, z), (x + s * w / 2, y + yy, z + d), .018, I, 4) for s in (-1, 1)]
        for i in range(9): rod(b, (x - w / 2 + i * w / 8, y, z + d), (x - w / 2 + i * w / 8, y + .9, z + d), .011, I, 3)
        for s in (-1, 1): rod(b, (x + s * (w / 2 - .1), y - .6, z), (x + s * (w / 2 - .1), y, z + d - .1), .02, I, 4)
        if k < n - 1:
            s = 1 if k % 2 else -1; a, c = np.array([x + s * 1.1, y, z + .55]), np.array([x - s * .7, y - ST_, z + .55])
            for o in (-.24, .24): rod(b, a + [0, 0, o], c + [0, 0, o], .025, I, 4); rod(b, a + [0, .8, o], c + [0, .8, o], .014, I, 4)
            for i in range(1, 9): e = a + (c - a) * i / 9; box(b, (.2, .02, .46), T(*e), .003, tint=I)
        if rng.uniform() > .45: box(bag("clay@t"), (.5, .16, .2), T(x + rng.uniform(-1, 1), y + .1, z + d - .14), .02, tint=POT); [lathe(bag("clay@t"), [(0, 0), (.09, .05), (.07, .16), (0, .22)], 7, T(x + rng.uniform(-1.1, 1.1), y + .16, z + d - .14), tint=(.03, .07, .025, 0)) for _ in range(2)]
    q = R["s"]; b, c = bag("iron@s"), bag("cloth@s"); z = q["z"][1]; top = q["y"] - 1.37; w, d = 2.35, 1.0; COL = [(.62, .60, .55, 0), (.50, .10, .06, 0), (.10, .20, .36, 0), (.62, .42, .12, 0), (.16, .30, .20, 0), (.60, .58, .54, 0)]
    for k in range(17): # balconies on the tall one
        y = top - ST_ * (k + 1) + .1
        for x in (-5.33, -8.0):
            box(b, (w, .14, d), T(x, y, z + d / 2), .012, (3, 0, 1), tint=(.20, .185, .17, 0)); solid = rng.uniform() > .55
            if solid: box(b, (w, .78, .05), T(x, y + .46, z + d - .03), .01, (4, 2, 0), tint=tuple(np.array([(.16, .20, .21), (.22, .15, .11), (.21, .20, .18)][int(rng.integers(3))])) + (0,))
            else: [rod(b, (x - w / 2 + i * w / 12, y, z + d - .03), (x - w / 2 + i * w / 12, y + .85, z + d - .03), .011, I, 3) for i in range(13)]
            rod(b, (x - w / 2, y + .87, z + d - .03), (x + w / 2, y + .87, z + d - .03), .025, I, 5); [box(b, (.05, .80, d - .06), T(x + s * (w / 2 - .03), y + .46, z + d / 2), .008, (0, 2, 1), tint=(.17, .16, .15, 0)) for s in (-1, 1)]
            if rng.uniform() > .5: # the wash
                u = x - w / 2 + .12; yy = y + (1.55 if rng.uniform() > .4 else .9); zz = z + d + (.02 if yy < y + 1 else -.12); rod(b, (x - w / 2, yy, zz), (x + w / 2, yy, zz), .006, I, 3)
                while u < x + w / 2 - .4: ww = rng.uniform(.28, .6); linen(c, u, yy, zz + .012, min(ww, x + w / 2 - .06 - u), rng.uniform(.4, .8), vary(COL[int(rng.integers(6))], .1), u); u += ww + rng.uniform(.04, .2)
    q = R["d"]; b, c = bag("iron@d"), bag("cloth@d"); y = q["y"]; za = -5.6
    for x in (-15.2, -9.3): rod(b, (x, y, za), (x, y + 2.1, za), .035, STEEL, 6)
    rod(b, (-15.2, y + 2.0, za), (-9.3, y + 1.96, za), .007, DARK, 3); u = -14.9
    while u < -9.9: ww = rng.uniform(.4, 1.0); linen(c, u, y + 1.98, za, ww, rng.uniform(.6, 1.2), vary(COL[int(rng.integers(6))], .1), u); u += ww + .1
towers()

def court(): # five-a-side in a cage on the far roof, under its own lights
    q = R["e"]; (x0, x1), (z0, z1), y = q["x"], q["z"], q["y"]; c = bag("court@e"); p = bag("plain@e"); g = (.022, .125, .060, 0); L = (.62, .64, .60, 0); zf = z0 + 1
    sheet(c, (x0 + .8, y + .012, z0 + .8), (x1 - x0 - 1.6, 0, 0), (0, 0, z1 - z0 - 1.6), 14, 18, tint=g, flip=True); ln = lambda a, b_, w, d: sheet(c, (a - w / 2, y + .016, b_ - d / 2), (w, 0, 0), (0, 0, d), max(1, int(w)), max(1, int(d)), tint=L, flip=True)
    for s in (x0 + 1.2, x1 - 1.2): ln(s, (z0 + z1) / 2, .08, z1 - z0 - 2.4)
    for s in (z0 + 1.2, -42.5, z1 - 1.2): ln(0, s, x1 - x0 - 2.4, .08)
    P = [(0 + 3.0 * math.cos(a), y + .016, -42.5 + 3.0 * math.sin(a)) for a in np.linspace(0, math.pi, 25)]; Q = [(3.08 * math.cos(a), y + .016, -42.5 + 3.08 * math.sin(a)) for a in np.linspace(0, math.pi, 25)]; A = np.array(P + Q); F = []
    for i in range(24): F += [(i, 25 + i, 26 + i), (i, 26 + i, i + 1)]
    F = np.array(F); n = np.cross(A[F[0][1]] - A[F[0][0]], A[F[0][2]] - A[F[0][0]]); F = F if n[1] > 0 else F[:, ::-1]; c.add(A, np.tile([0, 1, 0], (len(A), 1)), A[:, [0, 2]], F, L)
    H = 3.6
    for x in np.linspace(x0 + .5, x1 - .5, 5): rod(p, (x, y, z0 + .5), (x, y + H, z0 + .5), .035, DARK)
    for z in np.linspace(z0 + .5, z1 - 2.0, 6): [rod(p, (s, y, z), (s, y + H, z), .035, DARK) for s in (x0 + .5, x1 - .5)]
    for yy in (y + H, y + H / 2, y + .1): rod(p, (x0 + .5, yy, z0 + .5), (x1 - .5, yy, z0 + .5), .02, DARK, 6); [rod(p, (s, yy, z0 + .5), (s, yy, z1 - 2.0), .02, DARK, 6) for s in (x0 + .5, x1 - .5)]
    for i in range(48): x = x0 + .5 + i * (x1 - x0 - 1) / 47; rod(p, (x, y, z0 + .5), (x, y + H, z0 + .5), .006, DARK, 3)
    for i in range(26): rod(p, (x0 + .5, y + i * H / 25, z0 + .5), (x1 - .5, y + i * H / 25, z0 + .5), .006, DARK, 3)
    for sx in (-1, 1):
        for z in (z0 + 1.6, z1 - 3.0):
            x = sx * (x1 - .35); rod(p, (x, y, z), (x, y + 6.4, z), .06, STEEL); plain(p, (.5, .34, .9), T(x - sx * .1, y + 6.4, z) @ RZ(sx * 38), DARK, .02); plain(bag("flood@e"), (.44, .03, .84), T(x - sx * .1, y + 6.4, z) @ RZ(sx * 38) @ T(0, -.18, 0), (1, .95, .85, 0), .004)
court()

SIGN = {"K": [[(0, 0), (0, 1)], [(.6, 1), (.05, .45), (.62, 0)]], "N": [[(0, 0), (0, 1), (.6, 0), (.6, 1)]], "O": [[(.32 + .32 * math.sin(a), .5 + .5 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 21)]], "W": [[(0, 1), (.2, 0), (.42, .8), (.64, 0), (.84, 1)]], "I": [[(0, 0), (0, 1)]], "T": [[(0, 1), (.62, 1)], [(.31, 1), (.31, 0)]],
        "B": [[(0, 0), (0, 1), (.36, 1), (.52, .92), (.55, .76), (.50, .6), (.36, .53), (0, .53)], [(.36, .53), (.55, .44), (.60, .27), (.54, .08), (.36, 0), (0, 0)]], "A": [[(0, 0), (.32, 1), (.64, 0)], [(.12, .36), (.52, .36)]], "L": [[(0, 1), (0, 0), (.52, 0)]]}
def sign(): # the big one on the shorter tower, two rows so a phone sees all of it: dark until the power is back
    q = R["t"]; x0, x1, y, z = 3.95, 7.85, q["y"], q["z"][1]; b, s = bag("plain@t"), bag("sign@t"); W = 3.4; h = 1.12
    for word, y0 in (("KNOWIT", y + 2.15), ("BALL", y + .72)):
        adv = [(.84 if c == "W" else 0 if c == "I" else .64) + .30 for c in word]; k = min(W / (sum(adv) - .3), .86); x = (x0 + x1) / 2 - (sum(adv) - .3) * k / 2
        for c, a in zip(word, adv):
            for st in SIGN[c]: P = [(x + u * k, y0 + v * h, z - .10) for u, v in st]; tube(s, P, .05, 8, tint=(1, .16, .06, 0), caps=True); tube(b, [(px, py, pz - .09) for px, py, pz in P], .078, 6, tint=(.10, .02, .015, 0), caps=True)
            x += a * k
    for yy in (y + .6, y + 1.98, y + 3.4): rod(b, (x0, yy, z - .26), (x1, yy, z - .26), .03, DARK, 6)
    for x in np.linspace(x0 + .1, x1 - .1, 6): rod(b, (x, y, z - .28), (x, y + 3.45, z - .28), .035, DARK, 6); rod(b, (x, y + 3.2, z - .28), (x, y, z - 1.7), .025, DARK, 6)
sign()

def lattice(b, a, c, w, step, tint=YEL, r=.05, tri=False): # a square mast from a to c
    a, c = np.array(a, float), np.array(c, float); L = np.linalg.norm(c - a); n = int(L / step); d = (c - a) / L; u = np.array([0, 0, 1.0]) if abs(d[2]) < .9 else np.array([1.0, 0, 0]); v = np.cross(d, u); K = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; at = lambda i, k: a + d * L * i / n + (u * K[k % 4][0] + v * K[k % 4][1]) * w / 2
    for k in range(4): rod(b, at(0, k), at(n, k), r, tint, 5)
    for i in range(n):
        for k in range(4): rod(b, at(i, k + i % 2), at(i + 1, k + 1 - i % 2), r * .5, tint, 4)
def crane():
    (x, z), top = G["crane"]["at"], G["crane"]["top"]; b = bag("plain@x"); lattice(b, (x, G["street"], z), (x, top - .6, z), 1.5, 1.5)
crane()
def viaduct():
    z, y = G["rail"]["z"], G["rail"]["y"]; b = bag("far@v"); br = (.085, .042, .030, 0); yb = G["street"]; n = 28; s = 9.0
    for i in range(-n // 2, n // 2):
        x = i * s; plain(b, (1.7, y - yb - .5, 5.2), T(x, (y + yb) / 2, z), br, .01, (0, 1, 0), "-y+y"); r = (s - 1.7) / 2; top = y - .7; P = [(x + s / 2 - r * math.cos(a), min(top - r * .55 + r * .5 * math.sin(a), top)) for a in np.linspace(0, math.pi, 13)]
        for zz, f in ((z + 2.6, 1), (z - 2.6, -1)):
            A = [(px, py, zz) for px, py in P] + [(px, y + .25, zz) for px, py in P]; Fc = []
            for j in range(12): q = [(j, j + 1, j + 14), (j, j + 14, j + 13)]; Fc += q if f > 0 else [t[::-1] for t in q]
            b.add(A, np.tile([0, 0, f], (26, 1)), np.array(A)[:, :2], Fc, br)
        A = [(px, py, zz) for px, py in P for zz in (z - 2.6, z + 2.6)]; Fc = []
        for j in range(12): a = 2 * j; Fc += [(a, a + 3, a + 1), (a, a + 2, a + 3)]
        b.add(A, np.tile([0, -1, 0], (26, 1)), np.array(A)[:, [0, 2]], Fc, shade(br, .7))
    L = n * s; plain(b, (L, .28, 5.6), T(-s / 2, y - .12, z), (.13, .10, .085, 0), .02, (40, 0, 0), "-y"); [plain(b, (L, .5, .22), T(-s / 2, y + .26, z + q), (.10, .055, .04, 0), .02, (40, 0, 0)) for q in (-2.65, 2.65)]; [plain(b, (L, .10, .07), T(-s / 2, y + .06, z + q), (.35, .30, .28, 0), .01, (40, 0, 0)) for q in (-.72, .72)]
    for i in range(-7, 7): x = i * 18 + 4; rod(b, (x, y, z - 2.3), (x, y + 5.4, z - 2.3), .09, DARK, 6); rod(b, (x, y + 5.2, z - 2.3), (x, y + 5.2, z + .6), .05, DARK, 5)
    for yy in (4.6, 5.3): rod(b, (-L / 2, y + yy, z), (L / 2, y + yy, z), .015, DARK, 3)
viaduct()

# ---- what stops light but is drawn in the game: the walls below the gutters
SHELL = Bag("shell"); 
for q in R.values(): plain(SHELL, (q["x"][1] - q["x"][0] - .04, q["y"] - .5 - G["street"], q["z"][1] - q["z"][0] - .04), T(sum(q["x"]) / 2, (q["y"] - .5 + G["street"]) / 2, sum(q["z"]) / 2), (.16, .12, .10, 0), .01)

PHOTO = {"roof": "roof", "brick": "brick", "slab": "slab", "wood": "wood"}
def material(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]; bs.inputs["Roughness"].default_value = .8; bs.inputs["Specular IOR Level"].default_value = .5 if MODE == "look" else 0; L = nt.links; at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "tint"; out = nt.nodes["Material Output"]
    if kind in ("glow", "flood", "sign"):
        em = nt.nodes.new("ShaderNodeEmission"); L.new(at.outputs["Color"], em.inputs[0]); em.inputs[1].default_value = {"glow": 10, "flood": 30, "sign": 6}[kind] if MODE == "look" else 0; L.new(em.outputs[0], out.inputs[0]); return m
    ph = PHOTO.get(kind); col = at.outputs["Color"]
    if ph:
        im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(f"{WORK}/tex/{ph}_d.png", check_existing=True); mul = nt.nodes.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.inputs[0].default_value = 1; L.new(im.outputs[0], mul.inputs[6]); L.new(at.outputs["Color"], mul.inputs[7]); col = mul.outputs[2]
        if kind == "wood": mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; L.new(at.outputs["Alpha"], mx.inputs[0]); L.new(col, mx.inputs[6]); L.new(at.outputs["Color"], mx.inputs[7]); col = mx.outputs[2]
    L.new(col, bs.inputs["Base Color"])
    if MODE == "look" and kind == "roof": no = nt.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = .5; co = nt.nodes.new("ShaderNodeNewGeometry"); L.new(co.outputs["Position"], no.inputs["Vector"]); ra = nt.nodes.new("ShaderNodeMapRange"); ra.inputs[1].default_value = .48; ra.inputs[2].default_value = .56; ra.inputs[3].default_value = .5; ra.inputs[4].default_value = .03; L.new(no.outputs[0], ra.inputs[0]); L.new(ra.outputs[0], bs.inputs["Roughness"])
    return m
if MODE == "look":
    TB = rooftops_toys.build()
    for toy, x, y, z, yaw in json.loads(os.environ.get("TOYS", "[]")):
        for n, b in TB.items():
            if n.split(".")[0] == toy: a = b.arrays(); bag(f"{n.split('@')[1]}@toy").add(a[0], a[1], a[2], a[3], a[4], T(x, y, z) @ RY(yaw))
    r = np.random.default_rng(4) # a stand-in city, only for this picture
    for i in range(420):
        x, z = r.uniform(-130, 130), r.uniform(-190, 30); w, d = r.uniform(7, 16), r.uniform(7, 16); h = 8 + r.gamma(2.0, 4.0) + (18 if r.uniform() > .93 else 0)
        if any(q["x"][0] - w / 2 - 2 < x < q["x"][1] + w / 2 + 2 and q["z"][0] - d / 2 - 2 < z < q["z"][1] + d / 2 + 2 for q in R.values()) or abs(z + 66) < d / 2 + 5 or (abs(x) < 13 and z > -90) or (abs(x) < 20 and z > 0): continue
        plain(bag("plain@city"), (w, h, d), T(x, G["street"] + h / 2, z), tuple(r.uniform(.05, .16) * np.array([1, .85, .75])) + (0,), .01); cols, rows = int(w / 1.6), int(h / 2.1)
        for a in range(cols):
            for c in range(rows):
                if r.uniform() > .62: plain(bag("glow@city"), (.8, 1.1, .02), T(x - w / 2 + (a + .5) * w / cols, G["street"] + (c + .6) * 2.1, z + d / 2 + .02), tuple(np.array([1, .6, .28]) * r.uniform(.05, .35)) + (0,), .001)
MATS = {}; OBJ = {}; total = 0
for name, b in BAGS.items():
    k = name.split("@")[0]
    if k not in MATS: MATS[k] = material(k)
    OBJ[name] = to_blender(b, MATS[k], SC); total += b.tris()
sh_ = to_blender(SHELL, material("shell"), SC); print("triangles", total, {n: b.tris() for n, b in BAGS.items() if b.tris() > 3000}, flush=True)

import sky; sky.SUN_U, sky.SKY_GAIN = .665, .9; sky.rows_for = lambda e: np.maximum(np.asarray(e, float) - 5.0 * (1 - np.clip(np.asarray(e, float) / 90, 0, 1)) ** 3, .9 + .02 * np.asarray(e, float)) # where the photo's sun is, and its sea and houses pushed down behind the city
def fire(c, az, el): # the photo's own sunset, a little richer, deep blue high up
    L = (c @ np.array([.2126, .7152, .0722]))[..., None]; c = np.clip(L + (c - L) * 1.5, 0, None); hi = np.clip((el - 18) / 50, 0, 1)[..., None]; near = np.exp(-(np.abs(az) / 55) ** 2)[..., None] * np.exp(-np.clip(el, 0, 90) / 16)[..., None]
    return c * ((1 - hi) + hi * np.array([.55, .62, .95])) * (1 + near * np.array([.95, .10, -.05]))
sky.tone = fire
from sky import sky_image
if MODE == "sky": sky.game_sky(PACKS, G["sun"], f"{WORK}/out/rooftops_sky.png", pack="hdri_fire"); sys.exit(0)
w = bpy.data.worlds.new("sky"); SC.world = w; w.use_nodes = True; nt = w.node_tree; env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = sky_image(PACKS, G["sun"], "hdri_fire"); nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0]); BG = nt.nodes["Background"]; SKY_GAIN = sky.SKY_GAIN; BG.inputs[1].default_value = SKY_GAIN
sl = bpy.data.lights.new("sun", "SUN"); sl.angle = math.radians(1.6); sl.color = (1.0, .50, .22); SUN = bpy.data.objects.new("sun", sl); SC.collection.objects.link(SUN); SUN.rotation_mode = "QUATERNION"; SUN.rotation_quaternion = Vector(b3(SUNWARD)).to_track_quat("Z", "Y"); SUN_E = 11.0; sl.energy = SUN_E
LAMPS = []
def lamp(at, watts, col=(1, .62, .32), r=.10): l = bpy.data.lights.new("lamp", "POINT"); l.energy = watts; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new("lamp", l); o.location = b3(at); SC.collection.objects.link(o); LAMPS.append((l, watts)); return o
q = R["e"]; [lamp((s * 5.6, q["y"] + 6.2, z), 420, (1, .93, .82), .25) for s in (-1, 1) for z in (q["z"][0] + 1.6, q["z"][1] - 3.0)]
bx, by, bz = G["switch"]["at"]; lamp((bx, by + .62, bz + .16), 40); s = G["skylight"]; lamp((s["x"] + s["w"] + .3, R["b"]["y"] - s["deep"] + .45, s["z"] - .72), 70, (1, .60, .30)); lamp((s["x"], R["b"]["y"] - .7, s["z"] + .6), 26, (1, .66, .38))
[lamp((x, R["t"]["y"] + 1.8, R["t"]["z"][1] + .3), 60, (1, .2, .08), .3) for x in (4.6, 5.9, 7.2)]
for n in OBJ:
    if n.split("@")[0] in ("glow", "flood", "sign"): OBJ[n].visible_shadow = False; OBJ[n].visible_diffuse = False

if MODE == "look":
    q = [float(x) for x in sys.argv[4].split(",")]; a, l_, fov = q[:3], q[3:6], q[6]; night = float(os.environ.get("NIGHT", ".2")); BG.inputs[1].default_value = SKY_GAIN * (1 - .8 * night); sl.energy = SUN_E * max(0, 1 - 1.4 * night)
    for l, w_ in LAMPS: l.energy = w_ * min(1, night * 3 + .2)
    cam = bpy.data.cameras.new("c"); cam.sensor_fit = "VERTICAL"; cam.angle_y = math.radians(fov); cam.clip_end = 400; co = bpy.data.objects.new("c", cam); SC.collection.objects.link(co); co.location = b3(a); co.rotation_mode = "QUATERNION"; co.rotation_quaternion = Vector(b3(np.array(l_) - np.array(a))).to_track_quat("-Z", "Y"); SC.camera = co
    W_, H_ = [int(x) for x in (sys.argv[6] if len(sys.argv) > 6 else "390x844").split("x")]; SC.render.resolution_x, SC.render.resolution_y = W_, H_; SC.cycles.samples = int(sys.argv[5]) if len(sys.argv) > 5 else 32; SC.cycles.use_denoising = True; SC.view_settings.view_transform = "AgX"; SC.view_settings.look = "AgX - Medium High Contrast"; SC.view_settings.exposure = float(os.environ.get("EXPO", ".4")); SC.render.filepath = f"{WORK}/out/look_{os.environ.get('NAME', 'roof')}.png"; t = time.time()
    if "BALL" in os.environ:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.11, location=tuple(b3([float(x) for x in os.environ["BALL"].split(",")])), segments=32, ring_count=20); bpy.ops.object.shade_smooth()
    with quiet(): bpy.ops.render.render(write_still=True)
    print("look", f"{time.time() - t:.0f}s", flush=True)
else:
    from bake_street import bake_all, write
    (write if MODE == "write" else bake_all)(globals())
