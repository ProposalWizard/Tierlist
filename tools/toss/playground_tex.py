"""School Playground, step 1. The surface photos (graded cold), the painted lines on the tarmac, and the sky.

   python -I tools/toss/playground_tex.py PACKS OWNPACKS WORK

PACKS: the shared free packs. OWNPACKS: hdri_snowy_cemetery, tex_brick_wall_006, tex_herringbone_parquet,
model_SchoolChair_01, model_SchoolDesk_01. WORK: scratch. Everything is Poly Haven, CC0.
"""
import glob, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

PACKS, OWN, WORK = sys.argv[1:4]; OUT = f"{WORK}/tex"; os.makedirs(OUT, exist_ok=True); os.makedirs(f"{WORK}/out", exist_ok=True)
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); G = json.load(open(f"{ROOT}/lib/toss/sets/playground.json"))
lum = lambda a: a @ np.array([0.2126, 0.7152, 0.0722])
to_lin = lambda s: np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
to_srgb = lambda l: np.where(l <= 0.0031308, l * 12.92, 1.055 * np.clip(l, 1e-9, 1) ** (1 / 2.4) - 0.055)
def load(p, size, mode="RGB"): return np.asarray(Image.open(p).convert(mode).resize((size, size), Image.LANCZOS), np.float32) / 255
def grade(a, mean, sat, con):
    l = to_lin(a); L = lum(l)[..., None]; l = np.clip(L + (l - L) * sat, 0, None); m = l.mean((0, 1)); l = np.clip(m + (l - m) * con, 0, None); return to_srgb(np.clip(l * (np.asarray(mean) / (l.mean((0, 1)) + 1e-6)), 0, 1))
save = lambda a, n: Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(f"{OUT}/{n}.png")

#            folder                                  size  mean colour (linear)     sat   contrast
SURFACES = {
    "pbrick": (f"{OWN}/tex_brick_wall_006", 1024, (0.205, 0.082, 0.050), 0.95, 1.15),
    "parquet": (f"{OWN}/tex_herringbone_parquet", 1024, (0.270, 0.140, 0.062), 0.95, 1.1),
    "tarmac": (f"{PACKS}/tex_asphalt_02", 1024, (0.056, 0.058, 0.063), 0.4, 1.3),
    "pslate": (f"{PACKS}/tex_roof_slates_03", 1024, (0.082, 0.088, 0.104), 0.5, 1.15),
    "wood": (f"{PACKS}/tex_weathered_brown_planks", 1024, (0.225, 0.166, 0.118), 0.85, 1.25), # only for lighting: the game uses the shared picture
    "felt": (f"{PACKS}/tex_bitumen", 512, (0.060, 0.064, 0.066), 0.4, 1.0), "bark": (f"{PACKS}/tex_bark_platanus", 512, (0.150, 0.115, 0.082), 0.9, 1.7),
}
def pick(folder, key): f = [p for p in glob.glob(f"{folder}/**/*", recursive=True) if key.lower() in os.path.basename(p).lower() and p.lower().endswith((".jpg", ".png"))]; return sorted(f)[0] if f else None
for name, (folder, size, mean, sat, con) in SURFACES.items():
    d = grade(load(pick(folder, "Diffuse"), size), mean, sat, con); n = load(pick(folder, "nor_gl"), size); r = load(pick(folder, "Rough"), size, "L"); ao = pick(folder, "AO")
    if ao: d = d * (0.45 + 0.55 * load(ao, size, "L")[..., None]) ** 0.7
    save(d, f"{name}_d"); save(np.dstack([n[..., 0], n[..., 1], r]), f"{name}_nr")

# ---------------------------------------------------------------- the desk and the chair on one sheet: desk on the left half, chair on the right
def sheet(kind): L = [np.asarray(Image.open(pick(f"{OWN}/model_{m}", kind)).convert("RGB").resize((512, 512), Image.LANCZOS), np.float32) / 255 for m in ("SchoolDesk_01", "SchoolChair_01")]; return np.hstack(L)
d, n, a = sheet("diff"), sheet("nor_gl"), sheet("arm"); save(d * (0.4 + 0.6 * a[..., :1]), "school_d"); save(np.dstack([n[..., 0], n[..., 1], a[..., 1]]), "school_nr")

# ---------------------------------------------------------------- paint on the tarmac
# One picture over the whole yard, seen from above (left = x0, top = far end): red = white paint, green = yellow paint, blue = where the frost has melted
Y = G["yard"]; x0, x1 = Y["x"]; z0, z1 = Y["z"]; PPM = 52; W, H = round((x1 - x0) * PPM), round((z1 - z0) * PPM); K = 2
white = Image.new("L", (W * K, H * K), 0); yellow = Image.new("L", (W * K, H * K), 0); w, y = ImageDraw.Draw(white), ImageDraw.Draw(yellow); P = lambda x, z: ((x - x0) * PPM * K, (z - z0) * PPM * K); s = lambda m: max(1, round(m * PPM * K))
font = lambda m: ImageFont.truetype("/usr/share/fonts/truetype/crosextra/Carlito-Bold.ttf", s(m)) # any plain bold face
def ring(d, x, z, r, t): a, b = P(x, z); r *= PPM * K; d.ellipse([a - r, b - r, a + r, b + r], outline=255, width=s(t))
def line(d, pts, t): d.line([P(*p) for p in pts], fill=255, width=s(t), joint="curve")
def rect(d, a, b, c, e, t): line(d, [(a, b), (c, b), (c, e), (a, e), (a, b), (c, b)], t)
def word(img, txt, x, z, m, turn=0):
    f = font(m); b = f.getbbox(txt); t = Image.new("L", (b[2] - b[0] + 8, b[3] - b[1] + 8), 0); ImageDraw.Draw(t).text((4 - b[0], 4 - b[1]), txt, font=f, fill=255); t = t.rotate(turn, expand=True, resample=Image.BICUBIC); a, c = P(x, z); img.paste(255, (int(a - t.width / 2), int(c - t.height / 2)), t)
# netball court lines, the big ones
rect(w, -4.7, -3.9, 5.9, 7.6, .05); line(w, [(-4.7, 1.85), (5.9, 1.85)], .05); ring(w, .6, 1.85, .95, .05)
a, b = P(.6, -3.9); r = s(2.4); w.arc([a - r, b - r, a + r, b + r], 0, 180, fill=255, width=s(.05)); a, b = P(.6, 7.6); w.arc([a - r, b - r, a + r, b + r], 180, 360, fill=255, width=s(.05))
# hopscotch, numbers facing whoever walks up to it
def cell(cx, cz, n): rect(y, cx - .21, cz - .21, cx + .21, cz + .21, .045); word(yellow, str(n), cx, cz, .27)
hx, hz, n = -2.7, 4.6, 1
for row in (1, 1, 2, 1, 2, 1, 2, 1):
    for i in range(row): cell(hx + (0 if row == 1 else (i - .5) * .42), hz, n); n += 1
    hz -= .42
# a target of rings, a snake with letters, a compass
for r in (.3, .75, 1.2): ring(y, 3.6, 4.7, r, .06)
for v, r in (("50", 0), ("20", .52), ("10", .97)): word(yellow, v, 3.6, 4.7 + r, .24)
snake = [(-8.3 + .55 * math.sin(t * 1.45) * (1 - .3 * t / 7), 7.0 - t * .92) for t in np.linspace(0, 7, 90)]; line(y, snake, .30)
for i, c in enumerate("ABCDEFGHIJ"): q = snake[6 + i * 8]; A, B = P(*q); word(yellow, c, q[0], q[1], .01); f = font(.25); bb = f.getbbox(c); y.text((A - (bb[0] + bb[2]) / 2, B - (bb[1] + bb[3]) / 2), c, font=f, fill=0)
q = snake[-1]; A, B = P(q[0], q[1] - .1); y.ellipse([A - s(.27), B - s(.34), A + s(.27), B + s(.25)], fill=255); [y.ellipse([A + dx - s(.045), B - s(.12), A + dx + s(.045), B - s(.03)], fill=0) for dx in (-s(.11), s(.11))]
cx, cz = 7.0 - .35, -5.6; ring(w, cx, cz, .9, .05); [w.polygon([P(cx, cz), P(cx + .8 * math.sin(t) + .0, cz - .8 * math.cos(t)), P(cx + .24 * math.sin(t + .7), cz - .24 * math.cos(t + .7))], fill=255) for t in (0, math.pi / 2, math.pi, 3 * math.pi / 2)]
# worn: the paint has gone where feet go
rng = np.random.default_rng(5)
def noise(sz, seed):
    r = np.random.default_rng(seed); out = np.zeros((H, W), np.float32); amp = 1
    for k in (sz, sz * 2, sz * 4, sz * 8): a = r.random((max(2, round(H / W * k)) + 1, k + 1)).astype(np.float32); out += amp * np.asarray(Image.fromarray(a).resize((W, H), Image.BICUBIC)); amp *= .55
    return (out - out.min()) / (out.max() - out.min())
wear = np.clip((noise(60, 1) * .6 + noise(14, 2) * .4 - .30) * 5, 0, 1); small = lambda im: np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255
# melted: puddles where the sun has been, dry trails, and all along the warm wall
X, Z = np.meshgrid(np.linspace(x0, x1, W), np.linspace(z0, z1, H)); puddle = np.zeros((H, W), np.float32); wob = noise(26, 3) - .5
for px, pz, rx, rz in G["puddles"]:
    puddle = np.maximum(puddle, np.clip(1.25 - np.hypot((X - px) / rx, (Z - pz) / rz) + wob * 1.1, 0, 1))
puddle = np.clip(puddle * 3 - .45, 0, 1); save(np.dstack([small(white) * wear, small(yellow) * wear, puddle]), "paint")

# ---------------------------------------------------------------- the bright morning, turned so that its sun is ours, its own sun taken out
def hdr(path): # Radiance .hdr, plain numpy
    f = open(path, "rb"); b = f.read(); i = b.index(b"\n\n") + 2; j = b.index(b"\n", i); t = b[i:j].split(); h, w_ = int(t[1]), int(t[3]); d = np.frombuffer(b, np.uint8, offset=j + 1); out = np.zeros((h, w_, 4), np.uint8); p = 0
    for r_ in range(h):
        p += 4
        for c in range(4):
            x = 0
            while x < w_:
                n_ = int(d[p]); p += 1
                if n_ > 128: out[r_, x:x + n_ - 128, c] = d[p]; p += 1; x += n_ - 128
                else: out[r_, x:x + n_, c] = d[p:p + n_]; p += n_; x += n_
    return out[..., :3].astype(np.float32) * np.where(out[..., 3:] > 0, 2.0 ** (out[..., 3:].astype(np.float32) - 136), 0)
SUN_U = 0.6309; photo = hdr(f"{OWN}/hdri_snowy_cemetery/v_4k.hdr"); ph, pw = photo.shape[:2]
GAIN_ = 1.0; MIST = np.array([.20, .245, .315])
def sample(az, el):
    u = (SUN_U + (az - G["sun"]["az"]) / 360) % 1; e = np.where(el > 0, el + 2.2 * np.exp(-el / 6), el + 2.2); v = .5 - e / 180; x = u * pw - .5; yy = np.clip(v * ph - .5, 0, ph - 1.001); xa = np.floor(x).astype(int); ya = np.floor(yy).astype(int); fx, fy = (x - xa)[..., None], (yy - ya)[..., None]
    c = (photo[ya, xa % pw] * (1 - fx) + photo[ya, (xa + 1) % pw] * fx) * (1 - fy) + (photo[ya + 1, xa % pw] * (1 - fx) + photo[ya + 1, (xa + 1) % pw] * fx) * fy
    L = lum(c)[..., None]; g = np.clip((c[..., 1:2] - c[..., 2:3]) / (c[..., 1:2] + 1e-6) * 2.2, 0, 1); c = c * (1 - .86 * g) + (L * 1.12 + .02 * GAIN_) * np.array([.86, .99, 1.20]) * .86 * g; c = c * np.array([.95, 1.0, 1.07]) # evergreens under frost, and a colder sky
    m = np.clip((4.2 - el) / 5.5, 0, 1)[..., None]; m = m * m * (3 - 2 * m); return c * (1 - m) + MIST * m # a low mist hides whatever stands on that ground
GAIN = 3.0
W2, H2 = 1024, 512; az = 90 + ((np.arange(W2) + .5) / W2 - .5) * 360; el = 90 - (np.arange(H2) + .5) / H2 * 180; A, E = np.meshgrid(az, el); c = np.zeros((H2, W2, 3))
for k in range(4): c += sample(A + ((k % 2) - .5) * .17, E + ((k // 2) - .5) * .17) / 4
c = c * np.minimum(1, 3.0 / np.maximum(c.max(-1, keepdims=True), 1e-6)); np.save(f"{WORK}/tex/env.npy", c.astype(np.float32))
W2, top, bottom = 4096, 62.0, -6.0; H2 = round(W2 * (top - bottom) / 360); az = ((np.arange(W2) + .5) / W2 - .5) * 360; el = top - (np.arange(H2) + .5) / H2 * (top - bottom); A, E = np.meshgrid(az, el); c = sample(A, E) * GAIN; c = c * np.minimum(1, 14 / np.maximum(c.max(-1, keepdims=True), 1e-6)); q = c / (1 + c)
# the picture stops at 62 degrees: twigs there would smear into rays overhead, so they fade into the plain blue between them
sky_ = (E > 44) * np.clip((q[..., 2] - q[..., 0] * 1.35) * 20, 0, 1); far = np.minimum(np.arange(W2), W2 - np.arange(W2)) / W2 * 360; soft_ = np.fft.rfft(np.exp(-(far / 28) ** 2 / 2)); wide = lambda v: np.fft.irfft(np.fft.rfft(v) * soft_, W2)
blue = np.stack([wide((q[..., k] * sky_).sum(0)) / wide(sky_.sum(0)) for k in range(3)], -1); up = np.clip((E - 42) / 16, 0, 1); up = (up * up * (3 - 2 * up))[..., None]; q = q * (1 - up) + blue[None] * up
Image.fromarray((np.clip(to_srgb(q), 0, 1) * 255).round().astype(np.uint8)).save(f"{WORK}/out/sky.png")
print("done", W, H, "sky", W2, H2)
