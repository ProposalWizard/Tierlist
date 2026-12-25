"""World 2, the Street: builds it, lights it with a real rainy sunset, bakes the light, writes the files.

   python street.py PACKS WORK look "ax,ay,az,lx,ly,lz,fov" [samples] [size]   a quick picture
   python street.py PACKS WORK bake [quality]
   python street.py PACKS WORK write
   python street.py PACKS WORK sky                       the sky picture

The street runs away from you along -z into the sun; you start in a back yard behind a wall, across a road.
Places and sizes come from lib/toss/sets/street.json, the file the ball bounces off.
"""
import sys, os, json, math, time, io, contextlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE))
import numpy as np
from kit import *
import kit
import bpy
from mathutils import Vector
from shade_toys import free_model, covered_car
import street_toys

PACKS, WORK, MODE = sys.argv[1], sys.argv[2], sys.argv[3]
G = json.load(open(f"{ROOT}/lib/toss/sets/street.json")); INFO = json.load(open(f"{WORK}/tex/info.json")); CELL = json.load(open(f"{WORK}/tex/street.json"))["street"]; PLANKS = INFO["planks"]; quiet = lambda: contextlib.redirect_stdout(io.StringIO())
AZ, EL = math.radians(G["sun"]["az"]), math.radians(G["sun"]["el"]); SUNWARD = np.array([math.sin(AZ) * math.cos(EL), math.sin(EL), -math.cos(AZ) * math.cos(EL)])
RD, TE, SHOP, BED, PIPE, WALL, YARD, X1 = G["road"], G["terrace"], G["shop"], G["bedroom"], G["pipe"], G["wall"], G["yard"], G["cross"]; FRONT, KERB, HALF = RD["front"], RD["kerb"], RD["half"]
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; SC.render.engine = "CYCLES"; SC.cycles.device = "CPU"; SC.render.threads_mode = "FIXED"; SC.render.threads = int(os.environ.get("THREADS", "2"))
BAGS = {}
def bag(n): return BAGS.setdefault(n, Bag(n))   # material@zone: r, l = the two terraces near, R, L = far half, c = the cross road and yard, b = beyond
WHITE_, CREAM, BLACK, STEEL, LEAD, STONE = (.74, .73, .69, 0), (.66, .59, .45, 0), (.02, .02, .022, 0), (.42, .43, .44, 0), (.16, .165, .175, 0), (1.05, 1.0, .92, 0)
DOORS = [(.30, .015, .015, 0), (.02, .045, .14, 0), (.015, .10, .055, 0), (.55, .30, .02, 0), (.03, .03, .032, 0), (.02, .15, .17, 0), (.22, .05, .12, 0)]
def plain(b, size, M, tint, bevel=.006, cuts=(0, 0, 0), skip=""): box(b, size, M, bevel, cuts, 0, (1, 1), None, tint, skip)
def stone(b, size, M, tint=STONE, skip="", cuts=(0, 0, 0)): box(b, size, M, .01, cuts, 0, (9, 9), (.377 + rnd(0, .02), .378), vary(tint, .06), skip)

BRICKS = [(1, 1, 1, 0), (.86, .84, .86, 0), (1.12, 1.02, .92, 0), (.95, .82, .78, 0)]
RENDER = {3: (.70, .60, .42, 0), 6: (.30, .42, .46, 0), 12: (.66, .46, .40, 0), 15: (.62, .62, .57, 0)}
LIT = {}
def window(M, zn, a, c, e, f, seed, thr, style="sash", tone=WHITE_, out=True):
    """A window in a hole (a..c, e..f) of a wall standing at local z = 0, facing +z."""
    p, g, r = bag(f"plain@{zn}"), bag(f"glass@{zn}"), bag(f"room@{zn}"); m = (a + c) / 2; w = c - a; h = f - e; z = -.10; t = .05
    bar = lambda x, y, sx, sy, zz=z, d=.06: plain(p, (sx, sy, d), M @ T(x, y, zz), tone, .005)
    bar(m, e + t / 2, w, t); bar(m, f - t / 2, w, t); bar(a + t / 2, (e + f) / 2, t, h - 2 * t); bar(c - t / 2, (e + f) / 2, t, h - 2 * t); y = (e + f) / 2; bar(m, y, w - 2 * t, .045, z + .012)
    if w > 1.2:
        for k in (1 / 3, 2 / 3): bar(a + w * k, y, .06, h - 2 * t, z, .07)
    elif style == "bars": bar(m, y, .025, h - 2 * t, z, .03); bar(m, y + h / 4, w - 2 * t, .022, z, .03)
    sheet(g, (a + t, e + t, z), (w - 2 * t, 0, 0), (0, h - 2 * t, 0), 2, 2, tint=(.05, .06, .07, .25), M=M)
    # the room: a lit card with its own switch-on moment (paint = when), and curtains in front of it
    R = np.random.default_rng(seed); warm = [(1.0, .56, .24), (1.0, .66, .36), (1.0, .48, .2), (.9, .72, .5)][seed % 4]; sheet(r, (a - .1, e - .1, z - .42), (w + .2, 0, 0), (0, h + .2, 0), 3, 3, uv=(0, 0, 1, 1), tint=(*warm, thr), M=M)
    ct = [(.44, .24, .16, 0), (.55, .50, .40, 0), (.20, .26, .25, 0), (.40, .12, .10, 0), (.50, .42, .24, 0)][seed % 5]; cw = w * R.uniform(.18, .34)
    for s0 in (a - .02, c + .02 - cw):
        us = np.linspace(0, cw, 13); vs = np.linspace(e - .05, f + .05, 3); P = [(s0 + u, v, z - .12 + .022 * math.sin(u / cw * 6 * math.pi)) for u in us for v in vs]; N = [unit(np.array([-.022 * 6 * math.pi / cw * math.cos(u / cw * 6 * math.pi), 0, 1.0])) for u in us for v in vs]; k = 3; p.add(P, N, [(q[0], q[1]) for q in P], [t_ for i in range(12) for j in range(2) for q in [i * k + j] for t_ in ((q, q + k + 1, q + 1), (q, q + k, q + k + 1))], ct, M)
    if out: stone(bag(f"slab@{zn}"), (w + .22, .08, .2), M @ T(m, e - .04, .03) @ RX(4), skip="-z"); stone(bag(f"slab@{zn}"), (w + .3, .2, .05), M @ T(m, f + .1, .005), skip="-z")

def reveal(M, b, holes, tint, tex=(1.5, 1.5)):
    for a, c, e, f in holes: k = dict(tex=tex, tint=shade(tint, .92), M=M); d = .16; sheet(b, (a, e, 0), (0, 0, -d), (0, f - e, 0), 1, 2, **k); sheet(b, (c, e, 0), (0, f - e, 0), (0, 0, -d), 2, 1, **k); sheet(b, (a, f, 0), (c - a, 0, 0), (0, 0, -d), 2, 1, flip=False, **k)

def house(M, i, zn, kind="house", ends=(False, False), near=True):
    """One house of the terrace, 4.6 wide, front at local z = 0, middle at x = 0."""
    W, E, RDG, D = TE["w"], TE["eaves"], TE["ridge"], TE["deep"]; h = W / 2; painted = i in RENDER and kind == "house"; tint = RENDER[i] if painted else BRICKS[i % 4]; wall = bag(f"{'render' if painted else 'brick'}@{zn}"); b_ = bag(f"brick@{zn}"); p = bag(f"plain@{zn}"); R = np.random.default_rng(100 + i); fl = -1 if i % 2 else 1
    door = (-1.8, -.82) if fl > 0 else (.82, 1.8); gw = (-.35, 1.65) if fl > 0 else (-1.65, .35); ups = [(-1.75, -.80), (.55, 1.50)] if fl > 0 else [(-1.50, -.55), (.80, 1.75)]; thr = lambda: float(R.choice([.12, .2, .3, .38, .45, .55, .62, .72, .8, 2, 2]))
    if kind == "shop": holes = [(a, c, 3.45, 4.75) for a, c in ups]; y0 = 3.05
    else: holes = [(*door, 0, 2.55), (*gw, .92, 2.42)] + [(a, c, 3.4, 4.7) for a, c in ups]; y0 = 0
    if kind == "bed": bz = BED["z"]; mid = TE["z0"] - TE["w"] * (BED["house"] + .5); s = 1 if BED["side"] > 0 else -1; lo, hi = sorted(((bz[0] - mid) * s, (bz[1] - mid) * s)); other = [u for u in ups if (u[0] + u[1]) * (lo + hi) < 0] or [ups[0]]; holes = holes[:2] + [(lo, hi, BED["y"][0], BED["y"][1]), (*other[0], 3.4, 4.7)]
    sheet(wall, (-h, y0, 0), (W, 0, 0), (0, E - y0, 0), 14, 16, (1.5, 1.5), (rnd(), 0), tint, [(a + h, c + h, e - y0, f - y0) for a, c, e, f in holes], M=M); reveal(M, wall, holes, tint)
    if kind != "shop":
        window(M, zn, *gw, .92, 2.42, i * 3, thr()); a, c = door; m = (a + c) / 2; col = DOORS[int(R.integers(len(DOORS)))]
        plain(p, (.07, 2.55, .09), M @ T(a + .035, 1.275, -.10), WHITE_); plain(p, (.07, 2.55, .09), M @ T(c - .035, 1.275, -.10), WHITE_); plain(p, (c - a, .07, .09), M @ T(m, 2.515, -.10), WHITE_); plain(p, (c - a, .06, .09), M @ T(m, 2.1, -.10), WHITE_)
        plain(p, (c - a - .14, 1.93, .05), M @ T(m, 1.115, -.12), col, .006, (2, 4, 0)); pn = shade(col, .8)
        for x in (-.19, .19): plain(p, (.27, .55, .02), M @ T(m + x, .50, -.092), pn, .01); plain(p, (.27, .72, .02), M @ T(m + x, 1.42, -.092), pn, .01)
        plain(p, (.22, .045, .02), M @ T(m, .97, -.088), (.5, .36, .12, 0), .006); lathe(p, [(0, 0), (.028, 0), (.028, .02), (0, .035)], 10, M @ T(m + .32 * fl, 1.02, -.095) @ RX(90), tint=(.55, .4, .14, 0))
        t0 = thr(); sheet(bag(f"room@{zn}"), (a, 2.1, -.30), (c - a, 0, 0), (0, .45, 0), 1, 1, uv=(.3, .3, .7, .7), tint=(1, .6, .3, t0), M=M); sheet(bag(f"glass@{zn}"), (a + .07, 2.13, -.1), (c - a - .14, 0, 0), (0, .35, 0), 1, 1, tint=(.05, .06, .07, .25), M=M)
        stone(bag(f"slab@{zn}"), (c - a + .24, .16, .34), M @ T(m, KERB + .07, .12), skip="-y"); stone(bag(f"slab@{zn}"), (c - a + .34, .22, .05), M @ T(m, 2.67, .005), skip="-z")
    for k, (a, c) in enumerate(ups):
        if kind == "bed" and (a, c) != other[0]: continue
        window(M, zn, a, c, 3.45 if kind == "shop" else 3.4, 4.75 if kind == "shop" else 4.7, i * 3 + k + 1, thr(), "bars" if i % 3 == 0 else "sash")
    # band of darker brick, eaves, gutter, roof, chimney
    if kind != "shop" and not painted: sheet(b_, (-h, 2.92, .012), (W, 0, 0), (0, .16, 0), 6, 1, (1.5, 1.5), (0, .3), shade(tint, .62), M=M)
    plain(p, (W, .18, .03), M @ T(0, E - .02, .17), WHITE_, .004, (8, 0, 0)); sl = bag(f"slate@{zn}"); up = math.hypot(RDG - E, D / 2 + .22); st = [(1.0, 1, 1, 0), (.85, .88, .95, 0), (1.15, 1.05, 1.0, 0)][i % 3]
    sheet(sl, (-h, E + .06, .24), (W, 0, 0), (0, RDG - E, -(D / 2 + .22)), 8, 6, (2.4, 2.4), (rnd(), rnd()), st, M=M); sheet(sl, (h, E + .06, -D - .24), (-W, 0, 0), (0, RDG - E, D / 2 + .22), 4, 3, (2.4, 2.4), (rnd(), rnd()), st, M=M)
    tube(sl, [(-h, RDG + .05, -D / 2 + .02), (h, RDG + .05, -D / 2 + .02)], .10, 8, tint=(1.6, 1.1, .95, 0), M=M); tube(p, [(-h, E - .01, .27), (0, E - .014, .27), (h, E - .01, .27)], .058, 8, tint=BLACK, M=M)
    cx = -h if fl > 0 else h; ch = M @ T(cx, 0, -D / 2); by = RDG - .55; box(b_, (1.0, 1.65, .56), ch @ T(0, by + .82, 0), .006, (3, 6, 2), 1, (1.5, 1.5), None, BRICKS[(i + 1) % 4], "-y"); stone(bag(f"slab@{zn}"), (1.12, .09, .68), ch @ T(0, by + 1.68, 0))
    if i % 2 == 0 or near:
        for k in range(4): x = -.36 + k * .24; hh = R.uniform(.30, .46); lathe(p, [(.085, 0), (.095, .02), (.075, .06), (.07, hh - .05), (.09, hh - .03), (.09, hh), (.065, hh), (.06, 0)], 12, ch @ T(x, by + 1.72, 0), tint=vary((.36, .15, .075, 0), .2))
    if i % 3 == 1: # telly aerial
        a = ch @ T(.3, by + 1.7, 0); tube(p, [(0, 0, 0), (0, 1.3, 0)], .012, 5, a, tint=STEEL); tube(p, [(-.45, 1.25, 0), (.45, 1.25, 0)], .008, 4, a, tint=STEEL); [tube(p, [(x, 1.25, -.2 + abs(x) * .1), (x, 1.25, .2 - abs(x) * .1)], .005, 4, a, tint=STEEL) for x in np.linspace(-.42, .42, 7)]
    if i % 3 == 2: # dish
        a = M @ T(1.95 * fl, 4.95, .12) @ RY(-28) @ RX(-24); lathe(p, [(0, -.02), (.12, -.012), (.22, .012), (.29, .05), (.295, .055), (.22, .02), (0, -.012)], 18, a @ RX(90), tint=(.4, .41, .42, 0)); tube(p, [(0, -.2, .02), (0, -.02, .3)], .009, 5, a, tint=STEEL)
    if i % 2 == 0 and kind == "house": dx = h - .06; tube(p, [(dx, E - .05, .27), (dx, E - .28, .2), (dx, E - .5, .07), (dx, 4, .06), (dx, .3, .06), (dx, .14, .14)], .036, 8, M, tint=BLACK); [plain(p, (.12, .03, .05), M @ T(dx, y, .03), BLACK, .004) for y in (.9, 2.4, 3.9, 5.0)]
    for e, s in zip(ends, (-1, 1)): # a bare gable end
        if not e: continue
        g = b_ if not painted else wall; P = [(s * h, 0, 0), (s * h, 0, -D), (s * h, E, -D), (s * h, RDG, -D / 2), (s * h, E, 0)]; n = 12; vs = np.linspace(0, 1, 9); Q, U = [], []
        for zz in np.linspace(0, -D, n + 1):
            top = E + (RDG - E) * (1 - abs(zz + D / 2) / (D / 2))
            for v in vs: Q.append((s * h, top * v, zz)); U.append((-s * zz / 1.5, top * v / 1.5))
        k = len(vs); F = [t for a in range(n) for j in range(k - 1) for q in [a * k + j] for t in ((q, q + k + 1, q + 1), (q, q + k, q + k + 1))]; g.add(Q, np.tile([s, 0, 0.0], (len(Q), 1)), U, F if s > 0 else [f[::-1] for f in F], BRICKS[(i + 2) % 4], M)
        for zz0, zz1 in ((0.2, -D / 2), (-D - .2, -D / 2)): a_, c_ = np.array([s * (h + .03), E + .02, zz0]), np.array([s * (h + .03), RDG + .06, zz1]); d_ = c_ - a_; plain(p, (.05, .16, np.linalg.norm(d_)), M @ T(*((a_ + c_) / 2)) @ RX(math.degrees(math.atan2(d_[1], -d_[2])) * 1), WHITE_, .005)

def side(s, i): return T(s * FRONT, 0, TE["z0"] - TE["w"] * (i + .5)) @ RY(-90 if s > 0 else 90)
def build_terraces():
    n = TE["n"]
    for i in range(n):
        z = ("r", "R")[i > 3]; house(side(1, i), i, z, "bed" if i == BED["house"] else "house", (i == n - 1, i == 0), i < 4) # local +x runs to world +z on this side
        z = ("l", "L")[i > 3]; house(side(-1, i), i + 9, z, "shop" if i == 0 else "house", (i == 0, i == n - 1), i < 4)
    # the terraces along the cross road, seen past the corners, and more roofs behind
    for s in (-1, 1):
        for k in range(2): house(T(s * (15.6 + k * 4.6), 0, 5.4), 20 + k + (3 if s > 0 else 0), "c", "house", (s < 0 and False, False), False)

def build_home(): # your own house and next door's, behind the yard
    for k in range(3): house(T((k - 1) * TE["w"], 0, YARD["z"] + .6) @ RY(180), 27 + k, "h", "house", (k == 2, k == 0), False)

def build_shop():
    M = side(-1, 0); W = TE["w"]; h = W / 2; p, w_, g, r = bag("plain@l"), bag("wood@l"), bag("glass@l"), bag("room@l"); GR = (.022, .095, .062, .96); GD = (.45, .33, .10, 0)
    wd = lambda size, MM, t=GR, cuts=(0, 0, 0): box(w_, size, M @ MM, .008, cuts, int(np.argmax(size)), (2, 2), None, vary(t, .05))
    for x in (-h + .12, -.92, h - .12): wd((.22, 2.72, .16), T(x, 1.36 + .1, .02), cuts=(0, 5, 0)); wd((.28, .14, .22), T(x, .18, .03)); wd((.28, .10, .22), T(x, 2.72, .03))
    wd((W, .42, .12), T(0, 2.98 - .12, .05), cuts=(10, 0, 0)); wd((W + .06, .07, .24), T(0, 3.10, .09), cuts=(10, 0, 0)); plain(p, (W - .5, .02, .01), M @ T(0, 2.99, .112), GD, .002, (6, 0, 0)); plain(p, (W - .5, .02, .01), M @ T(0, 2.74, .112), GD, .002, (6, 0, 0))
    wd((2.9, .62, .10), T(.68, .43, .0), cuts=(6, 1, 0)); wd((2.9, .07, .2), T(.68, .77, .03), cuts=(6, 0, 0))
    for x in (.05, 1.15): wd((.05, 1.9, .06), T(x, 1.75, -.02), cuts=(0, 4, 0))
    sheet(g, (-.8, .8, -.02), (2.95, 0, 0), (0, 1.9, 0), 4, 3, tint=(.05, .06, .07, .15), M=M)
    # inside: shelves with goods under warm lamps
    for (o, du, dv, t) in (((-2.2, .1, -2.0), (4.4, 0, 0), (0, 2.8, 0), (.52, .44, .32, 0)), ((-2.2, .1, 0), (0, 0, -2.0), (0, 2.8, 0), (.5, .42, .3, 0)), ((2.2, .1, -2.0), (0, 0, 2.0), (0, 2.8, 0), (.5, .42, .3, 0)), ((-2.2, .1, 0), (4.4, 0, 0), (0, 0, -2.0), (.30, .20, .12, 0)), ((-2.2, 2.9, -2.0), (4.4, 0, 0), (0, 0, 2.0), (.55, .5, .42, 0))): sheet(p, o, du, dv, 5, 4, tint=t, M=M)
    R = np.random.default_rng(5)
    for y in (.95, 1.45, 1.95):
        plain(p, (4.0, .03, .3), M @ T(0, y, -1.8), (.42, .30, .18, 0), .004, (8, 0, 1)); x = -1.9
        while x < 1.9: k = R.uniform(.08, .16); hh = R.uniform(.12, .32); c = [(.5, .08, .05, 0), (.55, .35, .05, 0), (.08, .22, .1, 0), (.55, .5, .4, 0), (.1, .15, .3, 0)][int(R.integers(5))]; (lathe(p, [(k * .45, 0), (k * .45, hh * .8), (k * .3, hh * .95), (0, hh)], 8, M @ T(x + k / 2, y + .015, -1.78), tint=c) if R.random() < .5 else plain(p, (k, hh, .14), M @ T(x + k / 2, y + .015 + hh / 2, -1.78), c, .005)); x += k + .02
    for x in (-1.1, .3, 1.5): lathe(bag("glow@l"), [(0, -.045), (.045, -.01), (.045, .02), (0, .05)], 10, M @ T(x, 2.42, -.8), tint=(1, .66, .34, 0)); lathe(p, [(.05, .02), (.15, -.02), (.15, -.03), (.045, .05), (.02, .09), (0, .09)], 14, M @ T(x, 2.44, -.8), tint=(.05, .14, .09, 0)); tube(p, [(x, 2.5, -.8), (x, 2.9, -.8)], .004, 4, M, tint=BLACK)
    # the shop door stands open a hand's width; crates of fruit on a stand outside
    MD = M @ T(-1.72 - .3, 0, -.12) @ RY(18); plain(p, (.09, 2.2, .045), MD @ T(.045, 1.25, 0), (.022, .095, .062, 0)); plain(p, (.09, 2.2, .045), MD @ T(.80, 1.25, 0), (.022, .095, .062, 0)); plain(p, (.66, .5, .045), MD @ T(.42, .42, 0), (.022, .095, .062, 0)); plain(p, (.66, .10, .045), MD @ T(.42, 2.3, 0), (.022, .095, .062, 0)); sheet(g, (.09, .67, 0), (.66, 0, 0), (0, 1.58, 0), 2, 2, tint=(.05, .06, .07, .1), M=MD)
    for k, (col, rr) in enumerate((((.60, .20, .015, 0), .042), ((.45, .03, .02, 0), .038), ((.20, .30, .03, 0), .04))): # oranges, apples, pears
        C = M @ T(-.28 + k * .72, KERB, .50); [plain(w_ if False else p, (.05, .62, .05), C @ T(x, .31, z), (.22, .15, .09, 0), .004) for x in (-.28, .28) for z in (-.16, .18)]; X = C @ T(0, .64, .0) @ RX(16)
        for (s_, m_) in (((.62, .02, .44), T()), ((.62, .12, .02), T(0, .05, .22)), ((.62, .12, .02), T(0, .05, -.22)), ((.02, .12, .44), T(.31, .05, 0)), ((.02, .12, .44), T(-.31, .05, 0))): box(w_, s_, X @ m_, .004, (2, 0, 0), 0, (2, 2), None, (1.3, 1.2, 1.1, 0))
        for a in range(7):
            for b in range(5): lathe(p, [(0, -rr), (rr * .7, -rr * .72), (rr, 0), (rr * .7, rr * .72), (0, rr * .9)], 9, X @ T(-.25 + a * .083 + (b % 2) * .03, .055 + rnd(0, .035), -.17 + b * .083), tint=vary(col, .25))

def build_ground():
    zf, (c0, c1) = -46, X1["z"]; z0 = TE["z0"]; tar = bag("tar@g"); pv = bag("pave@g"); st = bag("slab@g"); p = bag("plain@g"); wall_z = WALL["z"]; k = .045
    sheet(tar, (-HALF, 0, c0), (2 * HALF, 0, 0), (0, 0, zf - c0), 10, 70, (3.4, 3.4), M=None); sheet(tar, (-20, 0, c1), (40, 0, 0), (0, 0, c0 - c1), 40, 8, (3.4, 3.4))
    for s in (-1, 1): # pavements and their kerbs, turning the corner
        a, b = sorted((s * HALF, s * FRONT)); [sheet(pv, (a, KERB, z_), (b - a, 0, 0), (0, 0, -26.7), 3, 35, (2.225, 2.225)) for z_ in (c0, c0 - 26.7)]; a, b = sorted((s * FRONT, s * 20)); sheet(pv, (a, KERB, c0), (b - a, 0, 0), (0, 0, z0 - c0 - .2), 26, 3, (2.2, 2.2))
        for i in range(58): z = c0 - .45 - i * .915; stone(st, (.13, .2, .905), T(s * (HALF + .035), KERB - .095, z), (.92, .9, .86, 0), "-y")
        for i in range(24): x = s * (HALF + .5 + i * .915); stone(st, (.905, .2, .13), T(x, KERB - .095, c0 - .03), (.92, .9, .86, 0), "-y")
    [sheet(pv, (x_, KERB, wall_z), (20, 0, 0), (0, 0, c1 - wall_z), 20, 2, (2.2, 2.2)) for x_ in (-20, 0)]; [stone(st, (.905, .2, .13), T(-14 + i * .915, KERB - .095, c1 + .03), (.92, .9, .86, 0), "-y") for i in range(31)]
    ln = lambda x, z, sx, sz: plain(p, (sx, .004, sz), T(x, .002, z), (.52, .51, .47, 0), .001, (0, 0, 2), "-y")
    for i in range(12): ln(0, -1.5 - i * 3.6, .10, 1.9)
    for i in range(12): ln(-HALF + .3 + i * .54, c0 - .35, .32, .2)
    for i in range(9): ln(-12 + i * 3.4, (c0 + c1) / 2, 1.9, .10)
    for x, z in ((-1.0, 1.4), (1.1, -11.5)): lathe(p, [(0, .004), (.30, .004), (.305, 0)], 26, T(x, 0, z), tint=(.09, .09, .095, 0)); [plain(p, (.05, .004, .05), T(x - .2 + a * .1, .005, z - .2 + b * .1), (.13, .13, .135, 0), .001) for a in range(5) for b in range(5) if (a - 2) ** 2 + (b - 2) ** 2 < 6]
    for s, z in ((1, 2.0), (-1, -4.0), (1, -16), (-1, -21)): plain(p, (.34, .012, .46), T(s * (HALF - .2), .002, z), (.05, .05, .055, 0), .003); [plain(p, (.28, .01, .018), T(s * (HALF - .2), .008, z - .18 + i * .06), (.12, .12, .125, 0), .002) for i in range(7)]

def lamp_post(x, z, zn, yaw):
    p = bag(f"plain@{zn}"); H = G["lamp"]["h"]; M = T(x, KERB if abs(x) > HALF else 0, z) @ RY(yaw); GN = (.018, .035, .03, 0)
    lathe(p, [(.14, 0), (.14, .06), (.115, .09), (.105, .75), (.12, .79), (.12, .84), (.07, .92), (.055, 1.1), (.042, H - .7), (.06, H - .68), (.06, H - .62), (.036, H - .58), (.03, H - .34)], 16, M, tint=GN); tube(p, [(-.26, H - .85, 0), (.26, H - .85, 0)], .014, 6, M, tint=GN)
    # the lantern: a four-sided glass box that tapers, a lid and a finial
    y = H - .34; R4 = lambda r, yy: [(r * a, yy, r * b) for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))]
    loft(p, [R4(.03, y), R4(.13, y + .03), R4(.13, y + .055)], M, tint=GN, crease=(1,)); loft(bag(f"lantern@{zn}"), [R4(.115, y + .055), R4(.185, y + .42)], M, tint=(1, .66, .34, 0)); loft(p, [R4(.22, y + .42), R4(.225, y + .45), R4(.10, y + .57), R4(.06, y + .59), R4(.05, y + .66), R4(.0, y + .72)], M, tint=GN, crease=(1, 2, 3), cap=(True, False))
    for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1)): tube(p, [(a * .118, y + .055, b * .118), (a * .188, y + .42, b * .188)], .010, 5, M, tint=GN)

def put(b, m, M, tint=WHITE): b.add(*m, tint, M)
def build_bits():
    for i, (x, z) in enumerate(G["lamps"]): lamp_post(x, z, "r" if x > 0 and z > -10 else "l" if z > -10 else "R" if x > 0 else "L", 0)
    # a funnel at the top of the downpipe by the second house, and the pipe
    p = bag("plain@r"); x, z, top = PIPE["x"], PIPE["z"], PIPE["top"]; R4 = lambda w, y, d=None: [(x + (w * a if a < 0 else FRONT - x), y, z + w * b) for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))]
    r = PIPE["r"]; loft(p, [R4(.075, top - .55), R4(.10, top - .5), R4(r + .035, top - .16), R4(r + .035, top), R4(r + .055, top), R4(r + .055, top + .03), R4(r + .02, top + .03), R4(r + .02, top - .14), R4(.05, top - .45)], tint=(.034, .05, .055, 0), crease=(1, 2, 3, 4, 5, 6, 7))
    tube(p, curve([(x + .02, top - .5, z), (x + .04, top - .8, z), (x + .04, 2, z), (x + .04, .8, z), (x + .035, .46, z), (x - .02, .30, z), (x - .16, .235, z)], 26), .135, 14, tint=(.034, .05, .055, 0)); tube(p, [(x - .13, .243, z), (x - .19, .228, z)], .15, 14, tint=(.034, .05, .055, 0), caps=False)
    for y in (.95, 1.9, 2.5): lathe(p, [(.135, -.03), (.15, -.03), (.15, .03), (.135, .03)], 14, T(x + .04, y, z), tint=(.034, .05, .055, 0)); plain(p, (.16, .04, .4), T(FRONT - .02, y, z), (.034, .05, .055, 0), .005)
    # by the doors: dustbins, boxes, rubbish bags, an air conditioner
    can = free_model(PACKS, "metal_trash_can", CELL["can"], "metal_trash_can", .22); P = can[0]; w = P[:, 0].max() - P[:, 0].min(); print("can", P.max(0).round(2), len(can[3])); bags_ = free_model(PACKS, "trashbag", CELL["bags"], None, .25); print("bags", bags_[0].max(0).round(2), len(bags_[3])); bx = free_model(PACKS, "cardboard_box_01", CELL["box"], None, .1); print("box", bx[0].max(0).round(2), len(bx[3])); ac = free_model(PACKS, "exterior_aircon_unit", CELL["ac"], None, .12); print("ac", ac[0].max(0).round(2), len(ac[3]))
    q = lambda z_: bag(f"street@{z_}"); put(q("L"), can, T(-4.55, KERB, -13.2) @ RY(80)); put(q("R"), can, T(4.5, KERB, -19.5) @ RY(-60)); put(q("l"), bx, T(-4.65, KERB, .4) @ RY(20)); put(q("l"), bx, T(-4.62, KERB + bx[0][:, 1].max(), .42) @ RY(52) @ S(.8)); put(q("L"), bags_, T(-4.5, KERB, -9.6) @ RY(140)); put(q("R"), bags_, T(4.5, KERB, -24.4) @ RY(20)); put(q("l"), ac, T(-FRONT + .2, 3.2, -1.4) @ RY(90))
    # telegraph pole
    pw = bag("wood@R"); lathe(pw, [(.14, 0), (.12, 3), (.10, 7.6), (0, 7.62)], 12, T(4.6, KERB, -8.7), (1, 2), (.55, .5, .46, 0)); [box(pw, (1.1, .09, .09), T(4.6, y, -8.7), .006, (3, 0, 0), 0, (2, 2), None, (.6, .55, .5, 0)) for y in (7.0, 7.35)]; [lathe(bag("plain@R"), [(.02, 0), (.035, .02), (.035, .05), (.02, .09), (0, .09)], 8, T(4.6 + x, y, -8.7), tint=(.5, .5, .46, 0)) for x in (-.45, -.2, .2, .45) for y in (7.05, 7.4)]
    # a covered car or two asleep down the far end
    car = street_toys_car(); put(q("R"), car, T(2.25, 0, -27) @ RY(1.5), (1.4, 1.5, 1.7, 0)); put(q("L"), car, T(-2.25, 0, -33) @ RY(181), (1.7, 1.45, 1.2, 0))
CAR = []
def street_toys_car():
    if not CAR: B = {}; covered_car(PACKS, WORK, B); CAR.append(B["car.body@street"].arrays()[:4])
    return CAR[0]

def build_yard():
    z, t, h = WALL["z"], WALL["t"], WALL["h"]; x0, x1 = YARD["x"]; b = bag("brick@c"); st = bag("slab@c"); BT = (1.5, 1.35, 1.2, 0); p = bag("plain@c")
    [box(b, (14, h + .1, t), T(x, h / 2 - .05, z), .004, (25, 5, 0), 0, (1.5, 1.5), (0, 0), BT, "-y") for x in (-7, 7)]; 
    for i in range(48): stone(st, (.58, .075, t + .1), T(-14 + .29 + i * .59, h + .035, z) @ RZ(rnd(-.5, .5)))
    for x in (-2.95, 2.95): box(b, (.36, h + .1, .36), T(x, h / 2 + .05, z), .004, (0, 6, 0), 1, (1.5, 1.5), None, BT); stone(st, (.46, .09, .46), T(x, h + .14, z))
    for x in (x0, x1): box(b, (t, h, 6), T(x, h / 2, z + 3), .004, (0, 5, 10), 2, (1.5, 1.5), (0, 0), BT, "-y"); [stone(st, (t + .1, .075, .58), T(x, h + .035, z + .4 + i * .59)) for i in range(10)]
    y = -.0; R = np.random.default_rng(8); zz = z + t / 2; 
    for r in range(8): # paving laid by hand
        xx = x0; dz = .62
        while xx < x1 - .1: # one slab at a time, each a hair out of level
            w = min(R.choice([.62, .93, .62]), x1 - xx); box(bag("slab@y"), (w - .012, .05, dz - .012), T(xx + w / 2, -.025 + R.uniform(-.002, .002), zz + (r + .5) * dz) @ RZ(R.uniform(-.25, .25)), .008, (2, 0, 2), 0, (1.9, 1.9), None, vary((.88, .86, .84, 0), .1), "-y"); xx += w
    sheet(bag("tar@g"), (x0, -.03, zz + 5.2), (x1 - x0, 0, 0), (0, 0, -5.2), 4, 4, (1, 1), tint=(.5, .4, .3, 0))
    for x, s in ((-3.9, 1.0), (-3.35, .7), (3.85, .9)): lathe(p, [(.0, .02), (.15 * s, .0), (.22 * s, .34 * s), (.25 * s, .35 * s), (.25 * s, .42 * s), (.21 * s, .42 * s), (.2 * s, .33 * s), (0, .33 * s)], 22, T(x, 0, z + .55), tint=vary((.36, .14, .07, 0), .1))
    for x, s, seed in ((-3.9, 1.0, 1), (-3.35, .7, 2), (3.85, .9, 3)): leafy(bag("leaf@c"), (x, .36 * s, z + .55), .34 * s, .62 * s, 150, seed)
LEAVES = INFO["leaves"]
def leafy(b, at, r, h, n, seed, key="wax", size=.09, tone=(.95, 1.0, .85)):
    """A round bush of single leaf cards."""
    R = np.random.default_rng(seed); c = LEAVES[key]
    for i in range(n):
        a, e = R.uniform(0, 2 * math.pi), R.uniform(-.2, 1.4); k = R.uniform(.55, 1) ; d = np.array([math.cos(a) * math.cos(e) * r, math.sin(e) * h * .8 + h * .1, math.sin(a) * math.cos(e) * r]) * k; s = size * R.uniform(.7, 1.3); out = unit(d + [0, .15, 0]); up = unit(np.cross(out, [math.sin(a), .2, -math.cos(a)])); rt = np.cross(up, out); p0 = np.array(at) + d; t = R.uniform(.55, 1.15) * (.5 + .5 * k); u0 = c[0] + c[2] * .08 + (i % 2) * 0; 
        P = [p0 - rt * s / 2, p0 + rt * s / 2, p0 + rt * s / 2 + up * s * 1.3 + out * s * .3, p0 - rt * s / 2 + up * s * 1.3 + out * s * .3]; b.add(P, np.tile(unit(out * .7 + [0, .5, 0]), (4, 1)), [(c[0] + c[2] * .05, c[1] + c[2] * .05), (c[0] + c[2] * .45, c[1] + c[2] * .05), (c[0] + c[2] * .45, c[1] + c[2] * .5), (c[0] + c[2] * .05, c[1] + c[2] * .5)], [(0, 1, 2), (0, 2, 3)], (tone[0] * t, tone[1] * t, tone[2] * t, 0))

def build_bedroom():
    (z0, z1), (y0, y1), D = BED["z"], BED["y"], BED["deep"]; x = FRONT; p = bag("plain@k"); w_ = bag("wood@k"); cz = (z0 + z1) / 2; r0, r1 = cz - 1.7, cz + 1.7; fl, ce = y0 - .75, y0 + 1.75; xb = x + D; WALLP = (.16, .24, .30, 0); CEIL = (.62, .58, .50, 0)
    for o, du, dv, t in (((xb, fl, r1), (0, 0, r0 - r1), (0, ce - fl, 0), WALLP), ((x + .16, fl, r1), (D - .16, 0, 0), (0, ce - fl, 0), WALLP), ((xb, fl, r0), (.16 - D, 0, 0), (0, ce - fl, 0), WALLP), ((x + .16, ce, r0), (D - .16, 0, 0), (0, 0, r1 - r0), CEIL)): sheet(p, o, du, dv, 10, 8, tint=t, flip=True)
    for i in range(16): box(w_, ((D - .1), .02, .205), T(x + D / 2 + .1, fl - .01, r0 + (i + .5) * .2125), .003, (5, 0, 0), 0, (2, 2), None, vary((1.5, 1.4, 1.3, 0), .15), "-y")
    plain(p, (.03, .14, r1 - r0), T(xb - .015, fl + .07, cz), WHITE_, .005, (0, 0, 8))
    # window: two casements thrown open, a sill inside and out
    tn = WHITE_; q = bag("plain@r"); t = .08; bar = lambda B, y, z, sy, sz, M=I4, d=.06, xx=0.: plain(B, (d, sy, sz), M @ T(xx, y, z), tn, .005)
    F0 = T(x + .10, 0, 0); bar(q, y0 + t / 2, cz, t, z1 - z0, F0); bar(q, y1 - t / 2, cz, t, z1 - z0, F0); bar(q, (y0 + y1) / 2, z0 + t / 2, y1 - y0, t, F0); bar(q, (y0 + y1) / 2, z1 - t / 2, y1 - y0, t, F0); stone(bag("slab@r"), (.24, .08, z1 - z0 + .24), T(x - .04, y0 - .04, cz), skip="+x"); plain(p, (.2, .03, z1 - z0 + .1), T(x + .24, y0 - .0, cz), WHITE_)
    for s, ze in ((1, z1 - .03), (-1, z0 + .03)): # hinged at the outer edges, swung out over the street
        L = (z1 - z0) / 2 - .04; M = T(x + .03, 0, ze) @ RY(-s * 156); hh = y1 - y0 - .1; bar(q, y0 + .08, -s * L / 2, .045, L, M, .04); bar(q, y1 - .08, -s * L / 2, .045, L, M, .04); bar(q, (y0 + y1) / 2, -s * .022, hh, .045, M, .04); bar(q, (y0 + y1) / 2, -s * (L - .022), hh, .045, M, .04); sheet(bag("glass@r"), (0, y0 + .1, -s * (L - .04)), (0, 0, s * (L - .08)), (0, hh - .1, 0), 2, 2, tint=(.05, .06, .07, .15), M=M)
    # curtains blowing out a little, a bed under the window's far side, a lamp, a shelf with a cup, a scarf and a round mirror on the wall
    for s, ze in ((1, z1 + .16), (-1, z0 - .16)):
        us = np.linspace(0, .34, 15); vs = np.linspace(y0 - .5, y1 + .12, 8); P = []; 
        for u in us:
            for v in vs: k = (y1 - v) / (y1 - y0); P.append((x + .30 + .03 * math.sin(u * 62) - .10 * max(0, k) ** 2 * (u / .34), v, ze - s * u))
        P = np.array(P); W = 8; F = [t_ for i in range(14) for j in range(7) for a in [i * W + j] for t_ in ((a, a + 1, a + W + 1), (a, a + W + 1, a + W))]; n = np.tile([-1.0, 0, 0], (len(P), 1)); n[:, 2] = np.repeat(np.cos(us * 62) * 1.2, W); [p.add(P, unit(n) * k_, P[:, 1:], F if (k_ * s > 0) else [f[::-1] for f in F], (.62, .52, .36, 0)) for k_ in (1, -1)]
    bx, bz = xb - 1.02, r0 + .55; plain(p, (1.95, .28, .92), T(bx, fl + .22, bz), (.30, .2, .12, 0), .02, (4, 0, 2)); plain(p, (1.92, .2, .90), T(bx, fl + .44, bz), (.62, .60, .55, 0), .08, (6, 0, 4)); plain(p, (1.36, .1, 1.0), T(bx - .28, fl + .54, bz), (.42, .055, .03, 0), .05, (8, 0, 6)); plain(p, (.38, .14, .62), T(xb - .28, fl + .60, bz), (.66, .64, .58, 0), .065, (3, 0, 4)); plain(p, (.06, .95, .98), T(xb - .05, fl + .47, bz), (.30, .2, .12, 0), .02)
    tz = r0 + 1.38; plain(p, (.42, .05, .42), T(xb - .25, fl + .56, tz), (.32, .21, .13, 0), .01); plain(p, (.38, .5, .38), T(xb - .25, fl + .27, tz), (.32, .21, .13, 0), .01); lathe(p, [(.08, 0), (.09, .02), (.03, .05), (.02, .2), (.035, .24), (0, .24)], 16, T(xb - .25, fl + .585, tz), tint=(.5, .4, .25, 0)); lathe(bag("lampshade@k"), [(.13, .20), (.085, .40)], 20, T(xb - .25, fl + .585, tz), tint=(1, .62, .3, 0))
    plain(p, (.2, .03, 1.1), T(xb - .1, fl + 1.55, cz + .75), (.36, .24, .14, 0), .005, (0, 0, 4)); lathe(p, [(.06, 0), (.065, .03), (.02, .06), (.02, .11), (.06, .15), (.09, .24), (.095, .3), (.085, .3), (.07, .22), (0, .16)], 18, T(xb - .1, fl + 1.565, cz + .55), tint=(.75, .52, .14, 0)); [plain(p, (.14, .2 + rnd(0, .07), .03 + rnd(0, .02)), T(xb - .1, fl + 1.68, cz + .8 + i * .055), vary([(.3, .06, .04, 0), (.08, .16, .25, 0), (.5, .42, .28, 0)][i % 3], .2), .003) for i in range(7)]
    for i in range(12): plain(p, (.015, .16, .085), T(xb - .012, fl + 2.12 - .06 * math.sin(math.pi * (i + .5) / 12), cz - .1 + i * .085), (.45, .04, .03, 0) if i % 2 else (.66, .64, .58, 0), .003)

def build_beyond():
    b = bag("far@b"); R = np.random.default_rng(12) # past the end: more terraces, trees, and a brick viaduct across the end of the road
    for s in (-1, 1):
        for i in range(5):
            z = -44 - i * 5.0; x = s * (FRONT + 3.7 + .4 * i); t = [(.12, .055, .035, 0), (.15, .07, .045, 0), (.10, .05, .035, 0)][i % 3]; plain(b, (7.4, 5.4, 4.8), T(x, 2.7, z), t, .01, skip="-y"); P = [(s * (FRONT + .2 * i) * 1.0, 5.4, z - 2.4), (s * (FRONT + .2 * i), 5.4, z + 2.4), (x, 7.8, z + 2.4), (x, 7.8, z - 2.4)]; P = P if s < 0 else P[::-1]; n = unit(np.cross(np.array(P[1]) - P[0], np.array(P[2]) - P[0])); b.add(P, np.tile(n, (4, 1)), np.zeros((4, 2)), [(0, 1, 2), (0, 2, 3)], (.05, .05, .055, 0)); plain(b, (.8, 1.4, 1.0), T(x, 8.0, z + 2.3), t, .01)
            for y in (1.7, 4.0): sheet(bag("room@b"), (s * (FRONT + .2 * i - .02), y - .6, z + .4 * s + s * .5), (0, 0, -s * 1.0), (0, 1.2, 0), 1, 1, uv=(0, 0, 1, 1), tint=(1, .6, .3, float(R.choice([.15, .3, .5, .7, 2]))), flip=s > 0) if False else None
    BR = (.115, .058, .04, 0); zv = -78; H = 8.2
    n = 12; aw = 5.2
    for k in range(-4, 5): # arches
        cx = k * 7.4; us = np.linspace(-3.7, 3.7, 25); low = [0 if abs(u) > aw / 2 else 3.4 + math.sqrt(max(0, (aw / 2) ** 2 - u * u)) for u in us]; P = [q for u, l in zip(us, low) for q in ((cx + u, l, zv), (cx + u, H, zv))]; b.add(P, np.tile([0, 0, 1.0], (len(P), 1)), np.zeros((len(P), 2)), [t for i in range(24) for a in [2 * i] for t in ((a, a + 3, a + 1), (a, a + 2, a + 3))], BR)
        P = [q for u, l in zip(us, low) for q in ((cx + u, l, zv), (cx + u, l, zv - 6))]; b.add(P, np.tile([0, -1.0, 0], (len(P), 1)), np.zeros((len(P), 2)), [t for i in range(24) for a in [2 * i] for t in ((a, a + 3, a + 1), (a, a + 2, a + 3))] + [t[::-1] for i in range(24) for a in [2 * i] for t in ((a, a + 3, a + 1), (a, a + 2, a + 3))], shade(BR, .6))
    plain(b, (70, .3, 6.4), T(0, H + .1, zv - 3), shade(BR, 1.2), .02, (20, 0, 0)); plain(b, (70, .7, .3), T(0, H + .5, zv), BR, .02, (20, 0, 0)); sheet(bag("tar@g"), (-3.1, -.02, -46), (6.2, 0, 0), (0, 0, -50), 4, 8, (6, 6)); sheet(bag("far@b"), (-60, -.05, -44), (120, 0, 0), (0, 0, -80), 4, 4, tint=(.06, .055, .05, 0))
    for i in range(46): # a town in the mist behind the arches, so the road goes somewhere
        s = R.choice([-1, 1]); z = R.uniform(-128, -92); ww, hh = R.uniform(5, 10), R.uniform(1.8, 3.0); x = s * R.uniform(4.5 if z > -110 else 0, 46); t = shade((.16, .11, .10, 0), R.uniform(.7, 1.2)); plain(b, (ww, hh, 5), T(x, hh / 2, z), t, .02, skip="-y"); [b.add([(x - ww / 2, hh, z + 2.5 * d), (x + ww / 2, hh, z + 2.5 * d), (x + ww / 2, hh + 2, z), (x - ww / 2, hh + 2, z)], np.tile(unit(np.array([0, .7, .7 * d])), (4, 1)), np.zeros((4, 2)), [(0, 1, 2), (0, 2, 3)] if d > 0 else [(0, 2, 1), (0, 3, 2)], shade(t, .6)) for d in (1, -1)]
    for i in range(34): s = R.choice([-1, 1]); r = R.uniform(1.6, 3.4); x = s * R.uniform(14, 44); z = R.uniform(-90, -84); lathe(b, [(0, -r), (r * .8, -r * .6), (r, .1), (r * .75, r * .7), (0, r)], 9, T(x, H + R.uniform(-1, 1.5), z) @ RY(R.uniform(0, 90)) @ RZ(R.uniform(-20, 20)), tint=(.03, .032, .02, 0))

for f in (build_terraces, build_home, build_shop, build_ground, build_bits, build_yard, build_bedroom, build_beyond): f()

# ------------------------------------------------------------ into Blender
PHOTO = {"brick": "brick", "render": None, "slab": "slab", "slate": "slate", "tar": "tar", "pave": "pave", "wood": "wood", "street": "street", "leaf": "leaves", "props": "props"}
WETNESS = {"tar": .16, "pave": .32, "slab": .35, "slate": .3}
def material(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]; bs.inputs["Roughness"].default_value = .8; bs.inputs["Specular IOR Level"].default_value = 0; L = nt.links; at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "tint"; out = nt.nodes["Material Output"]
    if kind in ("glow", "lantern", "lampshade", "room"):
        em = nt.nodes.new("ShaderNodeEmission"); L.new(at.outputs["Color"], em.inputs[0]); em.inputs[1].default_value = {"glow": 14, "lantern": 9, "lampshade": 5, "room": 1.1 if MODE == "look" else 0}[kind] * (1 if LOOKLAMPS else 0); L.new(em.outputs[0], out.inputs[0]); return m
    if kind in ("glass", "pane"): tr = nt.nodes.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (.75, .78, .78, 1); gl = nt.nodes.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = .02; mx = nt.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value = .16 if MODE == "look" else 0; L.new(tr.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0]); return m
    ph = PHOTO.get(kind); col = at.outputs["Color"]
    if ph:
        im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(f"{WORK}/tex/{ph}_d.png", check_existing=True); mul = nt.nodes.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.inputs[0].default_value = 1; L.new(im.outputs[0], mul.inputs[6]); L.new(at.outputs["Color"], mul.inputs[7]); col = mul.outputs[2]
        if kind == "wood": mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; L.new(at.outputs["Alpha"], mx.inputs[0]); L.new(col, mx.inputs[6]); L.new(at.outputs["Color"], mx.inputs[7]); col = mx.outputs[2]
    L.new(col, bs.inputs["Base Color"])
    if MODE == "look": bs.inputs["Specular IOR Level"].default_value = .5; bs.inputs["Roughness"].default_value = {"paint": .16, "plain": .4}.get(kind, WETNESS.get(kind, .75)); bs.inputs["Coat Weight"].default_value = .8 if kind == "paint" else 0
    if MODE == "look" and kind in WETNESS: # wet, with puddles where the noise says
        no = nt.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = .55; no.inputs["Detail"].default_value = 3; co = nt.nodes.new("ShaderNodeNewGeometry"); L.new(co.outputs["Position"], no.inputs["Vector"]); ra = nt.nodes.new("ShaderNodeMapRange"); ra.inputs[1].default_value = .46; ra.inputs[2].default_value = .56; ra.inputs[3].default_value = WETNESS[kind] + .08; ra.inputs[4].default_value = .03; L.new(no.outputs[0], ra.inputs[0]); L.new(ra.outputs[0], bs.inputs["Roughness"])
        nm = nt.nodes.new("ShaderNodeTexImage"); nm.image = bpy.data.images.load(f"{WORK}/tex/{ph}_nr.png", check_existing=True); nm.image.colorspace_settings.name = "Non-Color"; bw = nt.nodes.new("ShaderNodeSeparateColor"); L.new(nm.outputs[0], bw.inputs[0]); bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .08; L.new(bw.outputs[0], bu.inputs["Height"]); L.new(bu.outputs[0], bs.inputs["Normal"])
    return m
LOOKLAMPS = MODE == "look"
if MODE == "look":
    TB = street_toys.build(); covered_car(PACKS, WORK, TB); poses = json.loads(os.environ.get("TOYS", "[]")) # [[toy, x, y, z, yaw], ...]
    for toy, x, y, z, yaw in poses:
        for n, b in TB.items():
            if n.split(".")[0] == toy: a = b.arrays(); bag(f"{n.split('@')[1]}@toy").add(a[0], a[1], a[2], a[3], a[4], T(x, y, z) @ RY(yaw))
MATS = {}; OBJ = {}; total = 0
for name, b in BAGS.items():
    k = name.split("@")[0]
    if k not in MATS: MATS[k] = material(k)
    OBJ[name] = to_blender(b, MATS[k], SC); total += b.tris()
print("triangles", total, {n: b.tris() for n, b in BAGS.items() if b.tris() > 4000}, flush=True)

import sky; sky.SUN_U, sky.SKY_GAIN = .605, .62; sky.rows_for = lambda e: np.maximum(np.asarray(e, float) - 7.9 * (1 - np.clip(np.asarray(e, float) / 90, 0, 1)) ** 2, .35) # where the photo's sun is, and the low part pushed up behind the rooftops
def dusk(c, az, el): # after rain: the photo's own clouds, deep violet above, burning orange low down towards the sun
    L = (c @ np.array([.2126, .7152, .0722]))[..., None]; c = np.clip(L + (c - L) * 1.55, 0, None); low = np.exp(-np.clip(el, 0, 90) / 13)[..., None]; near = np.exp(-(np.abs(az) / 62) ** 2)[..., None]
    return c * (np.array([.62, .60, .86]) * (1 - low) + low * (near * np.array([2.3, 1.02, .34]) + (1 - near) * np.array([.95, .60, .66])))
sky.tone = dusk
from sky import sky_image
if MODE == "sky": sky.game_sky(PACKS, G["sun"], f"{WORK}/out/street_sky.png", pack="hdri_belfast_sunset"); sys.exit(0)
w = bpy.data.worlds.new("sky"); SC.world = w; w.use_nodes = True; nt = w.node_tree; env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = sky_image(PACKS, G["sun"], "hdri_belfast_sunset"); nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0]); BG = nt.nodes["Background"]; SKY_GAIN = sky.SKY_GAIN; BG.inputs[1].default_value = SKY_GAIN
sl = bpy.data.lights.new("sun", "SUN"); sl.angle = math.radians(1.8); sl.color = (1.0, .56, .26); SUN = bpy.data.objects.new("sun", sl); SC.collection.objects.link(SUN); SUN.rotation_mode = "QUATERNION"; SUN.rotation_quaternion = Vector(b3(SUNWARD)).to_track_quat("Z", "Y"); SUN_E = 8.0; sl.energy = SUN_E
LAMPS = []
def lamp(at, watts, col=(1, .60, .28), r=.10): l = bpy.data.lights.new("lamp", "POINT"); l.energy = watts; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new("lamp", l); o.location = b3(at); SC.collection.objects.link(o); LAMPS.append((l, watts)); return o
for x, z in G["lamps"]: lamp((x, G["lamp"]["h"] - .12 + KERB, z), 260)
lamp((-FRONT - .9, 2.3, 3.3), 110); lamp((-FRONT + .75, 2.35, 3.6), 46); bz = (BED["z"][0] + BED["z"][1]) / 2; lamp((FRONT + BED["deep"] - .45, BED["y"][0] + .45, bz - .35), 42)
for n in ("lantern@r", "lantern@l", "lantern@R", "lantern@L", "glow@l", "lampshade@k"):
    if n in OBJ: OBJ[n].visible_shadow = False; OBJ[n].visible_diffuse = False

if MODE == "look":
    q = [float(x) for x in sys.argv[4].split(",")]; a, l_, fov = q[:3], q[3:6], q[6]; night = float(os.environ.get("NIGHT", ".3")); BG.inputs[1].default_value = SKY_GAIN * (1 - .8 * night); sl.energy = SUN_E * max(0, 1 - 1.4 * night)
    for l, w_ in LAMPS: l.energy = w_ * min(1, night * 3)
    cam = bpy.data.cameras.new("c"); cam.sensor_fit = "VERTICAL"; cam.angle_y = math.radians(fov); co = bpy.data.objects.new("c", cam); SC.collection.objects.link(co); co.location = b3(a); co.rotation_mode = "QUATERNION"; co.rotation_quaternion = Vector(b3(np.array(l_) - np.array(a))).to_track_quat("-Z", "Y"); SC.camera = co
    W_, H_ = [int(x) for x in (sys.argv[6] if len(sys.argv) > 6 else "390x844").split("x")]; SC.render.resolution_x, SC.render.resolution_y = W_, H_; SC.cycles.samples = int(sys.argv[5]) if len(sys.argv) > 5 else 32; SC.cycles.use_denoising = True; SC.view_settings.view_transform = "AgX"; SC.view_settings.look = "AgX - Medium High Contrast"; SC.view_settings.exposure = float(os.environ.get("EXPO", ".5")); SC.render.filepath = f"{WORK}/out/look_{os.environ.get('NAME', 'street')}.png"; t = time.time()
    if "BALL" in os.environ:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.11, location=tuple(b3([float(x) for x in os.environ["BALL"].split(",")])), segments=32, ring_count=20); bpy.ops.object.shade_smooth()
    with quiet(): bpy.ops.render.render(write_still=True)
    print("look", f"{time.time() - t:.0f}s", flush=True)
else:
    from bake_street import bake_all, write
    (write if MODE == "write" else bake_all)(globals())
