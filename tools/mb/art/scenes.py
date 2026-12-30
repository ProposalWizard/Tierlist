"""The 64 places (30 Dec 2026): one for every level, so no two levels stand in front of the same picture.
python scenes.py <out folder> <place>[:layer,…] [more places]   KIB_FAST=1 for a rough look in seconds. Needs `bpy` (see README).
A place is three strips, far, mid and near, each a real little set, lit by the place's own sun; then `air` lays its haze over it.
Nothing here is copied from another game: our own places, our own shapes."""
import os, sys, time, numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K; from kit import *; from pieces import *; import pieces as Q
from PIL import Image; from scipy.ndimage import gaussian_filter
FAST = bool(os.environ.get("KIB_FAST")); P = {}
# layer: how many tiles wide and tall, and how many pixels
OUT_ = dict(far=(94, 34, 2048), mid=(64, 18, 2048), near=(42, 7.5, 2048)); IN_ = dict(far=(64, 32, 2048), mid=(48, 26, 1536), near=(34, 12, 1536))
def place(name, room=False, sun=(-0.5, -0.8, 0.9), power=3.0, warm="#fff0d8", sky="#c8dcf4", fill=0.8, soft=0.2, air=("#c8dcf0", 0.5, 0.28, 0.08), low=None, sat=1.0, lit=(), size=None):
    """air: the colour of the distance and how much of it lies on far, mid and near. low: a mist that lies on the ground (colour, tiles high, how thick). lit: lamps for each layer."""
    def wrap(f): P[name] = dict(f=f, room=room, sun=sun, power=power, warm=warm, sky=sky, fill=fill, soft=soft, air=air, low=low, sat=sat, lit=lit, size=size or {}); return f
    return wrap
def lamp(x, y, z, c, w, r=0.6):
    l = bpy.data.lights.new("l", "POINT"); l.color = tuple(rgb(c)); l.energy = w; l.shadow_soft_size = r
    for k in (-1, 0, 1): o = bpy.data.objects.new("l", l); o.location = (x + k * Q.SPAN[0], y, z); bpy.context.collection.objects.link(o)
GLOWS = []
def glow(x, z, r, c, k=0.6): GLOWS.append((x, z, r, c, k))
def bleed(im):
    """What cannot be seen takes the colour next to it, so no dark fringe."""
    k = im[..., 3]; p = im[..., :3].copy(); w = np.where(k > 0.03, 1.0, 0.0)
    for s in (2, 8, 30): b = gaussian_filter(w, s, mode=("nearest", "wrap")) + 1e-6; g = np.stack([gaussian_filter(p[..., i] * w, s, mode=("nearest", "wrap")) / b for i in range(3)], -1); m = (w < 0.5) & (b > 1e-3); p[m] = g[m]; w[m] = 1
    return np.dstack([np.clip(p, 0, 1), k])
def s8(h): h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def render(out, name, layer):
    """Several of these can work through one list side by side: each layer is claimed by the first to come to it. Empty the folder to draw again."""
    os.makedirs(f"{out}/{name}", exist_ok=True)
    if os.path.exists(f"{out}/{name}/{layer}.webp"): return
    try: os.close(os.open(f"{out}/{name}/{layer}.busy", os.O_CREAT | os.O_EXCL))
    except FileExistsError: return
    p = P[name]; W, H, px = p["size"].get(layer) or (IN_ if p["room"] else OUT_)[layer]; Q.SPAN[0] = float(W); GLOWS.clear(); t0 = time.time()
    K.stage(p["sun"], p["power"], p["sky"], p["fill"], p["warm"], p["soft"]); sc = bpy.context.scene; sc.cycles.max_bounces = 3; sc.cycles.diffuse_bounces = 2; sc.render.threads_mode = "FIXED"; sc.render.threads = int(os.environ.get("KIB_THREADS", "1"))
    p["f"](layer); K.build(W); t1 = time.time(); q = px // 4 if FAST else px; tmp = f"/tmp/kib_{name}_{layer}.png"; K.shoot(tmp, 0, W, 0, H, q, 10 if FAST else 20, 0.07)
    im = np.asarray(Image.open(tmp).convert("RGBA")).astype(float) / 255; os.remove(tmp); h, w = im.shape[:2]; z = (1 - (np.arange(h) + 0.5) / h)[:, None] * H * np.ones((1, w)); x = ((np.arange(w) + 0.5) / w)[None] * W * np.ones((h, 1)); c = im[..., :3]
    g = c.mean(-1, keepdims=True); c = g + (c - g) * p["sat"]; k = p["air"][{"far": 1, "mid": 2, "near": 3}[layer]]; c = c * (1 - k) + s8(p["air"][0]) * k
    a = im[..., 3]; solid_ = p["room"] and layer == "far"; W_ = {"far": 1, "mid": 0.8, "near": 0.45}[layer]
    def over(c, a, col, e, lit):
        """Mist and lamplight lie on things, and also on the empty air beside them."""
        on = c + ((1 - c) if lit else 1) * col * e[..., None] - (0 if lit else c * e[..., None]); q = a + (1 - a) * e; return np.where(q[..., None] > 1e-4, (on * a[..., None] + col * ((1 - a) * e)[..., None]) / np.maximum(q, 1e-4)[..., None], c), q
    if p["low"]: c, a = over(c, a, s8(p["low"][0]), p["low"][2] * np.exp(-np.maximum(z, 0) / p["low"][1]) * W_ * np.clip((H - z) / (0.35 * H), 0, 1), False)
    for gx, gz, r, gc, gk in GLOWS:
        i0 = int(np.clip((1 - (gz + 3 * r) / H) * h, 0, h)); i1 = int(np.clip((1 - (gz - 3 * r) / H) * h, 0, h))
        if i1 <= i0: continue
        dx = (x[i0:i1] - gx + W / 2) % W - W / 2; e = gk * np.exp(-(dx ** 2 + (z[i0:i1] - gz) ** 2) / (r * r)); e = np.clip(e - 0.004, 0, 1) * (1 if solid_ else np.clip((H - z[i0:i1]) / 2.0, 0, 1)); c[i0:i1], a[i0:i1] = over(c[i0:i1], a[i0:i1], s8(gc), e, True)
    if p["room"] and layer == "mid": a = a * (1 - np.clip((z - (H - 7)) / 6.5, 0, 1) ** 2 * (3 - 2 * np.clip((z - (H - 7)) / 6.5, 0, 1)))
    solid = p["room"] and layer == "far"; r = np.clip(c, 0, 1) if solid else bleed(np.dstack([np.clip(c, 0, 1), a])); o = Image.fromarray((r * 255).round().astype("uint8")); os.makedirs(f"{out}/{name}", exist_ok=True); o.save(f"{out}/{name}/{layer}.webp", quality=84, alpha_quality=92, method=6, exact=True); o.resize((o.width // 2, o.height // 2), Image.LANCZOS).save(f"{out}/{name}/{layer}-s.webp", quality=80, alpha_quality=90, method=6, exact=True)
    os.remove(f"{out}/{name}/{layer}.busy"); print(f"{name} {layer} made {t1 - t0:.0f}s drawn {time.time() - t1:.0f}s", flush=True)
HERE = os.path.dirname(os.path.abspath(__file__))
for n in range(1, 9):
    f = f"{HERE}/world{n}.py"
    if os.path.exists(f): exec(compile(open(f).read(), f, "exec"))
if __name__ == "__main__":
    for a in sys.argv[2:]:
        n, _, l = a.partition(":")
        for q in (l.split(",") if l else ("far", "mid", "near")): render(sys.argv[1], n, q)
