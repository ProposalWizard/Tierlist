"""The clean look (30 Dec 2026, a try-out on Pea Pod Row and World 2's first place). python smooth.py <public/mb/art folder>
Mikey: "Mario looks so clean and smooth … ours does still kind of look like it's sort of messy."
Rules: one family of colour in the ground, a narrow range from light to dark, no black, no grain, no cracks; big round shapes with one soft light
from the upper left; what is far is paler and softer. Everything is worked out as smooth shapes, so there is no noise to clean up."""
import os, sys, math, numpy as np
from PIL import Image; from scipy.ndimage import gaussian_filter; from scipy.spatial import cKDTree
OUT = sys.argv[1]; SS = 1
rgb = lambda h: np.array([int(h.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)])
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def ramp(cs, t):
    cs = [rgb(c) if isinstance(c, str) else c for c in cs]; t = np.clip(t, 0, 1) * (len(cs) - 1); i = np.minimum(t.astype(int), len(cs) - 2); f = (t - i)[..., None]; C = np.array(cs); return C[i] * (1 - f) + C[i + 1] * f
class Sheet:
    """A picture W by H (in its own units, y up), `per` pixels to a unit. wrap: its left and right meet."""
    def __init__(s, W, H, px, py, wrap=True):
        s.W, s.H, s.px, s.py, s.wrap = W, H, px, py, wrap; w, h = px * SS, py * SS; s.X, s.Y = np.meshgrid((np.arange(w) + .5) / w * W, H - (np.arange(h) + .5) / h * H); s.c = np.zeros((h, w, 3)); s.a = np.zeros((h, w)); s.u = W / w
    def dx(s, x): d = s.X - x; return (d + s.W / 2) % s.W - s.W / 2 if s.wrap else d
    def lay(s, d, col, soft=0, k=1.0):
        """d: how far outside the shape; col: colour, or a picture of them."""
        m = np.clip(.5 - d / max(soft, s.u * 1.2), 0, 1) * k; col = ramp(col, .6) if isinstance(col, (tuple, list)) else col; col = np.broadcast_to(rgb(col) if isinstance(col, str) else col, s.c.shape); a = m + s.a * (1 - m); s.c = (col * m[..., None] + s.c * (s.a * (1 - m))[..., None]) / np.maximum(a, 1e-6)[..., None]; s.a = a
    def save(s, name, small=False):
        c, a = s.c.copy(), s.a; w = (a > .02) * 1.0; m_ = ("nearest", "wrap" if s.wrap else "nearest")
        for r in (3, 14, 50): b = gaussian_filter(w, r, mode=m_) + 1e-6; g = np.stack([gaussian_filter(c[..., i] * w, r, mode=m_) / b for i in range(3)], -1); m = (w < .5) & (b > 1e-3); c[m] = g[m]; w[m] = 1
        p = np.dstack([c, a]).reshape(s.py, SS, s.px, SS, 4).mean((1, 3)); im = Image.fromarray((np.clip(p, 0, 1) * 255).round().astype("uint8")); im = im if a.min() < .999 else im.convert("RGB"); os.makedirs(os.path.dirname(f"{OUT}/{name}"), exist_ok=True); im.save(f"{OUT}/{name}.webp", quality=90, alpha_quality=95, method=6, exact=True)
        if small: im.resize((s.px // 2, s.py // 2), Image.LANCZOS).save(f"{OUT}/{name}-s.webp", quality=88, alpha_quality=92, method=6, exact=True)
ell = lambda s, x, y, rx, ry: (lambda dx, dy: (np.hypot(dx / rx, dy / ry) - 1) * min(rx, ry))(s.dx(x), s.Y - y)
def lump(s, x, y, rx, ry, cs, p=2.0, edge=.10):
    """A round thing, lit from the upper left, with a soft darker rim low on the right."""
    dx, dy = s.dx(x) / rx, (s.Y - y) / ry; r = (np.abs(dx) ** p + np.abs(dy) ** p) ** (1 / p); s.lay((r - 1) * min(rx, ry), ramp(cs, .5 + .42 * (dy * .8 - dx * .45) - .16 * sm(.6, 1, r)))
def dome(s, x, base, rx, h, cs, p=2.4, ribs=0, dark=.12, floor=False):
    dx = s.dx(x) / rx; dy = np.maximum(s.Y - base, 0) / h; r = (np.abs(dx) ** p + dy ** p) ** (1 / p); t = .25 + .62 * dy - .22 * dx - .12 * sm(.7, 1, r)
    if ribs: q = np.clip(dx / np.maximum(np.sqrt(np.clip(1 - dy ** 2, .02, 1)), .15), -1, 1); a = np.arcsin(q) * ribs / math.pi; f = np.abs(a - np.round(a)) * 2; t = t + .16 * (sm(0, .55, 1 - f) - .5)
    d = (r - 1) * min(rx, h); s.lay(np.maximum(d, base - s.Y) if floor else d, ramp(cs, t))
def hills(s, base, amps, cs, h, fade=None):
    y = base + sum(a * np.sin(s.X / s.W * 2 * math.pi * k + f) for a, k, f in amps); d = s.Y - y; s.lay(d, ramp(cs, 1 + d / h))
def bush(s, x, base, r, cs, seed=0):
    R = np.random.RandomState(seed); L = [(x + (i - 2) * r * .52, base + r * (.32 + .42 * math.sin((i + .5) / 5 * math.pi)), r * (.44 + .2 * math.sin((i + .5) / 5 * math.pi))) for i in range(5)]
    for i in (0, 4, 1, 3, 2): lump(s, L[i][0], L[i][1], L[i][2], L[i][2], cs)
    s.lay(np.maximum(np.abs(s.dx(x)) - r * 1.25, np.abs(s.Y - base + r * .3) - r * .3), cs[0])
# ── the ground ──
def soil_lumps(name, base, light, seed, n=30):
    s = Sheet(8, 8, 768, 768); s.lay(s.X * 0 - 9, base); R = np.random.RandomState(seed); put = []
    dy = lambda y: (s.Y - y + 4) % 8 - 4
    for i in range(900):
        if len(put) >= n: break
        r = R.choice([.2, .3, .42, .55]) * R.uniform(.9, 1.1); x, y = R.uniform(0, 8, 2)
        if any(math.hypot((x - a + 4) % 8 - 4, (y - b + 4) % 8 - 4) < r + q + .28 for a, b, q in put): continue
        put.append((x, y, r)); t = R.uniform(-.35, .35); X, Y = s.dx(x), dy(y); u, v = X * math.cos(t) + Y * math.sin(t), -X * math.sin(t) + Y * math.cos(t); q = (np.abs(u / r) ** 2.4 + np.abs(v / (r * .72)) ** 2.4) ** (1 / 2.4); s.lay((q - 1) * r * .7, ramp(light, .5 + .5 * (v / r - u / r * .4)), .03)
    s.save(name)
def soil_stones(name, gap, stone, seed, n=20):
    s = Sheet(8, 8, 768, 768); R = np.random.RandomState(seed); m = 5; g = np.stack(np.meshgrid(np.arange(m), np.arange(m)), -1).reshape(-1, 2).astype(float); g[:, 0] += (g[:, 1] % 2) * .5; P0 = ((g + .5 + R.uniform(-.2, .2, g.shape)) / m * 8) % 8
    P = np.concatenate([P0 + np.array([i, j]) * 8 for i in (-1, 0, 1) for j in (-1, 0, 1)]); d, i = cKDTree(P).query(np.stack([s.X.ravel(), s.Y.ravel()], -1), k=8); i0 = i[:, 0]; a = P[i0]; q = np.stack([s.X.ravel(), s.Y.ravel()], -1); E = []
    for k in range(1, 8): b = P[i[:, k]]; e = b - a; l = np.linalg.norm(e, axis=1); E.append((((a + b) / 2 - q) * e).sum(1) / np.maximum(l, 1e-6))
    E = np.array(E); k = .11; e = (-k * np.log(np.exp(-np.clip(E, 0, 9) / k).sum(0))).reshape(s.X.shape); rel = (q - a).reshape(*s.X.shape, 2); t = R.uniform(-.13, .13, len(P0))[i0 % len(P0)].reshape(s.X.shape)
    s.lay(s.X * 0 - 9, gap); s.lay(.09 - e, ramp(stone, .52 + t + .26 * (rel[..., 1] - rel[..., 0] * .4) - .22 * sm(.35, .05, e)), .035); s.save(name)
def lip(name, W, kind, cs, shade, x0=None):
    """The edge of the ground: 1.8 high, its top at 1.25. x0: where its rounded end begins."""
    px = round(W * 128) if W > 2 else 232; s = Sheet(W, 1.8, px, 230 if W > 2 else 232, W > 2); w = 2 * math.pi / 16
    if kind == "grass": top = 1.29 + .022 * np.sin(s.X * w * 9) + .015 * np.sin(s.X * w * 22 + 1); L = .5; f = (s.X / L) % 1; k = np.floor(s.X / L); z = np.sin((k % 32) * 12.99) * .5 + .5; low = 1.0 - (.10 + .13 * z) * np.sqrt(np.clip(1 - (2 * f - 1) ** 2, 0, 1)) ** .8
    else: top = 1.27 + 0 * s.X; low = .86 + 0 * s.X; f = 0
    if x0 is not None: q = np.clip((s.X - x0) / .22, 0, 1); r = 1 - np.sqrt(np.clip(1 - (1 - q) ** 2, 0, 1)); mid = 1.1; top = top - (top - mid) * r; low = low + (mid - low) * r
    end = -9 if x0 is None else x0 - s.X; band = np.maximum(np.maximum(s.Y - top, low - s.Y), end); fadeR = 1 if x0 is None else np.clip((1.75 - s.X) / .3, 0, 1)
    sh = np.maximum(np.maximum(s.Y - top, low - .15 - s.Y), end + (0 if x0 is None else .12)); s.lay(sh, shade, .16, .42 * fadeR); t = (s.Y - low) / np.maximum(top - low, .05)
    c = ramp(cs, t)
    if kind != "grass": j = np.abs((s.X + 1) % 2 - 1); c = c * (1 - .16 * sm(.05, .0, j))[..., None]
    s.lay(band, c, 0, fadeR); s.save(name)
def shelf(name, cs, turf=None):
    s = Sheet(4, .6, 640, 96); u = (s.X % 2) - 1; v = s.Y - .27; q = np.hypot(np.maximum(np.abs(u) - .9, 0), np.maximum(np.abs(v) - .13, 0)) - .08; s.lay(q, ramp(cs, .5 + v * 2.2))
    if turf: s.lay(np.hypot(np.maximum(np.abs(u) - .92, 0), np.maximum(np.abs(s.Y - .46) - .03, 0)) - .06, ramp(turf, (s.Y - .38) / .16))
    s.save(name)
def flat(name, a, b): s = Sheet(8, 8, 256, 256); s.lay(s.X * 0 - 9, ramp((a, b), .5 + .3 * np.sin(s.X * math.pi / 4 * 2) * np.sin(s.Y * math.pi / 4 * 2))); s.save(name)
def side(name, col): s = Sheet(1, 4, 64, 256, False); s.lay(s.X * 0 - 9, col, 0, 1); s.a = .30 * sm(.5, 0, np.abs(s.X - .5) * 0 + s.X - .5 + 0) * (s.X > .5); s.save(name)
def cloud(name, L, cs):
    s = Sheet(2, 1, 512, 256, False); d = np.minimum.reduce([ell(s, *q) for q in L]); k = .07; e = .17 - s.Y; h = np.maximum(k - np.abs(d - e), 0) / k; d = np.maximum(d, e) + h * h * k * .25; t = np.clip((s.Y - .2) / .55, 0, 1); s.lay(d, ramp(cs, t), .012); s.save(name, True)
CL = {"far": [(1, .42, .34, .3), (.62, .34, .3, .2), (1.4, .34, .3, .2), (.3, .28, .22, .12), (1.7, .28, .2, .12)], "mid": [(.9, .42, .3, .28), (1.25, .36, .34, .22), (.5, .3, .3, .16), (1.62, .28, .22, .12)], "near": [(1.1, .4, .36, .26), (.7, .36, .3, .2), (1.55, .3, .28, .14), (.34, .27, .2, .1)]}
def pods():
    p = "pods_c"; soil_lumps(f"{p}/soil", "#d89a5c", ("#e0a567", "#ebb87c"), 3, 34); g = ("#2f8f3a", "#4cb83e", "#8ede4a", "#c4f46c"); lip(f"{p}/trim", 16, "grass", g, "#9a5c2c"); lip(f"{p}/cap", 1.8, "grass", g, "#9a5c2c", .66); flat(f"{p}/lawn", "#6cc840", "#7ad64a"); side(f"{p}/side", "#8a4f24"); shelf(f"{p}/shelf", ("#b06a34", "#d8944e", "#f0b870"), ("#4cb83e", "#a8ea58"))
    s = Sheet(94, 34, 2048, 741); hills(s, 9.5, [(2.2, 2, 0), (1.2, 5, 1)], ("#c4ecd8", "#b4e6dc", "#a4dcec"), 9); hills(s, 6, [(1.6, 3, 2), (.9, 7, 0)], ("#b4e8b8", "#a4e0b0", "#90d4b4"), 7); s.save(f"{p}/far", True)
    s = Sheet(64, 18, 2048, 576); B = ("#6fb890", "#8ccc98", "#b0e0a4"); O = ("#dc9a74", "#ecb488", "#f8d0a4"); C = ("#7cc49c", "#9cd8a8", "#c4ecbc")
    for x, r, h, c, n in ((6, 5.2, 9.5, O, 7), (15, 3.0, 13.0, B, 0), (24, 6.0, 7.6, C, 5), (34, 3.2, 14.4, B, 0), (41, 4.6, 8.2, O, 7), (51, 6.4, 8.6, C, 5), (59.5, 2.7, 11.6, B, 0)):
        dome(s, x, 0, r, h, c, 2.5, n)
        if n == 7: s.lay(np.hypot(np.maximum(np.abs(s.dx(x) - (s.Y - h) * .2) - .22, 0), np.maximum(np.abs(s.Y - h - .4) - .7, 0)) - .18, ramp(B, .4 + .2 * (s.Y - h)))
        if n == 0: [lump(s, x - .1 * r, h * v, r * .42, r * .42, ("#98d49c", "#b4e4a8", "#d4f4bc")) for v in (.30, .52, .74)] # a pea pod, standing
    hills(s, 2.2, [(.7, 4, 0), (.3, 9, 1)], ("#80cc80", "#8cd484", "#a0e08c"), 3); s.save(f"{p}/mid", True)
    s = Sheet(42, 7.5, 2048, 366); G = ("#48b050", "#64c854", "#98e468")
    for i, x in enumerate((3, 11, 17, 27, 36)): bush(s, x, 1.2, (2.0, 1.5, 2.4, 1.8, 2.2)[i], G, i)
    hills(s, 1.5, [(.25, 3, 0), (.12, 8, 1)], ("#4cb44c", "#58c04c", "#78d454"), 1.6); s.save(f"{p}/near", True)
def shore():
    p = "shore_c"; soil_stones(f"{p}/soil", "#6a3c6c", ("#7c4a7c", "#955c8e", "#b2789f"), 5); g = ("#c0704e", "#ee9c5c", "#ffc67c", "#ffe4a8"); lip(f"{p}/trim", 16, "slab", g, "#4a2454"); lip(f"{p}/cap", 1.8, "slab", g, "#4a2454", .66); flat(f"{p}/lawn", "#e8a468", "#f0b074"); side(f"{p}/side", "#4a2454"); shelf(f"{p}/shelf", ("#a85c50", "#e09060", "#ffc484"))
    def cone(x, w, top, h, cs, lava):
        dx = s.dx(x); y = np.clip(s.Y / h, 0, 1); half = top + (w - top) * (1 - y) ** 1.9; d = np.maximum(np.abs(dx) - half, s.Y - h) * .7; s.lay(d, ramp(cs, y * .85 - .16 * dx / half + .08), .1)
        if lava:
            q = np.abs(dx) - top; s.lay(np.hypot(np.maximum(np.abs(dx) - top * .8, 0) * .8, np.maximum(np.abs(s.Y - h - .1) - .05, 0)) - .4, ramp(("#ff8a3a", "#ffc850", "#fff0a0"), (s.Y - h + .7) / 1.2), .06)
            for o, l, r in ((-.62, .42, .42), (0, .66, .56), (.6, .3, .4)): yy = np.clip(s.Y, h * (1 - l), h); hh = top + (w - top) * (1 - np.clip(yy / h, 0, 1)) ** 1.9; s.lay(np.hypot(dx - o * hh * .9, s.Y - yy) - r, ramp(("#ff7a34", "#ffa044", "#ffd05c"), (s.Y - h * (1 - l)) / (h * l)), .06)
    V = ("#d8686a", "#b4527e", "#84428a", "#6c3a88"); s = Sheet(94, 34, 2048, 741); hills(s, 9.5, [(2.4, 2, 0), (1.4, 5, 1)], ("#e87c74", "#cc6484", "#a85490"), 9); cone(47, 25, 3.4, 27, V, 1); cone(80, 12, 1.4, 15, ("#e07870", "#c05e84", "#a04e8c"), 0); hills(s, 6.5, [(1.5, 3, 2), (.9, 7, 0)], ("#f09070", "#dc7478", "#c0628a"), 7); s.save(f"{p}/far", True)
    s = Sheet(64, 18, 2048, 576); [dome(s, x, 0, r, h, ("#c05868", "#a04c7c", "#c87090"), 2.5) for x, r, h in ((7, 4.4, 7.4), (12.5, 2.6, 5.2), (28, 3.4, 9.0), (43, 5.2, 6.6), (49, 2.6, 8.6), (59, 2.8, 5.2))]; hills(s, 2, [(.8, 3, 1), (.4, 8, 0)], ("#b45070", "#c05c70", "#d87070"), 3); s.save(f"{p}/mid", True)
    s = Sheet(42, 7.5, 2048, 366); R_ = ("#6e3468", "#8a4474", "#b05c80")
    for x, r, h in ((4, 2.2, 3.4), (7, 1.3, 2.4), (18, 2.6, 2.9), (29, 1.7, 3.8), (31.6, 1.3, 2.5), (38.5, 2.0, 2.7)): dome(s, x, .4, r, h, R_, 2.6)
    hills(s, 1.2, [(.25, 3, 0), (.12, 8, 1)], ("#6e3468", "#7c3c6c", "#944a74"), 1.6); s.save(f"{p}/near", True)
def wall(name, a, b): s = Sheet(4, 4, 64, 64); s.lay(s.X * 0 - 9, ramp((a, b), .5 + .5 * np.cos(s.X * math.pi / 2))); s.save(name)
def plant(name, f): s = Sheet(2.5, 2.5, 256, 256, False); f(s); s.save(f"set_c/{name}")
def stem(s, x0, x1, y, w, cs): t = np.clip(s.Y / y, 0, 1); c = x0 + (x1 - x0) * t ** 1.6; s.lay(np.maximum(np.abs(s.X - c) - w, np.maximum(s.Y - y, .1 - s.Y)), ramp(cs, t * .8 + .2 - (s.X - c) / w * .12))
def leaf(s, x, y, a, L, w, cs): dx, dy = s.X - x, s.Y - y; u, v = dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a); t = np.clip(u / L, 0, 1); s.lay(np.where((u > 0) & (u < L), np.abs(v) - w * np.sin(math.pi * t) ** .7, np.hypot(np.where(u < 0, u, u - L), v)), ramp(cs, .35 + .5 * t + .25 * np.sign(v) * np.sin(math.pi * t)))
LF = ("#2f8f3a", "#58c044", "#9ce45c")
def daisies(s):
    for x0, x1, y, r in ((1.0, .62, 1.0, .27), (1.45, 1.86, 1.2, .29), (1.22, 1.2, 1.75, .34)):
        stem(s, x0, x1, y, .035, LF); [leaf(s, x0 + (x1 - x0) * .2, .3 + .1 * k, a, .4, .09, LF) for k, a in ((0, 2.5), (1, .6))]
        for i in range(6): a = i * math.pi / 3 + .3; lump(s, x1 + math.cos(a) * r * .62, y + math.sin(a) * r * .62, r * .42, r * .42, ("#c8d4ee", "#ffffff", "#ffffff"))
        lump(s, x1, y, r * .36, r * .36, ("#e89a1c", "#ffc83a", "#ffe880"))
def tulips(s):
    for x0, x1, y, c in ((.95, .6, 1.0, ("#c42c50", "#ff5a74", "#ffa4a8")), (1.5, 1.9, 1.15, ("#c42c50", "#ff5a74", "#ffa4a8")), (1.22, 1.24, 1.55, ("#e0861c", "#ffb83a", "#ffe488"))):
        stem(s, x0, x1, y, .04, LF); leaf(s, x0, .12, 2.2, .75, .12, LF); leaf(s, x0, .12, 1.0, .75, .12, LF)
        for o in (-.13, .13, 0): lump(s, x1 + o, y + .17, .15, .27, c, 2)
def bush_(s): [lump(s, x, y, r, r, ("#3fae48", "#62ca50", "#a4ec68")) for x, y, r in ((.5, .45, .36), (2.0, .45, .36), (.85, .72, .42), (1.65, .72, .42), (1.25, .85, .5))]; s.a = s.a * (s.Y > .1)
def rocks(s): [dome(s, x, .1, r, h, ("#7c4a7c", "#a0648e", "#d090a4"), 2.6) for x, r, h in ((1.75, .5, .75), (.95, .62, 1.1), (1.35, .36, .5))]; s.a = s.a * (s.Y > .1)
def embers(s):
    for x0, x1, y, k in ((1.05, .6, .85, 1), (1.45, 1.9, 1.0, 1), (1.25, 1.24, 1.4, 1.25)): stem(s, x0, x1, y, .05, ("#8a3a5c", "#c0586c", "#e88468")); lump(s, x1, y + .12 * k, .2 * k, .24 * k, ("#ff6a34", "#ffa83e", "#fff0a0")); [leaf(s, x1, y - .03, a, .3 * k, .07 * k, ("#a8406a", "#d8607c", "#f09a80")) for a in (2.6, .55, 1.95, 1.2)]
def sets(): wall("pods_c/wall", "#b87840", "#c08048"); wall("shore_c/wall", "#5a3262", "#63386a"); [plant(n, f) for n, f in (("daisies", daisies), ("tulips", tulips), ("bush", bush_), ("rocks", rocks), ("embers", embers))]
def clouds(): [cloud(f"clouds_c/{k}", L, ("#d8ecfc", "#f0f8ff", "#ffffff", "#ffffff")) for k, L in CL.items()]
if __name__ == "__main__":
    from multiprocessing import Process
    l = [Process(target=f) for f in (pods, shore, clouds, sets) if len(sys.argv) < 3 or f.__name__ in sys.argv[2:]]; [q.start() for q in l]; [q.join() for q in l]
