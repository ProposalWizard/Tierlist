"""The other four places: roots (under the garden), shed (the castle), hearth (World 2), flue (up the chimney).
python places.py <place> <layer> <out.png> [size, 0.3 = a quick look]
Layers: far, mid, near, soil, trim, cap, side, lawn, and the props in PROPS. Same method and same sizes as plot.py."""
import sys, math, numpy as np; sys.path.insert(0, __file__.rsplit("/", 1)[0])
import kit, plot, bpy; from kit import *; from plot import per, toadstool
R = np.random.RandomState
LIGHT = {"roots": dict(sky="#8fb4ff", fill=0.8, warm="#ffeccc", power=3.0), "shed": dict(sky="#ffd2a0", fill=0.75, warm="#ffe0b0", power=3.3), "hearth": dict(sky="#ffb890", fill=0.8, warm="#ffe2b8", power=3.3), "flue": dict(sky="#a8a4ff", fill=0.8, warm="#fff0e0", power=3.0)}
def glow(power=2.2):
    m = bpy.data.materials.new("glow"); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links
    for n in list(N): N.remove(n)
    a, e, o = N.new("ShaderNodeVertexColor"), N.new("ShaderNodeEmission"), N.new("ShaderNodeOutputMaterial"); a.layer_name = "Col"; e.inputs[1].default_value = power; K.new(a.outputs[0], e.inputs[0]); K.new(e.outputs[0], o.inputs[0])
def lit(p, r, c, sq=(1, 1, 1), stuff="glow"): stone(p, r, c, 1, sq, stuff, 0.0)
def courses(W, z0, z1, bw, bh, cols, seed=0, y=0.0, stuff="clay", mortar="#4a2a38", px=70, deep=0.11, rough=0.05, gap=0.07, skip=None):
    """A wall of laid blocks, each with its own colour, lean and worn corners. Joins up every W."""
    nx, nz = round(W * px), round((z1 - z0) * px); x, z = np.meshgrid(np.linspace(0, W, nx), np.linspace(z0, z1, nz)); r = R(seed); row = np.floor((z - z0) / bh).astype(int); n = round(W / bw); u = x / bw + 0.5 * (row % 2); col = np.floor(u).astype(int) % n; f, g = (u % 1) - 0.5, ((z - z0) / bh % 1) - 0.5; k = (row * 57 + col * 13) % 997; T = r.rand(997, 5)
    wob = 0.05 * tile(x, z - z0, W, max(4, round(W * 2)), 3, seed); ax, az = np.abs(f + wob) * bw, np.abs(g + wob) * bh; c = min(bw, bh) * 0.2; hx, hz = bw / 2 - gap / 2 - c, bh / 2 - gap / 2 - c; d = np.hypot(np.maximum(ax - hx, 0), np.maximum(az - hz, 0)) - c; h = smooth(0.0, -c * 0.8, d); b = tile(x, z - z0, W, max(6, round(W * 4)), 4, seed + 3)
    P = np.stack([x, y - deep * h * (0.65 + 0.7 * T[k, 0]) - 0.14 * deep * h * ((T[k, 1] - 0.5) * f * 6 + (T[k, 2] - 0.5) * g * 6) - rough * b * h, z], -1); C_ = np.stack([rgb(q) for q in cols]); cc = C_[(T[k, 3] * len(cols)).astype(int)] * (0.86 + 0.28 * T[k, 4])[..., None]; cc = mix(cc.reshape(-1, 3), mix(cols[0], "#ffffff", 0.35), np.clip(b * 1.2, 0, 0.5).reshape(-1)); cc = mix(cc, mortar, (1 - smooth(0.0, -0.035, d)).reshape(-1)).reshape(*x.shape, 3)
    if skip is not None: m = skip(x, z); P[..., 1] += 3 * m
    put(stuff, P, cc)
def arch(x, z, w, h, y, cols, seed=0, lightc=("#ff7a1a", "#ffe27a"), bars=0, sill="#d8c4b0", stuff="stone"):
    """An opening with a round top: a ring of cut stones, and light behind it."""
    r = w / 2; G = np.stack(np.meshgrid(np.linspace(-r, r, 40), np.linspace(0, h, 60)), -1); q = np.hypot(G[..., 0], np.maximum(G[..., 1] - (h - r), 0)); X = G[..., 0] * np.minimum(1, np.sqrt(np.maximum(r * r - np.maximum(G[..., 1] - (h - r), 0) ** 2, 0)) / r); put("glow", np.stack([x + X, 0 * q + y + 0.25, z + G[..., 1]], -1), mix(lightc[0], lightc[1], smooth(1.0, 0.1, np.hypot(G[..., 0] / r, (G[..., 1] - h * 0.38) / (h * 0.62))))); s = R(seed); t = max(0.16, w * 0.13)
    for i in range(11): a = PI * (i + 0.5) / 11; stone((x + math.cos(a) * (r + t * 0.6), y - 0.08, z + h - r + math.sin(a) * (r + t * 0.6)), t * 0.78, cols[i % len(cols)], seed + i, (1.0, 0.8, 1.0), stuff, 0.06)
    n = max(1, round((h - r) / (t * 1.5)))
    for sd in (-1, 1): [stone((x + sd * (r + t * 0.6), y - 0.08, z + (j + 0.5) * (h - r) / n), t * 0.8, cols[(i := j + 1) % len(cols)], seed + j + 20, (1.0, 0.8, (h - r) / n / t / 1.7), stuff, 0.06) for j in range(n)]
    board(x - r - t * 1.6, z - t * 0.5, t * 1.1, w + t * 3.2, y - 0.2, 0.4, sill, seed, stuff=stuff, along="x")
    for i in range(bars): X = x + (i + 1) * w / (bars + 1) - r; tube([(X, y + 0.05, z), (X, y + 0.05, z + h - r + math.sqrt(max(0, r * r - (X - x) ** 2)))], [w * 0.03], "#3a2c44", "#5c4c68", 8, "metal")
def candle(x, y, z, s=1.0, seed=0, c="#ffe9c0"):
    r = R(seed); lathe([[0, 0], [0.42, 0.0], [0.5, 0.05], [0.44, 0.1], [0.3, 0.09], [0, 0.09]], "#d89a3a", "metal", 28, None, (x, y, z), s); lathe([[0, 0.08], [0.24, 0.08], [0.235, 0.6], [0.24, 0.98], [0.19, 1.03], [0.1, 0.99], [0, 0.97]], c, "petal", 32, None, (x, y, z), s, 0.012, seed=seed)
    for i in range(7): a = i * 0.9 + r.rand(); L = 0.15 + 0.5 * r.rand(); tube([(x + s * 0.2 * math.cos(a), y + s * 0.2 * math.sin(a), z + s * 1.02), (x + s * 0.245 * math.cos(a), y + s * 0.245 * math.sin(a), z + s * 0.94), (x + s * 0.25 * math.cos(a), y + s * 0.25 * math.sin(a), z + s * (0.94 - L))], [0.045 * s, 0.04 * s, 0.055 * s], c, "#fff8e4", 8, "petal")
    tube([(x, y, z + s * 0.97), (x + 0.02 * s, y, z + s * 1.14)], [0.018 * s], "#4a2a20", n=6); lathe([[0, 0], [0.075, 0.05], [0.1, 0.15], [0.06, 0.3], [0.015, 0.46], [0, 0.48]], None, "glow", 20, None, (x + 0.02 * s, y, z + s * 1.1), s, col=lambda P: mix("#fff6c0", "#ff8a1a", smooth(1.2, 1.5, P[..., 2] / s - z / s if s else P[..., 2])))
def shroom(x, y, z, s, seed, lo="#0f8a9a", hi="#7af4e0", spot="#e8fffa", stem="#dfeaf6"):
    """A glowing mushroom: a fat bell of a cap with lit spots."""
    r = R(seed); lean = r.normal() * 0.14; top = np.array([x + lean * s, y, z + 0.95 * s]); tube([(x, y, z - 0.05), (x - lean * 0.25 * s, y, z + 0.42 * s), top], [0.17 * s, 0.115 * s, 0.11 * s], stem, "#ffffff", 16, "petal", 0.12, seed); m = rot(0.12, lean * 0.9)
    lathe([[0, 0.44], [0.24, 0.41], [0.47, 0.25], [0.58, 0.0], [0.55, -0.09], [0.45, -0.07], [0.12, 0.03], [0, 0.03]], None, "fruit", 60, m, top, s, 0.012, seed=seed, col=lambda P: mix(lo, hi, smooth(-0.12, 0.42, P[..., 2])))
    for i in range(9): a = i * 2.39996 + r.rand(); q = 0.13 + 0.37 * math.sqrt((i + 0.3) / 9); h = 0.44 * math.sqrt(max(0, 1 - (q / 0.6) ** 2)) + 0.005; lit(top + m @ np.array([math.cos(a) * q, math.sin(a) * q, h]) * s, (0.055 + 0.03 * r.rand()) * s, spot, (1, 1, 0.5))
    for i in range(26): a = i / 26 * 2 * PI; tube([top + m @ np.array([0.13 * math.cos(a), 0.13 * math.sin(a), 0.0]) * s, top + m @ np.array([0.5 * math.cos(a), 0.5 * math.sin(a), -0.07]) * s], [0.016 * s], hi, n=4, stuff="petal", sub=1)
def fern(x, y, z, s, seed, lo="#17695a", hi="#7fe08a"):
    r = R(seed)
    for i in range(7): a = (i - 3) * 0.36 + r.normal() * 0.06; plot.spray((x, y - 0.02 * i, z), (math.sin(a) * 1.0, -0.4, math.cos(a)), s * (1 - 0.06 * abs(i - 3)), seed * 9 + i, (lo, hi, mix(hi, "#ffffff", 0.3)), 0.4, 13, 0.24)
def rootrope(x, y, z0, z1, rad, seed, c="#6a3f4e", c2="#b98068", W=None):
    r = R(seed); n = 7; p = [(x + r.normal() * rad * 0.9, y + r.normal() * 0.2, z0 + (z1 - z0) * i / (n - 1)) for i in range(n)]; q = tube(p, [rad * 1.35, rad * 0.95, rad * 0.8, rad * 0.95, rad * 1.5], c, c2, 22, "wood", 0.22, seed, 9)
    for k in range(3): a = r.rand() * 6; tube([b + rad * 1.02 * np.array([math.cos(a + j * 0.42), -abs(math.sin(a + j * 0.42)), 0]) for j, b in enumerate(q[::9])], [rad * 0.24, rad * 0.16], c2, c2, 9, "wood", 0.3, seed + k)
    return q
def smallroots(W, z, n, seed, c="#7a4a52"):
    r = R(seed)
    for i in range(n): x = r.rand() * W; L = 0.6 + 2.2 * r.rand() ** 2; tube([(x, 0.4, z + 0.3), (x + r.normal() * 0.15, 0.2, z - L * 0.4), (x + r.normal() * 0.3, 0.15, z - L)], [0.09, 0.05, 0.008], c, "#b07a68", 7, "wood", 0.2, i)

# ── under the garden ──
def roots_far(W=32.0, H=16.0):
    x, z = np.meshgrid(np.linspace(0, W, 1100), np.linspace(-1, H + 1, 620)); a, b = tile(x, z + 1, W, 7, 5, 1), tile(x, z + 1, W, 22, 4, 2); lay = np.sin((z + 1.6 * a) * 2 * PI / 2.4); c = mix("#2f3a78", "#6a7ac8", np.clip(0.45 + a * 1.1 + 0.16 * lay, 0, 1)); c = mix(c.reshape(-1, 3), "#5a3f86", np.clip(b * 1.4 + 0.1, 0, 0.7).reshape(-1)).reshape(*x.shape, 3); put("stone", np.stack([x, 2 - 1.5 * a - 0.35 * b - 0.25 * lay, z], -1), c); r = R(4)
    for X, Z, w in ((4.6, 4.4, 3.0), (15.2, 6.2, 4.2), (25.6, 4.0, 2.8)):  # hollows with light in them
        lathe([[0, 0], [0.8, 0.0], [1, 0.0]], None, "glow", 40, rot(PI / 2) , (X, 0.72, Z), w * 0.5, col=lambda P: mix("#eafff0", "#38c8c0", smooth(0, w * 0.55, np.hypot(P[..., 0], P[..., 1])))); [stone((X + math.cos(t) * w * 0.56, 0.35, Z + math.sin(t) * w * 0.56), w * (0.13 + 0.05 * r.rand()), ["#5a6ab8", "#4a4f98", "#7484d0"][i % 3], i, (1.1, 0.9, 1)) for i, t in enumerate(np.arange(13) / 13 * 2 * PI)]
    for i, X in enumerate((1.2, 9.4, 10.6, 20.4, 22.0, 30.2)): rootrope(X, 0.0, -1, H + 1, [0.7, 0.95, 0.45, 0.8, 0.4, 0.6][i], i + 1, "#54406e", "#a07aa0")
    for i in range(60): X, Z = r.rand() * W, r.rand() * 13; lit((X, 0.3 - 0.9 * float(tile(np.array([X]), np.array([Z + 1]), W, 7, 5, 1)[0]), Z), 0.05 + 0.05 * r.rand(), ["#7ff4e0", "#ffe08a"][i % 2])
    for i in range(16): shroom(i * 2 + r.rand(), -0.6 - r.rand(), 0.0 + 0.5 * r.rand(), 1.0 + 1.0 * r.rand(), i)
    foliage([(i * W / 36, -0.6, 0.0, 0.8, 0.5, 0.45 + 0.3 * r.rand()) for i in range(36)], 9000, 0.17, "#155a5c", "#4fc08a", 5); build(W); return 0, W, 0, H, 0.03
def roots_mid(W=28.0):
    r = R(7); H = W * 22 / 48
    for i, (X, q) in enumerate(((3.0, 0.7), (13.6, 0.9), (22.8, 0.62))): rootrope(X, 1.0, -2, H + 1.5, q, i + 20, "#6a3a4a", "#d0946a")
    for X, w, h in ((3.4, 9.4, 6.4), (14.2, 7.6, 5.0), (22.9, 8.0, 7.0)): tube([(X, 1.0, 0.2), (X + w * 0.12, 0.8, h * 0.8), (X + w * 0.5, 0.7, h), (X + w * 0.88, 0.8, h * 0.72), (X + w, 1.0, 0.0)], [0.55, 0.36, 0.3, 0.36, 0.6], "#7a4450", "#c88a66", 20, "wood", 0.25, int(X), 10); [tube([(X + w * k, 0.7, h * 0.93), (X + w * k + 0.1, 0.6, h * 0.93 - 0.7), (X + w * k, 0.6, h * 0.93 - 1.3 - k)], [0.06, 0.03, 0.006], "#a86a5a", n=7, stuff="wood") for k in (0.3, 0.42, 0.56, 0.7)]
    foliage([(i * W / 40, 0.6, -0.1, 0.6, 0.4, 0.5 + 0.4 * r.rand()) for i in range(40)], 13000, 0.17, "#0f4f52", "#58d08a", 3); [fern(X, 0.1, 0.1, 1.5 + 0.6 * r.rand(), int(X * 3)) for X in (1.0, 7.4, 12.0, 17.6, 21.0, 26.6)]
    for X, s, k in ((5.2, 2.9, 0), (6.6, 1.7, 1), (4.2, 1.3, 1), (10.2, 1.9, 1), (16.4, 3.3, 0), (18.4, 1.9, 0), (15.0, 1.5, 1), (24.6, 2.5, 1), (26.0, 1.5, 0), (20.0, 1.2, 1)): shroom(X, -0.2, 0, s, int(X * 7), *(("#0f8a9a", "#7af4e0") if not k else ("#d8481e", "#ffc04a")))
    for i in range(12): stone((r.rand() * W, -0.4, -0.05), 0.3 + 0.3 * r.rand(), ["#6a6ab0", "#8a7ac0", "#585aa0"][i % 3], i, (1.2, 0.8, 0.75))
    foliage([(i * W / 40, -0.7, -1.0, 0.7, 0.3, 0.8) for i in range(40)], 9000, 0.2, "#0d4448", "#2f9a78", 9); x, zz = np.meshgrid(np.linspace(0, W, 300), np.linspace(-2.4, 0.0, 20)); put("leaf", np.stack([x, 0 * x - 0.35, zz], -1), mix("#0b3438", "#17605a", smooth(-1.7, 0, zz))); build(W); return 0, W, -1.6, H - 1.6, 0.08
def roots_near(W=20.0):
    r = R(3); [fern(X, 0.3, 0, s, int(X * 5), "#145e4c", "#6fdc7a") for X, s in ((0.8, 2.6), (5.6, 2.0), (9.6, 2.9), (14.6, 2.2), (18.0, 2.5))]
    for X, s, k in ((2.8, 2.2, 1), (3.9, 1.3, 1), (7.4, 1.8, 0), (11.8, 2.6, 0), (12.9, 1.4, 0), (16.4, 1.9, 1)): shroom(X, 0, 0, s, int(X * 9), *(("#0f8a9a", "#8afce8") if not k else ("#e0501e", "#ffd05a")))
    for i in range(9): stone((r.rand() * W, -0.3, 0.05), 0.3 + 0.25 * r.rand(), ["#7a6ab8", "#9a86d0", "#645aa8"][i % 3], i, (1.2, 0.8, 0.75))
    grass(W / 2, 5200, W, 0.42, 0, -1.2, 1.0, "#0f5a50", "#6fe08a", 4); foliage([(i * W / 30, -1.4, -0.8, 0.6, 0.3, 0.8) for i in range(30)], 9000, 0.2, "#0d4a48", "#2f9a70", 9); return foot(W, "#0b3438", "#17605a")
def foot(W, lo, hi): x, zz = np.meshgrid(np.linspace(0, W, 300), np.linspace(-2.6, -0.05, 20)); put("leaf", np.stack([x, 0 * x + -1.0, zz], -1), mix(lo, hi, smooth(-1.7, 0.0, zz))); build(W); return 0, W, -1.9, W * 12 / 34 - 1.9, 0.1

# ── the potting shed ──
WOOD = ["#a8623a", "#b87246", "#96552f", "#c4814e"]
def shed_far(W=32.0, H=16.0):
    courses(W, -1, H + 1, 8, 4, ["#5a3040"], 1, 1.5, "wood", "#5a3040", 12); 
    for i in range(22): w = W / 22; X = (i + 0.5) * w; board(X, -1, w * 0.97, H + 2, 1.2, 0.3, ["#7a4a5a", "#8a5662", "#6c4052"][i * 5 % 3], i + 1)
    for z in (1.2, 9.6): board(0, z, 0.8, W, 0.75, 0.5, "#94584e", int(z), along="x")
    for i, X in enumerate((0.0, 10.7, 21.3)): board(X + 0.02, -1, 1.1, H + 2, 0.4, 0.8, "#a8664c", i + 40); [tube([(X + s * 0.4, 0.3, 11.4), (X + s * 1.6, 0.3, 12.8), (X + s * 3.0, 0.3, 14.4)], [0.36, 0.32], "#8a4f46", "#b8785a", 14, "wood", 0.15, i) for s in (-1, 1)]
    for i, X in enumerate((5.35, 16.0, 26.7)): arch(X, 3.4, 4.6, 5.6, 0.7, ["#d8a878", "#c08e68", "#e8bc8a"], i * 7, ("#ff9a3a", "#fff2b0"), 2, "#d8945a"); [tube([(X - 2.25, 0.72, 3.4 + q), (X + 2.25, 0.72, 3.4 + q)], [0.075], "#4a3040", n=8, stuff="wood") for q in (1.6, 3.2)]; [pot(X + d, 0.1, 3.35, 0.42, 0.72, seed=i * 3 + j) for j, d in enumerate((-1.6, 0.3, 1.5))]; [foliage([(X + d, 0.05, 4.35, 0.5, 0.3, 0.42)], 90, 0.2, "#2a7a3a", "#a8e05a", i + int(d * 3 + 9)) for d in (-1.6, 0.3, 1.5)]
    build(W); return 0, W, 0, H, 0.03
def shelf_of(X, z, w, seed):
    r = R(seed); board(X, z, 0.26, w, 0.9, 1.0, "#e09a56", seed, along="x"); [tube([(X + q, 0.9, z - 0.95), (X + q, 0.55, z - 0.5), (X + q, 0.3, z - 0.12)], [0.09], "#4a3a58", "#7a6a90", 9, "metal") for q in (0.5, w - 0.5)]; x = X + 0.5; k = 0
    while x < X + w - 0.45:
        t = (seed + k) % 5; y = 0.7; zz = z + 0.13
        if t == 0: pot(x, y, zz, 0.42, 0.75, seed=k); pot(x + 0.03, y, zz + 0.42, 0.4, 0.7, seed=k + 1, c="#d8743e")
        elif t == 1: lathe([[0, 0], [0.4, 0], [0.44, 0.05], [0.43, 0.75], [0.3, 0.9], [0.3, 1.05], [0.34, 1.08], [0.34, 1.16], [0, 1.18]], None, "fruit", 40, None, (x, y, zz), 1, col=lambda P: mix(["#2a9a9a", "#d84a5a", "#e8b030"][k % 3], "#fff4d8", smooth(0.86, 0.9, P[..., 2] - zz)))
        elif t == 2: candle(x, y, zz, 0.9, k)
        elif t == 3: lathe([[0, 0], [0.45, 0.02], [0.47, 0.12], [0.2, 0.16], [0.2, 0.62], [0.47, 0.66], [0.45, 0.78], [0, 0.8]], "#f0c080", "wood", 30, None, (x, y, zz)); [lathe([[0.2, 0], [0.42 - 0.02 * (j % 2), 0.05], [0.2, 0.1]], ["#e8466a", "#3ab0c8"][k % 2], "petal", 30, None, (x, y, zz + 0.15 + j * 0.075)) for j in range(6)]
        else: pot(x, y, zz, 0.45, 0.8, seed=k + 4, c="#d06a3c"); foliage([(x, y - 0.1, zz + 1.05, 0.5, 0.3, 0.42)], 120, 0.2, "#23713a", "#9ade58", k)
        x += 1.02 + 0.25 * r.rand(); k += 1
def shed_mid(W=28.0):
    H = W * 22 / 48; [shelf_of(*q) for q in ((1.0, 5.6, 7.4, 1), (10.6, 3.6, 6.6, 3), (19.6, 6.2, 7.0, 7), (11.4, 8.2, 5.0, 12))]
    for i, (X, L) in enumerate(((9.6, 6.0), (18.6, 5.0), (27.2, 4.4))):  # tools on hooks
        tube([(X, 0.6, H), (X, 0.6, 11.0 - 2)], [0.03], "#e8d0a0", n=6); tube([(X, 0.6, 9.2), (X + 0.05, 0.55, 9.2 - L * 0.55)], [0.1, 0.12], "#d8944e", "#f0bc78", 12, "wood", 0.1, i); z = 9.2 - L * 0.55
        if i % 2: board(X + 0.05, z - 1.5, 0.95, 1.6, 0.5, 0.14, "#8fa0c0", 3, "round", stuff="metal")
        else: tube([(X + 0.05, 0.5, z), (X + 0.05, 0.5, z - 0.3)], [0.1], "#8a98b8", n=9, stuff="metal"); [tube([(X + 0.05, 0.5, z - 0.25), (X + d, 0.45, z - 0.5), (X + d, 0.45, z - 1.6)], [0.07, 0.05, 0.015], "#8a98b8", "#c8d4ea", 8, "metal") for d in (-0.4, -0.12, 0.2, 0.48)]
    x0 = 0; board(0, 0.9, 0.4, W, 0.2, 2.2, "#c87c46", 5, along="x")
    for i in range(24): board((i + 0.5) * W / 24, -2.6, W / 24 * 0.96, 3.5, 0.3, 0.2, WOOD[i * 3 % 4], i)
    for X, s in ((2.2, 1.35), (3.8, 1.0), (8.8, 1.2), (17.6, 1.4), (24.6, 1.1)): pot(X, -0.3, 1.1, s * 0.72, s * 1.25, seed=int(X)); foliage([(X, -0.5, 1.1 + s * 1.55, s * 0.85, 0.4, s * 0.62)], 260, 0.26, "#23713a", "#9ade58", int(X))
    [candle(X, -0.4, 1.1, s, int(X)) for X, s in ((6.4, 1.5), (13.0, 1.7), (14.2, 1.15), (21.4, 1.6))]
    build(W); return 0, W, -1.6, H - 1.6, 0.08
def shed_near(W=20.0):
    r = R(3)
    for X, n, s in ((1.3, 3, 1.1), (6.6, 2, 1.3), (12.6, 3, 1.0), (17.8, 2, 1.2)): [pot(X + r.normal() * 0.05, 0.2, k * 0.62 * s, 0.75 * s, 1.15 * s, ["#c4613a", "#d8743e", "#b85636"][k % 3], int(X) + k) for k in range(n)]
    for X in (4.0, 14.9):
        for z in (0.1, 0.85): [board(X - 1.1, z + 0.32, 0.6, 2.2, -0.2, 0.12, "#e0a05a", int(X + z * 4), along="x")]
        [board(X + q, 0, 0.24, 1.6, -0.3, 0.14, "#f0b46c", int(X + q * 3)) for q in (-1.0, 1.0)]; [cabbage(X + q, 0.3, 1.25, 0.72, int(X + q * 2 + 5), ("#1f7f4a", "#86d468", "#effad2") if q < 0 else ("#5a3a86", "#a884d0", "#f0d8ff")) for q in (-0.5, 0.55)]
    for X in (8.9, 10.4): lathe([[0, 0], [0.75, 0.0], [0.86, 0.25], [0.78, 1.0], [0.5, 1.45], [0.62, 1.7], [0.4, 1.66], [0, 1.6]], "#e8c890", "clay", 60, None, (X, 0.1, 0), 1.05 if X < 10 else 0.8, 0.05, 9, 0.1, int(X))
    candle(16.4, -0.2, 0, 1.3, 3); candle(5.6, -0.2, 0, 1.0, 5)
    for i in range(18): board((i + 0.5) * W / 18, -2.7, W / 18 * 0.96, 2.72, -0.7, 0.2, WOOD[i * 3 % 4], i)
    board(0, -0.05, 0.34, W, -0.75, 0.4, "#d88f52", 4, along="x"); build(W); return 0, W, -1.9, W * 12 / 34 - 1.9, 0.1

# ── the fireplace ──
BR = ["#b8482e", "#cc5c38", "#a63c2c", "#d87244"]
def fire(X, z, w, seed):
    r = R(seed)
    for y, n, h, c1, c2, q in ((1.05, 7, 3.3, "#ff7a14", "#ff4a10", 0.34), (0.95, 6, 2.4, "#ffb42a", "#ff8a1a", 0.27), (0.85, 5, 1.5, "#fff0a0", "#ffd04a", 0.2)):
        for i in range(n): x = X + (i - (n - 1) / 2) * w * 0.12; k = 1 - 0.5 * abs(i - (n - 1) / 2) / n * 2; L = h * k * (0.75 + 0.5 * r.rand()) * w / 5; b = 0.22 * w / 5 * (1 if (i + seed) % 2 else -1); tube([(x, y, z), (x + b, y, z + L * 0.3), (x - b, y, z + L * 0.65), (x + b * 1.6, y, z + L)], [q * w / 5 * 1.2, q * w / 5 * 1.35, q * w / 5 * 0.7, 0.01], c1, c2, 12, "glow")
def hearth_far(W=32.0, H=16.0):
    A = [(5.4, 2.0, 5.2, 7.2), (16.0, 3.4, 4.0, 5.0), (26.6, 2.0, 5.2, 7.2)]
    def hole(x, z): return np.max([((np.abs(x - X) < w / 2) & (z > b) & (np.hypot(x - X, np.maximum(z - (b + h - w / 2), 0)) < w / 2)) for X, b, w, h in A], 0) * 1.0
    courses(W, -1, H + 1, 1.6, 0.75, ["#8a3a4a", "#9c4650", "#7a3246", "#aa5452"], 3, 1.0, mortar="#4a2244", px=36, deep=0.2, rough=0.1, gap=0.1, skip=hole)
    for i, (X, b, w, h) in enumerate(A): arch(X, b, w, h, 0.9, ["#c89088", "#b07a7c", "#dca898"], i * 9, ("#ff4a10", "#ffe070"), 0 if i != 1 else 3, "#d8a898"); r = R(i); [stone((X + (j - 3) * w * 0.13, 0.7, b + 0.25 + 0.2 * r.rand()), 0.42, "#5a2c3a", j, (1.3, 0.8, 0.8)) for j in range(7)]; fire(X, b + 0.25, w, i)
    for X in (10.7, 21.3): [board(X, z, 1.5 + 0.24 * (j % 2), 1.14, 0.6, 0.7, ["#b8848a", "#a07080", "#c89a98"][j % 3], j, stuff="stone") for j, z in enumerate(np.arange(-1.0, H + 1.5, 1.2))]
    build(W); return 0, W, 0, H, 0.03
def kettle(x, y, z, s, c="#c86a2a", hi="#ffc07a"):
    lathe([[0, 0], [0.55, 0.0], [0.8, 0.2], [0.86, 0.5], [0.7, 0.85], [0.42, 1.02], [0.36, 1.05], [0.3, 1.12], [0.1, 1.2], [0, 1.2]], None, "metal", 60, None, (x, y, z), s, col=lambda P: mix(c, hi, smooth(z, z + 1.1 * s, P[..., 2]))); lathe([[0, 0.3], [0.7, 0.15], [1, -0.4], [0.6, -0.9], [0, -1]], "#3a2438", "clay", 16, None, (x, y, z + 1.3 * s), 0.1 * s); tube([(x + 0.7 * s, y, z + 0.4 * s), (x + 1.12 * s, y, z + 0.62 * s), (x + 1.3 * s, y, z + 1.05 * s)], [0.18 * s, 0.11 * s, 0.09 * s], c, hi, 16, "metal"); tube([(x - 0.6 * s, y, z + 0.9 * s), (x - 0.45 * s, y, z + 1.65 * s), (x + 0.45 * s, y, z + 1.65 * s), (x + 0.6 * s, y, z + 0.9 * s)], [0.06 * s], "#4a2c48", "#7a5478", 12)
def logs(x, y, z, s, seed):
    r = R(seed)
    for i, (dx, dz) in enumerate(((-0.62, 0.3), (0, 0.32), (0.62, 0.3), (-0.31, 0.82), (0.31, 0.84), (0, 1.32))):
        q = s * (0.3 + 0.03 * r.rand()); X, Z = x + dx * s, z + dz * s; lathe([[1, 0], [1.03, 0.3], [1, 2.4]], None, "wood", 34, rot(PI / 2 + PI), (X, y - 0.0, Z), q, 0.05, seed=i + seed, col=lambda P: mix("#5a2e2a", "#8a4c38", np.clip(0.5 + fbm(P.reshape(-1, 3), 4, 3, i).reshape(P.shape[:2]) * 2, 0, 1))); g, a = np.meshgrid(np.linspace(0, 1, 16), np.linspace(0, 2 * PI, 40)); put("wood", np.stack([X + q * g * np.cos(a), 0 * g + y - 0.03 * s - 0.02 * np.sin(g * 20), Z + q * g * np.sin(a)], -1), mix("#ffd08a", "#c07a3a", smooth(-0.2, 0.9, np.sin(g * 24 + 0.4 * np.sin(a * 2))) * 0.7 + 0.3 * (g > 0.92)))
def hearth_mid(W=28.0):
    H = W * 22 / 48; courses(W, -2.6, 1.4, 1.0, 0.5, ["#a84034", "#bc5440", "#963630"], 5, 0.4, mortar="#4a2038", px=40, deep=0.14); board(0, 1.55, 0.5, W, 0.1, 1.6, "#e8c8b0", 3, stuff="stone", along="x"); board(0, 1.2, 0.26, W, 0.2, 1.3, "#c89c8c", 4, stuff="stone", along="x"); z = 1.8
    kettle(4.2, 0, z, 2.5); kettle(19.6, 0, z, 1.9, "#2a7a8a", "#8ae8e4"); logs(10.4, 0, z, 1.7, 2); logs(25.6, 0, z, 1.35, 6); [candle(X, 0, z, s, int(X)) for X, s in ((0.9, 1.9), (8.0, 2.4), (13.4, 1.6), (14.7, 2.6), (23.2, 2.1))]
    lathe([[0, 0], [0.6, 0], [0.5, 0.15], [0.7, 0.5], [0.95, 1.1], [0.7, 1.75], [0.4, 2.05], [0.55, 2.4], [0.5, 2.4], [0.3, 2.0], [0, 1.9]], None, "fruit", 60, None, (16.8, 0, z), 1.2, col=lambda P: mix(mix("#d8385a", "#ff8a7a", smooth(1.8, 4.6, P[..., 2])).reshape(-1, 3), "#fff0d0", (smooth(0.09, 0.04, np.abs(P[..., 2] - 3.0 - 0.12 * np.sin(np.arctan2(P[..., 1], P[..., 0]) * 9)))).reshape(-1)).reshape(P.shape))
    for i, X in enumerate((2.0, 6.6, 12.0, 17.8, 21.8)):  # irons and ladles on chains
        L = 2.6 + 1.4 * (i % 3); [lathe([[0.1, -0.03], [0.15, 0], [0.1, 0.03]], "#6a4a68", "metal", 14, rot(PI / 2 if j % 2 else 0, PI / 2 if not j % 2 else 0), (X, 0.4, H - 1.5 - j * 0.24)) for j in range(round(L / 0.24))]; Z = H - 1.6 - L
        if i % 2: tube([(X, 0.4, Z), (X, 0.35, Z - 1.5)], [0.07], "#b87a3a", "#ffc878", 10, "metal"); lathe([[0, -0.5], [0.4, -0.35], [0.55, 0], [0.5, 0], [0.35, -0.28], [0, -0.42]], "#e8a04a", "metal", 36, None, (X, 0.3, Z - 1.4))
        else: lathe([[0, 0], [0.75, 0], [0.82, 0.06], [0.8, 0.18], [0.7, 0.1], [0, 0.08]], "#d8823a", "metal", 44, rot(PI / 2 - 0.1), (X, 0.3, Z - 1.0)); tube([(X, 0.4, Z), (X, 0.4, Z - 0.3)], [0.05], "#6a4a68", n=8)
    build(W); return 0, W, -1.6, H - 1.6, 0.08
def hearth_near(W=20.0):
    r = R(3); logs(2.4, 0.3, 0, 1.6, 1); logs(12.8, 0.3, 0, 1.75, 4); [candle(X, 0, 0, s, int(X)) for X, s in ((5.2, 1.7), (6.3, 1.1), (15.8, 1.9), (19.0, 1.2))]; kettle(9.2, 0.2, 0, 1.35)
    for i in range(34): X = r.rand() * W; stone((X, -0.4 + 0.3 * r.rand(), 0.02), 0.2 + 0.2 * r.rand(), ["#5a3048", "#6e3c52", "#4a2840"][i % 3], i, (1.2, 0.9, 0.8)); lit((X + 0.1, -0.45, 0.02), 0.16 + 0.05 * r.rand(), "#ff7a1a", (1.1, 0.7, 0.7)) if i % 3 == 0 else None
    courses(W, -2.6, 0.0, 1.0, 0.5, BR[:3], 6, -0.6, mortar="#4a2038", px=46, deep=0.14); board(0, 0.0, 0.3, W, -0.6, 0.6, "#e8c4ac", 3, stuff="stone", along="x"); build(W); return 0, W, -1.9, W * 12 / 34 - 1.9, 0.1

# ── up the chimney ──
def flue_far(W=32.0, H=16.0):
    A = [(8.0, 5.0, 3.0, 4.2), (24.0, 5.0, 3.0, 4.2)]; hole = lambda x, z: np.max([((np.abs(x - X) < w / 2) & (z > b) & (np.hypot(x - X, np.maximum(z - (b + h - w / 2), 0)) < w / 2)) for X, b, w, h in A], 0) * 1.0
    courses(W, -1, H + 1, 2.0, 0.9, ["#4a4a8a", "#58589c", "#40407c", "#6a64a8"], 8, 1.0, "stone", "#28264e", 36, 0.24, 0.14, 0.11, hole)
    for i, (X, b, w, h) in enumerate(A): arch(X, b, w, h, 0.9, ["#8a86c8", "#7672b4", "#a09ada"], i * 9 + 3, ("#4a8ae8", "#e8f6ff"), 2, "#9a94d4")
    for X in (0.0, 16.0): [board(X, z, 1.9 + 0.3 * (j % 2), 1.38, 0.4, 0.8, ["#6e68b0", "#5e5a9e", "#807ac0"][j % 3], j + int(X), stuff="stone") for j, z in enumerate(np.arange(-1.0, H + 1.5, 1.45))]
    for X in (4.0, 12.6, 19.4, 28.2): tube([(X, 0.5, -1), (X, 0.5, 6), (X, 0.5, H + 1)], [0.42], "#5a4a78", "#8a78a8", 26, "metal"); [lathe([[0.42, -0.2], [0.58, -0.18], [0.58, 0.18], [0.42, 0.2]], "#b87848", "metal", 30, None, (X, 0.5, z)) for z in (2.0, 7.4, 12.8)]
    build(W); return 0, W, 0, H, 0.03
def pipe(p, r, c="#a8603a", c2="#f0a868"):
    q = tube(p, [r], c, c2, 26, "metal", sub=10)
    for k in (0, len(q) // 2, -1): d = q[min(len(q) - 1, (k if k >= 0 else len(q) - 1) + 1)] - q[max(0, (k if k >= 0 else len(q) - 1) - 1)]; m = facing(d, (0, 1, 0)); m = m if abs(np.linalg.det(m) - 1) < 0.1 else np.eye(3); w = d / np.linalg.norm(d); a = np.cross(w, [0, 1, 0.01]); a /= np.linalg.norm(a); m = np.stack([a, np.cross(w, a), w], 1); lathe([[1, -0.4], [1.38, -0.36], [1.38, 0.36], [1, 0.4]], "#ffcf7a", "metal", 30, m, q[k], r)
def flue_mid(W=28.0):
    H = W * 22 / 48; r = R(4); pipe([(1.0, 0.8, -2), (1.0, 0.8, 4.4), (1.8, 0.8, 5.6), (5.0, 0.8, 5.8), (6.2, 0.8, 6.8), (6.2, 0.8, H + 1)], 0.5); pipe([(12.0, 0.6, -2), (12.0, 0.6, 6.4), (13.0, 0.6, 7.6), (17.0, 0.6, 7.6), (18.0, 0.6, 6.6), (18.0, 0.6, -2)], 0.42, "#3a7a92", "#8ae4e8"); pipe([(23.4, 0.8, -2), (23.4, 0.8, H + 1)], 0.62, "#8a4a5a", "#e89a88")
    for i, (X, z, w) in enumerate(((7.6, 3.2, 3.6), (19.2, 4.6, 3.4), (24.8, 2.2, 2.8))): board(X, z, 0.5, w, 0.5, 1.4, "#9a94cc", i, stuff="stone", along="x"); [candle(X + 0.7 + j * 1.05, 0.2, z + 0.25, 0.8 + 0.4 * r.rand(), i * 3 + j) for j in range(int(w - 0.6))]
    for i in range(5): X = (3.4, 9.6, 14.9, 20.8, 26.6)[i]; L = 2 + 1.6 * (i % 3); [lathe([[0.12, -0.035], [0.18, 0], [0.12, 0.035]], "#7a70a0", "metal", 14, rot(PI / 2 if j % 2 else 0, PI / 2 if not j % 2 else 0), (X, 0.4, H - 1.4 - j * 0.29)) for j in range(round(L / 0.29))]
    for i in range(110): X = r.rand() * W; stone((X, 0.2 - r.rand(), -0.3 + 0.3 * r.rand()), 0.3 + 0.35 * r.rand(), ["#4a4474", "#5c5488", "#3c3864"][i % 3], i, (1.2, 0.9, 0.85), rough=0.12)
    for i in range(26): lit((r.rand() * W, -0.85, 0.0 + 0.3 * r.rand()), 0.14 + 0.1 * r.rand(), ["#ff8a2a", "#ffc04a"][i % 2])
    courses(W, -2.6, -0.2, 1.2, 0.6, ["#5a5490", "#6a64a4", "#4e4882"], 5, -0.9, "stone", "#28264e", 40, 0.16); build(W); return 0, W, -1.6, H - 1.6, 0.08
def flue_near(W=20.0):
    r = R(5)
    for X, s in ((2.0, 1.5), (7.4, 1.1), (12.0, 1.7), (17.4, 1.2)):
        for i in range(16): stone((X + r.normal() * 0.62 * s, 0.4 - r.rand() * 0.8, abs(r.normal()) * 0.4 * s), s * (0.2 + 0.2 * r.rand()), ["#54508a", "#6a649e", "#443f74"][i % 3], i, (1.2, 0.9, 0.85), rough=0.2); lit((X + r.normal() * 0.6 * s, -0.55, 0.12 + 0.4 * r.rand() * s), s * 0.12, "#ff8a2a") if i % 3 == 0 else None
    pipe([(4.4, 0.5, -2), (4.4, 0.5, 2.2), (4.9, 0.5, 2.8), (6.4, 0.5, 2.8)], 0.32); lathe([[0.3, 0], [0.5, 0.35], [0.42, 0.35], [0.25, 0.05]], "#ffcf7a", "metal", 30, rot(0, PI / 2), (6.4, 0.5, 2.8)); [candle(X, 0, 0, s, int(X)) for X, s in ((9.3, 1.6), (10.3, 1.05), (14.9, 1.5), (19.3, 1.1))]
    courses(W, -2.6, 0.0, 1.2, 0.6, ["#5a5490", "#6a64a4", "#4e4882"], 6, -0.6, "stone", "#28264e", 46, 0.16); board(0, 0.0, 0.3, W, -0.6, 0.6, "#a8a2d8", 3, stuff="stone", along="x"); build(W); return 0, W, -1.9, W * 12 / 34 - 1.9, 0.1

# ── what you stand on ──
def planks(W, z0, z1, h, cols, seed, y=0.0):
    r = R(seed); n = round((z1 - z0) / h)
    for j in range(n):
        x = -W * 0.13 * (j % 3)
        while x < W + 0.2:
            L = min([1.9, 2.4, 3.1][(j + int(x * 7)) % 3], 99); board(x + 0.02, z0 + (j + 0.5) * h, h * 0.95, L - 0.04, y - 0.04 * r.rand(), 0.24, cols[(j * 3 + int(x * 5)) % len(cols)], (j * 17 + int(x * 9)) % 91, along="x"); [nail(x + q, y - 0.15, z0 + (j + 0.5) * h, 0.045) for q in (0.16, L - 0.18)]; x += L
SOIL = {"hearth": (BR, "#5a2436", 1.0, 0.5, "clay"), "flue": (["#5a5494", "#6b64a6", "#4c4684", "#7a72b4"], "#2a2650", 1.0, 0.5, "stone")}
def dyed(f, W):
    """The garden's own earth, in the colours of the dark."""
    pal = {"#8a4f28": "#5a3468", "#b97a40": "#9a6aa0", "#5f3218": "#38204c", "#7a4422": "#4e2e60", "#b07038": "#8a5c94"}; mx = plot.mix; plot.mix = lambda a, b, k: mx(pal.get(a, a) if isinstance(a, str) else a, pal.get(b, b) if isinstance(b, str) else b, k); out = f(W); plot.mix = mx; return out
def soil(T, W=8.0):
    if T == "shed":
        back = np.stack(np.meshgrid([0, W], [0, W]), -1).astype(float); put("wood", np.stack([back[..., 0], 0 * back[..., 0] + 0.1, back[..., 1]], -1), rgb("#4a2430")); cols = ["#b06a3c", "#c07846", "#9c5a32", "#cc8650"]; r = R(2)
        for j in range(16):
            cuts = [0, 2.6, 5.4, 8] if j % 2 == 0 else [-1.2, 1.4, 4.2, 6.8, 9.4]
            for i in range(len(cuts) - 1): k = (j * 5 + (i % (3 if j % 2 == 0 else 3)) * 7) % 4 if not (j % 2 and i == 3) else (j * 5) % 4; s = j * 11 + (i if not (j % 2 and i == 3) else 0); board(cuts[i] + 0.02, (j + 0.5) * 0.5, 0.476, cuts[i + 1] - cuts[i] - 0.04, 0, 0.26, cols[k], s, along="x"); [nail(cuts[i] + q, -0.12, (j + 0.5) * 0.5, 0.045) for q in (0.16, cuts[i + 1] - cuts[i] - 0.16)]
        build(); return 0, W, 0, W, 0.0
    if T == "roots": return dyed(plot.soil, W)
    c, m, bw, bh, st = SOIL[T]; courses(W, 0, W, bw, bh, c, 2, 0, st, m, 90, 0.1, 0.05, 0.07); build(); return 0, W, 0, W, 0.0
LIP = {"shed": ("#e8a85e", "#d8944c", "wood"), "hearth": ("#fbe4cc", "#ecc8ae", "stone"), "flue": ("#c4bef0", "#aaa2de", "stone")}
def lip(x, L, T, k): c = LIP[T]; board(x + 0.015, -0.2, 0.5, L - 0.03, -0.16 - 0.03 * (k % 2), 0.34, c[k % 2], k, stuff=c[2], along="x")
def trim(T, W=16.0):
    if T == "roots": return plot.trim(W)
    r = R(3); x = 0; k = 0; cuts = [0, 1.7, 3.1, 5.0, 6.4, 8.2, 9.8, 11.3, 13.1, 14.4, 16]
    for i in range(10): lip(cuts[i], cuts[i + 1] - cuts[i], T, i)
    if T == "shed":  # moss and twine
        for i in range(7): X = (i + 0.5 * r.rand()) * W / 7; foliage([(X + q * 0.22, -0.34, 0.03 - 0.1 * abs(q), 0.2, 0.08, 0.1) for q in (-1, 0, 1)] + [(X, -0.36, -0.22, 0.12, 0.05, 0.2)], 130, 0.085, "#2a7a34", "#a4e050", i)
        for X in (2.4, 7.3, 12.2): [tube([(X + d, -0.1, 0.07), (X + d, -0.42, 0.0), (X + d + 0.02, -0.42, -0.42), (X + d, -0.2, -0.5)], [0.035], "#fff0c0", "#ffe0a0", 8, "wood") for d in (0, 0.08, 0.16)]
    if T == "hearth":  # wax run over the edge
        for i in range(6): X = (i + 0.3 + 0.4 * r.rand()) * W / 6; [tube([(X + q * 0.13, -0.1, 0.06), (X + q * 0.13, -0.36, 0.02), (X + q * 0.13, -0.4, -0.12 - 0.4 * r.rand())], [0.085, 0.075, 0.095], ["#ff9a4a", "#ffd070"][i % 2], n=12, stuff="petal") for q in range(-2, 3)]
    if T == "flue":  # soot heaped on the edge, a few sparks in it
        for i in range(44): X = r.rand() * W; stone((X, -0.3, 0.04), 0.1 + 0.09 * r.rand(), ["#5a5490", "#48427a"][i % 2], i, (1.5, 0.7, 0.6)); lit((X, -0.38, 0.07), 0.035, "#ffa040") if i % 4 == 0 else None
    build(W); return 0, W, -1.25, 0.55, 0.12
def cap(T):
    if T == "roots": return plot.cap()
    c = LIP[T]; board(-0.22, -0.2, 0.54, 1.6, -0.2, 0.4, c[0], 3, stuff=c[2], along="x")
    if T == "shed": [board(-0.12 + 0.0, -0.36, 0.14, 0.34, -0.45, 0.06, "#8a94b0", 1, stuff="metal")]; [nail(-0.12, -0.5, z, 0.035) for z in (-0.28, -0.1)]
    build(); return -0.75, 1.05, -1.25, 0.55, 0.12
def side(T, W=4.0):
    if T == "roots": return dyed(plot.side, W)
    c = {"shed": ["#c07846", "#a8643a"], "hearth": ["#e8b89c", "#d09a84"], "flue": ["#9a92d0", "#827ab8"]}[T]
    for i in range(-1, 9): w = 0.74 if i % 2 else 0.6; board(0.42 - w / 2, i * 0.5 + 0.012, w, 0.476, 0, 0.3, c[i % 2], i % 8 + 1, stuff="wood" if T == "shed" else "stone")
    build(); return -0.5, 0.5, 0, W, 0.0
def lawn(T, W=8.0):
    if T == "roots": return plot.lawn(W)
    c = LIP[T]; n = 8
    for i in range(-1, n + 1):
        for j in range(-1, 5): g = np.stack(np.meshgrid(np.linspace(-0.485, 0.485, 14), np.linspace(-0.985, 0.985, 24)), -1); e = np.minimum(smooth(0.485, 0.42, np.abs(g[..., 0])), smooth(0.985, 0.92, np.abs(g[..., 1]))); put(c[2], np.stack([i + 0.5 + g[..., 0], j * 2 + (i % 2) + g[..., 1], 0.1 * e], -1), mix(rgb(c[(i + j) % 2]) * 0.8, rgb(c[(i + j) % 2]) * (0.92 + 0.1 * ((i * 7 + j * 3) % 8 % 3)), e))
    x, y = np.meshgrid(np.linspace(-1, 9, 4), np.linspace(-1, 9, 4)); put("clay", np.stack([x, y, 0 * x - 0.02], -1), rgb("#5a3a48")); build(); return 0, W, 0, W, PI / 2

# ── what stands beside the path ──
PROPS = {"roots": ["glowcaps", "goldcaps", "fern", "rocks"], "shed": ["pots", "candles", "crop", "yarn"], "hearth": ["logs", "candles", "kettle", "coals"], "flue": ["coals", "candles", "pipe", "rocks"]}
def prop(T, n):
    if n == "glowcaps": shroom(0.0, 0.1, 0, 1.4, 1); shroom(-0.6, 0, 0, 0.85, 2); shroom(0.55, -0.1, 0, 0.65, 5)
    if n == "goldcaps": shroom(-0.1, 0.1, 0, 1.4, 3, "#e0501e", "#ffd05a", "#fffbe0"); shroom(0.55, 0, 0, 0.95, 6, "#e0501e", "#ffd05a", "#fffbe0")
    if n == "fern": fern(0, 0.1, 0, 1.5, 4, "#145e4c", "#7ae884")
    if n == "rocks": c = ["#8a7ad0", "#a894e4", "#7064b4"]; [stone((x, y, 0.62 * r * z), r, c[i % 3], i + 3, (1.1, 0.85, z)) for i, (x, y, r, z) in enumerate(((-0.35, 0.1, 0.42, 1.15), (0.3, 0, 0.36, 0.95), (0.75, -0.1, 0.2, 0.8), (0.02, -0.25, 0.2, 0.75)))]; [lit((x, -0.42, z), 0.05, "#9afff0" if T == "roots" else "#ffb04a") for x, z in ((-0.4, 0.42), (0.28, 0.3), (-0.2, 0.62))]
    if n == "pots": [pot(-0.3 + 0.02 * k, 0.1, 0.36 * k, 0.46, 0.7, ["#c4613a", "#d8743e", "#b85636"][k], k + 1) for k in range(3)]; pot(0.5, 0, 0.0, 0.4, 0.62, "#d06a3c", 7); foliage([(0.5, -0.1, 0.85, 0.42, 0.26, 0.34)], 110, 0.17, "#23713a", "#a4e45c", 3)
    if n == "candles": candle(-0.08, 0.1, 0, 1.15, 1); candle(0.52, 0, 0, 0.72, 2, "#ffd0c0"); candle(-0.62, 0, 0, 0.55, 3)
    if n == "crop": pot(0, 0, 0, 0.55, 0.85, "#d8743e", 6); [spray((0.13 * a, -0.05, 0.7), (a, -0.45, 0.85), 0.8, 9 + int(a * 7 + 7), ("#2a7a3a", "#8fd04f", "#dcf4b0")) for a in (-1, -0.4, 0.35, 0.95)]; [tomato((x, -0.4, z), 0.17, k, i) for i, (x, z, k) in enumerate(((-0.25, 1.2, 1), (0.22, 1.08, 0.9), (0.02, 1.42, 1), (0.45, 1.36, 0.4)))]
    if n == "yarn":
        for x, y, r, c, sd in ((-0.25, 0.1, 0.5, "#e8466a", 1), (0.5, 0, 0.34, "#30b0c0", 2), (0.16, -0.1, 0.27, "#ffc23a", 3)):
            lit((x, y, r), r * 0.95, c, stuff="petal"); s = R(sd)
            for k in range(22): d = s.normal(size=3); d /= np.linalg.norm(d); a = np.cross(d, [0.3, 0.2, 1]); a /= np.linalg.norm(a); b = np.cross(d, a); tube([np.array([x, y, r]) + r * (0.97 * (math.cos(t) * a + math.sin(t) * b) + 0.12 * d * (k % 3 - 1)) for t in np.linspace(0, 2 * PI, 14)], [r * 0.055], c, {"#e8466a": "#ff9ab0", "#30b0c0": "#9aeef4", "#ffc23a": "#ffe89a"}[c], 6, "petal", sub=3)
    if n == "logs": logs(0, 0.1, 0, 0.95, 3)
    if n == "kettle": kettle(-0.12, 0.1, 0.0, 0.88)
    if n == "coals":
        c = ["#5a3456", "#6e4266", "#472a48"] if T == "hearth" else ["#5a5494", "#6b64a6", "#48427c"]; s = R(4)
        for i, (x, z, q) in enumerate(((-0.5, 0.2, 0.3), (0, 0.22, 0.34), (0.48, 0.19, 0.28), (-0.24, 0.58, 0.3), (0.24, 0.6, 0.27), (0, 0.95, 0.25), (0.8, 0.12, 0.15), (-0.82, 0.12, 0.16))): stone((x, 0.1 * (i % 2), z), q, c[i % 3], i + 2, (1.05, 0.9, 0.95), rough=0.24)
        [lit((x, -0.2, z), q, "#ff8a24", (1, 0.6, 1)) for x, z, q in ((-0.25, 0.3, 0.13), (0.26, 0.32, 0.12), (0.0, 0.62, 0.12), (-0.5, 0.48, 0.07), (0.45, 0.46, 0.08), (0.14, 0.05, 0.08))]
    if n == "pipe": pipe([(-0.3, 0.1, -0.1), (-0.3, 0.1, 0.75), (-0.05, 0.1, 1.15), (0.3, 0.1, 1.15)], 0.23); lathe([[0.23, 0], [0.42, 0.3], [0.36, 0.3], [0.2, 0.04]], "#ffcf7a", "metal", 36, rot(0, PI / 2), (0.3, 0.1, 1.15))
    if T == "roots": grass(0, 220, 1.6, 0.22, -0.04, -0.4, 0.3, "#0f6a5a", "#7af08a", 7)
    build(); return -1.25, 1.25, -0.12, 2.38, 0.06
SIZE = {"far": (2560, 28), "mid": (2560, 40), "near": (2304, 40), "soil": (1024, 64), "trim": (2048, 64), "cap": (230, 96), "side": (160, 96), "lawn": (512, 48)}
if __name__ == "__main__":
    T, name, out = sys.argv[1:4]; k = float(sys.argv[4]) if len(sys.argv) > 4 else 1; kit.stage(**LIGHT[T]); glow(1.15)
    x0, x1, z0, z1, tl = globals()[f"{T}_{name}"]() if name in ("far", "mid", "near") else globals()[name](T) if name in SIZE else prop(T, name); px, spp = SIZE.get(name, (400, 72))
    if name == "lawn":
        c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.type = "ORTHO"; c.ortho_scale = x1; o.location = (x1 / 2, x1 / 2, 30); s = bpy.context.scene; s.camera = o; s.render.resolution_x = s.render.resolution_y = round(px * k); s.cycles.samples = spp; s.render.filepath = out; bpy.ops.render.render(write_still=True)
    else: shoot(out, x0, x1, z0, z1, round(px * k), max(12, round(spp * min(1, k * 1.5))), tl)
