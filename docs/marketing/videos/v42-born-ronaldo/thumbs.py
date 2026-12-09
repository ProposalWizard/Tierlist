"""Thumbnails + Shorts cover for "What If You Were Born as Cristiano Ronaldo?" (Harry, 9 Dec 2026).
The 'Born in Lore' pattern (their top 4 videos, 1.5M-7M views): AGE 0 baby on the left, the adult on the right,
one dark stakes word. Our own art: a cartoon baby (Higgsfield) + the real photo cut-out. Stakes words must be checked.
python3 thumbs.py  ->  .recordings/v42/thumb_{R1,R2,R3}.jpg, thumbs.jpg, short_cover.jpg"""
import sys; sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/_shared")
import yt_thumb3 as T
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = T.W, T.H; R = "/home/user/Tierlist/.recordings/v42/"
BABY = R + "raw/baby1.png"; ADULT = R + "raw/ronaldo_por.png"
RED = (255, 72, 40)
def txt(im, s, x, y, size, fill=(255, 255, 255), anchor="la", stroke=10):
    d = ImageDraw.Draw(im); d.text((x, y), s, font=T.B.PX(size), fill=fill, stroke_width=stroke, stroke_fill=(0, 0, 0), anchor=anchor)
def stage(adult_h=820, cut=0.47):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    # right: dark stadium night, gold glow behind him
    bg = Image.new("RGB", (W, H), (14, 10, 22)); g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).ellipse([600, -120, 1400, 760], fill=255)
    bg = Image.composite(Image.new("RGB", (W, H), (150, 40, 30)), bg, g.filter(ImageFilter.GaussianBlur(140))); im.paste(bg)
    A, _ = T.cut(ADULT, adult_h, 8); T.shadowed(im, A, W - A.width + 60, 150)
    # left: the cartoon baby, cut on a diagonal
    B0 = Image.open(BABY).convert("RGB"); s = H / B0.height * 0.98; B0 = B0.resize((int(B0.width * s), int(B0.height * s)), Image.LANCZOS)
    left = Image.new("RGBA", (W, H)); left.paste(B0, (-95, 22))
    m = Image.new("L", (W, H), 0); x0 = int(W * cut); ImageDraw.Draw(m).polygon([(0, 0), (x0 + 70, 0), (x0 - 70, H), (0, H)], fill=255)
    im.paste(left, (0, 0), m); ImageDraw.Draw(im).line([(x0 + 70, 0), (x0 - 70, H)], fill=(255, 255, 255), width=12)
    txt(im, "AGE 0", 34, H - 30, 92, anchor="ld"); return im
def R1():
    im = stage(); T.label(im, "ALONE AT 12", W - 30, 22, 600, size=92, anchor="tr", tilt=-2); return im
def R2():
    im = stage(); txt(im, "HEART SURGERY", W - 30, 30, 84, RED, "ra"); return im
def R3():
    im = stage(); txt(im, "AGE 41", W - 34, H - 30, 92, anchor="rd"); T.label(im, "WHAT HAPPENED?", W - 30, 22, 600, size=80, anchor="tr", tilt=-2); return im
def short_cover():
    """9:16, the same before/after stacked: baby on top, him below. Text inside the 4:5 grid crop (y 285-1635)."""
    Wc, Hc = 1080, 1920; im = Image.new("RGBA", (Wc, Hc), (14, 10, 22, 255))
    B0 = Image.open(BABY).convert("RGB").resize((1080, 1080), Image.LANCZOS); top = Image.new("RGBA", (Wc, Hc)); top.paste(B0, (0, 0))
    m = Image.new("L", (Wc, Hc), 0); ImageDraw.Draw(m).polygon([(0, 0), (Wc, 0), (Wc, 900), (0, 1020)], fill=255); im.paste(top, (0, 0), m)
    ImageDraw.Draw(im).line([(0, 1020), (Wc, 900)], fill=(255, 255, 255), width=14)
    A, _ = T.cut(ADULT, 720, 10); im.alpha_composite(A, ((Wc - A.width) // 2, 1250))
    d = ImageDraw.Draw(im)
    d.text((50, 880), "AGE 0", font=T.B.PX(120), fill=(255, 255, 255), stroke_width=12, stroke_fill=(0, 0, 0), anchor="ld")
    d.text((540, 1080), "WHAT IF YOU WERE", font=T.B.PX(70), fill=(255, 255, 255), stroke_width=10, stroke_fill=(0, 0, 0), anchor="mm")
    d.text((540, 1180), "BORN AS RONALDO?", font=T.B.PX(92), fill=(255, 214, 0), stroke_width=12, stroke_fill=(0, 0, 0), anchor="mm")
    return im
out = []
for n, f in (("R1", R1), ("R2", R2), ("R3", R3)):
    p = R + f"thumb_{n}.jpg"; T.save(f(), p); out.append(p)
T.save(short_cover(), R + "short_cover.jpg")
s = Image.new("RGB", (3 * 640 + 20, 360 + 190), (40, 40, 40))
for i, p in enumerate(out):
    t = Image.open(p); s.paste(t.resize((640, 360)), (i * 650, 0)); s.paste(t.resize((320, 180)), (i * 650, 370))
s.save(R + "thumbs.jpg"); print(R + "thumbs.jpg")
