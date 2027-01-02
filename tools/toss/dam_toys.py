"""Dam, the things you aim at and the things that move.

   python dam_toys.py PACKS WORK [quality]     soft shading for each, writes WORK/out/dam_toys_raw.glb

Sizes come from lib/toss/toys/dam.json, the file the ball bounces off.
"""
import sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE))
import numpy as np
from kit import *
Z = json.load(open(f"{ROOT}/lib/toss/toys/dam.json"))
STEEL, DARK, WHITEP, ORANGE, RED, YEL, BLUE, TEAL, RUB, SAND = (.42, .44, .47, 0), (.045, .048, .055, 0), (.72, .72, .70, 0), (.78, .20, .02, 0), (.56, .03, .02, 0), (.76, .44, .02, 0), (.03, .16, .44, 0), (.03, .22, .22, 0), (.03, .03, .032, 0), (.46, .33, .17, 0)
def rod(b, a, c, r=.02, tint=STEEL, n=8): tube(b, [a, c], r, n, tint=tint, caps=True)
def bx(b, size, M, tint, bevel=.02, cuts=(0, 0, 0), skip=""): box(b, size, M, bevel, cuts, tint=tint, skip=skip)
def circle(R, y=0, n=40): return [(R * math.cos(a), y, R * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n + 1)]
def wheel(b, M, r, w, hub=STEEL): lathe(b, [(0, -w / 2), (r * .86, -w / 2), (r, -w * .36), (r, w * .36), (r * .86, w / 2), (0, w / 2)], 26, M @ RZ(90), tint=RUB); lathe(b, [(0, -w / 2 - .02), (r * .46, -w / 2 - .02), (r * .5, -w / 2 + .01)], 18, M @ RZ(90), tint=hub); lathe(b, [(r * .5, w / 2 - .01), (r * .46, w / 2 + .02), (0, w / 2 + .02)], 18, M @ RZ(90), tint=hub)
def hoist(B, name, kind, q, tint, floor): # an open basket: mesh sides in a frame, a mat in the bottom
    w, d, h, fl = q["w"], q["d"], q["h"], q["floor"]; b, s, m = B(f"{name}.frame@paint"), B(f"{name}.mesh@plain"), B(f"{name}.mat@cloth")
    for y, r in ((h, .05), (fl, .04), ((h + fl) / 2, .022)): tube(b, [(x, y, z) for x, z in ((-w, -d), (w, -d), (w, d), (-w, d), (-w, -d))], r, 8, tint=tint)
    for a in (-1, 1): [rod(b, (a * w, .02, c * d), (a * w, h, c * d), .045, tint, 10) for c in (-1, 1)]
    n = 15
    for i in range(1, n): t = -1 + 2 * i / n; [rod(s, (t * w, fl, c * d), (t * w, h, c * d), .010, STEEL, 4) for c in (-1, 1)]; [rod(s, (c * w, fl, t * d), (c * w, h, t * d), .010, STEEL, 4) for c in (-1, 1)]
    bx(m, (2 * w - .1, .10, 2 * d - .1), T(0, fl - .05, 0), floor, .03, (6, 0, 6)); bx(s, (2 * w, .05, 2 * d), T(0, .025, 0), DARK, .01, (4, 0, 4)); [bx(m, (2 * w - .5, .012, .10), T(0, fl + .004, z), WHITEP, .003, (6, 0, 0)) for z in (-d + .3, d - .3)]; [bx(m, (.10, .012, 2 * d - .5), T(x, fl + .004, 0), WHITEP, .003, (0, 0, 6)) for x in (-w + .3, w - .3)]

def boat(B):
    q = Z["boat"]; w, d, h, fl = q["w"], q["d"], q["h"], q["floor"]; b, i, s = B("boat.hull@paint"), B("boat.deck@cloth"), B("boat.bits@plain")
    # a flat-nosed work boat: the box the ball knows, with a proper skin round it
    def sec(z, e, y0): return [(-e, h, z), (-e - .04, h * .55, z), (-e * .93, y0, z), (e * .93, y0, z), (e + .04, h * .55, z), (e, h, z)]
    loft(b, [sec(-d - 1.15, w * .66, .62), sec(-d - .55, w * .9, .15), sec(-d + .1, w, -.28), sec(0, w + .02, -.34), sec(d - .1, w, -.34), sec(d + .05, w * .98, -.30)], tint=ORANGE, closed=False); bx(b, (2 * w, h + .3, .10), T(0, h / 2 - .15, d + .02), ORANGE, .03, (6, 4, 0)); bx(b, (2 * w * .68, h - .6, .08), T(0, h * .5 + .3, -d - 1.13), ORANGE, .03, (4, 2, 0))
    for e in (-1, 1): bx(i, (.05, h - fl, 2 * d - .1), T(e * (w - .06), (h + fl) / 2, 0), (.52, .54, .55, 0), .01, (0, 3, 12)); tube(b, curve([(e * w * .66, h, -d - 1.15), (e * w * .9, h, -d - .55), (e * w, h, -d + .1), (e * w, h, d)], 22), .075, 8, tint=RUB, caps=True); bx(b, (.012, .22, 2 * d - .4), T(e * (w + .05), h * .72, 0), WHITEP, .004, (0, 0, 8))
    bx(i, (2 * w - .1, h - fl, .05), T(0, (h + fl) / 2, d - .06), (.52, .54, .55, 0), .01, (6, 3, 0)); bx(i, (2 * w - .1, h - fl, .05), T(0, (h + fl) / 2, -d + .06), (.52, .54, .55, 0), .01, (6, 3, 0)); tube(b, [(-w, h, -d), (w, h, -d)], .06, 8, tint=STEEL, caps=True); tube(b, [(-w, h, d), (w, h, d)], .07, 8, tint=RUB, caps=True)
    n = 11
    for k in range(n): bx(i, ((2 * w - .12) / n - .02, .06, 2 * d - .14), T(-w + .06 + (k + .5) * (2 * w - .12) / n, fl - .03, 0), shade((.34, .26, .17, 0), .9 + .2 * (k * 7 % 5) / 4), .01, (0, 0, 10))
    sheet(b, (-w * .88, h - .05, -d - .05), (w * 1.76, 0, 0), (0, 0, -.95), 4, 3, tint=(.52, .54, .55, 0), flip=False); [rod(s, (e * .35, h - .05, -d - .5), (e * .35, h + .16, -d - .5), .04, STEEL) for e in (-1, 1)]; rod(s, (-.5, h + .12, -d - .5), (.5, h + .12, -d - .5), .035, STEEL)
    bx(s, (.55, .55, .45), T(0, h + .18, d + .28), DARK, .10, (2, 2, 2)); bx(s, (.16, 1.2, .2), T(0, .1, d + .30), DARK, .04); bx(s, (.57, .08, .47), T(0, h + .30, d + .28), RED, .03); rod(s, (0, h + .25, d + .1), (-.1, h + .36, d - .45), .025, RUB) # the engine
    rod(s, (w - .1, h, d - .2), (w - .1, h + 1.9, d - .2), .025, STEEL); lathe(B("boat.lamp@glow"), [(0, -.07), (.07, -.05), (.07, .05), (0, .07)], 12, T(w - .1, h + 1.95, d - .2), tint=(1, .78, .42, 0)); tube(s, circle(.33, 0, 20), .055, 8, tint=ORANGE) if 0 else None
    for e in (-1, 1): [lathe(s, [(.0, -.30), (.10, -.24), (.13, 0), (.10, .24), (0, .30)], 12, T(e * (w + .17), h - .42, z), tint=WHITEP) for z in (-2.4, -.3, 1.9)]

def truck(B):
    q = Z["truck"]; w, d, h, fl = q["w"], q["d"], q["h"], q["floor"]; b, s, m = B("truck.body@paint"), B("truck.under@plain"), B("truck.sand@cloth"); C = YEL
    for a, c, L, yaw in ((0, d, 2 * w, 0), (0, -d, 2 * w, 180), (w, 0, 2 * d, 90), (-w, 0, 2 * d, -90)): # the dump box
        M = T(a, 0, c) @ RY(yaw); bx(b, (L, h - 1.15, .12), M @ T(0, (h + 1.15) / 2, -.06), C, .03, (8, 4, 0)); bx(b, (L + .2, .18, .26), M @ T(0, h - .07, 0), C, .05, (8, 0, 0)); n = max(3, round(L / 1.15)); [bx(b, (.16, h - 1.35, .16), M @ T(-L / 2 + .15 + (L - .3) * k / n, (h + 1.1) / 2, .07), shade(C, .92), .03, (0, 3, 0)) for k in range(n + 1)]
    bx(b, (2 * w - .1, .2, 2 * d - .1), T(0, 1.2, 0), shade(C, .8), .03, (6, 0, 8)); N = 22; X, Zz = np.meshgrid(np.linspace(-w + .12, w - .12, N), np.linspace(-d + .12, d - .12, N), indexing="ij"); Y = fl + .05 * np.sin(2.2 * X) * np.sin(1.7 * Zz + 1) + .22 * np.clip(np.maximum(np.abs(X) / w, np.abs(Zz) / d) - .72, 0, 1); dx = np.gradient(Y, axis=0) / (X[1, 0] - X[0, 0]); dz = np.gradient(Y, axis=1) / (Zz[0, 1] - Zz[0, 0]); P = np.stack([X, Y, Zz], -1).reshape(-1, 3); nn = unit(np.stack([-dx, np.ones_like(dx), -dz], -1).reshape(-1, 3)); F = [f for i in range(N - 1) for j in range(N - 1) for f in ((i * N + j, i * N + j + 1, (i + 1) * N + j + 1), (i * N + j, (i + 1) * N + j + 1, (i + 1) * N + j))]; m.add(P, nn, P[:, [0, 2]], F, SAND)
    # the front, the cab on one side, and a roof plate over it
    bx(b, (2 * w - .5, 1.7, 2.2), T(0, 1.55, -d - 1.35), C, .12, (5, 3, 3)); bx(b, (2 * w + .1, .22, 2.7), T(0, h + .06, -d - 1.2), C, .06, (5, 0, 3)); bx(b, (1.75, 1.35, 1.7), T(-w + 1.05, 2.9 - .25, -d - 1.35), shade(C, 1.05), .08, (3, 2, 3)); g = (.05, .07, .09, 0); bx(s, (1.5, .75, .05), T(-w + 1.05, 2.72, -d - 2.215), g, .02); [bx(s, (.05, .75, 1.3), T(-w + 1.05 + e * .885, 2.72, -d - 1.35), g, .02) for e in (-1, 1)]
    bx(s, (2.4, 1.0, .1), T(.55, 1.5, -d - 2.46), DARK, .03, (3, 2, 0)); [bx(s, (2.2, .06, .05), T(.55, 1.15 + k * .17, -d - 2.53), STEEL, .01) for k in range(5)]; bx(s, (2 * w, .35, .3), T(0, .72, -d - 2.5), DARK, .05, (4, 0, 0)); L_ = B("truck.lights@glow"); [bx(L_, (.34, .2, .05), T(e * (w - .55), 1.05, -d - 2.47), (1, .90, .70, 0), .03) for e in (-1, 1)]
    for e in (-1, 1): wheel(s, T(e * (w - .25), .82, -d - 1.2) @ RY(0), .82, .62, YEL); wheel(s, T(e * (w - .05), .82, d - 1.1), .82, .62, YEL); wheel(s, T(e * (w - .75), .82, d - 1.1), .82, .6, YEL); bx(b, (.5, .12, 1.9), T(e * (w - .25), 1.78, -d - 1.2), C, .05)
    bx(s, (1.3, .5, 2 * d + 3.2), T(0, .85, -1.0), DARK, .05, (2, 0, 6)); rod(s, (w - .15, .9, -d - 2.3), (w - .15, 2.35, -d - 2.3), .03, STEEL); rod(s, (.1, .5, -d - 2.3), (.1, 2.4, -d - 2.3), .02, STEEL)

def polo(B):
    q = Z["polo"]; x, h, r, deep = q["w"] / 2, q["h"], q["r"], q["deep"]; b = B("polo.posts@paint"); s = B("polo.float@paint")
    for e in (-1, 1): rod(b, (e * x, -.1, 0), (e * x, h, 0), r, WHITEP, 16); rod(b, (e * x, h, 0), (e * (x + .05), .1, -deep), .04, WHITEP, 8); [tube(b, [(e * x, y, 0), (e * x, y + .34, 0)], r + .004, 16, tint=ORANGE) for y in (.35, 1.15, 1.95)]
    rod(b, (-x - r, h, 0), (x + r, h, 0), r, WHITEP, 16); [tube(b, [(k - .17, h, 0), (k + .17, h, 0)], r + .004, 16, tint=ORANGE) for k in np.linspace(-x + .6, x - .6, 6)]; rod(b, (-x - .05, .12, -deep), (x + .05, .12, -deep), .03, WHITEP, 6)
    for e in (-1, 1): tube(s, curve([(e * (x + .12), .02, 1.0), (e * (x + .12), .0, .6), (e * (x + .14), 0, -deep), (e * (x + .05), .03, -deep - .6)], 14), .24, 14, tint=ORANGE, caps=True); lathe(s, [(.245, -.10), (.245, .10)], 14, T(e * (x + .12), 0, .2) @ RX(90), tint=WHITEP); lathe(s, [(.245, -.10), (.245, .10)], 14, T(e * (x + .13), 0, -1.2) @ RX(90), tint=WHITEP)
    tube(s, [(-x, -.02, -deep - .3), (x, -.02, -deep - .3)], .2, 12, tint=ORANGE, caps=True)

def gallery(B): # a big doorway in the wall with a balcony, and a lit room behind it
    q = Z["gallery"]; w, d, h, out = q["w"], q["d"], q["h"], q["out"]; c, s, i = B("gallery.stone@paint"), B("gallery.rail@plain"), B("gallery.room@room"); K = (.46, .455, .44, 0)
    bx(c, (2 * w + 1.4, .55, out + .8), T(0, -.28, -.45), K, .06, (6, 0, 2)); [bx(c, (.45, .9, out + .3), T(e, -.9, -.55) @ RX(0), K, .08) for e in (-w + .4, 0, w - .4)]
    for e in (-1, 1): bx(c, (.55, h + .5, .8), T(e * (w + .28), h / 2, -.35), K, .07, (0, 5, 0))
    bx(c, (2 * w + 1.5, .6, .95), T(0, h + .30, -.30), K, .08, (6, 0, 0)); bx(s, (2 * w + .9, .10, .16), T(0, h - .02, .05), YEL, .02, (8, 0, 0)); [bx(s, (.45, .105, .165), T(-w + .35 + k * 1.12, h - .02, .052), DARK, .01) for k in range(8)]
    for y, r, t in ((.55, .05, YEL), (.28, .025, YEL)): rod(s, (-w, y, 0), (w, y, 0), r, t, 10)
    for k in range(9): rod(s, (-w + 2 * w * k / 8, 0, 0), (-w + 2 * w * k / 8, .55, 0), .025, YEL, 6)
    W_ = (.60, .57, .50, 0); sheet(i, (-w, .004, -d), (2 * w, 0, 0), (0, 0, d), 8, 6, tint=(.10, .26, .22, 0), flip=True); sheet(i, (-w, h, -d), (2 * w, 0, 0), (0, 0, d), 8, 6, tint=W_); sheet(i, (-w, 0, -d + .2), (2 * w, 0, 0), (0, h, 0), 8, 6, tint=(.05, .20, .24, 0))
    for e in (-1, 1): sheet(i, (e * w, 0, -d), (0, 0, d), (0, h, 0), 6, 6, tint=W_, flip=e > 0)
    bx(i, (2 * w - .3, 1.15, .06), T(0, .62, -d + .25), (.72, .68, .60, 0), .01, (8, 2, 0)); [lathe(s, [(.42, 0), (.46, .05), (.40, .09), (.36, .05), (.42, 0)], 28, T(x, 2.55, -d + .28) @ RX(90), tint=YEL) for x in (-2.6, 0, 2.6)]; [lathe(i, [(.37, .02), (0, .03)], 24, T(x, 2.55, -d + .28) @ RX(90), tint=(.75, .74, .70, 0)) for x in (-2.6, 0, 2.6)]; [rod(s, (x, 2.55, -d + .33), (x + .2 * math.sin(a), 2.55 + .24 * math.cos(a), -d + .33), .018, RED, 4) for x, a in ((-2.6, -.7), (0, .4), (2.6, 1.3))]
    [bx(B("gallery.lamps@glow"), (1.6, .05, .18), T(x, h - .05, -d / 2), (1, .84, .58, 0), .01) for x in (-2.2, 2.2)]

def cushion(B):
    q = Z["cushion"]; r, h = q["r"], q["h"]; b, s = B("cushion.top@cloth"), B("cushion.side@paint"); n, m = 64, 15; C2 = ((.03, .16, .44, 0), (.74, .74, .72, 0)); P, N, C, F = [], [], [], []
    rr = [0, .5, 1.0, 1.05, 1.6, 2.1, 2.15, 2.7, 3.2, 3.25, 3.8, 4.3, 4.35, 4.8, r - .25]
    for k, q_ in enumerate(rr):
        for a in range(n): t = 2 * math.pi * a / n; ring_ = 0 if 2 < k < 6 or 8 < k < 12 else 1; y = h - .02 - .05 * (q_ / r) ** 4 + .025 * math.cos(8 * t) * min(1, q_ / 1.5); P.append((q_ * math.cos(t), y, q_ * math.sin(t))); N.append((0, 1, 0)); C.append(ORANGE if k < 3 else C2[ring_])
    for k in range(len(rr) - 1):
        for a in range(n): u, v = k * n + a, k * n + (a + 1) % n; F += [(u, v, v + n), (u, v + n, u + n)] if k else [(u, v + n, u + n)]
    b.add(P, unit(N), np.array(P)[:, [0, 2]], F, np.array(C))
    for y, R, t in ((h - .34, .35, ORANGE), (h * .5, .36, WHITEP), (.34, .36, C2[0])): tube(s, circle(r - .35, y, n), R, 14, tint=t)
    for a in range(12): t = 2 * math.pi * (a + .5) / 12; M = RY(-math.degrees(t)); bx(s, (.03, .5, .16), M @ T(r + .02, h * .55, 0), DARK, .01); rod(s, (M @ np.array([r + .02, h * .4, 0, 1]))[:3], (M @ np.array([r + .9, .03, 0, 1]))[:3], .018, DARK, 5)
    k = B("cushion.fan@plain"); lathe(k, [(.5, -.35), (.55, -.3), (.55, .3), (.5, .35), (0, .2)], 20, T(r + 1.1, .58, .8) @ RZ(90), tint=YEL); tube(k, curve([(r - .2, .6, .5), (r + .5, .6, .7), (r + .9, .58, .8)], 8), .4, 12, tint=DARK)

def gondola(B):
    q = Z["gondola"]; hoist(B, "gondola", "gondola", q, RED, (.16, .20, .22, 0)); w, h, e = q["w"], q["h"], q["eye"]; b, s = B("gondola.arms@paint"), B("gondola.wheels@plain")
    for a in (-1, 1): tube(b, [(a * w, h, 0), (a * w * .55, h + (e - h) * .45, 0), (0, e - .2, 0)], .065, 10, tint=RED, caps=True); tube(b, [(a * w, h, 0), (a * (w + .05), .2, 0)], .05, 8, tint=RED, caps=True)
    bx(b, (1.5, .26, .16), T(0, e - .12, .16), RED, .04); bx(b, (1.5, .26, .16), T(0, e - .12, -.16), RED, .04); [lathe(s, [(0, -.07), (.21, -.07), (.15, -.02), (.15, .02), (.21, .07), (0, .07)], 20, T(x, e + .14, 0) @ RX(90), tint=STEEL) for x in (-.5, .5)]
def anchor(B): # where the cable comes ashore
    c, s = B("anchor.block@paint"), B("anchor.frame@plain"); bx(c, (3.2, 3.4, 4.0), T(0, .2, 0), (.42, .415, .40, 0), .12, (3, 3, 3)); [rod(s, (e * 1.0, 1.8, z), (0, 6.4, 0), .13, (.08, .22, .18, 0), 8) for e in (-1, 1) for z in (-1.3, 1.3)]; lathe(s, [(0, -.16), (.75, -.16), (.58, -.05), (.58, .05), (.75, .16), (0, .16)], 30, T(0, 6.4, 0) @ RX(90), tint=YEL)

def chopper(B):
    q = Z["chopper"]; hoist(B, "chopper", "chopper", q, YEL, (.05, .22, .36, 0)); w, d, h, e = q["w"], q["d"], q["h"], q["eye"]; r = B("chopper.ropes@plain")
    for a in (-1, 1): [rod(r, (a * (w - .05), h, c * (d - .05)), (0, e, 0), .018, (.12, .12, .12, 0), 5) for c in (-1, 1)]
    rod(r, (0, e, 0), (0, e + .6, 0), .03, DARK, 6); lathe(r, [(0, -.12), (.10, -.06), (.10, .06), (0, .12)], 10, T(0, e, 0), tint=YEL)
    b, g, s = B("chopper.hull@paint"), B("chopper.windows@plain"), B("chopper.skids@plain"); y0 = e + 1.75; C = (.74, .10, .03, 0) # nose towards -z
    def sec(z, hw, y, hh, p=2.5): return [(hw * np.sign(math.cos(a)) * abs(math.cos(a)) ** (2 / p), y0 + y + hh * np.sign(math.sin(a)) * abs(math.sin(a)) ** (2 / p), z) for a in np.linspace(0, 2 * math.pi, 27)[:-1]]
    S_ = [sec(-3.5, .12, -.30, .10), sec(-3.3, .48, -.26, .32), sec(-2.8, .84, -.14, .62), sec(-2.0, 1.06, .02, .92), sec(-1.0, 1.14, .08, 1.06), sec(.4, 1.14, .08, 1.08), sec(1.4, 1.0, .18, .94), sec(2.3, .60, .42, .60), sec(3.2, .32, .58, .33), sec(5.2, .23, .70, .22), sec(7.4, .15, .84, .15)]
    col = np.array([C] * (len(S_) * 26), float); pts = np.array(S_).reshape(-1, 3); loft(b, S_, tint=C, cap=(True, True))
    def skin(z0, z1, a0, a1, k=1.012, n=10, t=(.03, .045, .06, 0)): # a window or a stripe: the same skin, a finger further out
        zs = np.linspace(z0, z1, n); an = np.linspace(math.radians(a0), math.radians(a1), n); P, N = [], []; K = [(s_[0][2], max(p_[0] for p_ in s_), (max(p_[1] for p_ in s_) + min(p_[1] for p_ in s_)) / 2, (max(p_[1] for p_ in s_) - min(p_[1] for p_ in s_)) / 2) for s_ in S_]; K = np.array(K)
        for z in zs:
            hw, yc, hh = (np.interp(z, K[:, 0], K[:, j]) for j in (1, 2, 3)); dw = (np.interp(z + .1, K[:, 0], K[:, 1]) - np.interp(z - .1, K[:, 0], K[:, 1])) / .2
            for a in an: cx, sx = math.cos(a), math.sin(a); P.append((hw * k * np.sign(cx) * abs(cx) ** .8, yc + hh * k * np.sign(sx) * abs(sx) ** .8, z)); N.append((cx, sx * hw / max(hh, .1), -dw))
        F = [f for i in range(n - 1) for j in range(n - 1) for f in ((i * n + j, (i + 1) * n + j + 1, i * n + j + 1), (i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1))]; P = np.array(P); nn = unit(N); a_, b_, c_ = P[F[0][0]], P[F[0][1]], P[F[0][2]]; F = F if np.cross(b_ - a_, c_ - a_) @ nn[F[0][0]] > 0 else [f[::-1] for f in F]; (g if t[0] < .1 else b).add(P, nn, P[:, [0, 2]], F, t)
    skin(-3.05, -1.75, -8, 86); skin(-3.05, -1.75, 94, 188); [skin(z0, z1, a0, a1) for z0, z1 in ((-1.55, -.55), (-.35, .75)) for a0, a1 in ((2, 48), (132, 178))]; [skin(-2.9, 2.6, a0, a1, 1.008, 14, WHITEP) for a0, a1 in ((-34, -14), (194, 214))]; [skin(4.4, 5.4, a0, a1, 1.02, 8, WHITEP) for a0, a1 in ((-90, 90), (90, 270))]
    bx(b, (1.1, .5, 2.2), T(0, y0 + 1.30, .1), C, .18, (3, 2, 4)); lathe(s, [(.16, 0), (.12, .55), (.2, .62), (0, .7)], 14, T(0, y0 + 1.5, 0), tint=DARK); bx(b, (.12, 1.7, .8), T(0, y0 + 1.5, 7.3) @ RX(-28), C, .05, (0, 3, 2)); bx(b, (2.0, .07, .5), T(0, y0 + .8, 6.0), WHITEP, .03, (4, 0, 0))
    for a in (-1, 1): tube(s, curve([(a * 1.25, y0 - 1.28, -2.5), (a * 1.25, y0 - 1.5, -2.1), (a * 1.25, y0 - 1.52, -1.5), (a * 1.25, y0 - 1.52, 1.7)], 14), .055, 8, tint=STEEL, caps=True); [tube(s, curve([(a * .7, y0 - .85, z), (a * 1.1, y0 - 1.15, z), (a * 1.25, y0 - 1.5, z)], 6), .045, 8, tint=STEEL) for z in (-1.2, .9)]
    R = B("chopper.rotor@plain"); [bx(R, (.30, .035, 5.3), RY(a) @ T(0, 0, 2.75), DARK, .012, (1, 0, 6)) for a in (0, 90, 180, 270)]; [bx(R, (.31, .037, .35), RY(a) @ T(0, 0, 5.2), YEL, .012) for a in (0, 90, 180, 270)]; lathe(R, [(.28, -.1), (.28, .1), (0, .14)], 14, tint=STEEL); t_ = B("chopper.tail@plain"); [bx(t_, (.03, .95, .11), RX(a) @ T(0, .5, 0), DARK, .01) for a in (0, 180)]

def ring(B):
    q = Z["ring"]; R, t = q["r"], q["tube"]; b = B("ring.tube@paint"); n = 8
    for k in range(n): a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n; tube(b, [(R * math.cos(a), 0, R * math.sin(a)) for a in np.linspace(a0, a1, 9)], t, 18, tint=ORANGE if k % 2 else WHITEP)
    s = B("ring.rope@plain")
    for k in range(n): a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n; tube(s, [((R + t * (1.0 + .16 * math.sin(math.pi * u))) * math.cos(a0 + (a1 - a0) * u), .1 - .14 * math.sin(math.pi * u), (R + t * (1.0 + .16 * math.sin(math.pi * u))) * math.sin(a0 + (a1 - a0) * u)) for u in np.linspace(0, 1, 9)], .035, 6, tint=(.60, .50, .30, 0)); lathe(s, [(t + .012, -.13), (t + .012, .13)], 18, RY(-math.degrees(a0)) @ T(R, 0, 0) @ RX(90), tint=DARK)

def tank(B):
    q = Z["tank"]; r, h = q["r"], q["h"]; b, s = B("tank.wall@paint"), B("tank.hoops@plain"); n = 56; C = (.10, .30, .33, 0); ys = np.linspace(0, h, 9)
    for i in range(8): lathe(b, [(r + .12, ys[i]), (r + .12, ys[i + 1])], n, tint=shade(C, 1 - .06 * (i % 2))); lathe(s, [(r + .12, ys[i] - .07), (r + .19, ys[i] - .05), (r + .19, ys[i] + .05), (r + .12, ys[i] + .07)], n, tint=STEEL)
    lathe(b, [(r - .06, 6.0), (r - .06, h)][::-1], n, tint=(.16, .34, .36, 0)); lathe(s, [(r - .1, h - .06), (r - .1, h + .06), (r + .24, h + .06), (r + .24, h - .12)][::-1], n, tint=YEL)
    for k in range(28): a = 2 * math.pi * k / 28; M = RY(-math.degrees(a)); rod(s, (M @ np.array([r + .15, .1, 0, 1]))[:3], (M @ np.array([r + .15, h - .1, 0, 1]))[:3], .03, STEEL, 4)
    for e in (-.28, .28): M = RY(-40); rod(s, (M @ np.array([r + .55, 0, e, 1]))[:3], (M @ np.array([r + .55, h + 1.0, e, 1]))[:3], .04, YEL, 6)
    for y in np.arange(.4, h + .2, .42): M = RY(-40); rod(s, (M @ np.array([r + .55, y, -.28, 1]))[:3], (M @ np.array([r + .55, y, .28, 1]))[:3], .025, YEL, 5)
    bx(b, (2 * 2.2, .9, .03), T(0, h * .62, r + .15), WHITEP, .01) if 0 else None; tube(s, curve([(-r - 2.2, .3, 0), (-r - .9, .3, 0), (-r - .5, .8, 0), (-r - .5, h - 1, 0), (-r - .2, h + .3, 0), (-r + .7, h + .25, 0), (-r + .8, h - .1, 0)], 24), .16, 10, tint=STEEL, caps=True)

def hoop(B):
    q = Z["hoop"]; r, t, gap, bd, low, H = q["r"], q["tube"], q["gap"], q["board"], q["low"], q["h"]; b, s, g = B("bighoop.rim@paint"), B("bighoop.post@paint"), B("bighoop.board@pane"); tube(b, circle(r, 0, 72), t, 14, tint=(.86, .17, .015, 0)); z = -r - gap
    for a in np.linspace(0, 2 * math.pi, 25)[:-1]: tube(b, curve([(r * math.cos(a), -t * .7, r * math.sin(a)), ((r - .05) * math.cos(a), -t - .22, (r - .05) * math.sin(a)), ((r - .18) * math.cos(a), -t - .1, (r - .18) * math.sin(a))], 6), .035, 5, tint=(.86, .17, .015, 0))
    W, Hh = 2 * bd[0], 2 * bd[1]; W, Hh = 2 * bd[0], 2 * bd[1]; y = bd[1] - low; bx(g, (W - .3, Hh - .3, .08), T(0, y, z), (.5, .5, .5, 0), .01, (6, 4, 0)); F_ = B("bighoop.lines@paint")
    for e in (-1, 1): bx(s, (.34, Hh, .36), T(e * (W / 2 - .17), y, z), WHITEP, .06, (0, 6, 0)); bx(s, (W, .34, .36), T(0, y + e * (Hh / 2 - .17), z), WHITEP, .06, (8, 0, 0)); bx(s, (W + .1, .26, .42), T(0, y + e * (Hh / 2 - .0), z), (.86, .17, .015, 0), .08, (8, 0, 0)) if e < 0 else None
    sq = (5.6, 3.9); cy = .55 + sq[1] / 2
    for e in (-1, 1): bx(F_, (.30, sq[1] + .3, .05), T(e * sq[0] / 2, cy, z + .09), WHITEP, .01, (0, 3, 0)); bx(F_, (sq[0], .30, .05), T(0, cy + e * sq[1] / 2, z + .09), WHITEP, .01, (4, 0, 0)); bx(F_, (.22, Hh - 1.2, .05), T(e * (W / 2 - .62), y, z + .09), (.86, .17, .015, 0), .01, (0, 5, 0)); bx(F_, (W - 1.24, .22, .05), T(0, y + e * (Hh / 2 - .62), z + .09), (.86, .17, .015, 0), .01, (6, 0, 0))
    bx(b, (1.5, .5, gap * 1.0), T(0, -.32, -r - gap / 2), (.86, .17, .015, 0), .08, (2, 0, 2)); [rod(b, (e * .6, -.5, z + .1), (e * .25, -.3, -r), .09, (.86, .17, .015, 0), 8) for e in (-1, 1)]
    zp = z - 1.6; rod(s, (0, -H, zp), (0, y + 3, zp), .42, STEEL, 20); [rod(s, (0, yy, zp), (x, yy2, z - .15), .16, STEEL, 10) for yy, x, yy2 in ((y + 2.6, -5.5, y + 4), (y + 2.6, 5.5, y + 4), (-1.2, -5.5, .2), (-1.2, 5.5, .2), (y, -4, y), (y, 4, y))]
    for e in (-1, 1): rod(s, (e * 5.5, .2, z - .15), (e * 5.5, y + 4, z - .15), .13, STEEL, 8); rod(s, (e * 3.0, -H, zp - 2.4), (0, -6, zp), .2, STEEL, 10)
    lathe(s, [(.44, -H + 3.4), (.9, -H + 3.3), (.9, -H + .1), (1.0, -H)], 24, T(0, 0, zp), tint=(.02, .05, .16, 0)); lathe(s, [(.9, 0), (1.3, .1), (1.3, .35), (.5, .5)], 24, T(0, -H, zp), tint=STEEL); L_ = B("bighoop.lamps@glow"); [lathe(L_, [(0, -.18), (.18, -.1), (.18, .1), (0, .18)], 14, T(e * W / 2, y + Hh / 2 + .2, z), tint=(1, .12, .04, 0)) for e in (-1, 1)]

ALL = (boat, truck, polo, gallery, cushion, gondola, anchor, chopper, ring, tank, hoop)
def build():
    TB = {}
    for f in ALL: f(lambda n: TB.setdefault(n, Bag(n)))
    return TB
if __name__ == "__main__":
    import bpy
    from shade_toys import shade as bake_ao
    bake_ao(build(), bpy.context.scene, float(sys.argv[3]) if len(sys.argv) > 3 else 1.0, f"{sys.argv[2]}/out/dam_toys_raw.glb")
