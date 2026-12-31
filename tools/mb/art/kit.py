"""tools/mb/art/kit.py: the sculpting kit for Mo and Barry's painted layers (28 Dec 2026).

Mikey: "you can tell so easily because everything is built using shapes … it doesn't look like it's built by a human
that's put loads of effort into it." So nothing here is a ball or an oval on its own: a leaf has a rib, veins, a cup and a
ruffled edge; a pot has a rim, a chip and a stain; a tree is thousands of leaves on boughs. Photographed in Blender in soft
sunlight, then used by the game as pictures.

Units are the game's tiles. X right, Z up, the camera looks along +Y.
"""
import bpy, math, numpy as np
from mathutils import noise, Vector

PI = math.pi
def RS(n): return np.random.RandomState(int(abs(n)))
def rgb(h):
    h = h.lstrip("#"); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def mix(a, b, k):
    a = rgb(a) if isinstance(a, str) else np.asarray(a, float); b = rgb(b) if isinstance(b, str) else np.asarray(b, float); k = np.asarray(k, float)[..., None]; return a * (1 - k) + b * k
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rot(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
def facing(d, up=(0, 0, 1)):
    """A turn that puts +Z along d."""
    d = np.asarray(d, float); d = d / (np.linalg.norm(d) + 1e-9); u = np.asarray(up, float); x = np.cross(u, d); n = np.linalg.norm(x); x = np.array([1., 0, 0]) if n < 1e-4 else x / n; return np.stack([x, np.cross(d, x), d], 1)
def fbm(p, f=1.0, o=4, seed=0.0):
    """Soft noise, -1 to 1, for many points at once."""
    q = np.asarray(p, float) * f + seed * 17.3; out = np.zeros(len(q)); a = 0.5
    for _ in range(o): out += a * vnoise(q); q = q * 2.03 + 7.7; a *= 0.5
    return out
_P = np.random.RandomState(5).rand(64, 64, 64) * 2 - 1
def vnoise(q):
    i = np.floor(q).astype(int); f = q - i; f = f * f * (3 - 2 * f); r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1): r = r + _P[(i[:, 0] + dx) & 63, (i[:, 1] + dy) & 63, (i[:, 2] + dz) & 63] * (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
    return r

def tile(x, z, W, n, o=5, seed=0.0):
    """Soft noise that joins up every W tiles, both ways. n = lumps across one W."""
    out = np.zeros(x.size); a = 0.5; X, Z = x.ravel() / W, z.ravel() / W
    for k in range(o):
        c = n * 2 ** k; u, v = X * c, Z * c; i, j = np.floor(u).astype(int), np.floor(v).astype(int); f, g = u - i, v - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g); s = int(seed * 7 + k * 3) & 63; h = lambda di, dj: _P[(i + di) % c & 63, (j + dj) % c & 63, (s + ((i + di) % c >> 6) * 5 + ((j + dj) % c >> 6) * 11) & 63]; out += a * (h(0, 0) * (1 - f) * (1 - g) + h(1, 0) * f * (1 - g) + h(0, 1) * (1 - f) * g + h(1, 1) * f * g); a *= 0.5
    return out.reshape(x.shape)

class Bag:
    """Everything made of one stuff, gathered into one mesh."""
    all = {}
    def __init__(s, stuff): s.stuff, s.v, s.f, s.c, s.n = stuff, [], [], [], 0
    @staticmethod
    def of(stuff):
        if stuff not in Bag.all: Bag.all[stuff] = Bag(stuff)
        return Bag.all[stuff]
    def add(s, v, f, c):
        v = np.asarray(v, float).reshape(-1, 3); c = np.asarray(c, float); c = np.broadcast_to(c, v.shape) if c.ndim == 1 else c.reshape(-1, 3)
        s.v.append(v); s.f.append(np.asarray(f, int) + s.n); s.c.append(c); s.n += len(v)
_F = {}
def quads(nu, nv, wrap=False):
    k = (nu, nv, wrap)
    if k not in _F:
        a = np.arange(nu * nv).reshape(nv, nu)
        if wrap: a = np.concatenate([a, a[:, :1]], 1)
        _F[k] = np.stack([a[:-1, :-1], a[:-1, 1:], a[1:, 1:], a[1:, :-1]], -1).reshape(-1, 4)
    return _F[k]
def put(stuff, P, c, m=None, at=(0, 0, 0), s=1.0, wrap=False):
    """P is (nv, nu, 3)."""
    nv, nu = P.shape[:2]; v = P.reshape(-1, 3) * s
    if m is not None: v = v @ m.T
    Bag.of(stuff).add(v + np.asarray(at, float), quads(nu, nv, wrap), np.asarray(c).reshape(-1, 3) if np.ndim(c) > 1 else c)

# ── the pieces ──
def leaf(L=1, W=0.4, cup=0.3, curl=0.6, ruf=0.05, veins=6, seed=0, lo="#2f7d32", hi="#6fc04a", rib="#c9e89a", nu=17, nv=25, shape=0.8, tip=1.0, fold=7.0, lobes=0.0):
    """A leaf growing up +Z, its face towards -Y: a rib, sunk veins, puffed between them, a cup, a curl and a wavy edge."""
    r = RS(seed); u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); au = np.abs(u)
    w = W * np.sin(PI * np.clip(v, 0, 1) ** shape) ** 0.72 * (1 - 0.25 * (1 - tip) * v) + 0.03 * W * (1 - v)
    if lobes: w = w * (1 - lobes * (0.5 + 0.5 * np.cos(v * PI * 2 * 3.5)) * smooth(0.02, 0.2, v))
    a = curl * v ** 1.6; y, z = np.cumsum(np.sin(a), 0) * L / nv, np.cumsum(np.cos(a), 0) * L / nv
    x = u * w; d = cup * w * (1 - np.cos(au * 1.35)) * 1.6
    s = v * veins - au * 1.15; fr = s - np.floor(s) - 0.5; line = np.exp(-(fr / 0.13) ** 2) * smooth(0.02, 0.12, au) * smooth(1.02, 0.55, au); mid = np.exp(-(u / 0.07) ** 2)
    puff = (1 - line) * (1 - mid) * smooth(1, 0.6, au)
    edge = ruf * au ** 3 * np.sin(v * fold * 2 * PI + u * 1.5 + r.rand() * 6.28 + (u > 0) * 1.9) * np.sin(PI * np.clip(v * 1.02, 0, 1)) + ruf * 0.5 * au ** 4 * np.sin(v * fold * 4.7 * PI + r.rand() * 6)
    h = 0.018 * L * puff - d + edge * L - 0.012 * L * mid
    P = np.stack([x, -y + h * np.cos(a), z + h * np.sin(a)], -1)
    k = np.clip(0.18 + 0.62 * v + 0.2 * au + 0.12 * (r.rand() - 0.5) + 0.1 * np.sin(v * 9 + seed), 0, 1); c = mix(lo, hi, k); c = c * (1 - 0.18 * line[..., None]) + 0; c = mix(c.reshape(-1, 3), rib, (np.maximum(mid * (1 - v * 0.55), line * 0.32)).reshape(-1)).reshape(nv, nu, 3)
    return P, c
def tube(pts, rad, c="#6aa84a", c2=None, n=10, stuff="stem", bumps=0.0, seed=0, sub=6):
    p = np.asarray(pts, float); m = len(p); t = np.linspace(0, m - 1, (m - 1) * sub + 1); i = np.clip(np.floor(t).astype(int), 0, m - 2); f = (t - i)[:, None]; g = lambda k: p[np.clip(i + k, 0, m - 1)]
    q = 0.5 * (2 * g(0) + (g(1) - g(-1)) * f + (2 * g(-1) - 5 * g(0) + 4 * g(1) - g(2)) * f ** 2 + (3 * g(0) - g(-1) - 3 * g(1) + g(2)) * f ** 3)
    rr = np.interp(t, np.linspace(0, m - 1, len(np.atleast_1d(rad))), np.atleast_1d(rad)); d = np.gradient(q, axis=0); P = []; X = None
    for k in range(len(q)):
        z = d[k] / (np.linalg.norm(d[k]) + 1e-9); X = np.cross([0, 1, 0.01], z) if X is None else X - z * np.dot(X, z); X = X / (np.linalg.norm(X) + 1e-9); Y = np.cross(z, X); a = np.arange(n) / n * 2 * PI; P.append(q[k] + rr[k] * (np.cos(a)[:, None] * X + np.sin(a)[:, None] * Y))
    P = np.array(P)
    if bumps: P += (P - q[:, None]) * (fbm(P.reshape(-1, 3), 3, 3, seed).reshape(P.shape[:2]) * bumps)[..., None]
    k = np.linspace(0, 1, len(q))[:, None] * np.ones((1, n)); put(stuff, P, mix(c, c2 or c, k), wrap=True); return q
def lathe(prof, c, stuff="clay", n=48, m=None, at=(0, 0, 0), s=1, wob=0.0, lob=0, lobd=0.0, seed=0, sub=5, col=None):
    p = np.asarray(prof, float); t = np.linspace(0, len(p) - 1, (len(p) - 1) * sub + 1); i = np.clip(np.floor(t).astype(int), 0, len(p) - 2); f = (t - i)[:, None]; g = lambda k: p[np.clip(i + k, 0, len(p) - 1)]; q = 0.5 * (2 * g(0) + (g(1) - g(-1)) * f + (2 * g(-1) - 5 * g(0) + 4 * g(1) - g(2)) * f ** 2 + (3 * g(0) - g(-1) - 3 * g(1) + g(2)) * f ** 3); q[:, 0] = np.maximum(q[:, 0], 0)
    a = np.arange(n) / n * 2 * PI; R = q[:, :1] * (1 - lobd * np.abs(np.cos(a * lob / 2)) ** 6 if lob else np.ones(n)); P = np.stack([R * np.cos(a), R * np.sin(a), q[:, 1:] * np.ones(n)], -1)
    if wob: P += (fbm(P.reshape(-1, 3), 2.2 / max(1e-6, p.max()), 3, seed).reshape(P.shape[:2]) * wob)[..., None] * np.stack([np.cos(a), np.sin(a), 0 * a], -1)
    put(stuff, P, col(P) if col else (rgb(c) if isinstance(c, str) else c), m, at, s, True)
def stone(at, r, c, seed, sq=(1, 0.8, 0.8), stuff="stone", rough=0.16):
    n = 28; u, v = np.meshgrid(np.arange(n) / n * 2 * PI, np.linspace(0.001, PI - 0.001, 18)); d = np.stack([np.sin(v) * np.cos(u), np.sin(v) * np.sin(u), np.cos(v)], -1); q = np.sign(d) * np.abs(d) ** 0.82; k = 1 + fbm(d.reshape(-1, 3), 1.3, 3, seed).reshape(u.shape) * rough * 3; P = q * k[..., None] * np.asarray(sq) * r; z = fbm(d.reshape(-1, 3), 3, 3, seed + 4).reshape(u.shape); put(stuff, P, mix(c, mix(c, "#ffffff", 0.35), np.clip(0.4 + z + d[..., 2] * 0.35, 0, 1)), rot(0, seed % 1.0 - 0.5, 0), at, 1, True)
def foliage(boughs, n, size, lo, hi, seed=0, stuff="leaf", droop=0.35, round_=0.5):
    """A crown: leaves laid like shingles over a set of boughs (x, y, z, rx, ry, rz), lit ones on top, dark in the gaps."""
    r = RS(seed); B = np.asarray(boughs, float); w = (B[:, 3] * B[:, 5]) ** 1.0; b = B[r.choice(len(B), n, p=w / w.sum())]; d = r.normal(size=(n, 3)); d[:, 2] = np.abs(d[:, 2]) * 1.15 - 0.42; d[:, 1] = -np.abs(d[:, 1]) * 0.9 + 0.25 * r.rand(n); d /= np.linalg.norm(d, axis=1)[:, None]; k = 0.72 + 0.36 * r.rand(n) ** 0.5; p = b[:, :3] + d * b[:, 3:6] * k[:, None]
    inn = np.min(np.stack([np.sqrt((((p - q[:3]) / q[3:6]) ** 2).sum(1)) for q in B], 1), 1); keep = inn > 0.7; p, d, k = p[keep], d[keep], k[keep]; n = len(p)
    out = d * np.array([1, 1, 0.35]) + np.array([0, -0.35, -droop]) + r.normal(size=(n, 3)) * 0.3; out /= np.linalg.norm(out, axis=1)[:, None]; nor = d + r.normal(size=(n, 3)) * 0.3; x = np.cross(out, nor); x /= np.linalg.norm(x, axis=1)[:, None] + 1e-9; nor = np.cross(x, out)
    sz = size * (0.7 + 0.6 * r.rand(n)); t = np.array([[0, 0, 0], [-0.3, 0.32, 0.03], [0, 0.36, -0.06], [0.3, 0.32, 0.03], [-0.27, 0.68, 0.0], [0, 0.72, -0.05], [0.27, 0.68, 0.0], [0, 1.05, -0.16]]); V = p[:, None] + sz[:, None, None] * (t[None, :, :1] * x[:, None] * (0.8 + round_ * 0.6) + t[None, :, 1:2] * out[:, None] + t[None, :, 2:3] * nor[:, None])
    F = np.array([[0, 2, 1, 1], [0, 3, 2, 2], [1, 2, 5, 4], [2, 3, 6, 5], [4, 5, 7, 7], [5, 6, 7, 7]]); zt = (p[:, 2] - p[:, 2].min()) / (np.ptp(p[:, 2]) + 1e-6); q = np.clip(0.1 + 0.5 * zt + 0.35 * d[:, 2] + (k - 0.9) * 1.2 + r.normal(size=n) * 0.11, 0, 1); c = mix(lo, hi, q); c = np.repeat(c[:, None], 8, 1) * (1 + 0.1 * t[None, :, 1:2]); Bag.of(stuff).add(V, (F[None] + np.arange(n)[:, None, None] * 8).reshape(-1, 4), c)
def board(x0, z0, w, h, y, th, c, seed=0, top="flat", tilt=0.0, stuff="wood", along="z"):
    """A plank with softened edges, a grain you can see and a slightly uneven cut."""
    r = RS(seed); nu, nv = 11, 22; u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); e = np.abs(u); ht = np.ones(nu) * h
    if top == "point": ht = h - np.abs(np.linspace(-1, 1, nu)) * w * 0.55
    if top == "round": ht = h - (1 - np.sqrt(np.clip(1 - np.linspace(-1, 1, nu) ** 2 * 0.96, 0, 1))) * w * 0.5
    X = u * w / 2 * (1 + 0.03 * np.sin(v * 7 + seed)); Z = v * ht; g = fbm(np.stack([u * 3 + seed, v * 0.7 * h / w, 0 * u], -1).reshape(-1, 3), 2.4, 4, seed).reshape(u.shape); bev = np.minimum(smooth(1, 0.8, e), np.minimum(smooth(0, 0.03, v), smooth(1, 0.965, v))); Y = -th / 2 * (0.55 + 0.45 * bev) - g * 0.03 * w; F = np.stack([X, Y, Z], -1); K = np.stack([X, -Y * 0 + th / 2, Z], -1); m = rot(0, tilt, 0) if along == "z" else rot(0, PI / 2 + tilt, 0)
    cc = mix(c, mix(c, "#2a1408", 0.55), np.clip(np.abs(np.sin(g * 9 + u * 2)) ** 6 * 0.55 + 0.25 * (g < -0.25), 0, 1)); cc = cc * (0.86 + 0.28 * r.rand()); put(stuff, F, cc, m, (x0, y, z0)); put(stuff, K[:, ::-1], cc[:, ::-1], m, (x0, y, z0))
    ring = np.concatenate([F[0], F[1:, -1], F[-1, -2::-1], F[-2:0:-1, 0]]); rk = np.concatenate([K[0], K[1:, -1], K[-1, -2::-1], K[-2:0:-1, 0]]); rc = np.concatenate([cc[0], cc[1:, -1], cc[-1, -2::-1], cc[-2:0:-1, 0]]); put(stuff, np.stack([ring, rk]), np.stack([rc, rc]) * 0.85, m, (x0, y, z0), 1, True)
def nail(x, y, z, r=0.03): lathe([[0, 0.5], [0.8, 0.35], [1, 0]], "#8a8f98", "metal", 12, rot(PI / 2), (x, y, z), r)

# ── things that grow ──
GREEN = ("#1f7a2e", "#5fc23e", "#cdeea0")
def cabbage(x, y, z, s=1, seed=0, pal=("#1f7f4a", "#86d468", "#effad2"), n=15):
    """A tight heart of leaves folded over each other, inside a skirt of big wavy ones."""
    r = RS(seed); R = 0.52
    for i in range(9):  # the heart: each leaf lies on the ball and laps the next one
        a0 = i * 2.39996 + r.rand(); w = 1.25 - i * 0.03; nu, nv = 25, 25; u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); an = a0 + u * w * np.sin(PI * (0.12 + 0.86 * v) ** 0.8) ** 0.6; ph = -0.85 + v * (2.1 + 0.16 * (i % 3)); f = v * 6 - np.abs(u) * 1.5; f = f - np.floor(f) - 0.5; ln = np.exp(-(f / 0.12) ** 2) * smooth(0.04, 0.2, np.abs(u)) * smooth(1, 0.6, np.abs(u)); md = np.exp(-(u / 0.06) ** 2); q = R * (1 + 0.022 * i + 0.02 * (1 - ln) * (1 - md) + 0.05 * smooth(0.75, 1, np.abs(u)) * (1 + 0.6 * np.sin(v * 21 + i)) + 0.05 * smooth(0.85, 1, v)); P = np.stack([q * np.cos(ph) * np.cos(an), q * np.cos(ph) * np.sin(an), q * np.sin(ph) * 0.95 + R * 0.86], -1); c = mix(pal[0], pal[1], np.clip(0.5 + 0.5 * v + 0.2 * np.abs(u) + 0.08 * i - 0.2, 0, 1)); c = mix(c.reshape(-1, 3), pal[2], np.maximum(md * 0.85, ln * 0.5).reshape(-1)).reshape(nv, nu, 3); put("leaf", P, c, None, (x, y, z), s)
    for i in range(n):
        k = i / (n - 1); a = i * 2.39996 + r.rand() * 0.3; o = 0.95 - 0.6 * k; P, c = leaf(1.12 - 0.16 * k, 0.56, 0.42, -0.15 + 0.95 * (1 - k), 0.075, 6, seed * 31 + i, *pal, 29, 35, 0.6, 1, 4.2); d = np.array([math.cos(a), math.sin(a), 0]); put("leaf", P, c * (0.8 + 0.3 * k), rot(0, 0, a + PI / 2) @ rot(o, 0, 0), (x + d[0] * 0.16 * s, y + d[1] * 0.16 * s, z + 0.04 * s), s)
def tomato(at, r, ripe=1.0, seed=0):
    q = RS(seed); base = mix("#8fbf3a", "#e6261c", np.array(ripe)); hi = mix("#b8d85a", "#ff5a34", np.array(ripe)); m = rot(q.rand() * 0.5 - 0.1, q.rand() * 0.5 - 0.25, q.rand() * 6)
    lathe([[0, 0.62], [0.22, 0.7], [0.6, 0.74], [0.95, 0.42], [1.04, 0], [0.86, -0.46], [0.45, -0.74], [0, -0.8]], None, "fruit", 60, m, at, r, 0.05, 6, 0.045, seed, 6, lambda P: mix(base, hi, np.clip(0.5 + P[..., 2] * 0.4 + 0.2 * np.sin(P[..., 0] * 3), 0, 1)))
    for i in range(6): P, c = leaf(0.95, 0.13, 0.4, 1.9 + q.rand() * 0.5, 0.05, 2, seed + i, "#2f7d2a", "#6fbf3a", "#a8d870", 7, 12); put("leaf", P, c, m @ rot(0, 0, i * PI / 3 + q.rand() * 0.2) @ rot(0.95), np.asarray(at) + m @ np.array([0, 0, 0.66 * r]), r)
    tube([np.asarray(at) + m @ np.array([0, 0, 0.6 * r]), np.asarray(at) + m @ np.array([0.05 * r, 0, 0.95 * r]), np.asarray(at) + m @ np.array([0.25 * r, 0, 1.3 * r])], [0.1 * r, 0.07 * r], "#4f9a3a", n=7)
def spray(at, d, L, seed, pal=GREEN, lob=0.45, n=7, wide=0.3):
    """A leaf made of leaves on one stalk, like a tomato's."""
    r = RS(seed); d = np.asarray(d, float) / np.linalg.norm(d); at = np.asarray(at, float); side = np.cross(d, [0, -1, 0.3]); side /= np.linalg.norm(side) + 1e-9; pts = [at + d * L * k + np.array([0, 0, -0.32 * L * k * k]) for k in np.linspace(0, 1, 6)]; q = tube(pts, [0.028 * L, 0.012 * L], "#5fa63e", n=6)
    for i in range(n):
        k = 1.0 if i == n - 1 else 0.3 + 0.6 * (i // 2) / max(1, (n - 1) // 2 - 0.5); sd = 0 if i == n - 1 else (1 if i % 2 else -1); p = q[min(len(q) - 1, int(k * (len(q) - 1)))]; dd = d * (0.55 if sd else 1) + side * sd * 0.95 + np.array([0, -0.12, -0.35 * k]) + r.normal(size=3) * 0.12; l = L * (0.42 if sd else 0.5) * (1.1 - 0.2 * k); P, c = leaf(l, l * wide, 0.35, 0.8 + r.rand() * 0.5, 0.05, 5, seed * 7 + i, *pal, 13, 19, 0.75, 1, 3, lob); m = facing(dd, (0, -1, 0.6)); m = np.stack([m[:, 0], -np.cross(m[:, 2], m[:, 0]) * -1, m[:, 2]], 1); put("leaf", P, c, m, p)
def sunflower(x, y, z, h, s=1, seed=0, lean=0.0, look=(-0.15, -1, 0.12)):
    r = RS(seed); top = np.array([x + lean, y - 0.1 * s, z + h]); tube([(x, y, z), (x + lean * 0.2 - 0.05 * s, y, z + h * 0.4), (x + lean * 0.7, y, z + h * 0.8), top + np.array([0, 0.16 * s, 0.05 * s]), top], [0.075 * s, 0.06 * s, 0.05 * s], "#4f9a3a", "#7cc04a", 12, bumps=0.15)
    for i in range(4):
        k = 0.22 + 0.17 * i; a = (1 if i % 2 else -1); P, c = leaf(0.72 * s, 0.34 * s, 0.3, 1.25, 0.05, 6, seed + i * 3, "#24803a", "#6cc444", "#d6f0a0", 19, 25, 0.6); put("leaf", P, c, facing((a, -0.35, 0.5), (0, -1, 0.7)), (x + lean * k * 0.6, y - 0.04, z + h * k))
    m = facing(look, (0, 0, 1)); m = np.stack([m[:, 0], m[:, 1], m[:, 2]], 1)
    for ring, (n, L, o) in enumerate([(21, 0.62, 1.42), (18, 0.55, 1.2)]):
        for i in range(n): a = (i + ring * 0.5) / n * 2 * PI + r.rand() * 0.08; P, c = leaf(L * s * (0.9 + 0.2 * r.rand()), 0.105 * s, 0.4, -0.45 + r.rand() * 0.5, 0.02, 3, seed + i + ring * 50, "#f08a10", "#ffd21e", "#ffc010", 7, 13, 0.85); put("petal", P, c, m @ rot(0, 0, a) @ rot(-o + PI, 0, 0) @ rot(0, 0, PI) if False else m @ rot(0, 0, a) @ rot(o - 0.06 * r.rand()), top + m @ np.array([math.sin(a) * 0.34 * s, -math.cos(a) * 0.34 * s, 0.03 * s * ring]))
    lathe([[0, 0.1], [0.2, 0.13], [0.36, 0.09], [0.43, 0.0], [0.3, -0.12], [0, -0.16]], "#5a2f12", "seed", 40, m, top, s)
    for i in range(150): a, q = i * 2.39996, 0.4 * math.sqrt(i / 150); lathe([[0, 1], [0.6, 0.6], [0.75, 0]], mix("#3a1c0a", "#c9812a", np.array(smooth(0.18, 0.4, q))), "seed", 6, m, top + m @ np.array([math.cos(a) * q * s, math.sin(a) * q * s, (0.135 - 0.3 * q * q) * s]), 0.026 * s, sub=2)
def pot(x, y, z, r, h, c="#c4613a", seed=0, m=None, moss=True):
    prof = [[0, 0.02], [0.62, 0.0], [0.66, 0.03], [0.7, 0.2], [0.86, 0.72], [0.87, 0.74], [1.0, 0.75], [1.02, 0.78], [1.03, 0.96], [1.0, 1.0], [0.94, 1.0], [0.9, 0.96], [0.87, 0.8], [0.8, 0.7], [0, 0.66]]
    def col(P):
        n = fbm(P.reshape(-1, 3), 2.6, 4, seed).reshape(P.shape[:2]); k = mix(c, mix(c, "#ffd9b0", 0.45), np.clip(0.35 + n * 1.3, 0, 1)); w = np.clip(smooth(0.05, 0.4, n + 0.35 - P[..., 2] * 0.8), 0, 1) * 0.55; return mix(k.reshape(-1, 3), "#7f9a5a" if moss else "#e8d8c0", w.reshape(-1)).reshape(P.shape)
    p = np.asarray(prof, float); p[:, 0] *= r; p[:, 1] *= h; lathe(p, None, "clay", 64, m, (x, y, z), 1, 0.012 * r, seed=seed, col=col)
def grass(cx, n, w, h, z, y0, y1, lo, hi, seed=0, hang=0.0, zf=None):
    """Blades in tufts. hang: how much they fall over the front edge."""
    r = RS(seed); m = max(1, n // 9); tx = cx + (r.rand(m) - 0.5) * w; ty = y0 + (y1 - y0) * r.rand(m); th = 0.65 + 0.7 * r.rand(m); i = r.randint(0, m, n); a = r.normal(size=n) * 0.55; x = tx[i] + a * 0.09 + r.normal(size=n) * 0.03; y = ty[i] + r.normal(size=n) * 0.05; H = h * th[i] * (0.65 + 0.5 * r.rand(n)); fr = np.clip(1 - (y - y0) / 0.35, 0, 1) * hang; zz = z if zf is None else z + zf(x); K = 5; V = []; C = []; wd = 0.035 * (0.7 + 0.7 * r.rand(n)) * (h / 0.35) ** 0.4
    for k in range(K):
        t = k / (K - 1); bx = x + np.sin(a) * H * t ** 1.5 * 0.9; by = y - (0.18 + fr * 0.9) * H * t ** 1.4; bz = zz + H * (t - fr * 1.35 * t ** 2 - 0.12 * t ** 2); ww = wd * (1 - t ** 1.8) + 0.002
        for sd in (-1, 0, 1): V.append(np.stack([bx + sd * ww, by - (0.012 if sd == 0 else 0), bz], 1)); C.append(mix(lo, hi, np.clip(t * 0.9 + 0.1 * r.rand(n) + 0.12 * (sd == 0) - 0.12 + 0.18 * (th[i] - 1), 0, 1)))
    V = np.stack(V, 1); C = np.stack(C, 1); f = np.array([[k * 3 + j, k * 3 + j + 1, k * 3 + j + 4, k * 3 + j + 3] for k in range(K - 1) for j in (0, 1)]); Bag.of("leaf").add(V, (f[None] + np.arange(n)[:, None, None] * (K * 3)).reshape(-1, 4), C)

# ── stuffs, light and camera ──
STUFF = {  # rough, under-skin light, coat, see-through, bump size, bump depth
    "leaf": (0.42, 0.12, 0.25, 0.28, 22, 0.05), "petal": (0.45, 0.2, 0.15, 0.3, 14, 0.03), "stem": (0.45, 0.1, 0.2, 0, 18, 0.05), "fruit": (0.22, 0.14, 0.9, 0, 3, 0.02), "clay": (0.62, 0, 0.12, 0, 16, 0.12), "stone": (0.55, 0.04, 0.2, 0, 9, 0.14), "wood": (0.55, 0, 0.15, 0, 12, 0.08), "metal": (0.3, 0, 0.5, 0, 5, 0.02), "seed": (0.5, 0.05, 0.3, 0, 8, 0.04), "cloud": (0.95, 0.25, 0, 0, 1.4, 0.16), "earth": (0.8, 0.02, 0.05, 0, 14, 0.2), "paint": (0.35, 0, 0.6, 0, 9, 0.04), "glass": (0.1, 0, 1, 0, 1, 0), "field": (0.7, 0, 0, 0, 30, 0.1) }
def stuff(name):
    m = bpy.data.materials.get(name)
    if m: return m
    ro, ss, co, tr, bs, bd = STUFF[name]; m = bpy.data.materials.new(name)
    if hasattr(m, "use_nodes") and not m.node_tree: m.use_nodes = True
    N, K = m.node_tree.nodes, m.node_tree.links; b = next((n for n in N if n.type == "BSDF_PRINCIPLED"), None) or N.new("ShaderNodeBsdfPrincipled"); o = next(n for n in N if n.type == "OUTPUT_MATERIAL"); a = N.new("ShaderNodeVertexColor"); a.layer_name = "Col"; K.new(a.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = ro; b.inputs["Coat Weight"].default_value = co; b.inputs["Coat Roughness"].default_value = 0.18
    if name == "metal": b.inputs["Metallic"].default_value = 0.85
    if ss: b.inputs["Subsurface Weight"].default_value = ss; b.inputs["Subsurface Scale"].default_value = 0.12 if name != "cloud" else 0.8; b.inputs["Subsurface Radius"].default_value = (1, 1, 1) if name == "cloud" else (0.6, 0.9, 0.35)
    if bd: n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = bs; n.inputs["Detail"].default_value = 5; u = N.new("ShaderNodeBump"); u.inputs["Strength"].default_value = min(1, bd * 3); u.inputs["Distance"].default_value = bd * 0.3; g = N.new("ShaderNodeTexCoord"); K.new(g.outputs["Object"], n.inputs["Vector"]); K.new(n.outputs[0], u.inputs["Height"]); K.new(u.outputs[0], b.inputs["Normal"])
    if tr: t = N.new("ShaderNodeBsdfTranslucent"); x = N.new("ShaderNodeMixShader"); x.inputs[0].default_value = tr; K.new(a.outputs[0], t.inputs[0]); K.new(b.outputs[0], x.inputs[1]); K.new(t.outputs[0], x.inputs[2]); K.new(x.outputs[0], o.inputs[0])
    else: K.new(b.outputs[0], o.inputs[0])
    return m
def build(wrap=None):
    """Turn the bags into meshes. wrap = a width: everything is there again one width to each side, so the picture joins up."""
    for name, b in Bag.all.items():
        v, f, c = np.concatenate(b.v), np.concatenate(b.f), np.concatenate(b.c); me = bpy.data.meshes.new(name); tri = f[:, 2] == f[:, 3]; cnt = np.where(tri, 3, 4); loops = f.reshape(-1)[~np.stack([0 * tri, 0 * tri, 0 * tri, tri], 1).astype(bool).reshape(-1)]; me.vertices.add(len(v)); me.vertices.foreach_set("co", v.astype(np.float32).ravel()); me.loops.add(len(loops)); me.loops.foreach_set("vertex_index", loops.astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.concatenate([[0], np.cumsum(cnt)[:-1]]).astype(np.int32)); me.polygons.foreach_set("use_smooth", np.ones(len(f), bool)); me.update(calc_edges=True); me.validate(); a = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.concatenate([np.clip(c, 0, 1), np.ones((len(c), 1))], 1).astype(np.float32).ravel()); me.materials.append(stuff(name))
        for k in ((-1, 0, 1) if wrap else (0,)): o = bpy.data.objects.new(f"{name}{k}", me); o.location.x = k * (wrap or 0); bpy.context.collection.objects.link(o)
    Bag.all.clear()
def stage(sun=(-0.55, -0.75, 1.0), power=3.4, sky="#a9d4ff", fill=0.95, warm="#fff1d8", soft=0.12):
    bpy.ops.wm.read_factory_settings(use_empty=True); Bag.all.clear(); s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.render.film_transparent = True; s.view_settings.view_transform = "Standard"; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"; s.render.threads_mode = "AUTO"
    w = bpy.data.worlds.new("w"); s.world = w
    if not w.node_tree: w.use_nodes = True
    N, K = w.node_tree.nodes, w.node_tree.links; bg = next((n for n in N if n.type == "BACKGROUND"), None) or N.new("ShaderNodeBackground"); g = N.new("ShaderNodeTexCoord"); z = N.new("ShaderNodeSeparateXYZ"); r = N.new("ShaderNodeValToRGB"); K.new(g.outputs["Generated"], z.inputs[0]); m = N.new("ShaderNodeMath"); m.operation = "MULTIPLY_ADD"; m.inputs[1].default_value = 0.5; m.inputs[2].default_value = 0.5; K.new(z.outputs[2], m.inputs[0]); K.new(m.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].color = (*rgb("#7a8a4a"), 1); e[0].position = 0.35; e[1].color = (*rgb(sky), 1); e[1].position = 0.75; q = e.new(0.52); q.color = (*rgb("#fff4e0"), 1); K.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = fill; out = next((n for n in N if n.type == "OUTPUT_WORLD"), None) or N.new("ShaderNodeOutputWorld"); K.new(bg.outputs[0], out.inputs[0])
    l = bpy.data.lights.new("sun", "SUN"); l.energy = power; l.angle = soft; l.color = tuple(rgb(warm)); o = bpy.data.objects.new("sun", l); o.rotation_euler = Vector(sun).to_track_quat("Z", "Y").to_euler(); bpy.context.collection.objects.link(o)
def shoot(path, x0, x1, z0, z1, px, spp=48, tilt=0.0, persp=None):
    s = bpy.context.scene; c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); W, H = x1 - x0, z1 - z0; bpy.context.collection.objects.link(o); s.camera = o; cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    if persp: c.lens = persp; D = W * persp / 36; o.location = (cx, -D, cz + D * math.tan(tilt)); c.sensor_width = 36
    else: c.type = "ORTHO"; c.ortho_scale = max(W, H); o.location = (cx, -80 * math.cos(tilt), cz + 80 * math.sin(tilt))
    c.clip_end = 400; o.rotation_euler = (PI / 2 - tilt, 0, 0); s.render.resolution_x = px; s.render.resolution_y = round(px * H / W); s.render.resolution_percentage = 100; s.cycles.samples = spp; s.render.filepath = str(path); bpy.ops.render.render(write_still=True)
