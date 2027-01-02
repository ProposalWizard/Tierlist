"""Stadium, the things you aim at and the things that move.

   python stadium_toys.py PACKS WORK [quality]     soft shading for each, writes WORK/out/stadium_toys_raw.glb

Sizes come from lib/toss/toys/stadium.json, the file the ball bounces off.
"""
import sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE))
import numpy as np
from kit import *
Z = json.load(open(f"{ROOT}/lib/toss/toys/stadium.json")); G = json.load(open(f"{ROOT}/lib/toss/sets/stadium.json"))
STEEL, DARK, NAVY, WHITEP, GOLD, RED, BLUE, YEL, RUB = (.42, .44, .47, 0), (.045, .048, .055, 0), (.020, .045, .13, 0), (.70, .70, .68, 0), (.66, .38, .04, 0), (.55, .03, .02, 0), (.03, .16, .46, 0), (.72, .42, .02, 0), (.03, .03, .032, 0)
def rod(b, a, c, r=.02, tint=STEEL, n=8): tube(b, [a, c], r, n, tint=tint, caps=True)
def bx(b, size, M, tint, bevel=.01, cuts=(0, 0, 0), skip=""): box(b, size, M, bevel, cuts, tint=tint, skip=skip)
def ring(b, M, R, r, tint, n=24, m=8): tube(b, [(M @ np.array([R * math.cos(a), R * math.sin(a), 0, 1]))[:3] for a in np.linspace(0, 2 * math.pi, n + 1)], r, m, tint=tint)

def goal(B):
    q = G["goal"]; x, h, r, deep, top = q["w"] / 2, q["h"], q["r"], q["deep"], q["top"]; b = B("bignet.posts@paint"); s = B("bignet.back@plain")
    for e in (-1, 1): rod(b, (e * x, 0, 0), (e * x, h, 0), r, WHITEP, 16); rod(s, (e * (x + .9), 0, -deep - .5), (e * (x + .9), h + .25, -deep - .5), .04, DARK, 8); rod(s, (e * (x + .9), h + .2, -deep - .5), (e * x, h - .02, -top), .006, WHITEP, 4); rod(s, (e * x, h, 0), (e * (x + .05), h, -top), .02, WHITEP, 6); rod(s, (e * (x + .04), .03, 0), (e * (x + .04), .03, -deep), .022, WHITEP, 6)
    tube(b, [(a, h, 0) for a in np.linspace(-x - r, x + r, 24)], r, 16, tint=WHITEP, caps=True); rod(s, (-x, .03, -deep), (x, .03, -deep), .022, WHITEP, 6)
def dummy(B): # the yellow man of a free kick wall, on a spring
    r, h = Z["dummy"]["r"], Z["dummy"]["h"]; b, s = B("dummy.man@paint"), B("dummy.foot@plain"); C = YEL
    def ov(y, w, d): return [(w * math.cos(a), y, d * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 19)[:-1]][::-1]
    loft(b, [ov(.16, .12, .05), ov(.20, .15, .06), ov(.55, .165, .065), ov(.95, .18, .07), ov(1.20, .225, .075), ov(1.40, .245, .078), ov(1.48, .225, .072), ov(1.53, .13, .06), ov(1.56, .075, .05)], tint=C, cap=(True, True)); loft(b, [ov(1.55, .06, .045), ov(1.60, .095, .07), ov(1.68, .115, .085), ov(1.77, .105, .08), ov(1.83, .07, .055), ov(1.86, .01, .01)], tint=C)
    for y, w in ((1.30, .232), (.72, .172)): loft(b, [ov(y - .035, w + .002, .079), ov(y + .035, w + .004, .080)], tint=DARK)
    bx(s, (.10, .08, .05), T(0, 1.0, .08), DARK, .01); tube(s, [(.045 * math.cos(a), .03 + .13 * a / 25, .045 * math.sin(a)) for a in np.linspace(0, 25, 70)], .012, 6, tint=STEEL); lathe(s, [(.20, 0), (.20, .03), (.17, .05), (0, .055)], 22, tint=RUB)
def bins(B): # a tall kit bin with hooks over the bar
    q = Z["topbin"]; w, d, h = q["w"], q["d"], q["h"]; b, i, s = B("topbin.body@paint"), B("topbin.lining@cloth"), B("topbin.hooks@plain"); t = .05
    for a, c, L, yaw in ((0, d - t / 2, 2 * w, 0), (0, -d + t / 2, 2 * w, 180), (w - t / 2, 0, 2 * d, 90), (-w + t / 2, 0, 2 * d, -90)): M = T(a, 0, c) @ RY(yaw); bx(b, (L, h - .05, t), M @ T(0, h / 2 - .025, 0), GOLD, .02, (6, 5, 0)); bx(b, (L + .05, .07, .10), M @ T(0, h - .035, 0), WHITEP, .03, (6, 0, 0)); bx(i, (L - .08, h - .14, .012), M @ T(0, h / 2, -t / 2 - .008), (.10, .10, .11, 0), .004, (4, 4, 0)); [bx(b, (.05, h - .15, .03), M @ T(k * L * .34, h / 2 - .02, t / 2 + .01), shade(GOLD, .8), .01, (0, 4, 0)) for k in (-1, 0, 1)]
    bx(b, (2 * w, .05, 2 * d), T(0, .03, 0), GOLD, .02, (4, 0, 4)); bx(i, (2 * w - .12, .012, 2 * d - .12), T(0, .062, 0), (.10, .10, .11, 0), .004, (4, 0, 4)); bar = h - q["lift"]
    for x in (-w * .62, w * .62): tube(s, curve([(x, bar - .14, -d - .02), (x, bar + .02, -d - .02), (x, bar + .085, -d - .12), (x, bar + .02, -d - .205), (x, bar - .06, -d - .20)], 16), .02, 8, tint=STEEL, caps=True)
    star = [(math.sin(k * math.pi / 5) * (.23 if k % 2 == 0 else .10), math.cos(k * math.pi / 5) * (.23 if k % 2 == 0 else .10)) for k in range(10)]; P = np.array([(0, .5, d + .018)] + [(x, .5 + y, d + .018) for x, y in star]); b.add(P, np.tile([0, 0, 1], (11, 1)), P[:, :2], [(0, (k + 1) % 10 + 1, k + 1) for k in range(10)], WHITEP)
def trolley(B):
    q = Z["cage"]["trolley"]; w, d, h, fl = q["w"], q["d"], q["h"], q["floor"]; b, s = B("trolley.cage@paint"), B("trolley.deck@plain"); C = WHITEP
    for y in (fl, (fl + h) / 2, h): [rod(b, (-w, y, e * d), (w, y, e * d), .022 if y == h else .014, C if y < h else RED, 8) for e in (-1, 1)]; [rod(b, (e * w, y, -d), (e * w, y, d), .022 if y == h else .014, C if y < h else RED, 8) for e in (-1, 1)]
    for i in range(13): a = -1 + 2 * i / 12; [rod(b, (a * w, fl, e * d), (a * w, h, e * d), .007, C, 5) for e in (-1, 1)]; [rod(b, (e * w, fl, a * d), (e * w, h, a * d), .007, C, 5) for e in (-1, 1)]
    for a in (-1, 1): [rod(b, (a * w, .16, c * d), (a * w, h, c * d), .024, C, 10) for c in (-1, 1)]; [lathe(s, [(0, -.03), (.085, -.03), (.095, 0), (.085, .03), (0, .03)], 18, T(a * (w - .04), .095, c * (d - .05)) @ RX(90), tint=RUB) for c in (-1, 1)]
    bx(s, (2 * w, .05, 2 * d), T(0, fl - .025, 0), NAVY, .01, (4, 0, 4)); rod(b, (-w, h - .12, d + .14), (w, h - .12, d + .14), .02, RED); [rod(b, (e * w, h - .12, d), (e * w, h - .12, d + .14), .02, RED) for e in (-1, 1)]
def basket(B): # fixed up in the very last rows, on its own legs
    q = Z["cage"]["deck"]; w, d, h, fl = q["w"], q["d"], q["h"], q["floor"]; b, i, s = B("basket.sides@paint"), B("basket.mat@cloth"), B("basket.legs@plain"); t = .07
    for a, c, L, yaw in ((0, d - t / 2, 2 * w, 0), (0, -d + t / 2, 2 * w, 180), (w - t / 2, 0, 2 * d, 90), (-w + t / 2, 0, 2 * d, -90)): M = T(a, 0, c) @ RY(yaw); bx(b, (L, h - .04, t), M @ T(0, h / 2 - .02, 0), RED, .02, (8, 3, 0)); bx(b, (L + .06, .10, .14), M @ T(0, h - .05, 0), WHITEP, .04, (8, 0, 0)); [bx(b, (.16, h - .14, .01), M @ T(-L / 2 + (k + .5) * L / 6, h / 2 - .05, t / 2 + .004), WHITEP, .002, (0, 3, 0)) for k in range(6)]
    bx(i, (2 * w - .12, .06, 2 * d - .12), T(0, fl - .03, 0), BLUE, .02, (8, 0, 8)); bx(s, (2 * w, .05, 2 * d), T(0, .025, 0), DARK, .01, (4, 0, 4))
    k = B("basket.skirt@paint"); bx(k, (2 * w, 1.5, .05), T(0, -.72, -d + .04), NAVY, .01, (8, 4, 0)); [bx(k, (2 * w + .06, .07, .08), T(0, y, -d + .03), GOLD, .02, (8, 0, 0)) for y in (-.02, -1.46)]; z = -d + .005
    for a_, b_, c_, e_ in ((-.42, -.34, .42, -.16), (-.42, -1.28, .42, -1.10)): bx(k, (c_ - a_, e_ - b_, .03), T(0, (b_ + e_) / 2, z), WHITEP, .01)
    bx(k, (1.12, .2, .03), T(0, -.72, z) @ RZ(-48), WHITEP, .01)
    for a in (-1, 1):
        for c in (-1, 1): dr = -1.55 if c < 0 else -.35; rod(s, (a * (w - .1), 0, c * (d - .1)), (a * (w - .1), dr - .9, c * (d - .1)), .05, STEEL)
        rod(s, (a * (w - .1), -.1, d - .1), (a * (w - .1), -1.9, -d + .1), .03, STEEL)
def bag_(B): # the big air mat
    q = Z["cage"]["bag"]; w, d, h, fl = q["w"], q["d"], q["h"], q["floor"]; b, i = B("airbag.sides@paint"), B("airbag.top@cloth"); R = (h - .02) / 6
    for k in range(3): # three fat rolls round the edge, the top one the lip
        y = R + k * 2 * R; r = R * 1.02; c = BLUE if k != 1 else WHITEP; o = .55; pts = [(x, y, z) for x, _, z in rounded(w - r + .0, d - r + .0, o, 6)]; pts = pts + [pts[0], pts[1]]; tube(b, pts, r, 14, tint=c)
    n = 9; e = 2 * (w - .2) / n
    for a in range(n): # the top in soft ribs
        x = -w + .2 + (a + .5) * e; P, N = [], []
        for k in range(9): t = -1 + k / 4; yy = fl - .05 + .05 * math.cos(t * math.pi / 2); nn = unit(np.array([.05 * math.pi / 2 * math.sin(t * math.pi / 2) / (e / 2), 1, 0])); P += [(x + t * e / 2, yy, z) for z in np.linspace(-d + .25, d - .25, 9)]; N += [nn] * 9
        Fc = []; [Fc.extend([(u * 9 + v, u * 9 + v + 1, (u + 1) * 9 + v + 1), (u * 9 + v, (u + 1) * 9 + v + 1, (u + 1) * 9 + v)]) for u in range(8) for v in range(8)]; i.add(P, N, np.array(P)[:, [0, 2]], Fc, shade(BLUE, 1.25) if a % 2 else (.60, .62, .64, 0))
    for a in (-1, 1): [bx(b, (.10, .5, .03), T(a * k, .55, e_ * (d + .03)), YEL, .01, (0, 3, 0)) for k in (1.2, 2.3) for e_ in (-1, 1)]
def dugout(B):
    q = Z["dugout"]; w, d, h, st = q["w"], q["d"], q["h"], q["seat"]; b, s, c, g = B("dugout.frame@paint"), B("dugout.base@plain"), B("dugout.seats@cloth"), B("dugout.pane@pane"); bx(s, (2 * w, .06, d + .1), T(0, .03, -d / 2), (.18, .18, .19, 0), .01, (10, 0, 3)); bx(b, (2 * w + .1, .55, .08), T(0, .30, -d), NAVY, .02, (10, 2, 0)); N = 8
    pr = [(-d, .5), (-d, 1.5), (-d + .12, 1.95), (-d + .45, 2.22), (-d + .95, h), (.12, h + .03)]
    for i in range(N + 1): x = -w + 2 * w * i / N; tube(b, curve([(x, y, z) for z, y in pr], 18), .035 if i in (0, N) else .022, 8, tint=WHITEP, caps=True)
    for z, y in (pr[0], pr[2], pr[-1]): rod(b, (-w, y, z), (w, y, z), .035, WHITEP, 8)
    bx(b, (2 * w + .2, .20, .06), T(0, h + .02, .13), NAVY, .02, (10, 0, 0)); cr = curve([(0, y, z) for z, y in pr], 14)
    for i in range(N):
        x0, x1 = -w + 2 * w * i / N, -w + 2 * w * (i + 1) / N; P = [(x, y, z) for x in (x0 + .02, x1 - .02) for _, y, z in cr]; m = len(cr); t = unit(np.gradient(cr, axis=0)); Nn = [(0, tz, -ty) for _ in range(2) for _, ty, tz in t]; g.add(P, Nn, np.zeros((len(P), 2)), [f for k in range(m - 1) for f in ((k, k + 1, m + k + 1), (k, m + k + 1, m + k))], (.55, .65, .75, 0))
    for e in (-1, 1): P = [(e * w, .5, -d), (e * w, .5, .0), (e * w, h - .1, .0), (e * w, h - .1, -d + .5), (e * w, 1.5, -d)]; g.add(P, np.tile([e, 0, 0], (5, 1)), np.zeros((5, 2)), [(0, 1, 2), (0, 2, 3), (0, 3, 4)], (.55, .65, .75, 0)); rod(b, (e * w, 0, 0), (e * w, h, 0), .035, WHITEP); bx(b, (.06, .5, d), T(e * w, .28, -d / 2), NAVY, .02, (0, 1, 4))
    for i in range(10): x = -w + .42 + i * (2 * w - .84) / 9; M = T(x, 0, -d + .42); bx(c, (.60, .13, .56), M @ T(0, st - .065, .03), RED, .05, (4, 2, 4)); bx(c, (.60, .82, .13), M @ T(0, st + .38, -.26) @ RX(-8), RED, .05, (4, 5, 2)); bx(c, (.44, .22, .15), M @ T(0, st + .74, -.30) @ RX(-8), (.60, .60, .58, 0), .05, (3, 2, 1)); bx(s, (.10, st - .12, .3), M @ T(0, (st - .12) / 2, 0), DARK, .02)
def drum(B):
    r, h = Z["drum"]["r"], Z["drum"]["h"]; b, s, k, p = B("drum.shell@paint"), B("drum.skin@cloth"), B("drum.hoops@plain"), B("drum.stand@plain"); n = 56
    lathe(b, [(r - .02, .05), (r + .01, .07), (r + .01, h - .07), (r - .02, h - .05)], n, tint=RED); [lathe(k, [(r + .01, y - .09), (r + .07, y - .08), (r + .07, y + .08), (r + .03, y + .10), (r - .02, y + .09)], n, tint=GOLD) for y in (.10, h - .09)]
    # rings of a skin, so it can move when it is hit
    Rr = np.linspace(0, r - .01, 12); P, C = [(0, h, 0)], [(.66, .62, .53, 0)]; Fc = []
    for i, q in enumerate(Rr[1:]):
        for a in range(n): t = 2 * math.pi * a / n; P.append((q * math.cos(t), h, q * math.sin(t))); C.append((.66, .62, .53, 0) if q > r * .33 else (.52, .46, .36, 0))
    for a in range(n): Fc.append((0, 1 + (a + 1) % n, 1 + a))
    for i in range(10):
        for a in range(n): u, v = 1 + i * n + a, 1 + i * n + (a + 1) % n; Fc += [(u, v, v + n), (u, v + n, u + n)]
    s.add(P, np.tile([0, 1, 0], (len(P), 1)), np.array(P)[:, [0, 2]], Fc, np.array(C))
    for a in range(14): t = 2 * math.pi * a / 14; c, q = math.cos(t), math.sin(t); t2 = t + math.pi / 14; rod(k, ((r + .05) * c, h - .15, (r + .05) * q), ((r + .05) * math.cos(t2), .16, (r + .05) * math.sin(t2)), .016, WHITEP, 6); rod(k, ((r + .05) * math.cos(t2), .16, (r + .05) * math.sin(t2)), ((r + .05) * math.cos(t + math.pi / 7), h - .15, (r + .05) * math.sin(t + math.pi / 7)), .016, WHITEP, 6)
    for a in range(4): # flags of two colours round it
        pass
    bx(p, (2 * r + .7, .12, 2 * r + .7), T(0, -.07, 0), (.20, .13, .07, 0), .02, (8, 0, 8)); [rod(p, (a * (r + .1), -.1, c * (r + .1)), (a * (r + .1), -2.6 if c > 0 else -1.0, c * (r + .1)), .06, DARK) for a in (-1, 1) for c in (-1, 1)]; [rod(p, (a * (r + .1), -.15, -r - .1), (a * (r + .1), -2.4, r + .1), .035, DARK) for a in (-1, 1)]; bx(p, (2 * r + .6, .9, .05), T(0, -.6, r + .32), NAVY, .01, (8, 2, 0))
def spider(B):
    q = Z["spider"]; w, d, h, fl, eye = q["w"], q["d"], q["h"], q["floor"], q["eye"]; b, i, s = B("spider.tray@paint"), B("spider.mat@cloth"), B("spider.rig@plain"); t = .05
    for a, c, L, yaw in ((0, d - t / 2, 2 * w, 0), (0, -d + t / 2, 2 * w, 180), (w - t / 2, 0, 2 * d, 90), (-w + t / 2, 0, 2 * d, -90)): M = T(a, 0, c) @ RY(yaw); bx(b, (L, h - .04, t), M @ T(0, h / 2 - .02, 0), NAVY, .02, (6, 3, 0)); bx(b, (L + .05, .08, .11), M @ T(0, h - .04, 0), YEL, .03, (6, 0, 0)); [bx(b, (.10, .084, .114), M @ T(-L / 2 + (k + .5) * L / 9, h - .04, 0), DARK, .03) for k in range(0, 9, 2)]
    bx(i, (2 * w - .1, .05, 2 * d - .1), T(0, fl - .025, 0), (.12, .13, .15, 0), .02, (6, 0, 6)); bx(s, (2 * w, .04, 2 * d), T(0, .02, 0), DARK, .01, (4, 0, 4))
    for a in (-1, 1): [rod(s, (a * (w - .05), h, c * (d - .05)), (0, eye, 0), .014, STEEL) for c in (-1, 1)]
    # the camera under it: a cradle, a body, a big lens looking down the pitch
    bx(s, (.5, .10, .5), T(0, -.05, 0), DARK, .03); [bx(s, (.05, .46, .12), T(a * .25, -.28, 0), STEEL, .02) for a in (-1, 1)]; M = T(0, -.36, 0) @ RX(14); bx(s, (.34, .28, .56), M, DARK, .05, (2, 2, 3)); lathe(s, [(.0, 0), (.11, 0), (.12, .05), (.12, .22), (.145, .24), (.145, .33), (.12, .34), (.11, .27), (0, .25)], 26, M @ T(0, 0, -.26) @ RX(-90), tint=RUB); lathe(B("spider.lamp@lit"), [(.03, 0), (.025, .02), (0, .025)], 12, M @ T(.12, .14, .1), tint=(1, .04, .03, 0)); lathe(s, [(.10, -.05), (.10, .05), (0, .07)], 16, T(0, eye, 0), tint=YEL)
def spot(B): # the great round cover: a ball's pattern, with a white rim
    r, h = Z["spot"]["r"], Z["spot"]["h"]; b = B("spot.cover@cloth"); n, m = 110, 30; P, C, Fc = [(0, h, 0)], [(.03, .05, .15, 0)], []; GR, NV, WT = (.66, .38, .04, 0), (.020, .045, .15, 0), (.68, .68, .66, 0)
    def col(x, z):
        q = math.hypot(x, z) / r; a = (math.degrees(math.atan2(x, -z)) + 360) % 72 - 36
        if q > .955: return GR
        if q > .90: return WT
        k = .36 * math.cos(math.radians(36)) / math.cos(math.radians(abs(a) - 0) if abs(a) < 36 else .5) # a five-sided heart
        if q < k: return NV
        if q > .62 and abs(a) < 15 - (0.9 - q) * 26: return NV
        if abs(a) < 1.6 / max(q, .2) * .5 and q < .74: return NV
        return WT
    rr = [r * (i + 1) / m for i in range(m)]
    for i, q in enumerate(rr):
        for a in range(n): t = 2 * math.pi * a / n; x, z = q * math.cos(t), q * math.sin(t); P.append((x, h + .012 * math.sin(x * 2.3 + z) * math.sin(z * 1.9) * (1 if i < m - 1 else 0), z)); C.append(col(x, z))
    for a in range(n): Fc.append((0, 1 + (a + 1) % n, 1 + a))
    for i in range(m - 1):
        for a in range(n): u, v = 1 + i * n + a, 1 + i * n + (a + 1) % n; Fc += [(u, v, v + n), (u, v + n, u + n)]
    b.add(P, np.tile([0, 1, 0], (len(P), 1)), np.zeros((len(P), 2)), Fc, np.array(C)); lathe(B("spot.rim@paint"), [(r + .06, 0), (r + .05, h - .01), (r - .03, h + .02)], n, tint=GR)
ALL = (goal, dummy, bins, trolley, basket, bag_, dugout, drum, spider, spot)
def build():
    TB = {}
    for f in ALL: f(lambda n: TB.setdefault(n, Bag(n)))
    return TB
if __name__ == "__main__":
    import bpy
    from shade_toys import shade as bake_ao
    bake_ao(build(), bpy.context.scene, float(sys.argv[3]) if len(sys.argv) > 3 else 1.0, f"{sys.argv[2]}/out/stadium_toys_raw.glb")
