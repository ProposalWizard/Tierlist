"""Rooftops, the things that move: the crane's tray and jib, a goods wagon, the air vent, the wind sock, the big red button.

   python rooftops_toys.py PACKS WORK [quality]     soft shading for each, writes WORK/out/rooftops_toys_raw.glb

Sizes come from lib/toss/toys/rooftops.json, the file the ball bounces off.
"""
import sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE))
import numpy as np
from kit import *
Z = json.load(open(f"{ROOT}/lib/toss/toys/rooftops.json")); G = json.load(open(f"{ROOT}/lib/toss/sets/rooftops.json"))
YEL, STEEL, DARK, RUST, RUBBER, GREEN, RED, WHITEP = (.60, .33, .015, 0), (.40, .41, .43, 0), (.05, .05, .055, 0), (.22, .10, .055, 0), (.028, .028, .03, 0), (.035, .10, .085, 0), (.55, .02, .015, 0), (.66, .66, .63, 0)
def rod(b, a, c, r=.02, tint=STEEL, n=8): tube(b, [a, c], r, n, tint=tint, caps=True)
def ring(b, M, R, r, tint, n=20, m=8): tube(b, [(M @ np.array([R * math.cos(a), R * math.sin(a), 0, 1]))[:3] for a in np.linspace(0, 2 * math.pi, n + 1)], r, m, tint=tint)
WOOD = (.62, .44, .28, .15)

def hook(B):
    q = Z["hook"]; w, d, h, fl, eye = q["w"], q["d"], q["h"], q["floor"], q["eye"]; b, s, y = B("hook.tray@wood"), B("hook.iron@plain"), B("hook.block@paint"); n = 7
    for i in range(n): x = -w + (i + .5) * 2 * w / n; box(b, (2 * d, .045, 2 * w / n - .008), T(x, fl - .022, 0) @ RY(90), .006, (6, 0, 0), 0, (2.2, 2.2), None, vary(WOOD, .16))
    for k in range(3):
        yy = fl + .055 + k * .115
        for sx in (-1, 1): box(b, (2 * d, .10, .035), T(sx * (w - .022), yy, 0) @ RY(90), .006, (6, 0, 0), 0, (2.2, 2.2), None, vary(WOOD, .16))
        for sz in (-1, 1): box(b, (2 * w, .10, .035), T(0, yy, sz * (d - .022)), .006, (6, 0, 0), 0, (2.2, 2.2), None, vary(WOOD, .16))
    for sx in (-1, 1):
        for sz in (-1, 1): box(s, (.07, h, .07), T(sx * (w - .012), h / 2, sz * (d - .012)), .01, (0, 2, 0), tint=YEL); ring(s, T(sx * (w - .04), h + .03, sz * (d - .04)), .035, .010, STEEL, 12, 6)
        box(s, (.09, .06, 2 * d), T(sx * w * .6, .02, 0), .01, tint=DARK); 
    for sx in (-1, 1):
        for sz in (-1, 1): # chains, link by link
            a, c = np.array([sx * (w - .04), h + .05, sz * (d - .04)]), np.array([0, eye - .05, 0]); L = np.linalg.norm(c - a); n = int(L / .075); u = unit(c - a); x = unit(np.cross(u, [0, 0, 1.0])); z = np.cross(x, u)
            for i in range(n): p = a + (c - a) * (i + .5) / n; e = x if i % 2 else z; tube(s, [p + u * .05 * math.cos(t) + e * .018 * math.sin(t) for t in np.linspace(0, 2 * math.pi, 9)], .0075, 4, tint=STEEL)
    ring(s, T(0, eye, 0), .055, .016, STEEL, 16, 8); tube(s, curve([(0, eye + .30, 0), (0, eye + .17, 0), (.075, eye + .10, 0), (.07, eye + .01, 0), (0, eye - .045, 0), (-.07, eye, 0), (-.075, eye + .05, 0)], 26), [.03] * 8 + list(np.linspace(.03, .012, 19)), 10, tint=RED, caps=True)
    box(y, (.36, .52, .20), T(0, eye + .56, 0), .05, (2, 3, 1), tint=YEL); [box(y, (.37, .06, .21), T(0, eye + .42 + k * .13, 0), .02, tint=DARK) for k in range(3)]; lathe(s, [(.0, -.12), (.15, -.12), (.16, -.09), (.16, .09), (.15, .12), (0, .12)], 22, T(0, eye + .72, 0) @ RX(90), tint=DARK)
def jib(B): # points along +x from the top of the mast; the short end behind carries the weights
    b = B("jib.arm@plain"); L = G["crane"]["jib"]; n = 26; P = lambda i, k: np.array([(-9 + (L + 9) * i / n), [0, 0, 1.15][k], [-.55, .55, 0][k]])
    for k in range(3): rod(b, P(0, k), P(n, k), .055, YEL, 5)
    for i in range(n):
        for k in range(3): rod(b, P(i, k), P(i + 1, (k + 1) % 3), .025, YEL, 4)
        rod(b, P(i, 0), P(i, 1), .025, YEL, 4)
    rod(b, (0, 1, 0), (0, 5.2, 0), .10, YEL, 6); [rod(b, (0, 5.1, 0), (x, 1.15, 0), .028, DARK, 4) for x in (-8, 12, 26)]; box(b, (2.6, 1.7, 1.3), T(-7.3, -.6, 0), .04, tint=(.30, .29, .28, 0)); box(B("jib.cab@paint"), (1.3, 1.6, 1.2), T(.4, -.95, 1.25), .08, (2, 2, 2), tint=YEL); box(B("jib.lamp@glow"), (1.0, .7, .04), T(.4, -.7, 1.87), .01, tint=(1, .7, .4, 0)); lathe(B("jib.beacon@glow"), [(.12, 0), (.12, .12), (0, .2)], 10, T(0, 5.2, 0), tint=(1, .05, .03, 0)); lathe(B("jib.beacon@glow"), [(.12, 0), (.12, .12), (0, .2)], 10, T(L - .1, 1.15, 0), tint=(1, .05, .03, 0))
    box(B("trolley.body@plain"), (.9, .22, .9), T(0, -.12, 0), .03, tint=DARK)
def wagon(B):
    q = Z["wagon"]; w, d, h, fl = q["w"], q["d"], q["h"], q["floor"]; b, s = B("wagon.body@paint"), B("wagon.under@plain"); C = (.16, .055, .035, 0)
    for sz in (-1, 1):
        box(b, (2 * w, h - .05, .05), T(0, (h + .05) / 2, sz * (d - .03)), .01, (12, 2, 0), tint=C); box(b, (2 * w + .06, .09, .12), T(0, h - .03, sz * (d - .03)), .02, (12, 0, 0), tint=shade(C, 1.2))
        for i in range(9): box(b, (.09, h - .1, .10), T(-w + .3 + i * (2 * w - .6) / 8, h / 2, sz * (d + .02)), .015, (0, 2, 0), tint=C)
    for sx in (-1, 1): box(b, (.05, h - .05, 2 * d), T(sx * (w - .03), (h + .05) / 2, 0), .01, (0, 2, 4), tint=C); box(b, (.12, .09, 2 * d + .06), T(sx * (w - .03), h - .03, 0), .02, (0, 0, 4), tint=shade(C, 1.2)); box(b, (.10, h - .1, .09), T(sx * (w + .02), h / 2, 0), .015, (0, 2, 0), tint=C)
    box(s, (2 * w, .16, 2 * d - .3), T(0, -.06, 0), .02, (8, 0, 2), tint=DARK); box(s, (q["gap"] - 2 * w, .10, .16), T(w + (q["gap"] - 2 * w) / 2, -.08, 0), .02, tint=DARK)
    for sx in (-1, 1):
        for o in (-.85, .85):
            for sz in (-1, 1): lathe(s, [(0, -.05), (.40, -.05), (.44, -.03), (.44, .02), (.40, .05), (.30, .02), (.12, .05), (0, .06)], 20, T(sx * (w - 1.6) + o, -.36, sz * .74) @ RX(90 * sz), tint=(.12, .10, .09, 0))
        for sz in (-1, 1): box(s, (2.3, .16, .12), T(sx * (w - 1.6), -.30, sz * (d - .42)), .03, tint=DARK)
    # straw, heaped a little
    f = B("wagon.straw@straw"); NX, NZ = 46, 16; X_, Z_ = np.linspace(-w + .06, w - .06, NX), np.linspace(-d + .06, d - .06, NZ); r = np.random.default_rng(3); J = r.uniform(-.025, .025, (NX, NZ)); Y = np.array([[fl + .03 + .05 * math.sin(x * 2.1) * math.cos(z * 2) + J[i, k] for k, z in enumerate(Z_)] for i, x in enumerate(X_)]); P = np.array([(x, Y[i, k], z) for i, x in enumerate(X_) for k, z in enumerate(Z_)]); gx, gz = np.gradient(Y, X_, Z_); N = unit(np.stack([-gx, np.ones_like(gx), -gz], -1)).reshape(-1, 3); F = []
    for i in range(NX - 1):
        for k in range(NZ - 1): a = i * NZ + k; F += [(a, a + 1, a + NZ + 1), (a, a + NZ + 1, a + NZ)]
    f.add(P, N, P[:, [0, 2]], F, np.array([vary((.52, .34, .11, 0), .25) for _ in P]))
    for i in range(420): # loose stalks
        x, z = r.uniform(-w + .15, w - .15), r.uniform(-d + .15, d - .15); a, t, l = r.uniform(0, 6.28), r.uniform(-.1, .5), r.uniform(.10, .24); c = np.array([x, fl + .06, z]); u = np.array([math.cos(a) * math.cos(t), math.sin(t), math.sin(a) * math.cos(t)]) * l; v = unit(np.cross(u, [0, 1, 0])) * .006; f.add([c - u - v, c - u + v, c + u + v, c + u - v], np.tile([0, 1, 0], (4, 1)), [(0, 0)] * 4, [(0, 1, 2), (0, 2, 3)], vary((.72, .50, .19, 0), .3))
def vent(B):
    q = Z["vent"]; w, h, r = q["w"], q["h"], q["r"]; b = B("vent.box@plain"); C = (.42, .43, .43, 0); box(b, (2 * w, h - .08, 2 * w), T(0, (h - .08) / 2, 0), .02, (3, 1, 3), tint=C, skip="-y"); [box(b, (2 * w + .08, .05, .06), T(0, h - .055, s * w), .012, (3, 0, 0), tint=C) for s in (-1, 1)]; [box(b, (.06, .05, 2 * w + .08), T(s * w, h - .055, 0), .012, (0, 0, 3), tint=C) for s in (-1, 1)]
    box(b, (2 * w - .06, .02, 2 * w - .06), T(0, h - .10, 0), .004, tint=(.012, .010, .010, 0)); [box(b, (2 * w - .04, .014, .05), T(0, h - .025, -w + .08 + i * (2 * w - .16) / 9) @ RX(35), .004, tint=STEEL) for i in range(10)]
    for sx in (-1, 1): [box(b, (.02, .03, .5), T(sx * (w + .008), .10 + i * .07, 0) @ RZ(sx * 30), .004, tint=shade(C, .7)) for i in range(3)]
def sock(B):
    p = B("sock.pole@plain"); rod(p, (0, 0, 0), (0, 2.5, 0), .028, WHITEP); lathe(p, [(.12, 0), (.12, .03), (.04, .06)], 14, tint=DARK); c = B("sock.cloth@canvas"); n = 24 # along +x from the pole, stripes
    ringed = [[(x, r_ * math.cos(a), r_ * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 15)[:-1]] for x, r_ in [(i * 1.25 / n, .17 - .09 * i / n) for i in range(n + 1)]]; loft(c, ringed, tints=[(.62, .06, .02, 0) if (i // 5) % 2 == 0 else (.68, .66, .62, 0) for i in range(n + 1)], crease=(5, 10, 15, 20)); ring(p, T(.0, 2.42, 0) @ RY(90), .17, .012, STEEL)
def button(B):
    r = G["switch"]["r"]; b = B("button.plate@paint"); box(b, (2 * r, 2 * r, .07), T(0, 0, .035), .02, (2, 2, 0), tint=(.62, .40, .02, 0)); s = B("button.trim@plain")
    for i in range(-3, 4): # warning stripes round the edge
        for e in (-1, 1): box(s, (.055, .12, .006), T(i * .12, e * (r - .065), .073) @ RZ(-35), .001, tint=(.015, .015, .015, 0)); box(s, (.12, .055, .006), T(e * (r - .065), i * .12, .073) @ RZ(35), .001, tint=(.015, .015, .015, 0))
    lathe(s, [(.24, 0), (.24, .05), (.22, .07), (.20, .06), (.19, .0)], 34, T(0, 0, .065) @ RX(90), tint=STEEL); [lathe(s, [(.022, 0), (.02, .012), (0, .016)], 8, T(sx * (r - .06) * .0 + sx * .335, sy * .335, .07) @ RX(90), tint=STEEL) for sx in (-1, 1) for sy in (-1, 1)]
    lathe(B("button.cap@lit"), [(.175, 0), (.175, .09), (.16, .125), (.10, .15), (0, .158)], 34, T(0, 0, .06) @ RX(90), tint=(1, .035, .02, 0), hard=60)
ALL = (hook, jib, wagon, vent, sock, button)
def build():
    TB = {}
    for f in ALL: f(lambda n: TB.setdefault(n, Bag(n)))
    return TB
if __name__ == "__main__":
    import bpy
    from shade_toys import shade as bake_ao
    bake_ao(build(), bpy.context.scene, float(sys.argv[3]) if len(sys.argv) > 3 else 1.0, f"{sys.argv[2]}/out/rooftops_toys_raw.glb")
