"""The Beach: high clear sun, white sand trodden into dimples, the sea across the top, painted huts along the front."""
import math
import numpy as np
import common as c
FILM = (.80, 1.08, (1.02, 1.0, .97)); BOUNCE = "#e8cf9a"; Q = 80
CO = ["#e8604a", "#2fa7b8", "#f2b632", "#f29ab0", "#5fae6a", "#f4efe2", "#3f6fc0"]
def light(k, P): k.sun(P["sun"], 5.2, "#fff0d0", 1.2); k.sky("#7fb4ee", "#e8f0ee", 1.35)
def parasol(k, x, y, h, col, a=0.0):
    k.tube(k.mat("pole", None, tint="#f4efe2", dirt=.2), x, y, 0, .08, .07, h, 8, tilt=(.05, .08)); A, B = k.mat("ps" + col, "cotton_jersey", 1, col, mix=.75), k.mat("pswhite", "cotton_jersey", 1, "#fbf4e4", mix=.7)
    for i in range(12):
        t, u = a + i * math.pi / 6, a + (i + 1) * math.pi / 6; R = 2.5; o = k._mesh("para", [(x, y, h + .2), (x + math.cos(t) * R * .6, y + math.sin(t) * R * .6, h - .15), (x + math.cos(u) * R * .6, y + math.sin(u) * R * .6, h - .15), (x + math.cos(t) * R, y + math.sin(t) * R, h - .75), (x + math.cos(u) * R, y + math.sin(u) * R, h - .75), (x + math.cos(t) * R, y + math.sin(t) * R, h - 1.05), (x + math.cos(u) * R, y + math.sin(u) * R, h - 1.05)], [(0, 1, 2), (1, 3, 4, 2), (3, 5, 6, 4)]); k._add(o, A if i % 2 else B)
    k.ball(A, x, y, h + .25, .12, n=7)
def hut(k, x, y, w, d, h, a, col, n=0):
    c_, s = math.cos(a), math.sin(a); at = lambda u, v: (x + u * c_ - v * s, y + u * s + v * c_); m = k.mat("hut" + col, "wood_planks_grey", 2, col, mix=.72, bump=.9); wh = k.mat("hutw", "wood_planks_grey", 1.6, "#fbf6ea", mix=.75); k.box(wh, x, y, 0, w + .5, d + .5, .35, a, .03); hh = h * .6
    for i in range(6): u = (i + .5) / 6 * w - w / 2; k.box(m if i % 2 else wh, *at(u, 0), .35, w / 6, d, hh, a, .015)
    o = k._mesh("gab", [(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (0, -d / 2, h * .34), (-w / 2, d / 2, 0), (w / 2, d / 2, 0), (0, d / 2, h * .34)], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1)]); o.location = (x, y, .35 + hh); o.rotation_euler = (0, 0, a); k._add(o, m)
    R = math.atan2(h * .34, w / 2)
    for e in (-1, 1): L = math.hypot(w / 2, h * .34) + .35; k.box(k.mat("hutroof" + col, "weathered_brown_planks", 2, col, mix=.55), *at(e * (w / 4 + .1), 0), .35 + hh + h * .17 - .02, L, d + .7, .1, a, .02, (0, e * R))
def build(k, P):
    R = k.rnd; j = 0
    for i, b in enumerate(P["blocks"]):
        w, x, y, r, d, a, h = b
        if w == "hutrow": hut(k, x, y, 5.6, 3.8, 4.8, 0, CO[i % 7]); k.box(k.mat("slat#a87848", "brown_planks_05", 1.4, "#c89a68"), x, y + 2.6, 0, 3, 1, .2)
        elif w == "bar":
            wd = k.mat("bam", "brown_planks_05", 1.2, "#d0a468", bump=1); k.box(k.mat("deckb", "wood_planks_grey", 2, "#e0c8a0"), x, y, 0, 11, 5.6, .25, 0, .03); [k.tube(wd, x + u, y + v, .25, .16, .14, 3.4, 8) for u in (-4.7, 0, 4.7) for v in (-2, 2)]; k.box(wd, x, y + 1.9, .25, 9.6, .7, 1.2, 0, .04); k.box(k.mat("btop", "fine_grained_wood", 1.2, "#e8b478"), x, y + 2, 1.45, 10, 1.1, .12, 0, .03); th = k.mat("thatch", "withered_grass", 1.1, "#e8c88a", bump=1.2)
            for z, q in ((3.5, 1), (4.15, .72), (4.75, .42)): k.tube(th, x, y, z, 7.2 * q, 5.4 * q, .9, 4, math.pi / 4, .05, smooth=False); k.THINGS[-1].scale = (1.05, .62, 1)
            for u, col in ((-3, CO[0]), (-1.5, CO[2]), (1, CO[1]), (2.6, CO[4])): k.tube(k.mat("gl" + col, None, tint=col, dirt=.05), x + u, y + 2.1, 1.57, .1, .14, .3, 8)
            for u in (-3.4, -1.2, 1.2, 3.4): k.tube(wd, x + u, y + 3.2, 0, .3, .26, .95, 10)
            c.string_lights(k, (x - 5, y + 2.4, 3.5), (x + 5, y + 2.4, 3.5), 9, .4, [CO[0], CO[5], CO[1], CO[2]])
        elif w == "boat":
            col = CO[0] if i % 2 else CO[1]; m = k.mat("boat" + col, "wood_planks_grey", 1.6, col, mix=.75, bump=.8); inn = k.mat("boatin", "brown_planks_05", 1.5, "#d0a878"); V, F = [], []; n = 9
            for z, q, ins in ((0, .55, 0), (1.25, 1, 0), (1.25, .88, 1), (.35, .5, 1)):
                for t in range(n): u = t / (n - 1) * 2 - 1; ww = max(.02, (1 - abs(u) ** 2.4)) * 1.5 * q; V += [(-ww, u * 3.5 * (.9 + .1 * q), z + .35 * u * u * (z > 1)), (ww, u * 3.5 * (.9 + .1 * q), z + .35 * u * u * (z > 1))]
            for L in range(3):
                for t in range(n - 1): p, q = L * 2 * n + t * 2, (L + 1) * 2 * n + t * 2; F += [(p, p + 2, q + 2, q), (p + 1, q + 1, q + 3, p + 3)]
            F += [(3 * 2 * n + t * 2, 3 * 2 * n + t * 2 + 1, 3 * 2 * n + t * 2 + 3, 3 * 2 * n + t * 2 + 2) for t in range(n - 1)]; o = k._mesh("boat", V, F); o.location = (x, y, -.1); o.rotation_euler = (0, .1, a); k._add(o, m); [k.box(inn, x - math.sin(a) * v, y + math.cos(a) * v, .75, 2.4, .5, .1, a, .02) for v in (-1.4, .2, 1.6)]; k.tube(inn, x, y, .95, .06, .06, 4.6, 6, a, 0, (0, 1.4))
        elif w == "guard":
            wd = k.mat("gwd", "wood_planks_grey", 1.6, "#fbf2de", mix=.7); rd = k.mat("grd", "wood_planks_grey", 1.6, "#e0402f", mix=.8); [k.box(wd, x + u * 1.4, y + v * 1.4, 0, .22, .22, 3.1, 0, .02, (v * .08, -u * .08)) for u in (-1, 1) for v in (-1, 1)]; k.box(wd, x, y, 2.6, 3, 3, .18, 0, .03); k.box(rd, x, y + .9, 2.8, 2, 1, .9, 0, .06); k.box(rd, x, y + 1.35, 3.6, 2, .15, .9, 0, .04); [k.box(wd, x, y - 1.7 - i * .0, .4 + i * .55, 1.5, .18, .12, 0, .02) for i in range(4)]; k.model("lifebuoy", x - 1.6, y - .6, 1.4, 0, 1.3, 400, tilt=(0, math.pi / 2)); k.tube(wd, x + 1.3, y + 1.3, 2.7, .06, .05, 3.2, 6); [k.box(rd if q else k.mat("yel", None, tint="#f6c93a", dirt=.1), x + 2.05, y + 1.3, 5 + .42 * q, 1.4, .04, .42, 0, 0) for q in (0, 1)]
        elif w == "parasol": parasol(k, x, y, 4.2, CO[(j * 2) % 5], a); j += 1
        elif w == "deck":
            wd = k.mat("slat#a87848", "brown_planks_05", 1.4, "#d8b080", bump=.8); cl = k.mat("dk" + CO[i % 5], "cotton_jersey", .8, CO[i % 5], mix=.75); cs, sn = math.cos(a), math.sin(a); k.box(cl, x, y - .2, .55, 1.4, 1.7, .06, a, .02, (-.12, 0)); k.box(cl, x - sn * 1.05, y + cs * 1.05, .95, 1.4, 1.5, .06, a, .02, (.85, 0)); [k.box(wd, x + u * cs, y + u * sn, .5, .1, 3, .1, a, .02) for u in (-.75, .75)]; [k.box(wd, x + u * cs - v * sn, y + u * sn + v * cs, 0, .1, .1, .55, a, .01) for u in (-.75, .75) for v in (-1, 1)]
        elif w == "castle":
            sd = k.mat("sandc", "damp_beach_sand", 1.2, "#f0d8a8", bump=1.2); k.lumpy(sd, x, y, r, r, .7, 0, k=.1); [k.tube(sd, x + math.cos(t) * r * .55, y + math.sin(t) * r * .55, .2, .52, .42, 1.05, 10, 0, .03) for t in (.8, 2.4, 3.9, 5.5)]; k.tube(sd, x, y, .4, .75, .6, 1.5, 12, 0, .03); k.tube(k.mat("stick", None, tint="#f4efe2"), x, y, 1.9, .03, .03, .9, 5); k.box(k.mat("fl" + CO[0], None, tint=CO[0]), x + .3, y, 2.4, .6, .03, .38, 0, 0); k.tube(k.mat("bk" + CO[1], None, tint=CO[1]), x + r + .5, y - .5, 0, .3, .4, .6, 10)
        elif w == "rocks": [k.model("boulder_01", x + u * r, y + v * r, -.3, R(0, 6), q * r * .62, 420) for u, v, q in ((0, 0, 1.15), (-.65, .2, .7), (.6, -.25, .75), (.15, .65, .6), (-.2, -.7, .5))]
        elif w == "windbreak":
            cs, sn = math.cos(a), math.sin(a); [k.box(k.mat("wb" + CO[q % 5], "cotton_jersey", 1, CO[q % 5], mix=.75), x + (q - 2.5) * .86 * cs, y + (q - 2.5) * .86 * sn, .15, .86, .05, 1.4, a, 0) for q in range(6)]; [k.tube(k.mat("pole2", "brown_planks_05", 1, "#d8b080"), x + u * 2.6 * cs, y + u * 2.6 * sn, 0, .06, .05, 1.8, 6) for u in (-1, -.33, .33, 1)]
    # the front: a wall, rails, more huts, palms and the road
    wall = k.mat("front", "concrete_pavement", 2.4, "#efe2c8"); k.box(wall, 0, -32.5, 0, 160, 1, 1.1, 0, .08); c.rails(k, [(-78, -33), (78, -33)], 2.5, "#f4f8f8", 3.2, 2)
    for i in range(20):
        x = -74 + i * 7.9
        if not any(abs(x - q[1]) < 5 and q[0] in ("hutrow", "bar") for q in P["blocks"]) and abs(x) > 9 and -58 < x < 58: pass
    for i, x in enumerate((-68, -62, 62, 68)): hut(k, x, -24, 5.2, 3.8, 4.8, 0, CO[(i * 3 + 1) % 7])
    bark = k.mat("palm", "bark_platanus", 1, "#e0c8a0", bump=1.2)
    for x, y, h in ((-52, -38, 8), (-30, -37.6, 9), (-14, -38, 8.5), (16, -37.8, 9), (38, -38, 8), (56, -37.6, 9), (-67, -14, 9), (68, -10, 9), (-69, 8, 8)):
        lean = R(-.12, .12); k.tube(bark, x, y, 0, .42, .24, h, 9, tilt=(0, lean)); tx = x + math.sin(lean) * h
        k.leaves("fir", [((tx, y, h * math.cos(lean)), (math.cos(t), math.sin(t), .55 - q * .5), R(3.8, 4.6), R(.85, 1.15)) for q in range(2) for t in [q * .35 + z * 6.283 / 9 for z in range(9)]], "#7fae3a")
    for x, y, col in ((-52, 2, 0), (-8, -18, 3), (26, -2, 1), (44, 3, 2), (-36, -12, 4), (10, -12, 6)): k.ball(k.mat("bb" + CO[col], None, tint=CO[col], dirt=.1), x, y, .42, .42, n=12)
    for i in range(46): x, y = R(-74, 74), R(23, 27) + abs(R(-1, 1)) * 0; None
def sea(g, P):
    """how far out to sea: below 0 on the sand"""
    return g._quick(lambda: g.Y - (15.5 + np.maximum(np.abs(g.X) - 48, 0) * .05 + 2.4 * np.sin(g.X * .085 + 1.2) + 1.1 * np.sin(g.X * .21)))
def paint(k, g, P):
    n1, n2, n3 = g.noise(12, 5, 1), g.noise(1.5, 4, 2), g.noise(32, 3, 3); g.lay(g.photo("coast_sand_01", 4.2, "#ffe6bc", relief=1.5)); g.mul(np.array([1.62, 1.6, 1.62], np.float32) * (.9 + .2 * n1)[..., None]); tread = np.clip((g.noise(.75, 2, 12) - .5) * 5, -1, 1); g.mul(1 + .10 * tread)
    s = sea(g, P) + (n1 - .5) * 2; damp = g.photo("damp_beach_sand", 3.6, "#d8b88c"); g.lay(damp, np.clip((s + 3.4) * .8, 0, 1)); g.marking(g.soft(np.abs(s + 3.2 + (n2 - .5) * .8) - .1, .12) * .6, "#8a7048", .45)
    d = np.clip(s / 11, 0, 1)[..., None]; water = np.array([.36, .62, .52], np.float32) * (1 - d) ** 2 + np.array([.035, .36, .42], np.float32) * (1 - (1 - d) ** 2); far = np.clip((s - 14) / 26, 0, 1)[..., None]; water = water * (1 - far) + np.array([.012, .12, .24], np.float32) * far; caust = np.clip(1 - np.abs(g.noise(1.9, 3, 30) - .5) * 9, 0, 1) * np.clip(1 - s / 14, 0, 1); water = water * (1 + .55 * caust[..., None]); m = np.clip(s * 1.6, 0, 1); g.lay((water, 0), m)
    for at, w, k_ in ((.15, .34, .95), (4.6, .3, .75), (9.6, .26, .6), (16, .22, .4)): q = s - at + (n2 - .5) * 1.1 + np.sin(g.X * .3 + at) * .5; lace = np.clip((g.noise(.55, 3, 33) - .36) * 6, 0, 1); g.lay("#fbfffc", g.soft(np.abs(q) - w, .22) * k_ + g.soft(np.abs(q - 1) - 1, .6) * lace * .5 * k_)
    g.shine = np.clip(s * .8, 0, 1) * .75; g.grain = 1 - m
    g.lay(g.photo("concrete_pavement_02", 3, "#f4e6cc"), g.soft(g.Y + 33, .1)); g.lay(g.photo("asphalt_02", 4, "#a9a6a4"), g.soft(g.Y + 42, .1)); g.marking(g.soft(np.abs(g.Y + 49) - .1, .05) * (np.sin(g.X * 1.2) > 0), worn=.4)
    deck = g.photo("wood_planks_grey", 3, "#f0d8b4"); g.lay(deck, g.soft(np.abs(g.Y + 21.6) - .9, .05) * (np.abs(g.X) < 60)); g.mul(1 - .35 * np.clip(1 - np.abs(np.abs(g.Y + 21.6) - .9) * 3, 0, 1) * (np.abs(g.X) < 60))
    g.marking(g.soft(np.abs(g.rect(-2, -7, 20, 8.5)) - .16, .08) + g.soft(np.abs(g.circle(-2, -7, 3)) - .16, .08) + g.soft(np.abs(g.X + 2) - .16, .08) * (np.abs(g.Y + 7) < 8.5), "#9a7a48", .42)
    for x, y, w, d, a, col in ((-28, -12, 1.1, 2, .2, 0), (-11, -17.5, 1.1, 2, -.3, 1), (22, -12, 1.1, 2, .5, 2), (45, -9, 1.1, 2, -.2, 3), (-48, -9, 1.1, 2, .1, 6), (6, -17, 1.1, 2, .1, 4)): q = g.rect(x, y, w, d, a, .1); u = np.sin(((g.X - x) * -math.sin(a) + (g.Y - y) * math.cos(a)) * 6); g.mul(1 - .3 * g.soft(q - .15, .12)); g.lay(CO[col], g.soft(q, .03)); g.lay("#fbf4e4", g.soft(q, .03) * (u > .2))
    g.lay("#fff6e6", g.scatter(1400, .07, s < -1, 41)); g.lay("#c98a6a", g.scatter(500, .08, s < -1, 42)); g.lay("#4a5a34", g.scatter(420, .2, np.abs(s + 3) < 1.1, 43) * .8)
