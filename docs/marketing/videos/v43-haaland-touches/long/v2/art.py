"""v43 long v2: the Tifo paper players and backdrops, as sprites.

The drawings are art/tifo.js (players) and art/scenery.js (backdrops): our own code, flat colour, no outline.
  python3 art.py            -> renders every sprite frame + backdrop into .recordings/v43/long/v2/figs (needs node + playwright)
At build time fig() reads those PNGs, adds the paper grain once per file, scales and caches them.
The sprites are made by our code, but they live in .recordings (big binary files), not in git."""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
FIGS = "/home/user/Tierlist/.recordings/v43/long/v2/figs"
SW, SH, FOOT = 700, 1100, 60                     # sprite canvas; the feet stand FOOT px above its bottom; u = 100 px
# anim -> (seconds rendered, frames per second, loop start, loop end)  (a loop plays from loop start to the end, again and again)
ANIMS = {"idle": (3.0, 12, 0.0), "dejected": (4.0, 9, 0.0), "hips": (3.0, 12, 0.0), "walk": (1.1, 20, 0.0), "run": (0.62, 24, 0.0),
         "celebrate": (1.35, 24, 0.45), "point": (3.4, 15, 0.4), "ready": (1.6, 15, 0.0)}
NEED = {"haaland": ["idle", "dejected", "hips", "walk", "run", "celebrate", "point", "ready"],
        "benzema": ["idle", "walk", "point"], "ronaldo": ["idle", "run", "celebrate"], "messi": ["idle", "walk", "run"],
        "ruud": ["idle", "celebrate"], "muller": ["idle", "point"], "barca": ["idle", "walk"], "barca2": ["idle", "walk"], "keeper": ["idle"]}
BGS = ["stadium_warm", "stadium_cold", "paper"]

def nframes(anim):
    d, f, _ = ANIMS[anim]; return int(round(d * f))
def make():
    os.makedirs(FIGS, exist_ok=True); jobs = []
    for who, anims in NEED.items():
        for a in anims:
            d, f, _ = ANIMS[a]
            for i in range(nframes(a)):
                out = f"{FIGS}/{who}_{a}_{i:03d}.png"
                if not os.path.exists(out): jobs.append(dict(out=out, kind="fig", who=who, anim=a, t=i / f, u=100, w=SW, h=SH, foot=FOOT))
    for b in BGS:
        out = f"{FIGS}/bg_{b}.png"
        if not os.path.exists(out): jobs.append(dict(out=out, kind="bg", name=b, w=1920, h=1080))
    if not jobs: print("all sprites there"); return
    jf = FIGS + "/jobs.json"; json.dump(jobs, open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "art", "render.js"), jf], check=True); os.remove(jf)

# ------------------------------------------------------------------ the paper
_PAPER = {}
def paper_mul(w, h, seed=3, amt=1.0):
    """A multiplier (h, w, 1): fine grain, soft blotches and faint fibres, centred on 1.0."""
    key = (w, h, seed, amt)
    if key not in _PAPER:
        rng = np.random.default_rng(seed)
        g = rng.normal(0, 1, (h, w)).astype(np.float32) * 0.035
        lo = Image.fromarray(((rng.random((h // 24 + 2, w // 24 + 2)) * 255).astype(np.uint8))).resize((w, h), Image.BICUBIC)
        lo = (np.asarray(lo).astype(np.float32) / 255 - 0.5) * 0.07
        fib = np.zeros((h, w), np.float32)
        for _ in range(int(w * h / 9000)):
            x, y = rng.integers(0, w), rng.integers(0, h); L = rng.integers(6, 26); a = rng.uniform(0, math.pi)
            for k in range(L):
                xx, yy = int(x + k * math.cos(a)), int(y + k * math.sin(a))
                if 0 <= xx < w and 0 <= yy < h: fib[yy, xx] += rng.choice([-1, 1]) * 0.05
        m = 1.0 + (g + lo + fib) * amt
        _PAPER[key] = m[..., None]
    return _PAPER[key]
def papered(im, seed=3, amt=1.0):
    a = np.asarray(im.convert("RGBA")).astype(np.float32); m = paper_mul(a.shape[1], a.shape[0], seed, amt)
    a[..., :3] = np.clip(a[..., :3] * m, 0, 255); return Image.fromarray(a.astype(np.uint8), "RGBA")

# ------------------------------------------------------------------ sprites
_RAW = {}
def _raw(who, anim, i):
    k = (who, anim, i)
    if k not in _RAW:
        if len(_RAW) > 900: _RAW.clear()
        _RAW[k] = papered(Image.open(f"{FIGS}/{who}_{anim}_{i:03d}.png"), seed=sum(map(ord, who)) % 97, amt=1.15)
    return _RAW[k]
def frame_index(anim, t):
    d, f, l0 = ANIMS[anim]; n = nframes(anim)
    if t < d: return min(n - 1, int(t * f))
    span = d - l0; tt = l0 + ((t - l0) % span); return min(n - 1, int(tt * f))
_SC = {}
def sprite(who, anim, t, upx, flip=False):
    """The figure at time t (s), scaled so u (a head) = upx pixels. Returns (image, foot_x, foot_y) inside that image."""
    i = frame_index(anim, t); s = upx / 100.0; k = (who, anim, i, round(upx, 1), flip)
    if k not in _SC:
        if len(_SC) > 600: _SC.clear()
        L = _raw(who, anim, i)
        if flip: L = L.transpose(Image.FLIP_LEFT_RIGHT)
        _SC[k] = L.resize((max(1, int(SW * s)), max(1, int(SH * s))), Image.LANCZOS) if abs(s - 1) > 1e-3 else L
    L = _SC[k]; return L, L.width / 2, L.height - FOOT * s
def fig(im, who, anim, t, cx, by, upx, flip=False, alpha=1.0, shadow=True, name=None, reg=None, tint=None):
    """Paste a paper player with his feet at (cx, by). upx = pixels per head unit (a full body is ~8.3 heads)."""
    L, fx, fy = sprite(who, anim, t, upx, flip)
    if tint is not None:
        a = np.asarray(L).astype(np.float32); g = a[..., :3].mean(2, keepdims=True)
        a[..., :3] = a[..., :3] * (1 - tint[1]) + (g * 0.5 + np.array(tint[0], np.float32) * 0.5) * tint[1]; L = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    if alpha < 0.999:
        L = L.copy(); L.putalpha(L.getchannel("A").point(lambda v: int(v * max(0, alpha))))
    if shadow and alpha > 0.05:
        sh = Image.new("RGBA", (int(upx * 5), int(upx * 0.9)), (0, 0, 0, 0)); from PIL import ImageDraw
        ImageDraw.Draw(sh).ellipse([0, 0, sh.width - 1, sh.height - 1], fill=(0, 0, 0, int(90 * alpha)))
        sh = sh.filter(ImageFilter.GaussianBlur(upx * 0.12)); im.alpha_composite(sh, (int(cx - sh.width / 2), int(by - sh.height / 2)))
    x, y = int(cx - fx), int(by - fy); im.alpha_composite(L, (x, y))
    if name and reg:
        bb = L.getbbox()
        if bb: reg("body:" + name, (x + bb[0], y + bb[1], x + bb[2], y + bb[3]))
    return (x, y)
def head_xy(who, anim, t, cx, by, upx, flip=False):
    """Roughly where the head is (for labels): the top of the sprite's bounding box."""
    L, fx, fy = sprite(who, anim, t, upx, flip); bb = L.getbbox() or (0, 0, L.width, L.height)
    return cx - fx + (bb[0] + bb[2]) / 2, by - fy + bb[1]
_BG = {}
def backdrop(name):
    if name not in _BG: _BG[name] = papered(Image.open(f"{FIGS}/bg_{name}.png"), seed=5, amt=0.9)
    return _BG[name].copy()

if __name__ == "__main__":
    make()
    n = len([f for f in os.listdir(FIGS) if f.endswith(".png")]); print(n, "sprites in", FIGS)
