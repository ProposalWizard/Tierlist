"""World 5, the Stadium: builds the ground, lights it with an evening sky and then with its own floodlights, bakes the light.

   python stadium.py PACKS WORK look "ax,ay,az,lx,ly,lz,fov" [samples] [size]   a quick picture
   python stadium.py PACKS WORK bake [quality] | write | sky

The stands are one shape swept round the pitch, so everything here is "how far back" (d) and "how high". What people
sit on is 42 cm above the concrete: that is the height the ball bounces at (lib/toss/sets/stadium.ts).
The pitch itself, and the crowd, are drawn by components/toss/worlds/stadium.
"""
import sys, os, json, math, time, io, contextlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE))
import numpy as np
from kit import *
import bpy
from mathutils import Vector

PACKS, WORK, MODE = sys.argv[1], sys.argv[2], sys.argv[3]; NAME = "stadium"; RECT = None; PANO = (6, 2.2, -10)
G = json.load(open(f"{ROOT}/lib/toss/sets/stadium.json")); quiet = lambda: contextlib.redirect_stdout(io.StringIO())
F_, L_, B_, U_, K_, R_, TN = (G[k] for k in ("front", "lower", "boxes", "upper", "back", "roof", "tunnel"))
AZ, EL = math.radians(G["sun"]["az"]), math.radians(G["sun"]["el"]); SUNWARD = np.array([math.sin(AZ) * math.cos(EL), math.sin(EL), -math.cos(AZ) * math.cos(EL)])
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; SC.render.engine = "CYCLES"; SC.cycles.device = "CPU"; SC.render.threads_mode = "FIXED"; SC.render.threads = int(os.environ.get("THREADS", "3"))
BAGS = {}
def bag(n): return BAGS.setdefault(n, Bag(n))
CONC, CONC2, NAVY, WHITE_, STEEL, DARK, GOLD, ROOF = (.36, .36, .365, 1), (.44, .44, .44, 1), (.020, .040, .105, 0), (.66, .66, .64, 0), (.42, .44, .47, 0), (.045, .048, .055, 0), (.62, .36, .045, 0), (.50, .52, .55, 0)
SIT = .42; HX, HZ, CR = F_["x"] - F_["r"], F_["z"] - F_["r"], F_["r"]
def plain(b, size, M, tint, bevel=.01, cuts=(0, 0, 0), skip=""): box(b, size, M, bevel, cuts, 0, (1, 1), None, tint, skip)
def rod(b, a, c, r=.03, tint=STEEL, n=6): tube(b, [a, c], r, n, tint=tint, caps=True)

def way(side, step=4.0, n=7):
    """Points round one side of the ground: where the front wall is, which way is out, and metres along."""
    o = []
    if side in "we":
        s = -1 if side == "w" else 1; zs = sorted(set(list(np.linspace(-HZ, HZ, int(2 * HZ / step) + 1)) + ([-TN["w"], TN["w"]] if side == "w" else []))); zs = [z for i, z in enumerate(zs) if i == 0 or z - zs[i - 1] > .3 or abs(abs(z) - TN["w"]) < 1e-6]
        o = [((s * F_["x"], z), (s, 0)) for z in (zs if s < 0 else zs)]
    elif side in "ns":
        s = -1 if side == "n" else 1; w = G["lodge"]["w"]; xs = sorted(set(list(np.linspace(-HX, HX, int(2 * HX / step) + 1)) + [-w, w])); o = [((x, s * F_["z"]), (0, s)) for x in xs]
    else:
        sx, sz = (-1 if side[1] == "w" else 1), (-1 if side[0] == "n" else 1)
        for i in range(n + 1): a = math.pi / 2 * i / n; c, q = math.cos(a) * sx, math.sin(a) * sz; o.append(((HX * sx + c * CR, HZ * sz + q * CR), (c, q)))
    return o
SIDES = ("w", "e", "n", "s", "nw", "ne", "sw", "se")
def strip(b, side, p, q, tint, cut=None, tints=None, n=7):
    """One band of the bowl between two (back, height) points, facing left of the way from p to q."""
    W = way(side, n=n); D = np.array([q[0] - p[0], q[1] - p[1]], float); L = np.linalg.norm(D)
    if L < 1e-6: return
    nd, ny = -D[1] / L, D[0] / L; P, N, U, Fc = [], [], [], []; run = 0
    for i, ((x, z), (ox, oz)) in enumerate(W):
        if i: run += math.hypot(x - W[i - 1][0][0], z - W[i - 1][0][1])
        for d, y in (p, q): P.append((x + ox * d, y, z + oz * d)); N.append((ox * nd, ny, oz * nd)); U.append(((run / 3) % 1 + (run // 3) % 8, math.hypot(d - p[0], y - p[1]) / 3))
    for i in range(len(W) - 1):
        if cut and cut[0] == side:
            k = 1 if side in "we" else 0; m = (W[i][0][k] + W[i + 1][0][k]) / 2
            if cut[1] < m < cut[2]: continue
        a = 2 * i; t = [(a, a + 2, a + 3), (a, a + 3, a + 1)]; nn = np.cross(np.array(P[a + 2]) - P[a], np.array(P[a + 3]) - P[a]); Fc += t if nn @ np.array(N[a]) > 0 else [x[::-1] for x in t]
    if Fc: b.add(P, unit(N), U, Fc, tint if tints is None else np.tile(np.asarray(tints, float), (len(W), 1)))

def bowl():
    gap = ("w", -TN["w"], TN["w"]); ld = ("n", -G["lodge"]["w"], G["lodge"]["w"])
    for s in SIDES:
        c, w, t = bag(f"conc@{s}"), bag(f"paint@{s}"), bag(f"seat@{s}")
        # the front wall, with a padded white top
        y1 = F_["h"] + .75; strip(w, s, (-.16, 0), (-.16, y1 - .10), NAVY, gap); strip(w, s, (-.18, y1 - .12), (-.18, y1), WHITE_, gap); strip(w, s, (-.18, y1), (.02, y1), WHITE_, gap); strip(w, s, (.02, y1), (.02, F_["h"] - SIT), NAVY, gap)
        def rows(n, d0, y0, deep, rise, tier, cutrow):
            for i in range(n):
                d, y = d0 + i * deep, y0 + i * rise - SIT; cut = gap if cutrow(i) else None
                strip(c, s, (d, y - (rise if i else .3)), (d, y), shade(CONC, .9), cut); strip(c, s, (d, y), (d + deep, y), CONC2 if i % 2 else shade(CONC2, .96), cut)
                row = (i + (20 if tier else 0)) / 40; strip(t, s, (d + deep - .22, y), (d + deep - .22, y + 1.45), None, cut, [(row, 0, 1, 0), (row, 1, 1, 0)]); strip(t, s, (d + deep - .68, y + .43), (d + deep - .24, y + .41), None, cut, [(row, 0, 0, 0), (row, 1, 0, 0)])
        rows(L_["n"], 0, F_["h"], L_["deep"], L_["rise"], 0, lambda i: F_["h"] + i * L_["rise"] - 1.3 < TN["h"])
        rows(U_["n"], B_["d"], U_["y"], U_["deep"], U_["rise"], 1, lambda i: False)
        # between the tiers: a walkway, glass boxes, and a long thin screen round the whole ground
        top = F_["h"] + L_["n"] * L_["rise"] - SIT; d = B_["d"]; strip(c, s, (L_["n"] * L_["deep"], top), (d + .02, top), CONC2); strip(w, s, (d, top - .3), (d, B_["y0"] + .5), DARK, ld); strip(bag(f"box@{s}"), s, (d, B_["y0"] + .5), (d, B_["y0"] + 2.6), (.05, .05, .05, 0), ld)
        strip(bag(f"ribbon@{s}"), s, (d - .30, B_["y0"] + 2.7), (d - .30, B_["y0"] + 3.5), (.03, .03, .035, 0)); strip(w, s, (d, B_["y0"] + 2.6), (d, B_["y0"] + 2.62), DARK, ld); strip(w, s, (d, B_["y0"] + 2.68), (d - .32, B_["y0"] + 2.68), DARK); strip(w, s, (d - .32, B_["y0"] + 3.54), (d + .5, B_["y0"] + 3.54), WHITE_); strip(w, s, (d - .06, B_["y0"] + 3.5), (d - .06, U_["y"] + .75 - SIT), NAVY); strip(w, s, (d - .06, U_["y"] + .75 - SIT), (d + .06, U_["y"] + .75 - SIT), WHITE_); strip(w, s, (d + .06, U_["y"] + .75 - SIT), (d + .06, U_["y"] - SIT), NAVY)
        # the back, and the roof
        yt = U_["y"] + U_["n"] * U_["rise"] - SIT; strip(c, s, (d + U_["n"] * U_["deep"], yt), (K_["d"], yt), CONC2); strip(w, s, (K_["d"], yt), (K_["d"], yt + 2.2), DARK); strip(w, s, (K_["d"], yt + 2.2), (K_["d"], R_["y0"]), (.16, .18, .22, 0))
        r = bag(f"roof@{s}"); a, b_, y0, y2 = R_["d0"], R_["d1"], R_["y0"], R_["y1"]; ds = np.linspace(a, b_, 7)
        for i in range(6): strip(r, s, (ds[i + 1], y0 + .25), (ds[i], y0 + .25), ROOF); strip(r, s, (ds[i], y2), (ds[i + 1], y2), (.46, .48, .50, 0))
        strip(w, s, (a, y0), (a, y2 + .12), WHITE_); strip(w, s, (a, y2 + .12), (a + .5, y2 + .12), WHITE_); strip(w, s, (a + .5, y2 + .12), (a + .5, y2), WHITE_); strip(w, s, (a + .9, y0), (a, y0), DARK); strip(w, s, (b_, y2 + .12), (b_, y0), WHITE_); strip(w, s, (b_ - .4, y2), (b_ - .4, y2 + .12), WHITE_); strip(w, s, (b_ - .4, y2 + .12), (b_, y2 + .12), WHITE_)
        strip(bag(f"flood@{s}"), s, (a + 1.5, y0 - .22), (a + .95, y0 - .02), (1, .96, .90, 0)); strip(w, s, (a + 1.5, y0 + .25), (a + 1.5, y0 - .24), DARK)
        # outside: a tall skin of pale fins, only seen from above
        strip(w, s, (b_ - 1.0, y0), (b_ - 1.0, 0), (.30, .32, .35, 0))
bowl()

def at(side, i, d): W = way(side); (x, z), (ox, oz) = W[i % len(W)]; return np.array([x + ox * d, 0, z + oz * d]), np.array([ox, 0, oz])
def truss(p, o): # one arm of the roof: two rails and a zigzag, hung from a mast at the back
    b = bag("steel@x"); a, c = p + o * (R_["d0"] + .8), p + o * (K_["d"] - .2); y0, y1 = R_["y0"] - .05, R_["y0"] - .35; n = 9; top = lambda k: a + (c - a) * k / n + np.array([0, R_["y0"] + .15, 0]); low = lambda k: a + (c - a) * k / n + np.array([0, R_["y0"] - .25 - 1.5 * math.sin(math.pi * min(1, (k + .6) / n * .78)), 0]); rod(b, low(0), top(0), .06, WHITE_, 5)
    for k in range(n): rod(b, low(k), low(k + 1), .10, WHITE_, 6); rod(b, low(k), top(k + .5), .045, WHITE_, 4); rod(b, top(k + .5), low(k + 1), .045, WHITE_, 4)
def roofwork():
    for s in SIDES:
        W = way(s, 12.0, 2); pts = W[:-1] if s in "wens" else W[1:-1]
        for (x, z), (ox, oz) in pts: truss(np.array([x, 0, z]), np.array([ox, 0, oz]))
        # the joints in the roof, seen from on top of it
        r = bag(f"steel@{s}"); W = way(s, 4.0, 6)
        for (x, z), (ox, oz) in W[:: 1]: A = np.array([x + ox * (R_["d0"] + .5), R_["y1"] + .02, z + oz * (R_["d0"] + .5)]); C = np.array([x + ox * (R_["d1"] - .4), R_["y1"] + .02, z + oz * (R_["d1"] - .4)]); rod(r, A, C, .045, (.40, .42, .45, 0), 4)
        for d in (R_["d0"] + 2.2,): # a low rail to hold on to up there
            pt = [np.array([x + ox * d, R_["y1"], z + oz * d]) for (x, z), (ox, oz) in way(s, 3.0, 8)]
            if s in "ns" or s == "w": pt = [p for p in pt if not (s == "s" and abs(p[0]) < 3.2) and not (s == "w" and abs(p[2]) < 3.2) and not (s == "n" and abs(p[0]) < 11)]
            for i in range(len(pt) - 1):
                if np.linalg.norm(pt[i + 1] - pt[i]) > 5: continue
                rod(r, pt[i] + [0, .9, 0], pt[i + 1] + [0, .9, 0], .03, STEEL, 5); rod(r, pt[i], pt[i] + [0, .9, 0], .03, STEEL, 5)
roofwork()

def tunnel():
    x0, x1, w, h, z = -F_["x"] - TN["deep"], -F_["x"], TN["w"], TN["h"], TN["z"]; b, p = bag("brick@t"), bag("inside@t"); W_ = (.50, .49, .46, 0)
    for s in (-1, 1):
        sheet(b, (x0, 1.15, s * w), (x1 - x0 - .0, 0, 0), (0, h - 1.15, 0), 22, 6, (1.35, 1.35), tint=(.62, .60, .55, 1), flip=s > 0); sheet(p, (x0, 0, s * w), (x1 - x0, 0, 0), (0, 1.15, 0), 22, 3, tint=NAVY, flip=s > 0); plain(p, (x1 - x0, .06, .05), T((x0 + x1) / 2, 1.17, s * (w - .02)), GOLD, .01, (16, 0, 0))
        for k, yy in enumerate((.95,)): rod(p, (x0 + .5, yy, s * (w - .10)), (x1 - .4, yy, s * (w - .10)), .028, STEEL, 8)
        for i in range(7): rod(p, (x0 + 1 + i * 2.1, .95, s * (w - .10)), (x0 + 1 + i * 2.1, .95, s * w), .018, STEEL, 5)
        for x in (x1 - .25, x1 - 5.2, x1 - 10.2): plain(p, (.35, h, .12), T(x, h / 2, s * (w - .05)), WHITE_, .02, (0, 6, 0)); plain(p, (.35, .2, 2 * w), T(x, h - .09, 0), WHITE_, .02, (0, 0, 8)) if s > 0 else None
        plain(bag("paint@w"), (.34, h + .55, .46), T(x1 - .02, (h + .55) / 2, s * (w + .20)), WHITE_, .03, (0, 5, 0))
    sheet(p, (x0, h, -w), (x1 - x0, 0, 0), (0, 0, 2 * w), 22, 8, tint=(.30, .30, .30, 0)); sheet(p, (x0, 0, -w), (0, 0, 2 * w), (0, h, 0), 8, 5, tint=(.16, .16, .17, 0), flip=True)
    plain(bag("paint@w"), (.36, .62, 2 * w + .8), T(x1 - .02, h + .31, 0), NAVY, .03, (0, 0, 8)); sheet(p, (x0, .012, -w), (x1 - x0 + .2, 0, 0), (0, 0, 2 * w), 24, 9, tint=(.11, .115, .12, 0), flip=True); sheet(p, (x0, .022, -.95), (x1 - x0 + .15, 0, 0), (0, 0, 1.9), 24, 3, tint=(.028, .075, .035, 0), flip=True)
    for i in range(5): plain(bag("glow@t"), (1.3, .05, .16), T(x0 + 1.6 + i * 2.9, h - .05, 0), (1, .93, .80, 0), .01)
    # the notch above its mouth: two side walls up to the seats, and its flat top with a rail
    c = bag("conc@w"); 
    for s in (-1, 1):
        for i in range(8): d = i * L_["deep"]; y = F_["h"] + i * L_["rise"] - SIT; plain(c, (L_["deep"], y + .9 - h, .18), T(x1 - d - L_["deep"] / 2, h + (y + .9 - h) / 2, s * (w + .09)), CONC2, .01) if y + .9 > h + .1 else None
    plain(c, (7.0, .2, 2 * w + .2), T(x1 - 3.5, h + .42, 0), CONC2, .01, (4, 0, 4)); rod(bag("steel@w"), (x1 - .3, h + 1.4, -w), (x1 - .3, h + 1.4, w), .04, STEEL); [rod(bag("steel@w"), (x1 - .3, h + .5, zz), (x1 - .3, h + 1.4, zz), .03, STEEL) for zz in np.linspace(-w, w, 6)]
tunnel()

def boards():
    q = G["boards"]; x, z = G["pitch"]["x"] + q["gap"], G["pitch"]["z"] + q["gap"] + .6; h, t = q["h"], q["t"]; b = bag("board@b"); k = bag("paint@b"); ALB = (.03, .03, .035, 0)
    def one(cx, cz, L, yaw): M = T(cx, 0, cz) @ RY(yaw); sheet(b, (-L / 2, .06, t / 2 + .004), (L, 0, 0), (0, h - .09, 0), max(2, round(L / 4)), 1, tint=ALB, M=M); plain(k, (L, h, t), M @ T(0, h / 2, 0), DARK, .01, (int(L / 4), 0, 0)); [plain(k, (.08, .5, .5), M @ T(a, .25, -.3), DARK, .01) for a in np.linspace(-L / 2 + .4, L / 2 - .4, int(L / 3))]
    for e in (-1, 1): one(e * 17.6, -z, 24.8, 0); one(e * 17.6, z, 24.8, 180)
    one(x, 0, 92, -90)
boards()

def screen():
    x, y, z = G["screen"]["at"]; w, h, t = G["screen"]["w"], G["screen"]["h"], G["screen"]["t"]; p, s = bag("paint@n"), bag("steel@n"); e = .34; sheet(bag("screen@n"), (x - w, y - h, z + .01), (2 * w, 0, 0), (0, 2 * h, 0), 20, 10, tint=(.02, .02, .022, 0))
    plain(p, (2 * w + 2 * e, e, t + .5), T(x, y + h + e / 2, z - t / 2 + .05), DARK, .05, (16, 0, 1)); plain(p, (2 * w + 2 * e, e, t + .5), T(x, y - h - e / 2, z - t / 2 + .05), DARK, .05, (16, 0, 1)); [plain(p, (e, 2 * h, t + .5), T(x + s_ * (w + e / 2), y, z - t / 2 + .05), DARK, .05, (0, 8, 1)) for s_ in (-1, 1)]; plain(p, (2 * w, 2 * h, .1), T(x, y, z - t - .1), DARK, .02, (10, 5, 0))
    yb = R_["y1"]
    for xx in np.linspace(-w + .8, w - .8, 7): rod(s, (xx, yb, z - t - .4), (xx, y + h, z - t - .4), .11, STEEL); rod(s, (xx, y + h - 1.5, z - t - .5), (xx, yb, z - t - 5.5), .09, STEEL); rod(s, (xx, y - 1, z - t - .5), (xx, yb, z - t - 3), .07, STEEL); rod(s, (xx, yb, z - .1), (xx, y - h, z - .1), .09, STEEL)
    for yy in (y - h, y, y + h): rod(s, (-w, yy, z - t - .4), (w, yy, z - t - .4), .08, STEEL)
screen()

def lodge():
    w, y0, y1, deep = (G["lodge"][k] for k in ("w", "y0", "y1", "deep")); z = -F_["z"] - B_["d"]; r, p = bag("inside@l"), bag("paint@n"); wall = (.50, .30, .16, 0); h = y1 - y0
    sheet(r, (-w, y0, z - deep), (2 * w, 0, 0), (0, h, 0), 10, 6, tint=wall); sheet(r, (-w, y0 + .01, z - deep), (2 * w, 0, 0), (0, 0, deep), 10, 6, tint=(.32, .03, .03, 0), flip=True); sheet(r, (-w, y1, z - deep), (2 * w, 0, 0), (0, 0, deep), 10, 6, tint=(.6, .56, .5, 0))
    for s in (-1, 1): sheet(r, (s * w, y0, z - deep), (0, 0, deep), (0, h, 0), 6, 6, tint=wall, flip=s > 0); plain(p, (.22, h + .5, .3), T(s * (w + .05), y0 + h / 2, z), WHITE_, .03, (0, 4, 0))
    plain(p, (2 * w + .3, .22, .34), T(0, y0 - .04, z), WHITE_, .03, (8, 0, 0)); plain(p, (2 * w + .3, .2, .34), T(0, y1 + .1, z), WHITE_, .03, (8, 0, 0))
    for x in (-2.9, 2.9): # a sofa each side, a picture, a lamp
        plain(r, (1.7, .42, .8), T(x, y0 + .3, z - deep + .5), (.05, .09, .2, 0), .1, (4, 2, 2)); plain(r, (1.7, .6, .22), T(x, y0 + .7, z - deep + .16), (.05, .09, .2, 0), .08, (4, 2, 1)); plain(r, (1.1, .75, .05), T(x, y0 + 2.1, z - deep + .04), GOLD, .02); plain(r, (.95, .6, .06), T(x, y0 + 2.1, z - deep + .05), (.10, .22, .12, 0), .01); lathe(bag("glow@l"), [(.20, 0), (.12, .24), (0, .24)], 14, T(x * .42, y0 + 1.45, z - deep + .3), tint=(1, .66, .34, 0)); rod(r, (x * .42, y0, z - deep + .3), (x * .42, y0 + 1.45, z - deep + .3), .02, GOLD)
lodge()

# ---- the grass only matters here as something that throws light about
GR = Bag("grass"); sheet(GR, (-F_["x"], -.01, -F_["z"]), (2 * F_["x"], 0, 0), (0, 0, 2 * F_["z"]), 2, 2, tint=(.065, .15, .035, 0), flip=True); sheet(GR, (-400, -.3, -400), (800, 0, 0), (0, 0, 800), 2, 2, tint=(.12, .12, .12, 0), flip=True)
def material(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]; bs.inputs["Roughness"].default_value = .8; bs.inputs["Specular IOR Level"].default_value = .3 if MODE == "look" else 0; L = nt.links; at_ = nt.nodes.new("ShaderNodeAttribute"); at_.attribute_name = "tint"
    if kind in ("glow", "flood", "screen", "ribbon", "board"): em = nt.nodes.new("ShaderNodeEmission"); L.new(at_.outputs["Color"], em.inputs[0]); em.inputs[1].default_value = 12 if MODE == "look" and kind in ("glow", "flood") else 0; L.new(em.outputs[0], nt.nodes["Material Output"].inputs[0]); return m
    if kind == "seat": bs.inputs["Base Color"].default_value = (.02, .04, .11, 1); return m
    L.new(at_.outputs["Color"], bs.inputs["Base Color"]); return m
MATS = {}; OBJ = {}; total = 0
for name, b in BAGS.items():
    k = name.split("@")[0]
    if k not in MATS: MATS[k] = material(k)
    OBJ[name] = to_blender(b, MATS[k], SC); total += b.tris()
    if k == "seat": OBJ[name].visible_shadow = OBJ[name].visible_diffuse = False # the crowd is worked out in the game: here it only needs to know its light
gr = to_blender(GR, material("grass"), SC); print("triangles", total, {n: b.tris() for n, b in BAGS.items() if b.tris() > 2500}, flush=True)

import sky; sky.SUN_U, sky.SUN_EL, sky.SKY_GAIN = .604, 2.1, 1.05; sky.rows_for = lambda e: np.maximum(np.asarray(e, float) * .92 - 1.5 * (1 - np.clip(np.asarray(e, float) / 90, 0, 1)) ** 3, .8 + .03 * np.asarray(e, float))
def gold(c, az, el): # a late summer evening: gold by the sun, clear blue high up
    L = (c @ np.array([.2126, .7152, .0722]))[..., None]; c = np.clip(L + (c - L) * 1.35, 0, None); hi = np.clip((el - 4) / 45, 0, 1)[..., None]; near = np.exp(-(np.abs(az) / 70) ** 2)[..., None] * np.exp(-np.clip(el, 0, 90) / 24)[..., None]
    return c * ((1 - hi) * np.array([1.08, .96, .80]) + hi * np.array([.42, .66, 1.12])) * (1 + near * np.array([.55, .12, -.25]))
sky.tone = gold
from sky import sky_image
if MODE == "sky": sky.game_sky(PACKS, G["sun"], f"{WORK}/out/stadium_sky.png", pack="hdri_belfast_sunset"); sys.exit(0)
w = bpy.data.worlds.new("sky"); SC.world = w; w.use_nodes = True; nt = w.node_tree; env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = sky_image(PACKS, G["sun"], "hdri_belfast_sunset"); nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0]); BG = nt.nodes["Background"]; SKY_GAIN = sky.SKY_GAIN; BG.inputs[1].default_value = SKY_GAIN
sl = bpy.data.lights.new("sun", "SUN"); sl.angle = math.radians(.9); sl.color = (1.0, .66, .36); SUN = bpy.data.objects.new("sun", sl); SC.collection.objects.link(SUN); SUN.rotation_mode = "QUATERNION"; SUN.rotation_quaternion = Vector(b3(SUNWARD)).to_track_quat("Z", "Y"); SUN_E = 12.0; sl.energy = SUN_E
LAMPS = []
def lamp(at, watts, col=(1, .95, .87), r=.3): l = bpy.data.lights.new("lamp", "POINT"); l.energy = watts; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new("lamp", l); o.location = b3(at); SC.collection.objects.link(o); LAMPS.append((l, watts)); return o
for s in SIDES: # the floodlights, all along the front of the roof
    W = way(s, 11.0, 2); pts = W[:-1] if s in "wens" else W[1:-1] + [W[0]]
    for (x, z), (ox, oz) in pts: lamp((x + ox * (R_["d0"] + .6), R_["y0"] - .75, z + oz * (R_["d0"] + .6)), 7200, r=.9)
for i in range(5): lamp((-F_["x"] - TN["deep"] + 1.6 + i * 2.9, TN["h"] - .22, 0), 62, (1, .88, .70), .2)
for x in (-1.2, 1.2): lamp((x, G["lodge"]["y0"] + 1.9, -F_["z"] - B_["d"] - G["lodge"]["deep"] + .8), 90, (1, .66, .36), .2)
if MODE == "look":
    q = [float(x) for x in sys.argv[4].split(",")]; a, l_, fov = q[:3], q[3:6], q[6]; night = float(os.environ.get("NIGHT", "0")); BG.inputs[1].default_value = SKY_GAIN * (1 - .9 * night); sl.energy = SUN_E * max(0, 1 - 1.4 * night)
    for l, w_ in LAMPS: l.energy = w_ * min(1, night * 2)
    cam = bpy.data.cameras.new("c"); cam.sensor_fit = "VERTICAL"; cam.angle_y = math.radians(fov); cam.clip_end = 600; co = bpy.data.objects.new("c", cam); SC.collection.objects.link(co); co.location = b3(a); co.rotation_mode = "QUATERNION"; co.rotation_quaternion = Vector(b3(np.array(l_) - np.array(a))).to_track_quat("-Z", "Y"); SC.camera = co
    W_, H_ = [int(x) for x in (sys.argv[6] if len(sys.argv) > 6 else "390x844").split("x")]; SC.render.resolution_x, SC.render.resolution_y = W_, H_; SC.cycles.samples = int(sys.argv[5]) if len(sys.argv) > 5 else 24; SC.cycles.use_denoising = True; SC.view_settings.view_transform = "AgX"; SC.view_settings.look = "AgX - Medium High Contrast"; SC.render.filepath = f"{WORK}/out/look_{os.environ.get('NAME', 'stad')}.png"; t = time.time()
    with quiet(): bpy.ops.render.render(write_still=True)
    print("look", f"{time.time() - t:.0f}s", flush=True)
else:
    from bake_street import bake_all, write
    (write if MODE == "write" else bake_all)(globals())
