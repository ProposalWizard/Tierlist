"""More of D3 (Harry 8 Dec: "the one with the HOW behind him is amazing, give me more options of that").
A giant HOW? behind the players, five takes on colour, size and how much text sits on top.
    python3 thumbs5.py -> .recordings/v32long/thumb-v5-E{1..5}.jpg"""
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import thumbs2 as T
from thumbs3 import mono, year
from thumbs4 import ground, people, arrow
W, H = T.W, T.H

def big_word(im, t, cx, cy, size, stops, rim=(70, 26, 0), outline_only=False, glow=None):
    f = T.P(size); m = Image.new("L", (W, H)); ImageDraw.Draw(m).text((cx, cy), t, font=f, fill=255, anchor="mm")
    r = Image.new("L", (W, H)); ImageDraw.Draw(r).text((cx, cy), t, font=f, fill=255, anchor="mm", stroke_width=8, stroke_fill=255)
    if glow:
        g = Image.new("RGBA", (W, H), glow + (0,)); g.putalpha(r.filter(ImageFilter.GaussianBlur(30)).point(lambda v: v * 150 // 255)); im.alpha_composite(g)
    im.paste(Image.new("RGBA", (W, H), rim + (255,)), (0, 0), r)
    if outline_only:
        im.paste(Image.new("RGBA", (W, H), (0, 0, 0, 0)), (0, 0), m) if False else None
        inner = Image.new("RGBA", (W, H), (30, 10, 30, 255)); im.paste(inner, (0, 0), m); return
    bb = m.getbbox(); grad = Image.new("RGBA", (W, H)); gd = ImageDraw.Draw(grad)
    for y in range(bb[1], bb[3] + 1):
        k = (y - bb[1]) / max(1, bb[3] - bb[1])
        for (k0, c0), (k1, c1) in zip(stops, stops[1:]):
            if k0 <= k <= k1: u = (k - k0) / (k1 - k0); col = tuple(int(a + (b - a) * u) for a, b in zip(c0, c1)); break
        gd.line([(0, y), (W, y)], fill=col + (255,))
    im.paste(grad, (0, 0), m)

GOLD = [(0, (255, 246, 170)), (0.45, (255, 205, 40)), (0.6, (255, 176, 0)), (1, (214, 100, 0))]
GREEN = [(0, (180, 255, 190)), (0.5, (52, 208, 88)), (1, (10, 120, 50))]
FLAT_GOLD = [(0, (255, 190, 30)), (1, (255, 190, 30))]

def labels(im, full=True):
    year(im, (130, 80), "2022", (60, 64, 74), (230, 232, 238)); year(im, (1150, 520), "2026", T.GREEN, T.INK)
    if full:
        T.label(im, (215, 640), "10 GOALS", T.P(62), (230, 232, 238), T.INK, pad=16); T.label(im, (1020, 640), "TOP SCORER", T.P(72), T.WHITE, T.INK, pad=18)

def make(kind):
    im = ground() if kind != "E5" else T.base(cx=760, tint=(96, 22, 64))
    if kind == "E1": big_word(im, "HOW?", 650, 250, 340, GOLD, glow=(255, 170, 0))
    if kind == "E2": big_word(im, "HOW?", 650, 250, 340, GREEN, rim=(8, 40, 20), glow=(52, 208, 88))
    if kind == "E3": big_word(im, "HOW?", 650, 250, 340, GOLD, rim=(255, 196, 40), outline_only=True)
    if kind == "E4": big_word(im, "HOW?", 640, 300, 400, GOLD, glow=(255, 170, 0))
    if kind == "E5": big_word(im, "HOW?", 640, 260, 380, GOLD, glow=(255, 170, 0))
    people(im, line=kind not in ("E5",))
    if kind == "E4":
        year(im, (130, 80), "2022", (60, 64, 74), (230, 232, 238)); year(im, (1150, 520), "2026", T.GREEN, T.INK)
        band = Image.new("RGBA", (W, 110), (8, 10, 16, 230)); im.alpha_composite(band, (0, H - 110))
        T.label(im, (330, H - 55), "10 GOALS", T.P(50), (230, 232, 238), T.INK, pad=12); arrow(im, 500, 640, H - 55)
        T.label(im, (900, H - 55), "TOP SCORER", T.P(56), T.GREEN, T.INK, pad=12)
    else:
        labels(im)
    T.logo(im, x1=1268, y=14)
    return im

for k in ("E1", "E2", "E3", "E4", "E5"):
    p = T.OUT + f"thumb-v5-{k}.jpg"; make(k).convert("RGB").save(p, quality=94); print(p)
