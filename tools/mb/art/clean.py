"""The clean garden (29 Dec 2026, Mikey: "this is definitely the correct style"): bright, plain, glossy, a few huge shapes behind.
Painted as soft clay: every piece is a height, lit from the upper left. python clean.py ../../../public/mb/art/plot [name …]
The far picture is Mikey's own (garden-back.webp); its sky is cut away so the game's sky and clouds show. Plants: clean_plants.py."""
import sys, os, numpy as np; from PIL import Image; from scipy.ndimage import binary_opening, gaussian_filter, label
OUT = sys.argv[1]; WANT = sys.argv[2:]; HERE = os.path.dirname(os.path.abspath(__file__)); SS = 2
def rgb(h): h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def ramp(t, *c): t = np.clip(t, 0, 1)[..., None] * (len(c) - 1); i = np.minimum(t.astype(int), len(c) - 2); k = np.stack([rgb(q) for q in c]); f = t - i; return k[i[..., 0]] * (1 - f) + k[i[..., 0] + 1] * f
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def grid(w, h, x0, x1, y0, y1): """Pixel centres, y up."""; W, H = w * SS, h * SS; return np.meshgrid(x0 + (np.arange(W) + 0.5) / W * (x1 - x0), y1 - (np.arange(H) + 0.5) / H * (y1 - y0))
def blur(a, s, wrap): return gaussian_filter(a, s, mode=["nearest", "wrap"] if wrap == "x" else "wrap" if wrap else "nearest")
def lit(H, ppu, c, gloss=0.25, wrap=None, soft=0.0):
    """Colour c on a surface H tiles high, ppu pixels a tile."""
    if soft: H = blur(H, soft * ppu, wrap)
    m = ["edge", "wrap"] if wrap == "x" else ["wrap", "wrap"] if wrap else ["edge", "edge"]; P = np.pad(np.pad(H, ((1, 1), (0, 0)), m[0]), ((0, 0), (1, 1)), m[1])
    gx = (P[1:-1, 2:] - P[1:-1, :-2]) * ppu / 2; gy = -(P[2:, 1:-1] - P[:-2, 1:-1]) * ppu / 2; n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    L = np.array([-0.4, 0.62, 0.68]); L /= np.linalg.norm(L); d = np.clip((n * L).sum(-1), 0, 1); hv = L + [0, 0, 1]; hv /= np.linalg.norm(hv); s = np.clip((n * hv).sum(-1), 0, 1) ** 38
    k = 0.60 + 0.58 * d; sky = 0.06 * np.clip(n[..., 1], 0, 1); return np.clip(c * k[..., None] + sky[..., None] * np.array([0.8, 1, 0.9]) + (s * gloss)[..., None], 0, 1)
def save(n, c, a=None, q=90, small=False):
    im = np.clip(c, 0, 1) if a is None else np.dstack([np.clip(c, 0, 1) * a[..., None], a]); h, w = im.shape[0] // SS, im.shape[1] // SS; im = im.reshape(h, SS, w, SS, -1).mean((1, 3))
    if a is not None:  # what cannot be seen takes the colour next to it, so no dark fringe
        k = im[..., 3]; p = im[..., :3]; f = p / np.maximum(k, 1e-4)[..., None]; w = np.where(k > 0.02, 1.0, 0.0)
        for s in (2, 8, 30): b = gaussian_filter(w, s) + 1e-6; g = np.stack([gaussian_filter(f[..., i] * w, s) / b for i in range(3)], -1); m = (w < 0.5) & (b > 1e-3); f[m] = g[m]; w[m] = 1
        im = np.dstack([np.clip(f, 0, 1), k])
    o = Image.fromarray((im * 255).round().astype("uint8")); o.save(f"{OUT}/{n}.webp", quality=q, alpha_quality=95, method=6, exact=True)
    if small: o.resize((o.width // 2, o.height // 2), Image.LANCZOS).save(f"{OUT}/{n}-s.webp", quality=84, alpha_quality=90, method=6, exact=True)
def box(x, y, cx, cy, hw, hh, r): qx, qy = np.abs(x - cx) - hw + r, np.abs(y - cy) - hh + r; return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
def dome(d, r, h): """Rises h over the r inside an edge, round like a pillow."""; t = np.clip(-d / r, 0, 1); return h * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))
def inside(d, ppu): return np.clip(0.5 - d * ppu, 0, 1)

GRASS = ("#35b81f", "#55dc1e", "#8cf53c")
def lobes(x, y, at, top=0.0):
    """Fat tongues of turf hanging from the top edge: (middle, half width, how far down)."""
    H = np.full(x.shape, -1.0); D = np.full(x.shape, 9.0)
    for c, r, low in at:
        cy = -low + r; d = np.where(y < cy, np.hypot(x - c, y - cy), np.abs(x - c)) - r; h = dome(d, r * 0.95, r * 0.34); h = np.where(d < 0, h, -1); H = np.maximum(H, h); D = np.minimum(D, d)
    return H, D
def turf(x, y, at, ppu, wrap, cut=None):
    H, D = lobes(x, y, at); lid = step(-0.34, -0.1, y); H = np.where(D < 0.5 / ppu, np.maximum(H, 0), 0) * (1 - lid) + lid * 0.15; round_ = dome(np.maximum(y - 0.0, D if cut is None else np.minimum(D, 9)), 0.13, 0.12) if cut is None else dome(cut, 0.16, 0.14)
    H = H * 0.8 + round_; body = np.maximum(D * (1 - (y > -0.2)), y) if cut is None else cut
    t = step(-0.85, 0.02, y); c = lit(H, ppu, ramp(t, *GRASS), 0.16, wrap, 0.012); a = inside(np.where(y > -0.2, y, D) if cut is None else cut, ppu)
    # a dark crease where two tongues meet
    s = blur(np.where(a > 0.5, H, 0), 0.05 * ppu, wrap); c = c * (1 - 0.5 * np.clip((s - H) * 6, 0, 0.4) * (y < -0.12))[..., None]; return c, a
def under(c, a, ppu, wrap, col=(0.42, 0.17, 0.03), k=0.5):
    """The soft shade it throws on the earth."""
    sh = np.roll(a, int(0.09 * ppu), 0); sh[: int(0.09 * ppu)] = 0; sh = blur(sh, 0.055 * ppu, wrap) * k * (np.linspace(0, 1, len(a))[:, None] > 0.42); o = a + sh * (1 - a); return (c * a[..., None] + np.array(col) * (sh * (1 - a))[..., None]) / np.maximum(o, 1e-4)[..., None], o
def blades(x, y, seed, ppu, span):
    """A neat low row of leaves standing behind the edge."""
    r = np.random.RandomState(seed); A = np.zeros(x.shape); C = np.zeros(x.shape + (3,))
    for row, (hi, lo, up) in enumerate((("#3bb52c", "#249a2a", 0.24), ("#58d234", "#2fae2a", 0.17))):
        n = int(span * 5)
        for i in range(n):
            c = (i + 0.5 + r.uniform(-0.2, 0.2)) * span / n; h = up * r.uniform(0.7, 1.15); w = r.uniform(0.09, 0.125); lean = r.uniform(-0.05, 0.05)
            for o in ((-span, 0, span) if c < 0.4 or c > span - 0.4 else (0,)):
                sel = np.where(np.abs(x[0] - c - o) < 0.22)[0]
                if not len(sel): continue
                s = slice(sel[0], sel[-1] + 1); X, Y = x[:, s] - c - o, y[:, s]; v = np.clip(Y / h, 0, 1); d = np.abs(X - lean * v) - w * (1 - v ** 2.6) ; k = np.clip(0.5 - d * ppu, 0, 1) * (Y < h) * (Y > -0.1); col = ramp(v * 0.9, lo, hi) * (1 + 0.12 * (X < lean * v))[..., None]; C[:, s] = C[:, s] * (1 - k[..., None]) + col * k[..., None]; A[:, s] = np.maximum(A[:, s], k)
    return C, A
def over(c, a, C, A): o = a + A * (1 - a); return (c * a[..., None] + C * (A * (1 - a))[..., None]) / np.maximum(o, 1e-4)[..., None], o

def trim():
    x, y = grid(2048, 230, 0, 16, -1.25, 0.55); ppu = x.shape[1] / 16; r = np.random.RandomState(4); w = r.uniform(0.62, 0.98, 20); w *= 16 / w.sum(); e = np.cumsum(w) - w; at = []
    for c, k in zip(e, w):
        for o in (-16, 0, 16): at.append((c + k / 2 + o, k / 2 * 1.03, 0.7 + 0.2 * (k - 0.6) + 0.05 * np.sin(c * 5)))
    c, a = turf(x, y, at, ppu, "x"); c, a = under(c, a, ppu, "x"); C, A = blades(x, y, 3, ppu, 16); c, a = over(c, a, C, A); save("trim", c, a)
def cap():
    x, y = grid(230, 230, -0.75, 1.05, -1.25, 0.55); ppu = x.shape[1] / 1.8; q = np.hypot(np.maximum(0.12 - x, 0), np.maximum(y + 0.24, 0)) - 0.24; nose = np.where(x < 0.12, np.where(y > -0.24, q, 0.12 - x - 0.24), y); foot = np.hypot(x - 0.18, np.minimum(y + 0.42, 0)) - 0.3; d = np.where(y < -0.42, foot, np.where(x < 0.18, np.maximum(nose, -9), np.maximum(y, np.where(y < -0.2, x - 0.48, -9))))
    H = np.where(x < 0.12, dome(np.minimum(d, 0), 0.3, 0.16), dome(np.minimum(d, 0), 0.3, 0.16)); t = step(-0.85, 0.02, y); lid = step(-0.34, -0.1, y); H = H * (1 - lid * step(0.0, 0.3, x)) + 0.15 * lid * step(0.0, 0.3, x); H = H * 0.8 + 0.8 * 0 + dome(np.maximum(y, d), 0.13, 0.12); c = lit(H, ppu, ramp(t, *GRASS), 0.16, None, 0.016); a = inside(d, ppu); a = a * np.where(y > -0.2, 1 - step(0.35, 0.8, x), 1); a[(x > 0.8)] = 0
    c, o = under(c, a, ppu, None); o = np.where((a < 0.02) & ((x < 0.02) | (x > 0.6)), 0, o); save("cap", c, o)
def side():
    x, y = grid(160, 640, 0, 1, 0, 4); u = x - 0.5; a = np.where(u < 0, 0, 0.62 * (1 - step(0, 0.34, u)) ** 1.3); c = np.broadcast_to(rgb("#8a420c"), x.shape + (3,)).copy(); save("side", c, a)
def soil():
    x, y = grid(1024, 1024, 0, 8, 0, 8); ppu = x.shape[1] / 8; tau = 2 * np.pi
    wave = 0.135 * np.sin(tau * x * 5 / 8 + 0.4) + 0.035 * np.sin(tau * x * 3 / 8 + 1) ; v = (y - wave - 0.05 * np.sin(tau * (x * 2 / 8 + y * 1 / 8))) % 1  # one light and one dark band a tile
    band = step(0.0, 0.05, v) * (1 - step(0.5, 0.55, v)); c = ramp(band, "#e6851c", "#f29c2b"); c = lit(band * 0.022, ppu, c, 0.0, True, 0.03); c = c * (1 + 0.05 * step(0.35, 0.52, v) * band)[..., None]; c = np.clip(c * (1 - 0.1 * (1 - step(0, 0.12, (v - 0.55) % 1)) * 0 - 0.09 * step(0.8, 1.0, v))[..., None], 0, 1); save("soil", c, q=88)
def lawn():
    x, y = grid(512, 512, 0, 8, 0, 8); t = 0.5 + 0.5 * np.sin(2 * np.pi * x / 4) * 0.4; save("lawn", ramp(0.45 + t * 0.2, "#39c022", "#58d92c", "#74e636") * 0.97, q=88)
def block():
    x, y = grid(256, 256, 0, 1, 0, 1); p = x.shape[1]; d = box(x, y, 0.5, 0.5, 0.5, 0.5, 0.09); i = box(x, y, 0.5, 0.5, 0.365, 0.365, 0.05); H = dome(d, 0.07, 0.05) - 0.03 * inside(i, 60); X, Y = x - 0.5, y - 0.5; an = np.arctan2(Y, X) + np.pi / 2; ro = np.hypot(X, Y); pet = np.full(x.shape, 9.0)
    for k in range(5): a = k * 2 * np.pi / 5 + np.pi / 2; pet = np.minimum(pet, np.hypot(X - 0.125 * np.cos(a), Y - 0.125 * np.sin(a)) - 0.088)
    c = np.broadcast_to(rgb("#f39a1e"), x.shape + (3,)).copy(); c = c * (1 - 0.07 * inside(i, 60))[..., None]; f = inside(pet, p); m = inside(ro - 0.058, p); H = H + dome(pet, 0.07, 0.045) + dome(ro - 0.058, 0.05, 0.03); c = c * (1 - f[..., None]) + rgb("#fff6e0") * f[..., None]; c = c * (1 - m[..., None]) + rgb("#ffc21f") * m[..., None]; o = lit(H, p, c, 0.22, None, 0.006); o = o * (1 - 0.35 * step(-0.03, 0.0, d))[..., None]; save("block", o, q=92)
def crate():
    x, y = grid(256, 256, 0, 1, 0, 1); p = x.shape[1]; H = np.zeros(x.shape); c = np.broadcast_to(rgb("#c9741f"), x.shape + (3,)).copy()
    for k in range(4): d = box(x, y, 0.2 + k * 0.2, 0.5, 0.098, 0.5, 0.03); H = np.maximum(H, dome(d, 0.03, 0.015)); 
    def plank(d, col, h):
        nonlocal H, c; a = inside(d, p); H = np.where(d < 0, h + dome(d, 0.04, 0.03), H); c = c * (1 - a[..., None]) + rgb(col) * a[..., None]
    X, Y = (x + y - 1) / 2 ** 0.5, (y - x) / 2 ** 0.5; plank(box(X, Y, 0, 0, 0.7, 0.07, 0.02), "#f0a63c", 0.02); sh = c.copy()
    for a, b, w, h in ((0.5, 0.09, 0.5, 0.09), (0.5, 0.91, 0.5, 0.09), (0.09, 0.5, 0.09, 0.5), (0.91, 0.5, 0.09, 0.5)): plank(box(x, y, a, b, w, h, 0.03), "#f7b34a", 0.05)
    for a in (0.09, 0.91):
        for b in (0.09, 0.91): plank(np.hypot(x - a, y - b) - 0.034, "#fff0c4", 0.06)
    q = blur(H, 0.03 * p, None); save("crate", lit(H, p, c, 0.18, None, 0.004) * (1 - np.clip((q - H) * 9, 0, 0.4))[..., None], q=92)
def shelf():
    x, y = grid(256, 154, 0, 1, 0, 0.6); p = x.shape[1]; e = np.abs((x - 0.5)) ; d = np.maximum(np.abs(y - 0.36) - 0.2, -9); d = box(y, y * 0, 0.36, 0, 0.2, 9, 0.1); H = dome(d, 0.14, 0.12); g = np.minimum(x, 1 - x); H = H - 0.03 * (1 - step(0, 0.03, g)); c = ramp((y - 0.2) / 0.34, "#e07f1c", "#f7a02a", "#ffc45a"); a = inside(d, p); save("shelf", lit(H, p, c, 0.25, "x", 0.004), a)
def jar():
    x, y = grid(256, 256, -0.5, 0.5, 0, 1); p = x.shape[1]; b = box(x, y, 0, 0.385, 0.4, 0.385, 0.24); n = box(x, y, 0, 0.74, 0.3, 0.09, 0.04); lid = box(x, y, 0, 0.87, 0.36, 0.1, 0.07); wav = 0.012 * np.cos(x * 60); sk = box(x, y + wav, 0, 0.79, 0.385, 0.055, 0.04)
    H = dome(b, 0.3, 0.3); c = ramp(y / 0.75, "#f06a08", "#ff9a1e", "#ffb73a"); o = lit(H, p, c, 0.5, None, 0.006); a = inside(b, p); shine = inside(box(x + 0.05 * (y - 0.4), y, -0.24, 0.44, 0.045, 0.17, 0.045), p * 0.35); o = o * (1 - 0.0) ; o = o * (1 - shine[..., None] * 0.6) + shine[..., None] * 0.6 * rgb("#ffe0a0")
    for d, col in ((n, "#e9f1f6"), (sk, "#e6eef6"), (lid, "#ffffff")): k = inside(d, p)[..., None]; q = lit(dome(d, 0.07, 0.09), p, np.broadcast_to(rgb(col), x.shape + (3,)), 0.15); o = o * (1 - k) + q * k; a = np.maximum(a, k[..., 0])
    save("jar", o, a, q=92)
def cloud(i):
    B = [((-0.62, 0.2, 0.34), (-0.12, 0.5, 0.46), (0.5, 0.26, 0.38), (0.05, 0.2, 0.34)), ((-0.42, 0.2, 0.34), (0.16, 0.42, 0.42), (0.6, 0.18, 0.28)), ((-0.72, 0.16, 0.26), (-0.3, 0.4, 0.38), (0.24, 0.52, 0.44), (0.74, 0.2, 0.3), (0.1, 0.2, 0.34))][i]
    x, y = grid(768, 384, -1.1, 1.1, -0.12, 0.98); p = x.shape[1] / 2.2; k = 22.0; f = -np.log(sum(np.exp(-k * (np.hypot(x - a, y - b) - r)) for a, b, r in B)) / k; fl = 0.09 - y; d = np.maximum(f, fl) if False else -np.log(1e-9 + np.exp(-12 * -f) * 0 + 1) * 0 + np.maximum(f, fl) ; s = np.clip(np.maximum(f + 0.14, 0), 0, 9); d = np.hypot(np.maximum(f + 0.12, 0), np.maximum(fl + 0.12, 0)) - 0.12 + np.minimum(np.maximum(f + 0.12, fl + 0.12), 0)
    H = dome(f, 0.42, 0.42); c = ramp(step(0.0, 0.75, y), "#b8dcfb", "#e8f4ff", "#ffffff"); o = np.clip(lit(H, p, c, 0.0, None, 0.03) * 1.02, 0, 1); o = o * 0.55 + c * 0.45; save(f"cloud{i}", o, step(0, 1, 0.5 - d * p / 9))
def far():
    """Mikey's picture without its sky and clouds. It is hung mirrored, so its ends always meet."""
    im = Image.open(f"{HERE}/garden-back.webp").convert("RGB"); a = np.asarray(im).astype(float) / 255; r, g, b = a[..., 0], a[..., 1], a[..., 2]; y = np.linspace(0, 1, len(a))[:, None]
    sky = np.array([np.median(a[i, 700:1000] if i < 330 else a[i, 1060:1230] if i < 395 else a[395, 1060:1100], 0) for i in range(len(a))]); not_sky = np.abs(a - sky[:, None]).sum(-1) > 0.2 - 0.09 * step(0.5, 0.56, y); not_sky &= (y > 0.3) & ~((y < 0.52) & (b - np.maximum(g, r) < 0.12) & (r > 0.6) & (b > 0.93)); X = np.arange(a.shape[1])[None]; not_sky &= ~((X > 1195) & (X < 1500) & (b - g > 0.1) & (r < 0.62)); ZZ = binary_opening(not_sky, np.hypot(*np.ogrid[-6:7, -6:7]) < 6.5); not_sky = np.where((X > 1195) & (X < 1500), ZZ, not_sky); lab, _ = label(not_sky); keep = lab == lab[-1, 1000]; k = gaussian_filter(keep.astype(float), 1.1); k = step(0.25, 0.75, k); w = keep & (gaussian_filter(keep.astype(float), 3) > 0.98); c = a.copy(); q = w.astype(float)
    for s in (2, 5, 12): e = gaussian_filter(q, s) + 1e-6; f = np.stack([gaussian_filter(c[..., i] * q, s) / e for i in range(3)], -1); m = (q < 0.5) & (e > 1e-3); c[m] = f[m]; q[m] = 1
    air = rgb("#b8e8ff"); c = c * 0.78 + air * 0.22; top = 240; c, k = c[top:, :1817], k[top:, :1817]; # the last cabbage has no other half: the picture turns round in the dip before it
    o = Image.fromarray((np.dstack([np.clip(c, 0, 1), k]) * 255).round().astype("uint8")).resize((1861, 522), Image.LANCZOS); o.save(f"{OUT}/far.webp", quality=88, alpha_quality=95, method=6, exact=True); o.resize((930, 261), Image.LANCZOS).save(f"{OUT}/far-s.webp", quality=84, alpha_quality=90, method=6, exact=True)
def hills(n, seed, lo, hi, pal, wid, tall, air, W=2048, H=512, span=64.0):
    """Smooth hills, one behind the other, light on top and cool at the foot."""
    x, y = grid(W, H, 0, span, 0, span * H / W); p = x.shape[1] / span; r = np.random.RandomState(seed); C = np.zeros(x.shape + (3,)); A = np.zeros(x.shape); N = len(wid)
    order = sorted(range(N), key=lambda i: -tall[i])
    for i in order:
        c0 = (i + 0.5 + r.uniform(-0.12, 0.12)) * span / N
        for o in (-span, 0, span):
            X = (x - c0 - o) / wid[i]; top = tall[i] * np.sqrt(np.clip(1 - X * X, 0, 1)) ** 1.15; k = np.clip(0.5 + (top - y) * p / (1 + np.abs(X) * 2.5), 0, 1) * (np.abs(X) < 1); dep = (top - y) / tall[i]; c = ramp(dep * 1.05 + 0.12 * X, *pal[i % len(pal)]); glow = np.clip(1 - dep * 5, 0, 1) ** 2 * 0.10; c = np.clip(c + glow[..., None], 0, 1); C = C * (1 - k[..., None]) + c * k[..., None]; A = np.maximum(A, k)
    C = C * (1 - air) + rgb("#a9e2ff") * air; save(n, C, A, 86, True)
def mid(): hills("mid", 5, 0, 0, [("#a4ea62", "#5fd05c", "#3fba66"), ("#b6ee6a", "#74d85e", "#46bf66")], (9.5, 12, 8.5, 11.5, 10, 9), (6.2, 8.6, 5.4, 7.6, 9.4, 5.8), 0.10)
def near(): hills("near", 8, 0, 0, [("#86e04a", "#45c24a", "#2fa651"), ("#98e654", "#54ca4a", "#34ac50")], (8, 6.5, 9, 7), (3.6, 2.6, 4.2, 3.0), 0.03, 2048, 320, 42.0)
ALL = dict(trim=trim, cap=cap, side=side, soil=soil, lawn=lawn, block=block, crate=crate, shelf=shelf, jar=jar, cloud0=lambda: cloud(0), cloud1=lambda: cloud(1), cloud2=lambda: cloud(2), far=far, mid=mid, near=near)
if __name__ == "__main__":
    for n in WANT or ALL: ALL[n]()
