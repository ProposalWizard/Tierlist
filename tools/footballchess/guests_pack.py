"""python guests_pack.py OUT public/footballchess/who name...   the baked pictures of guests.py made small: NAME.webp (him with his light on), NAME-b.webp (slope, eyelids), NAME-card.webp (his portrait; the twins share one)"""
import sys, os, numpy as np
from PIL import Image
OUT, TO = sys.argv[1:3]; os.makedirs(TO, exist_ok=True); sys.argv = [sys.argv[0], OUT, TO]; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "men_pack.py")).read().split("for n in sys.argv")[0].replace('os.makedirs(f"{TO}/men", exist_ok=True)', "pass"))
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 0, 1) ** (1 / 2.4) - .055)
def save(a, f, size, q): im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im = im if im.size[0] == size else im.resize((size, size), Image.LANCZOS); im.save(f, quality=q, method=6); print(f, os.path.getsize(f) // 1024, "KB")
import glob
for f in sorted(glob.glob(f"{OUT}/g-*.npz")):
    n = os.path.basename(f)[2:-4]; z = np.load(f); on = z["colour"][:, :, :3].sum(-1) > 0; l_ = z["light"][:, :, :3].mean(-1); on &= l_ > .05 * np.percentile(l_[on], 90); P = {k: bleed(z[k][:, :, :3], on) for k in z}; L = P["light"]; full = np.percentile(L[on].mean(-1), 90); c = P["colour"] * (.24 + .78 * np.clip(L / full, 0, 1.5)); save(srgb(c * .80), f"{TO}/{n}.webp", 1024, 84); b = P["slope"].copy(); b[:, :, 2] = P["lid"][:, :, 0]; save(b, f"{TO}/{n}-b.webp", 768, 78)
def trim(n): return Image.open(f"{OUT}/g-{n}-card.png").convert("RGBA")
for f in sorted(glob.glob(f"{OUT}/g-*-card.png")):
    n = os.path.basename(f)[2:-9]
    if n == "twinb": continue
    im = trim(n)
    if n == "twina":
        if not os.path.exists(f"{OUT}/g-twinb-card.png"): continue
        w = Image.new("RGBA", (770, 560)); w.alpha_composite(trim("twinb"), (210, 0)); w.alpha_composite(im, (0, 0)); im = w.resize((560, 407), Image.LANCZOS); w = Image.new("RGBA", (560, 560)); w.paste(im, (0, 153)); im = w; n = "twins"
    a = np.array(im); h = a.shape[0]; fade = np.clip((h - np.arange(h)) / 40, 0, 1)[:, None]; a[:, :, 3] = (a[:, :, 3] * fade).astype(np.uint8); Image.fromarray(a).resize((440, 440), Image.LANCZOS).save(f"{TO}/{n}-card.webp", quality=84, method=6); print(n, "card", os.path.getsize(f"{TO}/{n}-card.webp") // 1024, "KB")
