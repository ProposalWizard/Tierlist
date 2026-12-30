"""tools/mb/art/body.py: sculpting for everything that moves (28 Dec 2026).

A body is one smooth lump of clay, not balls stuck together: shapes flow into each other (`join`), get cut (`cut`) and
grooved, then the skin is wrapped in a mesh, thinned, painted, and given the soft shade where things meet.
Here the axes are the game's: x forward, y up, z to the side. `save` writes every part into one small file for the game.
"""
import json, math, os, struct, numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
import kit
from kit import rgb, mix, smooth, tile
PI = math.pi; F = np.float32
A = lambda *v: np.asarray(v, F)
def turn(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    return (np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])).astype(F)
# ── shapes: each gives, for many points at once, how far they are from its skin ──
def egg(c, r, m=None):
    c, r = A(*c), A(*(r if np.ndim(r) else (r,) * 3))
    def f(p): q = p - c; q = q @ m if m is not None else q; k = np.sqrt(((q / r) ** 2).sum(1)); g = np.sqrt(((q / (r * r)) ** 2).sum(1)) + 1e-9; return k * (k - 1) / g
    return f
def rod(a, b, r0, r1=None):
    a, b = A(*a), A(*b); r1 = r0 if r1 is None else r1; d = b - a; l = float((d * d).sum()) + 1e-9
    def f(p): t = np.clip(((p - a) @ d) / l, 0, 1); return np.linalg.norm(p - a - t[:, None] * d, axis=1) - (r0 + (r1 - r0) * t)
    return f
def path(pts, rad, sub=5, flat=None):
    """A thick line through points; rad is a list from start to end. flat = (axis, how much thinner that way)."""
    p = np.asarray(pts, float); n = len(p); t = np.linspace(0, n - 1, (n - 1) * sub + 1); i = np.clip(np.floor(t).astype(int), 0, n - 2); f_ = (t - i)[:, None]; g = lambda k: p[np.clip(i + k, 0, n - 1)]
    q = (0.5 * (2 * g(0) + (g(1) - g(-1)) * f_ + (2 * g(-1) - 5 * g(0) + 4 * g(1) - g(2)) * f_ ** 2 + (3 * g(0) - g(-1) - 3 * g(1) + g(2)) * f_ ** 3)).astype(F); r = np.interp(t, np.linspace(0, n - 1, len(rad)), rad).astype(F)
    mr = max(rad); lo_, hi_ = q.min(0) - mr, q.max(0) + mr
    def f(P):
        far = np.linalg.norm(np.maximum(np.maximum(lo_ - P, P - hi_), 0), axis=1); o = far + 0.02; near = far < 0.1
        if near.any(): o[near] = g_(P[near])
        return o
    def g_(P):
        s = np.ones(3, F); 
        if flat: s[flat[0]] = 1 / flat[1]
        o = np.full(len(P), 9, F); X = P * s; Q = q * s
        for k in range(len(q) - 1): d = Q[k + 1] - Q[k]; u = np.clip(((X - Q[k]) @ d) / (float(d @ d) + 1e-9), 0, 1); o = np.minimum(o, np.linalg.norm(X - Q[k] - u[:, None] * d, axis=1) - (r[k] + (r[k + 1] - r[k]) * u))
        return o * (flat[1] if flat else 1)
    return f
def ring(c, R, r, m=None, sq=1.0, wave=None):
    c = A(*c)
    def f(p): q = p - c; q = q @ m if m is not None else q; a = np.arctan2(q[:, 2], q[:, 0]); k = r * (1 + (wave(a, q) if wave else 0)); return np.hypot(np.hypot(q[:, 0], q[:, 2]) - R, q[:, 1] / sq) * min(1, sq) - k * min(1, sq)
    return f
def box(c, h, r, m=None):
    c, h = A(*c), A(*h) - r
    def f(p): q = p - c; q = q @ m if m is not None else q; d = np.abs(q) - h; return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(1), 0) - r
    return f
def turned(prof, c=(0, 0, 0), m=None, r=0.0):
    """A shape turned on a wheel: prof = [(radius, height)…] from bottom to top, closed at the axis."""
    c = A(*c); P = np.asarray(prof, float); t = np.linspace(0, len(P) - 1, (len(P) - 1) * 5 + 1); i = np.clip(np.floor(t).astype(int), 0, len(P) - 2); u = (t - i)[:, None]; g = lambda k: P[np.clip(i + k, 0, len(P) - 1)]; q = 0.5 * (2 * g(0) + (g(1) - g(-1)) * u + (2 * g(-1) - 5 * g(0) + 4 * g(1) - g(2)) * u ** 2 + (3 * g(0) - g(-1) - 3 * g(1) + g(2)) * u ** 3); q[:, 0] = np.maximum(q[:, 0], 0); q = np.vstack([[0, q[0, 1]], q, [0, q[-1, 1]]]).astype(F)
    def f(p):
        x = p - c; x = x @ m if m is not None else x; w = np.stack([np.hypot(x[:, 0], x[:, 2]), x[:, 1]], 1); d = np.full(len(w), 99, F); ins = np.zeros(len(w), bool)
        for a, b in zip(q[:-1], q[1:]):
            e = b - a; v = w - a; k = np.clip((v @ e) / (float(e @ e) + 1e-12), 0, 1)[:, None]; d = np.minimum(d, np.linalg.norm(v - k * e, axis=1)); c1 = (a[1] > w[:, 1]) != (b[1] > w[:, 1]); 
            if a[1] != b[1]: ins ^= c1 & (w[:, 0] < (b[0] - a[0]) * (w[:, 1] - a[1]) / (b[1] - a[1]) + a[0])
        return np.where(ins, -d, d) - r
    return f
def blade(a, d, L, W, th=0.03, up=(0, 1, 0), curl=0.4, fold=0.25, tip=1.2):
    """A thick leaf from a, going along d, bending away from `up`: round, with a rib pressed in."""
    a = A(*a); d = np.asarray(d, float); d /= np.linalg.norm(d); u = np.asarray(up, float); s = np.cross(d, u); s /= np.linalg.norm(s) + 1e-9; u = np.cross(s, d); M = np.stack([d, u, s], 1).astype(F)
    def f(p):
        q = (p - a) @ M; x = np.clip(q[:, 0] / L, 0, 1); w = W * np.sin(PI * np.clip(x, 0.0, 1) ** (1 / tip) * 0.96 + 0.06) ** 0.8 + 0.004; y = q[:, 1] + curl * L * x ** 2 - fold * np.abs(q[:, 2]); t = th * (0.35 + 0.65 * np.sqrt(np.clip(1 - (q[:, 2] / (w * 1.05)) ** 2, 0, 1))) - th * 0.35 * np.exp(-(q[:, 2] / (W * 0.13)) ** 2)
        dx = np.maximum(np.maximum(-q[:, 0], q[:, 0] - L), 0); dz = np.maximum(np.abs(q[:, 2]) - w, 0); return np.sqrt(dx ** 2 + dz ** 2 + np.maximum(np.abs(y) - t, 0) ** 2) - 0.006 + np.where((dx == 0) & (dz == 0), np.minimum(np.abs(y) - t, 0), 0)
    return f
def shell(prof, th, wob=None):
    """A thin turned wall: a jacket, a skirt, a pot."""
    q = np.asarray(prof, F)
    def f(p):
        w = np.stack([np.hypot(p[:, 0], p[:, 2]), p[:, 1]], 1); d = np.full(len(w), 9, F)
        for a, b in zip(q[:-1], q[1:]): e = b - a; v = w - a; k = np.clip((v @ e) / (float(e @ e) + 1e-12), 0, 1)[:, None]; d = np.minimum(d, np.linalg.norm(v - k * e, axis=1))
        return d - th - (wob(p) if wob else 0)
    return f
def join(*fs_, k=0.05):
    def f(p):
        o = fs_[0](p)
        for g in fs_[1:]: b = g(p); h = np.maximum(k - np.abs(o - b), 0) / k; o = np.minimum(o, b) - h * h * k * 0.25
        return o
    return f
def cut(a, b, k=0.02):
    def f(p): x, y = a(p), -b(p); h = np.maximum(k - np.abs(x - y), 0) / k; return np.maximum(x, y) + h * h * k * 0.25
    return f
def bump(a, g):
    return lambda p: a(p) - g(p)
def mirror(f): return lambda p: f(np.stack([p[:, 0], p[:, 1], np.abs(p[:, 2])], 1))
NEAT = os.environ.get("NEAT") == "1"  # the clean look (30 Dec 2026): no mottling, no bumps, crisp edges between colours, lighter shade in the corners
def rough(p, f=6, o=3, seed=0): return kit.fbm(p, f, 1 if NEAT else o, seed).astype(F)
def fuzz(p, f=6, o=3, seed=0): return np.zeros(len(p), F) if NEAT else rough(p, f, o, seed)
def crisp(f, v, t, col, h, rounds=2, far=0.13, most=1.6):
    """Cuts the triangles smaller where two colours meet, so a spot has an edge and not a blur. Never more than `most` times the triangles: the sharpest changes come first."""
    n0 = len(t)
    for _ in range(rounds):
        nr = grad(f, v, h * 0.6); nr /= np.linalg.norm(nr, axis=1)[:, None] + 1e-9; c = np.clip(np.asarray(col(v, nr)), 0, 1) ** (1 / 2.2); e = np.sort(np.stack([t, np.roll(t, -1, 1)], 2), 2); L = np.linalg.norm(v[e[..., 0]] - v[e[..., 1]], axis=2); D = np.abs(c[e[..., 0]] - c[e[..., 1]]).max(2); cutit = (D > far) & (L > h * 0.55)
        if not cutit.any(): break
        room = int((most * n0 - len(t)) * 0.5)
        if room <= 0: break
        if cutit.sum() / 2 > room / 1.5: q = np.sort((D / L)[cutit])[::-1]; cutit &= D / L >= q[min(int(room * 1.33), len(q) - 1)]
        k, inv = np.unique(e[cutit], axis=0, return_inverse=True); mid = (v[k[:, 0]] + v[k[:, 1]]) / 2; g = grad(f, mid, h * 0.6); g /= np.linalg.norm(g, axis=1)[:, None] + 1e-9; mid = mid - g * np.clip(f(mid), -h, h)[:, None]; m = np.full(t.shape, -1); m[cutit] = len(v) + inv.ravel(); v = np.concatenate([v, mid.astype(F)]); T = [t[(m < 0).all(1)]]
        for i in range(3):
            a, b, c_ = t[:, i], t[:, (i + 1) % 3], t[:, (i + 2) % 3]; x, y, z = m[:, i], m[:, (i + 1) % 3], m[:, (i + 2) % 3]
            q = (x >= 0) & (y < 0) & (z < 0); T += [np.stack([a, x, c_], 1)[q], np.stack([x, b, c_], 1)[q]]; q = (x >= 0) & (y >= 0) & (z < 0); T += [np.stack([x, b, y], 1)[q], np.stack([a, x, y], 1)[q], np.stack([a, y, c_], 1)[q]]
        q = (m >= 0).all(1); a, b, c_ = t[q].T; x, y, z = m[q].T; T += [np.stack(k3, 1) for k3 in ((a, x, z), (x, b, y), (z, y, c_), (x, y, z))]; t = np.concatenate(T)
    return v, t

PARTS = {}; FINE = [1.0]; GENTLE = [False]  # GENTLE: thins a skin slowly and lays every corner back on the shape: no spikes between fingers
def grad(f, v, e): return np.stack([f(v + A(*(e if i == j else 0 for j in range(3)))) - f(v - A(*(e if i == j else 0 for j in range(3)))) for i in range(3)], 1)
def skin(f, lo, hi, n=96):
    """Wrap the skin of f in a fine mesh."""
    lo, hi = A(*lo), A(*hi); h = float((hi - lo).max()) / n; g = [np.arange(lo[i], hi[i] + h, h, dtype=F) for i in range(3)]; X = np.stack(np.meshgrid(*g, indexing="ij"), -1).reshape(-1, 3); d = np.concatenate([f(X[i:i + 200000]) for i in range(0, len(X), 200000)]).reshape([len(q) for q in g]); v, t, _, _ = marching_cubes(d, 0.0, spacing=(h,) * 3); return (v + lo).astype(F), t[:, ::-1].astype(np.int64), h
def sculpt(name, f, lo, hi, col, tris=1500, n=96, ao=1.0, reach=0.1, around=None, tint="#3a2050"):
    """Make one part. col(p, n) gives its colour. around = something else that throws shade on it."""
    v, t, h = skin(f, lo, hi, n); assert len(v), name + ": nothing there"
    tris = int(tris * FINE[0] * (1.6 if NEAT and name.startswith(("cinder.cold", "cinder.hot")) else 1)) # those two lie on each other, so they keep the same triangles
    if len(t) > tris: v, t = fs.simplify(v, t.astype(np.int32), target_count=tris, agg=3 if GENTLE[0] else 4); v = v.astype(F)
    if GENTLE[0]:
        for _ in range(3): g = grad(f, v, h * 0.5); q = (g * g).sum(1)[:, None] + 1e-9; v = (v - g / np.sqrt(q) * np.clip(f(v)[:, None] * h / np.sqrt(q), -h * 0.7, h * 0.7)).astype(F)
    if NEAT: ao *= 0.6; reach *= 1.2
    if NEAT and callable(col) and not name.startswith(("cinder.cold", "cinder.hot")): v, t = crisp(f, v, t, col, h)
    nr = grad(f, v, h * 0.6); nr /= np.linalg.norm(nr, axis=1)[:, None] + 1e-9; w = f if around is None else (lambda p: np.minimum(f(p), around(p)))
    if np.einsum("ij,ij->i", np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), nr[t].mean(1)).sum() < 0: t = t[:, ::-1]
    s = np.zeros(len(v))
    for k in range(1, 6): q = reach * k / 5; s += np.clip(q - w(v + nr * q), 0, q) / q * (0.62 ** k)
    if GENTLE[0]: # soft shade, not blotches
        e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
        for _ in range(4): s = 0.4 * s + 0.6 * np.bincount(e[:, 0], s[e[:, 1]], len(v)) / np.maximum(np.bincount(e[:, 0], minlength=len(v)), 1)
    c = np.asarray(col(v, nr) if callable(col) else rgb(col) * np.ones((len(v), 1))); s = np.clip(s * 0.9 * ao, 0, 0.85)[:, None]; c = c * (1 - s) + c * rgb(tint) * 2.2 * s * 0.55; add(name, v, nr, c, t); return v, nr, c, t
def add(name, v, n, c, t):
    p = PARTS.setdefault(name, dict(v=[], n=[], c=[], t=[], k=0)); p["v"].append(v); p["n"].append(n); p["c"].append(np.clip(c, 0, 1)); p["t"].append(np.asarray(t) + p["k"]); p["k"] += len(v)
def slab(name, mid, half, col, b=0.03):
    """A box with its edges taken off: 44 triangles, for things there are hundreds of."""
    m, h = np.array(mid, F), np.array(half, F); V, N, T = [], [], []
    def face(pts, n):
        pts = np.array(pts, F); n = np.array(n, F); n = n / np.linalg.norm(n); k = len(V); V.extend(pts); N.extend([n] * len(pts))
        for i in range(1, len(pts) - 1): T.append((k, k + i, k + i + 1) if np.dot(np.cross(pts[i] - pts[0], pts[i + 1] - pts[0]), n) > 0 else (k, k + i + 1, k + i))
    for a in range(3):
        u, w = (a + 1) % 3, (a + 2) % 3
        for s in (1, -1):
            q = []
            for i, j in ((1, 1), (-1, 1), (-1, -1), (1, -1)): p = np.zeros(3, F); p[a] = s * h[a]; p[u] = i * (h[u] - b); p[w] = j * (h[w] - b); q.append(p)
            n = np.zeros(3); n[a] = s; face(q, n)
            for r in (1, -1):
                q = []
                for e, f in ((1, 0), (-1, 0), (-1, 1), (1, 1)): p = np.zeros(3, F); p[w] = e * (h[w] - b); p[a] = s * (h[a] - (b if f else 0)); p[u] = r * (h[u] - (0 if f else b)); q.append(p)
                n = np.zeros(3); n[a] = s; n[u] = r; face(q, n)
    for i in (1, -1):
        for j in (1, -1):
            for k in (1, -1): g = np.array((i, j, k), F); face([g * (h - b * (1 - e)) for e in np.eye(3, dtype=F)], g)
    v, n = np.array(V, F) + m, np.array(N, F); add(name, v, n, np.asarray(col(v, n) if callable(col) else rgb(col) * np.ones((len(v), 1))), T)
def grid(name, P, c, wrap=False, two=False):
    """A sheet of points (nv, nu, 3): leaves, eyes, cloth."""
    nv, nu = P.shape[:2]; q = kit.quads(nu, nv, wrap); t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); v = P.reshape(-1, 3).astype(F); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros_like(v); [np.add.at(n, t[:, i], fn) for i in range(3)]; n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12; add(name, v, n, np.broadcast_to(np.asarray(c, float).reshape(-1, 3) if np.ndim(c) > 1 else c, v.shape), t)
def eye(name, at, r, iris=("#0f6f8f", "#4fd0e0"), look=(0.0, 0.0), m=None, white="#ffffff", size=0.62, ink="#1a1230", squash=0.45):
    """An eye looking along +x: white, a rim, a coloured ring that is lighter at the foot, a pupil and two lights in it."""
    rx, ry, rz = r; edge = [0, 0.3, 0.52, 0.56, 0.84, 0.9, 1.0]; I = size; R = []
    for a, b in zip(edge[:-1], edge[1:]): R += list(np.linspace(a * I, b * I, 2))
    R = np.array(R + list(np.linspace(I, 1.0, 6)) + list(np.linspace(1.0, 1.0, 2))); nu = 28; a = np.arange(nu) / nu * 2 * PI; Rr, An = np.meshgrid(R, a, indexing="ij"); u, w = Rr * np.sin(An), Rr * np.cos(An); k = np.clip(1 - Rr / I, 0, 1); u2, w2 = u + look[1] * np.clip(1 - (Rr / 1) ** 3, 0, 1), w + look[0] * np.clip(1 - (Rr / 1) ** 3, 0, 1)
    x = np.sqrt(np.clip(1 - np.minimum(np.hypot(u2, w2), 1) ** 2, 0, 1)) ** 0.8 * rx; x[-1] = -rx * 0.6; P = np.stack([x, u2 * ry, w2 * rz], -1)
    seg = np.repeat(np.arange(6), 2); seg = np.concatenate([seg, np.full(8, 9)]); v = np.clip(0.5 - u / I * 0.62, 0, 1); C = np.zeros(P.shape); W = mix("#c8d4ee", white, np.clip(1.15 - 0.55 * np.clip(u, 0, 1) ** 1.6 - 0.12 * Rr, 0, 1)); ir = mix(iris[0], iris[1], v ** 1.2) * (0.86 + 0.16 * np.sin(An * 17))[..., None]
    for i, s in enumerate(seg): C[i] = rgb(ink) if s in (0, 1) else ir[i] if s in (2, 3) else rgb(ink) if s in (4, 5) else W[i]
    M = m if m is not None else np.eye(3); P = P @ M.T + A(*at); grid(name, P, C, True)
    for du, dw, q in ((0.36, 0.2, 0.3), (-0.34, -0.24, 0.14)):
        rr, an = np.meshgrid(np.linspace(0, 1, 3), np.arange(12) / 12 * 2 * PI, indexing="ij"); U, Wd = (du + rr * np.sin(an) * q * 1.2) * I + look[1], (dw + rr * np.cos(an) * q) * I + look[0]; X = np.sqrt(np.clip(1 - U * U - Wd * Wd, 0, 1)) ** 0.8 * rx + 0.004 * (1 - rr ** 2) + 0.002; G = np.stack([X, U * ry, Wd * rz], -1) @ M.T + A(*at); grid(name, G, np.full((*G.shape[:2], 3), 1.0), True)
def order(v, t):
    """Neighbours next to each other: the file packs smaller and the graphics chip works less."""
    k = np.lexsort((np.round((v[t].mean(1)[:, 2] - v[:, 2].min()) * 14) , np.round((v[t].mean(1)[:, 0]) * 14), np.round(v[t].mean(1)[:, 1] * 22))); t = t[k]; _, i = np.unique(t.ravel(), return_index=True); o = t.ravel()[np.sort(i)]; m = np.zeros(len(v), int); m[o] = np.arange(len(o)); return o, m[t]
def save(path):
    """path without an ending: writes path.bin and the packed path.gz.bin."""
    import gzip; head, blob = {}, b""; tot = 0; step = lambda a, m: np.diff(a.astype(np.int64), axis=0, prepend=np.zeros((1, a.shape[1]), np.int64)) & m
    for k, p in PARTS.items():
        v, n, c, t = (np.concatenate(p[q]) for q in "vnct"); o, t = order(v, t); v, n, c = v[o], n[o], c[o]; assert len(v) < 65536, k
        lo, hi = v.min(0), v.max(0); s = np.maximum(hi - lo, 1e-6); V = step(np.round((v - lo) / s * 4095), 65535); N = step(np.round(np.clip(n, -1, 1) * 31) * 4, 255); K = step(np.round(np.clip(c, 0, 1) ** (1 / 2.2) * 85) * 3, 255); T = step(t.reshape(-1, 1), 65535)[:, 0]
        cols = [x for j in range(3) for x in (V[:, j] & 255, V[:, j] >> 8)] + [N[:, j] for j in range(3)] + [K[:, j] for j in range(3)] + [T & 255, T >> 8]; head[k] = [len(blob), len(v), len(T), *[round(float(x), 5) for x in (*lo, *s)]]; blob += b"".join(x.astype("u1").tobytes() for x in cols); tot += len(t)
        if p.get("w"): w = step(np.concatenate(p["w"])[o], 255); assert len(w) == len(v), k; head[k].append(len(blob)); blob += b"".join(w[:, j].astype("u1").tobytes() for j in range(3)) # which two joints it follows, and how much of the second
    j = json.dumps(head, separators=(",", ":")).encode(); b = struct.pack("<I", len(j)) + j + blob; z = gzip.compress(b, 9, mtime=0); open(path + ".bin", "wb").write(b); open(path + ".gz.bin", "wb").write(z); print(path, len(head), "parts", tot, "triangles", len(b) // 1024, "KB, packed", len(z) // 1024, "KB")
def _one(f): PARTS.clear(); f(); return dict(PARTS)
def together(path, jobs):
    """Every job in its own process (4 at once), all in one file."""
    from multiprocessing import get_context
    with get_context("fork").Pool(4) as p:
        got = p.map(_one, jobs, 1)
    PARTS.clear(); [PARTS.update(g) for g in got]; save(path)
