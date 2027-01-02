"""The Final: night, four banks of light, a striped pitch, the whole place full."""
import math
import numpy as np
import common as c
FILM = (1.0, 1.1, (.99, 1.0, 1.02)); BOUNCE = "#3f6a34"; Q = 80; SIZE = 2048
A, B = "#1f54d0", "#d8323a"
def light(k, P):
    k.sky("#16264a", "#2a3a5a", .7)
    for x, y in ((-50, -42), (50, -42), (-50, 44), (50, 44)): k.panel(x, y, 34, 9, 5, 30000, "#fff4de" if y > 0 else "#eaf2ff", (x * .1, y * .1, 0))
def body(k, m, x, y, z, a):
    """shoulders, chest and waist, rounded"""
    n = 6; cs, sn = math.cos(a), math.sin(a); V = [(x + u * cs - v * sn, y + u * sn + v * cs, z + h) for q, h in ((.41, 0), (.46, .74), (.34, 1.0), (.13, 1.1)) for i in range(n) for u, v in [(math.cos(i / n * 6.2832) * q, math.sin(i / n * 6.2832) * q * .66)]]; k._add(k._mesh("fan", V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)]), m, 0, True)
def fan(k, x, y, z, face, i):
    r = k.rnd; col = ["#1f54d0", "#f4f4f4", "#1f54d0", "#26304a", "#7fb0f0"][int(r(0, 5))] if x < 0 else ["#d8323a", "#f4f4f4", "#d8323a", "#33202a", "#f0a0a0"][int(r(0, 5))]; sk = ["#f0c4a0", "#c4875a", "#95603c", "#6a4128"][int(r(0, 4))]; m = k.mat("f" + col, "cotton_jersey", .8, col, mix=.7, bump=0, dirt=.15); s = k.mat("s" + sk, None, tint=sk, dirt=0); a = face + r(-.3, .3); body(k, m, x, y, z + .5, a); k.ball(s, x, y, z + 1.83, .29, .33, 6); k.tube(k.mat("h%d" % (i % 3), None, tint=["#231711", "#4d2f1c", "#8b6a48"][i % 3], dirt=0), x, y + .05, z + 1.9, .33, .17, .3, 6, a, 0)
    if r() < .34: cs, sn = math.cos(a), math.sin(a); [k.tube(m, x + e * .4 * cs, y + e * .4 * sn, z + 1.3, .12, .09, .8, 5, a, 0, (0, e * .35)) for e in (-1, 1) for q in (1,)]
    if r() < .13: k.box(k.mat("sc" + (A if x < 0 else B), "cotton_jersey", .6, A if x < 0 else B, mix=.7, bump=0), x, y, z + 2.45, 1.7, .08, .34, a, 0)
def bank(k, x0, y0, x1, y1, rows, out, n=0):
    """a stand along a line; `out`: unit way up and back"""
    L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); con = k.mat("step", "concrete_floor_worn_001", 3, "#a8acb8"); face = math.atan2(-out[1], -out[0]) + math.pi / 2; i = 0
    for r in range(rows):
        d = 1.1 + r * 1.75; z = .9 + r * .95; mx, my = (x0 + x1) / 2 + out[0] * d, (y0 + y1) / 2 + out[1] * d; k.box(con, mx, my, 0, L, 1.75, z, a, .03); cols = k.mat("seat" + (A if (x0 + x1) < 0 else B), None, tint=(A if (x0 + x1) < 0 else B), dirt=.25)
        for j in range(int(L / 1.15)):
            t = (j + .5) / int(L / 1.15); px, py = x0 + (x1 - x0) * t + out[0] * d, y0 + (y1 - y0) * t + out[1] * d
            if k.rnd() < .86: fan(k, px, py, z - .35, face, i)
            else: k.box(k.mat("seat" + (A if px < 0 else B), None, tint=A if px < 0 else B, dirt=.25), px, py, z, .8, .7, .5, a, 0)
            i += 1
def build(k, P):
    dk = k.mat("dk", None, tint="#1c2430", dirt=.3, rough=.5); wh = k.mat("whi", None, tint="#eef2f6", dirt=.15); W = [("#1f54d0", "#ffffff"), ("#f2b632", "#16203a"), ("#16a07a", "#ffffff"), ("#ffffff", "#1f54d0"), ("#d8323a", "#ffffff")]; i = 0
    for p, q, n in (((-44, 33), (44, 33), 10), ((-47, -30), (-47, 30), 7), ((47, -30), (47, 30), 7), ((-44, -33), (-5, -33), 4), ((5, -33), (44, -33), 4)):
        for j in range(n):
            t0, t1 = j / n, (j + 1) / n; x, y = p[0] + (q[0] - p[0]) * (t0 + t1) / 2, p[1] + (q[1] - p[1]) * (t0 + t1) / 2; L = math.hypot(q[0] - p[0], q[1] - p[1]) / n; a = math.atan2(q[1] - p[1], q[0] - p[0]); f, g_ = W[i % 5]; i += 1; k.box(dk, x, y, 0, L - .1, .3, 1.25, a, .03); nx, ny = (0, -1) if y > 30 else (0, 1) if y < -30 else (1, 0) if x < 0 else (-1, 0); k.box(k.mat("led" + f, None, tint=f, glow=(f, 1.1), dirt=0), x + nx * .18, y + ny * .18, .12, L - .3, .06, 1, a, .01); [k.box(k.mat("led" + g_, None, tint=g_, glow=(g_, 1.1), dirt=0), x + nx * .22 + math.cos(a) * (u - 1.5) * L * .2, y + ny * .22 + math.sin(a) * (u - 1.5) * L * .2, .35, [.5, 1.3, .5, .9][u], .04, .5, a, .01) for u in range(4)]
    bank(k, -45, 35, 0, 35, 7, (0, 1)); bank(k, 0, 35, 45, 35, 7, (0, 1)); bank(k, -49, 31, -49, -31, 5, (-1, 0)); bank(k, 49, -31, 49, 31, 5, (1, 0))
    for x0, x1 in ((-45, -4.5), (4.5, 45)): bank(k, x0, -36, x1, -36, 3, (0, -1))
    for b in P["blocks"]:
        w, x, y, r, d, a, h = b
        if w == "dugout": k.box(dk, x, y, 0, r * 2, d * 2, .3, 0, .05); k.box(k.mat("dgl", None, tint="#a8d0e8", dirt=.1, rough=.2), x, y - .95, .3, r * 2, .12, 2.1, 0, .03); k.box(k.mat("dgr" + (A if x < 0 else B), None, tint=A if x < 0 else B, dirt=.15), x, y - .25, 2.3, r * 2 + .3, 1.9, .16, 0, .05, (.12, 0)); [k.box(k.mat("sea", None, tint="#22304a", dirt=.1), x + u, y - .3, .3, .8, .7, .7, 0, .08) for u in (-3.4, -2.2, -1, .2, 1.4, 2.6, 3.6)]
        elif w == "cam": [k.rail(dk, [(x, y, 1.6), (x + math.cos(t) * .8, y + math.sin(t) * .8, 0)], .06) for t in (.5, 2.6, 4.7)]; k.box(dk, x, y, 1.6, .7, 1.3, .7, math.atan2(-y, -x) + 1.57, .06); k.tube(dk, x, y, 1.95, .24, .3, 1, 10, math.atan2(-y, -x), .02, (0, 1.57))
    for sx in (-1, 1):
        for sy in (-1, 1): k.tube(k.mat("fp", None, tint="#f4f4ec"), sx * 41.5, sy * 27.6, 0, .05, .04, 2.1, 6); k.box(k.mat("ff", None, tint="#f2b632"), sx * 41.5 + .4, sy * 27.6, 1.55, .75, .03, .5, 0, 0)
    k.box(k.mat("tun", None, tint="#0a0e16", dirt=0), 0, -33.5, 0, 7.4, 6, .1); [k.box(dk, u, -33.5, 0, .5, 6, 3.4, 0, .05) for u in (-3.9, 3.9)]; k.box(k.mat("tunr", None, tint="#2a62e0", dirt=.1), 0, -34.6, 3.3, 8.6, 3.6, .3, 0, .08)
def paint(k, g, P):
    n1, n2, n3 = g.noise(13, 5, 1), g.noise(2.6, 4, 2), g.noise(32, 3, 3); g.lay(g.photo("leafy_grass", 4, "#7fc46a", flat=.35)); g.lay(g.photo("grass_ground", 3.4, "#78bc66", .6, flat=.35), (n1 - .46) * 5); pit = np.maximum(np.abs(g.X) - 43.4, np.abs(g.Y) - 29.4)
    st = np.sin((g.X + 41.5) * math.pi / 6.92) > 0; cr = np.sin((g.Y + 27.6) * math.pi / 6.9) > 0; g.mul(np.where(st ^ cr, 1.16, .86).astype(np.float32)); g.mul(.84 + .3 * n1)
    L = np.zeros_like(g.X); add = lambda d, m=1: np.maximum(L, g.soft(np.abs(d) - .12, .04) * m); R = g.rect(0, 0, 41.5, 27.6); L = add(R); L = add(g.X, R < 0); L = add(g.circle(0, 0, 7.4)); L = np.maximum(L, g.soft(g.circle(0, 0, .3), .05))
    for s in (-1, 1): L = add(g.rect(s * 34.4, 0, 7.1, 15.5)); L = add(g.rect(s * 39, 0, 2.5, 7)); L = np.maximum(L, g.soft(g.circle(s * 33, 0, .26), .05)); L = add(g.circle(s * 33, 0, 7.4), (s * g.X < 27.3))
    for sx in (-1, 1):
        for sy in (-1, 1): L = add(g.circle(sx * 41.5, sy * 27.6, 1.3), R < 0)
    g.marking(L, "#fbfff8", .22)
    wear = np.maximum.reduce([1 - np.hypot((g.X - s * 39.5) / 3, g.Y / 5) for s in (-1, 1)] + [(1 - np.hypot(g.X / 5, g.Y / 5)) * .7]) + (n2 - .5) * .9; g.lay(g.photo("grass_ground", 3, "#b8a070"), wear * 1.6 - .5)
    g.lay(g.photo("rubberized_track", 3, "#5a6f9a"), g.soft(-(pit - 0), .05)); g.grain = (pit < 0) * 1.0
    d = np.abs(((g.X + g.Y) % 2.6) - 1.3); g.mul(1 - .18 * g.soft(d - .5, .05) * (pit > 0))
    for i, col in enumerate(("#f2b632", "#f8f8f8", A, B)): g.lay(col, g.scatter(3000, .085, pit < 3, 20 + i) * .95)
