"""Trees, bushes, grass and the little people."""
import math
import numpy as np
from kit import Model, KIT1, KIT2
def tree(kind, s=1):
    """A dark heart, then sprays of leaves standing off it. Leaf cards carry gloss=1 so the shader knows them."""
    r = np.random.default_rng(s); m = Model(s); T = dict(oak=([(0, 3.1, 0, 1.45), (1.0, 2.7, .4, 1.0), (-.95, 2.8, .3, 1.05), (.1, 2.6, -1.0, 1.0), (.2, 4.1, .1, 1.0), (-.2, 2.5, 1.0, .95)], 1.9, .2), birch=([(0, 2.6, 0, .85), (.25, 3.5, .1, .78), (-.2, 4.4, 0, .6), (.45, 2.2, .4, .6), (-.5, 2.4, -.3, .62)], 2.0, .1), bush=([(0, .5, 0, .72), (.55, .4, .3, .5), (-.5, .42, .25, .52)], 0, 0))[kind]
    if T[1]: m.tube(0, 0, 0, T[2] * 1.35, T[1], T[2] * .75, 7, "plank", "#8a6a4c" if kind == "oak" else "#d9d3c4", top=False, rows=2); [m.stick((0, T[1] * .8, 0), (x * .7, y - .3, z * .7), T[2] * .45, "plank", "#8a6a4c" if kind == "oak" else "#d9d3c4", 4) for x, y, z, q in T[0][1:4]]
    for x, y, z, q in T[0]: q > (.96 if kind == 'oak' else .6) and m.ball(x, y, z, q * .8, "wild", {"oak": "#6d8838", "birch": "#93a04a", "bush": "#658238"}[kind], 6 if q > .9 else 5, .9, .2)
    lo, hi = min(b[1] - b[3] for b in T[0]), max(b[1] + b[3] for b in T[0]); P, N, U, F, C, X = [], [], [], [], [], []
    for x, y, z, q in T[0]:
        n = int({"oak": 12, "birch": 13, "bush": 13}[kind] * (q / 1.0) ** 1.4 + 6)
        for i in range(n):
            t = math.acos(1 - 1.75 * (i + .5) / n); a = i * 2.39996 + r.random(); d = np.array([math.sin(t) * math.cos(a), math.cos(t), math.sin(t) * math.sin(a)]); c = np.array([x, y, z]) + d * q * r.uniform(.72, .98)
            if any(np.linalg.norm(c - np.array(b[:3])) < b[3] * .62 for b in T[0] if b != (x, y, z, q)): continue
            f = d * .8 + r.normal(size=3) * .5; f /= np.linalg.norm(f); u = np.cross(f, [0, 1, .1]); u /= np.linalg.norm(u) + 1e-6; v = np.cross(u, f); k = q * r.uniform(.68, .88); base = len(P); h = (c[1] - lo) / (hi - lo)
            for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = c + u * su * k + v * sv * k; P.append(p); nn = (p - [x, y - q * .3, z]); N.append(nn / np.linalg.norm(nn)); U.append(((su + 1) / 2, (sv + 1) / 2)); ao = np.clip(.42 + .6 * h, 0, 1) * (.55 + .45 * min(1, np.linalg.norm(p - np.array([x, y, z])) / q)); C.append((int(255 * r.uniform(.96, 1)), 255, 255, 0)); X.append((255, np.clip(ao, 0, 1) * 255, 0, 255))
            F += [(base, base + 1, base + 2), (base, base + 2, base + 3)]
    o = m.done((1, 1), 40); tint = np.array({"oak": (92, 122, 40), "birch": (142, 148, 48), "bush": (88, 120, 44)}[kind]); C = np.array(C, float); C[:, :3] = tint * r.uniform(.88, 1.12, (len(C) // 4, 1)).repeat(4, 0); n0 = len(o["P"])
    for k, v in (("P", P), ("N", N), ("U", U), ("C", C), ("X", X)): o[k] = np.concatenate([o[k], np.array(v, float)])
    o["F"], o["F2"] = (np.concatenate([o[k], np.array(F) + n0]) for k in ("F", "F2")); o["top"] = hi; return o
def person():
    """1.75 tall, big head and boots so he reads from high up. The third extra number says which part swings:
    1 left leg, 2 right leg, 3 left arm, 4 right arm. The colour says whose colour it is: red shirt, green shorts, blue skin, dark = own."""
    m = Model(9); parts = []
    def part(k, f): a = m.n; f(); parts.append((a, m.n, k))
    S, H, K, B = "#ff0000", "#00ff00", "#0000ff", "#2a2622"
    def body(): m.ball(0, 1.13, 0, .27, col=S, n=8, sy=1.25, vary=0); m.ball(0, .86, 0, .245, col=H, n=6, sy=.8, vary=0); m.stick((0, 1.3, 0), (0, 1.52, 0), .09, col=K, n=4)
    def head(): m.ball(0, 1.64, .015, .185, col=K, n=7, sy=1.12, vary=0); m.ball(0, 1.72, -.035, .195, col="#ff00ff", n=7, sy=.9, half=False, vary=0)
    part(0, body); part(0, head)
    for k, s in ((1, 1), (2, -1)): part(k, lambda: (m.stick((s * .125, .88, 0), (s * .13, .5, .02), .125, col=H, n=5), m.stick((s * .13, .52, .02), (s * .13, .1, 0), .078, col=K, n=4), m.stick((s * .13, .34, .005), (s * .13, .08, 0), .088, col="#ffff00", n=5), m.box(s * .13, 0, .05, .15, .13, .32, "paint", B, .03, 9)))
    for k, s in ((3, 1), (4, -1)): part(k, lambda: (m.stick((s * .25, 1.37, 0), (s * .36, 1.1, .02), .098, col=S, n=5), m.stick((s * .36, 1.12, .02), (s * .38, .82, .1), .062, col=K, n=4), m.ball(s * .38, .79, .11, .078, col=K, n=4, vary=0)))
    o = m.done((.6, .6), 40)
    for a, b, k in parts: o["X"][a:b, 2] = k
    del o["F2"]; return o
def fan():
    """The same man with next to nothing in him: for a full stand, and for everybody's shadow."""
    m = Model(10); parts = []
    def part(k, f): a = m.n; f(); parts.append((a, m.n, k))
    part(0, lambda: (m.tube(0, .8, 0, .19, .64, .21, 5, col="#ff0000", vary=0), m.tube(0, 1.44, .01, .15, .36, .18, 5, col="#0000ff", top=False, vary=0), m.tube(0, 1.72, -.02, .205, .17, .11, 5, col="#ff00ff", vary=0)))
    for k, s in ((1, 1), (2, -1)): part(k, lambda: m.stick((s * .11, .86, 0), (s * .13, 0, 0), .1, col="#00ff00", n=4))
    for k, s in ((3, 1), (4, -1)): part(k, lambda: m.stick((s * .24, 1.36, 0), (s * .36, .84, .1), .08, col="#ff0000", n=4))
    o = m.done((.5, .5), 30)
    for a, b, k in parts: o["X"][a:b, 2] = k
    del o["F2"]; return o
def sitter():
    """A head and shoulders, for the seats."""
    m = Model(12); m.tube(0, .38, 0, .17, .64, .25, 4, col="#ff0000", top=False, vary=0); m.tube(0, 1.0, .01, .14, .32, .19, 4, col="#0000ff", top=False, vary=0); m.tube(0, 1.29, -.02, .2, .16, .05, 4, col="#ff00ff", vary=0, top=False); m.box(0, .36, .26, .36, .14, .44, "paint", "#00ff00", .02, 9, vary=0, skip="-y-z-x+x"); o = m.done((.5, .5), 30); del o["F2"]; return o
def tuft():
    r = np.random.default_rng(3); P, N, U, C, X, F = [], [], [], [], [], []
    for i in range(9): a = r.random() * 6.28; x, z = r.normal(size=2) * .16; h = r.uniform(.22, .5); w = .035; d = np.array([math.cos(a), math.sin(a)]); b = len(P); P += [(x - d[1] * w, 0, z + d[0] * w), (x + d[1] * w, 0, z - d[0] * w), (x + d[0] * h * .4, h, z + d[1] * h * .4)]; N += [(0, 1, 0)] * 3; U += [(0, 0)] * 3; C += [(150, 170, 80, 0)] * 2 + [(190, 200, 100, 0)]; X += [(0, 130, 0, 0)] * 2 + [(0, 255, 0, 0)]; F += [(b, b + 1, b + 2)]
    P = np.array(P); return dict(P=P, N=np.array(N, float), U=np.array(U, float), C=np.array(C, float), X=np.array(X, float), F=np.array(F), shade=np.ones((2, 2)), box=(1, 1), top=.5, fans=[], lamps=[])
