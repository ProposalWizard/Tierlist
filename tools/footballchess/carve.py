"""A little carving bench. A shape is a function that says how far a point is from the wood; shapes are melted
together with soft joins, then turned into a mesh with its own smooth normals and its own shade (how much sky
reaches each point). Numbers only: needs numpy, nothing else. y is up, +z is the way he faces, 1 = one square."""
import numpy as np
def V(*a): return np.array(a, float)
def ball(c, r): c = V(*c); return lambda p: np.linalg.norm(p - c, axis=-1) - r
def egg(c, r, rot=None):
    c, r = V(*c), V(*r); R = np.eye(3) if rot is None else rot
    def f(p): q = (p - c) @ R; k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return f
def limb(a, b, ra, rb=None):
    """a round stick from a to b, ra thick at a and rb at b"""
    a, b = V(*a), V(*b); rb = ra if rb is None else rb; ba = b - a; L = ba @ ba
    def f(p): h = np.clip(((p - a) @ ba) / L, 0, 1); return np.linalg.norm(p - a - h[..., None] * ba, axis=-1) - (ra + (rb - ra) * h)
    return f
def bend(pts, rs):
    return join(*[limb(pts[i], pts[i + 1], rs[i], rs[i + 1]) for i in range(len(pts) - 1)], k=.01)
def box(c, h, r=.02, rot=None):
    c, h = V(*c), V(*h) - r; R = np.eye(3) if rot is None else rot
    def f(p): q = np.abs((p - c) @ R) - h; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
    return f
def ring(y, R, r, x=0, z=0, sq=1):
    def f(p): a = np.hypot(p[..., 0] - x, p[..., 2] - z) - R; return np.hypot(a, (p[..., 1] - y) / sq) * min(1, sq) - r
    return f
def turned(prof, r=.012, x=0, z=0):
    """turned on a lathe: prof = [(radius, height), ...] from the foot up"""
    P = np.array([(0, prof[0][1])] + list(prof) + [(0, prof[-1][1])], float)
    def f(p):
        q = np.stack([np.hypot(p[..., 0] - x, p[..., 2] - z), p[..., 1]], -1); d = np.full(q.shape[:-1], 1e9); s = np.ones(q.shape[:-1])
        for i in range(len(P)):
            a, b = P[i], P[(i + 1) % len(P)]; e = b - a; w = q - a; t = np.clip((w @ e) / max(e @ e, 1e-12), 0, 1); d = np.minimum(d, ((w - t[..., None] * e) ** 2).sum(-1))
            c1, c2, c3 = q[..., 1] >= a[1], q[..., 1] < b[1], e[0] * w[..., 1] > e[1] * w[..., 0]; s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
        return s * np.sqrt(d) - r
    return f
def melt(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def join(*fs, k=.05):
    def f(p):
        d = fs[0](p)
        for g in fs[1:]: d = melt(d, g(p), k)
        return d
    return f
def cut(a, *bs, k=.02):
    def f(p):
        d = a(p)
        for b in bs: d = -melt(-d, b(p), k)
        return d
    return f
def both(a, b): return lambda p: np.maximum(a(p), b(p))
def fat(a, r): return lambda p: a(p) - r
def turn(f, ax, deg, at=(0, 0, 0)):
    R, c = spin(ax, deg), V(*at); return lambda p: f((p - c) @ R + c)
def spin(ax, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a); return np.array({"x": [[1, 0, 0], [0, c, -s], [0, s, c]], "y": [[c, 0, s], [0, 1, 0], [-s, 0, c]], "z": [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])
def mirror(f): return lambda p: np.minimum(f(p), f(p * V(-1, 1, 1)))

def mesh(f, lo, hi, h=.0125, sky=None):
    """points, normals, shade 0..1, triangles"""
    lo, hi = V(*lo), V(*hi); n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]
    D = np.empty(n, np.float32)
    for i in range(n[0]): g = np.stack(np.meshgrid(ax[0][i:i + 1], ax[1], ax[2], indexing="ij"), -1); D[i] = f(g)[0]
    S = D < 0; c = tuple(m - 1 for m in n); cnt = np.zeros(c, np.int16); acc = np.zeros((*c, 3), np.float32)
    corner = lambda A, o: A[o[0]:o[0] + c[0], o[1]:o[1] + c[1], o[2]:o[2] + c[2]]
    for a in range(3):
        for u in (0, 1):
            for v in (0, 1):
                o = [0, 0, 0]; o[(a + 1) % 3], o[(a + 2) % 3] = u, v; e = o.copy(); e[a] = 1; d0, d1 = corner(D, o), corner(D, e); x = corner(S, o) != corner(S, e); t = np.where(x, d0 / np.where(x, d0 - d1, 1), 0); cnt += x
                for q in range(3): acc[..., q] += np.where(x, o[q] + (t if q == a else 0), 0)
    on = cnt > 0; ids = np.full(c, -1); ids[on] = np.arange(on.sum()); I = np.argwhere(on); P = lo + (I + acc[on] / cnt[on][:, None]) * h; F = []
    for a in range(3):
        b, d = (a + 1) % 3, (a + 2) % 3; sl = [slice(None)] * 3; sl[a] = slice(0, n[a] - 1); s2 = sl.copy(); s2[a] = slice(1, n[a]); A, B = S[tuple(sl)], S[tuple(s2)]; X = np.argwhere(A != B); X = X[(X[:, b] > 0) & (X[:, d] > 0) & (X[:, b] < c[b]) & (X[:, d] < c[d])]; ins = A[tuple(X.T)]
        def at(db, dd): Y = X.copy(); Y[:, b] -= db; Y[:, d] -= dd; return ids[tuple(Y.T)]
        q = np.stack([at(1, 1), at(0, 1), at(0, 0), at(1, 0)], 1); q[~ins] = q[~ins][:, ::-1]; F += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    F = np.concatenate(F); e = 2e-3; N = np.stack([f(P + d) - f(P - d) for d in np.eye(3) * e], -1); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
    for _ in range(2): P = P - N * f(P)[:, None] * .9
    return P, N, shade(sky or f, P, N), F
def shade(f, P, N, n=20, far=.42):
    """how much sky each point sees: short walks outwards through the shape"""
    r = np.random.default_rng(5); D = r.normal(size=(n, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; tot = np.zeros(len(P)); w = np.zeros(len(P))
    for d in D:
        q = d + N * 1.05; q /= np.linalg.norm(q, axis=1)[:, None] + 1e-9; vis = np.ones(len(P)); t = .02
        while t < far: dd = np.minimum(f(P + N * .006 + q * t), (P + q * t)[:, 1] + .01); vis = np.minimum(vis, np.clip(6 * dd / t + .5, 0, 1)); t *= 1.5
        k = .35 + .65 * np.clip(q[:, 1] * .5 + .5, 0, 1); tot += vis * k; w += k
    return np.clip(tot / w, 0, 1)
