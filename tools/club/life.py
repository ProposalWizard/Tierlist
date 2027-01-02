"""Trees, bushes, grass and the little people."""
import math
import numpy as np
from kit import Model, KIT1, KIT2
def tree(kind, s=1):
    """A model-railway tree: twisted wire, lumps of dyed foam, a round card foot."""
    r = np.random.default_rng(s); m = Model(s); T, h, w = dict(oak=([(0, 3.0, 0, 1.25), (.85, 2.6, .35, .85), (-.8, 2.75, .3, .9), (.1, 2.5, -.85, .85), (.15, 3.95, .1, .85), (-.15, 2.35, .85, .8)], 2.0, .16), birch=([(0, 2.2, 0, .8), (.1, 3.0, .05, .7), (-.05, 3.75, 0, .5), (.35, 2.0, .3, .5)], 1.7, .1), bush=([(0, .5, 0, .62), (.45, .4, .2, .45), (-.35, .42, .3, .46)], 0, .1))[kind]
    if h: m.tube(0, 0, 0, .62, .09, .58, 12, "cloth", "#4f7d38"); m.tube(0, .05, 0, w * 1.5, h, w * .8, 6, "plank", "#6d4a30", top=False); [m.stick((0, h * .7, 0), (x * .7, y - .3, z * .7), w * .45, "plank", "#6d4a30", 4) for x, y, z, q in T[1:]]
    for x, y, z, q in T:
        c = {"oak": "#5f9440", "birch": "#8fb14a", "bush": "#568a3c"}[kind]; m.ball(x, y, z, q, "cloth", c, 11, .92, .34, vary=.08)
        for i in range(int(9 * q)): a, t = r.random() * 6.28, r.uniform(.3, 1.7); m.ball(x + math.sin(t) * math.cos(a) * q * .82, y + math.cos(t) * q * .76, z + math.sin(t) * math.sin(a) * q * .82, q * r.uniform(.22, .36), "cloth", c, 6, 1, .3, vary=.16)
    return m.done((1, 1), 40)
def person():
    """1.75 tall, big head and boots so he reads from high up. The third extra number says which part swings:
    1 left leg, 2 right leg, 3 left arm, 4 right arm. The colour says whose colour it is: red shirt, green shorts, blue skin, dark = own."""
    m = Model(9); parts = []
    def part(k, f): a = m.n; f(); parts.append((a, m.n, k))
    S, H, K, B = "#ff0000", "#00ff00", "#0000ff", "#2a2622"
    def foot(): m.tube(0, 0, 0, .46, .07, .4, 12, col=S, vary=0)
    def body(): m.ball(0, 1.13, 0, .27, col=S, n=8, sy=1.25, vary=0); m.ball(0, .86, 0, .245, col=H, n=6, sy=.8, vary=0); m.stick((0, 1.3, 0), (0, 1.52, 0), .09, col=K, n=4)
    def head(): m.ball(0, 1.64, .015, .185, col=K, n=7, sy=1.12, vary=0); m.ball(0, 1.72, -.035, .195, col="#ff00ff", n=7, sy=.9, half=False, vary=0)
    part(0, foot); part(0, body); part(0, head)
    for k, s in ((1, 1), (2, -1)): part(k, lambda: (m.stick((s * .125, .88, 0), (s * .13, .5, .02), .125, col=H, n=5), m.stick((s * .13, .52, .02), (s * .13, .1, 0), .078, col=K, n=4), m.stick((s * .13, .34, .005), (s * .13, .08, 0), .088, col="#ffff00", n=5), m.box(s * .13, 0, .05, .15, .13, .32, "paint", B, .03, 9)))
    for k, s in ((3, 1), (4, -1)): part(k, lambda: (m.stick((s * .25, 1.37, 0), (s * .36, 1.1, .02), .098, col=S, n=5), m.stick((s * .36, 1.12, .02), (s * .38, .82, .1), .062, col=K, n=4), m.ball(s * .38, .79, .11, .078, col=K, n=4, vary=0)))
    o = m.done((.6, .6), 40)
    for a, b, k in parts: o["X"][a:b, 2] = k
    del o["F2"]; return o
def fan():
    """The same man with next to nothing in him: for a full stand, and for everybody's shadow."""
    m = Model(10); parts = []
    def part(k, f): a = m.n; f(); parts.append((a, m.n, k))
    part(0, lambda: (m.tube(0, 0, 0, .44, .07, .4, 8, col="#ff0000", vary=0), m.tube(0, .8, 0, .19, .64, .21, 5, col="#ff0000", vary=0), m.tube(0, 1.44, .01, .15, .36, .18, 5, col="#0000ff", top=False, vary=0), m.tube(0, 1.72, -.02, .205, .17, .11, 5, col="#ff00ff", vary=0)))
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
