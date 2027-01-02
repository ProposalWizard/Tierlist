"""World 6, the Dam: builds the valley, the wall and everything that stands still on them, and bakes the cold morning light.

   python dam.py PACKS WORK look "ax,ay,az,lx,ly,lz,fov" [samples] [size]   a quick picture
   python dam.py PACKS WORK bake [quality] | write

Run dam_sky.py first: its mountains light this. The land is the same land the ball rolls on (lib/toss/sets/damland.ts has the
same lines as land() here; tests/toss/worlds.mts holds them together). Forest, water, mist and spray are drawn by
components/toss/worlds/dam. y = 0 is the road along the top, the lake is at +z, the valley at -z.
"""
import sys, os, json, math, time, io, contextlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE))
import numpy as np
from kit import *
import bpy
from mathutils import Vector

PACKS, WORK, MODE = sys.argv[1], sys.argv[2], sys.argv[3]; NAME = "dam"; RECT = None; PANO = (0, 16, 4)
G = json.load(open(f"{ROOT}/lib/toss/sets/dam.json")); Z = json.load(open(f"{ROOT}/lib/toss/toys/dam.json")); quiet = lambda: contextlib.redirect_stdout(io.StringIO())
A = G["arch"]; AZ, EL = math.radians(G["sun"]["az"]), math.radians(G["sun"]["el"]); SUNWARD = np.array([math.sin(AZ) * math.cos(EL), math.sin(EL), -math.cos(AZ) * math.cos(EL)])
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; SC.render.engine = "CYCLES"; SC.cycles.device = "CPU"; SC.render.threads_mode = "FIXED"; SC.render.threads = int(os.environ.get("THREADS", "3"))
BAGS = {}
def bag(n): return BAGS.setdefault(n, Bag(n))
CAST, CAST2, CASTD, STEEL, DARK, WHITE_, YEL, RED, TAR, GREEN = (.37, .365, .35, 1), (.44, .435, .42, 1), (.27, .27, .265, 1), (.40, .42, .45, 0), (.045, .048, .055, 0), (.66, .66, .64, 0), (.70, .42, .03, 0), (.50, .035, .02, 0), (.075, .077, .082, 0), (.035, .12, .085, 0)
TEX = 4.0 # metres in one repeat of the concrete
def plain(b, size, M, tint, bevel=.02, cuts=(0, 0, 0), skip="", tex=TEX): box(b, size, M, bevel, cuts, 0, (tex, tex), None, tint, skip)
def rod(b, a, c, r=.03, tint=STEEL, n=6): tube(b, [a, c], r, n, tint=tint, caps=True)
def on(deg, r): a = np.radians(deg); return np.sin(a) * r, A["z"] + np.cos(a) * r
def face(y): return A["down"] + (A["base"] - A["down"]) * np.clip((A["crest"] - y) / (A["crest"] - A["foot"]), 0, 1)

# ---------------------------------------------------------------- the land (lib/toss/sets/damland.ts)
def line(t, a): t = np.asarray(t, float); return np.interp(a, t[:, 0], t[:, 1])
def ease(a, b, x): k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def shore(s, z): return G["lake"]["shore"] + (6 * np.sin(.043 * z + s) + 3 * np.sin(.11 * z + 2 * s)) * ease(20, 60, z)
def land(x, z, far=True):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); a, s = np.abs(x), np.sign(x); r = np.where(z < A["z"], 0, np.hypot(x, z - A["z"]))
    w = (3.2 * np.sin(.071 * z + 1.3 * s) + 1.9 * np.sin(.173 * z + 2.1 * s + .9) + .9 * np.sin(.41 * z + .13 * x)) * ease(32, 52, a); side = line(G["side"], a + w) + (np.clip(a + w - 200, 0, None) * .55 if far else 0)
    lake = np.maximum(line(G["bank"], a - shore(s, z)) + (np.clip(a - shore(s, z) - 150, 0, None) * .5 if far else 0), np.where(a > 76, side - 1.2 * (r - A["up"]), -99)); lake = lake + (side - lake) * (1 - ease(-119, -72, z))
    v = side + 1.1 * np.sin(.31 * x + .2 * z) * np.sin(.23 * z - .17 * x) * ease(36, 54, a); F = G["flume"]; c, n = math.sin(math.radians(F["yaw"])), -math.cos(math.radians(F["yaw"])); dx, dz = x - F["at"][0], z - F["at"][2]; t = dx * c + dz * n; q = np.abs(-dx * n + dz * c)
    def flat(v, y, d, k, lim): return np.where(d < lim, np.clip(v, y - k * d, y + k * d), v)
    e = np.maximum.reduce([np.zeros_like(q), q - F["w"] - .9, -3 - t, t - 56]); u = flat(v, line(F["line"], np.clip(t, 0, 56)) - 1.7, e, 1.5, 22)
    for l in G["ledge"]: d = np.maximum.reduce([np.zeros_like(q), np.abs(x - l["x"]) - l["w"], np.abs(z - l["z"]) - l["d"]]); u = flat(u, l["y"] - 1.3, d, 1.7, 20)
    T_ = G["stand"]; d = np.maximum(0, np.hypot(x - T_[0], z - T_[2]) - T_[3]); u = flat(u, T_[1], d, 1.4, 20); p = G["power"]; d = np.maximum.reduce([np.zeros_like(q), np.abs(x - p["x"]) - p["w"], np.abs(z - p["z"]) - p["d"]]); u = np.minimum(u, p["y"] - 4 + 2.6 * d)
    return np.where(r > A["up"], lake, np.where(a < 34, v, u))
def bend(z): return np.where(z < -262, -.0016 * (-262 - z) ** 2, np.where(z > 152, .0012 * (z - 152) ** 2, 0)) # the valley and the lake turn out of sight, past where the ball can go
def rough(x, z, y, n): # what the big shape cannot say: blocks and cracks in the steep parts
    a = np.abs(x); steep = np.clip((1 - n[..., 1]) * 2.6 - .25, 0, 1); k = .7 * np.sin(.9 * y + .35 * z + 2 * np.sin(.21 * z)) + .5 * np.sin(1.7 * z + .8 * y + np.sin(.6 * y)) + .35 * np.sin(2.9 * y - 1.1 * z); return steep * k * ease(36, 46, a)
def wide(z): # half the width of the river: it opens into a pool under the dam (river() in damland.ts)
    a, b = G["river"]["pool"]; k = np.clip((a - z) / 9, 0, 1) * np.clip((z - b) / 22, 0, 1); return G["river"]["w"] + (G["river"]["wide"] - G["river"]["w"]) * k * k * (3 - 2 * k)
def bed(X, Z): # the land as it is drawn: the bed goes down under the water, and nothing lies over the round base of the tank
    Y = land(X, Z); Y = Y - np.where(Y < -78, 3.0 * (1 - ease(-3.5, 1.2, np.abs(X) - wide(Z))), 0) * (Z < A["z"] + 200); t = G["stand"]; Y = np.where(np.hypot(X - t[0], Z - t[2]) < t[3] + 2.6, np.minimum(Y, t[1] - .9), Y)
    r = np.hypot(X, Z - A["z"]); deg = np.degrees(np.arctan2(np.abs(X), Z - A["z"])); return np.where((deg < A["half"] + 5) & (r > A["down"] - 3) & (r < A["up"] + 3), np.minimum(Y, -3), Y) # and nothing stands in the mouth of the tunnel
def grid(name, xs, zs, keep):
    X, Zz = np.meshgrid(xs, zs, indexing="ij"); Y = bed(X, Zz); e = .8; nx, nz = (bed(X - e, Zz) - bed(X + e, Zz)) / (2 * e), (bed(X, Zz - e) - bed(X, Zz + e)) / (2 * e); N = unit(np.stack([nx, np.ones_like(nx), nz], -1)); P = np.stack([X, Y, Zz], -1); k = rough(X, Zz, Y, N); near = np.zeros_like(k)
    for l in G["ledge"]: near = np.maximum(near, 1 - ease(0, 3, np.maximum(np.abs(X - l["x"]) - l["w"], np.abs(Zz - l["z"]) - l["d"])))
    P = P + N * (k * (1 - near))[..., None]; du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1); N = unit(np.cross(dv, du)); N = np.where(N[..., 1:2] < 0, -N, N); P[..., 0] += bend(Zz); n, m = X.shape; idx = np.arange(n * m).reshape(n, m); F = []
    for i in range(n - 1):
        for j in range(m - 1):
            if not keep((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2, Y[i:i + 2, j:j + 2]): continue
            a, b, c, d = idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]; F += [(a, d, c), (a, c, b)] if (i + j) % 2 else [(a, d, b), (d, c, b)]
    F = np.array(F); used = np.unique(F); rm = -np.ones(n * m, int); rm[used] = np.arange(len(used)); P = P.reshape(-1, 3)[used]; bag(name).add(P, N.reshape(-1, 3)[used], np.zeros((len(used), 2)), rm[F], (.3, .3, .3, 0))
def steps(*p): return np.concatenate([np.arange(a, b, s) for a, b, s in p] + [[p[-1][1]]])
def valley():
    xr = steps((6, 15, 4.5), (15, 30, 2.5), (30, 72, 2.4), (72, 112, 4), (112, 200, 11), (200, 330, 26)); zn = steps((-200, -14, 3.0),); zf = steps((-262, -200, 6)); zff = steps((-640, -262, 18))
    def dry(cx, cz, Y): r = 0 if cz < A["z"] else math.hypot(cx, cz - A["z"]); return Y.max() > G["river"]["y"] - 1.2 and not (A["base"] + 2.5 < r and abs(cx) < 74 and r > face(Y.max()) + 2.0) and not (r > A["up"] + (9 if abs(cx) > 108 else -.5))
    for s, nm in ((-1, "w"), (1, "e")):
        xs = xr if s > 0 else -xr[::-1]; grid(f"land@{nm}0", xs, zn, dry); grid(f"land@{nm}1", xs, zf, dry); grid(f"land@{nm}2", xs[::2] if len(xs) % 2 else np.concatenate([xs[::2], xs[-1:]]), zff, dry)
        grid(f"land@{nm}3", xs, steps((-14, 24, 3.5)), lambda cx, cz, Y: dry(cx, cz, Y)) # up to the ends of the wall
        xl = steps((74, 128, 4.5), (128, 200, 12), (200, 330, 26)); xl = xl if s > 0 else -xl[::-1]; wet = lambda cx, cz, Y: Y.max() > G["lake"]["y"] - 1.0 and math.hypot(cx, cz - A["z"]) > A["up"] - (11 if abs(cx) > 108 else 3) and cz > A["z"] - 3
        grid(f"land@{nm}4", xl, steps((-120, -75, 9), (-75, 152, 5)), wet); grid(f"land@{nm}5", xl[::2] if len(xl) % 2 else np.concatenate([xl[::2], xl[-1:]]), steps((152, 520, 20)), wet)
valley()

# ---------------------------------------------------------------- the wall
def strip(b, p, q, tint, a0=-A["half"], a1=A["half"], n=42, tex=TEX):
    """A band of the arch between two (distance from its centre, height) points, facing left of the way from p to q as seen looking along +angle."""
    an = np.linspace(a0, a1, n + 1); D = np.array([q[0] - p[0], q[1] - p[1]], float); L = np.linalg.norm(D); nr, ny = D[1] / L, -D[0] / L; P, N, U, Fc = [], [], [], []
    for i, a in enumerate(an):
        s, c = math.sin(math.radians(a)), math.cos(math.radians(a)); run = math.radians(a - a0) * A["down"] / tex
        for r, y, v in ((p[0], p[1], 0), (q[0], q[1], L / tex)): P.append((s * r, y, A["z"] + c * r)); N.append((s * nr, ny, c * nr)); U.append((run % 1 + (run // 1) % 14, v % 1 if L < tex else v))
    for i in range(n):
        k = 2 * i; t = [(k, k + 2, k + 3), (k, k + 3, k + 1)]; g = np.cross(np.array(P[k + 2]) - P[k], np.array(P[k + 3]) - P[k]); Fc += t if g @ np.array(N[k]) > 0 else [x[::-1] for x in t]
    b.add(P, unit(N), U, Fc, tint)
def wallbox(b, deg, w, r0, r1, y0, y1, tint, cuts=(0, 0, 0), bevel=.03): x, z = on(deg, (r0 + r1) / 2); plain(b, (w, y1 - y0, abs(r1 - r0)), T(x, (y0 + y1) / 2, z) @ RY(deg), tint, bevel, cuts)
HOLES = [-12.2, -5.2, 8.8, 15.8]; HY = -47.0 # where the jets come out (components/toss/worlds/dam/live.ts)
def wall():
    w = bag("cast@wall"); n = 42; ys = [-.9] + list(np.arange(-6, A["foot"] + 1, -6)) + [A["foot"]]
    for i in range(len(ys) - 1): strip(w, (float(face(ys[i])), ys[i]), (float(face(ys[i + 1])), ys[i + 1]), CAST if i % 2 else shade(CAST, .97))
    # a lip under the road, and the joints between the blocks it was cast in
    c = bag("cast@crest"); d = A["down"]; strip(c, (d - .55, .30), (d - .55, -.9), CAST2); strip(c, (d - .55, -.9), (float(face(-1.6)), -1.6), CASTD); strip(c, (d + .35, .30), (d - .55, .30), CAST2)
    for k in range(-5, 7):
        a = -1.1 + 7 * k; yy = [-1.4, -14, -28, -42, -56, -70, A["foot"]]
        for i in range(6): r0, r1 = float(face(yy[i])), float(face(yy[i + 1])); x0, z0 = on(a, r0 - .28); x1, z1 = on(a, r1 - .28); up = np.array([x0 - x1, yy[i] - yy[i + 1], z0 - z1]); L = np.linalg.norm(up); M = np.eye(4); t = np.array([math.cos(math.radians(a)), 0, -math.sin(math.radians(a))]); u = up / L; M[:3, 0], M[:3, 1], M[:3, 2] = t, u, np.cross(t, u); M[:3, 3] = [(x0 + x1) / 2, (yy[i] + yy[i + 1]) / 2, (z0 + z1) / 2]; plain(w, (1.5, L + .02, .62), M, CAST2, .08, (0, 1, 0), skip="+y-y")
    # the way along it for the people who look after it: two steel galleries
    s = bag("steel@wall")
    for y in (-20, -62):
        r = float(face(y)); strip(s, (r, y), (r - 1.3, y), (.24, .25, .27, 0)); strip(s, (r - 1.3, y - .12), (r, y - .12), DARK); strip(s, (r - 1.3, y + .06), (r - 1.3, y - .22), (.55, .36, .05, 0))
        for a in np.arange(-40, 40.1, 2): x, z = on(a, r - 1.26); rod(s, (x, y, z), (x, y + 1.05, z), .025, STEEL, 5); x2, z2 = on(a, r); rod(s, (x2, y - 1.1, z2), (x, y - .1, z), .04, DARK, 4)
        for h in (.55, 1.05): tube(s, [(on(a, r - 1.26)[0], y + h, on(a, r - 1.26)[1]) for a in np.linspace(-40, 40, 41)], .028, 5, tint=STEEL)
    # four mouths for the water
    for a in HOLES:
        r = float(face(HY)); wallbox(bag("cast@crest"), a, 6.4, r - 1.5, r + .5, HY + 1.7, HY + 2.9, CAST2, (2, 0, 0), .08); wallbox(bag("cast@crest"), a, 6.4, r - 2.3, r + .5, HY - 2.9, HY - 1.7, CAST2, (2, 0, 0), .08); [wallbox(bag("cast@crest"), a + e * 1.35, 1.1, r - 1.9, r + .5, HY - 1.8, HY + 1.8, CAST2, (0, 1, 0), .08) for e in (-1, 1)]; wallbox(bag("paint@wall"), a, 4.4, r - .10, r + .1, HY - 1.7, HY + 1.7, (.02, .022, .026, 0))
        wallbox(bag("paint@wall"), a, 4.1, r - .9, r - .65, HY + .2, HY + 1.7, RED, (2, 1, 0), .05); [wallbox(bag("paint@wall"), a + e * .55, .22, r - 1.0, r - .6, HY + .25, HY + 2.0, DARK) for e in (-1, 1)]
    # the lake side: wet and dark at the water
    b = bag("cast@back"); strip(b, (A["up"], -9), (A["up"], -4.4), (.15, .155, .15, 1), n=42); strip(b, (A["up"], -4.4), (A["up"], -.2), CASTD); strip(b, (A["up"], -.2), (A["up"] + .18, 0), CAST2)
    # the foot: a slab it stands on
    f = bag("cast@foot"); strip(f, (A["base"] + 1, -80.9), (A["base"] - 6, -80.9), CASTD, -24, 24, 24); strip(f, (A["base"] - 6, -80.9), (A["base"] - 6, -84), CASTD, -24, 24, 24)
wall()

def crest():
    r0, r1 = A["down"] + .35, A["up"] - .45; t = bag("road@c"); m = (r0 + r1) / 2; strip(t, (r1, 0), (r0, 0), TAR, n=84, tex=6); c, s, p = bag("cast@crest"), bag("steel@crest"), bag("paint@crest")
    strip(p, (m + .07, .012), (m - .07, .012), (.80, .80, .76, 0), n=84)
    for a0 in np.arange(-42, 42, 3.0): pass
    for r in (r0 + .28, r1 - .28): strip(p, (r + .05, .012), (r - .05, .012), (.86, .50, .03, 0), n=84)
    h = 1.0; strip(c, (r1, h - .06), (r1, 0), CAST2, n=84); strip(c, (r1 - .07, h - .06), (r1, h - .06), CAST2, n=42); strip(c, (r1 - .07, h + .06), (r1 - .07, h - .06), CAST2, n=42); strip(c, (A["up"] + .07, h + .06), (r1 - .07, h + .06), CAST2, n=42); strip(c, (A["up"] + .07, -.3), (A["up"] + .07, h + .06), CAST2, n=42)
    e = [-A["half"]] + [x for g in G["rail"]["gaps"] for x in g] + [A["half"]]; k = G["rail"]["kerb"]; d = A["down"]
    for i in range(0, len(e), 2):
        n = max(2, math.ceil((e[i + 1] - e[i]) / 2)); strip(c, (d + .35, 0), (d + .35, k), CAST2, e[i], e[i + 1], n); strip(c, (d + .35, k), (d - .55, k), CAST2, e[i], e[i + 1], n)
        for a in np.linspace(e[i], e[i + 1], n + 1): x, z = on(a, d + .17); rod(s, (x, k, z), (x, G["rail"]["h"] + .02, z), .035, STEEL, 8); lathe(s, [(.08, 0), (.08, .02), (.04, .03)], 10, T(x, k, z), tint=DARK)
        for y, r in ((.72, .024), (G["rail"]["h"], .034)): tube(s, [(on(a, d + .17)[0], y, on(a, d + .17)[1]) for a in np.linspace(e[i], e[i + 1], n * 2 + 1)], r, 8, tint=STEEL, caps=True)
    for g in G["rail"]["gaps"]: # where it is open: a yellow edge, and the gate folded back
        strip(p, (d + .30, .014), (d + .02, .014), YEL, g[0], g[1], 4); strip(c, (d + .35, 0), (d - .55, 0), CAST2, g[0], g[1], 4)
        for a, s_ in ((g[0], 1), (g[1], -1)): x, z = on(a + s_ * .12, d + .6); M = T(x, 0, z) @ RY(a + 90); [rod(s, (M @ np.array([-.9, y, 0, 1]))[:3], (M @ np.array([.9, y, 0, 1]))[:3], .024, YEL, 6) for y in (.25, .65, 1.1)]; [rod(s, (M @ np.array([x_, .1, 0, 1]))[:3], (M @ np.array([x_, 1.1, 0, 1]))[:3], .024, YEL, 6) for x_ in (-.9, 0, .9)]
    for a in np.arange(-37.5, 38, 7.5): # lamps, leaning in over the road
        if abs(a) < 3.5: continue
        x, z = on(a, r1 + .22); o = np.array([math.sin(math.radians(a)), 0, math.cos(math.radians(a))]); P0 = np.array([x, 1.0, z]); tube(s, curve([P0, P0 + [0, 3.2, 0], P0 + [0, 5.0, 0] - o * .25, P0 + [0, 5.6, 0] - o * 1.2, P0 + [0, 5.65, 0] - o * 2.0], 14), .06, 8, tint=GREEN); q = P0 + [0, 5.6, 0] - o * 2.2; plain(s, (.28, .12, .8), T(*q) @ RY(a), GREEN, .04); plain(bag("glow@c"), (.2, .03, .6), T(*(q - [0, .075, 0])) @ RY(a), (1, .78, .46, 0), .01); lathe(s, [(.16, 0), (.16, .1), (.09, .3)], 10, T(*P0), tint=GREEN)
    for e_ in (-1, 1): # the road goes into the mountain at both ends
        a = e_ * (A["half"] + .4); x, z = on(a, m); M = T(x, 0, z) @ RY(a + 90 * e_ * -1 + (180 if e_ > 0 else 180)); k_ = bag("cast@crest"); w = 3.9
        M = T(x, 0, z) @ RY(a + (90 if e_ > 0 else -90)); pts = [(-w, 0)] + [(-w * math.cos(t_), 3.2 + 2.1 * math.sin(t_)) for t_ in np.linspace(0, math.pi, 13)] + [(w, 0)]
        for i in range(len(pts) - 1):
            p0, p1 = np.array(pts[i]), np.array(pts[i + 1]); mm = (p0 + p1) / 2; L = np.linalg.norm(p1 - p0); an = math.degrees(math.atan2(*(p1 - p0)[::-1])); plain(k_, (L + .12, .8, 1.6), M @ T(mm[0], mm[1], 0) @ RZ(an) @ T(0, .4, 0), CAST2, .05)
        q = bag("paint@crest"); Pp = [(0, 2.5, .3)] + [(a_, b_, .3) for a_, b_ in pts]; q.add(Pp, np.tile([0, 0, -1.0], (len(Pp), 1)), np.zeros((len(Pp), 2)), [(0, i, i + 1) for i in range(1, len(Pp) - 1)], (.012, .013, .015, 0), M); q.add(Pp, np.tile([0, 0, 1.0], (len(Pp), 1)), np.zeros((len(Pp), 2)), [(0, i + 1, i) for i in range(1, len(Pp) - 1)], (.012, .013, .015, 0), M)
        plain(k_, (2 * w + 7, 9.5, 3), M @ T(0, 4.2, 2.4 * 1), CASTD, .1, (4, 3, 1)) 
crest()

def tower():
    t = G["tower"]; x0, z0, w, d, H, hi, gate = t["x"], t["z"], t["w"], t["d"], t["y"], t["high"], t["gate"]; c, p, s = bag("cast@tower"), bag("paint@tower"), bag("steel@tower"); th = 1.4
    for e in (-1, 1): plain(c, (2 * w, H, th), T(x0, H / 2, z0 + e * (d - th / 2)), CAST2, .08, (6, 8, 1)) # the two walls; the road goes between them
    plain(c, (2 * w, .5, 2 * d - 2 * th + .1), T(x0, hi + .25, z0), CAST, .05, (6, 0, 4))
    for e in (-1, 1):
        plain(c, (1.0, H - hi, 2 * d - 2 * th + .1), T(x0 + e * (w - .5), (H + hi) / 2, z0), CAST2, .06, (0, 6, 4))
        for s_ in (-1, 1): plain(c, (.9, H + .5, .9), T(x0 + e * (w - .1), (H + .5) / 2 - .25, z0 + s_ * (d - .1)), shade(CAST2, 1.06), .12, (0, 8, 0)) # corners
        for y in (hi - .05, H - 1.7): plain(c, (2 * w + .5, .38, .35), T(x0, y, z0 + e * (d + .05)), shade(CAST2, 1.06), .08, (6, 0, 0)); plain(c, (.35, .38, 2 * d + .5), T(x0 + e * (w + .05), y, z0), shade(CAST2, 1.06), .08, (0, 0, 6))
    for e in (-1, 1): # tall windows front and back, and round ones at the sides
        for x in (-2.9, 0, 2.9): z = z0 + e * (d + .02); plain(p, (1.25, 6.4, .1), T(x0 + x, 10.2, z), (.05, .07, .09, 0), .01); plain(bag("lit@tower"), (1.05, 6.2, .1), T(x0 + x, 10.2, z + e * .03), (1, .72, .40, 0), .01); [plain(s, (.07, 6.4, .12), T(x0 + x + k, 10.2, z + e * .05), DARK, .01) for k in (-.58, 0, .58)]; [plain(s, (1.25, .07, .12), T(x0 + x, y, z + e * .05), DARK, .01) for y in np.linspace(7.05, 13.35, 6)]; plain(c, (1.7, .22, .35), T(x0 + x, 6.85, z + e * .08), CAST2, .05); plain(c, (1.7, .26, .35), T(x0 + x, 13.55, z + e * .08), CAST2, .05)
    L = t["lip"]; wa = t["wall"]
    for a, b_, sx, sz in ((0, d - wa / 2, 2 * w, wa), (w - wa / 2, 0, wa, 2 * d), (-w + wa / 2, 0, wa, 2 * d)): plain(c, (sx, L, sz), T(x0 + a, H + L / 2, z0 + b_), CAST2, .05, (4 if sx > 2 else 0, 0, 4 if sz > 2 else 0)); plain(c, (sx + .16, .14, sz + .16), T(x0 + a, H + L + .02, z0 + b_), shade(CAST2, 1.1), .05, (4 if sx > 2 else 0, 0, 4 if sz > 2 else 0))
    g = G["board"]; e1 = w - g["w"] - .2
    for e in (-1, 1): plain(c, (e1, L, wa), T(x0 + e * (w - e1 / 2), H + L / 2, z0 - d + wa / 2), CAST2, .05, (3, 0, 0)); plain(c, (e1 + .16, .14, wa + .16), T(x0 + e * (w - e1 / 2), H + L + .02, z0 - d + wa / 2), shade(CAST2, 1.1), .05, (3, 0, 0))
    plain(c, (2 * w - .5, .5, 2 * d - .5), T(x0, H - .25, z0), CASTD, .02, (6, 0, 6))
    # the diving board and its frame
    zc, lz = (g["z0"] + 1.2 + g["z1"]) / 2, g["z0"] + 1.2 - g["z1"]; b = bag("paint@board"); plain(b, (2 * g["w"], g["t"], lz), T(0, g["y"] - g["t"] / 2, zc), (.62, .66, .68, 0), .03, (2, 0, 10)); plain(b, (2 * g["w"] - .3, .02, lz - .5), T(0, g["y"] + .004, zc - .1), (.05, .30, .42, 0), .005, (2, 0, 10)); [plain(b, (2 * g["w"] - .3, .022, .16), T(0, g["y"] + .006, g["z1"] + k), WHITE_, .005) for k in (.35, .75)]
    for e in (-1, 1): rod(s, (e * .75, g["y"] - .2, g["z0"] + 1.1), (e * .75, g["y"] - .25, g["z1"] + 1.6), .07, STEEL, 10); rod(s, (e * .75, H - 2.2, z0 - d), (e * .75, g["y"] - .25, g["z1"] + 1.7), .06, STEEL, 8); tube(s, curve([(e * 1.05, H, g["z0"] + 2.6), (e * 1.05, g["y"] + 1.0, g["z0"] + 2.5), (e * 1.05, g["y"] + 1.1, g["z0"] + 2.0), (e * 1.05, g["y"] + 1.1, g["z0"] + .4), (e * 1.05, g["y"] + .9, g["z0"] + .1), (e * 1.05, g["y"] - .1, g["z0"] + .05)], 24), .032, 8, tint=STEEL, caps=True)
    for i in range(4): plain(s, (1.5, .06, .3), T(0, H + .25 + i * .25, g["z0"] + 2.65 - i * .3), (.3, .31, .33, 0), .01)
    rod(s, (w - 1.1, H, z0 + d - 1.1), (w - 1.1, H + 7.5, z0 + d - 1.1), .06, WHITE_, 10); lathe(s, [(0, .16), (.1, .1), (.13, 0), (.1, -.1), (0, -.16)], 14, T(w - 1.1, H + 7.6, z0 + d - 1.1), tint=YEL); plain(s, (1.5, 1.7, 1.2), T(-w + 1.6, H + .9, z0 + d - 1.6), (.30, .32, .34, 0), .05, (1, 1, 1)); [plain(s, (1.3, .04, .03), T(-w + 1.6, H + .5 + k * .14, z0 + d - 2.22), DARK, .005) for k in range(8)]
    for e in (-1, 1): plain(bag("glow@c"), (.5, .05, 1.6), T(0, hi - .03, z0 + e * 2.0), (1, .78, .46, 0), .01)
tower()

def flume():
    f = G["flume"]; yaw = f["yaw"]; c0, n0 = math.sin(math.radians(yaw)), -math.cos(math.radians(yaw)); w, h = f["w"], f["side"]; cr = curve([(s, y, 0) for s, y in f["line"]], 44)[:, :2]; cr = np.array([[s, np.interp(s, [q[0] for q in f["line"]], [q[1] for q in f["line"]])] for s in cr[:, 0]]); c, k = bag("cast@flume"), bag("paint@flume")
    at = lambda s, y, q: np.array([f["at"][0] + c0 * s - n0 * q, y, f["at"][2] + n0 * s + c0 * q])
    def ribbon(b, q0, y0, q1, y1, tint, out, tex=TEX):
        P, N, U, Fc = [], [], [], []; L = 0
        for i, (s, y) in enumerate(cr): L += math.hypot(*(cr[i] - cr[i - 1])) if i else 0; t_ = unit(np.array([cr[min(i + 1, len(cr) - 1)][j] - cr[max(i - 1, 0)][j] for j in (0, 1)])); up = at(0, 0, 0) * 0 + np.array([-c0 * t_[1], t_[0], -n0 * t_[1]]); P += [at(s, y + y0, q0), at(s, y + y1, q1)]; nn = {"up": up, "l": np.array([-n0, 0, c0]) * -1, "r": np.array([-n0, 0, c0])}[out]; N += [nn, nn]; U += [(L / tex, 0), (L / tex, math.hypot(q1 - q0, y1 - y0) / tex)]
        for i in range(len(cr) - 1): a = 2 * i; t = [(a, a + 2, a + 3), (a, a + 3, a + 1)]; g = np.cross(np.array(P[a + 2]) - P[a], np.array(P[a + 3]) - P[a]); Fc += t if g @ np.array(N[a]) > 0 else [x[::-1] for x in t]
        b.add(P, unit(N), U, Fc, tint)
    ribbon(c, -w, 0, w, 0, (.20, .205, .20, 1), "up")
    for e in (-1, 1): ribbon(c, e * w, 0, e * w, h, (.28, .285, .28, 1), "r" if e < 0 else "l"); ribbon(c, e * w, h, e * (w + .6), h, CAST2, "up"); ribbon(c, e * (w + .6), h, e * (w + .6), -3.2, CAST, "l" if e < 0 else "r")
    for i in range(1, len(cr) - 1, 3): # ribs down the outside
        s, y = cr[i]; 
        for e in (-1, 1): p = at(s, y - .4, e * (w + .85)); plain(c, (.5, h + 3.0, .7), T(*p) @ RY(-yaw) @ RY(90), CAST2, .05, (0, 2, 0))
    s, y = cr[-1]; [plain(c, (.9, h + 4.4, 1.2), T(*at(s - .2, y - 1.0, e * (w + .45))) @ RY(-yaw), CAST2, .08, (0, 3, 0)) for e in (-1, 1)]; plain(c, (2 * w + 1.6, 2.4, 1.0), T(*at(s - .35, y - 1.28, 0)) @ RY(-yaw), CAST2, .08, (4, 1, 0))
    # the gate it all comes out of, in the top of the wall
    p = at(-.6, 0, 0); M = T(*p) @ RY(-yaw); [plain(c, (1.3, 11.4, 2.6), M @ T(e * (w + .55), -4.2, 0), CAST2, .1, (0, 5, 1)) for e in (-1, 1)]; plain(c, (2 * w + 3.6, 1.1, 3.0), M @ T(0, 1.0, 0), CAST2, .1, (5, 0, 1)); plain(k, (2 * w, 7.0, .3), M @ T(0, -2.6, .8), RED, .05, (5, 4, 0)); [plain(k, (2 * w, .22, .5), M @ T(0, y_, .55), DARK, .03, (5, 0, 0)) for y_ in (-5.6, -4.2, -2.8, -1.4, 0)]; [plain(k, (.25, 7.0, .5), M @ T(x_, -2.6, .55), DARK, .03, (0, 4, 0)) for x_ in (-2.8, 0, 2.8)]
    st = bag("steel@wall"); [rod(st, (M @ np.array([e * 2.6, 1.5, 0, 1]))[:3], (M @ np.array([e * 2.6, 3.2, 0, 1]))[:3], .09, YEL, 8) for e in (-1, 1)]; rod(st, (M @ np.array([-3.2, 3.1, 0, 1]))[:3], (M @ np.array([3.2, 3.1, 0, 1]))[:3], .12, YEL, 10); lathe(st, [(0, -.5), (.34, -.5), (.34, .5), (0, .5)], 18, M @ T(0, 3.1, 0) @ RZ(90), tint=YEL)
flume()

def jetty():
    j = G["jetty"]; w, y, z0, z1, x = j["w"], j["y"], j["z0"], j["z1"], j["x"]; b, s = bag("wood@j"), bag("steel@j"); n = int((z1 - z0) / .2); W_ = (.58, .55, .52, .25)
    for i in range(n): box(b, (2 * w + rnd(-.04, .04), .05, .18), T(x + rnd(-.015, .015), y - .025, z0 + (i + .5) * (z1 - z0) / n), .008, (5, 0, 0), 0, (1.6, 1.6), None, vary(W_, .16), "", None)
    for e in (-1, 1): box(b, (.14, .2, z1 - z0), T(x + e * (w - .2), y - .15, (z0 + z1) / 2), .01, (0, 0, 12), 2, (1.6, 1.6), None, vary(W_, .05))
    for z in np.arange(z0 + .5, z1, 3.1):
        for e in (-1, 1): lathe(b, [(.13, -2.4), (.13, .42), (.10, .47), (0, .48)], 12, T(x + e * (w + .10), y, z), (1.2, 1.2), tint=vary((.44, .40, .36, .2), .15)); lathe(s, [(.15, -.42), (.15, -.30)], 12, T(x + e * (w + .10), y, z), tint=(.03, .035, .03, 0)) # dark and wet at the water
    for e in (-1, 1): # rope from post to post
        zs = np.arange(z0 + .5, z1, 3.1)
        for i in range(len(zs) - 1):
            if e > 0 and i in (1,): continue
            tube(b, [(x + e * (w + .10), y + .34 - .22 * math.sin(math.pi * k / 10), zs[i] + (zs[i + 1] - zs[i]) * k / 10) for k in range(11)], .022, 6, tint=(.50, .42, .28, 0))
    for e in (-1, 1): plain(s, (.35, .1, .12), T(x + e * (w - .25), y + .06, z0 + 1.0), DARK, .03); tube(s, curve([(x + e * (w - .42), y + .11, z0 + 1), (x + e * (w - .25), y + .15, z0 + 1), (x + e * (w - .08), y + .11, z0 + 1)], 8), .03, 8, tint=DARK, caps=True)
    # a ring buoy on its post, and the steps down
    rod(s, (x - w + .2, y, z1 - 2.3), (x - w + .2, y + 1.5, z1 - 2.3), .045, WHITE_, 8); tube(s, [(x - w + .28, y + 1.15 + .3 * math.sin(a), z1 - 2.3 + .3 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 25)], .07, 8, tint=(.72, .16, .03, 0)); [tube(s, [(x - w + .28, y + 1.15 + .3 * math.sin(a), z1 - 2.3 + .3 * math.cos(a)) for a in np.linspace(k, k + .5, 5)], .075, 8, tint=WHITE_) for k in (.5, 2.1, 3.6, 5.2)]
    for i in range(3): plain(s, (.5, .05, .28), T(x + w + .32, y - .18 - i * .26, z1 - 4), (.3, .31, .33, 0), .01)
    for e in (-1, 1): rod(s, (x + w + .32, y + .8, z1 - 4 + e * .22), (x + w + .32, y - 1.2, z1 - 4 + e * .22), .025, STEEL, 6)
jetty()

def station():
    p = G["power"]; x0, z0, w, d, y = p["x"], p["z"], p["w"], p["d"], p["y"]; hx, hz, hw, hd, deep = p["hatch"]; c, k, s = bag("cast@power"), bag("paint@power"), bag("steel@power"); g = -81.4; h = y - g
    for a, b_, L, yaw in ((-w, 0, 2 * d, -90), (0, d, 2 * w, 0), (0, -d, 2 * w, 180)):
        M = T(x0 + a, 0, z0 + b_) @ RY(yaw); plain(c, (L, h, .5), M @ T(0, g + h / 2, -.25), CAST, .05, (round(L / 2.5), 7, 0)); n = round(L / 3.0)
        for i in range(n): u = -L / 2 + (i + .5) * L / n; plain(k, (1.5, 10.4, .1), M @ T(u, g + 8.4, .01), (.04, .05, .06, 0), .01); plain(bag("lit@power"), (1.35, 10.2, .1), M @ T(u, g + 8.4, .035), (1, .76, .46, 0), .01, (0, 5, 0)); [plain(s, (1.5, .08, .12), M @ T(u, g + 3.3 + 1.28 * j, .07), DARK, .01) for j in range(9)]; plain(s, (.08, 10.4, .12), M @ T(u, g + 8.4, .07), DARK, .01)
        for i in range(n + 1): u = -L / 2 + i * L / n; plain(c, (.55, h + .9, .8), M @ T(np.clip(u, -L / 2 + .2, L / 2 - .2), g + (h + .9) / 2, .12), CAST2, .06, (0, 7, 0))
        plain(c, (L + .8, .9, .9), M @ T(0, y + .1, .05), CAST2, .08, (round(L / 2.5), 0, 0))
    for a, b_, c_, d_ in ((x0 - w, hx - hw, z0 - d, z0 + d), (hx + hw, x0 + w, z0 - d, z0 + d), (hx - hw, hx + hw, z0 - d, hz - hd), (hx - hw, hx + hw, hz + hd, z0 + d)): plain(c, (b_ - a, .6, d_ - c_), T((a + b_) / 2, y - .3, (c_ + d_) / 2), (.25, .26, .265, 1), .01, (max(1, round((b_ - a) / 2)), 0, round((d_ - c_) / 2)))
    for e in (-1, 1): # the hatch: a yellow and black lip, its two lids folded right back
        plain(k, (.34, .22, 2 * hd + .7), T(hx + e * (hw + .17), y + .05, hz), YEL, .03, (0, 0, 6)); plain(k, (2 * hw + .7, .22, .34), T(hx, y + .05, hz + e * (hd + .17)), YEL, .03, (6, 0, 0))
        for i in range(6): plain(k, (.36, .23, .55), T(hx + e * (hw + .17), y + .052, hz - hd + .5 + i * 1.18), DARK, .02); plain(k, (.55, .23, .36), T(hx - hw + .5 + i * 1.18, y + .052, hz + e * (hd + .17)), DARK, .02)
    plain(k, (3.3, .22, 2 * hd), T(hx + hw + 2.4, y + .16, hz), (.16, .22, .25, 0), .04, (2, 0, 4)); [plain(k, (3.3, .1, .14), T(hx + hw + 2.4, y + .32, hz + q), DARK, .02) for q in (-2.4, 0, 2.4)]
    i_ = bag("inside@power"); fl = y - deep; sheet(i_, (hx - hw, fl, hz - hd), (2 * hw, 0, 0), (0, 0, 2 * hd), 6, 6, tint=(.10, .24, .20, 0), flip=True) # the hall under it, lit
    for e in (-1, 1): sheet(i_, (hx + e * hw, fl, hz - hd), (0, 0, 2 * hd), (0, deep, 0), 6, 5, tint=(.52, .50, .46, 0), flip=e > 0); sheet(i_, (hx - hw, fl, hz + e * hd), (2 * hw, 0, 0), (0, deep, 0), 6, 5, tint=(.52, .50, .46, 0), flip=e > 0); plain(k, (.1, .1, 2 * hd), T(hx + e * (hw - .05), fl + .9, hz), YEL, .01)
    lathe(k, [(2.2, 0), (2.2, .05), (0, .05)], 40, T(hx, fl, hz), tint=(.60, .42, .05, 0)); lathe(k, [(1.7, .052), (0, .055)], 40, T(hx, fl, hz), tint=(.10, .24, .20, 0))
    for zz in (-98, -95, -76.5, -73.5): lathe(s, [(.7, 0), (.7, 1.0), (.95, 1.1), (.95, 1.35), (.3, 1.7), (0, 1.72)], 18, T(x0 - 3.5, y, zz), tint=(.42, .44, .46, 0))
    rod(s, (x0 + 4, y, z0 + 8), (x0 + 4, y + 6, z0 + 8), .06, WHITE_, 8)
    plain(c, (2 * w + 9, 6.0, 2 * d + 8), T(x0 - 2, g - 2.5, z0), CASTD, .1, (8, 0, 10)) # the quay it stands on
    for i in range(12): rod(s, (x0 - w - 5.9, g + .5, z0 - d - 3 + i * 3.2), (x0 - w - 5.9, g + 1.6, z0 - d - 3 + i * 3.2), .03, YEL, 5)
    for hh in (1.05, 1.6): rod(s, (x0 - w - 5.9, g + hh, z0 - d - 3), (x0 - w - 5.9, g + hh, z0 + d + 2.2), .03, YEL, 6)
station()

def stands():
    c, k, s = bag("cast@stand"), bag("paint@stand"), bag("steel@stand")
    for i, l in enumerate(G["ledge"]): # terraces cut in the rock, on deep brackets
        plain(c, (2 * l["w"] - 1.4, 9, 2 * l["d"] - 1.4), T(l["x"] + .2, l["y"] - 1.0 - 4.5, l["z"]), CASTD, .1, (4, 3, 4)) # and the wall that holds them up
        x, z, w, d, y = (l[q] for q in ("x", "z", "w", "d", "y")); plain(c, (2 * w, 1.2, 2 * d), T(x, y - .6, z), CAST2, .06, (8, 1, 8)); plain(c, (.5, .5, 2 * d), T(x - w + .25, y - 1.4, z), CASTD, .05, (0, 0, 6)); [plain(c, (5.0, 2.6, .6), T(x - w + 3.0, y - 2.3, z + q * (d - .8)), CASTD, .08, (2, 1, 0)) for q in (-1, 0, 1)]; [plain(k, (.16, .014, 2 * d - .6), T(x + e * (w - .35), y + .004, z), YEL, .003, (0, 0, 8)) for e in (-1, 1)]; [plain(k, (2 * w - .6, .014, .16), T(x, y + .004, z + e * (d - .35)), YEL, .003, (8, 0, 0)) for e in (-1, 1)]
        for q in np.linspace(-d + .2, d - .2, 7): rod(s, (x + w - .15, y, z + q), (x + w - .15, y + 1.1, z + q), .035, YEL, 6)
        [rod(s, (x + w - .15, y + h, z - d + .2), (x + w - .15, y + h, z + d - .2), .035, YEL, 6) for h in (.55, 1.1)]
    p = G["pad"]; x, z, w, d, y = (p[q] for q in ("x", "z", "w", "d", "y")); plain(c, (2 * w, 2.0, 2 * d), T(x, y - 1.0, z), CAST2, .08, (6, 1, 6)); N = 48
    for r0, r1, t in ((2.7, 3.0, WHITE_), (0, .28, WHITE_)): lathe(k, [(r1, .004), (r1, .012), (r0, .012)], N, T(x, y, z), tint=t)
    for e in (-1, 1): [lathe(s, [(.22, 0), (.22, .4), (.16, .5), (0, .52)], 12, T(x + e * (w - .5), y, z + q * (d - .5)), tint=DARK) for q in (-1, 1)]
    i = G["isle"]; lathe(c, [(i["r"] + .5, -84), (i["r"], i["y"] - .5), (i["r"], i["y"] - .12), (i["r"] - .15, i["y"]), (0, i["y"])], 44, T(i["x"], 0, i["z"]), (TEX, TEX), tint=CAST2); lathe(k, [(i["r"] - .3, i["y"] + .004), (i["r"] - .3, i["y"] + .014), (i["r"] - .6, i["y"] + .014)], 44, T(i["x"], 0, i["z"]), tint=YEL)
    t = G["stand"]; lathe(c, [(t[3] - .4, t[1] - 11), (t[3] - .4, t[1] + .02), (t[3] - .6, t[1] + .1), (0, t[1] + .1)], 40, T(t[0], 0, t[2]), (TEX, TEX), tint=CASTD)
    # the pylons that carry it all away down the valley
    for (px, pz) in ((52, -128), (50, -205), (54, -262)):
        g0 = float(land(px, pz)) - .5; H = 26; M = T(px, g0, pz); q = lambda u, v, h: (M @ np.array([u, h, v, 1]))[:3]; W_ = lambda h: 2.6 * (1 - h / H) ** 1.2 + .45
        for a, b_ in ((-1, -1), (-1, 1), (1, 1), (1, -1)): tube(s, [q(a * W_(h), b_ * W_(h), h) for h in np.linspace(0, H, 8)], .11, 4, tint=STEEL)
        hs = [0, 5, 9.5, 13.5, 17, 20, 23, 26]
        for i_ in range(7):
            for a, b_, e, f_ in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1)): rod(s, q(a * W_(hs[i_]), b_ * W_(hs[i_]), hs[i_]), q(e * W_(hs[i_ + 1]), f_ * W_(hs[i_ + 1]), hs[i_ + 1]), .06, STEEL, 4)
        for h, L in ((19, 6.5), (22.5, 5.2), (25.5, 3.6)):
            for e in (-1, 1): rod(s, q(0, 0, h + .9), q(e * L, 0, h), .07, STEEL, 4); rod(s, q(0, 0, h), q(e * L, 0, h), .09, STEEL, 4); rod(s, q(e * L, 0, h), q(e * L, 0, h - 1.4), .09, (.10, .22, .20, 0), 6)
    P_ = [(39.5, -58, -96)] ; prev = None
    for (px, pz) in ((52, -128), (50, -205), (54, -262)):
        g0 = float(land(px, pz)) - .5
        for j, (h, L) in enumerate(((19, 6.5), (22.5, 5.2), (25.5, 3.6))):
            for e in (-1, 1):
                B_ = np.array([px + e * L, g0 + h - 1.4, pz]); A_ = np.array([prev[0] + e * L, prev[2] + h - 1.4, prev[1]]) if prev else np.array([34 + e * 1.4, -61 + j * .8, -100.5]); D_ = np.linalg.norm(B_ - A_); tube(s, [A_ + (B_ - A_) * u - [0, D_ * .055 * 4 * u * (1 - u), 0] for u in np.linspace(0, 1, 13)], .035, 3, tint=(.10, .10, .11, 0))
        prev = (px, pz, g0)
stands()

def boulders():
    b = bag("stone@b"); R = np.random.default_rng(4)
    def one(x, z, r, sink=.35):
        y = float(land(x, z)); n, m = 9, 6; P, N, F = [], [], []; ph = R.uniform(0, 6.28, 6)
        for i in range(m + 1):
            for j in range(n + 1): a, e = 2 * math.pi * (j % n) / n, math.pi * i / m; d = np.array([math.sin(e) * math.cos(a), math.cos(e), math.sin(e) * math.sin(a)]); k = 1 + .22 * math.sin(3 * d[0] + ph[0]) * math.sin(3 * d[2] + ph[1]) + .15 * math.sin(5 * d[1] + 4 * d[0] + ph[2]); d2 = np.sign(d) * np.abs(d) ** .8; P.append((x + d2[0] * r * k, y - r * sink + d2[1] * r * .75 * k, z + d2[2] * r * k)); N.append(d)
        for i in range(m):
            for j in range(n): q = i * (n + 1) + j; F += [(q, q + 1, q + n + 2), (q, q + n + 2, q + n + 1)]
        b.add(P, unit(N), np.zeros((len(P), 2)), F, vary((.3, .3, .3, 0), .2))
    for _ in range(150):
        s = R.choice([-1, 1]); z = R.uniform(-250, -28); k = np.clip((-20 - z) / 9, 0, 1) * np.clip((z + 122) / 22, 0, 1); wr = 9 + 17 * k * k * (3 - 2 * k); x = s * (wr + R.uniform(-1.2, 5) + R.exponential(2.5)); r = R.uniform(.35, 1.0) + (R.random() < .2) * R.uniform(.5, 1.6)
        if abs(x - 5) < 7 and abs(z + 70) < 7 or x > 14 and -106 < z < -66 or abs(x) < 7 and abs(z + 193) < 8: continue
        one(x, z, r)
    for _ in range(46): s = R.choice([-1, 1]); z = R.uniform(-8, 150); x = s * (float(shore(s, z)) + R.uniform(-1.5, 3)); one(x, z, R.uniform(.5, 1.8))
boulders()

# ---- water only matters here as something that throws light about
WT = Bag("wet"); sheet(WT, (-45, G["river"]["y"], -640), (90, 0, 0), (0, 0, 630), 2, 2, tint=(.03, .05, .05, 0), flip=True); sheet(WT, (-140, G["lake"]["y"], 4.5), (280, 0, 0), (0, 0, 520), 2, 2, tint=(.03, .05, .05, 0), flip=True)
def material(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]; bs.inputs["Roughness"].default_value = .12 if kind == "wet" and MODE == "look" else .8; bs.inputs["Specular IOR Level"].default_value = .5 if MODE == "look" else 0; L = nt.links; at_ = nt.nodes.new("ShaderNodeAttribute"); at_.attribute_name = "tint"
    if kind in ("glow", "lit"): em = nt.nodes.new("ShaderNodeEmission"); L.new(at_.outputs["Color"], em.inputs[0]); em.inputs[1].default_value = 3 if MODE == "look" else 0; L.new(em.outputs[0], nt.nodes["Material Output"].inputs[0]); return m
    if kind in ("land", "stone"): bs.inputs["Base Color"].default_value = (.10, .115, .085, 1); return m
    L.new(at_.outputs["Color"], bs.inputs["Base Color"]); return m
MATS = {}; OBJ = {}; total = 0
for name, b in BAGS.items():
    k = name.split("@")[0]
    if k not in MATS: MATS[k] = material(k)
    OBJ[name] = to_blender(b, MATS[k], SC); total += b.tris()
to_blender(WT, material("wet"), SC); print("triangles", total, {n: b.tris() for n, b in BAGS.items() if b.tris() > 1500}, flush=True)

sky = np.load(f"{WORK}/out/dam_sky.npy"); h_, w_ = sky.shape[:2]; top, bottom = 62.0, -6.0; HH = 512; full = np.zeros((HH, 1024, 3), np.float32); el = 90 - (np.arange(HH) + .5) / HH * 180; rows = np.clip((top - el) / (top - bottom) * h_, 0, h_ - 1).astype(int); cols = (((np.arange(1024) + .5) / 1024 + .25) % 1 * w_).astype(int); full = np.minimum(sky[rows][:, cols], 6); full[el < 0] *= .3
im = bpy.data.images.new("sky", 1024, HH, float_buffer=True); im.colorspace_settings.name = "Linear Rec.709"; im.pixels.foreach_set(np.dstack([full, np.ones((HH, 1024))])[::-1].astype(np.float32).ravel()); im.update()
w = bpy.data.worlds.new("sky"); SC.world = w; w.use_nodes = True; nt = w.node_tree; env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = im; nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0]); BG = nt.nodes["Background"]; SKY_GAIN = .82; BG.inputs[1].default_value = SKY_GAIN
sl = bpy.data.lights.new("sun", "SUN"); sl.angle = math.radians(.8); sl.color = (1.0, .80, .56); SUN = bpy.data.objects.new("sun", sl); SC.collection.objects.link(SUN); SUN.rotation_mode = "QUATERNION"; SUN.rotation_quaternion = Vector(b3(SUNWARD)).to_track_quat("Z", "Y"); SUN_E = 11.0; sl.energy = SUN_E
LAMPS = []
def lamp(at, watts, col=(1, .78, .48), r=.3): l = bpy.data.lights.new("lamp", "POINT"); l.energy = watts; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new("lamp", l); o.location = b3(at); SC.collection.objects.link(o); LAMPS.append((l, watts))
for a in np.arange(-37.5, 38, 7.5):
    if abs(a) > 3.5: x, z = on(a, A["up"] - .45 + .22 - 2.2); lamp((x, 5.3, z), 520)
for e in (-1, 1): lamp((0, G["tower"]["high"] - .4, G["tower"]["z"] + 2 * e), 260, r=.2)
p = G["power"]; [lamp((p["hatch"][0] + a, p["y"] - 1.2, p["hatch"][1] + b_), 420, (1, .84, .60), .25) for a, b_ in ((-2, -2), (2, 2))]; [lamp((p["x"] - p["w"] - 1.6, p["y"] - 8, z), 800, (1, .78, .48), .5) for z in np.linspace(p["z"] - 11, p["z"] + 11, 4)]
if MODE == "look":
    q = [float(x) for x in sys.argv[4].split(",")]; a, l_, fov = q[:3], q[3:6], q[6]
    for l, w_ in LAMPS: l.energy = w_ * .5
    cam = bpy.data.cameras.new("c"); cam.sensor_fit = "VERTICAL"; cam.angle_y = math.radians(fov); cam.clip_end = 3000; co = bpy.data.objects.new("c", cam); SC.collection.objects.link(co); co.location = b3(a); co.rotation_mode = "QUATERNION"; co.rotation_quaternion = Vector(b3(np.array(l_) - np.array(a))).to_track_quat("-Z", "Y"); SC.camera = co
    W_, H_ = [int(x) for x in (sys.argv[6] if len(sys.argv) > 6 else "390x844").split("x")]; SC.render.resolution_x, SC.render.resolution_y = W_, H_; SC.cycles.samples = int(sys.argv[5]) if len(sys.argv) > 5 else 24; SC.cycles.use_denoising = True; SC.view_settings.view_transform = "AgX"; SC.view_settings.look = "AgX - Medium High Contrast"; SC.render.filepath = f"{WORK}/out/look_{os.environ.get('NAME', 'dam')}.png"; t = time.time()
    with quiet(): bpy.ops.render.render(write_still=True)
    print("look", f"{time.time() - t:.0f}s", flush=True)
else:
    import bake_street; bake_street.NOBAKE = bake_street.NOBAKE + ("lit",)
    (bake_street.write if MODE == "write" else bake_street.bake_all)(globals())
