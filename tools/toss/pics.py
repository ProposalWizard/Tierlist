"""Shared by every world's picture script: read a photo pack, grade it, pack many props into one sheet."""
import glob, os
import numpy as np
from PIL import Image

lum = lambda a: a @ np.array([0.2126, 0.7152, 0.0722])
to_lin = lambda s: np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
to_srgb = lambda l: np.where(l <= 0.0031308, l * 12.92, 1.055 * np.clip(l, 0, 1) ** (1 / 2.4) - 0.055)
PNG = lambda a, f: Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(f)

def finder(packs):
    def find(folder, *keys):
        for k in keys:
            f = [p for p in glob.glob(f"{packs}/{folder}/**/*", recursive=True) if k in os.path.basename(p) and p.lower().endswith((".jpg", ".png"))]
            if f: return sorted(f)[0]
    return find
def load(p, size, mode="RGB"): return np.asarray(Image.open(p).convert(mode).resize((size, size), Image.LANCZOS), np.float32) / 255
def grade(a, mean=None, sat=1.0, contrast=1.0):
    """a: 0..1 srgb. `mean`: the average colour wanted (linear)."""
    l = to_lin(a); L = lum(l)[..., None]; l = np.clip(L + (l - L) * sat, 0, None); m = l.mean((0, 1)); l = np.clip(m + (l - m) * contrast, 0, None)
    if mean is not None: l = l * (np.asarray(mean) / (l.mean((0, 1)) + 1e-6))
    return to_srgb(np.clip(l, 0, 1))
def surface(find, out, name, pack, size, mean, sat, con):
    """One repeating photo: colour, and bumps + roughness in one picture."""
    d = grade(load(find(pack, "Diffuse"), size), mean, sat, con); n = load(find(pack, "nor_gl"), size); r = load(find(pack, "Rough"), size, "L"); ao = find(pack, "AO")
    if ao: d = d * (0.45 + 0.55 * load(ao, size, "L")[..., None]) ** 0.7
    PNG(d, f"{out}/{name}_d.png"); PNG(np.dstack([n[..., 0], n[..., 1], r]), f"{out}/{name}_nr.png")
def sheet(find, out, name, size, cells):
    """Every prop into one picture. cells: (key, pack, which picture, side). Returns where each one is."""
    D = np.zeros((size, size, 3), np.float32); N = np.zeros((size, size, 3), np.float32); N[..., :2] = 0.5; N[..., 2] = 0.8; where = {}; x = y = row = 0
    for key, folder, pick, px in sorted(cells, key=lambda c: -c[3]):
        if x + px > size: x = 0; y += row; row = 0
        assert y + px <= size, f"{name} sheet is full at {key}"
        row = max(row, px); d = find(folder, f"{pick}_diff"); n = find(folder, f"{pick}_nor_gl"); arm = find(folder, f"{pick}_arm"); r = find(folder, f"{pick}_rough")
        a = load(d, px); ro = load(arm, px)[..., 1] if arm else load(r, px, "L") if r else np.full((px, px), 0.7)
        if arm: a = a * (0.35 + 0.65 * load(arm, px)[..., 0:1])
        nn = load(n, px) if n else np.dstack([np.full((px, px), 0.5)] * 3)
        D[y:y + px, x:x + px] = a; N[y:y + px, x:x + px] = np.dstack([nn[..., 0], nn[..., 1], ro]); where[key] = [x / size, 1 - (y + px) / size, px / size]; x += px
    PNG(D, f"{out}/{name}_d.png"); PNG(N, f"{out}/{name}_nr.png"); return where
