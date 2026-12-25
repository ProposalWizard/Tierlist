"""The club builder's surfaces: one strip of square photographs, every one graded to the same grey so
the model's own colour decides what it looks like. Photographs: Poly Haven, CC0 (public/club/LICENSE.txt).
  python tools/club/textures.py PACKS   ->  public/club/skin.webp (colour), bump.webp (slopes + roughness), leaf.webp"""
import sys, os, glob, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.abspath(HERE + "/../../public/club"); PACKS = sys.argv[1]; S = 512; R = np.random.default_rng(4)
to_lin = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4); to_srgb = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.clip(l, 0, 1) ** (1 / 2.4) - .055); lum = lambda a: a @ np.array([.2126, .7152, .0722])
def find(folder, *keys):
    for k in keys:
        f = [p for p in glob.glob(f"{PACKS}/{folder}/**/*", recursive=True) if k in os.path.basename(p) and p.lower().endswith((".jpg", ".png"))]
        if f: return sorted(f)[0]
def load(p, mode="RGB", box=None):
    im = Image.open(p).convert(mode); im = im.crop([int(v * im.width) for v in box]) if box else im; return np.asarray(im.resize((S, S), Image.LANCZOS), np.float32) / 255
def even(l, k=60):  # take out big light and dark patches so it repeats quietly
    f = np.fft.fft2(l, axes=(0, 1)); y, x = np.meshgrid(np.fft.fftfreq(S) * S, np.fft.fftfreq(S) * S, indexing="ij"); d = np.hypot(x, y); w = np.where(d == 0, 1, 1 - .8 * np.exp(-(d / 2.2) ** 2)); return np.real(np.fft.ifft2(f * w[..., None], axes=(0, 1)))
def photo(folder, sat=.25, con=1.0, box=None, rough=None):
    d = to_lin(load(find(folder, "Diffuse", "diff"), box=box)); n = load(find(folder, "nor_gl"), box=box); r = find(folder, "Rough", "rough"); r = load(r, "L", box) if r else np.full((S, S), .8, np.float32); a = find(folder, "AO", "_ao"); a = load(a, "L", box) if a else 1
    d = even(d); L = lum(d)[..., None]; d = L + (d / d.mean((0, 1)) * L.mean() - L) * sat; d = np.clip(d / d.mean(), 0, 4) ** con; d = d / d.mean() * (np.asarray(a)[..., None] if np.ndim(a) else 1)
    return np.clip(d * .4, 0, 1), n[..., :2], r if rough is None else np.full((S, S), rough, np.float32)
def made(h, col=None, rough=.6, k=6.):  # from a height picture
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; z = 1 / np.sqrt(1 + gx ** 2 + gy ** 2); c = np.ones((S, S, 3)) if col is None else col; return np.clip(c * .4, 0, 1), np.dstack([.5 - gx * z * .5, .5 + gy * z * .5]), np.full((S, S), rough, np.float32) if np.isscalar(rough) else rough
def noise(cells, seed):  # soft, repeats
    r = np.random.default_rng(seed); g = r.random((cells, cells)); im = np.kron(g, np.ones((1, 1))); t = np.arange(S) / S * cells; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f); A = g[np.ix_(i % cells, i % cells)]; B = g[np.ix_(i % cells, (i + 1) % cells)]; C = g[np.ix_((i + 1) % cells, i % cells)]; D = g[np.ix_((i + 1) % cells, (i + 1) % cells)]; fx, fy = f[None], f[:, None]; return (A * (1 - fx) + B * fx) * (1 - fy) + (C * (1 - fx) + D * fx) * fy
u = np.arange(S) / S; X, Y = np.meshgrid(u, u); dirt = noise(4, 1) * .5 + noise(16, 2) * .3 + noise(64, 3) * .2; fine = noise(128, 5)
paint = made(fine * .05, np.dstack([.96 + .08 * (dirt - .5)] * 3), .55, 3)
wave = .5 + .5 * np.cos(X * 2 * np.pi * 16); lap = (Y * 2 % 1 < .012).astype(float); streak = np.repeat(noise(64, 7)[:1], S, 0) * .6 + dirt * .4
tin = made(wave * .5 - lap * .3, np.dstack([(.86 + .28 * wave) * (.86 + .28 * streak) * (1 - .3 * lap)] * 3), np.clip(.38 + .3 * streak, 0, 1), 5)
row = Y * 4 % 1; seat = X * 8 % 1; gap = (np.abs(seat - .5) > .42).astype(float); back = np.clip((row - .08) / .1, 0, 1) * np.clip((.62 - row) / .08, 0, 1); sh = np.where(row > .62, .34, np.where(gap > 0, .5, .75 + .55 * back)); seats = made(back * (1 - gap) * .6, np.dstack([sh] * 3), .42, 5)
wv = .5 + .25 * np.sin(X * 2 * np.pi * 64) + .25 * np.sin(Y * 2 * np.pi * 64); cloth = made(wv * .2, np.dstack([.93 + .1 * wv + .06 * (dirt - .5)] * 3), .9, 2)
# words for the signs, white on clear: the green channel says how much of the second colour shows
W = Image.new("L", (S * 2, S * 2), 0); dr = ImageDraw.Draw(W); face = sorted(glob.glob(f"{PACKS}/font_anton/**/*.ttf", recursive=True) + glob.glob(f"{PACKS}/font_anton/*.woff2")); words = ["PIES", "TICKETS", "CLUB SHOP", "HOME END", "THE LADS", "TEA 50p", "ACADEMY", "CHANGING", "PHYSIO", "TROPHIES", "TACTICS", "PLAYERS", "BUILDERS", "SCOUTS", "1  2  3", "UP THE CLUB"]
for i, w in enumerate(words):
    x, y = (i % 2) * S, (i // 2) * 128; f = ImageFont.truetype(face[0], 104) if face else ImageFont.load_default(100); b = dr.textbbox((0, 0), w, font=f); t = Image.new("L", (b[2] - b[0], b[3] - b[1]), 0); ImageDraw.Draw(t).text((-b[0], -b[1]), w, font=f, fill=255); k = min(470 / t.width, 96 / t.height); t = t.resize((int(t.width * min(k, 1.3 * 96 / t.height)), int(t.height * min(k, 96 / t.height))), Image.LANCZOS); W.paste(t, (x + (S - t.width) // 2, y + (128 - t.height) // 2))
ws = np.asarray(W.resize((S, S), Image.LANCZOS), np.float32) / 255; signs = (np.dstack([ws] * 3), np.full((S, S, 2), .5), np.full((S, S), .5))
LAYERS = [("paint", paint), ("brick", photo("tex_red_brick", .7, 1.0)), ("plank", photo("tex_wood_planks_grey", .3, 1.1)), ("tin", tin), ("tile", photo("tex_clay_roof_tiles_03", .35)), ("slate", photo("tex_grey_roof_tiles", .3)), ("stone", photo("tex_white_rough_plaster", .1, .3)), ("paving", photo("tex_concrete_pavement", .25, 1.1)),
          ("tar", photo("tex_asphalt_02", .15, .8)), ("lawn", photo("tex_leafy_grass", .55, .75)), ("wild", photo("tex_sparse_grass", .6, .9)), ("soil", photo("tex_farm_soil", .5)), ("felt", photo("tex_bitumen", .2)), ("seats", seats), ("cloth", cloth), ("signs", signs)]
n = len(LAYERS); A = np.concatenate([l[0] if k == "signs" else to_srgb(l[0]) for k, l in LAYERS]); B = np.concatenate([np.dstack([l[1], l[2]]) for _, l in LAYERS]); os.makedirs(OUT, exist_ok=True)
Image.fromarray((np.clip(A, 0, 1) * 255).round().astype(np.uint8)).save(OUT + "/skin.webp", quality=84, method=6); Image.fromarray((np.clip(B, 0, 1) * 255).round().astype(np.uint8)).resize((256, 256 * n), Image.LANCZOS).save(OUT + "/bump.webp", quality=82, method=6)
# a spray of leaves with clear gaps, for trees and bushes
L = 256; k = 4; im = Image.new("RGBA", (L * k, L * k), (60, 90, 30, 0)); d = ImageDraw.Draw(im)
for i in range(150):
    a, q = R.random() * 6.283, math.sqrt(R.random()) * .41; x, y = (.5 + math.cos(a) * q) * L * k, (.5 + math.sin(a) * q) * L * k; t = R.random() * 6.283; ln = (15 + R.random() * 12) * k; v = int(110 + 125 * (i / 150) * (.6 + .4 * R.random())); pts = [(x + math.cos(t) * ln * s - math.sin(t) * ln * .36 * w, y + math.sin(t) * ln * s + math.cos(t) * ln * .36 * w) for s, w in [(-.5, 0), (-.25, .8), (.1, 1), (.5, 0), (.1, -1), (-.25, -.8)]]; d.polygon(pts, fill=(v, v, v, 255)); d.line([pts[0], pts[3]], fill=(int(v * .8),) * 3 + (255,), width=k)
im = im.resize((L, L), Image.LANCZOS); im.save(OUT + "/leaf.webp", quality=88, method=6); print([k for k, _ in LAYERS], {f: os.path.getsize(OUT + "/" + f) for f in os.listdir(OUT)})
