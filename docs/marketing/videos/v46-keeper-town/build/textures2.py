# python3 textures2.py <texdir>: the detailed look pass textures (PIL only). Run after textures.py; it overwrites the facades.
import sys, os, random, math
from PIL import Image, ImageDraw, ImageFilter
T = sys.argv[1]; os.makedirs(T, exist_ok=True); R = random.Random(9)

def noise_img(w, h, base, amp=10, blur=1.2, seed=1):
    r = random.Random(seed); im = Image.new("RGB", (w, h), base); px = im.load()
    br, bg, bb = im.getpixel((0, 0))
    for y in range(h):
        for x in range(w):
            n = r.randint(-amp, amp); px[x, y] = (max(0, min(255, br + n)), max(0, min(255, bg + n)), max(0, min(255, bb + n)))
    return im.filter(ImageFilter.GaussianBlur(blur))

def window(d, x, y, w, h, trim, glass_top, glass_bot, curtain=None, lit=False, balcony=False, box_flowers=False, r=R):
    # outer frame, sill, lintel
    d.rectangle([x - 10, y - 14, x + w + 10, y - 4], fill=trim)                 # lintel
    d.rectangle([x - 6, y - 6, x + w + 6, y + h + 6], fill=trim)               # frame
    for k in range(h):                                                          # glass gradient
        t = k / h; c = tuple(int(glass_top[i] * (1 - t) + glass_bot[i] * t) for i in range(3))
        if lit: c = tuple(min(255, int(v * 0.4 + 160 * (i < 2) + 60)) for i, v in enumerate(c))
        d.line([x, y + k, x + w, y + k], fill=c)
    d.polygon([(x + 4, y + h * 0.75), (x + w * 0.55, y + 2), (x + w * 0.75, y + 2), (x + 4, y + h * 0.95)], fill=tuple(min(255, v + 40) for v in glass_top))
    if curtain:
        d.rectangle([x, y, x + w * 0.22, y + h], fill=curtain); d.rectangle([x + w * 0.78, y, x + w, y + h], fill=curtain)
    d.rectangle([x + w // 2 - 3, y, x + w // 2 + 3, y + h], fill=trim)        # mullion
    d.rectangle([x, y + h * 0.38 - 3, x + w, y + h * 0.38 + 3], fill=trim)    # transom
    d.rectangle([x - 14, y + h + 6, x + w + 14, y + h + 18], fill=tuple(max(0, v - 30) for v in trim))  # sill
    d.rectangle([x - 14, y + h + 18, x + w + 14, y + h + 22], fill=(90, 90, 90))
    if balcony:
        d.rectangle([x - 26, y + h - 40, x + w + 26, y + h + 26], outline=(60, 60, 66), width=6)
        for k in range(x - 26, x + w + 26, 14): d.line([k, y + h - 40, k, y + h + 26], fill=(60, 60, 66), width=4)
        d.rectangle([x - 30, y + h + 26, x + w + 30, y + h + 36], fill=(200, 200, 205))
    if box_flowers:
        d.rectangle([x - 8, y + h + 2, x + w + 8, y + h + 22], fill=(140, 80, 50))
        for k in range(14):
            cx = x - 4 + k * (w + 8) / 13; d.ellipse([cx - 8, y + h - 10, cx + 8, y + h + 6], fill=r.choice([(230, 60, 80), (250, 200, 60), (240, 240, 240), (80, 160, 70)]))

# facades: 1024 px = 6 m x 6 m (2 bays x 2 storeys); box-projected with tile 6.0
FAC = [("fac_cream", (243, 227, 195), (255, 255, 255)), ("fac_blue", (156, 199, 232), (255, 255, 255)), ("fac_pink", (242, 184, 198), (255, 255, 255)),
       ("fac_mint", (174, 227, 201), (255, 255, 255)), ("fac_lilac", (201, 182, 232), (250, 250, 255)), ("fac_peach", (247, 197, 159), (255, 255, 255)),
       ("fac_stone", (217, 210, 195), (247, 243, 234)), ("fac_brick", (170, 86, 66), (245, 240, 230)), ("fac_sand", (226, 205, 160), (255, 255, 255))]
CURT = [(230, 80, 90), (90, 140, 220), (250, 210, 90), (240, 240, 240), (120, 190, 120), None, None]
for name, wall, trim in FAC:
    im = noise_img(1024, 1024, wall, amp=9, blur=1.5, seed=hash(name) & 999)
    d = ImageDraw.Draw(im)
    if name == "fac_brick":
        for row in range(0, 1024, 22):
            off = 0 if (row // 22) % 2 else 30
            for col in range(-60, 1024, 60):
                c = tuple(max(0, min(255, v + R.randint(-18, 14))) for v in wall)
                d.rectangle([col + off + 2, row + 2, col + off + 58, row + 20], fill=c)
    elif name == "fac_stone":
        for row in range(0, 1024, 64):
            off = 0 if (row // 64) % 2 else 70
            for col in range(-140, 1024, 140):
                c = tuple(max(0, min(255, v + R.randint(-10, 8))) for v in wall)
                d.rectangle([col + off + 3, row + 3, col + off + 137, row + 61], fill=c)
    # storey band + plinth line under each storey
    for s in range(2):
        y0 = s * 512
        d.rectangle([0, y0 + 490, 1024, y0 + 512], fill=tuple(max(0, v - 25) for v in wall))
        d.rectangle([0, y0 + 486, 1024, y0 + 490], fill=trim)
        for b in range(2):
            x = b * 512 + 150; y = y0 + 120
            k = s * 2 + b
            window(d, x, y, 212, 300, trim, (40, 70, 110), (90, 130, 170), curtain=R.choice(CURT), lit=(R.random() < 0.15),
                   balcony=(k == 1 and name in ("fac_cream", "fac_lilac", "fac_blue", "fac_sand")), box_flowers=(k == 2))
            # shutters on some
            if name in ("fac_peach", "fac_mint", "fac_pink") and k != 1:
                sc = (70, 110, 80) if name != "fac_mint" else (60, 90, 140)
                for sx in (x - 70, x + 212 + 14):
                    d.rectangle([sx, y - 4, sx + 56, y + 304], fill=sc)
                    for ly in range(y + 6, y + 300, 18): d.line([sx + 6, ly, sx + 50, ly], fill=tuple(max(0, v - 25) for v in sc), width=4)
    # a little grime at the bottom of each storey
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    im.save(f"{T}/{name}.png")

# paving: 1024 px = 8 m, big square slabs with grout, per-slab tint, a few cracks
im = Image.new("RGB", (1024, 1024), (150, 140, 124)); d = ImageDraw.Draw(im)
for i in range(8):
    for j in range(8):
        c = R.choice([(214, 205, 188), (205, 196, 178), (222, 214, 198), (198, 190, 172), (210, 200, 182)])
        d.rectangle([i * 128 + 3, j * 128 + 3, i * 128 + 124, j * 128 + 124], fill=c)
        if R.random() < 0.12:
            x, y = i * 128 + R.randint(20, 100), j * 128 + R.randint(20, 100)
            for _ in range(4):
                nx, ny = x + R.randint(-30, 30), y + R.randint(-30, 30); d.line([x, y, nx, ny], fill=(160, 150, 134), width=2); x, y = nx, ny
im = Image.blend(im, noise_img(1024, 1024, (180, 170, 154), amp=14, blur=1.0, seed=3), 0.18)
im.save(f"{T}/paving2.png")

# roof shingles (greyscale, tinted in the material): 512 px = 2 m
im = Image.new("L", (512, 512), 120); d = ImageDraw.Draw(im)
for row in range(0, 512, 32):
    off = 0 if (row // 32) % 2 else 24
    for col in range(-48, 512, 48):
        v = R.randint(175, 235); d.rectangle([col + off + 2, row + 2, col + off + 46, row + 30], fill=v)
        d.line([col + off + 2, row + 30, col + off + 46, row + 30], fill=110, width=3)
im.save(f"{T}/shingle.png")

# striped awnings: 256 px, stripes across U, scalloped bottom edge (RGBA)
for name, c in [("aw_red", (220, 60, 60)), ("aw_blue", (60, 120, 210)), ("aw_green", (60, 160, 100)), ("aw_yellow", (240, 190, 50)), ("aw_pink", (230, 110, 160))]:
    im = Image.new("RGBA", (512, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for k in range(8): d.rectangle([k * 64, 0, k * 64 + 31, 220], fill=c + (255,)); d.rectangle([k * 64 + 32, 0, k * 64 + 63, 220], fill=(250, 248, 240, 255))
    for k in range(16):
        col = c if k % 2 == 0 else (250, 248, 240)
        d.ellipse([k * 32, 204, k * 32 + 31, 236], fill=col + (255,))
    im.save(f"{T}/{name}.png")

# radial ground cracks around the crater (RGBA, dark lines)
im = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
for k in range(26):
    a = k / 26 * 2 * math.pi + R.uniform(-0.1, 0.1); r = 170; x, y = 512 + r * math.cos(a), 512 + r * math.sin(a); w = 9
    L = R.uniform(180, 330)
    while r < 170 + L and w > 1:
        a += R.uniform(-0.09, 0.09); r += R.uniform(22, 40)
        nx, ny = 512 + r * math.cos(a), 512 + r * math.sin(a)
        d.line([x, y, nx, ny], fill=(55, 48, 40, 235), width=int(w)); x, y = nx, ny; w *= 0.86
        if R.random() < 0.25:
            b = a + R.choice([-1, 1]) * R.uniform(0.4, 0.8); bx, by = x + 40 * math.cos(b), y + 40 * math.sin(b)
            d.line([x, y, bx, by], fill=(55, 48, 40, 200), width=max(1, int(w * 0.6)))
im.save(f"{T}/cracks.png")
print("ok")
