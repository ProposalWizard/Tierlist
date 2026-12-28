"""World 2, Ember Mountain (Mikey, 28 Dec 2026: "the levels feel like lava and fire … the map and the levels should match").
hearth = out on the mountain: black rock, lava falls, basalt steps. flue = the crystal caves inside it. (The folder names are from before.)
python volcano.py <hearth|flue> <layer or thing> out.png [size]     then pack.py, the same as the other places."""
import sys, math, numpy as np; sys.path.insert(0, __file__.rsplit("/", 1)[0])
import kit, places, plot; from kit import *; from places import glow, lit; import bpy; from scipy.spatial import ConvexHull; from scipy.sparse import coo_matrix
R = RS
LIGHT = {"hearth": dict(sky="#ffb0a0", fill=0.85, warm="#ffdcb0", power=3.5), "flue": dict(sky="#9aa8ff", fill=0.85, warm="#ffe6e0", power=2.9)}
ROCK = {"hearth": ("#3a2b4e", "#5c4872", "#a88cb8"), "flue": ("#332f6a", "#524a98", "#9a94e0")}  # shade, body, lit top
def flat(V, c, stuff="stone"):
    """Loose triangles (n, 3, 3), each with its own colour: broken rock has faces, not curves."""
    V = np.asarray(V, float); n = len(V); f = np.arange(n * 3).reshape(n, 3); Bag.of(stuff).add(V, np.concatenate([f, f[:, 2:]], 1), np.repeat(np.asarray(c, float)[:, None], 3, 1))
def hull(P, pal, seed=0, stuff="earth", low=None, fine=0.045, rough=0.035, worn=2):
    """The skin round a handful of points: cut finely, its corners worn round, then ledges, cracks and chips pressed in. One smooth skin, never loose flat faces."""
    h = ConvexHull(P); T = P[h.simplices]; N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); s = np.sign((N * h.equations[:, :3]).sum(1)); T[s < 0] = T[s < 0][:, ::-1]; size = float(np.linalg.norm(np.ptp(P, 0))); mid = P.mean(0)
    for _ in range(18):
        e = np.linalg.norm(T - np.roll(T, -1, 1), axis=2); big = e.max(1) > size * fine
        if not big.any(): break
        B = T[big]; k = e[big].argmax(1); n = np.arange(len(B)); a, b, c = B[n, k], B[n, (k + 1) % 3], B[n, (k + 2) % 3]; m = (a + b) / 2; T = np.concatenate([T[~big], np.stack([a, m, c], 1), np.stack([m, b, c], 1)])
    _, one, back = np.unique(np.round(T.reshape(-1, 3) / size, 5), axis=0, return_index=True, return_inverse=True); V = T.reshape(-1, 3)[one]; F = back.reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; n = len(V)
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); A = coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (n, n)).tocsr(); A.data[:] = 1; deg = np.asarray(A.sum(1)).ravel() + 1e-9; soft = lambda v: A @ v / (deg[:, None] if v.ndim > 1 else deg)
    for _ in range(worn): V = V * 0.4 + soft(V) * 0.6
    def normals(v): g = np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]]); q = np.zeros_like(v); [np.add.at(q, F[:, k], g) for k in range(3)]; return q / (np.linalg.norm(q, axis=1)[:, None] + 1e-12)
    N = normals(V); q = (V - mid) / size; tall = q * np.array([1.5, 1.5, 0.5]); big, small = 0.45 - 2.2 * np.abs(fbm(tall, 3.0, 3, seed % 40)), fbm(q, 9.0, 3, seed % 37 + 2); crack = smooth(0.05, 0.0, np.abs(fbm(tall, 2.4, 3, seed % 29 + 9))); d = rough * (1.3 * big + 0.5 * small - 0.7 * crack); V = V + N * (size * d)[:, None]; N = normals(V)
    hollow = np.clip(((soft(soft(V)) - V) * N).sum(1) / size * 90, -1, 1); k = np.clip(0.36 + 0.46 * N[:, 2] - 0.12 * N[:, 0] + 0.22 * big - 0.42 * hollow - 0.22 * crack, 0, 1); c = np.where((k < 0.5)[:, None], mix(pal[0], pal[1], k * 2), mix(pal[1], pal[2], k * 2 - 1))
    if low: c = mix(c, low, 0.8 * smooth(0.36, 0.0, (V[:, 2] - P[:, 2].min()) / (np.ptp(P[:, 2]) + 1e-6)) ** 2)
    Bag.of(stuff).add(V, np.concatenate([F, F[:, 2:]], 1), c)
def crag(at, r, seed, pal, sq=(1, 0.8, 0.8), n=26, stuff="earth", low=None): q = R(seed + 900).normal(size=(n, 3)); q /= np.linalg.norm(q, axis=1)[:, None]; hull(np.asarray(at) + q * r * np.asarray(sq) * (0.86 + 0.18 * R(seed).rand(n))[:, None], pal, seed, stuff, low)
def tooth(x, y, z, w, h, seed, pal, lean, low, n, power):
    r = R(seed); t = r.rand(n) ** 1.2; a = r.rand(n) * 2 * PI; q = w * (1 - t) ** power * (0.74 + 0.3 * r.rand(n)); P = np.stack([x + np.cos(a) * q + lean * t * h, y + np.sin(a) * q * 0.8, z + t * h * 0.95], -1); tip = np.array([[-0.16, 0.0, 0.955], [0.05, 0.1, 1.0], [0.17, -0.06, 0.93]]) * [w, w, h] + [x + lean * h, y, z]; hull(np.concatenate([P, tip]), pal, seed, low=low)
def spire(x, y, z, w, h, seed, pal, lean=0.0, low=None, n=34, power=1.25):
    """A tooth of rock. Small ones lean on its foot."""
    r = R(seed); [tooth(x + ox * w, y + 0.25 * w * (k > 0) - 0.5 * w * (k == 2), z, w * ww, h * hh, seed * 5 + k, pal, lean + ox * 0.12, low, n, power) for k, (ox, ww, hh) in enumerate(((0, 1.15, 1.0), (-0.6, 0.85, 0.52 + 0.2 * r.rand()), (0.62, 0.8, 0.42 + 0.26 * r.rand())))]
    for i in range(4): a = i * 1.7 + r.rand(); crag((x + math.cos(a) * w * 0.85, y - 0.3 * w - 0.2 * r.rand(), z + 0.16 * h * r.rand()), w * (0.3 + 0.2 * r.rand()), seed * 7 + i, pal, (1, 0.8, 1.1), 18, low=low)
def steps(x, y, z, r, H, seed, pal, low="#ff6a2a"):
    """Six-sided columns standing together, the way lava cools."""
    q = R(seed); k = 0
    for (i, j), h in H:
        cx, cy = x + r * 1.74 * (i + 0.5 * (j % 2)), y + r * 1.5 * j; a = np.arange(7) * PI / 3 + PI / 6; h = h * (0.95 + 0.1 * q.rand()); o = np.stack([cx + np.cos(a) * r * 0.985, cy + np.sin(a) * r * 0.985], -1); e = np.stack([cx + np.cos(a) * r * 0.86, cy + np.sin(a) * r * 0.86], -1); T, C = [], []; m = 8
        for s in range(6):
            f = np.clip(0.36 - 0.24 * math.cos(a[s] + PI / 6) + 0.1 * q.rand(), 0, 1)
            for u in range(m): z0, z1 = z + h * u / m, z + h * (u + 1) / m - (0.07 * r if u == m - 1 else 0); A_, B, D, E = [*o[s], z0], [*o[s + 1], z0], [*o[s + 1], z1], [*o[s], z1]; g = mix(mix(pal[0], pal[1], f * 1.6), low, 0.7 * max(0, 1 - (u + 0.5) * h / m / (r * 2.2)) ** 2) * (0.94 + 0.1 * q.rand()); T += [[A_, B, D], [A_, D, E]]; C += [g, g]
            zt = z + h; b = zt - 0.07 * r; T += [[[*o[s], b], [*o[s + 1], b], [*e[s + 1], zt]], [[*o[s], b], [*e[s + 1], zt], [*e[s], zt]], [[*e[s], zt], [*e[s + 1], zt], [cx, cy, zt + 0.01]]]; tp = mix(pal[1], pal[2], 0.75 + 0.25 * q.rand()); C += [rgb(pal[2]) * 1.08, rgb(pal[2]) * 1.08, tp]
        flat(T, C); k += 1
def fall(x, y, z0, z1, w, seed, W=None, bend=0.3, foot=True):
    """Lava coming down: bright threads in the middle, dull skin at the sides."""
    n, m = 22, 70; u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(0, 1, m)); r = R(seed); wd = w * (0.8 + 0.45 * v ** 2 + 0.1 * np.sin(v * 9 + seed)); X = x + bend * np.sin(v * 3.1 + seed) + u * wd / 2; Z = z1 + (z0 - z1) * v; Y = y - 0.25 * w * np.sqrt(np.clip(1 - u ** 2, 0, 1)) - 0.3 * v; t = fbm(np.stack([u * 2.4 + seed, v * 1.2 * (z1 - z0) / w * 0.35, 0 * u + seed], -1).reshape(-1, 3), 1.6, 4).reshape(u.shape); k = np.clip(0.75 - np.abs(u) ** 2 * 0.75 + t * 0.9, 0, 1); put("glow", np.stack([X, Y, Z], -1), mix(mix("#c2240c", "#ff6a14", np.clip(k * 2, 0, 1)).reshape(-1, 3), "#ffd84a", smooth(0.55, 0.95, k).reshape(-1)).reshape(m, n, 3))
    if foot: [lit((x + bend * math.sin(3.1 + seed) + (r.rand() - 0.5) * w * 1.5, y - 0.4, z0 + 0.06 * r.rand()), w * (0.14 + 0.12 * r.rand()), ["#ffd04a", "#ff9a2a", "#fff0a0"][i % 3], (1.2, 0.8, 0.7)) for i in range(9)]
def pool(W, z, y0, y1, seed=1):
    """A lake of it, with dark plates floating on it."""
    x, y = np.meshgrid(np.linspace(0, W, 700), np.linspace(y0, y1, 90)); t = tile(x, y + 40, W, round(W * 0.5), 4, seed); k = smooth(0.13, 0.02, np.abs(t)); c = mix(mix("#4a1a2c", "#e8400e", smooth(0.3, 0.1, np.abs(t)).reshape(-1)), "#ffc93a", k.reshape(-1)).reshape(*x.shape, 3); put("glow", np.stack([x, y, z + 0.03 * t], -1), c)
def ember_tree(x, y, z, s, seed):
    r = R(seed); lean = 0.18 * (r.rand() - 0.5); T = [(x, y, z - 0.2), (x + 0.1 * s, y, z + s * 0.8), (x - 0.06 * s, y, z + s * 1.5), (x + lean * s, y, z + s * 2.2)]; tube(T, [0.26 * s, 0.17 * s, 0.13 * s, 0.05 * s], "#2c2036", "#5a4660", 12, "wood", 0.5, seed); B = [(x + lean * s, y, z + 2.35 * s, 0.6 * s, 0.4 * s, 0.4 * s)]
    for i in range(5): a = (-1 if i % 2 else 1) * (0.65 + 0.35 * r.rand()); h = 0.85 + 0.28 * i; e = (x + a * s * (1.05 - 0.1 * i), y - 0.2 * r.rand(), z + s * (h + 0.62)); tube([(x, y, z + s * h), (x + a * s * 0.5, y, z + s * (h + 0.22)), e], [0.09 * s, 0.05 * s, 0.03 * s], "#33253e", "#5a4660", 8, "wood", 0.3, i); B.append((e[0], e[1], e[2] + 0.1 * s, 0.52 * s, 0.35 * s, 0.32 * s))
    foliage(B, int(950 * min(1.2, s)), 0.24 * s, "#7a1626", "#ff8a2c", seed); foliage([(b[0], b[1] - 0.1, b[2] + 0.1 * s, b[3] * 0.8, b[4], b[5] * 0.8) for b in B], int(170 * s), 0.17 * s, "#ffb02a", "#ffe87a", seed + 3)
def crystals(x, y, z, s, seed, pal=("#a01a78", "#f05ab8", "#ffd8f4"), n=7):
    r = R(seed)
    for i in range(n):
        a = -1.0 + 2.0 * (i + 0.5) / n + 0.12 * r.normal(); L = s * (1.25 - 0.75 * abs(a) + 0.25 * r.rand()); w = L * (0.17 + 0.05 * r.rand()); M = rot(0.25 * (r.rand() - 0.7), a * 0.75, 0); T, C = [], []; q = np.arange(7) * PI / 3 + r.rand(); lo = np.stack([np.cos(q) * w * 0.8, np.sin(q) * w * 0.8, 0 * q - 0.1 * s], -1); hi = np.stack([np.cos(q) * w, np.sin(q) * w, 0 * q + L * 0.74], -1); tip = np.array([w * 0.25, 0, L])
        for k in range(6): f = np.clip(0.5 - 0.5 * math.cos(q[k] + PI / 6 - 0.6), 0, 1); c = mix(pal[0], pal[1], f); md = lo * 0.5 + hi * 0.5; T += [[lo[k], lo[k + 1], md[k + 1]], [lo[k], md[k + 1], md[k]], [md[k], md[k + 1], hi[k + 1]], [md[k], hi[k + 1], hi[k]], [hi[k], hi[k + 1], tip]]; C += [c * 0.72, c * 0.72, c, c, mix(c, pal[2], 0.7)]
        P = np.array(T) @ M.T + np.array([x + a * s * 0.42, y - 0.1 * r.rand() * s, z]); flat(P, C, "fruit")
def flower(x, y, z, s, seed):
    r = R(seed); lean = 0.25 * (r.rand() - 0.5); tube([(x, y, z), (x + lean * 0.3 * s, y, z + 0.5 * s), (x + lean * s, y - 0.05, z + s)], [0.045 * s, 0.03 * s], "#4a2a50", "#8a5a80", 8); c = (x + lean * s, y - 0.1 * s, z + s)
    for k in range(9): a = k * 2 * PI / 9; P, C = leaf(0.52 * s, 0.2 * s, 0.3, -0.7, 0.02, 4, k, "#e02a10", ["#ff9a2a", "#ff7a1a"][k % 2], "#ffd84a", 9, 13); put("petal", P, C, facing((math.cos(a), -0.75, math.sin(a) * 0.9 + 0.3)), c)
    lit((c[0], c[1] - 0.12 * s, c[2] + 0.03 * s), 0.13 * s, "#ffe67a")
    for sd in (-1, 1): P, C = leaf(0.5 * s, 0.16 * s, 0.3, 0.6, 0.02, 4, seed, "#4a2450", "#a85a8a", "#ffa04a", 9, 13); put("leaf", P, C, facing((sd, -0.4, 0.5)), (x + lean * 0.1 * s, y, z + 0.3 * s))
def hearth_far(W=32.0):
    H = W * 34.6 / 98; pal = ("#4a3560", "#7c5a86", "#c890a8"); pool(W, 0.15, 0, 30, 2)
    def cone(cx, cy, h, w, seed, streams):
        a, t = np.meshgrid(np.linspace(-PI, 0, 260), np.linspace(0, 1, 130)); n = fbm(np.stack([np.cos(a) * 3, np.sin(a) * 3, t * 2.2 + seed], -1).reshape(-1, 3), 1.6, 5, seed).reshape(a.shape); rid = np.abs(np.sin(a * 6 + seed + 2.2 * n)) ** 0.7; q = w * (0.16 + 0.84 * (1 - t) ** 1.7) * (1 + 0.24 * n * (1 - 0.5 * t) + 0.1 * (rid - 0.5) * (1 - 0.6 * t)); z = h * t - 0.3 + 0.07 * h * fbm(np.stack([np.cos(a) * 2, np.sin(a) * 2, 0 * a + seed], -1).reshape(-1, 3), 1.5, 3).reshape(a.shape) * t ** 6; P = np.stack([cx + np.cos(a) * q, cy + np.sin(a) * q, z], -1); k = np.clip(0.35 + 0.7 * rid * 0.5 + 0.55 * n + 0.28 * np.cos(a - 2.6 + PI) * -1, 0, 1); c = mix(pal[0], pal[1], k).reshape(-1, 3); c = mix(c, pal[2], (smooth(0.62, 1.0, k) * 0.8).reshape(-1)); c = mix(c, "#ff9a5a", (0.55 * smooth(0.86, 1.0, t)).reshape(-1)); put("stone", P, c.reshape(*a.shape, 3))
        for b, e, wd in streams:
            u, v = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(1.0, e, 90)); an = b + 0.16 * np.sin(v * 9 + b * 5) + 0.1 * np.sin(v * 23) ; i = np.clip(((an + PI) / PI * 259).astype(int), 0, 259); j = np.clip((v * 129).astype(int), 0, 129); base = P[j, i]; tn = np.stack([-np.sin(an), np.cos(an), 0 * an], -1); w_ = wd * (0.35 + 0.9 * (1 - v)) * (0.8 + 0.25 * np.sin(v * 31)); L = base + tn * (u * w_)[..., None] + np.stack([np.cos(an), np.sin(an), 0 * an + 0.5], -1) * 0.12; f = np.clip(1 - np.abs(u) * 0.75 + 0.2 * np.sin(v * 60 + u * 3), 0, 1); put("glow", L, mix(mix("#d8300c", "#ff7a1a", f).reshape(-1, 3), "#ffe06a", smooth(0.6, 1.0, f).reshape(-1)).reshape(*u.shape, 3))
        G = np.stack(np.meshgrid(np.linspace(-1, 1, 30), np.linspace(0, 1, 8)), -1); put("glow", np.stack([cx + G[..., 0] * w * 0.15, 0 * G[..., 0] + cy, h * 0.93 + G[..., 1] * h * 0.09 * np.sqrt(np.clip(1 - G[..., 0] ** 2, 0, 1))], -1), mix("#ff7a1a", "#fff0a0", 1 - G[..., 1]))
    cone(8.6, 24, 7.9, 8.4, 3, [(-1.2, 0.18, 0.26), (-1.9, 0.42, 0.2), (-0.75, 0.55, 0.15)]); cone(23.4, 27, 6.2, 7.4, 8, [(-1.5, 0.2, 0.2), (-2.3, 0.5, 0.14)]); cone(31.6, 29, 5.2, 5.6, 12, [(-1.7, 0.4, 0.16)]); cone(16.4, 29.5, 4.4, 5.6, 15, [])
    r = R(5)
    for i in range(30): X = i * W / 30 + r.rand(); d = r.rand(); spire(X, 6 + 12 * d, -0.4, 0.55 + 0.6 * r.rand(), 1.2 + 2.0 * r.rand() + d, i + 20, pal, 0.1 * r.normal(), "#e8582a", 22)
    build(W); return 0, W, 0.0, H, 0.1
def hearth_mid(W=28.0):
    H = W * 23.6 / 62; pal = ROCK["hearth"]; r = R(4); pool(W, 0.1, -1.4, 9, 3)
    for i, (X, Y, w, h, l) in enumerate(((1.6, 6, 1.9, 7.6, 0.02), (4.0, 7, 1.5, 5.2, 0.05), (10.6, 6.4, 2.2, 6.2, -0.03), (13.1, 7.2, 1.7, 8.2, 0.02), (19.6, 6.6, 2.0, 5.6, 0.05), (23.6, 6.4, 2.3, 7.0, -0.03), (26.2, 7.4, 1.5, 4.8, 0.04))): spire(X, Y, -0.3, w, h, i + 40, pal, l, "#d8481e", 44, 1.2)
    for X, h, w, k in ((2.9, 4.2, 0.75, 1), (12.0, 5.0, 0.95, 4), (21.7, 4.0, 0.7, 7)): tooth(X, 5.6, -0.3, 1.5, h + 0.6, k + 80, pal, 0, "#d8481e", 60, 0.3); crag((X - 0.62 * w - 0.12, 4.7, h * 0.93), 0.42, k, pal); crag((X + 0.62 * w + 0.12, 4.7, h * 0.95), 0.46, k + 5, pal); fall(X, 4.3, 0.1, h, w, k)
    for X, s in ((6.9, 1.5), (16.2, 1.75), (17.9, 1.15), (26.9, 1.25)): ember_tree(X, 3.0, 0.1, s, int(X * 3)); crag((X, 3.0, 0.0), 0.95 * s, int(X), pal, (1.25, 0.9, 0.42), 24, low="#c8401c")
    steps(8.2, 3.2, -0.3, 0.42, [((i, j), 0.7 + 1.5 * abs(math.sin(i * 1.9 + j)) + 0.3 * j) for i in range(4) for j in range(3)], 2, pal); steps(20.0, 2.8, -0.3, 0.4, [((i, j), 0.5 + 1.3 * abs(math.sin(i * 1.3 + j * 2 + 1)) + 0.3 * j) for i in range(5) for j in range(3)], 5, pal)
    for i in range(46): crag((i * W / 46, 0.6 - 1.4 * r.rand(), -0.2 + 0.2 * r.rand()), 0.42 + 0.4 * r.rand(), i, pal, (1.2, 0.8, 0.75), 20)
    x, zz = np.meshgrid(np.linspace(0, W, 60), np.linspace(-2.6, 0.0, 8)); put("stone", np.stack([x, 0 * x + 0.1, zz], -1), rgb("#2c1f3c")); build(W); return 0, W, -1.6, H - 1.6, 0.09
def hearth_near(W=20.0):
    H = W * 13.5 / 42; pal = ("#33244a", "#57426e", "#b094c0"); r = R(5)
    steps(0.7, 1.2, -0.4, 0.46, [((i, j), 0.8 + 1.7 * abs(math.sin(i * 1.7 + j * 1.1)) + 0.35 * j) for i in range(4) for j in range(2)], 3, pal); steps(11.4, 1.2, -0.4, 0.44, [((i, j), 0.7 + 1.5 * abs(math.sin(i * 1.4 + 2 + j)) + 0.35 * j) for i in range(4) for j in range(2)], 9, pal)
    spire(6.6, 1.3, -0.3, 1.0, 3.4, 71, pal, 0.05, "#d8481e"); spire(17.4, 1.4, -0.3, 1.15, 3.7, 74, pal, -0.05, "#d8481e"); fall(17.0, 0.25, 0.0, 1.75, 0.42, 3, bend=0.12); crag((16.75, 0.35, 1.8), 0.3, 5, pal); crag((17.35, 0.35, 1.85), 0.28, 6, pal)
    for X, s, q in ((5.1, 1.15, 1), (8.3, 0.95, 2), (10.4, 1.25, 3), (15.7, 1.1, 4), (19.4, 0.95, 5)): flower(X, -0.1, 0.05, s, q)
    crystals(9.4, 0.4, 0.0, 1.25, 4, ("#c8401a", "#ff9a3a", "#fff0b0")); crystals(14.6, 0.2, 0.0, 0.95, 8, ("#c8401a", "#ff9a3a", "#fff0b0"), 5)
    for i in range(52): X = r.rand() * W; crag((X, 0.4 - 1.2 * r.rand(), 0.02 + 0.16 * r.rand()), 0.24 + 0.3 * r.rand(), i + 5, pal, (1.2, 0.8, 0.7), 18)
    for i in range(16): lit((r.rand() * W, -0.85, 0.04 + 0.1 * r.rand()), 0.07 + 0.07 * r.rand(), ["#ff7a1a", "#ffb03a"][i % 2])
    x, zz = np.meshgrid(np.linspace(0, W, 60), np.linspace(-2.6, 0.02, 8)); put("stone", np.stack([x, 0 * x - 0.4, zz], -1), rgb("#33244a")); build(W); return 0, W, -1.9, H - 1.9, 0.1
PINK, BLUE = ("#a01a78", "#f05ab8", "#ffd8f4"), ("#1a5ac0", "#4ac8f0", "#e0fbff")
def cave(W, H, seed, pal, y, n, big):
    """A wall of broken rock."""
    r = R(seed); [crag((r.rand() * W, y + 0.8 * r.rand(), -1 + (H + 2) * r.rand()), big * (0.7 + 0.6 * r.rand()), i + seed * 50, pal, (1, 0.55, 0.95), 24) for i in range(n)]
def flue_far(W=32.0, H=16.0):
    pal = ("#25215a", "#3c367c", "#6a62b0"); cave(W, H, 3, pal, 3.0, 150, 2.2); put("stone", np.array([[[-1.0, 3.6, -2], [W + 1, 3.6, -2]], [[-1, 3.6, H + 2], [W + 1, 3.6, H + 2]]]), rgb("#1c194a")); r = R(3)
    for i, (X, z, s, c) in enumerate(((3, 8.4, 2.0, PINK), (8.5, 5.0, 1.5, BLUE), (13.0, 10.6, 1.7, PINK), (17.8, 6.2, 2.2, BLUE), (23.2, 9.6, 1.5, PINK), (27.4, 5.2, 1.9, PINK), (30.4, 11.0, 1.4, BLUE))): crystals(X, 1.0, z, s, i + 3, c); [lit((X + r.normal() * s, 0.7, z + 0.7 * s + r.normal() * s * 0.6), 0.045, c[2]) for _ in range(7)]
    [(crag((X + d, 1.3, h), 0.7, int(X) + int(d * 9 + 9), pal), 0) for X, h in ((6.2, 9.0), (21.0, 7.4)) for d in (-0.8, 0.8)]; fall(6.2, 1.0, 0, 9.0, 0.8, 2); fall(21.0, 1.0, 0, 7.4, 0.9, 5); [spire(X, 0.8, -0.6, 1.5, h, i + 5, pal, 0, "#c8381c") for i, (X, h) in enumerate(((1, 3.6), (5, 2.6), (10.4, 4.0), (14.6, 2.8), (19.2, 3.4), (24.6, 4.2), (29, 3.0)))]; build(W); return 0, W, 0, H, 0.03
def flue_mid(W=28.0):
    H = W * 22 / 48; pal = ROCK["flue"]; r = R(4)
    for i, (X, w, h) in enumerate(((1.8, 1.7, 5.4), (8.8, 1.3, 3.6), (15.2, 1.8, 6.0), (21.6, 1.4, 4.0), (26.0, 1.5, 5.0))): spire(X, 1.2, -0.5, w, h, i + 11, pal, 0, "#c8401c", 36, 1.2)
    for i, (X, w, h) in enumerate(((4.6, 1.2, 3.4), (7.4, 0.8, 2.2), (12.0, 1.5, 4.2), (18.4, 1.1, 3.0), (20.2, 0.7, 2.0), (24.2, 1.4, 3.8))):  # hanging down
        q = R(i + 60); t = q.rand(30) ** 1.2; a = q.rand(30) * 2 * PI; d = w * (1 - t) ** 0.7 * (0.75 + 0.3 * q.rand(30)); hull(np.concatenate([np.stack([X + np.cos(a) * d, 0.9 + np.sin(a) * d * 0.8, H + 0.6 - t * h], -1), [[X, 0.9, H + 0.6 - h]]]), pal, i)
    for i, (X, z, s, c) in enumerate(((4.7, 0.0, 2.1, PINK), (11.6, 0.0, 1.7, BLUE), (18.4, 0.0, 2.3, PINK), (23.8, 0.0, 1.6, BLUE))): crystals(X, 0.2, z, s, i + 9, c, 8); [lit((X + r.normal() * s * 0.7, -0.3, 0.5 * s + abs(r.normal()) * s * 0.6), 0.04, c[2]) for _ in range(8)]
    for i in range(60): crag((i * W / 60, 0.3 - 0.8 * r.rand(), -0.2 + 0.2 * r.rand()), 0.4 + 0.35 * r.rand(), i, pal, (1.2, 0.8, 0.75), 20)
    for i in range(18): lit((r.rand() * W, -0.7, 0.05 + 0.15 * r.rand()), 0.1 + 0.08 * r.rand(), ["#ff7a1a", "#ffb03a"][i % 2])
    x, zz = np.meshgrid(np.linspace(0, W, 60), np.linspace(-2.6, 0.0, 8)); put("stone", np.stack([x, 0 * x - 0.3, zz], -1), rgb("#26225a")); build(W); return 0, W, -1.6, H - 1.6, 0.08
def flue_near(W=20.0):
    pal = ROCK["flue"]; r = R(6); [spire(X, 0.7, -0.4, w, h, i + 31, pal, 0.04, "#c8401c") for i, (X, w, h) in enumerate(((2.4, 1.0, 3.2), (9.8, 1.2, 3.6), (16.8, 0.9, 2.8)))]
    for i, (X, s, c) in enumerate(((4.6, 1.6, BLUE), (7.6, 1.15, PINK), (12.4, 1.7, PINK), (14.8, 1.0, BLUE), (19.2, 1.35, PINK))): crystals(X, 0.2, 0.0, s, i + 21, c)
    for i in range(52): crag((r.rand() * W, 0.4 - 1.1 * r.rand(), 0.02 + 0.16 * r.rand()), 0.24 + 0.3 * r.rand(), i + 5, pal, (1.2, 0.8, 0.7), 18)
    x, zz = np.meshgrid(np.linspace(0, W, 60), np.linspace(-2.6, 0.02, 8)); put("stone", np.stack([x, 0 * x - 0.4, zz], -1), rgb("#332f6a")); build(W); return 0, W, -1.9, W * 12 / 34 - 1.9, 0.1
# ── what you stand on ──
def cells(x, z, W, n, seed, k=2):
    """The nearest and next nearest of n x n points that repeat every W: broken plates."""
    r = R(seed); p = (np.stack(np.meshgrid(np.arange(n), np.arange(n)), -1).reshape(-1, 2) + 0.5 + 0.72 * (r.rand(n * n, 2) - 0.5)) * W / n; d = [np.hypot((x - a + W * 1.5) % W - W / 2, (z - b + W * 1.5) % W - W / 2) for a, b in p]; d = np.stack(d); o = np.argpartition(d, 1, 0)[:2]; q = np.take_along_axis(d, o, 0); s = np.argsort(q, 0); return np.take_along_axis(q, s, 0), np.take_along_axis(o, s, 0)[0], p
def soil(T, W=8.0):
    n = 620; x, z = np.meshgrid(np.linspace(0, W, n), np.linspace(0, W, n)); wx, wz = 0.16 * tile(x, z, W, 9, 3, 1), 0.16 * tile(x, z, W, 9, 3, 5); q, i, p = cells((x + wx) % W, (z + wz) % W, W, 8, 4); g = q[1] - q[0]; r = R(8); a = r.rand(64, 4); b = tile(x, z, W, 22, 4, 2); e = smooth(0.0, 0.2, g); dx, dz = (x - p[i, 0] + W * 1.5) % W - W / 2, (z - p[i, 1] + W * 1.5) % W - W / 2; y = -0.2 * e * (0.7 + 0.5 * a[i, 0]) - 0.16 * ((a[i, 1] - 0.5) * dx + (a[i, 2] - 0.5) * dz) * e - 0.035 * b
    pal = {"hearth": ["#4a365c", "#59426c", "#3f2d50", "#654c78"], "flue": ["#3d3880", "#4a4492", "#332e6e", "#564fa4"]}[T]; c = np.stack([rgb(h) for h in pal])[(a[i, 3] * 4).astype(int)] * (0.9 + 0.2 * a[i, 0])[..., None]; c = mix(c.reshape(-1, 3), "#a48ac8" if T == "hearth" else "#8a86e8", (0.2 * np.clip(b, 0, 0.5)).reshape(-1)); c = mix(c, "#1c1228" if T == "hearth" else "#17143c", (0.85 * (1 - smooth(0.02, 0.13, g))).reshape(-1)); hot = smooth(-0.04, 0.12, tile(x, z, W, 3, 2, 7)) * smooth(0.075, 0.02, g); put("stone", np.stack([x, y, z], -1), c.reshape(n, n, 3))
    m = hot > 0.35; f = quads_of(n, m); G = np.stack([x, y - 0.012, z], -1); Bag.of("glow").add(G, f, mix("#8a1e10" if T == "hearth" else "#8a1a70", "#ff7a24" if T == "hearth" else "#ff8ae0", smooth(0.35, 1.0, hot).reshape(-1))) if len(f) else None
    if T == "flue": [(crystals((X + ox) % (W + 0), -0.12, Z, 0.42, k, [PINK, BLUE][k % 2], 4)) for k, (X, Z) in enumerate(((1.4, 1.2), (5.2, 2.7), (3.0, 4.9), (6.7, 6.0), (1.1, 6.6))) for ox in (0,)]
    build(); return 0, W, 0, W, 0.0
def quads_of(n, m): j, i = np.nonzero(m[:-1, :-1] & m[1:, 1:]); k = j * n + i; return np.stack([k, k + 1, k + n + 1, k + n], 1)
LIP = {"hearth": ("#7a6690", "#c4b0c8", "#f4e8ea"), "flue": ("#7a76c0", "#b6b0f0", "#f0ecff")}
def slabs(W, T, y=-0.2, seed=3, z=0.0):
    """Pale worn plates along the edge: the light line you can stand on."""
    r = R(seed); x = 0.0; k = 0; cut = [0]; 
    while cut[-1] < W - 1.4: cut.append(cut[-1] + 0.8 + 0.75 * r.rand())
    cut.append(W)
    for a, b in zip(cut[:-1], cut[1:]):
        w = b - a + 0.04; h = 0.36 + 0.12 * r.rand(); n = 34; q = R(k + 7).rand(n, 3) * 2 - 1; q = np.sign(q) * np.abs(q) ** 0.28; P = np.stack([a + w / 2 + q[:, 0] * w / 2, y + q[:, 1] * 0.24, z + 0.05 - h / 2 + q[:, 2] * h / 2 - 0.05 * (q[:, 2] < 0) * r.rand(n)], -1); P[:, 2] = np.minimum(P[:, 2], z + 0.05); hull(P, LIP[T], k, rough=0.03); k += 1
def trim(T, W=16.0):
    slabs(W, T); r = R(5)
    for i in range(13):
        X = (i + 0.2 + 0.6 * r.rand()) * W / 13; L = 0.18 + 0.3 * r.rand(); q = R(i + 90); t = q.rand(16); a = q.rand(16) * 2 * PI; d = 0.15 * (1 - t) * (0.8 + 0.3 * q.rand(16)); hull(np.stack([X + np.cos(a) * d, -0.3 + np.sin(a) * d * 0.7, -0.24 - t * (L + 0.1)], -1), ROCK[T], i)
    for i in range(9):  # embers growing on the edge, or bits of crystal
        X = (i + 0.1 + 0.8 * r.rand()) * W / 9
        if T == "hearth": foliage([(X + k * 0.17, -0.36, 0.05 - 0.05 * abs(k), 0.16, 0.08, 0.09) for k in (-1, 0, 1)], 90, 0.1, "#a01c1c", "#ffae34", i)
        else: crystals(X, -0.32, 0.0, 0.32, i, [PINK, BLUE][i % 2], 4)
    build(W); return 0, W, -1.25, 0.55, 0.12
def cap(T): q = R(4).rand(60, 3) * 2 - 1; q = np.sign(q) * np.abs(q) ** 0.4; P = np.stack([0.5 + q[:, 0] * 0.72, -0.2 + q[:, 1] * 0.24, -0.19 + q[:, 2] * 0.24], -1); P[:, 2] = np.minimum(P[:, 2], 0.05); hull(P, LIP[T], 3, rough=0.03); crag((-0.05, -0.2, -0.36), 0.2, 5, ROCK[T], (1, 0.8, 1)); build(); return -0.75, 1.05, -1.25, 0.55, 0.12
def side(T, W=4.0):
    r = R(4)
    for i in range(16): z = i * W / 16; [crag((0.1 + 0.14 * r.rand() if k else 0.44, 0.1 * r.rand(), z + d), 0.24 + 0.05 * r.rand() if k else 0.3, i * 3 + k, ROCK[T], (0.9, 0.7, 0.95), 18) for k in (0, 1) for d in ((0, W) if i < 2 else (0, -W) if i > 13 else (0,)) for _ in (0,)]
    build(); return -0.5, 0.5, 0, W, 0.0
def lawn(T, W=8.0):
    n = 420; x, y = np.meshgrid(np.linspace(0, W, n), np.linspace(0, W, n)); q, i, p = cells((x + 0.12 * tile(x, y, W, 8, 3, 3)) % W, (y + 0.12 * tile(x, y, W, 8, 3, 6)) % W, W, 7, 9); g = q[1] - q[0]; a = R(3).rand(49); b = tile(x, y, W, 18, 4, 4); c = mix(mix(LIP[T][0], LIP[T][1], 0.45 + 0.4 * a[i].reshape(-1)), LIP[T][2], np.clip(b, 0, 0.4).reshape(-1)); c = mix(c, "#4a3458" if T == "hearth" else "#3a3480", (0.85 * (1 - smooth(0.02, 0.12, g))).reshape(-1)); put("stone", np.stack([x, y, 0.12 * smooth(0, 0.16, g) + 0.03 * b], -1), c.reshape(n, n, 3)); build(); return 0, W, 0, W, PI / 2
PROPS = {"hearth": ["flowers", "crystal", "columns", "bush"], "flue": ["pinks", "blues", "columns", "rocks"]}
def prop(T, n):
    pal = ROCK[T]
    if n == "flowers": flower(-0.35, 0.1, 0, 1.5, 1); flower(0.4, 0, 0, 1.1, 4); [crag((x, -0.05, 0.05), 0.24, i, pal, (1.2, 0.8, 0.7), 18) for i, x in enumerate((-0.6, -0.1, 0.35, 0.72))]
    if n == "crystal": crystals(0, 0.1, 0, 1.2, 5, ("#c8401a", "#ff9a3a", "#fff0b0"), 8); [crag((x, -0.05, 0.05), 0.26, i, pal, (1.2, 0.8, 0.7), 18) for i, x in enumerate((-0.6, 0.0, 0.6))]
    if n == "columns": steps(-0.75, 0.0, -0.1, 0.31, [((0, 1), 1.0), ((1, 1), 1.7), ((2, 1), 1.25), ((0, 0), 0.55), ((1, 0), 0.95), ((2, 0), 0.7)], 2, (pal[0], pal[1], LIP[T][1]), "#ff6a2a" if T == "hearth" else "#f05ab8")
    if n == "bush": ember_tree(0, 0.1, 0, 0.72, 6)
    if n == "pinks": crystals(0.0, 0.1, 0, 1.25, 3, PINK, 8); [crag((x, -0.05, 0.05), 0.26, i, pal, (1.2, 0.8, 0.7), 18) for i, x in enumerate((-0.6, 0.0, 0.6))]
    if n == "blues": crystals(-0.2, 0.1, 0, 1.1, 7, BLUE, 7); crystals(0.62, 0, 0, 0.75, 9, PINK, 4); [crag((x, -0.05, 0.05), 0.24, i, pal, (1.2, 0.8, 0.7), 18) for i, x in enumerate((-0.6, 0.1, 0.6))]
    if n == "rocks": [crag((x, 0, z), r, i, pal, (1.1, 0.8, 1), 24) for i, (x, z, r) in enumerate(((-0.35, 0.42, 0.52), (0.35, 0.32, 0.42), (0.78, 0.15, 0.22), (0.0, 0.14, 0.24)))]; crystals(0.12, -0.3, 0.05, 0.55, 3, PINK, 4)
    build(); return -1.25, 1.25, -0.12, 2.38, 0.06
SIZE = places.SIZE
if __name__ == "__main__":
    T, name, out = sys.argv[1:4]; k = float(sys.argv[4]) if len(sys.argv) > 4 else 1; kit.stage(**LIGHT[T]); glow(1.15)
    x0, x1, z0, z1, tl = globals()[f"{T}_{name}"]() if name in ("far", "mid", "near") else globals()[name](T) if name in SIZE else prop(T, name); px, spp = SIZE.get(name, (400, 72))
    if name == "lawn":
        c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.type = "ORTHO"; c.ortho_scale = x1; o.location = (x1 / 2, x1 / 2, 30); s = bpy.context.scene; s.camera = o; s.render.resolution_x = s.render.resolution_y = round(px * k); s.cycles.samples = spp; s.render.filepath = out; bpy.ops.render.render(write_still=True)
    else: shoot(out, x0, x1, z0, z1, round(px * k), max(12, round(spp * min(1, k * 1.5))), tl)
