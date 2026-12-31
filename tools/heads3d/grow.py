"""HAIR THAT IS PART OF THE HEAD (Dec 2026): solid shapes added to his own model, one mesh, one picture, no new draws.
A shell of curls (an afro, a curly top) and tubes (locs, braids, clumps of long hair) grown from the scalp that sculpt.py `close` painted.
Their colour is one small patch in an empty corner of his picture: up the patch = how light (a crevice is dark, a tip is light), along it
= how much the piece swings when he moves (0 at the root; toon/shader.ts uSway reads it from there, so no extra data in the file)."""
import numpy as np
from raster import *
PATCH = 40   # texels a side, in the 1024 picture

def sm(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Grow:
    def __init__(g, h, seed=1):
        g.h = h; g.rng = np.random.default_rng(seed); g.P, g.UV, g.I = [], [], []; g.balls = []; g.n = 0; g.n0 = len(h.P)
        used = texmap(h.D, h.S, ymin=-9)[2] >= 0; k = PATCH + 6; c = np.pad(used.astype(int), ((1, 0), (1, 0))).cumsum(0).cumsum(1)
        free = np.argwhere(c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k] == 0); assert len(free), 'no empty corner in the picture'
        r, q = free[len(free) // 2] // 2 * 2 + 4; g.box = (q, r); h.patch = [round((q + 2) / h.S, 6), round((r + 2) / h.S, 6), round((PATCH - 4) / h.S, 6)]; h.patchpx = (q, r)
        head = h.P[:, 1] > h.eyeY - .13; g.surf = h.P[head]; g.sn = h.N[head]
    def uv(g, sway, light):
        x, y, w = g.h.patch; return np.stack([x + np.clip(sway, 0, 1) * w, y + np.clip(light, 0, 1) * w], -1)
    def add(g, P, uv, I): g.P.append(P); g.UV.append(uv); g.I.append(np.asarray(I) + g.n); g.n += len(P)
    def shell(g, freq, outer, grown, rough=.004, light=(.15, .95)):
        """a closed shell of facets round the head: outer(dirs) its place, grown(points) 0..1 where there is hair (0 = tucked inside the skull)"""
        h = g.h; V, F = geodesic(freq); V = V @ turn(g.rng); c0 = np.array([0, h.eyeY + .045, .037]); O = outer(V)
        d = np.linalg.norm(O[:, None] - g.surf[None], axis=2) if len(O) * len(g.surf) < 2e7 else None; s = d.argmin(1); q = grown(g.surf[s], s)
        E = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); m = q.copy()
        for _ in range(2): a = np.zeros(len(V)); k = np.zeros(len(V)); np.add.at(a, E[:, 0], m[E[:, 1]]); np.add.at(k, E[:, 0], 1); m = .5 * m + .5 * a / np.maximum(k, 1)
        q = np.minimum(q, sm(.45, .9, m))
        IN = c0 + (g.surf[s] - c0) * .93; b = g.rng.random(len(V)) - .5; n = O - c0; n /= np.linalg.norm(n, axis=1)[:, None]
        P = IN + (O + n * (b * 2 * rough)[:, None] - IN) * q[:, None]; hid = q < .04; F = F[~hid[F].all(1)]
        g.add(P, g.uv(np.zeros(len(V)), light[0] + (light[1] - light[0]) * (b + .5)), F)
    def tube(g, path, rad, sides=5, flat=1., light=.6, sway=None, rib=0., up=None, ball=0., grain=.28):
        """a solid tapering piece along a path: closed at the tip, its root inside the head. flat < 1: a ribbon-like clump. rib: a plait's bumps"""
        path = np.asarray(path, float); n = len(path); T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
        a = np.array([0, 0, 1.]) if up is None else up; A = np.cross(T, a); A /= np.linalg.norm(A, axis=1)[:, None] + 1e-9; B = np.cross(T, A)
        ang = np.arange(sides) / sides * 2 * np.pi + g.rng.random() * 6; P, L, S = [], [], []; sway = np.zeros(n) if sway is None else sway; jit = g.rng.random((n, sides)) - .5
        for i in range(n - 1):
            r = rad[i] * (1 + (rib if i % 2 else -rib)); P.append(path[i] + r * (np.cos(ang)[:, None] * A[i] + flat * np.sin(ang)[:, None] * B[i])); L.append(light + grain * jit[i] + (.22 if i % 2 else -.22) * (rib > 0) - .35 * (i == 0)); S.append(np.full(sides, sway[i]))
        P.append(path[-1:]); L.append(np.array([light + .15])); S.append(sway[-1:]); F = []
        for i in range(n - 2):
            for k in range(sides): a0, a1 = i * sides + k, i * sides + (k + 1) % sides; F += [(a0, a1, a0 + sides), (a1, a1 + sides, a0 + sides)]
        t = (n - 1) * sides
        for k in range(sides): F.append((t - sides + k, t - sides + (k + 1) % sides, t))
        if ball: V = np.vstack(P); D = V - V.mean(0); g.balls.append((g.n, D / (np.linalg.norm(D, axis=1)[:, None] + 1e-9), ball))   # (lit as one round thing, not facet by facet)
        g.add(np.vstack(P), g.uv(np.concatenate(S), np.concatenate(L)), np.array(F))   # (as listed they face OUT: turned round here until 30 Dec 2026, and every loc, curl and lock was seen from its inside)
    def roots(g, ok, gap, front=None):
        """places on the scalp, evenly spread (no two nearer than gap), the front ones first"""
        s = np.where(ok)[0]; o = g.rng.permutation(s); o = o if front is None else o[np.argsort(-front[o], kind='stable')]; out = []
        P, I = g.h.P, g.h.I; f = I[ok[I].all(1)]; f = f[np.linalg.norm(np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]), axis=1).argsort()[::-1]]
        w = g.rng.dirichlet((1, 1, 1), (len(f), 14)); C = np.einsum('fkc,fcd->fkd', w, P[f]).reshape(-1, 3); C = C[g.rng.permutation(len(C))]
        for c in C:
            if all(((c - q) ** 2).sum() > gap * gap for q in out): out.append(c)
        return np.array(out)
    def fall(g, root, way, length, r, steps=5, drop=.45, out=.012, neck=True):
        """a piece hanging from its root: out of the scalp, over, then down, never through the head or the neck"""
        h = g.h; c0 = np.array([0, h.eyeY + .045, .037]); d = (root - c0) / np.linalg.norm(root - c0); p = root - d * .006; path = [p.copy()]; v = d * .55 + way; v /= np.linalg.norm(v); st = length / steps
        for i in range(steps):
            p = p + v * st; v = v * (1 - drop) + np.array([0, -1., 0]) * drop; v /= np.linalg.norm(v)
            for _ in range(3):
                k = ((g.surf - p) ** 2).sum(1).argmin(); a = (p - g.surf[k]) @ g.sn[k]
                if a < r + .002: p = p + g.sn[k] * (r + .002 - a)
            path.append(p.copy())
        return np.array(path)
    def comb(g, root, way, length, floor, lift=.006, step=.022):
        """a clump lying along the head the way it is combed, then hanging straight once it is past the skull; stops at the floor height"""
        h = g.h; k = ((g.surf - root) ** 2).sum(1).argmin(); p = root.copy(); path = [root - g.sn[k] * .005]; L = 0; v = np.asarray(way, float); v /= np.linalg.norm(v); down = np.array([0, -1., 0])
        while L < length and p[1] > floor:
            back = sm(.0, -.05, p[2]) * .75 + .25 * sm(.02, .10, abs(p[0])) * sm(.12, .02, p[2]); v = v * (1 - back * .5) + down * back * .5
            d2 = ((g.surf - p) ** 2).sum(1); q = np.argsort(d2)[:6]; w = 1 / (d2[q] + 1e-5); w /= w.sum(); n = w @ g.sn[q]; n /= np.linalg.norm(n) + 1e-9; c = w @ g.surf[q]
            v = v - n * (v @ n); v /= np.linalg.norm(v) + 1e-9; p = p + v * step; gap = (p - c) @ n; want = lift * min(1, (L + step) / .04)
            if gap < want or p[1] > h.eyeY - .02: p = p + n * (want - gap)
            path.append(p.copy()); L += step
        P = np.array(path); m = max(5, min(8, len(P))); s = np.concatenate([[0], np.linalg.norm(np.diff(P, axis=0), axis=1).cumsum()]); return np.stack([np.interp(np.linspace(0, s[-1], m), s, P[:, c]) for c in range(3)], 1)
    def done(g):
        h = g.h; q, r = h.patchpx; n0 = len(h.P); P = np.vstack(g.P); I = np.vstack(g.I) + n0; print('hair', len(I), 'triangles')
        hj = h.D['meta']['joints'].index('Head'); J = np.zeros((len(P), 4), h.J.dtype); J[:, 0] = hj; W = np.zeros((len(P), 4), h.W.dtype); W[:, 0] = 1
        h.P = np.vstack([h.P, P]); h.N = np.vstack([h.N, np.zeros_like(P) + [0, 1, 0]]); h.UV = np.vstack([h.UV, np.vstack(g.UV)]); h.J = np.vstack([h.J, J]); h.W = np.vstack([h.W, W]); h.I = np.vstack([h.I, I]); h.grown = n0; h.balls = [(n0 + a, D, k) for a, D, k in g.balls]

def plug(h, al, w):
    """pinholes: a few tiny triangles of the old hair had a speck of picture of their own, too small to be painted. They take the patch's colour."""
    P, h.I = h.P, h.I.copy(); I = h.I.copy(); _, ids = np.unique(np.round(P, 5), axis=0, return_inverse=True); ids = ids.reshape(-1); a = h.at(al); m = np.zeros(ids.max() + 1); np.maximum.at(m, ids, a); s = m.copy()
    E = np.vstack([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); E = ids[np.vstack([E, E[:, ::-1]])]
    for _ in range(2): t = np.zeros(len(m)); k = np.zeros(len(m)); np.add.at(t, E[:, 0], s[E[:, 1]]); np.add.at(k, E[:, 0], 1); s = t / np.maximum(k, 1)
    c = h.UV[I].mean(1); low = np.minimum(h.at(al, c), a[I].min(1)) < .45; T = np.where(low & (s[ids[I]].min(1) > .8))[0]
    n = len(P); v = I[T].reshape(-1); h.P = np.vstack([P, P[v]]); h.N = np.vstack([h.N, h.N[v]]); h.J = np.vstack([h.J, h.J[v]]); h.W = np.vstack([h.W, h.W[v]]); h.UV = np.vstack([h.UV, w.uv(np.zeros(len(v)), np.full(len(v), .5))]); h.I[T] = n + np.arange(len(v)).reshape(-1, 3); print('plugged', len(T)); return len(v)

def turn(rng):
    q, _ = np.linalg.qr(rng.normal(size=(3, 3))); return q * np.sign(np.linalg.det(q))
def geodesic(n):
    """a ball of 20 n² even triangles"""
    t = (1 + 5 ** .5) / 2; v = np.array([(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)], float)
    f = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    P, F = [], []
    for a, b, c in f:
        k = {}
        for i in range(n + 1):
            for j in range(n + 1 - i): k[i, j] = len(P); P.append((v[a] * (n - i - j) + v[b] * i + v[c] * j) / n)
        for i in range(n):
            for j in range(n - i):
                F.append((k[i, j], k[i + 1, j], k[i, j + 1]))
                if i + j < n - 1: F.append((k[i + 1, j], k[i + 1, j + 1], k[i, j + 1]))
    P = np.array(P); P /= np.linalg.norm(P, axis=1)[:, None]; u, inv = np.unique(np.round(P, 6), axis=0, return_inverse=True); return u, inv.reshape(-1)[np.array(F)]
