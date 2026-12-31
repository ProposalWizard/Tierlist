"""What the 64 places of Mo and Barry are built from (30 Dec 2026). Mikey: "the biggest thing right now is probably still the designs".
Trees with bark and leafy crowns, cliffs in layers, ruins, caves, machines, sweets: all real shapes, lit in Blender by one sun, so
everything has the same shade. Natural, calm colours: what you play with is the loudest thing on the screen. Units are tiles.
scenes.py puts them together into places. Every colour is a hex; every piece takes a seed, so it is the same each time."""
import os, bpy, numpy as np, kit as K
from kit import *
K.STUFF.update(rock=(0.9, 0, 0, 0, 1.7, 0.5), leafy=(0.85, 0.06, 0, 0, 3.2, 0.35), bark=(0.9, 0, 0, 0, 3, 0.3), gloss=(0.28, 0.05, 0.5, 0, 0, 0), satin=(0.55, 0.05, 0.1, 0, 0, 0), snow=(0.7, 0.25, 0, 0, 8, 0.02), iron=(0.5, 0, 0.1, 0, 14, 0.03), water=(0.15, 0.1, 0.4, 0, 1.6, 0.05), cloth=(0.9, 0.05, 0, 0, 0, 0), glow=(1, 0, 0, 0, 0, 0), haze=(1, 0, 0, 0, 0, 0))
_stuff = K.stuff
def stuff(n):
    new = n not in bpy.data.materials; m = _stuff(n)
    if new and n == "glow": b = next(q for q in m.node_tree.nodes if q.type == "BSDF_PRINCIPLED"); a = next(q for q in m.node_tree.nodes if q.type in ("VERTEX_COLOR",)); m.node_tree.links.new(a.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 1.0; b.inputs["Base Color"].default_value = (0, 0, 0, 1); [m.node_tree.links.remove(l) for l in list(b.inputs["Base Color"].links)]
    return m
K.stuff = stuff
SPAN = [94.0]
def many(n, seed, jit=0.3):
    """n places spread along the whole strip, never two the same."""
    r = RS(seed); return [((i + 0.5 + r.uniform(-jit, jit)) * SPAN[0] / n, r) for i in range(n)]
def grid_(x0, x1, z0, z1, d): nu, nv = max(2, int((x1 - x0) * d) + 1), max(2, int((z1 - z0) * d) + 1); return np.meshgrid(np.linspace(x0, x1, nu), np.linspace(z0, z1, nv))
def ridged(P, f, o=4, seed=0.0): return 1 - np.abs(fbm(P, f, o, seed)) * 2.2
def shaded(lo, hi, h, z, dark=0.45): """Hollows are dark, tops are light."""; k = np.clip(0.42 + h * 0.9 + z * 0.3, 0, 1); return mix(lo, hi, k) * (1 - dark * np.clip(-h * 2.2, 0, 1))[..., None]

# ── round things ──
def blob(at, r, lo, hi, seed=0, big=0.12, small=0.06, f=1.6, stuff="leafy", n=110, flat=False, tufts=0.0):
    """A lump of leaves, stone, cloud or snow: a ball pushed in and out, light on top and in shade underneath."""
    r = np.broadcast_to(np.asarray(r, float), (3,)); nv = int(n * 0.62); u, v = np.meshgrid(np.arange(n) / n * 2 * PI, np.linspace(0.002, PI - 0.002, nv)); d = np.stack([np.sin(v) * np.cos(u), np.sin(v) * np.sin(u), np.cos(v)], -1); q = (d * r).reshape(-1, 3); a = fbm(d.reshape(-1, 3), f, 3, seed); s = r.mean(); b = ridged(q / s, f * 4.2 + s * 0.35, 3, seed + 3) - 0.55 if tufts else fbm(q / s, f * 4, 3, seed + 3)
    k = 1 + a * big * 2 + b * small; P = d * r * k.reshape(u.shape)[..., None]
    if flat: P[..., 2] = np.where(P[..., 2] < 0, P[..., 2] * 0.25, P[..., 2])
    c = shaded(lo, hi, (b * 0.5 + a * 0.5).reshape(u.shape), d[..., 2]); put(stuff, P, c, None, at, 1, True)
def crown(x, y, z, w, h, lo, hi, seed=0, n=9, tufts=1.0):
    """The leafy top of a tree: a big puff with smaller ones round it."""
    r = RS(seed); blob((x, y, z), (w, w * 0.7, h), lo, hi, seed, 0.08, 0.13, 1.5, tufts=tufts, n=150)
    for i in range(n): a = i / n * 2 * PI + r.rand(); q = 0.42 + 0.2 * r.rand(); blob((x + np.cos(a) * w * 0.72, y - 0.35 * w - 0.2 * r.rand() * w, z + np.sin(a) * h * 0.62), (w * q, w * q * 0.8, h * q), lo, hi, seed + i + 1, 0.1, 0.14, 1.6, tufts=tufts, n=90)
def trunk(x, y, z, h, r0, r1, c, c2, seed=0, lean=0.0, arms=0, roots=5):
    r = RS(seed); pts = [(x + lean * t * h + 0.12 * r0 * np.sin(t * 5 + seed), y, z + t * h) for t in np.linspace(0, 1, 6)]; tube(pts, [r0 * 1.7, r0 * 1.1, r0, r0 * 0.95, (r0 + r1) / 2, r1], c, c2, 28, "bark", 0.22, seed, 10)
    for i in range(roots): a = (i + 0.5) / roots * PI + PI + r.uniform(-0.3, 0.3); tube([(x + np.cos(a) * r0 * 0.5, y + np.sin(a) * r0 * 0.5, z + r0 * 1.4), (x + np.cos(a) * r0 * 1.7, y + np.sin(a) * r0 * 1.4, z + r0 * 0.45), (x + np.cos(a) * r0 * 3.0, y + np.sin(a) * r0 * 2, z - 0.1)], [r0 * 0.55, r0 * 0.42, r0 * 0.12], c, c2, 12, "bark", 0.2, seed + i)
    for i in range(arms): s = 1 if i % 2 else -1; t = 0.5 + 0.17 * i; tube([(x + lean * t * h, y, z + t * h), (x + lean * t * h + s * h * 0.14, y - 0.1, z + (t + 0.12) * h), (x + lean * t * h + s * h * 0.26, y - 0.1, z + (t + 0.32) * h)], [r1 * 0.9, r1 * 0.6, r1 * 0.3], c, c2, 14, "bark", 0.2, seed + 9 + i)
def tree(x, y, z, h, w, bark, leaf_, seed=0, lean=0.0): trunk(x, y, z, h * 0.8, w * 0.2, w * 0.13, *bark, seed, lean); crown(x + lean * h, y, z + h * 0.84, w, w * 0.78, *leaf_, seed)
def dead(x, y, z, h, c, seed=0):
    r = RS(seed); trunk(x, y, z, h, h * 0.055, h * 0.02, *c, seed, r.uniform(-0.12, 0.12), 0)
    for i in range(6): s = 1 if i % 2 else -1; t = 0.4 + 0.09 * i; L = h * (0.34 - 0.03 * i); tube([(x, y, z + t * h), (x + s * L * 0.5, y, z + t * h + L * 0.25), (x + s * L * 0.75, y, z + t * h + L * 0.7), (x + s * L * 1.1, y, z + t * h + L * 0.95)], [h * 0.02, h * 0.014, h * 0.009, 0.01], *c, 9, "bark", 0.2, seed + i)
def pine(x, y, z, h, w, c, snow=None, seed=0, tiers=6):
    tube([(x, y, z), (x, y, z + h * 0.4)], [w * 0.13, w * 0.1], "#5a4034", "#6a4c3c", 14, "bark", 0.15, seed); n = 72
    for i in range(tiers):
        t = i / tiers; R = w * (1 - t) ** 0.9 * (1 if i % 2 == 0 else 0.93) + 0.05; a0 = z + h * (0.16 + 0.8 * t); hh = h * 0.3 * (1 - 0.35 * t); a = np.arange(n) / n * 2 * PI; u, v = np.meshgrid(a, np.linspace(0, 1, 16)); lob = 9 + i % 3; fr = 0.5 + 0.5 * np.cos(u * lob + i * 1.7 + seed); rr = R * v ** 0.85 * (0.86 + 0.18 * fr * v); zz = a0 + hh * (1 - v) - 0.16 * R * fr * v ** 3 + 0.05 * R * fbm(np.stack([u * 3, v * 4, 0 * u + seed], -1).reshape(-1, 3), 1.5, 3, i).reshape(u.shape); P = np.stack([x + rr * np.cos(u), y + rr * np.sin(u), zz], -1); k = np.clip(0.75 - v * 0.55 + 0.25 * fr, 0, 1); col = mix(*c, k)
        if snow: col = mix(col, snow, smooth(0.93, 0.62, v + 0.16 * np.cos(u * lob * 2 + seed)))
        put("snow" if snow else "leafy", P, col, wrap=True)
        put("leafy", np.stack([P[-1], np.stack([x + 0 * a, y + 0 * a, a0 + 0 * a + 0.05], -1)]), rgb(c[0]) * 0.5, wrap=True)
def palm(x, y, z, h, seed=0, bark=("#7a5a38", "#b08a58"), leaf_=("#2f6a3c", "#7fae52")):
    r = RS(seed); L = r.uniform(-0.25, 0.25) * h; pts = [(x + L * t ** 1.8, y, z + h * t) for t in np.linspace(0, 1, 7)]; tube(pts, [h * 0.06, h * 0.042, h * 0.036], *bark, 18, "bark", 0.1, seed, 8)
    for i in range(12): tube([(x + L * (i / 12) ** 1.8 - 0.01, y, z + h * i / 12), (x + L * (i / 12) ** 1.8 + 0.01, y, z + h * i / 12 + h * 0.03)], [h * 0.055, h * 0.036], bark[0], bark[1], 16, "bark", 0.1, i)
    tx, tz = x + L, z + h
    for i in range(11):
        a = i / 11 * 2 * PI + r.uniform(-0.15, 0.15); up = 0.55 + 0.3 * r.rand(); l = h * r.uniform(0.42, 0.55); ca, sa = np.cos(a), np.sin(a) * 0.7; u, v = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(0, 1, 40)); w = h * 0.075 * np.sin(PI * np.clip(v * 0.93 + 0.05, 0, 1)) ** 0.6 * (0.72 + 0.28 * np.abs(np.sin(v * 46))); sx, sz = l * v, l * (up * v - 1.15 * v * v); P = np.stack([tx + ca * sx - np.sin(a) * u * w, y + sa * sx + ca * u * w, tz + sz - np.abs(u) * w * 0.75], -1); put("leaf" if "leaf" in K.STUFF else "leafy", P, mix(*leaf_, np.clip(0.75 - 0.5 * np.abs(u) + 0.1 * np.sin(v * 46) - 0.2 * v, 0, 1)))
    for i in range(3): stone((tx + 0.05 * h * (i - 1), y - 0.05 * h, tz - 0.05 * h), h * 0.035, "#6a4426", i, stuff="satin")
def bush(x, y, z, w, c, seed=0, n=5):
    r = RS(seed)
    for i in range(n): q = r.uniform(0.35, 0.55) * w; blob((x + (i / (n - 1) - 0.5) * w * 1.6, y - r.rand() * 0.4, z + q * 0.45), (q, q * 0.8, q * 0.9), *c, seed + i, 0.1, 0.14, 1.6, tufts=1, n=70)
def reeds(x, y, z, h, c, seed=0, n=16, w=1.4):
    r = RS(seed)
    for i in range(n): a = x + r.uniform(-w, w); l = h * r.uniform(0.55, 1); q = r.uniform(-0.35, 0.35) * l; tube([(a, y, z), (a + q * 0.25, y, z + l * 0.55), (a + q, y, z + l)], [0.05 * h ** 0.5, 0.045 * h ** 0.5, 0.008], *c, 6, "leafy", 0, i)
def caps(x, y, z, h, c, stem=("#b8a488", "#e8dcc0"), seed=0, spots=None, lean=0.0, glow=False):
    """A mushroom."""
    q = tube([(x, y, z), (x + lean * h * 0.3, y, z + h * 0.45), (x + lean * h * 0.6, y, z + h * 0.8)], [h * 0.12, h * 0.075, h * 0.09], *stem, 20, "satin", 0.08, seed); tx, ty, tz = q[-1]; R = h * 0.52
    def col(P): t = np.clip(P[..., 2] / 0.62, 0, 1); a = np.arctan2(P[..., 1], P[..., 0]); g = 0.5 + 0.5 * np.sin(a * 40); k = mix(*c, t); return np.where((P[..., 2] < 0.02)[..., None], mix(stem[0], stem[1], g) * 0.8, k)
    lathe([(0.05, -0.02), (0.6, -0.03), (0.98, -0.02), (1.02, 0.1), (0.86, 0.38), (0.5, 0.58), (0.0, 0.64)], c[1], "glow" if glow else "gloss", 60, None, (tx, ty, tz), R, 0.05, seed=seed, col=col)
    if spots:
        r = RS(seed + 5)
        for i in range(9): a, e = r.uniform(PI, 2 * PI), r.uniform(0.25, 0.95); w = np.array([np.cos(a) * np.cos(e) * 1.0, np.sin(a) * np.cos(e) * 1.0, np.sin(e) * 0.63]); lathe([(0, 0.25), (0.7, 0.18), (1, 0)], spots, "satin", 14, facing(w), (tx + w[0] * R * 0.98, ty + w[1] * R * 0.98, tz + w[2] * R), R * r.uniform(0.08, 0.16))
# ── land ──
def hills(n, seed, w, h, c, y=0, z=0.0, stuff="leafy", rough=0.05, jit=0.35):
    for i, (x, r) in enumerate(many(n, seed, jit)): blob((x, y + i % 3 * 0.6, z), (w * r.uniform(0.8, 1.2), w * 0.5, h * r.uniform(0.65, 1.15)), *c, seed + i, 0.06, rough, 1.1, stuff, 130, tufts=1 if stuff == "leafy" else 0)
def cliff(x, y, z, w, h, c, seed=0, layers=7, top=None, taper=0.12, chop=0.24, depth=None, stuff="rock", lobes=0.42):
    """A stack of rock in layers, cracked down its face; `top` lays grass or snow on it."""
    n, nv = 150, int(max(40, h * 9)); a = np.arange(n) / n * 2 * PI; u, v = np.meshgrid(a, np.linspace(0, 1, nv)); sq = lambda t: np.sign(t) * np.abs(t) ** 0.72; D = np.stack([sq(np.cos(u)), sq(np.sin(u)), 0 * u], -1); Q = np.stack([np.cos(u) * w, np.sin(u) * w, v * h], -1).reshape(-1, 3)
    crack = fbm(Q * np.array([1.4, 1.4, 0.22]) + seed * 3, 1.0, 4, seed).reshape(u.shape); lay = v * layers + 0.35 * fbm(Q, 0.35, 2, seed + 1).reshape(u.shape); step_ = np.abs((lay % 1) - 0.5) * 2; fine = fbm(Q, 1.7, 4, seed + 2).reshape(u.shape); lobe = fbm(np.stack([np.cos(u) * w * 0.55, np.sin(u) * w * 0.55, v * h * 0.12 + seed * 7.7], -1).reshape(-1, 3), 0.42, 3, seed + 9).reshape(u.shape); tops = fbm(np.stack([np.cos(u) * w * 0.5, np.sin(u) * 0.8, 0 * u + seed * 3.1], -1).reshape(-1, 3), 0.55, 3, seed + 12).reshape(u.shape); k = (1 - taper * v + 0.16 * (1 - v) ** 3 - 0.16 * smooth(0.8, 1.0, v) ** 2) * (1 + chop * crack + lobes * lobe - 0.045 * step_ ** 6 + 0.05 * np.sin(np.floor(lay) * 2.3 + seed) + 0.06 * fine); R = np.stack([D[..., 0] * w * k, D[..., 1] * (depth or w * 0.6) * k, v * h * (1 + np.clip(tops * (0.55 if top else 1.1) * lobes / 0.42, -0.34, 0.2) - 0.07 * smooth(0.7, 1, np.abs(np.cos(u)))) + 0.3 * fine], -1); tone = np.clip(0.45 + 0.7 * crack + 0.5 * fine + 0.12 * np.sin(np.floor(lay) * 1.9), 0, 1); col = mix(*c[:2], tone) * (1 - 0.35 * step_ ** 8 - 0.45 * np.clip(-crack * 2.2, 0, 1))[..., None]
    if len(c) > 2: col = mix(col, c[2], np.clip(np.sin(np.floor(lay) * 2.7 + seed), 0, 1) * 0.55)
    put(stuff, R, col, None, (x, y, z), 1, True); rim = R[-1]; m = rim.mean(0); put(stuff, np.stack([rim * (1 - t) + m * t + np.array([0, 0, 0.06 * h * t * (2 - t) * taper]) for t in np.linspace(0, 1, 8)]), rgb(top[1] if top else c[1]), None, (x, y, z), 1, True)
    if top:
        r = RS(seed); N = int(14 + w * 7)
        for i in range(N): t = (i + r.rand()) / N * 2 * PI; p = rim[int(t / 2 / PI * n) % n]; s = r.uniform(0.22, 0.4) * (0.6 + 0.12 * w); blob((x + p[0] * 0.97, y + p[1] * 0.97, z + p[2] + s * 0.1), (s * 1.25, s, s * (0.75 + 0.5 * r.rand())), *top[:2], seed + i, 0.12, 0.1, 1.5, "snow" if len(top) > 2 else "leafy", 34, tufts=0 if len(top) > 2 else 1)
        blob((x, y, z + rim[:, 2].mean() - 0.1), (np.ptp(rim[:, 0]) * 0.5, np.ptp(rim[:, 1]) * 0.5, 0.3 + 0.03 * w), top[0], top[1], seed, 0.05, 0.05, 1.5, "snow" if len(top) > 2 else "leafy", 90)
def mountain(x, y, z, w, h, c, seed=0, cap=None, capat=0.6, crater=0.0, lava=None, sharp=1.0):
    n, nv = 420, 200; u, v = np.meshgrid(np.arange(n) / n * 2 * PI, np.linspace(0, 1, nv)); D = np.stack([np.cos(u), np.sin(u), v * 1.2], -1).reshape(-1, 3); g = ridged(D * np.array([1, 1, 0.45]), 2.2 * sharp, 4, seed).reshape(u.shape); f = fbm(D, 5, 5, seed + 2).reshape(u.shape) + 0.5 * (ridged(D, 9, 3, seed + 5).reshape(u.shape) - 0.6); R = crater + (1 - crater) * (1 - v) ** 1.25; R = R * (0.74 + 0.34 * g * np.clip(1.4 - v, 0, 1) + 0.09 * f) ; Z = v * h * (1 + 0.05 * f) + 0.05 * h * (g - 0.5) * (1 - v); P = np.stack([R * w * np.cos(u), R * w * 0.7 * np.sin(u), Z], -1); k = np.clip(g * 0.8 - 0.1 + f * 0.7, 0, 1); col = mix(*c, k) * (0.72 + 0.28 * np.clip(g * 1.3, 0, 1))[..., None]
    if cap: m = smooth(capat - 0.05, capat + 0.05, v + 0.32 * (g - 0.7) + 0.12 * f); col = mix(col, cap, m)
    if lava:
        s = smooth(0.52, 0.32, g + 0.35 * f + 0.55 * (1 - v)); put("rock", P, col, None, (x, y, z), 1, True); m = s > 0.55
        for i, a in enumerate((-1.9, -1.45, -1.1, -2.3)):
            l = (0.55, 0.85, 0.4, 0.3)[i]; q = []
            for t in np.linspace(1, 1 - l, 14): j = int((a % (2 * PI)) / 2 / PI * n + 3 * np.sin(t * 9 + i)) % n; b = int(t * (nv - 1)); q.append(P[b, j] * np.array([1.02, 1.05, 1]) + np.array([0, -0.05, 0.02 * h * (t == 1)]))
            tube(np.array(q) + np.array([x, y, z]), [w * 0.012, w * 0.022, w * 0.03, w * 0.024, w * 0.004], lava[1], lava[0], 10, "glow", 0.1, i)
    else: put("rock", P, col, None, (x, y, z), 1, True)
    if crater: rim = P[-1]; put("glow" if lava else "rock", np.stack([rim, rim * np.array([0.05, 0.05, 1]) - np.array([0, 0, 0.02 * h])]), rgb(lava[1] if lava else c[0]), None, (x, y, z), 1, True)
def floor(z, c, y0=-6, y1=8, stuff="rock", wave=0.05):
    X, Y = np.meshgrid(np.linspace(0, SPAN[0], 200), np.linspace(y0, y1, 24)); f = tile(X, Y, SPAN[0], 40, 3, 2); put(stuff, np.stack([X, Y, z + f * wave], -1), mix(*c, np.clip(0.5 + f, 0, 1)))
def face(z0, z1, c, seed=0, y=3.0, d=7, kind="cave", deep=1.2, hole=None, lo_=None):
    """A wall right across: cave rock, bricks, blocks, planks, tiles or iron plates. hole(x, z) under 0 is open."""
    W = SPAN[0]; X, Z = grid_(0, W, z0, z1, d); n = lambda k, o=4, s=0: tile(X, Z, W, k, o, seed + s)
    big = lambda bw, bh, off=0.5: (lambda j: (lambda q: (np.floor(q / bw) % round(W / bw), j, np.minimum(np.minimum(q % bw, bw - q % bw), np.minimum(Z % bh, bh - Z % bh))))(X + (j % 2) * bw * off))(np.floor(Z / bh))
    if kind == "cave": a = 1 - np.abs(n(9)) * 2.4; b = n(34); h = a * 0.6 + b * 0.35 - 0.3; t = np.clip(0.42 + h * 0.8, 0, 1); Y = -h * deep
    elif kind == "facet":  # chipped flat rock, like a cut stone
        r = RS(seed); m = int(W * 1.1); px, pz = r.uniform(0, W, m * 3), r.uniform(z0 - 2, z1 + 2, m * 3); nx, nz, o = r.uniform(-0.55, 0.55, m * 3), r.uniform(-0.55, 0.55, m * 3), r.uniform(0, 1, m * 3); H = np.full(X.shape, -9.0); w = np.zeros(X.shape)
        for i in range(m * 3): dx = (X - px[i] + W / 2) % W - W / 2; dz = Z - pz[i]; e = np.hypot(dx, dz * 0.9); q = o[i] * 0.9 - e * 0.55 + dx * nx[i] * 0.3 + dz * nz[i] * 0.3; s = q > H; H = np.where(s, q, H); w = np.where(s, o[i] * 0.55 + 0.25 + nx[i] * 0.35 - nz[i] * -0.25, w)
        t = np.clip(w + n(60) * 0.35, 0, 1); h = H; Y = -np.clip(H + 1.5, 0, 2) * 0.55 * deep - n(60) * 0.05
    else:
        bw, bh, gap, rnd_ = dict(brick=(2.0, 1.0, 0.05, 0.10), block=(4.0, 2.0, 0.07, 0.16), slab=(3.2, 3.2, 0.06, 0.14), plank=(W / round(W / 1.6), 400, 0.05, 0.05), plate=(4.0, 4.0, 0.05, 0.04), tile_=(1.0, 1.0, 0.05, 0.03))[kind]; bw = W / round(W / bw); i, j, e = big(bw, bh, 0 if kind in ("plank", "plate", "tile_") else 0.5); v = np.sin(i * 12.9898 + j * 78.233 + seed) * 43758.5453; v = v - np.floor(v); f = n(70, 4) ; g = n(16, 3, 5)
        if kind == "plank": f = tile(X * 1.0, Z * 0.12, W, 60, 4, seed); f = f + 0.0
        b = smooth(gap * 0.3, gap + 0.12, e + f * 0.05); Y = -(b * 0.22 + (v - 0.5) * rnd_ + f * 0.10) * deep; t = np.clip(0.28 + 0.4 * v + f * 0.7 + g * 0.55, 0, 1); h = b - 1 + f * 0.4
        if kind == "plate": rv = np.minimum(np.abs(X % bw - 0.4), np.abs(X % bw - bw + 0.4)) ** 2 + np.minimum(np.abs(Z % bh - 0.4), np.abs(Z % bh - bh + 0.4)) ** 2; Y = Y - 0.12 * smooth(0.03, 0.01, rv)
    col = mix(*c[:2], t) * (1 - 0.62 * np.clip(-h * (1.0 if kind != "cave" else 1.5), 0, 1))[..., None]
    if len(c) > 2: col = mix(col, c[2], smooth(0.05, 0.4, n(7, 4, 9)) * 0.5)
    P = np.stack([X, y + Y, Z], -1)
    if hole is not None:
        o = hole(X, Z); P[..., 1] += np.where(o < 0, 60, smooth(1.4, 0, o) * -0.5 * 0 + 0); F = quads(X.shape[1], X.shape[0]); keep = (o.reshape(-1)[F] > 0).all(1); Bag.of("rock").add(P.reshape(-1, 3), F[keep], col.reshape(-1, 3))
    else: put("rock" if kind not in ("plate",) else "iron", P, col)
def back(z0, z1, *c, y=14):
    """Plain light far behind a hole in the wall."""
    X, Z = grid_(0, SPAN[0], z0, z1, 1); t = (Z - z0) / (z1 - z0); k = t * (len(c) - 1); i = np.clip(k.astype(int), 0, len(c) - 2); C = np.stack([rgb(q) for q in c]); f = (k - i)[..., None]; put("glow", np.stack([X, 0 * X + y, Z], -1), C[i] * (1 - f) + C[i + 1] * f)
def hangs(n, seed, lo, hi, top, c, y=0, up=False, stuff="rock", w=0.24):
    for i, (x, r) in enumerate(many(n, seed, 0.45)): L = r.uniform(lo, hi); s = 1 if up else -1; lathe([(w * L * 1.3, 0), (w * L * 0.8, 0.2 * L), (w * L * 0.42, 0.55 * L), (w * L * 0.16, 0.85 * L), (0.0, L)], c[1], stuff, 30, rot(0, 0 if up else PI, r.uniform(0, 6)), (x, y + r.uniform(-0.6, 0.6), top), 1, 0.3 * w * L, seed=seed + i, col=lambda P: mix(*c, np.clip(0.3 + 0.6 * P[..., 2] / L + 0.4 * fbm(P.reshape(-1, 3), 1.4, 3, i).reshape(P.shape[:2]), 0, 1)))
def gem(x, y, z, h, c, seed=0, n=6, stuff="gloss"):
    r = RS(seed)
    for i in range(n):
        q = (i - (n - 1) / 2) / max(1, (n - 1) / 2); l = h * (1 - 0.5 * abs(q)) * r.uniform(0.8, 1.1); w = l * r.uniform(0.13, 0.18); a = np.arange(6) / 6 * 2 * PI + r.rand(); R = lambda k, t: np.stack([np.cos(a) * w * k, np.sin(a) * w * k, 0 * a + t * l], -1); P = np.stack([R(0.8, -0.1), R(0.8, -0.1), R(1, 0.74), R(1, 0.74), R(0.02, 1), R(0.02, 1)]); s = np.repeat(P, 2, 1); t = 0.25 + 0.75 * np.repeat((np.sin(a * 2 + i) * 0.5 + 0.5), 2); C = np.stack([mix(*c, np.clip(t * k, 0, 1)) for k in (0.35, 0.35, 0.8, 0.9, 1.15, 1.15)]); m = rot(0, q * 0.75, 0) @ rot(-0.15 * r.rand(), 0, 0)
        for j in range(6): k = [j * 2 + 1, (j * 2 + 2) % 12]; put(stuff, s[:, k], C[:, [j * 2, j * 2]], m, (x + q * h * 0.32, y + r.uniform(-0.3, 0.3), z))
# ── built things ──
def boxy(x, y, z, w, d, h, c, seed=0, stuff="rock", rough=0.05, m=None, bev=0.06):
    """A squared block of stone, wood or metal with worn edges. x is its middle, z its foot."""
    for ax, s in ((0, -1), (0, 1), (1, -1), (2, 1)):
        A, B = [(w, h), (d, h), (w, d)][[1, 0, 2][ax]] if False else {0: (d, h), 1: (w, h), 2: (w, d)}[ax]; nu, nv = max(6, int(A * 6)), max(6, int(B * 6)); nu, nv = min(nu, 160), min(nv, 160); u, v = np.meshgrid(np.linspace(-0.5, 0.5, nu), np.linspace(-0.5, 0.5, nv)); e = np.minimum((0.5 - np.abs(u)) * A, (0.5 - np.abs(v)) * B); q = 0 * u
        P = np.stack([q + s * w / 2, u * d, v * h], -1) if ax == 0 else np.stack([u * w, q + s * d / 2, v * h], -1) if ax == 1 else np.stack([u * w, v * d, q + h / 2], -1); f = fbm((P + np.array([x * 1.7 + seed, y, z])).reshape(-1, 3), 1.6, 4, seed).reshape(u.shape); off = f * rough - bev * (1 - smooth(0, bev * 2.2, e)); P[..., ax] += off * s; col = mix(*c[:2], np.clip(0.5 + f * 0.9, 0, 1)) * (1 + 0.25 * (1 - smooth(0, bev * 2, e)))[..., None]; P[..., 2] += h / 2; put(stuff, P if (ax == 1) == (s < 0) or ax == 2 else P[:, ::-1], col if (ax == 1) == (s < 0) or ax == 2 else col[:, ::-1], m, (x, y, z))
def column(x, y, z, h, r, c, seed=0, flutes=10, broken=False, stuff="rock"):
    H = h * (0.75 if broken else 1); lathe([(r, 0), (r * 1.0, 0.02 * H), (r * 1.06, H * 0.4), (r * 0.88, H)], c[1], stuff, 90, None, (x, y, z + r * 0.6), 1, 0.05, flutes * 2, 0.07, seed, 14, col=lambda P: mix(*c, np.clip(0.5 + fbm((P + seed).reshape(-1, 3), 1.2, 4, seed).reshape(P.shape[:2]) * 1.1, 0, 1)))
    boxy(x, y, z, r * 2.9, r * 2.9, r * 0.5, c, seed, stuff); lathe([(r * 1.35, 0), (r * 1.4, r * 0.12), (r * 1.1, r * 0.3)], c[1], stuff, 48, None, (x, y, z + r * 0.5))
    if not broken: lathe([(r * 0.9, 0), (r * 1.2, r * 0.22), (r * 1.4, r * 0.4)], c[1], stuff, 48, None, (x, y, z + H + r * 0.5)); boxy(x, y, z + H + r * 0.85, r * 3.1, r * 3.1, r * 0.55, c, seed + 1, stuff)
def archway(x, y, z, w, h, t, c, seed=0, stuff="rock"):
    """Two legs and a round top, stone by stone. w: the opening."""
    n = max(3, int(h / 1.1)); r = RS(seed)
    for s in (-1, 1):
        for i in range(n): boxy(x + s * (w / 2 + t / 2), y, z + i * h / n, t * r.uniform(0.95, 1.08), t, h / n * 0.97, c, seed + i, stuff, 0.06)
    N = 11
    for i in range(N): a = PI * (i + 0.5) / N; R = w / 2 + t / 2; boxy(0, 0, -(w / 2 + t / 2) * PI / N * 0.52, t, t * 1.04, R * PI / N * 1.02, c, seed + i + 9, stuff, 0.06, rot(0, 0, 0)) if False else _vouss(x, y, z + h, w / 2, w / 2 + t, PI * i / N, PI * (i + 0.96) / N, t, c, seed + i, stuff)
def _vouss(x, y, z, r0, r1, a0, a1, d, c, seed, stuff):
    u, v = np.meshgrid(np.linspace(a0, a1, 8), np.linspace(r0, r1, 8)); f = fbm(np.stack([u * 3, v, 0 * u + seed], -1).reshape(-1, 3), 1.5, 3, seed).reshape(u.shape); col = mix(*c[:2], np.clip(0.5 + f + 0.1 * np.sin(seed * 3), 0, 1)); put(stuff, np.stack([x + np.cos(u) * v, y - d / 2 - f * 0.05, z + np.sin(u) * v], -1), col); w, q = np.meshgrid(np.linspace(-d / 2, d / 2, 4), np.linspace(a0, a1, 8)); put(stuff, np.stack([x + np.cos(q) * r0, y + w, z + np.sin(q) * r0], -1), rgb(c[0])); put(stuff, np.stack([x + np.cos(q) * r1, y + w, z + np.sin(q) * r1], -1), rgb(c[1]))
def tower(x, y, z, r, h, wall, roof, seed=0, kind="cone", lit="#ffd890", rows=3):
    def col(P): a = np.arctan2(P[..., 1], P[..., 0]) / PI * 8; j = np.floor(P[..., 2] / (r * 0.42)); a = a + (j % 2) * 0.5; i = np.floor(a); v = np.sin(i * 12.9 + j * 78.2 + seed) * 43758.5; v = v - np.floor(v); e = np.minimum(np.minimum(a % 1, 1 - a % 1) * 1.2, np.minimum((P[..., 2] / (r * 0.42)) % 1, 1 - (P[..., 2] / (r * 0.42)) % 1)); return mix(*wall, 0.2 + 0.6 * v) * (0.62 + 0.38 * smooth(0.02, 0.12, e))[..., None]
    lathe([(r * 1.12, 0), (r, h * 0.06), (r * 0.96, h * 0.5), (r * 0.97, h * 0.9), (r * 1.2, h * 0.94), (r * 1.2, h)], wall[1], "rock", 96, None, (x, y, z), 1, 0.03, seed=seed, sub=24, col=col)
    if kind == "cone":
        lathe([(r * 1.42, 0), (r * 1.0, r * 0.75), (r * 0.42, r * 1.9), (0.02, r * 3.0)], roof[1], "satin", 72, None, (x, y, z + h), 1, col=lambda P: mix(*roof, np.clip(0.4 + 0.5 * np.sin(P[..., 2] * 9 / r) ** 2 + 0.2 * np.sin(np.arctan2(P[..., 1], P[..., 0]) * 18 + np.floor(P[..., 2] * 3 / r) * 3), 0, 1)), sub=12); lathe([(0.0, 0), (r * 0.12, r * 0.1), (0, r * 0.25)], "#d8b860", "metal", 16, None, (x, y, z + h + r * 2.95))
    elif kind == "dome": lathe([(r * 1.1, 0), (r * 1.25, r * 0.5), (r * 0.95, r * 1.15), (r * 0.35, r * 1.6), (r * 0.08, r * 2.0), (0.01, r * 2.5)], roof[1], "satin", 72, None, (x, y, z + h), 1, col=lambda P: mix(*roof, 0.5 + 0.5 * np.sin(np.arctan2(P[..., 1], P[..., 0]) * 12)))
    else:
        for i in range(9): a = i / 9 * 2 * PI; boxy(0, -r * 1.12, 0, r * 0.42, r * 0.22, r * 0.5, wall, i, "rock", 0.02, rot(0, 0, a)) if False else boxy(x + np.sin(a) * r * 1.1, y - np.cos(a) * r * 1.1, z + h, r * 0.42, r * 0.3, r * 0.5, wall, i)
    if lit:
        for i in range(rows): window(x + (0.32 * r if i % 2 else -0.28 * r), y - r * 1.0, z + h * (0.25 + 0.55 * i / max(1, rows - 1 or 1)), r * 0.17, r * 0.42, lit, wall[0])
def window(x, y, z, w, h, c="#ffd890", frame="#4a3a34", stuff="glow"):
    u, v = np.meshgrid(np.linspace(-1, 1, 15), np.linspace(0, 1, 9)); top = h + w * np.sqrt(np.clip(1 - u ** 2, 0, 1)); f = lambda k, dy: np.stack([x + u * w * k, y - dy + 0 * u, z - (k - 1) * w + v * (top * 1.0 + (k - 1) * w * 2)], -1); put("rock", f(1.35, 0.05), rgb(frame)); put(stuff, f(1, 0.09), mix(c, "#ffffff", 0.25 * v)); tube([(x, y - 0.11, z), (x, y - 0.11, z + h + w)], [w * 0.08, w * 0.08], frame, None, 6, "rock")
def house(x, y, z, w, h, wall, roof, seed=0, lit="#ffd890", snow=None, depth=None):
    d = depth or w * 0.8; boxy(x, y, z, w, d, h, wall, seed, "satin", 0.03); rh = w * 0.62; o = w * 0.14
    for s in (-1, 1):
        u, v = np.meshgrid(np.linspace(0, 1, 26), np.linspace(-0.5, 0.5, 9)); X = s * (w / 2 + o) * (1 - u); Z = h - o * 0.9 + (rh + o * 0.9) * u; tl = (u * 9) % 1; put("satin", np.stack([x + X, y + v * (d + o * 2), z + Z + 0.05 * w * (1 - tl) * 0.5], -1) if s > 0 else np.stack([x + X, y + v * (d + o * 2), z + Z + 0.05 * w * (1 - tl) * 0.5], -1)[:, ::-1], (mix(*roof, np.clip(1 - tl + 0.1, 0, 1)) if s > 0 else mix(*roof, np.clip(1 - tl + 0.1, 0, 1))[:, ::-1]) if not snow else rgb(snow))
    u, v = np.meshgrid(np.linspace(-1, 1, 15), np.linspace(0, 1, 6)); put("satin", np.stack([x + u * w / 2, y - d / 2 - 0 * u, z + h + v * rh * (1 - np.abs(u))], -1), mix(*wall, 0.6 + 0 * u)); boxy(x + w * 0.25, y, z + h + rh * 0.3, w * 0.16, w * 0.16, rh * 0.85, ("#6a5048", "#8a6a5c"), seed)
    if snow:
        for s in (-1, 1): tube([(x + s * (w / 2 + o), y - d / 2 - o, z + h - o * 0.7), (x, y - d / 2 - o, z + h + rh + o * 0.3)], [w * 0.07, w * 0.08], snow, None, 12, "snow", 0.15, seed)
    if lit: window(x - w * 0.22, y - d / 2, z + h * 0.38, w * 0.1, w * 0.12, lit); window(x + w * 0.22, y - d / 2, z + h * 0.38, w * 0.1, w * 0.12, lit); window(x, y - d / 2, z + h + rh * 0.2, w * 0.07, w * 0.08, lit)
def cog(x, y, z, r, c, teeth=12, turn=0.0, th=None, stuff="iron", spokes=5):
    n = teeth * 16; a = np.arange(n) / n * 2 * PI + turn; t = np.sin(np.arange(n) / n * 2 * PI * teeth); R = r * (0.9 + 0.13 * smooth(-0.35, 0.35, t)); th = th or r * 0.22; ring = lambda k, d: np.stack([x + np.cos(a) * k, 0 * a + y - d, z + np.sin(a) * k], -1); q = 0.62 * r; f = lambda P, k: put(stuff, P, mix(*c, np.clip(k + 0.35 * fbm(P.reshape(-1, 3), 1.2, 3, r).reshape(P.shape[:2]), 0, 1)), wrap=True); f(np.stack([ring(R, 0), ring(R, th * 0.9), ring(R * 0.985, th), ring(R * 0.9, th), ring(0 * a + q * 1.06, th), ring(0 * a + q, th * 0.9), ring(0 * a + q, 0)]), 0.5)
    for i in range(spokes): b = i / spokes * 2 * PI + turn; tube([(x + np.cos(b) * r * 0.12, y - th * 0.5, z + np.sin(b) * r * 0.12), (x + np.cos(b) * r * 0.68, y - th * 0.5, z + np.sin(b) * r * 0.68)], [r * 0.1, r * 0.075], *c, 10, stuff)
    lathe([(0.0, 0.3), (0.6, 0.28), (0.95, 0.15), (1, 0), (1, -0.6)], c[1], stuff, 30, rot(PI / 2), (x, y - th, z), r * 0.2)
def pipe(P, r, c, seed=0, rings=True, stuff="iron"):
    q = tube(P, [r], *c, 26, stuff, 0.02, seed, 10)
    if rings:
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); 
        for s in np.arange(r * 1.2, L[-1], max(2.4, r * 5)): i = int(np.searchsorted(L, s)); i = min(max(i, 1), len(q) - 1); d = q[i] - q[i - 1]; d = d / (np.linalg.norm(d) + 1e-9) * r * 0.22; tube([q[i] - d, q[i] - d * 0.9, q[i] + d * 0.9, q[i] + d], [r * 1.0, r * 1.22, r * 1.22, r * 1.0], c[1], c[1], 26, stuff)
def tank(x, y, z, r, h, c, seed=0, stuff="iron"):
    lathe([(r, 0), (r, h * 0.5), (r, h), (r * 0.86, h + r * 0.28), (r * 0.45, h + r * 0.5), (0, h + r * 0.56)], c[1], stuff, 72, None, (x, y, z), 1, 0.02, seed=seed, sub=16, col=lambda P: mix(*c, np.clip(0.55 + 0.9 * fbm((P * np.array([1, 1, 0.3]) + seed).reshape(-1, 3), 0.9, 4, seed).reshape(P.shape[:2]), 0, 1)))
    for i in range(int(h / (r * 0.9)) + 1): lathe([(1.0, -0.06), (1.05, -0.05), (1.05, 0.05), (1.0, 0.06)], c[0], stuff, 72, None, (x, y, z + i * h / max(1, int(h / (r * 0.9)))), r)
def rope(a, b, sag, r, c, n=12, stuff="bark"): a, b = np.array(a, float), np.array(b, float); P = [a * (1 - t) + b * t - np.array([0, 0, sag * 4 * t * (1 - t)]) for t in np.linspace(0, 1, n)]; tube(P, [r], c, None, 8, stuff, 0, 0, 3); return P
def bulb(x, y, z, r, c, stuff="glow", squash=1.0): lathe([(0, -r * squash), (r * 0.72, -r * 0.7 * squash), (r, 0), (r * 0.72, r * 0.7 * squash), (0, r * squash)], c, stuff, 26, None, (x, y, z), 1, col=lambda P: mix(c, "#ffffff", np.clip(0.35 - 0.3 * P[..., 2] / r, 0, 1)))
def marquee(x, y, z, r, h, a, b, seed=0, n=16, flag="#d8a848"):
    """A round striped tent."""
    st = lambda P: np.where((np.sin(np.arctan2(P[..., 1], P[..., 0]) * n / 2 + 0.4) > 0)[..., None], rgb(a), rgb(b)); lathe([(r * 0.94, 0), (r * 0.94, h * 0.42)], a, "cloth", 128, None, (x, y, z), 1, 0.03, seed=seed, col=st); lathe([(r * 1.1, h * 0.38), (r * 1.08, h * 0.44), (r * 0.62, h * 0.62), (r * 0.22, h * 0.86), (0.02, h)], a, "cloth", 128, None, (x, y, z), 1, 0.0, n, 0.05, seed, 10, col=st)
    m = 64; u = np.arange(m + 1) / m * 2 * PI; q = np.abs(np.sin(u * n / 2)); put("cloth", np.stack([np.stack([x + np.cos(u) * r * 1.1, y + np.sin(u) * r * 1.1, z + h * 0.40 - k * h * (0.05 + 0.05 * q)], -1) for k in (0, 1)]), rgb(flag)); tube([(x, y, z + h * 0.98), (x, y, z + h * 1.16)], [r * 0.02], "#c8b080"); u, v = np.meshgrid(np.linspace(0, 1, 9), np.linspace(-1, 1, 3)); put("cloth", np.stack([x + u * r * 0.4, y + 0.06 * np.sin(u * 7), z + h * 1.11 + v * h * 0.045 * (1 - u) + 0.01 * h * np.sin(u * 6)], -1), rgb(flag))
def wheel(x, y, z, r, c, cars, n=10):
    for d in (-0.5, 0.5):
        for k in (1.0, 0.72): a = np.linspace(0, 2 * PI, 70); tube(np.stack([x + np.cos(a) * r * k, 0 * a + y + d * r * 0.12, z + np.sin(a) * r * k], -1), [r * 0.022], *c, 8, "satin", 0, 0, 1)
        for i in range(n): a = i / n * 2 * PI; tube([(x, y + d * r * 0.12, z), (x + np.cos(a) * r, y + d * r * 0.12, z + np.sin(a) * r)], [r * 0.014], *c, 6, "satin", 0, 0, 1)
    for s in (-1, 1): tube([(x, y - r * 0.12, z), (x + s * r * 0.5, y - r * 0.12, z - r * 1.35)], [r * 0.035, r * 0.05], *c, 10, "satin")
    for i in range(n): a = i / n * 2 * PI; X, Z = x + np.cos(a) * r, z + np.sin(a) * r; q = cars[i % len(cars)]; lathe([(0, -0.2), (0.6, -0.16), (0.72, 0.1), (0.72, 0.18)], q, "gloss", 24, None, (X, y, Z - r * 0.1), r * 0.13); lathe([(0.8, 0.5), (0.4, 0.72), (0, 0.8)], q, "gloss", 24, None, (X, y, Z - r * 0.12), r * 0.13); bulb(X, y - r * 0.1, Z, r * 0.028, "#ffe8b0")
    lathe([(0, 0.4), (0.7, 0.3), (1, 0), (1, -0.5)], cars[0], "gloss", 30, rot(PI / 2), (x, y - r * 0.14, z), r * 0.13)
def fall(x, y, z0, z1, w, c, seed=0):
    """Falling water."""
    u, v = np.meshgrid(np.linspace(-1, 1, 40), np.linspace(0, 1, 60)); f = fbm(np.stack([u * w * 1.6, v * 1.2, 0 * u + seed], -1).reshape(-1, 3), 1.4, 4, seed).reshape(u.shape); put("satin", np.stack([x + u * w * (1 + 0.14 * (1 - v)), y - 0.5 * np.sqrt(np.clip(1 - u ** 2, 0, 1)) - f * 0.3, z0 + v * (z1 - z0)], -1), mix(*c, np.clip(0.5 + f * 1.6 + 0.25 * (1 - v) ** 3, 0, 1)))
    for i in range(7): r = RS(seed + i); blob((x + r.uniform(-1, 1) * w, y - 0.6, z0 + 0.05), (w * 0.35, 0.5, w * 0.22), c[1], "#ffffff", i, 0.1, 0.05, 1.5, "snow", 34)
def cloud(x, y, z, w, c=("#b8c4d8", "#ffffff"), seed=0, n=7, flat=0.5):
    r = RS(seed)
    for i in range(n): t = i / (n - 1) * 2 - 1; q = w * (0.36 - 0.17 * abs(t)) * r.uniform(0.85, 1.15); blob((x + t * w * 0.72, y - 0.1 * r.rand() * w, z + q * 0.35), (q * 1.15, q * 0.8, q * (0.6 + flat * 0.5)), *c, seed + i, 0.05, 0.035, 1.3, "snow", 60)
def rib(x, y, z, w, h, c, seed=0, th=0.4):
    """One bow of a rib cage, or of a wrecked ship."""
    for s in (-1, 1): a = np.linspace(-0.45, 0.5 * PI, 14); tube([(x + s * np.cos(t) * w, y + 0.12 * h * s * 0, z + h * 0.35 + np.sin(t) * h * 0.65) for t in a], [th * 0.45, th, th * 1.1, th], *c, 16, "satin", 0.12, seed)
def candle(x, y, z, h, r, c, flame=True, seed=0):
    rr = RS(seed); lathe([(r, 0), (r, h * 0.5), (r * 1.02, h * 0.97), (r * 0.85, h), (0, h * 0.985)], c[1], "satin", 40, None, (x, y, z), 1, 0.03, seed=seed, sub=10, col=lambda P: mix(*c, np.clip(P[..., 2] / h + 0.1 + 0.25 * (np.sin(np.arctan2(P[..., 1], P[..., 0]) * 2 + P[..., 2] * 3 / r * 0.35) > 0.2), 0, 1)))
    for i in range(6): a = rr.uniform(PI, 2 * PI); L = h * rr.uniform(0.08, 0.3); tube([(x + np.cos(a) * r, y + np.sin(a) * r, z + h * 0.99), (x + np.cos(a) * r * 1.06, y + np.sin(a) * r * 1.06, z + h * 0.99 - L)], [r * 0.12, r * 0.16], c[1], c[1], 8, "satin")
    if flame: tube([(x, y, z + h), (x, y, z + h + r * 0.6)], [r * 0.06], "#3a2a24"); lathe([(0, 0), (0.42, 0.35), (0.36, 0.75), (0.1, 1.35), (0, 1.7)], "#ffd070", "glow", 24, None, (x, y, z + h + r * 0.35), r * 0.95, col=lambda P: mix("#fff0b0", "#ff8a30", np.clip(P[..., 2] / 1.6, 0, 1)))
def torch(x, y, z, s=1.0, metal=("#3a3234", "#6a5a50")):
    lathe([(0.1, 0), (0.12, 0.8), (0.34, 1.0), (0.4, 1.25)], metal[1], "iron", 24, None, (x, y, z), s, col=lambda P: mix(*metal, np.clip(P[..., 2] / 1.2, 0, 1))); lathe([(0, 1.1), (0.36, 1.4), (0.3, 1.9), (0.1, 2.5), (0, 2.8)], "#ffb040", "glow", 24, None, (x, y, z), s, 0.12, col=lambda P: mix("#fff2b8", "#ff7a20", np.clip((P[..., 2] - 1.2) / 1.5, 0, 1)))
def coral(x, y, z, h, c, seed=0, depth=3):
    r = RS(seed)
    def go(p, a, l, w, k): q = p + np.array([np.sin(a), 0, np.cos(a)]) * l; tube([p, (p + q) / 2 + np.array([r.uniform(-0.08, 0.08) * l, 0, 0]), q], [w, w * 0.8], *c, 12, "satin", 0.15, seed); (go(q, a - r.uniform(0.3, 0.6), l * 0.75, w * 0.76, k - 1), go(q, a + r.uniform(0.3, 0.6), l * 0.75, w * 0.76, k - 1)) if k else bulb(*q, w * 0.95, c[1], "satin")
    for i in range(3): go(np.array([x + (i - 1) * h * 0.12, y, z]), (i - 1) * 0.45, h * 0.38, h * 0.06, depth)

# ── bits for single places ──
def pumpkin(x, y, z, r, c=("#8a5228", "#d8935a"), seed=0): lathe([(0.1, 0.0), (0.7, 0.06), (1.0, 0.5), (0.86, 1.0), (0.4, 1.24), (0.12, 1.12)], c[1], "satin", 140, None, (x, y, z), r, 0.02, 14, 0.09, seed, 8, col=lambda P: mix(*c, np.clip(0.25 + 0.5 * P[..., 2] / 1.2 + 0.3 * (1 - np.abs(np.cos(np.arctan2(P[..., 1], P[..., 0]) * 7)) ** 5), 0, 1))); tube([(x, y, z + r * 1.1), (x + r * 0.05, y, z + r * 1.35), (x + r * 0.22, y, z + r * 1.55)], [r * 0.14, r * 0.09, r * 0.1], "#5a6a3a", "#8a9a5a", 14, "bark", 0.2)
def pod(x, y, z, L, c=("#4a7a34", "#a4c86a"), a=0.0, seed=0):
    u = np.linspace(0, 1, 9); Q_ = np.stack([x + np.sin(a) * L * (u - 0.5) + 0.12 * L * np.sin(u * PI) * np.cos(a), 0 * u + y, z - np.cos(a) * L * (u - 0.5)], 1); tube(Q_, [L * 0.01, L * 0.07, L * 0.1, L * 0.11, L * 0.1, L * 0.07, L * 0.01], *c, 22, "satin", 0.03, seed)
    for i in range(5): t = 0.22 + 0.14 * i; k = int(t * 8); bulb(Q_[k][0] + (t * 8 - k) * (Q_[k + 1][0] - Q_[k][0]), y - L * 0.075, Q_[k][2] + (t * 8 - k) * (Q_[k + 1][2] - Q_[k][2]), L * 0.062, c[1], "satin")
def vine(x, y, z, h, r, c=("#3f6a34", "#7fa650"), seed=0, leaves=10, size=2.2):
    q = tube([(x + 0.5 * r * np.sin(t * 7 + seed), y, z + t * h) for t in np.linspace(0, 1, 12)], [r, r * 0.8, r * 0.6], *c, 22, "leafy", 0.12, seed); tube([(x + 0.5 * r * np.sin(t * 7 + seed) + r * 1.1 * np.cos(t * 26), y + r * 1.1 * np.sin(t * 26), z + t * h) for t in np.linspace(0, 1, 60)], [r * 0.28], c[1], c[0], 9, "leafy", 0, 0, 2)
    for i in range(leaves): k = q[int((i + 0.6) / leaves * (len(q) - 1))]; s = 1 if i % 2 else -1; P_, C_ = leaf(size, size * 0.42, 0.3, 0.9, 0.04, 6, seed + i, c[0], c[1], c[1]); put("leafy", P_, C_, rot(0.2, s * 1.15, 0), (k[0] + s * r * 0.5, k[1] - r * 0.7, k[2]))
def barn(x, y, z, w, wall=("#6a3a30", "#9a5a48"), roof=("#4a4648", "#8a8480"), lit="#ffd890"): house(x, y, z, w, w * 0.62, wall, roof, 3, lit); boxy(x, y - w * 0.42, z, w * 0.3, 0.1, w * 0.36, ("#4a2a24", "#6a4034"))
def mill(x, y, z, h, wall=("#b0a490", "#e4dac4"), sail=("#8a7050", "#e8dcc0"), turn=0.4):
    lathe([(h * 0.24, 0), (h * 0.19, h * 0.5), (h * 0.15, h * 0.86), (h * 0.17, h * 0.88)], wall[1], "rock", 60, None, (x, y, z), 1, 0.02, col=lambda P: mix(*wall, np.clip(0.55 + fbm(P.reshape(-1, 3), 1.6 / h * 8, 4, 2).reshape(P.shape[:2]), 0, 1))); lathe([(h * 0.18, 0), (h * 0.14, h * 0.1), (0, h * 0.19)], "#6a4a3a", "satin", 40, None, (x, y, z + h * 0.88)); cx, cy, cz = x, y - h * 0.22, z + h * 0.9
    for i in range(4):
        a = i * PI / 2 + turn; d = np.array([np.sin(a), 0, np.cos(a)]); e = np.array([np.cos(a), 0, -np.sin(a)]); o = np.array([cx, cy, cz]); tube([o, o + d * h * 0.55], [h * 0.012], sail[0], None, 8, "bark"); u, v = np.meshgrid(np.linspace(0, 1, 5), np.linspace(0, 1, 13)); put("cloth", o + d * (h * (0.12 + 0.42 * v))[..., None] + e * (h * 0.11 * u)[..., None], mix(*sail, np.where((v * 12).astype(int) % 2 == 0, 0.75, 1.0)))
    window(x, y - h * 0.2, z + h * 0.45, h * 0.03, h * 0.05); window(x, y - h * 0.24, z, h * 0.045, h * 0.1, "#4a3428")
def sea(z, c, foam="#e8f4f4", y0=-8, y1=30, wave=0.12):
    X, Y = np.meshgrid(np.linspace(0, SPAN[0], 420), np.linspace(y0, y1, 90)); f = tile(X, Y * 2.2, SPAN[0], 26, 4, 6); put("water", np.stack([X, Y, z + f * wave * 2.5 + (Y - y0) * 0.07], -1), mix(mix(*c, np.clip(0.5 + f * 1.2, 0, 1)), foam, smooth(0.3, 0.45, f) * 0.7))
def boat(x, y, z, w, hull=("#5a3a2c", "#9a6a48"), sail="#e8dcc8"):
    u, v = np.meshgrid(np.linspace(-1, 1, 30), np.linspace(0, 1, 10)); put("bark", np.stack([x + u * w * (0.7 + 0.3 * v), y - w * 0.22 * np.sqrt(np.clip(1 - u ** 4, 0, 1)) * (0.5 + 0.5 * v), z + v * w * 0.32 + 0.14 * w * u ** 4 * v], -1), mix(*hull, 0.5 + 0.4 * np.sin(v * 16))); tube([(x, y, z), (x, y, z + w * 1.7)], [w * 0.03], hull[0])
    for s, k in ((1, 1.0), (-1, 0.75)): u, v = np.meshgrid(np.linspace(0, 1, 12), np.linspace(0, 1, 14)); put("cloth", np.stack([x + s * u * (1 - v) * w * 0.75 * k + s * 0.03 * w, y - 0.12 * w * np.sin(u * PI) * (1 - v), z + w * 0.42 + v * w * 1.2 * k], -1), rgb(sail))
def cabbages(n, seed, r, pal, z=0.0, y=0):
    for i, (x, q) in enumerate(many(n, seed, 0.3)): K.cabbage(x, y, z, r * q.uniform(0.8, 1.2), seed + i, pal)
def bridge(x, y, z, w, c, posts=6, stuff="bark"):
    for i in range(int(w * 2)): t = (i + 0.5) / int(w * 2); boxy(x - w / 2 + t * w, y, z - 0.6 * 4 * t * (1 - t) * w * 0.08, w / int(w * 2) * 0.86, 1.2, 0.16, c, i, stuff, 0.02)
    for i in range(posts): t = i / (posts - 1); X = x - w / 2 + t * w; tube([(X, y - 0.6, z - 0.2 - 0.6 * 4 * t * (1 - t) * w * 0.08), (X, y - 0.6, z + 1.1 - 0.6 * 4 * t * (1 - t) * w * 0.08)], [0.08], c[0], None, 8, stuff)
    rope((x - w / 2, y - 0.6, z + 1.05), (x + w / 2, y - 0.6, z + 1.05), 0.6 * w * 0.08, 0.05, c[1])
def shelf(x, y, z, w, seed=0, wood=("#5a3a28", "#8a6040"), kind="pots"):
    r = RS(seed); boxy(x, y, z, w, 1.1, 0.28, wood, seed, "bark", 0.02); [boxy(x + s * w * 0.4, y + 0.1, z - 0.7, 0.22, 0.8, 0.72, wood, seed, "bark", 0.02) for s in (-1, 1)]; X = x - w / 2 + 0.7
    while X < x + w / 2 - 0.5:
        k = r.randint(4); c = [("#7a4430", "#b87858"), ("#4a6a72", "#8aaab0"), ("#8a7440", "#c8b070"), ("#6a5a6a", "#a894a0")][r.randint(4)]; q = r.uniform(0.35, 0.55)
        if k == 0: lathe([(0.62, 0), (0.8, 1.1), (0.95, 1.12), (0.95, 1.4), (0.8, 1.42)], c[1], "satin", 36, None, (X, y, z + 0.28), q, col=lambda P: mix(*c, np.clip(P[..., 2] / 1.4, 0, 1))); bush(X, y, z + 0.28 + q * 1.3, q * 0.9, ("#3a5a34", "#7f9f5a"), seed + int(X * 3), 3)
        elif k == 1: lathe([(0.8, 0), (0.85, 1.2), (0.6, 1.6), (0.42, 1.7), (0.42, 2.0), (0.5, 2.05)], c[1], "gloss", 36, None, (X, y, z + 0.28), q, col=lambda P: mix(*c, np.clip(P[..., 2] / 2, 0, 1)))
        elif k == 2: [boxy(X + (j - 1) * q * 0.55, y, z + 0.28, q * 0.45, 0.8, q * r.uniform(1.6, 2.3), [("#6a3a34", "#9a5a50"), ("#3a5a5a", "#6a8a86"), ("#7a6a3a", "#b0a060")][j], j, "satin", 0.01) for j in range(3)]
        else: lathe([(0.7, 0), (0.95, 0.5), (0.7, 1.1), (0.75, 1.2)], c[1], "satin", 36, None, (X, y, z + 0.28), q, col=lambda P: mix(*c, np.clip(P[..., 2] / 1.2, 0, 1)))
        X += r.uniform(1.3, 2.0)
def lampshade(x, y, z0, z, c, s=1.0): tube([(x, y, z0), (x, y, z)], [0.05 * s], "#3a302c"); lathe([(0.12, 0.7), (0.3, 0.62), (0.95, 0.0), (0.9, 0.0), (0.25, 0.55)], c[1], "satin", 40, None, (x, y, z), s, col=lambda P: mix(*c, np.clip(P[..., 2] * 1.3, 0, 1))); bulb(x, y, z + 0.05 * s, 0.3 * s, "#ffe9b0")
def drape(x0, x1, y, z0, z1, c, n=8, stuff="cloth", hem=None):
    u, v = np.meshgrid(np.linspace(0, 1, n * 14), np.linspace(0, 1, 24)); f = np.sin(u * n * 2 * PI) * (0.6 + 0.4 * v) + 0.3 * np.sin(u * n * 5.1 + v * 2); C = mix(*c, np.clip(0.5 - 0.5 * f, 0, 1)); C = mix(C, hem, (v < 0.05) * 1.0) if hem else C; put(stuff, np.stack([x0 + u * (x1 - x0), y + f * 0.4, z0 + v * (z1 - z0)], -1), C)
def chain(x, y, z0, z1, r=0.14, c=("#4a4446", "#8a807a")):
    n = max(2, int((z1 - z0) / (r * 2.6)))
    for i in range(n): a = np.linspace(0, 2 * PI, 11); z = z0 + (i + 0.5) * (z1 - z0) / n; q = i % 2; tube(np.stack([x + np.cos(a) * r * (0.3 if q else 1), y + np.cos(a) * r * (0.9 if q else 0), z + np.sin(a) * r * 1.7], -1), [r * 0.3], *c, 7, "iron", 0, 0, 1)
def crane(x, y, z, h, c, s=1):
    def lat(a, b, w, n):
        a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); e = np.array([d[2], 0, -d[0]]) * w / 2; [tube([a + e * k, b + e * k], [w * 0.09], *c, 8, "iron", 0, 0, 1) for k in (-1, 1)]; [tube([a + (b - a) * i / n + e * (1 if i % 2 else -1), a + (b - a) * (i + 1) / n - e * (1 if i % 2 else -1)], [w * 0.06], *c, 6, "iron", 0, 0, 1) for i in range(n)]
    lat((x, y, z), (x, y, z + h), h * 0.09, 12); lat((x - s * h * 0.25, y, z + h * 0.9), (x + s * h * 0.75, y, z + h * 0.98), h * 0.06, 14); boxy(x - s * h * 0.22, y, z + h * 0.78, h * 0.14, 1, h * 0.1, ("#4a4648", "#7a7470")); boxy(x + s * h * 0.06, y - 0.4, z + h * 0.8, h * 0.1, 1, h * 0.09, c); window(x + s * h * 0.06, y - 1.1, z + h * 0.83, h * 0.025, h * 0.02); chain(x + s * h * 0.62, y, z + h * 0.45, z + h * 0.95, h * 0.012); boxy(x + s * h * 0.62, y, z + h * 0.36, h * 0.14, 1.2, h * 0.09, ("#5a4a3a", "#9a7a50"), 4)
def clockface(x, y, z, r, c=("#c8b890", "#f0e6cc"), rim=("#6a4a34", "#b08050"), t=(0.9, 2.3)):
    lathe([(0, 0.1), (0.92, 0.1), (0.96, 0.2), (1.06, 0.24), (1.12, 0.1), (1.1, -0.5)], c[1], "satin", 90, rot(PI / 2), (x, y, z), r, col=lambda P: np.where((np.hypot(P[..., 0], P[..., 1]) > 0.93)[..., None], rgb(rim[1]), np.where((np.hypot(P[..., 0], P[..., 1]) < 0.02)[..., None], rgb(rim[0]), rgb(c[1])))); f = lambda a, b, d, w, k: tube([(x + np.sin(a) * r * b, y - r * 0.16, z + np.cos(a) * r * b), (x + np.sin(a) * r * d, y - r * 0.16, z + np.cos(a) * r * d)], [r * w, r * w * k], rim[0], None, 8, "iron")
    [f(i / 12 * 2 * PI, 0.76, 0.88, 0.022 if i % 3 else 0.04, 1) for i in range(12)]; f(t[0], -0.08, 0.5, 0.045, 0.4); f(t[1], -0.1, 0.74, 0.032, 0.4)
def lolly(x, y, z, h, r, a, b, stick="#e0d0c0"):
    tube([(x, y, z), (x, y, z + h)], [r * 0.09], stick); lathe([(0, 0.3), (0.6, 0.27), (0.93, 0.13), (1, 0), (0.93, -0.13), (0, -0.3)], a, "gloss", 90, rot(PI / 2), (x, y, z + h + r * 0.8), r, sub=9, col=lambda P: np.where((np.sin(np.arctan2(P[..., 1], P[..., 0]) * 3 + np.hypot(P[..., 0], P[..., 1]) * 9) > 0)[..., None], rgb(a), rgb(b)))
def cakes(x, y, z, w, tiers, body, ice, seed=0, drip=True):
    h = 0
    for i, (k, t) in enumerate(tiers):
        r = w * k; lathe([(r, 0), (r, t * 0.5), (r, t)], body[1], "satin", 110, None, (x, y, z + h), 1, 0.04, seed=seed + i, sub=14, col=lambda P: mix(*body, np.clip(0.5 + 0.9 * fbm(P.reshape(-1, 3), 1.4, 4, seed + i).reshape(P.shape[:2]) - 0.5 * (np.abs(P[..., 2] / t - 0.42) < 0.06), 0, 1))); n = 200; a = np.arange(n) / n * 2 * PI; m = max(7, int(r * 3)); d = (0.2 + 0.18 * np.sin(a * m) * np.sin(a * 3 + seed) + 0.16 * np.sin(a * m + 1)) * min(t, 3.0); put("snow", np.stack([np.stack([x + np.cos(a) * R, y + np.sin(a) * R, z + h + t + dz - q * d], -1) for R, dz, q in ((r * 1.0, -0.02, 1.0), (r * 1.05, 0, 0.95), (r * 1.06, 0.02, 0.6), (r * 1.05, 0.08 * r ** 0.5, 0), (r * 0.94, 0.14 * r ** 0.5, 0), (0.01, 0.15 * r ** 0.5, 0))]), mix(ice[0], ice[1], np.linspace(0.1, 1, 6)[:, None] * np.ones((1, n))), wrap=True); h += t + 0.06 * r ** 0.5
    return z + h
def swirl(x, y, z, r, c, h=None):
    h = h or r * 1.7; n = 80; u, v = np.meshgrid(np.arange(n) / n * 2 * PI, np.linspace(0, 1, 60)); tw = u * 5 + v * 9; R = r * (1 - v) ** 0.8 * (1 + 0.13 * np.sin(tw)) * (1 - 0.12 * np.abs(np.sin(v * PI * 3.4)) ** 4); put("snow", np.stack([x + R * np.cos(u), y + R * np.sin(u), z + v * h], -1), mix(*c, np.clip(0.55 + 0.45 * np.sin(tw), 0, 1)), wrap=True)
def bone(a, b, r, c=("#a89c80", "#e4dcc4")): a, b = np.array(a, float), np.array(b, float); tube([a, a * 0.7 + b * 0.3, a * 0.3 + b * 0.7, b], [r * 1.15, r * 0.75, r * 0.75, r * 1.15], *c, 18, "satin", 0.08); d = (b - a) / np.linalg.norm(b - a); e = np.array([d[2], 0, -d[0]]); [bulb(*(p + e * s * r * 0.9), r * 1.05, c[1], "satin") for p in (a, b) for s in (-1, 1)]
def shield(x, y, z, r, a, b, m="#c8a860"):
    u, v = np.meshgrid(np.linspace(-1, 1, 30), np.linspace(-1, 1, 36)); w = np.where(v > 0, 1, np.sqrt(np.clip(1 - v ** 2, 0, 1)) ** 0.9); f = lambda k, d, c: put("satin", np.stack([x + u * w * r * 0.8 * k, y - d - 0.25 * r * (1 - (u * w) ** 2), z + v * r * k], -1), c); f(1.12, 0, rgb(m)); f(1.0, 0.05, np.where(((u > 0) ^ (v > 0))[..., None], rgb(a), rgb(b)))
def banner(x, y, z, w, h, a, b): u, v = np.meshgrid(np.linspace(-1, 1, 20), np.linspace(0, 1, 26)); cut = 0.16 * h * (1 - np.abs(u)); put("cloth", np.stack([x + u * w / 2, y - 0.12 * np.sin(u * 5 + v * 2), z - v * (h - cut * 0 - (1 - np.abs(u)) * -0.0) + (v > 0.99) * cut], -1), np.where(((np.abs(u) > 0.78) | (np.hypot(u * w / 2, (v - 0.4) * h) < w * 0.24))[..., None], rgb(b), rgb(a))); tube([(x - w * 0.6, y, z + 0.05), (x + w * 0.6, y, z + 0.05)], [0.09], "#b8944a", None, 8, "metal")
