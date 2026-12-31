"""Every other place in the clean look (29 Dec 2026): bright, plain, glossy, a few huge shapes behind. The garden itself is clean.py.
python clean_worlds.py ../../../public/mb/art <place> [layer …]      layers: trim cap side soil lawn far mid near
A place is one entry in PLACES: how its edge, its earth and its lawn look, and three functions that paint what stands behind."""
import sys, os; ROOT = sys.argv[1] if len(sys.argv) > 1 else "."; sys.argv = [sys.argv[0], ROOT] + sys.argv[2:]
import clean as K; from clean import *
from scipy.ndimage import gaussian_filter as gf
pi = np.pi
def shade(c, k): return np.clip(np.asarray(c) * k, 0, 1)
def hexmix(a, b, t): c = rgb(a) * (1 - t) + rgb(b) * t; return "#" + "".join("%02x" % int(round(v * 255)) for v in c)

# ── what stands behind ── a sheet that meets itself at both ends; every shape is an outline d (below 0 is inside) and a colour
class Sheet:
    def __init__(s, W, H, span): s.W, s.H, s.span = W, H, span; s.x, s.y = grid(W, H, 0, span, 0, span * H / W); s.p = s.x.shape[1] / span; s.C = np.zeros(s.x.shape + (3,)); s.A = np.zeros(s.x.shape); s.air = None
    def put(s, cx, r, f, col, h=0.0, soft=1.0, gloss=0.12, alpha=1.0, y=None):
        """f(X, Y) gives the outline round cx, no wider than r; col is a colour or a function of (X, Y, d). h: how round it is."""
        for o in (-s.span, 0, s.span):
            a, b = int((cx + o - r) * s.p), int((cx + o + r) * s.p) + 1
            if b <= 0 or a >= s.x.shape[1]: continue
            q = slice(max(0, a), min(s.x.shape[1], b)); y0, y1 = (0, s.x.shape[0]) if y is None else (max(0, int((s.x.shape[0] / s.p - y[1]) * s.p)), min(s.x.shape[0], int((s.x.shape[0] / s.p - y[0]) * s.p) + 1))
            if y1 <= y0: continue
            v = slice(y0, y1); X, Y = s.x[v, q] - cx - o, s.y[v, q]; d = f(X, Y); k = np.clip(0.5 - d * s.p / soft, 0, 1) * alpha
            if k.max() <= 0: continue
            c = col(X, Y, d) if callable(col) else np.broadcast_to(rgb(col), X.shape + (3,))
            if h: c = lit(dome(d, h, h * 0.75), s.p, c, gloss, None, h * 0.03)
            if s.air: c = c * (1 - s.air[1]) + rgb(s.air[0]) * s.air[1]
            s.C[v, q] = s.C[v, q] * (1 - k[..., None]) + c * k[..., None]; s.A[v, q] = s.A[v, q] + k * (1 - s.A[v, q])
    def fill(s, col): s.C[:] = col(s.x, s.y) if callable(col) else rgb(col); s.A[:] = 1
    def glow(s, cx, cy, r, c, k=0.5):
        for o in (-s.span, 0, s.span): g = np.exp(-((s.x - cx - o) ** 2 + (s.y - cy) ** 2) / (r * r)) * k * s.A; s.C = s.C + (1 - s.C) * rgb(c) * g[..., None]
    def save(s, n, solid=False, q=86):
        c = s.C / np.maximum(s.A, 1e-4)[..., None] if not solid else s.C; t = s.y.max(); a = s.A * (1 - step(t - 7, t - 0.3, s.y)) if n == "mid" and s.span == 48 else s.A  # indoors, what reaches the roof melts into the dark
        K.save(n, np.clip(c, 0, 1), None if solid else a, q, True)
def circle(cx, cy, r): return lambda X, Y: np.hypot(X - cx, Y - cy) - r
def ell(cx, cy, a, b): return lambda X, Y: (np.hypot((X - cx) / a, (Y - cy) / b) - 1) * min(a, b)
def rbox(cx, cy, w, h, r=0.1): return lambda X, Y: box(X, Y, cx, cy, w, h, r)
def seg(ax, ay, bx, by, r0, r1=None):
    r1 = r0 if r1 is None else r1
    def f(X, Y): L = (bx - ax) ** 2 + (by - ay) ** 2 + 1e-9; t = np.clip(((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / L, 0, 1); return np.hypot(X - ax - t * (bx - ax), Y - ay - t * (by - ay)) - (r0 + (r1 - r0) * t)
    return f
def curve(P, r0, r1=None): F = [seg(*P[i], *P[i + 1], r0 + ((r1 if r1 is not None else r0) - r0) * i / (len(P) - 1), r0 + ((r1 if r1 is not None else r0) - r0) * (i + 1) / (len(P) - 1)) for i in range(len(P) - 1)]; return lambda X, Y: np.min([f(X, Y) for f in F], 0)
def smin(k, *F):
    def f(X, Y):
        o = F[0](X, Y)
        for g in F[1:]: b = g(X, Y); h = np.maximum(k - np.abs(o - b), 0) / k; o = np.minimum(o, b) - h * h * k * 0.25
        return o
    return f
def minus(a, b): return lambda X, Y: np.maximum(a(X, Y), -b(X, Y))
def both(a, b): return lambda X, Y: np.maximum(a(X, Y), b(X, Y))
def flank(w, top, base=0.0, p=1.0, flat=0.0):
    """A hill or a volcano: half width w at the foot, narrowing to `flat` at the top."""
    def f(X, Y): t = np.clip((Y - base) / (top - base), 0, 1); e = flat + (w - flat) * (1 - t ** p); sl = (w - flat) / (top - base); return np.maximum((np.abs(X) - e) / np.sqrt(1 + sl * sl), Y - top)
    return f
def tall(lo, hi, *c): return lambda X, Y, d: ramp((Y - lo) / (hi - lo), *c)
def rows(c1, c2, n, k=0.0): return lambda X, Y, d: ramp(step(-0.12, 0.12, np.sin((Y + k * X) * n)), c1, c2)
def hill(s, cx, w, h, *c, base=0.0, power=1.15):
    """A big smooth dome, light on top and cool at the foot."""
    s.put(cx, w * 1.02, lambda X, Y: (Y - base - h * np.sqrt(np.clip(1 - (X / w) ** 2, 0, 1)) ** power) / (1 + 1.6 * np.abs(X / w) ** 3 * h / w), lambda X, Y, d: np.clip(ramp((Y - base) / h + 0.10 * -X / w, *c) + (np.clip(1 + d / (h * 0.2), 0, 1) ** 2 * 0.09)[..., None], 0, 1))
def range_(s, seed, n, wid, tall_, *c, jit=0.15):
    r = np.random.RandomState(seed); L = [((i + 0.5 + r.uniform(-jit, jit)) * s.span / n, wid * r.uniform(0.85, 1.15), tall_ * r.uniform(0.7, 1.12)) for i in range(n)]
    for x, w, h in sorted(L, key=lambda q: -q[2]): hill(s, x, w, h, *c)
def peak(s, cx, w, h, lo, hi, cap=None, lean=0.0, base=0.0, snow=0.3):
    """A mountain with one lit and one shaded side, rounded, and snow (or fire) on top."""
    def f(X, Y): t = np.clip((Y - base) / h, 0, 1); e = w * (1 - t) ** 0.86; return np.maximum((np.abs(X) - e) / np.sqrt(1 + (w / h) ** 2) - 0.0, Y - base - h)
    def c(X, Y, d):
        t = (Y - base) / h; ridge = lean * w * t + 0.05 * w * np.sin(t * 9 + cx); lit_ = step(0.06 * w, -0.06 * w, X - ridge); c = ramp(t, *lo) * (1 - lit_)[..., None] + ramp(t, *hi) * lit_[..., None]
        if cap: e = 1 - snow + 0.045 * np.cos(X / w * 24 + cx); m = step(-0.012, 0.012, t - e); c = c * (1 - m)[..., None] + (rgb(cap[0]) * lit_[..., None] + rgb(cap[1]) * (1 - lit_)[..., None]) * m[..., None]
        return c
    s.put(cx, w, f, c, 0.5, gloss=0.0)
def pine(s, x, y, k, c=("#1f7f6a", "#3fbb86"), snow="#f4fbff"):
    s.put(x, k, rbox(0, y + 0.15 * k, 0.09 * k, 0.2 * k, 0.03), "#8a5530", 0.1 * k)
    for j, (w, a, b) in enumerate(((0.62, 0.28, 1.0), (0.5, 0.75, 1.42), (0.36, 1.2, 1.85))):
        t = lambda X, Y, w=w, a=a, b=b: np.maximum((np.abs(X) - w * k * (1 - np.clip((Y - y - a * k) / ((b - a) * k), 0, 1)) ** 0.8) * 0.8, np.hypot(np.minimum(Y - y - a * k + 0.05 * k * np.cos(X / k * 16), 0), 0) * 1.0 + np.where((Y < y + a * k - 0.09 * k) | (Y > y + b * k), 1, 0)); s.put(x, k, t, tall(y + a * k, y + b * k, *c), 0.2 * k)
        if snow: s.put(x, k, lambda X, Y, t=t, a=a, b=b: np.maximum(t(X, Y), y + (a + (b - a) * 0.55) * k + 0.04 * k * np.cos(X / k * 22) - Y), snow, 0.12 * k)
def palm(s, x, y, k, trunk=("#a8672c", "#e0a257"), c=("#1f9a4a", "#6fdc4c"), lean=0.25):
    P = [(lean * k * (i / 6) ** 1.6, y + 1.7 * k * i / 6) for i in range(7)]; s.put(x, 1.6 * k, curve(P, 0.13 * k, 0.085 * k), lambda X, Y, d: ramp(step(-0.3, 0.3, np.sin(Y / k * 26)), *trunk), 0.12 * k); tx, ty = P[-1]
    for a, l in ((200, 0.95), (-20, 0.95), (165, 1.0), (15, 1.0), (130, 0.85), (50, 0.85), (92, 0.6)):
        a = a * pi / 180; Q = [(tx + math_c(a) * l * k * t, ty + (math_s(a) * l * t - 0.62 * t * t * l) * k) for t in np.linspace(0, 1, 7)]; f = np.array([0.05, 0.13, 0.17, 0.17, 0.14, 0.08, 0.015]) * k; F = [seg(*Q[i], *Q[i + 1], f[i], f[i + 1]) for i in range(6)]; s.put(x, 1.7 * k, lambda X, Y, F=F: np.min([g(X, Y) for g in F], 0), tall(ty - 0.6 * k, ty + 0.5 * k, *c), 0.14 * k)
    for dx, dy in ((-0.1, -0.06), (0.1, -0.09), (0.0, -0.15)): s.put(x, 1.6 * k, circle(tx + dx * k, ty + dy * k, 0.1 * k), "#8a4a1c", 0.1 * k)
def math_c(a): return float(np.cos(a))
def math_s(a): return float(np.sin(a))
def gear(s, x, y, r, c, teeth=10, hole=True, turn=0.0):
    f = lambda X, Y: np.hypot(X, Y - y) - r * (0.9 + 0.12 * step(-0.35, 0.35, np.cos(np.arctan2(Y - y, X) * teeth + turn))); s.put(x, r * 1.2, f, c, r * 0.12); s.put(x, r, circle(0, y, r * 0.66), hexmix(c, "#000000", 0.18), 0); s.put(x, r, circle(0, y, r * 0.6), c, r * 0.1)
    for i in range(4): a = i * pi / 2 + turn; s.put(x, r, seg(0, y, math_c(a) * r * 0.62, y + math_s(a) * r * 0.62, r * 0.1), hexmix(c, "#ffffff", 0.18), r * 0.08)
    s.put(x, r, circle(0, y, r * 0.2), hexmix(c, "#ffffff", 0.3), r * 0.12)
def turret(s, x, y, w, h, wall, roof, light="#ffd86a", kind="cone"):
    s.put(x, w * 2, rbox(0, y + h / 2, w, h / 2, 0.06), lambda X, Y, d: shade(ramp((Y - y) / h, *wall), 1.0), w * 0.8); s.put(x, w * 2, rbox(0, y + h, w * 1.18, w * 0.18, 0.05), wall[-1], w * 0.2)
    if kind == "cone": s.put(x, w * 2, lambda X, Y: np.maximum((np.abs(X) - w * 1.3 * np.clip(1 - (Y - y - h) / (w * 2.6), -0.1, 1)) * 0.85, y + h - Y), tall(y + h, y + h + w * 2.6, *roof), w * 0.6)
    elif kind == "onion": s.put(x, w * 2, smin(w * 0.4, circle(0, y + h + w * 0.85, w * 1.12), seg(0, y + h + w * 1.6, 0, y + h + w * 2.6, w * 0.35, 0.02)), tall(y + h, y + h + w * 2.4, *roof), w * 0.8)
    else:
        for i in (-1, 0, 1): s.put(x, w * 2, rbox(i * w * 0.85, y + h + w * 0.4, w * 0.27, w * 0.32, 0.04), wall[-1], w * 0.15)
    if light: s.put(x, w * 2, smin(0.02, rbox(0, y + h * 0.62, w * 0.24, w * 0.3, 0.02), circle(0, y + h * 0.62 + w * 0.3, w * 0.24)), light, 0); s.glow(x, y + h * 0.62, w * 1.2, light, 0.25)
def crystal(s, x, y, k, c, n=5, seed=1):
    r = np.random.RandomState(seed); L = []
    for i in range(n): u = (i - (n - 1) / 2) / max(1, (n - 1) / 2); L.append((u, (1.25 - 0.62 * abs(u)) * k * r.uniform(0.85, 1.1)))
    for u, h in sorted(L, key=lambda q: q[1], reverse=True):
        a = u * 0.75; ca, sa = math_c(a), math_s(a); w = 0.2 * k * (1 - 0.25 * abs(u)); bx = u * 0.38 * k
        def f(X, Y, bx=bx, ca=ca, sa=sa, h=h, w=w): U = (X - bx) * ca - (Y - y) * sa; V = (X - bx) * sa + (Y - y) * ca; e = w * np.clip((h - V) / (w * 1.6), 0, 1); return np.maximum(np.maximum(np.abs(U) - np.minimum(w, e), V - h + 0.03), -V - 0.2 * k)
        def col(X, Y, d, bx=bx, ca=ca, sa=sa, h=h, w=w): U = ((X - bx) * ca - (Y - y) * sa) / w; V = ((X - bx) * sa + (Y - y) * ca) / h; t = np.where(U < -0.28, 0.85, np.where(U < 0.42, 0.55, 0.2)); return ramp(np.clip(t + 0.22 * V - 0.1, 0, 1), *c)
        s.put(x, 2 * k, f, col, 0)
def arch(s, x, y, w, h, frame, glass, bars=True):
    def shape(q): return smin(0.01, rbox(0, y + h / 2, w - q, h / 2 - q, 0.03), circle(0, y + h, w - q))
    s.put(x, w * 1.6, shape(-0.22 * 1), frame, 0.2); s.put(x, w * 1.6, shape(0.12), glass if callable(glass) else tall(y, y + h + w, *glass), 0)
    if bars: s.put(x, w * 1.6, both(lambda X, Y: np.minimum(np.abs(X) - 0.07, np.abs(Y - y - h * 0.75) - 0.07), shape(0.05)), frame, 0.06)
def drape(s, y, n, sag, c1, c2, r=0.16):
    """A string of round lights."""
    w = s.span / n; Q = []
    for i in range(n):
        for j in range(9): u = j / 9; Q.append(((i + u) * w, y - sag * 4 * u * (1 - u), (i * 9 + j)))
    for i in range(n): s.put((i + 0.5) * w, w, lambda X, Y: np.abs(Y - y + sag * (1 - (X / (w / 2)) ** 2)) - 0.03 + np.where(np.abs(X) > w / 2, 9, 0), "#3a2a5a", 0)
    for x, yy, k in Q: s.glow(x, yy - 0.15, r * 3.4, [c1, c2][k % 2], 0.4); s.put(x, r * 2, circle(0, yy - 0.15, r), [c1, c2][k % 2], r)
def stalact(s, n, seed, lo, hi, *c, top=None):
    r = np.random.RandomState(seed); T = s.y.max() if top is None else top
    for i in range(n): x, L, w = (i + r.uniform(0.1, 0.9)) * s.span / n, r.uniform(lo, hi), r.uniform(0.5, 1.0); w = w * (0.5 + L / hi) * 0.8; s.put(x, w * 1.6, lambda X, Y: (np.abs(X) - w * np.clip((Y - T + L) / L, 0, 1) ** 0.75) * 0.9 + np.where(Y < T - L, 9, 0), tall(T - L, T, *c), w * 0.6)
def pillar(s, x, w, y0, y1, *c, ring=None, bow=0.12):
    s.put(x, w * 2, lambda X, Y: (np.abs(X) - w * (1 + bow * 4 * ((Y - (y0 + y1) / 2) / (y1 - y0)) ** 2)) + np.where((Y < y0) | (Y > y1), 9, 0), tall(y0, y1, *c), w * 0.7)
    if ring:
        for yy in ring[1]: s.put(x, w * 2, rbox(0, yy, w * 1.18, w * 0.22, w * 0.1), ring[0], w * 0.2)

# ── the ground ── edge: how the top hangs over the front
def edge_turf(x, y, ppu, wrap, P, cut=None):
    r = np.random.RandomState(P.get("seed", 4)); lo, hi = P.get("w", (0.62, 0.98)); w = r.uniform(lo, hi, int(16 / ((lo + hi) / 2))); w *= 16 / w.sum(); e = np.cumsum(w) - w; dep, var = P.get("deep", (0.72, 0.08)); at = []
    for i, (c, k) in enumerate(zip(e, w)):
        for o in (-16, 0, 16): at.append((c + k / 2 + o, k / 2 * 1.03, dep + var * np.sin(c * 5 + i * P.get("wild", 0))))
    old = K.GRASS; K.GRASS = P["c"]; out = turf(x, y, at, ppu, wrap, cut); K.GRASS = old; return out
def trim(P):
    x, y = grid(2048, 230, 0, 16, -1.25, 0.55); ppu = x.shape[1] / 16
    if P["edge"] == "turf":
        c, a = edge_turf(x, y, ppu, "x", P); c, a = under(c, a, ppu, "x", P["dark"])
        if P.get("blades"): C, A = blades(x, y, 3, ppu, 16); g = C.mean(-1); C = ramp((g - 0.3) / 0.4, *P["blades"]); c, a = over(c, a, C, A)
        if P.get("dots"): c = dots(x, y, c, a, ppu, P["dots"])
    else: c, a = blocks(x, y, ppu, P, "x"); c, a = under(c, a, ppu, "x", P["dark"])
    K.save("trim", c, a)
def dots(x, y, c, a, ppu, cols, n=70, r=0.05):
    q = np.random.RandomState(9)
    for i in range(n):
        cx, cy, k = q.uniform(0, 16), q.uniform(-0.6, -0.04), cols[i % len(cols)]; t = q.uniform(0, pi)
        for o in (-16, 0, 16):
            if cx + o < x[0, 0] - 0.3 or cx + o > x[0, -1] + 0.3: continue
            i0 = np.searchsorted(x[0], cx + o - 0.2); i1 = np.searchsorted(x[0], cx + o + 0.2)
            if i1 <= i0: continue
            s = slice(i0, i1); X, Y = x[:, s] - cx - o, y[:, s] - cy; u, v = X * np.cos(t) + Y * np.sin(t), -X * np.sin(t) + Y * np.cos(t); d = np.hypot(np.maximum(np.abs(u) - r * 1.1, 0), v) - r * 0.75; m = (np.clip(0.5 - d * ppu, 0, 1) * (a[:, s] > 0.95))[..., None]; c[:, s] = c[:, s] * (1 - m) + lit(dome(d, 0.04, 0.03), ppu, np.broadcast_to(rgb(k), X.shape + (3,)), 0.2) * m
    return c
def blocks(x, y, ppu, P, wrap, lo=None):
    """A row of rounded slabs along the top: stones, planks or metal plates."""
    r = np.random.RandomState(P.get("seed", 3)); L = P.get("len", (1.0, 1.0)); D = P.get("deep", 0.5); w = r.uniform(L[0], L[1], int(round(16 / ((L[0] + L[1]) / 2)))); w *= 16 / w.sum(); e = np.cumsum(w) - w; c = np.zeros(x.shape + (3,)); H = np.zeros(x.shape); A = np.zeros(x.shape); rad = P.get("round", 0.12); top = P.get("top", 0.03)
    items = [(q + o + k / 2, k / 2 - 0.012, P["c"][i % len(P["c"])], D * (1 + P.get("rough", 0) * r.uniform(-1, 1)), i) for i, (q, k) in enumerate(zip(e, w)) for o in (-16, 0, 16)] if lo is None else [(lo + 0.5, 0.5, P["c"][0], D, 0)]
    for cx, hw, col, dp, i in items:
        if cx + hw < x[0, 0] or cx - hw > x[0, -1]: continue
        d = box(x, y, cx, top - dp / 2, hw, dp / 2, rad); m = inside(d, ppu); t = np.clip((y - top + dp) / dp, 0, 1); q = ramp(t, hexmix(col, "#000000", 0.14), col, hexmix(col, "#ffffff", 0.18)); hh = dome(d, min(rad * 1.3, 0.16), 0.1)
        if P.get("rivet"):
            for s in (-1, 1): e_ = np.hypot(x - cx - s * (hw - 0.14), y - top + dp / 2) - 0.055; q = np.where((e_ < 0)[..., None], rgb(P["rivet"]), q); hh = hh + dome(e_, 0.05, 0.04)
        c = c * (1 - m[..., None]) + q * m[..., None]; H = np.where(d < 0, hh, H); A = np.maximum(A, m)
    return lit(H, ppu, c, P.get("gloss", 0.18), wrap, 0.008), A
def cap(P):
    x, y = grid(230, 230, -0.75, 1.05, -1.25, 0.55); ppu = x.shape[1] / 1.8
    if P["edge"] == "turf":
        q = np.hypot(np.maximum(0.12 - x, 0), np.maximum(y + 0.24, 0)) - 0.24; nose = np.where(x < 0.12, np.where(y > -0.24, q, 0.12 - x - 0.24), y); foot = np.hypot(x - 0.18, np.minimum(y + 0.42, 0)) - 0.3; d = np.where(y < -0.42, foot, np.where(x < 0.18, np.maximum(nose, -9), np.maximum(y, np.where(y < -0.2, x - 0.48, -9)))); t = step(-0.85, 0.02, y); lid = step(-0.34, -0.1, y); H = dome(np.minimum(d, 0), 0.3, 0.16); H = H * (1 - lid * step(0.0, 0.3, x)) + 0.15 * lid * step(0.0, 0.3, x); H = H * 0.8 + dome(np.maximum(y, d), 0.13, 0.12); c = lit(H, ppu, ramp(t, *P["c"]), 0.16, None, 0.016); a = inside(d, ppu); a = a * np.where(y > -0.2, 1 - step(0.35, 0.8, x), 1); a[x > 0.8] = 0
    else:
        D = P.get("deep", 0.5) * 1.08; top = P.get("top", 0.03) + 0.012; d = box(x, y, 0.32, top - D / 2, 0.44, D / 2, P.get("round", 0.12) * 1.15); col = P["c"][0]; t = np.clip((y - top + D) / D, 0, 1); q = ramp(t, hexmix(col, "#000000", 0.14), col, hexmix(col, "#ffffff", 0.18)); hh = dome(d, min(P.get("round", 0.12) * 1.3, 0.16), 0.1)
        if P.get("rivet"):
            for cx in (0.04, 0.6): e = np.hypot(x - cx, y - top + D / 2) - 0.055; q = np.where((e < 0)[..., None], rgb(P["rivet"]), q); hh = hh + dome(e, 0.05, 0.04)
        c = lit(hh, ppu, q, P.get("gloss", 0.18), None, 0.008); a = inside(d, ppu)
    c, o = under(c, a, ppu, None, P["dark"]); o = np.where((a < 0.02) & ((x < 0.02) | (x > 0.6)), 0, o); K.save("cap", c, o)
def side(P): x, y = grid(160, 640, 0, 1, 0, 4); u = x - 0.5; a = np.where(u < 0, 0, 0.6 * (1 - step(0, 0.34, u)) ** 1.3); K.save("side", np.broadcast_to(np.array(P["dark"]) * 1.15, x.shape + (3,)).copy(), a)
def lawn(P): x, y = grid(512, 512, 0, 8, 0, 8); t = 0.5 + 0.2 * np.sin(2 * pi * x / 4); K.save("lawn", ramp(t, *P["lawn"]), q=88)
def cells(x, y, n, seed, jit=0.7):
    """Rounded stones that repeat every 8 tiles: how far from the gap, and which stone."""
    r = np.random.RandomState(seed); P = [((i + 0.5 + r.uniform(-jit, jit) / 2 + (0.5 if j % 2 else 0)) * 8 / n, (j + 0.5 + r.uniform(-jit, jit) / 2) * 8 / n) for i in range(n) for j in range(n)]; d1 = np.full(x.shape, 99.0); d2 = d1.copy(); who = np.zeros(x.shape, int)
    for k, (a, b) in enumerate(P):
        dx = np.abs(x - a % 8); dx = np.minimum(dx, 8 - dx); dy = np.abs(y - b % 8); dy = np.minimum(dy, 8 - dy); d = np.hypot(dx, dy); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); who = np.where(m, k, who); d1 = np.where(m, d, d1)
    return (d2 - d1) / 2, who
def soil(P):
    x, y = grid(1024, 1024, 0, 8, 0, 8); ppu = x.shape[1] / 8; tau = 2 * pi; k, c = P["soil"][0], P["soil"][1:]
    if k == "waves":
        wave = 0.135 * np.sin(tau * x * 5 / 8 + 0.4) + 0.035 * np.sin(tau * x * 3 / 8 + 1); v = (y - wave) % 1; b = step(0, 0.05, v) * (1 - step(0.5, 0.55, v)); o = lit(b * 0.022, ppu, ramp(b, *c), 0, True, 0.03) * (1 + 0.05 * step(0.35, 0.52, v) * b)[..., None]
    elif k == "stones":
        d, w = cells(x, y, 6, 7, 0.5); h = dome(-(d - 0.05), 0.2, 0.12); m = step(0.02, 0.07, d); t = 0.3 + 0.4 * ((w * 37) % 10) / 10; o = ramp(t, *c[1:]); o = lit(h, ppu, o, 0.07, True, 0.02); o = rgb(c[0]) * (1 - m[..., None]) + o * m[..., None]
    elif k in ("bricks", "plates"):
        W, Hh = (1.6, 0.5) if k == "bricks" else (2, 1); j = np.floor(y / Hh); X = (x + (j % 2) * W / 2) % W; i = np.floor(((x + (j % 2) * W / 2) % 8) / W); d = box(X, y % Hh, W / 2, Hh / 2, W / 2 - 0.025, Hh / 2 - 0.025, 0.07 if k == "bricks" else 0.1); m = inside(d, ppu); t = ((i * 5 + j * 3) % 7) / 7; h = dome(d, 0.07, 0.05); o = ramp(t, *c[1:])
        if k == "plates":
            for a, b in ((0.16, 0.16), (1.84, 0.16), (0.16, 0.84), (1.84, 0.84)): e = np.hypot(X - a, y % 1 - b) - 0.055; h = h + dome(e, 0.05, 0.04); o = np.where((e < 0)[..., None], np.clip(o * 1.25, 0, 1), o)
        o = lit(h, ppu, o, 0.08, True, 0.008); o = rgb(c[0]) * (1 - m[..., None]) + o * m[..., None]
    elif k == "cake":
        v = (y + 0.03 * np.sin(tau * x * 6 / 8)) % 2; cream = step(0.86, 0.9, v) * (1 - step(1.1, 1.14, v)); jam = step(1.88, 1.92, v) + (1 - step(0.06, 0.1, v)); r = np.random.RandomState(3); o = ramp(np.clip(0.5 + 0.5 * np.sin(tau * y / 2 + 1), 0, 1), c[0], c[1]); h = cream * 0.05 + np.clip(jam, 0, 1) * 0.04
        for i in range(150): a, b, q = r.uniform(0, 8), r.uniform(0, 8), r.uniform(0.03, 0.07); dx = np.abs(x - a); dx = np.minimum(dx, 8 - dx); dy = np.abs(y - b); dy = np.minimum(dy, 8 - dy); e = np.hypot(dx, dy * 1.4) - q; m = (inside(e, ppu) * (1 - cream) * (1 - np.clip(jam, 0, 1)))[..., None]; o = o * (1 - m * 0.12); h = h - m[..., 0] * 0.015
        o = o * (1 - cream[..., None]) + rgb(c[2]) * cream[..., None]; j = np.clip(jam, 0, 1)[..., None]; o = o * (1 - j) + rgb(c[3]) * j; o = lit(h, ppu, o, 0.08, True, 0.02)
    elif k == "scales":
        o = np.broadcast_to(rgb(c[0]), x.shape + (3,)).copy(); h = np.zeros(x.shape)
        for j in range(17, -2, -1):
            X = (x + (j % 2) * 0.5) % 1 - 0.5; Y = y - j * 0.5; d = np.maximum(np.hypot(X, Y) - 0.53, Y - 0.6); m = inside(d, ppu)[..., None]; t = np.clip(-Y / 0.5 * 0.5 + 0.5, 0, 1); q = ramp(1 - t, *c[1:]); o = o * (1 - m) + q * m; h = np.where(d < 0, dome(d, 0.3, 0.13), h)
        o = lit(h, ppu, o, 0.1, True, 0.01)
    elif k == "ice":
        u = (x + y * 0.5) % 4; o = ramp(0.5 + 0.35 * np.sin(tau * y / 8) + 0.15 * np.sin(tau * x / 4), *c[:-1]); g = np.zeros(x.shape)
        for a, w in ((0.6, 0.16), (1.1, 0.06), (2.7, 0.22)): g = np.maximum(g, step(w, w * 0.6, np.abs(u - a)) * step(0.15, 0.5, np.sin(tau * y / 4 + a * 2) * 0.5 + 0.5))
        d, w = cells(x, y, 5, 3); o = o * (1 - 0.0) + 0; o = o * (1 - 0.3 * g[..., None]) + rgb(c[-1]) * 0.3 * g[..., None]; o = lit(step(0.0, 0.05, d) * 0.03, ppu, o, 0.0, True, 0.01)
    K.save("soil", np.clip(o, 0, 1), q=88)

exec(open(os.path.join(K.HERE, "clean_places.py")).read())
if __name__ == "__main__":
    n = sys.argv[2]; P = PLACES[n]; K.OUT = f"{ROOT}/{n}"; os.makedirs(K.OUT, exist_ok=True)
    for l in sys.argv[3:] or ["trim", "cap", "side", "soil", "lawn", "far", "mid", "near"]: (globals()[l] if l in ("trim", "cap", "side", "soil", "lawn") else P[l])(*([P] if l in ("trim", "cap", "side", "soil", "lawn") else []))
