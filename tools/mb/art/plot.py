"""World 1, the kitchen garden: every layer of the picture. python plot.py <layer> <out.png> [size of the picture, 0.3 = a quick look]
Layers: far, mid, near, soil, trim, cap, side, lawn, cloud0-2, and one picture for each plant (see PLANTS)."""
import sys, math, numpy as np; sys.path.insert(0, __file__.rsplit("/", 1)[0])
from kit import *
R = np.random.RandomState
def tree(x, y, z, h, seed, lo="#0f5a3a", hi="#93d63c", n=1500, leafsize=0.22, trunk="#6a4430"):
    r = R(seed); w = h * 0.3; b = [(x + r.normal() * w * 0.75, y + r.normal() * w * 0.3, z + h * (0.52 + 0.4 * r.rand()), w * (0.55 + 0.35 * r.rand()), w * 0.55, w * (0.42 + 0.25 * r.rand())) for _ in range(7)] + [(x, y, z + h * 0.8, w * 0.8, w * 0.7, w * 0.6)]; foliage(b, n, leafsize * h / 3, lo, hi, seed); tube([(x, y, z - 0.2), (x + r.normal() * 0.04 * h, y, z + h * 0.25), (x + r.normal() * 0.05 * h, y, z + h * 0.5), (x, y, z + h * 0.75)], [h * 0.085, h * 0.05, h * 0.03], trunk, "#93613c", 10, "wood", 0.4, seed)
    for k in range(3): q = b[k]; tube([(x, y, z + h * (0.34 + 0.06 * k)), ((x + q[0]) / 2, y - 0.03, z + h * 0.5), q[:3]], [h * 0.026, h * 0.01], trunk, n=7, stuff="wood")
def roof(x0, x1, y, z0, z1, d, c, seed=0, rows=9):
    """Rows of round-ended tiles, front slope."""
    r = R(seed)
    for j in range(rows):
        k = j / rows; n = int((x1 - x0) / 0.16)
        for i in range(n + 1):
            w = (x1 - x0) / n; xx = x0 + (i + 0.5 * (j % 2)) * w; board(xx, z0 + (z1 - z0) * (k + 1.45 / rows), w * 0.96, (z1 - z0) / rows * 1.6, y + d * k - 0.03 + r.rand() * 0.012, 0.035, c, seed + i * 7 + j * 31, "round", PI + r.normal() * 0.02, "clay") if x0 - 0.01 <= xx <= x1 + 0.01 else None
def house(x, y, z, s=1.0, wall="#f3e7cf", rf="#c9502e", seed=1):
    for i in range(12): board(x - 1.1 * s + i * 0.2 * s, z, 0.21 * s, 1.3 * s, y, 0.08, wall, seed + i)
    for i in range(12): h = 1.05 * s * (1 - abs(i - 5.5) / 6.4); board(x - 1.1 * s + i * 0.2 * s, z + 1.28 * s, 0.21 * s, h, y, 0.08, wall, seed + i + 20)
    for sd in (-1, 1):
        for j in range(10): k = j / 9.0; board(x + sd * (1.36 * s * (1 - k)), z + 1.17 * s + 1.36 * s * k, 0.26 * s, 0.34 * s, y - 0.12 - 0.012 * j, 0.1, rf, j + seed * 3, "round", PI - sd * 0.79, "clay")
    pot(x, y - 0.14, z + 2.42 * s, 0.09 * s, 0.24 * s, rf, moss=False)
    for wx in (-0.55, 0.55): board(x + wx * s, z + 0.55 * s, 0.4 * s, 0.5 * s, y - 0.05, 0.05, "#3f6a86", 3, stuff="glass"); [board(x + (wx + q) * s, z + 0.52 * s, 0.05 * s, 0.56 * s, y - 0.09, 0.05, "#ffffff", 4) for q in (-0.21, 0, 0.21)]; [board(x + (wx - 0.24) * s, z + (0.54 + q) * s, 0.05 * s, 0.48 * s, y - 0.1, 0.05, "#ffffff", 5, along="x") for q in (0, 0.25, 0.5)]
    board(x, z, 0.36 * s, 0.78 * s, y - 0.06, 0.06, "#2f7f8a", 7, "round"); board(x + 0.62 * s, z + 1.7 * s, 0.26 * s, 0.95 * s, y + 0.3, 0.26, "#b5654a", 9, stuff="clay")
def per(x, W, f): return np.sin(x / W * 2 * PI * f)
def far(W=32.0):
    H = lambda x, y: 0.55 * per(x + 1.3, W, 2) * smooth(2, 9, y) + 0.9 * smooth(3, 16, y) * (0.8 + 0.55 * per(x + 5, W, 1) + 0.35 * per(x, W, 3)) + 1.5 * smooth(13, 26, y) * (1 + 0.6 * per(x + 9, W, 2) + 0.3 * per(x + 2, W, 5)); r = R(4)
    pts = np.stack([r.rand(34) * W, 0.5 + 25 * r.rand(34)], 1); kind = r.randint(0, 6, 34); ang = r.rand(34) * 1.2 - 0.6; PAL = ["#5fae32", "#93c83a", "#d9b94a", "#4a9a3f", "#b9843f", "#7fbf4f"]
    x, y = np.meshgrid(np.linspace(0, W, 900), np.linspace(-2, 28, 620)); d = np.stack([np.hypot((x - p[0] + W * 1.5) % W - W / 2, (y - p[1]) * 1.25) for p in pts]); o = np.argsort(d, 0)[:2]; a, b = np.take_along_axis(d, o, 0); i = o[0]; g = b - a
    rows = np.sin((((x - pts[i, 0] + W * 1.5) % W - W / 2) * np.cos(ang[i]) + y * np.sin(ang[i])) * 2 * PI / 0.3); c = np.stack([rgb(q) for q in PAL])[kind[i]]; z = H(x, y); c = c * (0.86 + 0.2 * smooth(-0.6, 0.8, rows))[..., None]; c = mix(c.reshape(-1, 3), "#4f8f35", (smooth(0.35, 0.12, g)).reshape(-1)).reshape(*x.shape, 3); put("field", np.stack([x, y, z + 0.035 * rows * smooth(0.12, 0.4, g)], -1), c)
    ok = (g < 0.16) & (y > 0) ; idx = np.argwhere(ok)[r.permutation(int(ok.sum()))[:620]]; B = [(x[j, k], y[j, k], z[j, k] + 0.1, 0.26, 0.2, 0.17 + 0.1 * r.rand()) for j, k in idx]; foliage(B, 26000, 0.11, "#14562e", "#76bf3a", 3)
    for k in range(46): p = pts[k % 34] if k < 34 else (r.rand() * W, 6 + 18 * r.rand()); X, Y = (p[0] + r.normal() * 0.9) % W, min(25, p[1] + r.normal() * 0.7 + 0.5); tree(X, Y, float(H(np.array(X), np.array(Y))), 0.95 + 0.75 * r.rand(), k, ["#14593a", "#1f6a30", "#2f6a24"][k % 3], ["#8fd040", "#b4da48", "#6fc04a"][k % 3], 380, 0.42)
    house(9, 7.2, float(H(np.array(9.), np.array(7.2))) - 0.05, 0.8); house(24, 12, float(H(np.array(24.), np.array(12.))) - 0.05, 0.75, "#b5402c", "#6a4a44", 3)
    build(W); return 0, W, -0.2, W * 46 / 130 - 0.2, 0.17
def greenhouse(x, y, z, w=4.6, h=2.0):
    n = 8
    for i in range(n + 1): board(x + (i - n / 2) * w / n, z + 0.5, 0.1, h - 0.5, y, 0.1, "#ffffff", i, stuff="paint")
    for q in (0.5, 1.1, h - 0.05): board(x - w / 2, z + q, 0.11, w, y - 0.03, 0.1, "#ffffff", 3, stuff="paint", along="x")
    for i in range(20):
        for j in range(4): board(x - w / 2 + (i + 0.5 * (j % 2)) * w / 19.5, z + j * 0.13, w / 20, 0.12, y, 0.14, ["#c4694a", "#b5593e", "#d07a56"][(i * 3 + j) % 3], i + j * 20, stuff="clay")
    gl = np.stack(np.meshgrid(np.linspace(x - w / 2, x + w / 2, 30), np.linspace(z + 0.5, z + h, 10)), -1); put("glass", np.stack([gl[..., 0], 0 * gl[..., 0] + y + 0.08, gl[..., 1]], -1), mix("#7fc8c0", "#d8f4ee", smooth(-0.4, 0.6, np.sin(gl[..., 0] * 2.1 + gl[..., 1] * 2))))
    for i in range(n + 1): a = x + (i - n / 2) * w / n; tube([(a, y, z + h), (a, y + 0.9, z + h + 0.85)], [0.045], "#ffffff", stuff="paint", n=6)
    gl = np.stack(np.meshgrid(np.linspace(x - w / 2, x + w / 2, 30), np.linspace(0, 1, 10)), -1); put("glass", np.stack([gl[..., 0], y + 0.06 + 0.9 * gl[..., 1], z + h + 0.85 * gl[..., 1]], -1), mix("#8fd4d8", "#f0fcff", smooth(-0.2, 0.8, np.sin(gl[..., 0] * 1.7 + gl[..., 1] * 3)))); tube([(x - w / 2 - 0.1, y + 0.9, z + h + 0.88), (x + w / 2 + 0.1, y + 0.9, z + h + 0.88)], [0.07], "#ffffff", stuff="paint")
    r = R(8)
    for i in range(9): foliage([(x - w / 2 + 0.4 + i * w / 9, y - 0.15, z + 0.2, 0.3, 0.2, 0.25 + 0.2 * r.rand())], 130, 0.16, "#1f6a30", "#9ad04a", i)
def wigwam(x, y, z, h, seed):
    r = R(seed); top = np.array([x, y, z + h])
    for i in range(6):
        a = i / 6 * 2 * PI + 0.3; f = np.array([x + math.cos(a) * h * 0.24, y + math.sin(a) * h * 0.2, z]); e = top + (top - f) * 0.1; tube([f, (f + e) / 2, e], [0.035], "#c9a05a", "#e6c886", 7, "wood"); q = [f + (e - f) * t + np.array([math.cos(t * 17 + i), math.sin(t * 17 + i), 0]) * 0.055 for t in np.linspace(0, 0.92, 20)]; tube(q, [0.02, 0.01], "#4f9a3a", n=5, sub=3)
        for k in range(15): t = 0.04 + 0.9 * k / 15; p = f + (e - f) * t; d = (r.normal() * 0.9, -0.6 - r.rand() * 0.6, -0.1 + r.rand() * 0.4); P, c = leaf(0.3, 0.13, 0.3, 1.2, 0.04, 4, k + i * 20 + seed, "#1f7a34", "#7fd04a", "#d0f0a0", 9, 11, 0.6); put("leaf", P, c, facing(d, (0, -1, 0.7)), p + r.normal(size=3) * 0.05)
        for k in range(3): p = f + (e - f) * (0.3 + 0.2 * k) + np.array([0, -0.1, 0]); tube([p, p + np.array([0.03, -0.05, -0.18]), p + np.array([0.0, -0.05, -0.38])], [0.012, 0.03, 0.028, 0.01], "#7fc83f", "#a6e05a", 7); foliage([(p[0] + 0.12, p[1] - 0.05, p[2] + 0.1, 0.05, 0.05, 0.05)], 14, 0.08, "#d92a2a", "#ff6a4a", k + i, "petal")
def mid(W=28.0):
    x, y = np.meshgrid(np.linspace(0, W, 300), np.linspace(-2, 9, 60)); G = lambda X: 0.16 * per(X, W, 2) + 0.1 * per(X + 3, W, 5); put("field", np.stack([x, y, G(x) + 0 * y], -1), mix("#3f8f35", "#7cc043", np.clip(0.5 + fbm(np.stack([x, y, 0 * x], -1).reshape(-1, 3), 0.9, 3).reshape(x.shape), 0, 1)))
    for i, (X, Y, h) in enumerate([(1.4, 6, 6.6), (4.9, 7.2, 5.2), (13.2, 6.5, 5.6), (16.4, 7.4, 7.2), (22.6, 6.2, 6.0), (26.0, 7.4, 5.0)]): tree(X, Y, -0.1, h, i + 11, ["#0f5a3a", "#1a6a34", "#2c6a26"][i % 3], ["#86cc3f", "#a9d944", "#74c24a"][i % 3], 5200, 0.2)
    greenhouse(8.9, 4, 0, 5.4, 2.1); house(19.5, 5, 0, 1.15, "#8fb8b0", "#b5583a", 5)
    for i in range(46): X = i * W / 46 + 0.3; board(X, G(X) - 0.1, 0.4, 1.35 + 0.05 * math.sin(i * 2.1), 1.6, 0.09, "#f2e9d6", i, "point", 0.025 * math.sin(i * 3.3)) if not (6.0 < X < 7.4 or 23 < X < 24) else None
    for a, b in ((0, 5.9), (7.5, 22.9), (24.1, W)): [board(a, G(a) + q, 0.2, b - a, 1.72, 0.08, "#dccfb4", int(a + q * 9), along="x") for q in (0.3, 0.9)]
    for i, (X, h) in enumerate([(3.0, 2.9), (3.7, 2.3), (4.35, 2.7), (15.0, 2.6), (15.7, 3.0), (24.8, 2.8), (25.5, 2.3)]): sunflower(X, 1.1 - 0.1 * (i % 2), G(X), h, 0.95, i, 0.12 * math.sin(i * 2.2), (0.25 * math.sin(i * 3), -1, 0.1))
    wigwam(6.7, 2.2, 0, 3.3, 2); wigwam(12.4, 1.6, 0, 3.0, 4); wigwam(21.4, 1.5, 0, 3.4, 6); r = R(6)
    foliage([(i * W / 40 + r.normal() * 0.2, 0.7 + 0.3 * r.rand(), 0.12, 0.5, 0.3, 0.26 + 0.26 * r.rand()) for i in range(40)], 9000, 0.2, "#125a30", "#7ecb3e", 5); foliage([(r.rand() * W, 0.35, 0.4 * r.rand(), 0.14, 0.1, 0.1) for _ in range(46)], 700, 0.1, "#ff7aa0", "#fff0f4", 7, "petal"); foliage([(r.rand() * W, 0.32, 0.35 * r.rand(), 0.12, 0.1, 0.1) for _ in range(30)], 420, 0.1, "#ffb020", "#ffe67a", 8, "petal"); foliage([(i * W / 40, 0.1, -0.8, 0.7, 0.3, 0.8 + 0.1 * (i % 3)) for i in range(40)], 14000, 0.24, "#125a30", "#5fae3c", 9)
    x, zz = np.meshgrid(np.linspace(0, W, 300), np.linspace(-2.4, 0.1, 20)); put("leaf", np.stack([x, 0 * x + 0.35, zz], -1), mix("#0c3d24", "#1f6a2e", smooth(-1.6, 0.1, zz)))
    build(W); return 0, W, -1.6, W * 32 / 84 - 1.6, 0.09
def peas(x, y, z, h, w, seed):
    """Strings between two posts, with pea vines up them."""
    r = R(seed)
    for sd in (0, 1): tube([(x + sd * w, y, z - 0.2), (x + sd * w + 0.03, y, z + h * 0.5), (x + sd * w, y, z + h + 0.15)], [0.075, 0.06], "#a9743f", "#cf9c5c", 9, "wood", 0.35, seed + sd)
    for q in (0.3, 0.62, 0.95): tube([(x, y - 0.06, z + h * q), (x + w / 2, y - 0.06, z + h * q - 0.08), (x + w, y - 0.06, z + h * q)], [0.014], "#e6d8b4", n=5)
    for i in range(int(w / 0.42)):
        X = x + 0.25 + i * 0.42; q = tube([(X + 0.1 * math.sin(k * 1.9 + i), y - 0.1 + 0.05 * math.cos(k * 1.3), z + h * k / 7 * (0.85 + 0.2 * r.rand())) for k in range(8)], [0.026, 0.012], "#5fae3f", "#93d65a", 6)
        for k in range(9):
            p = q[int((0.06 + 0.1 * k) * (len(q) - 1))]; sd = 1 if k % 2 else -1
            for t in (-1, 1): P, c = leaf(0.27, 0.125, 0.25, 0.8, 0.03, 4, k * 3 + i * 40 + t, "#2f8a44", "#9adf62", "#dff5b8", 9, 11, 0.7); put("leaf", P, c, facing((sd * 0.8 + t * 0.5, -0.5, 0.25 + t * 0.45), (0, -1, 0.5)), p)
            if k % 4 == 1: tube([p, p + np.array([sd * 0.12, -0.06, 0.12]), p + np.array([sd * 0.24, -0.06, 0.1]), p + np.array([sd * 0.25, -0.06, 0.0]), p + np.array([sd * 0.19, -0.06, 0.02])], [0.012, 0.006], "#a6e070", n=5)
            if k % 3 == 2: b = p + np.array([sd * 0.12, -0.14, -0.05]); L = 0.5; tube([p, b, b + np.array([sd * 0.05, 0, -0.1])], [0.012], "#6fb84a", n=5); a = np.linspace(0, 1, 12); tube([b + np.array([sd * (0.05 + 0.1 * math.sin(t * 2.6)), 0, -0.08 - L * t]) for t in a], 0.066 * np.sin(PI * np.clip(a * 0.97 + 0.02, 0, 1)) ** 0.55 * (1 + 0.16 * np.cos(a * 5 * 2 * PI)) + 0.006, "#5fb83a", "#a4e35a", 12, "fruit", sub=4)
def near(W=20.0):
    r = R(2); x, y = np.meshgrid(np.linspace(0, W, 260), np.linspace(-1.6, 5, 50)); put("earth", np.stack([x, y, 0.1 * np.sin(y * 4) + 0.1 * fbm(np.stack([np.cos(x / W * 2 * PI) * 3, np.sin(x / W * 2 * PI) * 3, y], -1).reshape(-1, 3), 1.2).reshape(x.shape)], -1), rgb("#8a5530"))
    peas(0.4, 2.2, 0, 3.3, 4.2, 1); peas(11.2, 2.4, 0, 3.0, 3.6, 5)
    for i, (X, Y, s) in enumerate([(1.0, 0.6, 1.05), (2.8, 0.3, 1.25), (12.2, 0.5, 1.2), (14.0, 0.7, 1.0), (18.9, 0.5, 1.1)]): cabbage(X, Y, 0, s, i + 1, ("#1f7f4a", "#86d468", "#effad2") if i % 3 else ("#5a3a86", "#a884d0", "#f0d8ff"))
    for X, h, sd in ((6.4, 3.7, 1), (8.0, 3.3, 2), (16.6, 3.6, 3)):
        tube([(X, 1.5, -0.2), (X + 0.04, 1.5, h * 0.5), (X, 1.5, h + 0.3)], [0.05, 0.045], "#c39a58", "#e4c684", 8, "wood"); tube([(X + 0.1 * math.sin(k * 1.7), 1.38, h * k / 6) for k in range(7)], [0.075, 0.03], "#4f8f3a", "#7fc04a", 9, bumps=0.2)
        for k in range(13): a = 1 if k % 2 else -1; spray((X + 0.06 * a, 1.35, h * (0.16 + 0.066 * k)), (a * (0.9 + 0.2 * r.rand()), -0.55 + 0.4 * r.rand(), 0.45), 1.15 - 0.045 * k, sd * 40 + k, ("#1c6f30", "#6fbf3f", "#c6ea96"), 0.4)
        for k in range(4): a = 1 if k % 2 else -1; [tomato((X + a * (0.3 + 0.16 * (j % 2)), 0.98 - 0.08 * j, h * (0.26 + 0.17 * k) - 0.27 * j), 0.23 - 0.02 * j, [1, 0.9, 0.35][(j + k) % 3], k * 5 + j) for j in range(3)]
    pot(9.9, 0.5, 0.0, 0.8, 1.25, seed=4); [spray((9.9 + 0.2 * a, 0.4, 1.05), (a, -0.4, 0.9), 1.1, 60 + int(a * 9 + 9), ("#2a7a3a", "#8fd04f", "#dcf4b0")) for a in (-0.9, -0.35, 0.3, 0.95)]; foliage([(9.9, 0.3, 1.75, 0.55, 0.3, 0.34)], 90, 0.2, "#ff5a3a", "#ffb03a", 3, "petal"); pot(17.7, 0.2, 0.42, 0.42, 0.8, seed=9, m=rot(0, 1.45, 0.3))
    grass(W / 2, 5200, W, 0.42, 0, -1.2, 1.4, "#1c6f28", "#8fdc48", 4); foliage([(i * W / 30, -1.4, -0.8, 0.6, 0.3, 0.8 + 0.1 * (i % 3)) for i in range(30)], 14000, 0.22, "#125a2c", "#5fae3a", 9)
    x, zz = np.meshgrid(np.linspace(0, W, 300), np.linspace(-2.6, -0.05, 20)); put("leaf", np.stack([x, 0 * x + -1.3, zz], -1), mix("#0c3d24", "#1f6a2e", smooth(-1.7, 0.0, zz)))
    build(W); return 0, W, -1.9, W * 18 / 56 - 1.9, 0.1
def soil(W=8.0):
    """Eight tiles by eight of cut earth, joining up on all sides: crumbs, layers, stones with their own faces, roots, and things somebody lost."""
    n = 520; x, z = np.meshgrid(np.linspace(0, W, n), np.linspace(0, W, n)); a, b = tile(x, z, W, 4, 4, 1), tile(x, z, W, 14, 4, 2)
    lay = np.sin((z + 0.35 * a) * 2 * PI / 2) ; d = 0.2 * a + 0.1 * b + 0.05 * smooth(-0.3, 0.3, lay); c = mix("#8a4f28", "#b97a40", np.clip(0.5 + a * 0.9 + 0.22 * lay, 0, 1)); c = mix(c.reshape(-1, 3), "#5f3218", np.clip(-b * 1.6, 0, 0.6).reshape(-1)).reshape(n, n, 3); put("earth", np.stack([x, -d, z], -1), c); r = R(12); got = []
    def every(f):
        for i in (-1, 0, 1):
            for j in (-1, 0, 1): f(i * W, j * W)
    for k in range(400):
        if len(got) > 15: break
        q = 0.27 + 0.13 * r.rand() if len(got) < 5 else 0.09 + 0.1 * r.rand(); X, Z = r.rand(2) * W
        if any(math.hypot((X - g[0] + 1.5 * W) % W - W / 2, (Z - g[1] + 1.5 * W) % W - W / 2) < q + g[2] + 0.75 for g in got): continue
        got.append((X, Z, q)); cc = ["#b08a62", "#9c7a5c", "#c39a6c", "#8f7560"][k % 4]; sq = (1.15 + 0.3 * r.rand(), 0.42, 0.72 + 0.2 * r.rand()); every(lambda dx, dz: stone((X + dx, -0.02, Z + dz), q, cc, k + 3, sq, rough=0.12) if -1 < X + dx < W + 1 and -1 < Z + dz < W + 1 else None)
    for k in range(3): X, Z = r.rand(2) * W; p = [(X, 0.0, Z)]; [p.append((p[-1][0] + 0.32 * math.cos(k + t * 0.5), -0.1 - 0.03 * (t % 2), p[-1][2] - 0.26 + 0.12 * math.sin(t * 1.7 + k))) for t in range(6)]; every(lambda dx, dz: tube([(a + dx, b, c + dz) for a, b, c in p], [0.05, 0.035, 0.008], "#a8703e", "#c99a64", 7, "stem", 0.3, k) if -3 < X + dx < W + 3 and -3 < Z + dz < W + 3 else None)
    build(); return 0, W, 0, W, 0.0
def blades(W, hang, seed): return None
def trim(W=16.0):
    r = R(3); hh = lambda x: 0 * x; x, y = np.meshgrid(np.linspace(0, W, 700), np.linspace(-0.3, 2.2, 40)); a = np.clip((y + 0.3) / 0.5, 0, 1); L = 0.2 + 0.05 * per(x, W, 7); z = -L * (1 - np.sqrt(1 - (1 - a) ** 2)); put("leaf", np.stack([x, y, z - 0.06], -1), mix("#1c6a26", "#3f9f32", a))
    x, k = np.meshgrid(np.linspace(0, W, 700), np.linspace(0, 1, 9)); L = 0.2 + 0.05 * per(x, W, 7); put("leaf", np.stack([x, -0.3 + 0.1 * k, -0.06 - L - 0.05 * k], -1), rgb("#1f6a24"))
    grass(W / 2, 4200, W, 0.72, -0.12, -0.34, -0.2, "#176020", "#4fae32", 11, 1.05)
    grass(W / 2, 5200, W, 0.62, -0.05, -0.34, -0.08, "#1f7a26", "#8fe046", 1, 1.0); grass(W / 2, 3600, W, 0.5, -0.03, -0.3, 0.1, "#2c8f2c", "#a8ee50", 2, 0.62); grass(W / 2, 3800, W, 0.3, -0.03, -0.1, 0.9, "#2c8f2c", "#a0e84c", 5, 0.0)
    for i in range(15):
        X = (i + 0.2 + 0.6 * r.rand()) * W / 15; t = i % 5
        if t in (0, 3):  # a daisy leaning out
            p = np.array([X + 0.1, -0.52, 0.1 + 0.1 * r.rand()]); tube([(X, -0.3, -0.12), (X + 0.03, -0.45, 0.02), p], [0.014], "#6fb84a", n=5); m = facing((0.2 * r.normal(), -1, 0.35)); [put("petal", *leaf(0.12, 0.028, 0.3, 0.2, 0.01, 1, j, "#ffe0ec", "#ffffff", "#ffffff", 5, 7), m @ rot(0, 0, j / 11 * 2 * PI) @ rot(1.4), p) for j in range(11)]; lathe([[0, 0.6], [0.7, 0.4], [1, 0]], "#ffc21e", "petal", 12, m, p, 0.04)
        elif t == 1:  # clover
            for j in range(3): p = np.array([X + 0.13 * (j - 1), -0.5, -0.02 + 0.06 * (j % 2)]); m = facing((0.2 * (j - 1), -1, 0.7)); [put("leaf", *leaf(0.13, 0.075, 0.3, 0.3, 0.02, 3, q, "#2f9a4a", "#7fdc6a", "#e6fad0", 9, 9, 1.5), m @ rot(0, 0, q * 2 * PI / 3) @ rot(1.35), p) for q in range(3)]
    build(W); return 0, W, -1.25, 0.55, 0.12
def cap():
    """Where the turf ends: it curls round the corner. The earth is to the right."""
    x, a = np.meshgrid(np.linspace(-0.3, 2.4, 60), np.linspace(0, 1, 24)); e = np.clip((x + 0.3) / 0.45, 0, 1); q = np.sqrt(np.clip(1 - (1 - e) ** 2, 0, 1)); L = (0.36 + 0.04 * np.sin(x * 5)) ; put("leaf", np.stack([x, -0.3 + 0.5 * a, -0.06 - L * (1 - np.sqrt(1 - (1 - a) ** 2)) - 0.34 * (1 - q)], -1), mix("#1c6a26", "#3f9f32", a)); r = R(5); n = 420; t = r.rand(n)
    grass(1.1, 520, 2.6, 0.62, -0.05, -0.34, -0.08, "#1f7a26", "#8fe046", 1, 1.0); grass(1.1, 360, 2.6, 0.5, -0.03, -0.3, 0.1, "#2c8f2c", "#a8ee50", 2, 0.62); grass(1.15, 380, 2.6, 0.3, -0.03, -0.1, 0.9, "#2c8f2c", "#a0e84c", 5, 0.0)
    for i in range(150): z = -0.06 - 0.4 * r.rand() ** 1.5; p = np.array([-0.2 + 0.05 * r.normal(), -0.3 + 0.3 * r.rand(), z]); H = 0.3 + 0.22 * r.rand(); tube([p, p + np.array([-0.16 * H / 0.4, -0.04, 0.02]), p + np.array([-0.3 * H / 0.4 - 0.03, -0.06, -H * 0.55]), p + np.array([-0.3 * H / 0.4, -0.06, -H])], [0.03, 0.024, 0.002], mix("#1f7a26", "#6fc83c", np.array(r.rand())), "#9be44c", 4, "leaf", sub=3)
    build(); return -0.75, 1.05, -1.25, 0.55, 0.12
def side(W=4.0):
    """The broken edge of the earth: crumbs, stones and root ends sticking out. The earth is to the right."""
    n = 200; k, z = np.meshgrid(np.linspace(0, 1, 26), np.linspace(-W, 2 * W, n * 3)); f = lambda q, s: fbm(np.stack([np.cos(z / W * 2 * PI) * q, np.sin(z / W * 2 * PI) * q, k * 2], -1).reshape(-1, 3), 1, 4, s).reshape(z.shape); a = f(1.4, 3); b = f(4, 6); put("earth", np.stack([-0.02 + 0.2 * a - 0.1 * np.sin(k * PI / 2) + 0.09 * b + (1 - np.cos((1 - k) * PI / 2)) * 0.6, -0.25 * np.sin((1 - k) * PI / 2) , z], -1), mix("#7a4422", "#b07038", np.clip(0.5 + a + b * 0.5, 0, 1))); r = R(7)
    for i in range(3): Z = (i + 0.7 * r.rand()) * W / 3; q = 0.13 + 0.08 * r.rand(); [stone((0.13, 0.04, Z + d), q, ["#8f6a48", "#80614a", "#9c7650"][i % 3], i + 2, (1, 0.8, 0.8)) for d in (-W, 0, W)]
    build(); return -0.5, 0.5, 0, W, 0.0
def lawn(W=8.0):
    x, y = np.meshgrid(np.linspace(-1, W + 1, 60), np.linspace(-1, W + 1, 60)); put("leaf", np.stack([x, y, 0 * x], -1), rgb("#4aae34"))
    r = R(9); 
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1): grass(W / 2 + dx * W, 15000, W, 0.26, 0, dy * W, dy * W + W, "#4fb034", "#b4f060", 4, 0.0)
    build(); return 0, W, 0, W, PI / 2
def cloud(seed):
    """A cumulus: big heaps on a flat foot, each with smaller heaps on it, and smaller ones on those, melted together."""
    import bpy; r = R(40 + seed); L = []; base = [[(-2.3, 0.55, 0.75), (-1.1, 0.95, 1.05), (0.35, 1.35, 1.35), (1.65, 0.85, 1.0), (2.7, 0.45, 0.62)], [(-1.5, 0.6, 0.8), (-0.3, 1.05, 1.12), (1.0, 0.7, 0.85), (1.9, 0.4, 0.5)], [(-3.2, 0.4, 0.55), (-2.2, 0.75, 0.85), (-0.8, 0.7, 0.8), (0.6, 1.15, 1.2), (2.0, 0.95, 0.95), (3.1, 0.5, 0.6)]][seed]
    def heap(c, q, dep):
        L.append((*c, q))
        if dep == 0: return
        for i in range(9 if dep == 2 else 6): d = r.normal(size=3); d[2] = abs(d[2]) * 0.9 + 0.05; d[1] = -abs(d[1]) * 0.7; d /= np.linalg.norm(d); heap(np.asarray(c) + d * q * 0.8, q * (0.36 + 0.16 * r.rand()), dep - 1)
    for x, z, q in base: heap(np.array([x, r.normal() * 0.2, z]), q, 2)
    me = bpy.data.metaballs.new("m"); me.resolution = 0.07; me.render_resolution = 0.055; me.threshold = 0.55
    for x, y, z, q in L:
        if z < 0.12: z = 0.12 + q * 0.3
        e = me.elements.new(); e.co = (x, y, z); e.radius = q * 1.32; e.stiffness = 2.2
    o = bpy.data.objects.new("m", me); bpy.context.collection.objects.link(o); m = bpy.data.materials.new("c"); b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value = (0.98, 0.985, 1, 1); b.inputs["Roughness"].default_value = 1; b.inputs["Subsurface Weight"].default_value = 0.5; b.inputs["Subsurface Scale"].default_value = 0.5; b.inputs["Subsurface Radius"].default_value = (1, 1, 1); me.materials.append(m); return -4.4, 4.4, -0.7, 3.7, 0.0
def flower(x, y, z, s, c1, c2, seed, n=16, heart="#ff9a1e"):
    r = R(seed); tube([(x, y, z), (x + 0.04 * s, y - 0.02, z + 0.4 * s), (x + 0.02 * s, y - 0.1 * s, z + 0.78 * s)], [0.03 * s, 0.022 * s], "#4f9a3a", "#7fc84a", 8); m = facing((0.1 * r.normal(), -1, 0.55)); p = np.array([x + 0.02 * s, y - 0.12 * s, z + 0.8 * s])
    for q, (k, L, o) in enumerate([(n, 0.34, 1.35), (n - 3, 0.27, 1.05), (n - 6, 0.19, 0.7)]): [put("petal", *leaf(L * s, 0.075 * s, 0.35, -0.3 + 0.4 * r.rand(), 0.04, 3, j + q * 20, c1, c2, c2, 7, 11, 1.25), m @ rot(0, 0, (j + q * 0.5) / k * 2 * PI) @ rot(o), p) for j in range(k)]
    lathe([[0, 0.6], [0.7, 0.45], [1, 0], [0.5, -0.4]], heart, "petal", 16, m, p + m @ np.array([0, 0, 0.05 * s]), 0.07 * s)
    for k, a in enumerate((-1, 1, -1)): put("leaf", *leaf(0.4 * s, 0.11 * s, 0.3, 1.1, 0.05, 4, k + seed, *GREEN, 11, 13), facing((a, -0.3, 0.7), (0, -1, 0.6)), (x, y, z + 0.08 * s * (k + 1)))
def toadstool(x, y, z, s, seed, c="#d92a20"):
    r = R(seed); l = 0.12 * r.normal(); m = rot(0, l, 0); lathe([[0, 0], [0.17, 0.0], [0.15, 0.12], [0.1, 0.34], [0.105, 0.52], [0, 0.55]], None, "seed", 26, m, (x, y, z), s, 0.02, seed=seed, col=lambda P: mix("#d8c09a", "#fff6e2", np.clip(P[..., 2] * 2.4, 0, 1))); lathe([[0.09, 0.36], [0.2, 0.33], [0.22, 0.3], [0.12, 0.42]], "#fff2dc", "petal", 30, m, (x, y, z), s, 0.03)
    lathe([[0, 0.5], [0.34, 0.47], [0.4, 0.49], [0.4, 0.55], [0.3, 0.72], [0.15, 0.82], [0, 0.85]], None, "fruit", 44, m, (x, y, z), s, 0.03, seed=seed, col=lambda P: np.where((P[..., 2:] < 0.5), mix("#c99a70", "#ffe8cc", 0.5 + 0.5 * np.sin(np.arctan2(P[..., 1], P[..., 0]) * 40)), mix(c, mix(c, "#ff9a5a", 0.6), np.clip((P[..., 2] - 0.55) * 3, 0, 1))))
    for i in range(12): a, q = i * 2.4, 0.1 + 0.24 * math.sqrt(i / 12); h = 0.85 - 2.0 * q * q * (0.8 if q < 0.3 else 1.0); d = np.array([math.cos(a) * q, math.sin(a) * q, h - 0.01]); lathe([[0, 0.45], [0.7, 0.32], [1, 0]], "#fff8ea", "petal", 9, m @ facing((d[0] * 3, d[1] * 3, 1)), np.array([x, y, z]) + (m @ d) * s, (0.035 + 0.025 * r.rand()) * s, 0.1)
def strawberry(x, y, z, s, seed):
    r = R(seed)
    for i in range(9): a = i * 0.7; d = np.array([math.sin(a) * 0.9, -0.45 + 0.3 * math.cos(a), 0.75]); e = np.array([x, y, z]) + d * s * (0.42 + 0.12 * r.rand()); tube([(x, y, z), (np.array([x, y, z]) + e) / 2 + np.array([0, 0, 0.1 * s]), e], [0.02 * s], "#8fae4a", n=6); m = facing((d[0] * 0.5, -0.8, 0.65)); [put("leaf", *leaf(0.3 * s, 0.13 * s, 0.35, 0.35, 0.05, 6, i * 3 + k, "#1f7a34", "#66bf40", "#d0ee9a", 13, 15, 0.9, 1, 7), m @ rot(0, 0, (k - 1) * 1.5 + PI) @ rot(1.25), e) for k in range(3)]
    for i, (dx, dz) in enumerate([(-0.42, 0.2), (0.36, 0.26), (0.02, 0.16)]):
        at = np.array([x + dx * s, y - 0.42 * s, z + dz * s]); m = rot(0.15, 0.2 * (i - 1), 0) @ rot(PI, 0, 0); q = 0.19 * s; lathe([[0, -0.55], [0.55, -0.55], [0.85, -0.2], [0.72, 0.35], [0.36, 0.9], [0, 1.1]], None, "fruit", 36, m, at, q, 0.03, seed=i, col=lambda P: mix("#ff6a3a", "#dc1626", np.clip(P[..., 2] * 0.8 + 0.75, 0, 1))); g = lambda t: np.interp(t, [-0.55, -0.2, 0.35, 0.9, 1.1], [0.55, 0.85, 0.72, 0.36, 0]); [lathe([[0, 0.4], [1, 0]], "#ffe27a", "seed", 6, m @ facing((math.cos(b), math.sin(b), 0.3)), at + m @ np.array([math.cos(b) * g(t) * 1.01, math.sin(b) * g(t) * 1.01, t]) * q, 0.045 * q, sub=1) for j in range(46) for t, b in [(-0.4 + 1.3 * j / 46, j * 2.4)]]; [put("leaf", *leaf(0.62, 0.17, 0.3, 1.7, 0.05, 2, k, "#2f8a2f", "#7fcb44", "#c8ec90", 7, 9), m @ rot(PI, 0, 0) @ rot(0, 0, k * PI / 3) @ rot(0.9), at + m @ np.array([0, 0, -0.52]) * q, q) for k in range(6)]; tube([at + m @ np.array([0, 0, -0.55]) * q, at + np.array([0, 0.05, 0.2 * s]), (x, y, z + 0.4 * s)], [0.014 * s], "#8fae4a", n=6)
def P_(f): return lambda: (f(), build(), grass_foot())[-1]
def plant(name):
    if name == "lettuce": cabbage(0, 0, 0, 0.95, 3)
    if name == "purple": cabbage(0, 0, 0, 0.9, 6, ("#4f3486", "#a27fd6", "#f2dcff"))
    if name == "marigold": flower(-0.38, 0, 0, 1.15, "#f0560e", "#ffa41e", 1); flower(0.12, 0.1, 0, 1.6, "#f07a0e", "#ffc92e", 2); flower(0.5, -0.05, 0, 1.0, "#e8440e", "#ff8f1e", 3)
    if name == "toadstools": toadstool(0.05, 0.1, 0, 1.75, 1); toadstool(-0.52, -0.05, 0, 1.0, 2); toadstool(0.55, -0.1, 0, 0.75, 5)
    if name == "strawberry": strawberry(0, 0, 0, 1.45, 2)
    if name == "sunflower": sunflower(0, 0.1, 0, 1.75, 0.72, 5, 0.12)
    if name == "pot": pot(0, 0, 0, 0.55, 0.9, seed=6); [spray((0.13 * a, -0.05, 0.75), (a, -0.45, 0.85), 0.8, 9 + int(a * 7 + 7), ("#2a7a3a", "#8fd04f", "#dcf4b0")) for a in (-1, -0.4, 0.35, 0.95)]; foliage([(0, -0.1, 1.25, 0.42, 0.26, 0.26)], 70, 0.17, "#e6407a", "#ff9ac0", 3, "petal")
    if name == "peas": peas(-0.75, 0.1, 0, 1.75, 1.5, 3)
    grass(0, 260, 1.7, 0.24, -0.04, -0.4, 0.3, "#1f7a26", "#8fe046", 7); build(); return -1.25, 1.25, -0.12, 2.38, 0.06
def thing(name):
    """Blocks and pots: seen from the front, a little from above."""
    if name == "crate":
        for i in range(5): board(-0.4 + i * 0.2, 0.03, 0.196, 0.94, 0, 0.1, ["#c98a4a", "#d99a56", "#bd7d40"][i % 3], i)
        for z in (0.09, 0.91): board(-0.48, z, 0.18, 0.96, -0.09, 0.1, "#e0a662", int(z * 9), along="x")
        for x in (-0.4, 0.4): board(x, 0.0, 0.18, 1.0, -0.14, 0.1, "#e8b06c", int(x * 5 + 9))
        L = 0.94; board(-0.33, 0.17, 0.15, L, -0.085, 0.07, "#d0914e", 5, tilt=PI / 4)
        for x in (-0.4, 0.4):
            for z in (0.09, 0.91): nail(x, -0.2, z, 0.035)
        build(); return -0.5, 0.5, 0, 1, 0
    if name == "block":  # a carved wooden block with a sun-worn flower cut in it
        n = 160; x, z = np.meshgrid(np.linspace(-0.5, 0.5, n), np.linspace(0, 1, n)); q = np.maximum(np.abs(x), np.abs(z - 0.5)); cx = np.maximum(np.abs(x) - 0.34, 0); cz = np.maximum(np.abs(z - 0.5) - 0.34, 0); rr = np.hypot(cx, cz); a = np.arctan2(z - 0.5, x); d = np.hypot(x, z - 0.5); pet = 0.17 + 0.1 * np.abs(np.cos(a * 2.5 + 0.3)) ** 0.7; cut = smooth(pet + 0.012, pet - 0.03, d) * smooth(0.055, 0.085, d); frame = smooth(0.4, 0.375, q) * 0.045; y = -0.25 + smooth(0.07, 0.16, rr) * 0.12 + frame + 0.05 * cut; g = fbm(np.stack([x * 1.2, z * 9, 0 * x], -1).reshape(-1, 3), 1.6, 4, 3).reshape(n, n); y = y + 0.012 * g; c = mix("#f0a63c", "#c97622", np.clip(0.4 + g * 1.4, 0, 1)); c = mix(c.reshape(-1, 3), "#fff0c0", (cut * 0.95).reshape(-1)).reshape(n, n, 3); c = c * (1 - 0.16 * smooth(0.02, 0.045, frame) * (1 - cut))[..., None]; put("fruit", np.stack([x, y, z], -1)[:, ::1], c)
        build(); return -0.5, 0.5, 0, 1, 0
    if name == "jar":  # the pots you break: a fat glazed jar with a dipped rim and a pressed pattern
        def col(P): a = np.arctan2(P[..., 1], P[..., 0]); z = P[..., 2]; g = fbm(P.reshape(-1, 3), 5, 4, 2).reshape(z.shape); k = mix("#c8542c", "#f0905a", np.clip(0.4 + g + z * 0.4, 0, 1)); dip = smooth(-0.012, 0.012, z - 0.6 - 0.05 * np.sin(a * 6) - 0.02 * np.sin(a * 13)); band = np.maximum(smooth(0.014, 0.006, np.abs(z - 0.27)), smooth(0.032, 0.022, np.hypot((((a / (2 * PI) * 12) % 1) - 0.5) * 0.23, z - 0.38))); k = mix(k.reshape(-1, 3), "#fff0cc", (band * 0.9).reshape(-1)); return mix(k, "#fff3d6", dip.reshape(-1)).reshape(P.shape)
        lathe([[0, 0], [0.24, 0.0], [0.29, 0.04], [0.43, 0.24], [0.46, 0.44], [0.4, 0.64], [0.27, 0.78], [0.25, 0.83], [0.34, 0.9], [0.36, 0.94], [0.33, 0.97], [0.26, 0.93], [0.2, 0.8]], None, "fruit", 160, None, (0, 0, 0), 1, 0.008, seed=3, sub=16, col=col); build(); return -0.5, 0.5, -0.02, 0.98, 0.12
    if name == "shelf":  # one tile of a plank path laid on canes, joining up left and right
        for i in range(4): board(-0.375 + i * 0.25, 0.62, 0.24, 0.32, -0.02 * (i % 2), 0.2, ["#e9b46c", "#dca25a", "#f2c47e", "#d8994f"][i], i + 3)
        [tube([(-1, -0.16, z), (0, -0.17, z), (1, -0.16, z)], [0.055], "#a8662f", "#c07e40", 12, "wood", 0.15) for z in (0.66,)]
        for x in (-0.25, 0.25): tube([(x - 0.05, -0.2, 0.58), (x, -0.24, 0.66), (x + 0.05, -0.2, 0.75)], [0.03], "#efe0b0", n=8)
        build(); return -0.5, 0.5, 0.4, 1.0, 0
THINGS = ["crate", "block", "jar", "shelf"]
PLANTS = ["lettuce", "purple", "marigold", "toadstools", "strawberry", "sunflower", "pot", "peas"]
SIZE = {"far": (3072, 32), "mid": (3072, 40), "near": (2560, 40), "soil": (1024, 64), "trim": (2048, 72), "cap": (230, 96), "side": (160, 96), "lawn": (512, 48)}
if __name__ == "__main__":
    name, out = sys.argv[1:3]; k = float(sys.argv[3]) if len(sys.argv) > 3 else 1; stage(); f = globals().get(name); x0, x1, z0, z1, tl = f() if name in SIZE else cloud(int(name[-1])) if name.startswith("cloud") else thing(name) if name in THINGS else plant(name); px, spp = SIZE.get(name, (768 if name.startswith("cloud") else 256 if name in THINGS else 400, 72))
    if name.startswith("cloud"):
        import bpy; r = next(n for n in bpy.context.scene.world.node_tree.nodes if n.type == "VALTORGB").color_ramp.elements; r[0].color = (*rgb("#a9cdf2"), 1); r[1].color = (*rgb("#e4f1ff"), 1); r[2].color = (*rgb("#ffffff"), 1)
    if name == "lawn":
        import bpy; c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.type = "ORTHO"; c.ortho_scale = x1; o.location = (x1 / 2, x1 / 2, 30); s = bpy.context.scene; s.camera = o; s.render.resolution_x = s.render.resolution_y = round(px * k); s.cycles.samples = spp; s.render.filepath = out; bpy.ops.render.render(write_still=True)
    else: shoot(out, x0, x1, z0, z1, round(px * k), max(12, round(spp * min(1, k * 1.5))), tl)
