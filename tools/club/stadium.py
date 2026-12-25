"""The ground, level 1 to 10. 12 x 12 squares = 24 units. The camera sits at +x +z, so the
tall stands are at -z and -x and the near ones stay low: you always see the pitch."""
import math
import numpy as np
from kit import Model, KIT1, KIT2
from things import CREAM, WHITE, TIMBER, DARK, BRICK, STONE, GREEN, STEEL, GOLD, TILE, goal, crate, cone
PW, PD = 15.4, 10.2; NIGHT = "#3d5166"
def pitch(m, a="#6fa03a", b="#5c8c2f", worn=0., x=0, z=0, stripes=12):
    with m.at(x, 0, z):
        m.box(0, 0, 0, PW + 1.8, .1, PD + 1.8, "lawn", b, .04, 1.4)
        for i in range(stripes): w = PW / stripes; m.flat(-PW / 2 + (i + .5) * w, .108, 0, w, PD, "lawn", a if i % 2 else b, 1.3, vary=.01)
        if worn: 
            for q in (-1, 1): m.poly([(q * (PW / 2 - 1.1) + math.cos(t) * 1.25, math.sin(t) * 2.1) for t in np.linspace(0, 6.283, 13)[:-1]], .10, .012, "soil", "#a3875a")
            m.poly([(math.cos(t) * 1.7 + .2 * math.sin(3 * t), math.sin(t) * 1.3) for t in np.linspace(0, 6.283, 15)[:-1]], .10, .012, "soil", "#a38a5c")
        L = lambda X, Z, w, d: m.flat(X, .122, Z, w, d, "paint", "#fbfbf2", 3, vary=0); t = .13
        for s in (-1, 1):
            L(0, s * PD / 2, PW + t, t); L(s * PW / 2, 0, t, PD); L(s * (PW / 2 - 2.5), 0, t, 6.0); L(s * (PW / 2 - 1.0), 0, t, 3.2)
            for q in (-1, 1): L(s * (PW / 2 - 1.25), q * 3.0, 2.5, t); L(s * (PW / 2 - .5), q * 1.6, 1.0, t); m.stick((s * PW / 2, .1, q * PD / 2), (s * PW / 2, 1.1, q * PD / 2), .03, col=WHITE); m.box(s * (PW / 2 - .2), .9, q * PD / 2, .4, .24, .03, "cloth", KIT1, .01, 9, vary=0)
            goal(m, s * PW / 2, 0, -90 * s, 2.5, 1.35, .8, r=.07); L(s * (PW / 2 - 1.75), 0, .22, .22)
        L(0, 0, t, PD); [m.flat(math.cos(a) * 1.7, .122, math.sin(a) * 1.7, t, .47, "paint", "#fbfbf2", 3, ry=-math.degrees(a), vary=0) for a in np.linspace(0, 6.283, 25)[:-1]]; L(0, 0, .26, .26)
def strip(m, x0, x1, y, z, h, col, mat="seats"):
    """a run of seat backs facing +z"""
    n = max(1, round((x1 - x0) / 2)); P, U, F = [], [], []
    for j in (0, 1):
        for i in range(n + 1): X = x0 + (x1 - x0) * i / n; P.append((X, y + h * j, z - .1 * j)); U.append((X / 3.6, .098 + .144 * j))
    for i in range(n): F += [(i, i + 1, i + n + 2), (i, i + n + 2, i + n + 1)]
    m.add(P, [(0, .25, 1)] * len(P), U, F, mat, col, 0, .25, 0)
def deck(m, w, rows, z0=0, y0=.5, tread=.62, rise=.4, seats=KIT1, alt=KIT2, step="#b9b2a4", aisles=3, sit=.2, bars=False):
    """Rows climbing away from the pitch, which is at +z. Returns the top (y, z)."""
    r = m.r
    for i in range(rows):
        z, y = z0 - i * tread, y0 + i * rise
        m.box(0, y - rise - (.0 if i else y0 - rise), z - tread / 2, w, rise if i else y0, tread, "stone", step, .02, 2, skip="-y-z")
        if seats:
            edges = [-w / 2 + .15] + [q for k in range(1, aisles) for q in (-w / 2 + w * k / aisles - .3, -w / 2 + w * k / aisles + .3)] + [w / 2 - .15]
            for a, b in zip(edges[::2], edges[1::2]): strip(m, a, b, y + .02, z - tread * .62, .4, alt if (i % 6 == 4) else seats); m.box((a + b) / 2, y + .13, z - tread * .42, b - a, .07, .26, "paint", alt if (i % 6 == 4) else seats, .02, 3, vary=0, skip="-y-z")
            for k in range(1, aisles): X = -w / 2 + w * k / aisles; m.box(X, y - rise * .5, z + .12, .5, rise * .5, .24, "stone", "#efe7c8", .01, 9, skip="-y")
        elif bars and i % 2 == 1:
            for k in range(int(w / 2.2)): X = -w / 2 + 1.3 + k * 2.2 + (i % 4 == 1) * .8; X < w / 2 - .9 and (m.stick((X - .7, y + .95, z - .3), (X + .7, y + .95, z - .3), .045, col=KIT2, n=5), [m.stick((X + q, y, z - .3), (X + q, y + .95, z - .3), .035, col=KIT2, n=4) for q in (-.6, .6)])
        n = int(w / .52)
        for k in range(n):
            X = -w / 2 + .4 + k * .52
            if r.random() < sit and all(abs(X - (-w / 2 + w * q / aisles)) > .45 for q in range(1, aisles)): p = m.M @ [X + r.uniform(-.06, .06), y, z - tread * .45, 1]; f = m.M @ [0, 0, 1, 0]; m.fans.append([*p[:3], math.degrees(math.atan2(f[0], f[2])), 1 if seats else 0])
    return y0 + rows * rise - rise, z0 - rows * tread
def lattice(m, x0, x1, y, z, h=.55, n=None, col=WHITE, ax="x"):
    n = n or max(2, round(abs(x1 - x0) / 1.1)); q = lambda t, up: (x0 + (x1 - x0) * t, y + up, z) if ax == "x" else (z, y + up, x0 + (x1 - x0) * t)
    m.stick(q(0, 0), q(1, 0), .05, col=col, n=5); m.stick(q(0, h), q(1, h), .05, col=col, n=5)
    for i in range(n): m.stick(q(i / n, 0), q((i + .5) / n, h), .032, col=col, n=4); m.stick(q((i + .5) / n, h), q((i + 1) / n, 0), .032, col=col, n=4)
def lights(m, x, z, h=9., face=0, n=3):
    m.box(x, 0, z, 1.0, .4, 1.0, "stone", "#aca28f", .05, 9)
    for a, b in ((-.3, -.3), (.3, -.3), (.3, .3), (-.3, .3)): m.stick((x + a, .3, z + b), (x + a * .5, h, z + b * .5), .07, col="#5b6c76", n=5)
    k = int(h / .95)
    for i in range(k):
        y0, y1 = .3 + (h - .3) * i / k, .3 + (h - .3) * (i + 1) / k; q0, q1 = .3 - .15 * i / k, .3 - .15 * (i + 1) / k; c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        for j in range(4): a, b = c[j], c[(j + 1) % 4]; m.stick((x + a[0] * q0, y0, z + a[1] * q0), (x + b[0] * q1, y1, z + b[1] * q1), .028, col="#5b6c76", n=3)
    with m.at(x, h, z, face):
        m.box(0, -.1, .12, 2.2, .52 * n + .1, .1, "paint", DARK, .03, 9)
        for j in range(n):
            for i in range(4): m.box(-.78 + i * .52, j * .52, .24, .42, .42, .16, "paint", "#fff3cf", .05, 9, glow=1)
    m.lamps.append([x, h + .6, z, 9])
def stand(m, w, rows, seats=KIT1, alt=KIT2, roof="tin", wall=("brick", BRICK), y0=.7, sit=.2, over=.75, rcol=KIT1, word=None, posts=True, glass=False, aisles=None, rise=.42, gable=True, clear=1.7, tread=.62, masts=False, stripe=None):
    """A whole stand, its front rail at z=0, looking at +z."""
    al = aisles or max(2, round(w / 4)); ty, tz = deck(m, w - .3, rows, -.25, y0, tread, rise, seats, alt, aisles=al, sit=sit); D = -tz + .55; H = ty + clear
    m.box(0, 0, -.1, w, y0 + .12, .2, "paint", KIT2, .03, 2, vary=0); m.rail([(-w / 2, -.1), (w / 2, -.1)], y0 + .7, WHITE, 1.6, 1, .025)
    m.box(0, 0, -D + .1, w, H if roof else ty + 1.0, .24, *wall, b=.04, cut=1.5)
    for s in (-1, 1):  # sides follow the rake
        k = 2.8; P = [(s * w / 2, 0, -.1), (s * w / 2, 0, -D), (s * w / 2, ty + .9, -D), (s * w / 2, y0 + .5, -.1)]; f = [(0, 1, 2), (0, 2, 3)]; f = [t[::-1] for t in f] if s < 0 else f
        for d in (1, -1): m.add([(p[0] - d * 0 + (.06 * d * s), p[1], p[2]) for p in P], [(s * d, 0, 0)] * 4, [(p[2] / k, p[1] / k) for p in P], f if d > 0 else [t[::-1] for t in f], *wall)
        m.stick((s * w / 2, y0 + .52, -.1), (s * w / 2, ty + .92, -D), .09, "stone", STONE, 6)
    if glass:
        with m.at(0, 0, -D, 180): m.box(0, 1.0, .04, w - 1.2, ty * .62, .12, "paint", "#2a4a5e", .02, 1.6, glow=.75, gloss=1); [m.box(-w / 2 + .6 + i * (w - 1.2) / max(1, round(w / 1.5)), .9, .1, .09, ty * .62 + .2, .1, "paint", WHITE, .02, 9) for i in range(round(w / 1.5) + 1)]
    else:
        with m.at(0, 0, -D, 180):
            for i in range(max(2, round(w / 2.6))): X = -w / 2 + (i + .5) * w / max(2, round(w / 2.6)); (m.box(X, 0, 0, 1.0, 1.7, .14, "paint", "#20262c", .03, 9, glow=.35), m.box(X, 1.7, .04, 1.2, .18, .2, "stone", STONE, .03, 9)) if i % 2 == 0 else m.window(X, 1.1, 1.0, .9, 0)
            H > 3.9 and [m.box(-w / 2 + (i + .5) * w / round(w / 1.6), 2.7, 0, .7, .7, .1, "paint", "#2a4252", .02, 9, glow=.7, gloss=1) for i in range(round(w / 1.6))]
    if roof:
        rd = D * over + .55; t = 7; fy = H + math.sin(math.radians(t)) * rd
        with m.at(0, H, -D - .15, rx=-t):
            m.box(0, 0, rd / 2, w + .5, .14, rd, roof, rcol, .04, 1.5, vary=0)
            n = max(3, round(w / 2.4)); stripe and [m.box(-w / 2 + (i + .5) * w / n, .1, rd / 2, .16, .14, rd, "paint", "#d8d2c4", .02, 2) for i in range(n)]; stripe and [m.box(-w / 2 + (i + .5) * w / n, .09, rd / 2, w / n - .3, .06, rd * .96, roof, stripe, .01, 2, vary=0) for i in range(1, n, 2)]; stripe and m.box(0, .06, rd - .3, w + .5, .14, .55, "paint", KIT1, .03, 2, vary=0)
        zf = -D - .15 + rd * math.cos(math.radians(t)); m.box(0, fy - .32, zf, w + .55, .5, .14, "paint", WHITE, .03, 2); lattice(m, -w / 2, w / 2, fy - .75, zf - .2, .5)
        if word: m.sign(word, 0, fy - .35, 5.4, 1.15, zf + .06, back=DARK, frame=GOLD)
        if masts:
            for i in range(masts): X = -w / 2 + (i + .5) * w / masts; top = fy + 2.6 + ty * .16; m.stick((X, H, -D + .2), (X, top, zf - rd * .45), .1, col=WHITE, n=6); [m.stick((X, top - .1, zf - rd * .45), (X + q, fy, zf), .03, "paint", WHITE, 4) for q in (-w / masts * .42, 0, w / masts * .42)]; m.stick((X, top - .1, zf - rd * .45), (X, H - .4, -D - .1), .03, col=WHITE, n=4); m.flagpole(X, zf - rd * .45, 1.3, KIT1, top, .9)
            for i in range(round(w / 1.1)): m.box(-w / 2 + (i + .5) * w / round(w / 1.1), fy - .62, zf + .12, .5, .22, .14, "paint", "#fff3cf", .02, 9, glow=1)
        if posts:
            n = max(2, round(w / 4)); zp = zf - .5; yf = y0 + max(0, -zp - .25) / tread * rise
            for i in range(n + 1): X = -w / 2 + .15 + i * (w - .3) / n; m.stick((X, max(0, yf - .5), zp), (X, fy - .3, zp), .065, col=WHITE, n=6)
        if gable: [m.stick((s * w / 2, H + .05, -D), (s * w / 2, fy - .3, zf), .06, col=WHITE) for s in (-1, 1)]
        for i in range(max(1, round(w / 6))): X = -w / 2 + (i + .5) * w / max(1, round(w / 6)); m.flagpole(X, -D + .1, 1.7, [KIT1, KIT2][i % 2] if rcol != KIT1 else [KIT2, "#fff8ea"][i % 2], H, 1.0)
        return D, fy
    return D, ty + 1
def dugout(m, x, z, ry=0):
    with m.at(x, 0, z, ry): m.box(0, 0, 0, 2.2, .1, 1.0, "stone", STONE, .03, 9); m.box(0, .1, -.45, 2.2, 1.2, .08, "paint", KIT1, .03, 1.5, vary=0); m.box(0, 1.25, 0, 2.3, .08, 1.1, "paint", KIT1, .03, 1.5, rx=8, vary=0); [m.box(s * 1.08, .1, 0, .06, 1.15, .95, "paint", "#bfe0ea", .02, 9, gloss=1) for s in (-1, 1)]; m.box(0, .1, -.15, 2.0, .35, .35, "plank", TIMBER, .03, 9)
def boards(m, x, z, w, ry=0, h=.55):
    with m.at(x, 0, z, ry):
        n = round(w / 1.9)
        for i in range(n): m.box(-w / 2 + (i + .5) * w / n, .08, 0, w / n - .05, h, .08, "paint", [KIT1, "#fff8ea", KIT2, GOLD][i % 4], .02, 9, vary=0)
def score(m, x, z, ry, h=2.6, k=1.):
    with m.at(x, 0, z, ry, k=k): [m.stick((s, 0, 0), (s, h, 0), .08, "plank", "#8f6540") for s in (-1.1, 1.1)]; m.box(0, h - .2, 0, 3.2, 1.7, .2, "plank", DARK, .04, 9); m.sign("HOME END", 0, h + .95, 2.7, .5, .1, back=None); m.sign("123", 0, h, 2.6, .85, .1, back="#11161b", ink="#ffd95a"); m.roof(0, h + 1.5, 0, 3.3, .4, .35, "plank", KIT1, .15, .07)
def slab(m, col="#c6baa3", mat="paving"): m.box(0, 0, 0, 23.7, .07, 23.7, mat, col, .05, 1.8)

def l1():
    m = Model(1); pitch(m, "#86a548", "#7b9b40", 1, 0, 0)
    P = [(-9.6, -7), (9.6, -7), (9.6, 7), (-9.6, 7), (-9.6, -7)]
    for a, b in zip(P, P[1:]):
        L = math.dist(a, b); n = round(L / 2.4); q = [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
        for u, v in zip(q, q[1:]): m.stick((u[0], 0, u[1]), (u[0], .95, u[1]), .06, "plank", TIMBER); mid = ((u[0] + v[0]) / 2, .62, (u[1] + v[1]) / 2); m.stick((u[0], .85, u[1]), mid, .03, "cloth", "#f3e9d2", 4); m.stick(mid, (v[0], .85, v[1]), .03, "cloth", "#f3e9d2", 4)
    m.bench(-2.5, -7.9, 0, 2.2); m.bench(1.2, -7.9, 0, 2.2)
    with m.at(6.6, 0, -9.0): m.box(0, 0, 0, 3.0, 2.0, 2.0, "plank", "#5f8f7c", .04, 1); m.roof(0, 2.0, 0, 3.0, 2.0, .8, "tin", "#a9b4b6", .25, .08, ends=("plank", "#5f8f7c")); m.door(-.6, z=1.0, w=.8, h=1.6, col=CREAM, glass=False); m.window(.7, .8, .9, .7, 1.0)
    with m.at(-8.5, 0, -9.2, 25): m.box(0, 0, 0, 1.3, .7, .9, "cloth", KIT1, .12, 9, vary=0); m.football(1.2, .3, .22); m.football(1.5, -.2, .22); m.football(1.0, .8, .22)
    crate(m, 9.2, -8.6); crate(m, 9.4, -9.4, .5, ry=30); cone(m, -5, 8.2); cone(m, -4.2, 8.4); cone(m, -3.4, 8.2)
    for x in (-7, -5.4, -.6, 3.4, 4.2): m.fans.append([x, .05, -7.6, 0, 0])
    for z in (-3, -1.6, 2.4): m.fans.append([-10.2, .05, z, 90, 0])
    m.flagpole(9.8, 7.4, 4.0); score(m, -10.6, 5.2, 90, 1.7, .8); return m
def fence(m, col=WHITE, x=9.4, z=6.7): m.rail([(-x, -z), (x, -z), (x, z), (-x, z), (-x, -z)], .85, col, 1.75, 2, .045)
def l2():
    m = Model(2); m.box(0, 0, -8.6, 21, .07, 3.4, "paving", "#c9bca2", .03, 1.6); m.box(9.9, 0, 0, 1.6, .06, 20, "soil", "#c1a677", .03, 1.6); pitch(m, "#78a63c", "#689536", .6); fence(m)
    with m.at(-1.5, 0, -7.6):  # a wooden hut you can sit in
        ty, tz = deck(m, 9.6, 3, -.3, .45, .7, .42, KIT1, KIT2, "#b98a5c", 2, .4); m.box(0, 0, -2.7, 10, 3.6, .16, "plank", CREAM, .03, 1.3)
        for s in (-1, 1): m.box(s * 5, 0, -1.4, .16, 3.2, 2.6, "plank", KIT1, .03, 1.2, vary=0)
        m.box(0, 3.35, -1.25, 10.8, .14, 3.7, "tin", KIT1, .04, 1.4, rx=-7, vary=0); m.box(0, 3.35, .62, 10.8, .36, .12, "plank", WHITE, .03, 1.5); [m.box(-4.9 + i * 3.27, 0, .3, .16, 3.4, .16, "plank", WHITE, .03, 1.2) for i in range(4)]; m.flagpole(-4, -2.5, 1.8, KIT2, 3.4, 1.1); m.flagpole(4, -2.5, 1.8, KIT2, 3.4, 1.1); m.sign("UP THE CLUB", 0, 3.3, 3.0, .6, .66, back=DARK)
    with m.at(7.6, 0, -8.8): m.box(0, 0, 0, 3.0, 2.2, 2.2, "brick", BRICK, .04, 1.2); m.roof(0, 2.2, 0, 3.0, 2.2, .95, "tile", TILE, ends=("brick", BRICK)); m.door(0, z=1.1, col=KIT1)
    dugout(m, 3.2, 7.6, 180); dugout(m, -3.2, 7.6, 180); score(m, -10.6, 0, 90, 2.4)
    for x in (4.6, 5.4, 6.3): m.fans.append([x, .07, -7.3, 0, 0])
    for z in (-4, -2.6, 2.6, 3.4, 4.6): m.fans.append([-10.0, .04, z, 90, 0]); 
    for z in (-3, 0, .8, 4): m.fans.append([10.0, .06, z, -90, 0])
    m.flagpole(10.6, 9.6, 5); m.flagpole(10.6, -10.6, 5, KIT2); m.lamp(-10.8, -10.4); return m
def l3():
    m = Model(3); slab(m); pitch(m, "#6fa53a", "#5c9130", .25); fence(m)
    with m.at(0, 0, -7.0):  # the tin-roof terrace
        w = 19.5; ty, tz = deck(m, w, 7, -.3, .55, .6, .36, None, None, "#b7ad9b", 4, .42, bars=True); D = -tz + .2; m.box(0, 0, -D, w + .3, 5.0, .22, "tin", "#8fa3a0", .03, 1.6); m.box(0, 0, -.1, w, .75, .18, "brick", BRICK, .03, 1.8)
        for s in (-1, 1): m.box(s * (w / 2 + .1), 0, -D * .62, .18, 4.6, D * .76, "tin", KIT1, .03, 1.3, vary=0)
        rd = 4.0; m.box(0, 4.8, -D + rd / 2 - .3, w + 1.0, .16, rd, "tin", KIT1, .04, 1.4, rx=-8, vary=0); fy = 5.12; zf = -D + rd - .35; m.box(0, fy - .3, zf, w + 1.0, .62, .14, "tin", WHITE, .03, 1.6); lattice(m, -w / 2, w / 2, fy - .85, zf - .25, .5); m.sign("HOME END", 0, fy - .3, 5.6, 1.2, zf + .08, back=DARK, frame=GOLD)
        for i in range(6): X = -w / 2 + .3 + i * (w - .6) / 5; m.stick((X, 1.4, zf - .3), (X, fy - .4, zf - .3), .075, col=WHITE, n=6)
        for i in range(4): m.flagpole(-7.5 + i * 5, -D, 2.0, [KIT2, "#fff8ea"][i % 2], 4.8, 1.1)
    with m.at(-9.7, 0, .6, 90): deck(m, 11.6, 3, -.1, .3, .6, .3, None, None, "#b7ad9b", 3, .3, bars=True); m.box(0, 0, -2.1, 11.8, 1.9, .16, "brick", BRICK, .03, 1.6)  # an open bank behind the goal
    dugout(m, 3.2, 7.7, 180); dugout(m, -3.2, 7.7, 180); boards(m, 0, -6.6, 15); boards(m, 9.2, 0, 11, -90); score(m, 10.9, -8.6, -35, 3.0)
    lights(m, -10.9, -10.9, 8.4, 45, 2); m.lamp(-10.8, 9.6); m.lamp(5, 10.6); m.lamp(-5, 10.6)
    for i in range(3): m.planter(-7.5 + i * 7.5, 11.2, 2.4, .6)
    for x in (-6.5, -5.8, -1, .2, .9, 5.4, 6.2): m.fans.append([x, .07, 9.0 + (x % 1) * .5, 180, 0])
    for z in (-4, -1.2, -.5, 3, 3.8): m.fans.append([10.6, .07, z, -90, 0])
    return m
def l4():
    m = Model(4); slab(m); pitch(m, "#6aa838", "#57932d", 0); fence(m)
    with m.at(0, 0, -6.6): stand(m, 19.6, 8, word="HOME END", sit=.3, rise=.55, tread=.55, clear=2.0)
    with m.at(-9.3, 0, .9, 90): stand(m, 12.4, 5, KIT2, KIT1, sit=.3, rise=.62, tread=.42, rcol="#7f9aa3", clear=1.9, over=.95)
    dugout(m, 3.2, 7.7, 180); dugout(m, -3.2, 7.7, 180); boards(m, 9.2, 0, 11, -90); boards(m, 0, 6.5, 15, 180); score(m, 11, -9.4, -35, 3.4)
    lights(m, -10.8, 10.4, 8, 135, 2); lights(m, -11, -11, 10.5, 45, 2); [m.lamp(x, 10.9) for x in (-5, 0, 5)]; [m.planter(-7.5 + i * 5, 11.2, 2.0, .6) for i in range(4)]
    with m.at(0, 0, 9.0, 180): deck(m, 12, 2, 0, .3, .6, .3, None, None, "#b7ad9b", 3, .35, bars=True)
    with m.at(10.2, 0, 0, -90): deck(m, 9, 2, 0, .3, .5, .3, None, None, "#b7ad9b", 3, .35)
    return m
def gates(m, x, z, ry):
    with m.at(x, 0, z, ry): [m.box(s * 1.0, 0, 0, .5, 3.0, .5, "brick", BRICK, .05, 1.2) or m.box(s * 1.0, 3.0, 0, .66, .2, .66, "stone", STONE, .04, 9) for s in (-1, 1)]; [m.stick((-.7 + i * .23, .1, 0), (-.7 + i * .23, 2.2, 0), .03, col=DARK, n=4) for i in range(7)]; m.sign("PLAYERS", 0, 2.5, 1.9, .5, 0, frame=GOLD)
def l5():
    m = Model(5); slab(m); pitch(m, "#66aa36", "#53952b", 0)
    with m.at(0, 0, -6.2): stand(m, 18.4, 11, word="HOME END", sit=.35, rise=.58, tread=.44, clear=2.1, rcol=NIGHT, stripe=KIT1)
    with m.at(-8.9, 0, 0, 90): stand(m, 12.2, 7, KIT2, KIT1, sit=.35, rise=.66, tread=.38, rcol=NIGHT, stripe="#5b7286", clear=2.0, over=.9)
    with m.at(0, 0, 6.4, 180): stand(m, 16.6, 5, sit=.35, rise=.34, y0=.5, clear=1.35, over=.5, rcol=NIGHT, stripe="#5b7286", tread=.5)
    with m.at(8.9, 0, 0, -90): stand(m, 11.6, 3, KIT2, KIT1, sit=.35, roof=None, rise=.36, y0=.5)
    lights(m, -10.9, -10.9, 13.5, 45); lights(m, 10.9, -10.9, 13.5, -45); lights(m, -10.9, 10.9, 12, 135); gates(m, 10.6, 8.0, 90); gates(m, 8.2, 11.4, 0); return m
def l6():
    m = Model(6); slab(m, "#d0c6b2"); pitch(m, "#62ad34", "#4f9829", 0, stripes=14); R = dict(rcol="#e9ece8", stripe="#7d95a3", wall=("brick", BRICK), sit=.34)
    with m.at(0, 0, -6.1): stand(m, 18.2, 14, word="HOME END", glass=True, clear=2.4, rise=.64, tread=.36, masts=3, **R)
    with m.at(-8.7, 0, 0, 90): stand(m, 12.4, 9, KIT1, KIT2, rise=.78, tread=.3, clear=2.6, over=.95, masts=2, **R)
    with m.at(0, 0, 6.3, 180): stand(m, 18.2, 6, rise=.34, y0=.5, clear=1.55, over=.55, glass=True, **R)
    with m.at(8.7, 0, 0, -90): stand(m, 12.4, 4, KIT1, KIT2, rise=.36, y0=.5, clear=1.55, over=.62, glass=True, **R)
    for x, z, h, f in ((-11.2, -11.2, 17, 45), (11.2, -11.2, 17, -45), (-11.2, 11.2, 14, 135)): lights(m, x, z, h, f, 4)
    for x, z in ((9.9, 7.6), (-9.9, 7.6), (9.9, -7.6)):
        q = 5.2 if x > 0 and z > 0 else 9.4; m.tube(x, 0, z, 1.15, q, 1.15, 14, "brick", BRICK, rows=3); m.tube(x, q, z, 1.4, 1.9, .08, 14, "slate", "#5f7482"); m.flagpole(x, z, 1.6, KIT1, q + 1.8, 1.1); m.tube(x, q - .1, z, 1.42, .16, 1.42, 14, "stone", STONE); m.tube(x, 1.6, z, 1.18, 2.6, 1.18, 14, "paint", "#2a4a5e", top=False, glow=.6, gloss=1); m.tube(x, 2.7, z, 1.22, .2, 1.22, 14, col=WHITE, top=False)
    [m.planter(-7 + i * 3.5, 11.6, 1.6, .5) for i in range(5)]; return m
def tower(m, x, z, h, top=GOLD, wall=("paint", "#e9eff1"), r=1.1, glow=False):
    m.tube(x, 0, z, r, h, r * .92, 14, *wall, rows=3); m.tube(x, h, z, r * 1.2, .3, r * 1.2, 14, col=WHITE); m.ball(x, h + .3, z, r * 1.02, col=top, n=14, half=True, gloss=.8); m.flagpole(x, z, 1.9, KIT1, h + .2 + r, 1.3)
    for i in range(1, int(h / 2)): m.tube(x, i * 2, z, r * 1.03, .7, r * 1.03, 14, col="#4f97b5", glow=.9, gloss=1, top=False)
def screen(m, x, y, z, ry, w=4.6, h=2.5):
    with m.at(x, y, z, ry): m.box(0, 0, 0, w + .3, h + .3, .4, "paint", DARK, .05, 9); m.box(0, .15, .2, w, h, .08, "paint", "#2f8fd0", .02, 9, glow=1); m.sign("HOME END", 0, h * .58, w * .8, h * .3, .24, back=None); m.sign("123", 0, h * .1, w * .8, h * .42, .24, back=None, ink="#ffe25a")
def l7():
    """A second tier on the two far sides, glass between, and a big screen."""
    m = Model(7); slab(m, "#c9cfd2"); pitch(m, "#5fad33", "#4c9828", 0, stripes=14); R = dict(rcol=WHITE, stripe=KIT1, wall=("paint", "#dfe6e9"), sit=.2)
    for ry, z, w, a, b, s1, s2 in ((0, -6.1, 18.6, 6, 10, KIT1, KIT2), (90, -8.6, 13.2, 4, 7, KIT2, KIT1)):
        with m.at(*((0, 0, z) if ry == 0 else (z, 0, 0)), ry):
            t = .36 if ry == 0 else .3; D, y = stand(m, w, a, s1, s2, roof=None, rise=.5, tread=t, y0=.6, sit=.24, wall=R["wall"]); y -= .2
            m.box(0, y, -D + .55, w, 1.1, .3, "paint", "#4f97b5", .02, 1.6, glow=1, gloss=1); [m.box(-w / 2 + i * w / 12, y, -D + .72, .1, 1.1, .1, "paint", WHITE, .01, 9) for i in range(13)]; m.box(0, y + 1.05, -D + .75, w + .2, .3, .5, "paint", WHITE, .03, 3)
            with m.at(0, y + 1.0, -D + .7): stand(m, w + .4, b, s1, s2, rise=.66, tread=.3 if ry == 0 else .24, y0=.4, clear=2.3, over=1.0, masts=3 if ry == 0 else 2, glass=True, word="HOME END" if ry == 0 else None, posts=False, **R)
            m.box(0, 0, -D - 1.1, w, y + 1.4, 2.0, "paint", "#4f97b5", .02, 2, glow=.7, gloss=1)
    with m.at(0, 0, 6.3, 180): stand(m, 18.2, 6, rise=.34, y0=.5, clear=1.5, over=.55, glass=True, **R)
    with m.at(8.7, 0, 0, -90): stand(m, 12.4, 4, KIT2, KIT1, rise=.36, y0=.5, clear=1.5, over=.62, glass=True, **R)
    screen(m, -9.6, 7.2, -9.6, 45, 5.4, 3.2); [m.stick((-9.6 + a, 0, -9.6 - a), (-9.6 + a, 7.3, -9.6 - a), .2, col=WHITE, n=8) for a in (-1.4, 1.4)]
    lights(m, 11.1, -11.1, 17, -45, 4); lights(m, -11.1, 11.1, 15, 135, 4); tower(m, 10.2, 9.8, 5.0, KIT1); return m
# ── the bowls
def curve(t, n, y, a=(8.75, 11.75), b=(6.15, 11.75), p=3.2):
    """A rounded oblong round the pitch, n points, t = 0 at the grass to 1 at the street. y = height, or a height for each point's far-ness."""
    out = []
    for i in range(n + 1):
        q = i / n * 2 * math.pi; c, s = math.cos(q), math.sin(q); A, B = a[0] + (a[1] - a[0]) * t, b[0] + (b[1] - b[0]) * t; e = p + (1 - t) * 1.6; x, z = math.copysign(abs(c) ** (2 / e), c) * A, math.copysign(abs(s) ** (2 / e), s) * B; out.append((x, y(far(q)) if callable(y) else y, z))
    return out
def far(q): v = .5 - .5 * (math.cos(q) + math.sin(q)) / math.sqrt(2); return v * v * (3 - 2 * v)  # 1 behind the pitch, 0 on the side you look over
def band(m, C0, C1, want, mat, col, glow=0, gloss=0, vary=0, only=None):
    """A strip between two curves. col may be a colour for each piece."""
    n = len(C0) - 1; by = {}; L = 0; k = {"seats": 3.6}.get(mat, 3)
    for i in range(n):
        a, b, c, d = map(np.array, (C0[i], C0[i + 1], C1[i + 1], C1[i])); l = np.linalg.norm(b - a); g = np.cross(b - a, d - a); mid = (a + c) / 2; w = dict(up=np.array([0, 1, 0]), out=np.array([mid[0], 0, mid[2]]), inn=np.array([-mid[0], 0, -mid[2]]))[want]; h = np.linalg.norm(d - a)
        if (only is None or only(i)) and np.linalg.norm(g) > 1e-6:
            flip = g @ w < 0; g = g / np.linalg.norm(g) * (-1 if flip else 1); v = (.098, .242) if mat == "seats" else (0, h / k); P, N, U, F = by.setdefault(col(i) if callable(col) else col, ([], [], [], [])); o = len(P); P += [a, b, c, d]; N += [g] * 4; U += [(L / k, v[0]), ((L + l) / k, v[0]), ((L + l) / k, v[1]), (L / k, v[1])]; f = [(o, o + 1, o + 2), (o, o + 2, o + 3)]; F += [t[::-1] for t in f] if flip else f
        L += l
    for c, (P, N, U, F) in by.items(): m.add(P, N, U, F, mat, c, glow, gloss, vary)
def bowl(m, low, high, rows, n=64, sit=.24, tiers=(.42,), seats=KIT1, alt=KIT2, wall="#4f97b5", frame=WHITE, skin=None, roof=WHITE, reach=.62, lift=2.4, t1=.93, edge=KIT1):
    """Seats all the way round, tall behind and low in front, a skin outside and a roof that sweeps down towards you."""
    H = lambda t: (lambda f: .7 + (low + (high - low) * f) * (t + sum(.055 for q in tiers if t > q)) * (.75 + .25 * t)); T = [t1 * i / rows for i in range(rows + 1)]; C0 = curve(0, n, 0.); band(m, C0, curve(0, n, .75), "inn", "paint", KIT2)
    for i in range(rows):
        a, b = T[i], T[i + 1]; step = any(a <= q < b for q in tiers); y = H(a); c = (lambda k, i=i: alt if (i % 5 == 3) else seats)
        if step: band(m, curve(a, n, y), curve(a + .01, n, lambda f: H(b)(f) - .05), "inn", "paint", "#4f97b5", .35, 1); a += .01; y = H(b)
        band(m, curve(a, n, y), curve(b, n, y), "up", "stone", "#a7a196"); band(m, curve((a + b) / 2, n, y), curve((a + b) / 2 + .012, n, lambda f: y(f) + .46), "inn", "seats", c, 0, .25); band(m, curve(b, n, y), curve(b, n, H(b)), "inn", "stone", "#c2bbae")
        P = curve((a + b) / 2 - .02, 150, y)
        for x, yy, z in P[:-1]:
            if m.r.random() < sit * (1 if yy > 1.4 else .8): m.fans.append([x, yy, z, math.degrees(math.atan2(-x, -z * 1.3)), 1])
    top = lambda f: H(t1)(f) + lift * (.25 + .75 * f); band(m, curve(1, n, 0.), curve(1, n, 1.0), "out", "stone", "#6d7780"); parts = 5
    for j in range(parts):  # the skin, in courses
        y0, y1 = (lambda f, j=j: 1 + (top(f) - 1) * j / parts), (lambda f, j=j: 1 + (top(f) - 1) * (j + 1) / parts); band(m, curve(1, n, y0), curve(1, n, y1), "out", "paint", (lambda i, j=j: skin(i, j)) if skin else wall, .8 if skin else .35, 1); band(m, curve(1.012, n, lambda f: y1(f) - .14), curve(1.012, n, y1), "out", "paint", frame)
    band(m, curve(t1, n, H(t1)), curve(t1, n, top), "inn", "paint", "#38424c")
    if roof:  # wide behind, almost nothing in front
        inner = lambda k: None; A, B = curve(1.03, n, top), []
        for i in range(n + 1): f = far(i / n * 2 * math.pi); t = 1 - reach * (.12 + .88 * f); B.append(curve(t, n, lambda f_: top(f_) + .5 + .5 * f_)[i])
        band(m, A, B, "up", "paint", roof if not callable(roof) else roof, 0, .3); B2 = [(x, y - .45, z) for x, y, z in B]; band(m, B2, B, "inn", "paint", edge, .3); band(m, B2, [(x, y - .3, z) for x, y, z in A], "up", "paint", "#dfe6e9"); band(m, [(x, y - .5, z) for x, y, z in A], A, "out", "paint", edge)
        for i in range(0, n, 2): f = far(i / n * 2 * math.pi); f > .25 and m.box(B2[i][0], B2[i][1] - .16, B2[i][2], .5, .16, .5, "paint", "#fff3cf", .01, 9, glow=1)
        return top, A, B
    return top, None, None
def doors(m, xs, side, h=2.6):
    for x in xs:
        with m.at(*((x, 0, 11.75) if side == "z" else (11.75, 0, x)), 0 if side == "z" else 90): m.box(0, 0, 0, 1.7, h, .3, "paint", DARK, .03, 9, glow=.5); m.box(0, h, .3, 2.1, .2, .9, "paint", KIT1, .03, 9, vary=0); m.shut(0, 0, .25, 1.7, h)
def l8():
    """The corners are filled: one ground, glass all round."""
    m = Model(8); slab(m, "#c3ccd1"); pitch(m, "#5cb030", "#499a26", 0, stripes=14); bowl(m, 2.6, 11.5, 11, wall="#4f97b5", roof=lambda i: WHITE if i % 8 else KIT1, reach=.6); doors(m, (-5, 0, 5), "z"); doors(m, (-5, 0, 5), "x"); screen(m, -8.1, 11.2, -7.6, 45, 5.2, 2.7); m.sign("UP THE CLUB", 0, 2.3, 7, 1.5, 11.85, back=None)
    for x, z, h in ((11.1, -11.1, 15), (-11.1, 11.1, 12), (11.1, 11.1, 5.4), (-11.1, -11.1, 19)): tower(m, x, z, h, KIT1, r=.95)
    return m
def l9():
    """A bowl with a lit skin: diamonds in the club's colours."""
    m = Model(9); slab(m, "#aab4bc"); pitch(m, "#58b22e", "#469c24", 0, stripes=16); skin = lambda i, j: [KIT1, "#ff8a5c", KIT1, KIT2][(i + (j if j < 3 else 5 - j) * 1) % 4]; top, A, B = bowl(m, 3.2, 14.8, 14, n=72, tiers=(.34, .66), sit=.24, skin=skin, roof="#eef2f4", reach=.72, lift=3.2, edge="#ffd98a"); doors(m, (-6, -2, 2, 6), "z", 2.4); doors(m, (-6, -2, 2, 6), "x", 2.4); screen(m, -8.3, 15.2, -7.2, 45, 6, 3)
    for i in range(0, 72, 3): f = far(i / 72 * 6.2832); f > .2 and m.stick(A[i], B[i], .1, col="#8b98a2", n=4)
    for i in range(2, 72, 6): m.flagpole(A[i][0], A[i][2], 2.2, [KIT1, KIT2][i // 6 % 2], A[i][1], 1.3)
    return m
def l10():
    """The giant: gold ribs, a crown of ten points, a roof that slides open."""
    m = Model(10); slab(m, "#f0e7d4"); pitch(m, "#54b52b", "#429e22", 0, stripes=16); n = 80; skin = lambda i, j: "#2f7fa6" if (i + j) % 5 else GOLD; top, A, B = bowl(m, 4.0, 18.6, 17, n=n, tiers=(.3, .6), sit=.22, skin=skin, frame=GOLD, roof="#fbf8ef", reach=.8, lift=4.0, edge=GOLD); doors(m, (-7, -3.5, 0, 3.5, 7), "z", 3.0); doors(m, (-7, -3.5, 0, 3.5, 7), "x", 3.0); screen(m, -8.2, 18.0, -7.0, 45, 7, 3.6)
    for i in range(0, n, 4): m.stick(A[i], B[i], .15, col=GOLD, n=5, gloss=.8); m.stick((A[i][0] * 1.01, 0, A[i][2] * 1.01), (A[i][0] * 1.01, A[i][1], A[i][2] * 1.01), .17, col=GOLD, n=5, gloss=.8)
    # the crown: ten gold points standing on the rim, tall behind, low in front
    H = lambda i: (1 - abs(i % 8 - 4) / 4) * (2.0 + 5.0 * far(i / n * 2 * math.pi)); base = [(x * 1.01, y - .2, z * 1.01) for x, y, z in A]; tip = [(x * (1.01 + .012 * H(i)), y + .5 + H(i), z * (1.01 + .012 * H(i))) for i, (x, y, z) in enumerate(A)]; band(m, base, tip, "out", "paint", GOLD, .12, .9); band(m, tip, base, "inn", "paint", "#ffc845", .45, .8); [m.stick(tip[i], tip[i + 1], .16, col=WHITE, n=4) for i in range(n)]
    for i in range(4, n, 8): x, y, z = tip[i]; m.ball(x, y + .45, z, .5 + .45 * far(i / n * 2 * math.pi), col=[KIT1, KIT2][i // 8 % 2], n=9, gloss=.9); m.ball(base[i][0] * 1.02, base[i][1] + 1.3, base[i][2] * 1.02, .55, col=KIT1, n=8, gloss=1, glow=.4)
    for i in range(3): m.box(0, 21.3 + i * .35, -8.2 + i * 1.1, 12.5 - i * .8, .22, 2.6, "paint", [WHITE, KIT1, WHITE][i], .04, 3, rx=7, gloss=.4, vary=0)  # the sliding roof, parked open
    for x, z, h in ((11.1, 11.1, 7.5), (11.1, -11.1, 21), (-11.1, 11.1, 17)): tower(m, x, z, h, GOLD, r=1.05)
    return m
LEVELS = {1: l1, 2: l2, 3: l3, 4: l4, 5: l5, 6: l6, 7: l7, 8: l8, 9: l9, 10: l10}
