"""Turn the big renders into the game's small files. python pack.py <folder of renders> <public/mb/art/plot>  (the last folder name says which place it is)
Adds air in front of far things, fills the see-through parts with the colour next to them (so no dark fringe), saves WebP."""
import sys, os, numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
AIR = {"far": ("#a9dbff", 0.30, 0.30), "mid": ("#a4dcf6", 0.2, 0.05), "near": ("#8fd6e6", 0.13, 0.0)}  # colour, how much, how much more towards the foot
DARK = {"roots": ("#26306e", 0.3), "shed": ("#40244e", 0.42), "flue": ("#221f52", 0.34)}  # indoors: the dark in front of far things; the far wall fades into it at the top
T = os.path.basename(out.rstrip("/"))
if T == "hearth": AIR = {"far": ("#ff9a7c", 0.26, 0.24), "mid": ("#c85a6e", 0.17, 0.05), "near": ("#8a3a62", 0.12, 0.0)}  # smoke lit by the lava
if T in DARK: AIR = {n: (DARK[T][0], DARK[T][1] * k, 0.0) for n, k in (("far", 1), ("mid", 0.8 if T == "shed" else 0.55), ("near", 0.85 if T == "shed" else 0.25))}
Q = {"far": 80, "mid": 82, "near": 82, "soil": 84}
for f in sorted(os.listdir(src)):
    n, e = os.path.splitext(f)
    if e != ".png": continue
    a = np.asarray(Image.open(os.path.join(src, f)).convert("RGBA")).astype(float) / 255; c, k = a[..., :3], a[..., 3]
    if n in ("soil", "lawn"): Image.fromarray((c * 255).round().astype("uint8")).save(f"{out}/{n}.webp", quality=Q.get(n, 84), method=6); continue
    if n in ("crate", "block"): b = np.array([0.36, 0.2, 0.1] if n == "crate" else [0.75, 0.45, 0.14]); c = c * k[..., None] + b * (1 - k[..., None]); Image.fromarray((c * 255).round().astype("uint8")).save(f"{out}/{n}.webp", quality=88, method=6); continue
    lit = np.clip((c.max(-1) - 0.93) / 0.05, 0, 1) * np.clip((c.mean(-1) - 0.82) / 0.08, 0, 1) if T in DARK else 0  # flames shine through the dark
    if n in AIR:
        h, m, foot = AIR[n]; h = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); y = np.linspace(0, 1, len(c))[:, None, None]; t = m + foot * np.clip((y - 0.55) / 0.45, 0, 1); c = c * (1 - t) + h * t; k = np.where(np.linspace(0, 1, len(c))[:, None] > 0.93, 1 if n != "far" else k, k)
    if T in DARK and n in AIR:
        y = np.linspace(0, 1, len(c))[:, None]
        if n == "far": u = np.clip((0.2 - y) / 0.2, 0, 1)[..., None] ** 1.2; c = c * (1 - u) + h * u; k = np.ones_like(k)
        elif n == "mid": k = k * np.clip(y / 0.1, 0, 1)  # what hangs from above goes up into the dark
    if T in DARK and n in AIR: c = c * (1 - lit[..., None]) + np.array([1.0, 0.88, 0.5]) * lit[..., None]
    if n == "side": k = k * (1 - np.clip((np.linspace(0, 1, c.shape[1])[None] - 0.62) / 0.36, 0, 1)) ** 1.5  # melts into the picture of the earth
    if n in ("trim", "cap"):  # the shade the turf throws on the earth below it
        d = round(len(c) * 0.09); up = np.zeros_like(k); up[d:] = k[:-d]; sh = np.clip(gaussian_filter(up, len(c) * 0.045) * 1.15, 0, 1) * 0.55 * (np.linspace(0, 1, len(c))[:, None] > 0.42); 
        if n == "cap": sh = sh * np.clip((np.linspace(0, 1, c.shape[1])[None] - 0.42) / 0.06, 0, 1)
        o = k + sh * (1 - k); c = (c * k[..., None] + np.array([0.2, 0.08, 0.04]) * (sh * (1 - k))[..., None]) / np.maximum(o, 1e-4)[..., None]; k = o
    fill = c.copy(); w = k.copy()
    for s in (1.5, 5, 20): b = gaussian_filter(w, s) + 1e-5; g = np.stack([gaussian_filter(c[..., i] * w, s) / b for i in range(3)], -1); m = (w < 0.02)[..., None]; fill = np.where(m & (b > 2e-4)[..., None], g, fill); c = fill; w = np.maximum(w, (b > 2e-4) * 0.5)
    im = Image.fromarray((np.dstack([np.clip(fill, 0, 1), k]) * 255).round().astype("uint8"), "RGBA"); im.save(f"{out}/{n}.webp", quality=Q.get(n, 86), alpha_quality=90, method=6, exact=True)
    if n in AIR: im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f"{out}/{n}-s.webp", quality=80, alpha_quality=85, method=6, exact=True)
print(sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) // 1024, "KB")
