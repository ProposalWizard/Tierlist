"""The ground of the 64 places (30 Dec 2026): real earth, rock, boards, iron, ice and cake, one for every place.
python grounds.py <out folder> <place> [more places]     KIB_FAST=1 for a rough look.
soil: what the ground is made of (8 x 8 tiles, joins itself every way), worked out as a height map and then lit from the upper left.
trim and cap: its edge and its rounded end, modelled and photographed like everything else. side: the shade at its ends. lawn: its top, going back."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, kit as K, pieces as Q; from kit import *; from pieces import *
from PIL import Image; from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
FAST = bool(os.environ.get("KIB_FAST")); N = 256 if FAST else 768; S8 = 8.0
sc = lambda h: np.array([int(h.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def mx(a, b, k): a = sc(a) if isinstance(a, str) else a; b = sc(b) if isinstance(b, str) else b; return a + (b - a) * np.asarray(k)[..., None]
G = (np.arange(N) + 0.5) / N * S8; X, Y = np.meshgrid(G, G[::-1]); n_ = lambda k, o=5, s=0, sx=1, sy=1: tile(X * sx, Y * sy, S8, k, o, s) * 2
wrapd = lambda d: (d + S8 / 2) % S8 - S8 / 2
def cells(pts, warp=0.0, seed=0, sx=1.0):
    """The nearest and second nearest of many points, on a sheet that meets itself."""
    P = np.concatenate([pts + np.array([i, j]) * S8 for i in (-1, 0, 1) for j in (-1, 0, 1)]) * np.array([1, sx]); q = np.stack([(X + warp * n_(6, 4, seed)).ravel(), ((Y + warp * n_(6, 4, seed + 4)) * sx).ravel()], -1); d, i = cKDTree(P).query(q, k=2, workers=1); return d[:, 0].reshape(X.shape), d[:, 1].reshape(X.shape), (i[:, 0] % len(pts)).reshape(X.shape)
def spread(n, seed):
    r = RS(seed); m = int(np.ceil(np.sqrt(n))); g = np.stack(np.meshgrid(np.arange(m), np.arange(m)), -1).reshape(-1, 2); return ((g + 0.5 + r.uniform(-0.42, 0.42, g.shape)) / m * S8) % S8
def light(h, c, up=0.9, gloss=0.0, ao=0.6):
    """Lights a height map (in tiles) from the upper left, with shade in its hollows."""
    p = N / S8; gx, gy = [np.gradient(np.pad(h, 2, mode="wrap") * p)[k][2:-2, 2:-2] for k in (1, 0)]; nz = 1 / np.sqrt(1 + gx ** 2 + gy ** 2); d = (0.45 * gx + 0.62 * gy) * nz + 0.64 * nz; w = lambda s: gaussian_filter(h, s * p, mode="wrap"); o = np.clip(1 - ao * np.clip((w(0.22) - h) * 3.2 + (w(0.07) - h) * 4, -0.25, 1), 0.25, 1.15); k = (0.42 + 0.9 * np.clip(d, 0, 2) * up) * o; r = c * k[..., None]
    if gloss: r = r + gloss * (np.clip(d, 0, 1.2) ** 9)[..., None] * np.array([1, 1, 0.98])
    return r
# ── what it is made of: each gives a height and a colour ── c: dark, light, and a third thing that lies in it
def loam(c, s, stones=90):
    h = n_(5, 5, s) * 0.10 + n_(26, 4, s + 1) * 0.05; col = mx(c[0], c[1], np.clip(0.42 + n_(4, 5, s + 2) * 0.7 + n_(40, 3, s) * 0.35, 0, 1)); r = RS(s)
    for i in range(stones): x, y, q = r.uniform(0, 8), r.uniform(0, 8), r.uniform(0.07, 0.3) ** 1.0 * (1 if i % 5 else 1.35); dx, dy = wrapd(X - x), wrapd(Y - y); a = r.uniform(0, 3); u, v = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a); e = (u / q) ** 2 + (v / q / r.uniform(0.6, 0.85)) ** 2 + 0.35 * n_(9, 2, i % 7); m = smooth(1.08, 0.86, e); h = np.where(e < 1.08, np.maximum(h, h * (1 - m) + m * (0.02 + q * 0.55 * np.sqrt(np.clip(1.08 - e, 0, 1)))), h - 0.03 * np.exp(-np.clip(e - 1, 0, 9) * 3)); col = col * (1 - m[..., None]) + mx(c[2], c[3], np.clip(r.uniform(0.2, 0.8) + n_(18, 3, i % 5) * 0.4, 0, 1)) * m[..., None]
    return h, col, 0
def rock(c, s, n=26, sx=1.25):
    d0, d1, i = cells(spread(n, s), 0.32, s, sx); e = d1 - d0; r = RS(s); t = r.uniform(-1, 1, 400)[i]; tx, ty = r.uniform(-1, 1, 400)[i], r.uniform(-1, 1, 400)[i]; f = n_(7, 5, s + 3); g = n_(30, 4, s + 5); q = smooth(0.0, 0.34, e + g * 0.03); h = q * 0.27 + t * 0.06 + f * 0.10 + g * 0.028 + 0.05 * (tx * np.sin(X) + ty * np.cos(Y)) * q; col = mx(c[0], c[1], np.clip(0.45 + t * 0.16 + f * 0.42 + g * 0.3, 0, 1)); col = col * (0.62 + 0.38 * smooth(0.0, 0.13, e))[..., None]
    if len(c) > 2: col = mx(col, c[2], np.clip(n_(3, 4, s + 9) * 1.3, 0, 0.55) * q)
    return h, col, 0
def strata(c, s, rows=9):
    w = n_(3, 4, s) * 0.55; v = Y * rows / S8 + w; j = np.floor(v); f = v - j; r = RS(s); T = r.uniform(-1, 1, 64); t = T[j.astype(int) % rows]; k = n_(5, 5, s + 2, 1, 1); g = n_(34, 3, s + 4); h = 0.2 * smooth(0, 0.16, f) * smooth(1, 0.72, f) + t * 0.07 + k * 0.08 + g * 0.025; col = mx(c[0], c[1], np.clip(0.45 + t * 0.32 + k * 0.4 + g * 0.2, 0, 1)); col = mx(col, c[2], np.clip(T[(j.astype(int) + 3) % rows] * 0.7, 0, 0.6)) if len(c) > 2 else col; return h, col * (0.6 + 0.4 * smooth(0, 0.14, f) * smooth(1, 0.9, f))[..., None], 0
def blocks(c, s, w=2.0, hh=1.0, gap=0.035, wear=0.12, chip=1.0):
    j = np.floor(Y / hh); o = (j % 2) * w / 2; i = np.floor(((X + o) % S8) / w); u, v = ((X + o) % w), Y % hh; g = n_(28, 4, s); f = n_(6, 5, s + 2); e = np.minimum(np.minimum(u, w - u), np.minimum(v, hh - v)) + (f * 0.05 + g * 0.022) * chip; z = np.sin(i * 12.99 + j * 78.2 + s) * 43758.5; z = z - np.floor(z); q = smooth(gap * 0.4, gap + wear, e); h = q * 0.17 + (z - 0.5) * 0.06 * q + f * 0.05 + g * 0.022; col = mx(c[0], c[1], np.clip(0.24 + 0.42 * z + f * 0.4 + g * 0.25, 0, 1))
    if len(c) > 2: col = mx(col, c[2], np.clip(n_(3, 4, s + 7) * 1.2, 0, 0.5))
    return h, col * (0.58 + 0.42 * smooth(0, gap + 0.05, e))[..., None], 0
bricks = lambda c, s: blocks(c, s, 1.0, 0.5, 0.03, 0.06, 0.5)
def planks(c, s, w=1.0):
    i = np.floor(X / w); u = X % w; z = np.sin(i * 45.1 + s) * 9999.7; z = z - np.floor(z); wv = tile(X * 1.0, Y * 0.0 + X * 0, S8, 8, 1, s) * 0; gr = tile(X * 1.0 + 0.0, ((Y * 1 + z * 3) % 8), S8, 8, 2, s) ; k = tile(X * 1.0, Y, S8, 4, 3, s + 3) * 2; L = np.sin((X * 46 + k * 9 + z * 40)) * 0.5 + 0.5; f = n_(5, 4, s + 2); e = np.minimum(u, w - u); y0 = (Y + z * 8) % 4; ends = np.minimum(y0, 4 - y0); ee = np.minimum(e, ends); q = smooth(0.0, 0.06, ee); h = q * 0.16 + (z - 0.5) * 0.06 + L * 0.02 + f * 0.03; col = mx(c[0], c[1], np.clip(0.2 + 0.35 * z + 0.2 * L + f * 0.45, 0, 1)); nail = np.minimum(np.hypot(u - 0.2, y0 - 0.25), np.hypot(u - w + 0.2, y0 - 0.25)); m = smooth(0.06, 0.045, nail); h = h + m * 0.03; col = mx(col, "#5a5450", m * 0.8); return h, col * (0.4 + 0.6 * smooth(0, 0.05, ee))[..., None], 0
def plates(c, s, w=2.0):
    i, j = np.floor(X / w), np.floor(Y / w); u, v = X % w, Y % w; z = np.sin(i * 12.99 + j * 78.2 + s) * 43758.5; z = z - np.floor(z); e = np.minimum(np.minimum(u, w - u), np.minimum(v, w - v)); f = n_(5, 6, s); g = n_(40, 3, s + 1); st = tile(X, Y * 0.125 * 1, S8, 32, 3, s + 5) * 2 if False else n_(24, 3, s + 5); h = smooth(0.0, 0.05, e) * 0.10 + (z - 0.5) * 0.05 + g * 0.007; a = np.abs(np.minimum(u, w - u) - 0.2); b = np.abs(np.minimum(v, w - v) - 0.2); per = lambda t: np.abs((t + 0.2) % 0.4 - 0.2); rv = np.minimum(np.hypot(a, per(v - 0.2)), np.hypot(b, per(u - 0.2))); rv = np.where(e < 0.1, 9, rv); h = h + 0.055 * np.sqrt(np.clip(1 - (rv / 0.07) ** 2, 0, 1)); col = mx(c[0], c[1], np.clip(0.4 + 0.25 * (z - 0.5) + f * 0.35 + g * 0.12, 0, 1)); col = mx(col, c[2], np.clip(f * 1.5 + st * 0.5 - 0.1 + 0.5 * smooth(0.3, 0, e), 0, 0.75)); return h, col * (0.45 + 0.55 * smooth(0, 0.05, e))[..., None], 0.1
def ice(c, s, n=16):
    d0, d1, i = cells(spread(n, s), 0.16, s, 1.0); e = d1 - d0; r = RS(s); t = r.uniform(-1, 1, 400)[i]; tx, ty = r.uniform(-1, 1, 400)[i], r.uniform(-1, 1, 400)[i]; f = n_(4, 5, s + 3); g = n_(22, 4, s + 2); h = 0.14 * smooth(0, 0.2, e) + 0.16 * (tx * np.sin(X * PI / 4 * 3) + ty * np.sin(Y * PI / 4 * 3)) * smooth(0, 0.4, e) * 0.6 + g * 0.012; a0, a1, _ = cells(spread(9, s + 8), 0.5, s + 8); cr = smooth(0.09, 0.0, a1 - a0) * smooth(-0.1, 0.25, n_(4, 3, s + 9)); col = mx(c[0], c[1], np.clip(0.45 + t * 0.22 + f * 0.5 + g * 0.08, 0, 1)); col = mx(col, c[2], np.clip(cr * 0.6 + smooth(0.07, 0.0, e) * 0.5, 0, 0.9)); return h, col, 0.30
def sand(c, s):
    w = n_(3, 4, s); v = Y * 1.0 + w * 0.5; b = np.sin(v * PI / 4 * 6); f = n_(6, 5, s + 2); g = n_(60, 3, s + 5); h = 0.06 * b + f * 0.10 + g * 0.018; col = mx(c[0], c[1], np.clip(0.5 + b * 0.18 + f * 0.4 + g * 0.35, 0, 1)); h2, c2, _ = loam(c, s, 34); m = np.abs(c2 - mx(c[0], c[1], np.clip(0.42 + n_(4, 5, s + 2) * 0.7 + n_(40, 3, s) * 0.35, 0, 1))).sum(-1) > 0.03; return np.where(m, h2, h), np.where(m[..., None], c2, col), 0
def sponge(c, s, rows=4):
    """Cake: crumb full of holes, with cream between the layers."""
    r = RS(s); f = n_(8, 4, s); g = n_(34, 3, s + 2); d0, d1, i = cells(spread(700, s), 0.05, s); rr = r.uniform(0.02, 0.13, 900)[i % 900]; pit = smooth(rr, rr * 0.45, d0); v = (Y * rows / S8 + 0.05 * n_(4, 3, s + 5)) % 1; m = smooth(0.0, 0.03, v) * smooth(0.23, 0.20, v); h = f * 0.05 + g * 0.03 - 0.10 * pit; h = h * (1 - m) + m * (0.12 * np.sqrt(np.clip(1 - ((v - 0.115) / 0.125) ** 2, 0, 1)) + 0.02 * n_(12, 2, s + 9)); col = mx(c[0], c[1], np.clip(0.55 + f * 0.5 + g * 0.25 - pit * 0.5, 0, 1)); j = np.floor(Y * rows / S8).astype(int) % 2; col = col * (1 - m[..., None]) + np.where(j[..., None] > 0, sc(c[2]), sc(c[3])) * m[..., None]; return h, col, 0
def bars(c, s):
    h, col, _ = blocks((c[0], c[1]), s, 2.0, 1.0, 0.05, 0.20, 0.15); u, v = X % 2, Y % 1; return h * 0.9, col, 0.16
def tiles_(c, s): h, col, _ = blocks(c, s, 1.0, 1.0, 0.03, 0.05, 0.15); return h * 0.7, col, 0.14
def wafer(c, s):
    """Baked in an iron: a slanted lattice with a deep little pocket in every diamond."""
    a = np.abs((X + Y) % 1 - 0.5); b = np.abs((X - Y) % 1 - 0.5); rib = np.maximum(smooth(0.36, 0.44, a), smooth(0.36, 0.44, b)); f, g = n_(6, 5, s), n_(36, 3, s + 1); h = rib * 0.15 + f * 0.03 + g * 0.014; return h, mx(c[0], c[1], np.clip(0.3 + 0.42 * rib + f * 0.4 + g * 0.2, 0, 1)), 0
# ── its edge ──
def lip(kind, c, L, x0=0.0, seed=1):
    """Lays the edge along the top, from x0 to L. The ground's top is at z = 1.25."""
    T = 1.25; r = RS(seed)
    if kind in ("grass", "moss"):
        lo, hi = c[:2]; x = x0
        while x < L: w = r.uniform(0.34, 0.6); d = r.uniform(0.24, 0.46); blob((x + w * 0.3, -0.1, T - 0.14 - d * 0.35), (w, 0.42, d), lo, hi, int(x * 97) % 997, 0.12, 0.12, 2.6, "leafy", 46, tufts=1.0); x += w * 0.62
        put("leafy", np.stack([np.stack([np.linspace(x0, L, 60), 0 * np.linspace(0, 1, 60) - 0.3 + k * 1.2, 0 * np.linspace(0, 1, 60) + T - 0.05], -1) for k in (0, 1)]), rgb(hi))
        for i in range(int((L - x0) * (15 if kind == "grass" else 5))):
            x = r.uniform(x0, L); h = r.uniform(0.12, 0.36); a = r.uniform(-0.5, 0.5); q = r.rand(); down = r.rand() < 0.45
            if down: tube([(x, -0.44, T - 0.18), (x + a * 0.12, -0.56, T - 0.32), (x + a * 0.2, -0.56, T - 0.42 - h * 0.9)], [0.036, 0.034, 0.006], mix(lo, hi, q), hi, 5, "leafy", 0, 0, 3)
            else: tube([(x, r.uniform(-0.4, 0.2), T - 0.1), (x + a * h * 0.5, -0.2, T + h * 0.55), (x + a * h * 1.4, -0.2, T + h)], [0.034, 0.028, 0.004], mix(lo, hi, 0.4 + 0.6 * q), hi, 5, "leafy", 0, 0, 3)
        if len(c) > 2: [bulb(r.uniform(x0, L), -0.55, T - r.uniform(0.02, 0.4), r.uniform(0.045, 0.075), c[2 + i % (len(c) - 2)], "satin") for i in range(int((L - x0) * 0.9))]
    elif kind in ("snow", "icing", "cream"):
        stuff = "gloss" if kind == "icing" else "snow"; x = np.arange(int((L - x0) * 34) + 1) / 34 + x0; d = 0.36 + 0.13 * np.sin(x * PI * 2 / 16 * 9 + seed) + 0.12 * np.sin(x * PI * 2 / 16 * 23 + 1) + (0.16 if kind == "icing" else 0.07) * np.sin(x * PI * 2 / 16 * 41 + seed * 2) * np.sin(x * PI * 2 / 16 * 13); v = np.linspace(0, 1, 26)[:, None]; a = v * PI * 0.94; bump = 0.03 * np.sin(x * PI * 2 / 16 * 17); put(stuff, np.stack([x + 0 * v, 0.5 - np.sin(a) * (0.9 + 0.1 * np.sin(x * 3)) - 0.05 + 0 * x, T + 0.05 + bump - (1 - np.cos(a)) * 0.5 * (d + 0.05)], -1)[::-1], mix(c[0], c[1], np.clip(0.25 + 0.95 * (1 - v) + 0 * x, 0, 1)))
        if kind == "snow": [blob((r.uniform(x0, L), r.uniform(-0.5, 0), T + 0.02), (r.uniform(0.2, 0.5), 0.3, r.uniform(0.05, 0.12)), *c[:2], i, 0.1, 0.04, 1.4, "snow", 24) for i in range(int((L - x0) * 1.6))]
        if len(c) > 2: [tube([(x_, -0.52, T - z), (x_ + np.cos(q) * 0.13, -0.52, T - z + np.sin(q) * 0.13)], [0.035], c[2 + i % (len(c) - 2)], None, 7, "gloss") for i in range(int((L - x0) * 2.4)) for x_, z, q in [(r.uniform(x0, L), r.uniform(-0.02, 0.22), r.uniform(0, PI))]]
    elif kind == "sand":
        x = np.arange(int((L - x0) * 30) + 1) / 30 + x0; v = np.linspace(0, 1, 22)[:, None]; d = 0.30 + 0.06 * np.sin(x * PI * 2 / 16 * 7) + 0.05 * np.sin(x * PI * 2 / 16 * 19 + 2); P = np.stack([x + 0 * v, 0.5 - np.sin(v * PI * 0.8) * 0.9 + 0 * x, T + 0.03 * np.sin(x * PI * 2 / 16 * 12) - (1 - np.cos(v * PI * 0.8)) * 0.55 * d], -1); f = fbm(P.reshape(-1, 3), 5, 4, seed).reshape(P.shape[:2]); put("rock", (P + np.stack([0 * f, -f * 0.05, f * 0.05], -1))[::-1], mix(c[0], c[1], np.clip(0.9 - 0.7 * v + f * 0.6, 0, 1))[::-1]); [blob((r.uniform(x0, L), -0.42, T - r.uniform(0, 0.16)), r.uniform(0.05, 0.12), c[2], c[3], i, 0.15, 0.08, 1.6, "satin", 18) for i in range(int((L - x0) * 1.5))]
    elif kind in ("slab", "board", "plate", "block"):
        W, h, stuff = dict(slab=((1.1, 2.1), 0.44, "rock"), block=((1.6, 1.6), 0.56, "rock"), board=((2.4, 3.8), 0.30, "bark"), plate=((2.0, 2.0), 0.34, "iron"))[kind]; x = x0; k = 0; ws = []
        while x < L - 0.05: w = r.uniform(*W); w = L - x if L - x - w < W[0] * 0.55 else w; ws.append((x, w)); x += w
        for k, (x, w) in enumerate(ws):
            j = r.uniform(-0.03, 0.03) if kind in ("slab", "board") else 0; boxy(x + w / 2, 0.1, T - h + 0.02, w - 0.05, 1.3, h + j, (mix(c[0], c[1], 0.35 * r.rand()), c[1]), seed + k, stuff, 0.05 if kind in ("slab", "block") else 0.02, None, 0.09 if kind in ("slab", "block") else 0.04)
            if kind == "plate": [bulb(x + q, -0.57, T - h * 0.5, 0.05, c[1], "iron") for q in np.arange(0.25, w, 0.5)]
            if kind == "board": [bulb(x + q, -0.55, T - 0.13, 0.04, "#5a5048", "iron") for q in (0.2, w - 0.2)]
        if len(c) > 2:
            for i in range(int((L - x0) * 0.8)): x = r.uniform(x0, L); blob((x, -0.42, T - 0.02), (r.uniform(0.2, 0.5), 0.3, r.uniform(0.05, 0.11)), c[2], c[3], i, 0.12, 0.1, 2.2, "leafy", 26, tufts=1); [tube([(x + q, -0.62, T - 0.02), (x + q, -0.64, T - r.uniform(0.15, 0.5))], [0.03, 0.006], c[2], c[3], 5, "leafy", 0, 0, 2) for q in r.uniform(-0.3, 0.3, 4)]
    elif kind == "carpet":
        x = np.arange(int((L - x0) * 24) + 1) / 24 + x0; z = np.array([0.03, 0.05, 0.0, -0.1, -0.30, -0.32, -0.40, -0.41])[:, None]; y = np.array([0.6, -0.3, -0.52, -0.56, -0.56, -0.60, -0.60, -0.56])[:, None]; C = np.stack([np.broadcast_to(rgb(q), (len(x), 3)) for q in (c[1], c[1], c[1], c[0], c[0], c[2], c[2], c[2])]); put("cloth", np.stack([x + 0 * z, y + 0.02 * np.sin(x * PI * 2 / 16 * 31), T + z + 0 * x], -1)[::-1], C[::-1]); [tube([(q, -0.58, T - 0.4), (q, -0.58, T - 0.56)], [0.035, 0.05], c[2], None, 6, "cloth", 0, 0, 2) for q in np.arange(x0 + 0.08, L, 0.16)]
def edge(out, kind, c, seed):
    for what, W in (("trim", 16.0), ("cap", 1.8)):
        Q.SPAN[0] = W; K.stage((-0.5, -0.75, 1.1), 3.0, "#dce8f4", 0.85, "#fff6e8", 0.2); s = bpy.context.scene; r_ = next(n for n in s.world.node_tree.nodes if n.type == "VALTORGB").color_ramp.elements; r_[0].color = (*(rgb(c[0]) * 0.9), 1); s.cycles.max_bounces = 3; s.render.threads_mode = "FIXED"; s.render.threads = 1
        x0 = 0.0 if what == "trim" else 0.66; L = 16.0 if what == "trim" else 3.0; lip(kind, c, L, x0, seed); K.build(W if what == "trim" else 0); px = int(2048 * W / 16) if not FAST else int(1024 * W / 16); px = max(px, 232); t = f"/tmp/gr_{os.getpid()}.png"; K.shoot(t, 0, W, 0, 1.8, px, 12 if FAST else 24, 0.0); im = np.asarray(Image.open(t).convert("RGBA")).astype(float) / 255; os.remove(t)
        a = im[..., 3]; w = np.where(a > 0.03, 1.0, 0.0); p = im[..., :3].copy(); m_ = ("nearest", "wrap" if what == "trim" else "nearest")
        for s_ in (2, 8, 30): b = gaussian_filter(w, s_, mode=m_) + 1e-6; g = np.stack([gaussian_filter(p[..., i] * w, s_, mode=m_) / b for i in range(3)], -1); m = (w < 0.5) & (b > 1e-3); p[m] = g[m]; w[m] = 1
        # the shadow it throws on the earth below it
        h_ = im.shape[0]; dn = int(0.16 * h_ / 1.8); sh = gaussian_filter(np.roll(a, dn, 0) * (np.arange(h_)[:, None] > dn), 0.07 * h_ / 1.8, mode=m_) * 0.55; q = a + (1 - a) * sh; p = p * (a / np.maximum(q, 1e-4))[..., None]
        if what == "cap": xx = (np.arange(im.shape[1]) + 0.5) / im.shape[1] * 1.8; q = q * np.clip((1.75 - xx) / 0.3, 0, 1); q = np.where((a < 0.02) & (xx[None] < 0.75), 0, q)
        Image.fromarray((np.dstack([np.clip(p, 0, 1), q]) * 255).round().astype("uint8")).save(f"{out}/{what}.webp", quality=86, alpha_quality=92, method=6, exact=True)
def plank(out, soil, kind, c, seed):
    """What you jump up onto: a board, a slab or a girder of the place's own stuff, 4 tiles long, joining itself."""
    W, H = 4.0, 0.6; Q.SPAN[0] = W; K.stage((-0.5, -0.75, 1.1), 3.0, "#dce8f4", 0.85, "#fff6e8", 0.2); s = bpy.context.scene; r_ = next(n for n in s.world.node_tree.nodes if n.type == "VALTORGB").color_ramp.elements; r_[0].color = (*(rgb(soil[0]) * 0.9), 1); s.cycles.max_bounces = 3; s.render.threads_mode = "FIXED"; s.render.threads = 1
    wood = ("#5e442e", "#a88458"); r = RS(seed); T = 0.54; k = dict(grass="board", moss="board", board="board", plate="plate", sand="board", carpet="board", snow="cap", icing="cap", cream="cap").get(kind, "slab"); col = {"board": (c[0], c[1]) if kind == "board" else wood, "plate": c[:2], "cap": soil[:2], "slab": c[:2]}[k]
    n = 2 if k == "plate" else 3 if k == "slab" else 4 if k == "cap" else 2; w = W / n; b, h = (0.05, 0.40) if k == "slab" else (0.10, 0.36) if k == "cap" else (0.14, 0.30); top = T - (0.03 if k == "cap" else 0); boxy(W / 2, 0.35, b + 0.03, W + 0.4, 0.9, top - b - 0.06, (rgb(col[0]) * 0.55, rgb(col[0]) * 0.7), 1, "rock", 0.0)
    for i in range(n): boxy((i + 0.5) * w, 0.1, b, w - 0.03, 1.2, top - b, (mix(*col, 0.3 * r.rand()), col[1]), seed + i, {"board": "bark", "plate": "iron"}.get(k, "rock"), 0.03, None, 0.05)
    if k in ("board", "plate"): [bulb(i * w + q, -0.52, (b + top) / 2, 0.04, "#5a5048" if k == "board" else c[1], "iron") for i in range(n) for q in ((0.16, w - 0.16) if k == "board" else np.arange(0.2, w, 0.4))]
    if k == "cap": x = np.linspace(0, W, 120); v = np.linspace(0, 1, 18)[:, None]; dd = 0.17 + 0.05 * np.sin(x * PI * 2 / W * 7) + 0.04 * np.sin(x * PI * 2 / W * 11 + 1); a = v * PI * 0.92; put("snow", np.stack([x + 0 * v, 0.5 - np.sin(a) * 1.08 + 0 * x, T + 0.03 - (1 - np.cos(a)) * 0.5 * dd], -1)[::-1], mix(c[0], c[1], np.clip(1.15 - 0.9 * v + 0 * x, 0, 1))[::-1])
    if kind in ("grass", "moss"): [blob((q, -0.42, T), (0.24, 0.26, 0.07), c[0], c[1], i, 0.12, 0.1, 2.4, "leafy", 24, tufts=1) for i, q in enumerate((0.5, 1.7, 2.1, 3.3))]
    K.build(W); t = f"/tmp/gr_{os.getpid()}.png"; K.shoot(t, 0, W, 0, H, 256 if FAST else 640, 12 if FAST else 24, 0.0); im = np.asarray(Image.open(t).convert("RGBA")).astype(float) / 255; os.remove(t); a = im[..., 3]; w_ = (a > 0.03) * 1.0; p = im[..., :3].copy()
    for s_ in (2, 8, 30): g_ = gaussian_filter(w_, s_, mode="wrap") + 1e-6; q = np.stack([gaussian_filter(p[..., i] * w_, s_, mode="wrap") / g_ for i in range(3)], -1); m = (w_ < 0.5) & (g_ > 1e-3); p[m] = q[m]; w_[m] = 1
    Image.fromarray((np.dstack([np.clip(p, 0, 1), a]) * 255).round().astype("uint8")).save(f"{out}/shelf.webp", quality=86, alpha_quality=92, method=6, exact=True)
# name: (what the ground is, its colours), (its edge, its colours), its top (dark, light), how it is lit
R = {}
def g(names, soil, cs, ed, ce, lawn, up=1.0): [R.__setitem__(n, (soil, cs, ed, ce, lawn, up, i)) for i, n in enumerate(names.split())]
g("pods", loam, ("#6a4630", "#a87a50", "#8a8070", "#c8bca4"), "grass", ("#3f7a34", "#98cc58"), ("#4f8a3c", "#8cc052"))
g("lawn", loam, ("#5a4434", "#96704e", "#7a7a74", "#b8b8ac"), "grass", ("#2f7a3c", "#84c860", "#f4f0e0", "#f0c850"), ("#3f8a40", "#7cbc54"))
g("under", loam, ("#3e2e28", "#74543e", "#5e5a54", "#98907e"), "moss", ("#4a6a3a", "#90a85a"), ("#4a5a34", "#7a8a4c"), 0.92)
g("beanpole", rock, ("#6a5a48", "#ac9674", "#6a7a4a"), "grass", ("#4a8a34", "#b0d85c"), ("#5a9a3c", "#a0cc54"))
g("wheat", strata, ("#7a5234", "#c08e56", "#d8b478"), "grass", ("#9a7a34", "#e4c868"), ("#a8883c", "#d8b85c"))
g("pond", rock, ("#4a4a40", "#86866c", "#4a6a44"), "moss", ("#3a6a3a", "#8ab85c"), ("#4a7a40", "#80a854"))
g("heap", loam, ("#3a2e24", "#6e5238", "#5a6a4a", "#8a9a64"), "moss", ("#3f6a34", "#8fae50", "#c8653c"), ("#3f5a30", "#6f8a44"), 0.95)
g("potshed", planks, ("#4a3022", "#8a6240"), "board", ("#7a5636", "#c49a68"), ("#8a6440", "#b88e5e"))
g("shore", rock, ("#24201f", "#544a48", "#6a3a2c"), "slab", ("#4a4242", "#8e8078"), ("#4a4240", "#7a6e68"))
g("terrace", strata, ("#a08a6c", "#dccaa4", "#c88e5c"), "sand", ("#c8b08c", "#f4e8cc", "#9a8a70", "#f0e8d4"), ("#c4b08c", "#ece0c0"))
g("canyon", strata, ("#7a3e2c", "#bc7450", "#d89a68"), "slab", ("#9a5a3c", "#e0a474", "#6a7a44", "#a8b06a"), ("#a8643f", "#d8986a"))
g("gorge", rock, ("#33261f", "#6e4c38", "#8a4a2c"), "sand", ("#6a4a36", "#a87a54", "#2e2420", "#5a463a"), ("#6a4a36", "#94694a"))
g("shaft", rock, ("#2a2e38", "#60687a", "#3a6a68"), "slab", ("#4e5666", "#96a0ae"), ("#4a5262", "#808a9a"))
g("darkgem", ice, ("#2c2848", "#5e5688", "#a08ad0"), "slab", ("#4a4470", "#8e86b8"), ("#443e68", "#726a9c"))
g("islets", blocks, ("#3a2e2a", "#7a6254", "#8a4a30"), "block", ("#5e4a40", "#a88a72"), ("#5a463c", "#8e725e"))
g("summit", blocks, ("#7a5a58", "#c89c8c", "#a87070"), "block", ("#9a7468", "#e8c4ac"), ("#a07c70", "#d8b09c"))
g("beach", sand, ("#c0935c", "#ecca90", "#a88a68", "#f4e4c8"), "sand", ("#d8b278", "#fbeabc", "#e08a6a", "#fdf4e4"), ("#dcb87c", "#f8e4b4"))
g("lagoon", loam, ("#6a5038", "#a8845a", "#8a8468", "#c4bc94"), "grass", ("#2c7a4a", "#8ad068", "#f07a8a"), ("#3a8a4c", "#80c460"))
g("coralcave", rock, ("#2a4a62", "#5a8a9c", "#a86a78"), "sand", ("#a89a80", "#e4d8b4", "#d8707a", "#f4c4b4"), ("#b0a284", "#dccfa8"))
g("chalk", rock, ("#98978e", "#e2dece", "#a8b088"), "grass", ("#4a7a48", "#aac86c", "#f4f0e8"), ("#5a8a50", "#9cbc68"))
g("wreck", planks, ("#33382e", "#6a7058"), "board", ("#4e5444", "#949a78", "#2c6a50", "#6ab088"), ("#4e5444", "#848a6c"))
g("river", rock, ("#4e5648", "#8e9878", "#5a7a4a"), "grass", ("#3a7a44", "#9acc64"), ("#4a8a48", "#8cbc58"))
g("gale", rock, ("#2a323c", "#5e6a76", "#4a6058"), "slab", ("#4a5662", "#8e9ca8", "#3a5a4a", "#6a8a6a"), ("#4a5662", "#7c8a96"))
g("shellhall", blocks, ("#7a6648", "#c4aa7c", "#7a9484"), "block", ("#a08a64", "#ecd8a8", "#3f7a68", "#80b494"), ("#a89068", "#dcc698"))
g("firwood", rock, ("#4a5468", "#8894a8", "#a8b8cc"), "snow", ("#a8c0dc", "#fbfdff"), ("#c0d4ea", "#f4f9ff"))
g("frozen", ice, ("#3f7ea8", "#8ccbe4", "#e8f8ff"), "snow", ("#a0c4e4", "#fbfdff"), ("#b8d8ee", "#f0f9ff"))
g("icicles_", ice, ("#2a5a88", "#6ab4d8", "#d0f0ff"), "snow", ("#8abce0", "#f4fbff"), ("#a4d0ea", "#e8f6ff"))
g("alps", rock, ("#4e4a68", "#9088a8", "#d8a8b0"), "snow", ("#c0a8cc", "#fff4f4"), ("#d8c0d8", "#fff2f0"))
g("village", loam, ("#5a4a4c", "#94807a", "#8a8890", "#c8c4c8"), "snow", ("#b0b0d4", "#fff8f0"), ("#ccc8e0", "#fff6ee"))
g("aurora", ice, ("#1f4a70", "#4a94b0", "#8af0d8"), "snow", ("#6a9ac4", "#d8f4fc"), ("#7aaccc", "#c8e8f4"))
g("whiteout", rock, ("#4e5662", "#8a94a0", "#b4bec8"), "snow", ("#a0acbc", "#eef3f8"), ("#b4c0cc", "#e8eef4"))
g("palace", blocks, ("#34507a", "#7a9ec4", "#a8c8e0"), "block", ("#6a90b8", "#d4e8f8"), ("#7298be", "#bcd8ee"))
g("lane", blocks, ("#3a3650", "#76708c", "#5a4a60"), "block", ("#5e5874", "#a8a0b8"), ("#5a546e", "#8e869e"))
g("bigwheel", loam, ("#5a3e40", "#946a5e", "#8a7478", "#c4a8a0"), "grass", ("#6a7a48", "#c4b868", "#e07a6a"), ("#748250", "#b0a860"))
g("bigtop", planks, ("#4a2a28", "#8e5644"), "carpet", ("#8a2434", "#c44a4e", "#e4bc6c"), ("#94303c", "#b84850"))
g("dodgems", plates, ("#33424e", "#74868e", "#8a5a3c"), "plate", ("#52626c", "#b0bec2"), ("#4e5e68", "#8a9aa0"))
g("mirrors", tiles_, ("#2c2648", "#645a88", "#7a5a78"), "carpet", ("#4a2a68", "#7e4e9a", "#e0b868"), ("#543474", "#7a4c96"))
g("ramparts", blocks, ("#7a5048", "#c49078", "#a8705c"), "block", ("#a07060", "#eebc9c", "#6a7444", "#a8a860"), ("#a87866", "#dcac90"))
g("coaster", planks, ("#3e3448", "#7a6a7c"), "board", ("#5e5066", "#a898a4"), ("#5a4e62", "#8e8090"))
g("ringside", planks, ("#3e2024", "#7e4a40"), "carpet", ("#7e1c2c", "#bc3c44", "#e8bc64"), ("#8a2430", "#ac3c44"))
g("yard", plates, ("#4e4640", "#948878", "#a8603a"), "plate", ("#6e645a", "#bcae9a"), ("#6a6056", "#a09482"))
g("assembly", bricks, ("#5a342a", "#a0664c", "#6a5a54"), "plate", ("#5e564e", "#b0a490"), ("#5e564e", "#94897a"))
g("sewer", tiles_, ("#23382f", "#567a68", "#6a6a3c"), "slab", ("#40594c", "#86a48c", "#3a7044", "#86b86c"), ("#40594c", "#728e78"))
g("clocks", blocks, ("#5e4e44", "#a89078", "#8a7a5a"), "plate", ("#8a6432", "#e0b464"), ("#8e6a3a", "#cca25c"))
g("smithy", blocks, ("#25272c", "#565a60", "#6a3a28"), "plate", ("#3e4246", "#8a8e90"), ("#3a3e42", "#6e7274"))
g("boilers", bricks, ("#44241e", "#8a4e3a", "#5a4240"), "plate", ("#6a4432", "#c08660"), ("#6a4634", "#a47252"))
g("harbour", plates, ("#3e464e", "#7e8a90", "#8a5a3c"), "board", ("#6a5844", "#b49c7c"), ("#665642", "#968266"))
g("ironhall", plates, ("#24282e", "#5a6268", "#7a4a30"), "plate", ("#46443e", "#a08e68"), ("#403e3a", "#7c7058"))
g("sugar", sponge, ("#c08a4c", "#eec488", "#f6dcd4", "#c85a6a"), "icing", ("#e8a0a8", "#fde0dc", "#c84858", "#5a9ab0", "#e8b448"), ("#eeb4b4", "#fce4de"))
g("wafers", wafer, ("#9a6230", "#dca464", "#f0dcb8"), "icing", ("#c8986a", "#f8e4c4"), ("#c89a68", "#ecc894"))
g("trufflecave", rock, ("#34201a", "#74483a", "#8a5a44"), "cream", ("#d8c0b0", "#fff6ea"), ("#dcc8ba", "#f8ecde"))
g("chocriver", bars, ("#462a1c", "#8a5a3c"), "grass", ("#4a9a80", "#b4e8c4", "#f4e8dc"), ("#58a68c", "#a4dcb8"))
g("bakery", planks, ("#7a5030", "#c08c58"), "board", ("#a8784a", "#ecc48c"), ("#a87a4c", "#dcb480"))
g("gelato", sponge, ("#c8a070", "#ecd0a0", "#c4ecdc", "#f4c4c4"), "cream", ("#a4d0c4", "#f4fff8", "#b83c4c"), ("#b8dcd0", "#f0fcf6"))
g("candles_", sponge, ("#4a2e2c", "#8a5c4a", "#c8a4d0", "#f0e0f0"), "icing", ("#7a5a98", "#dcc4ec", "#e8b448", "#c84858"), ("#8a6aa4", "#ccb4dc"))
g("icing", wafer, ("#7a4826", "#c4854c", "#d8a068"), "cream", ("#dcc0b0", "#fff8ee"), ("#e0c8b8", "#fcf0e4"))
g("spine", rock, ("#3a2a40", "#7a5e74", "#a05a58"), "slab", ("#6a4e60", "#b48e92", "#9a4438", "#e09a68"), ("#6a5060", "#9c7c84"))
g("graves", loam, ("#3e443a", "#74806a", "#b8b094", "#ece4c8"), "grass", ("#4e6a44", "#a8bc7c"), ("#56704a", "#94a870"))
g("lavahall", blocks, ("#241f24", "#5c5054", "#8a3c24"), "block", ("#4a4044", "#96847e"), ("#463c40", "#74666a"))
g("burning", rock, ("#33211e", "#74483a", "#a8583a"), "slab", ("#5e3e34", "#ac7a60"), ("#5a3c32", "#8c6250"))
g("armoury_", blocks, ("#393744", "#7e788a", "#5e5450"), "block", ("#5a5666", "#aca4b0"), ("#565262", "#8a8292"))
g("nightwing", blocks, ("#282a40", "#5e6284", "#4a3a5e"), "block", ("#464a68", "#989cbc"), ("#424664", "#747898"))
g("nightclimb", blocks, ("#31344e", "#6c7096", "#4e5a7e"), "slab", ("#4e5274", "#a4a8c8"), ("#4a4e70", "#7e82a4"))
g("throne", blocks, ("#3a2a34", "#7e6268", "#8a5440"), "carpet", ("#80202c", "#c43c40", "#ecc060"), ("#8c2834", "#b03e44"))
def make(out, name):
    soil, cs, ed, ce, lw, up, i = R[name]; d = f"{out}/{name}"; os.makedirs(d, exist_ok=True); s = sum(map(ord, name)) % 91; h, c, gl = soil(cs, s); im = light(h, c, up, gl); q = im.mean(-1, keepdims=True); im = np.clip(im, 0, 1)
    Image.fromarray((im * 255).round().astype("uint8")).save(f"{d}/soil.webp", quality=80, method=6)
    y, x = np.meshgrid((np.arange(256) + 0.5) / 256, (np.arange(64) + 0.5) / 64, indexing="ij"); u = x - 0.5; a = np.where(u < 0, 0, 0.6 * (1 - smooth(0, 0.34, u)) ** 1.3); Image.fromarray((np.dstack([np.broadcast_to(sc(cs[0]) * 0.35, x.shape + (3,)), a]) * 255).round().astype("uint8")).save(f"{d}/side.webp", quality=80, alpha_quality=90, method=6, exact=True)
    f = n_(5, 5, s + 3) * 0.6 + n_(30, 4, s) * 0.5; hh = f * 0.06; im = light(hh, mx(lw[0], lw[1], np.clip(0.5 + f * 0.8, 0, 1)), 1.05, 0, 0.2); st = max(1, N // 384); Image.fromarray((np.clip(im, 0, 1) * 255).round().astype("uint8")).resize((256, 256), Image.LANCZOS).save(f"{d}/lawn.webp", quality=80, method=6)
    plank(d, cs, ed, ce, s)
    if os.environ.get("ONLY") != "shelf": edge(d, ed, ce, s)
    print(name, "ground made", flush=True)
if __name__ == "__main__":
    for n in sys.argv[2:]: make(sys.argv[1], n)
