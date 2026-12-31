"""The club builder's modelling kit. Everything is made of a few soft-edged shapes, in the game's own axes
(1 square = 2 units, x right, y up, z towards the camera's left). Each point carries a colour, which surface
it wears, how much sky reaches it (looked out from every point with Blender's ray tree) and how much it glows at night."""
import math, contextlib
import numpy as np
import bpy  # brings mathutils with it
from mathutils import Vector
from mathutils.bvhtree import BVHTree
MAT = {k: i for i, k in enumerate(["paint", "brick", "plank", "tin", "tile", "slate", "stone", "paving", "tar", "lawn", "wild", "soil", "felt", "seats", "cloth", "signs"])}
METRES = dict(paint=4, brick=2.8, plank=2.2, tin=2.4, tile=2.4, slate=2.4, stone=5, paving=3.4, tar=7, lawn=4, wild=4, soil=4, felt=4, seats=4, cloth=1.2, signs=1)
WORDS = ["PIES", "TICKETS", "CLUB SHOP", "HOME END", "THE LADS", "TEA", "ACADEMY", "CHANGING", "PHYSIO", "TROPHIES", "TACTICS", "PLAYERS", "CLOSED", "SCOUTS", "123", "UP THE CLUB"]
KIT1, KIT2 = "kit1", "kit2"
def rgb(c): return (255, 255, 255) if c in (KIT1, KIT2) else tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
def rot(ax, a):
    c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); m = np.eye(4); i, j = {"x": (1, 2), "y": (2, 0), "z": (0, 1)}[ax]; m[i, i] = m[j, j] = c; m[i, j] = -s; m[j, i] = s; return m
def move(x, y, z): m = np.eye(4); m[:3, 3] = (x, y, z); return m
_BOX = {}
def things_box():
    if not _BOX: _BOX.update(np.load(__file__.replace("kit.py", "objects.npz")))
    return _BOX
class Model:
    feat = 0  # how thick the next shape is, when its length would lie about it: thin and tiny things are left out from far away
    def __init__(self, seed=1): self.P, self.N, self.U, self.C, self.X, self.F = [], [], [], [], [], []; self.n = 0; self.M = np.eye(4); self.r = np.random.default_rng(seed); self.fans = []; self.lamps = []; self.shuts = []; self.big = []; self.refs = []
    @contextlib.contextmanager
    def at(self, x=0, y=0, z=0, ry=0, rx=0, rz=0, k=1):
        old = self.M; self.M = old @ move(x, y, z) @ rot("y", ry) @ rot("x", rx) @ rot("z", rz) @ np.diag([k, k, k, 1.]); yield self; self.M = old
    def add(self, P, N, U, F, mat, col, glow=0, gloss=0, vary=.05):
        P = np.asarray(P, float) @ self.M[:3, :3].T + self.M[:3, 3]; N = np.asarray(N, float) @ self.M[:3, :3].T; N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; n = len(P); c = np.array(rgb(col), float) * (1 + self.r.uniform(-vary, vary) * (col not in (KIT1, KIT2))); kit = {KIT1: 1, KIT2: 2}.get(col, 0)
        self.P.append(P); self.N.append(N); self.U.append(np.asarray(U, float)); self.C.append(np.tile([*np.clip(c, 0, 255), glow * 255], (n, 1))); self.X.append(np.tile([MAT[mat], 255, kit, gloss * 255], (n, 1))); self.F.append(np.asarray(F, int) + self.n); self.n += n; self.big.append(self.feat or float(np.ptp(P, 0).max())); self.feat = 0
    def thing(self, name, x=0, y=0, z=0, k=1, ry=0, tint="#ffffff", rx=0, rz=0, shine=None):
        """A real thing from objects.npz, k units across its longest side, standing at x,y,z and facing +z. tint colours it (a kit colour works on white things)."""
        o = things_box(); P, N, U, F, L, M, A = (o[f"{name}.{a}"] for a in "PNUFLMA"); n = len(P); kit = {KIT1: 1, KIT2: 2}.get(tint, 0)
        with self.at(x, y, z, ry, rx, rz, k): Q = P.astype(float) @ self.M[:3, :3].T + self.M[:3, 3]; self.refs.append(dict(n=name, m=[round(float(v), 4) for v in self.M[:3].ravel()], k=kit, c=rgb(tint), s=-1 if shine is None else int(shine * 255), f=int(np.linalg.norm(self.M[:3, 0]) > .9))); W = N.astype(float) @ self.M[:3, :3].T
        self.P.append(Q); self.N.append(W / (np.linalg.norm(W, axis=1)[:, None] + 1e-9)); self.U.append(U.astype(float) * 8); self.C.append(np.tile([*rgb(tint), 0], (n, 1)).astype(float)); m = M.astype(float) if shine is None else np.full(n, shine * 255.)
        self.X.append(np.stack([32. + L, A.astype(float), np.full(n, float(kit)), m], 1)); self.F.append(F.astype(int) + self.n); self.n += n; self.big.append(9. if k > .9 else .1); return self
    # ── shapes
    def box(self, x, y, z, w, h, d, mat="paint", col="#ffffff", b=.05, cut=1.5, glow=0, gloss=0, skip="", ry=0, rx=0, rz=0, vary=.05, uv=None):
        """Centre x,z; y is its foot. b = how far the edges are rounded."""
        H = np.array([w, h, d]) / 2; b = 0 if b <= .03 else min(b, H.min() * .6); skip += '-y' if (y <= .001 and self.M[1, 3] <= .001 and not rx and not rz) else ''; k = uv or METRES[mat]; P, N, U, F = [], [], [], []; off = self.r.random(2) * 3 if mat not in ("seats", "signs") else np.zeros(2)
        with self.at(x, y + h / 2, z, ry, rx, rz):
            cor = {}
            for ax in range(3):
                for s in (-1, 1):
                    if f"{'+' if s > 0 else '-'}{'xyz'[ax]}" in skip: continue
                    a, c = {0: (2, 1), 1: (0, 2), 2: (0, 1)}[ax]; na, nc = max(1, math.ceil(2 * H[a] / cut)), max(1, math.ceil(2 * H[c] / cut)); base = len(P)
                    for j in range(nc + 1):
                        for i in range(na + 1):
                            p = np.zeros(3); p[ax] = s * H[ax]; p[a] = (i / na * 2 - 1) * (H[a] - b); p[c] = (j / nc * 2 - 1) * (H[c] - b); n = np.zeros(3); n[ax] = s; P.append(p); N.append(n); U.append((p[a] / k + off[0], (p[c] + (0 if ax == 1 else H[1])) / k + off[1])); cor.setdefault(tuple(np.sign(p).astype(int)) if i in (0, na) and j in (0, nc) else (9, 9, 9, len(P)), {})[ax] = len(P) - 1
                    flip = {(0, 1): True, (0, -1): False, (1, 1): True, (1, -1): False, (2, 1): False, (2, -1): True}[(ax, s)]
                    for j in range(nc):
                        for i in range(na): q = base + j * (na + 1) + i; t = [(q, q + 1, q + na + 2), (q, q + na + 2, q + na + 1)]; F += [f[::-1] for f in t] if flip else t
            Pa = np.array(P); C = {k_: v for k_, v in cor.items() if len(k_) == 3} if b else {}
            def tri(*f):
                f = list(f); g = np.cross(Pa[f[1]] - Pa[f[0]], Pa[f[2]] - Pa[f[0]])
                if g @ Pa[f].mean(0) < 0: f = f[::-1]
                F.append(tuple(f))
            for ax in range(3):
                o1, o2 = [q for q in range(3) if q != ax]
                for s1 in (-1, 1):
                    for s2 in (-1, 1):
                        ka, kb = [0, 0, 0], [0, 0, 0]; ka[ax], kb[ax] = -1, 1; ka[o1] = kb[o1] = s1; ka[o2] = kb[o2] = s2; A, B = C.get(tuple(ka), {}), C.get(tuple(kb), {})
                        if all(o in A and o in B for o in (o1, o2)): tri(A[o1], B[o1], B[o2]); tri(A[o1], B[o2], A[o2])
            for v in C.values():
                if len(v) == 3: tri(*v.values())
            self.add(P, N, U, F, mat, col, glow, gloss, vary)
        return self
    def tube(self, x, y, z, r, h, r2=None, n=12, mat="paint", col="#ffffff", glow=0, gloss=0, top=True, bot=False, rows=1, vary=.05, at=None, full=6.2832):
        """An upright round thing; r2 = radius at the top."""
        r2 = r if r2 is None else r2; k = METRES[mat]; P, N, U, F = [], [], [], []; sl = (r - r2) / max(h, 1e-6)
        for j in range(rows + 1):
            for i in range(n + 1): a = i / n * full; R = r + (r2 - r) * j / rows; P.append((math.cos(a) * R, h * j / rows, math.sin(a) * R)); N.append((math.cos(a), sl, math.sin(a))); U.append((a * max(r, r2) / k, h * j / rows / k))
        for j in range(rows):
            for i in range(n): q = j * (n + 1) + i; F += [(q, q + n + 1, q + n + 2), (q, q + n + 2, q + 1)]
        for on, yy, R, s in ((top, h, r2, 1), (bot, 0, r, -1)):
            if on and R > .001:
                c = len(P); P.append((0, yy, 0)); N.append((0, s, 0)); U.append((0, 0))
                for i in range(n + 1): a = i / n * full; P.append((math.cos(a) * R, yy, math.sin(a) * R)); N.append((0, s, 0)); U.append((math.cos(a) * R / k, math.sin(a) * R / k))
                for i in range(n): F.append((c, c + 2 + i, c + 1 + i) if s > 0 else (c, c + 1 + i, c + 2 + i))
        with self.at(x, y, z): self.add(P, N, U, F, mat, col, glow, gloss, vary)
    def stick(self, p, q, r=.05, mat="paint", col="#ffffff", n=5, glow=0, gloss=0):
        p, q = np.array(p, float), np.array(q, float); d = q - p; L = np.linalg.norm(d); d /= L; a = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a); e = np.cross(d, a); P, N, U, F = [], [], [], []
        for t in (0, L):
            for i in range(n + 1): g = i / n * 6.2832; v = a * math.cos(g) + e * math.sin(g); P.append(p + d * t + v * r); N.append(v); U.append((i / n * r * 6 / METRES[mat], t / METRES[mat]))
        for i in range(n): F += [(i, i + 1, i + n + 2), (i, i + n + 2, i + n + 1)]
        c = len(P); P.append(q); N.append(d); U.append((0, 0)); F += [(n + 1 + i, n + 2 + i, c) for i in range(n)]; self.feat = r * 6.5; self.add(P, N, U, F, mat, col, glow, gloss)
    def ball(self, x, y, z, r, mat="paint", col="#ffffff", n=10, sy=1., lump=0, glow=0, gloss=0, half=False, vary=.05):
        P, N, U, F = [], [], [], []; m = max(3, n // 2); ph = self.r.random(3) * 6
        for j in range(m + 1):
            t = (j / m) * (1.5708 if half else 3.1416)
            for i in range(n + 1): a = i / n * 6.2832; v = np.array([math.sin(t) * math.cos(a), math.cos(t), math.sin(t) * math.sin(a)]); q = 1 + lump * (math.sin(v[0] * 4 + ph[0]) + math.sin(v[1] * 5 + ph[1]) + math.sin(v[2] * 4 + ph[2])) / 3; P.append(v * r * q * [1, sy, 1]); N.append(v / [1, sy, 1]); U.append((i / n * r * 6 / METRES[mat], t * r / METRES[mat]))
        for j in range(m):
            for i in range(n): q = j * (n + 1) + i; F += [(q, q + 1, q + n + 2), (q, q + n + 2, q + n + 1)]
        with self.at(x, y, z): self.add(P, N, U, F, mat, col, glow, gloss, vary)
    def flat(self, x, y, z, w, d, mat, col, cut=1.5, ry=0, rx=0, vary=.03, uv=None, glow=0, gloss=0):
        """A sheet lying down (rx=90 stands it up facing +z)."""
        na, nc = max(1, math.ceil(w / cut)), max(1, math.ceil(d / cut)); k = uv or METRES[mat]; P = [((i / na - .5) * w, 0, (j / nc - .5) * d) for j in range(nc + 1) for i in range(na + 1)]; U = [(p[0] / k, -p[2] / k) for p in P]; F = []
        for j in range(nc):
            for i in range(na): q = j * (na + 1) + i; F += [(q, q + na + 1, q + na + 2), (q, q + na + 2, q + 1)]
        with self.at(x, y, z, ry, rx): self.add(P, [(0, 1, 0)] * len(P), U, F, mat, col, glow, gloss, vary)
    def poly(self, pts, y, h, mat, col, side=None):
        """A flat shape (x,z points, anticlockwise from above) with thickness, top at y+h."""
        pts = [np.array(p, float) for p in pts]; k = METRES[mat]; c = sum(pts) / len(pts); P = [(c[0], y + h, c[1])] + [(p[0], y + h, p[1]) for p in pts]; n = len(pts); F = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
        g = np.cross(np.subtract(P[F[0][1]], P[0]), np.subtract(P[F[0][2]], P[0]))[1]
        if g < 0: F = [f[::-1] for f in F]
        self.add(P, [(0, 1, 0)] * len(P), [(p[0] / k, p[2] / k) for p in P], F, mat, col)
        for i in range(n):
            a, b = pts[i], pts[(i + 1) % n]; e = b - a; L = np.linalg.norm(e); q = np.array([e[1], -e[0]]) / L
            if q @ ((a + b) / 2 - c) < 0: q = -q
            Q = [(a[0], y, a[1]), (b[0], y, b[1]), (b[0], y + h, b[1]), (a[0], y + h, a[1])]; f = [(0, 1, 2), (0, 2, 3)]
            if np.cross(np.subtract(Q[1], Q[0]), np.subtract(Q[2], Q[0])) @ np.array([q[0], 0, q[1]]) < 0: f = [t[::-1] for t in f]
            self.add(Q, [(q[0], 0, q[1])] * 4, [(0, 0), (L / k, 0), (L / k, h / k), (0, h / k)], f, mat, side or col)
    def gable(self, x, y, z, w, h, d, mat, col):
        """The triangle under a pitched roof whose ridge runs along x: both ends, w apart."""
        k = METRES[mat]
        for s in (-1, 1):
            P = [(s * w / 2, 0, -d / 2), (s * w / 2, 0, 0), (s * w / 2, 0, d / 2), (s * w / 2, h, 0)]; f = [(0, 1, 3), (1, 2, 3)]; f = [t[::-1] for t in f] if s > 0 else f
            with self.at(x, y, z): self.add(P, [(s, 0, 0)] * 4, [(p[2] / k, p[1] / k) for p in P], f, mat, col)
    # ── parts of buildings
    def shut(self, x, y, z, w, h, ry=0):
        """Where a shutter comes down when the place is beaten: middle, foot, on a wall facing +z."""
        p = self.M @ [x, y, z, 1]; f = self.M @ rot("y", ry) @ [0, 0, 1, 0]; self.shuts.append([*p[:3], w, h, math.degrees(math.atan2(f[0], f[2]))])
    def barrel(self, x, y, z, w, d, h, mat, col, n=10, gloss=0, glow=0, end=None, ends=True):
        """A round roof whose ridge runs along x."""
        k = METRES[mat]; A = [math.pi * i / n for i in range(n + 1)]; c = max(1, round(w / 2)); P, N, U, F = [], [], [], []
        for j in range(c + 1):
            for a in A: P.append((w * (j / c - .5), math.sin(a) * h, math.cos(a) * d / 2)); N.append((0, math.sin(a) / h, math.cos(a) / (d / 2))); U.append((w * j / c / k, a * d / 2 / k))
        for j in range(c):
            for i in range(n): q = j * (n + 1) + i; F += [(q, q + n + 1, q + n + 2), (q, q + n + 2, q + 1)]
        with self.at(x, y, z):
            self.add(P, N, U, [f[::-1] for f in F] if np.cross(np.subtract(P[F[0][1]], P[F[0][0]]), np.subtract(P[F[0][2]], P[F[0][0]])) @ np.array(N[0]) < 0 else F, mat, col, glow, gloss)
            for s in (-1, 1) if ends else ():
                Q = [(s * w / 2, 0, 0)] + [(s * w / 2, math.sin(a) * h, math.cos(a) * d / 2) for a in A]; f = [(0, i + 1, i + 2) for i in range(n)]; f = [t[::-1] for t in f] if s > 0 else f
                if np.cross(np.subtract(Q[f[0][1]], Q[f[0][0]]), np.subtract(Q[f[0][2]], Q[f[0][0]]))[0] * s < 0: f = [t[::-1] for t in f]
                self.add(Q, [(s, 0, 0)] * len(Q), [(p[2] / 3, p[1] / 3) for p in Q], f, "paint", end or "#4f97b5", .6 if not end else 0, 1 if not end else 0)
    def glass(self, x, y, z, w, h, d, floors=1, frame="#e9eff1", col="#4f97b5", bay=1.25):
        """A glass box: panes that shine, white bars on the two sides you see."""
        self.box(x, y, z, w, h, d, "paint", col, .02, 1.7, glow=.3, gloss=1, vary=.02); t = .09
        for a, L, face in ((0, w, d / 2), (90, d, w / 2)):
            with self.at(x, y, z, a):
                n = max(1, round(L / bay)); [self.box(-L / 2 + L * i / n, 0, face, t, h, t * 1.4, "paint", frame, .01, 9) for i in range(n + 1)]; [self.box(0, h * i / floors - (.12 if i else 0), face, L + t, .16, t * 1.8, "paint", frame, .01, 9) for i in range(floors + 1)]
    def dome(self, x, y, z, r, col="#e9b93f", sy=.8, gloss=.9, n=16):
        self.tube(x, y, z, r * 1.06, .22, r * 1.06, n, col="#f8f2e6"); self.ball(x, y + .2, z, r, col=col, n=n, sy=sy, half=True, gloss=gloss); self.tube(x, y + .15 + r * sy, z, .12, .5, .03, 6, col=col, gloss=gloss)
    def roof(self, x, y, z, w, d, h, mat="tile", col="#b4553a", over=.35, th=.14, ends=None, ridge="#d9d2c2"):
        """Pitched, ridge along x. y = top of the wall."""
        a = math.degrees(math.atan2(h, d / 2)); L = math.hypot(h, d / 2) + over
        for s in (-1, 1):
            with self.at(x, y + h, z, ry=0 if s > 0 else 180):
                with self.at(rx=a): self.box(0, -.02, L / 2, w + over * 2, th, L, mat, col, .05, 1.3)
                with self.at(rx=a): self.box(0, -.06, L - .02, w + over * 2, .16, .1, "paint", "#f2ead9", .03, 9)
        self.box(x, y + h + .02, z, w + over * 2 + .06, .16, .26, "paint", ridge, .06, 9)
        if ends: self.gable(x, y, z, w - .04, h, d, *ends)
        for s in (-1, 1):
            if ends:
                for t in (-1, 1):
                    with self.at(x + s * (w / 2 + over), y + h, z, ry=0 if t > 0 else 180):
                        with self.at(rx=a): self.box(0, -.1, L / 2, .08, .2, L, "paint", "#f2ead9", .02, 9)
    def flatroof(self, x, y, z, w, d, col="#7b7d7c", lip="#e6dcc8", up=.35):
        self.box(x, y - .05, z, w, .1, d, "felt", col, .01, 1.5)
        for s in (-1, 1): self.box(x, y - .1, z + s * (d / 2), w + .2, up, .2, "paint", lip, .04, 2); self.box(x + s * (w / 2), y - .1, z, .2, up, d + .2, "paint", lip, .04, 2)
    def window(self, x, y, w, h, z=0, frame="#f6f1e6", bars=1, glow=.8, sill=True):
        """On a wall that faces +z."""
        if (self.M @ [x, y, z, 1])[1] < 1.9 and w > .75: self.shut(x, y, z + .16, w + .1, h + .1)
        g = glow * float(self.r.choice([1, 1, .75, .25])); self.box(x, y, z + .02, w + .16, h + .16, .12, "paint", frame, .03, 9); self.box(x, y + .08, z + .06, w, h, .08, "paint", "#22384a", .01, 9, glow=g, gloss=1)
        for i in range(bars): self.box(x - w / 2 + w * (i + 1) / (bars + 1), y + .08, z + .1, .06, h, .06, "paint", frame, .01, 9)
        if h > .9: self.box(x, y + .08 + h * .55, z + .1, w, .06, .06, "paint", frame, .01, 9)
        if sill: self.box(x, y - .06, z + .1, w + .3, .1, .26, "paint", "#d8d0bf", .03, 9)
    def door(self, x, y=0, w=.95, h=1.9, z=0, col="#2f6b52", frame="#f6f1e6", glass=True):
        self.shut(x, y, z + .2, w + .1, h)
        self.box(x, y, z + .02, w + .2, h + .1, .12, "paint", frame, .03, 9); self.box(x, y, z + .06, w, h, .1, "paint", col, .02, 9)
        if glass: self.box(x, y + h * .56, z + .1, w * .6, h * .3, .06, "paint", "#22384a", .01, 9, glow=.6, gloss=1)
        self.ball(x + w * .36, y + h * .48, z + .15, .05, col="#e6c36a", n=6, gloss=.8); self.box(x, 0, z + .3, w + .5, .12, .6, "stone", "#cfc8b8", .04, 9)
    def sign(self, word, x, y, w, h, z=0, back=KIT1, ink="#fffaf0", th=.1, frame=None):
        i = WORDS.index(word)
        if frame: self.box(x, y - .08, z, w + .16, h + .16, th * .8, "paint", frame, .03, 9)
        if back: self.box(x, y, z + th / 2, w, h, th, "paint", back, .03, 2)
        u0, v0 = (i % 2) * .5, 1 - (i // 2 + 1) / 8; pad = .0; q = min(w * .92, h * .8 * 4); hh = q / 4
        P = [(x - q / 2, y + h / 2 - hh / 2, z + th + .02), (x + q / 2, y + h / 2 - hh / 2, z + th + .02), (x + q / 2, y + h / 2 + hh / 2, z + th + .02), (x - q / 2, y + h / 2 + hh / 2, z + th + .02)]; self.add(P, [(0, 0, 1)] * 4, [(u0 + pad, v0), (u0 + .5, v0), (u0 + .5, v0 + .125), (u0, v0 + .125)], [(0, 1, 2), (0, 2, 3)], "signs", ink, .35, 0, 0)
    def awning(self, x, y, z, w, d=1.1, drop=.45, a=KIT1, b="#fff8ea", n=None):
        """Striped, over a wall that faces +z."""
        n = n or max(4, round(w / .42)); t = math.degrees(math.atan2(drop, d)); L = math.hypot(drop, d)
        for i in range(n):
            c = a if i % 2 == 0 else b; X = x - w / 2 + w * (i + .5) / n
            with self.at(X, y, z, rx=t): self.box(0, 0, L / 2, w / n + .005, .05, L, "cloth", c, .01, 9, vary=0)
            self.box(X, y - drop - .2, z + d, w / n, .24, .04, "cloth", c, .015, 9, vary=0); self.ball(X, y - drop - .2, z + d, w / n * .5, "cloth", c, 6, .4, vary=0)
    def rail(self, pts, h=.9, col="#f4efe4", gap=1.6, bars=2, r=.035, mat="paint"):
        for p, q in zip(pts, pts[1:]):
            p, q = np.array(p, float), np.array(q, float); L = np.linalg.norm(q - p); n = max(1, round(L / gap))
            for i in range(n + 1): c = p + (q - p) * i / n; self.stick((c[0], 0, c[1]), (c[0], h + .04, c[1]), r * 1.3, mat, col, 4)
            for b in range(bars): y = h * (1 - b * .45); self.stick((p[0], y, p[1]), (q[0], y, q[1]), r, mat, col, 4)
    def shirt(self, x, y, z, ry=0, k=1., a=KIT1, b=KIT2):
        with self.at(x, y, z, ry, k=k): self.box(0, 0, 0, .5, .66, .1, "cloth", a, .04, 9, vary=0); self.box(-.33, .38, 0, .3, .24, .09, "cloth", b, .04, 9, rz=35, vary=0); self.box(.33, .38, 0, .3, .24, .09, "cloth", b, .04, 9, rz=-35, vary=0)
    def football(self, x, z, r=.17, y=0):
        self.ball(x, y + r, z, r, col="#fbfbf6", n=8, gloss=.4)
        for a, b in ((0, 1.2), (1.6, .5), (3.1, .9), (4.6, .4), (2.3, 2)): d = np.array([math.cos(a) * math.cos(b), math.sin(b), math.sin(a) * math.cos(b)]); self.ball(x + d[0] * r * .8, y + r + d[1] * r * .8, z + d[2] * r * .8, r * .3, col="#1f242c", n=5)
    def flagpole(self, x, z, h=4, col=KIT1, y=0, w=1.4):
        self.stick((x, y, z), (x, y + h, z), .067, col="#f4f1ea", n=4); self.ball(x, y + h, z, .1, col="#e6c36a", n=6, gloss=.8)
        P, N, U, F = [], [], [], []; n = 6
        for j in (0, 1):
            for i in range(n + 1): t = i / n; P.append((x + .04 + t * w, y + h - .12 - (1 - j) * w * .6 - t * t * .15, z + math.sin(t * 6) * .14 * t)); N.append((-.3 * math.cos(t * 6), 0, 1)); U.append((t, j * .6))
        for i in range(n): F += [(i, i + 1, i + n + 2), (i, i + n + 2, i + n + 1)]
        self.add(P, N, U, F, "cloth", col, vary=0); self.add(P, -np.array(N), U, [f[::-1] for f in F], "cloth", col, vary=0)
    def lamp(self, x, z, h=2.6):
        self.tube(x, 0, z, .12, .3, .08, 8, col="#2e3a40"); self.stick((x, 0, z), (x, h, z), .05, col="#2e3a40"); self.ball(x, h + .12, z, .19, col="#ffe9b8", n=8, glow=1); self.tube(x, h + .24, z, .24, .12, .03, 8, col="#2e3a40"); self.lamps.append([x, h, z, 3.4])
    def pie(self, x, y, z, r=1.):
        """What it is all for."""
        if r < .5: self.tube(x, y, z, r * .8, r * .45, r, 8, col="#c98a3f", top=False); self.ball(x, y + r * .4, z, r * 1.08, col="#e8b25f", n=8, sy=.42, half=True, gloss=.35); return
        self.tube(x, y, z, r * .8, r * .42, r, 20, col="#c98a3f", rows=1, top=False)
        for i in range(20): a = i / 20 * 6.2832; self.ball(x + math.cos(a) * r, y + r * .44, z + math.sin(a) * r, r * .17, col="#e0a552", n=6)
        self.ball(x, y + r * .4, z, r * .98, col="#e8b25f", n=18, sy=.34, half=True, gloss=.35)
        for a in (.4, 1.45, 2.5): self.box(x + 0, y + r * .7, z, r * .1, r * .06, r * .5, "paint", "#7a431c", .02, 9, ry=math.degrees(a))
    def planter(self, x, z, w=1.2, d=.5, ry=0):
        with self.at(x, 0, z, ry):
            self.box(0, 0, 0, w, .4, d, "plank", "#a8744a", .04)
            for i in range(int(w / .22)): self.ball(-w / 2 + .15 + i * .22, .48, self.r.uniform(-.08, .08), .17, "wild", "#4f7d34", 6, lump=.3); self.ball(-w / 2 + .15 + i * .22, .62, self.r.uniform(-.1, .1), .075, col=[KIT1, "#f6d24a", "#fff6e6"][i % 3], n=5)
    def bench(self, x, z, ry=0, w=1.6, col="#a8744a"):
        with self.at(x, 0, z, ry):
            for i in range(3): self.box(0, .42, -.18 + i * .17, w, .06, .14, "plank", col, .02, 9); 
            for i in range(2): self.box(0, .62 + i * .2, -.3, w, .14, .05, "plank", col, .02, 9)
            for s in (-1, 1): self.box(s * w * .4, 0, -.05, .08, .42, .5, "paint", "#3b434b", .02, 9); self.box(s * w * .4, .4, -.33, .07, .55, .06, "paint", "#3b434b", .02, 9)
    # ── finish
    def done(self, foot, rays=56):
        P, N, U, C, X = (np.concatenate(a) for a in (self.P, self.N, self.U, self.C, self.X)); F = np.concatenate(self.F); tree = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(int(i) for i in f) for f in F])
        g = np.arange(rays) + .5; ph = np.arccos(1 - 2 * g / rays); th = np.pi * (1 + 5 ** .5) * g; D = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], 1)
        def look(p, n, far=7.):
            tot = got = 0.
            for d in D:
                c = float(d @ n)
                if c <= .02: continue
                tot += c; o = Vector(p + n * .03); hit = tree.ray_cast(o, Vector(d), far)[0]
                if hit is not None: got += c * .13
                elif d[1] < -.02: t = -o.y / d[1]; got += c * (.42 if t < 0 or t > 1.2 else .3 + .1 * t)
                else: got += c * (.8 + .25 * d[1])
            return got / max(tot, 1e-6)
        X = X.astype(float); X[:, 1] *= np.clip([1 if x >= 32 else look(p, n) for p, n, x in zip(P, N, X[:, 0])], 0, 1)
        # what it takes from the grass round its feet
        w, d = foot; E = 1.6; nx, nz = int((2 * w + 2 * E) / .5), int((2 * d + 2 * E) / .5); gx, gz = np.linspace(-w - E, w + E, nx + 1), np.linspace(-d - E, d + E, nz + 1); up = np.array([0, 1., 0]); A = np.zeros((nz + 1, nx + 1))
        U2 = D[D[:, 1] > .05]
        for j, z in enumerate(gz):
            for i, x in enumerate(gx): A[j, i] = sum(v[1] for v in U2 if tree.ray_cast(Vector((x, .01, z)), Vector(v), 6.)[0] is not None) / U2[:, 1].sum()
        edge = np.minimum(1, np.minimum.outer(np.minimum(gz + d + E, d + E - gz), np.minimum(gx + w + E, w + E - gx)) / .9); A = 1 - (1 - A) * np.clip(edge, 0, 1)
        own = X[:, 0] < 32; new = np.cumsum(own) - 1; cut = lambda F: new[F[own[F[:, 0]]]] if len(F) else F  # the real things travel on their own (refs)
        F2 = np.concatenate([f for f, b in zip(self.F, self.big) if b > .42] or [np.zeros((0, 3), int)]); top = float(P[:, 1].max()); lo, hi = P.min(0), P.max(0); P, N, U, C, X, F, F2 = P[own], N[own], U[own], C[own], X[own], cut(F), cut(F2)
        return dict(refs=self.refs, P=P, N=N, U=U, C=C, X=X, F=F, shade=A, box=(w + E, d + E), top=top, fans=self.fans, lamps=self.lamps, shuts=self.shuts, F2=F2)
