"""Thumbnail C, made clearer (Harry 8 Dec: "C has potential but the 2022 to 2026 comparison isn't clear enough").
A real split: 2022 on the left in black and white (not a faint ghost), 2026 on the right in full colour, big year tags.
    python3 thumbs3.py -> .recordings/v32long/thumb-v3-{C1,C2}.jpg"""
from PIL import Image, ImageDraw, ImageOps, ImageEnhance, ImageFilter
import thumbs2 as T   # reuses its helpers (re-renders v2 on import, harmless)
W, H = T.W, T.H

def mono(name, h, contrast=1.25):
    c = T.cut(name); c = c.resize((int(c.width * h / c.height), h), Image.LANCZOS)
    g = ImageEnhance.Contrast(ImageOps.grayscale(c.convert("RGB"))).enhance(contrast).convert("RGBA"); g.putalpha(c.getchannel("A")); return g

def year(im, xy, t, fill, ink):
    T.label(im, xy, t, T.P(64), fill, ink, pad=16)

def split(variant):
    im = Image.new("RGBA", (W, H), T.BG + (255,))
    left = Image.new("RGBA", (W, H), (28, 30, 36, 255)); right = T.base(cx=960, tint=(90, 20, 60))
    mask = Image.new("L", (W, H), 0); ImageDraw.Draw(mask).polygon([(0, 0), (560, 0), (460, H), (0, H)], fill=255)
    im = Image.composite(left, right, mask)
    g = mono("raph_sign_src", 650 if variant == 1 else 700)
    im.alpha_composite(g, (-60 if variant == 1 else -90, H - g.height + 10))
    T.hero(im, "now_roar", 560, 430, 170)
    d = ImageDraw.Draw(im); d.line([(560, 0), (460, H)], fill=T.WHITE, width=10)
    year(im, (130, 80), "2022", (60, 64, 74), (230, 232, 238))
    year(im, (1150, 520), "2026", T.GREEN, T.INK)
    T.label(im, (215, 640), "10 GOALS", T.P(62), (230, 232, 238), T.INK, pad=16)
    T.label(im, (1020, 640), "TOP SCORER", T.P(72), T.GREEN if variant == 1 else T.WHITE, T.INK, pad=18)
    T.glow(im, (700, 120), "HOW?", T.P(130), T.WHITE if variant == 1 else T.GREEN, T.GREEN, r=28)
    T.logo(im)
    return im

for v in (1, 2):
    p = T.OUT + f"thumb-v3-C{v}.jpg"; split(v).convert("RGB").save(p, quality=94); print(p)
