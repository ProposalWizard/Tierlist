"""Thumbnails + Shorts cover for "Why Does Haaland Barely Touch the Ball?" (Harry, 9 Dec 2026: heat maps, the
question mark, the reveal). Real Haaland cut-outs + our own drawn touch map. "24 touches" is NOT CHECKED yet.
python3 thumbs.py  ->  .recordings/v43/thumb_{H1,H2,H3}.jpg, thumbs.jpg, short_cover.jpg"""
import sys; sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/_shared")
import yt_thumb3 as T
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = T.W, T.H; R = "/home/user/Tierlist/.recordings/v43/"; PH = "/home/user/Tierlist/.recordings/statics/photos/"
SCREAM = PH + "cut_haaland_scream.png"; FISTS = PH + "cut_haaland_fists.png"
def txt(im, s, x, y, size, fill=(255, 255, 255), anchor="la", stroke=10):
    ImageDraw.Draw(im).text((x, y), s, font=T.B.PX(size), fill=fill, stroke_width=stroke, stroke_fill=(0, 0, 0), anchor=anchor)
def half_pitch(w, h, heat=None, dots=(), goal_dot=None):
    """Top-down attacking half: goal at the top. heat: list of (x, y, r, strength) in 0-1 coords; dots: touches."""
    P = Image.new("RGBA", (w, h), (34, 120, 52, 255)); d = ImageDraw.Draw(P)
    for i in range(0, h, h // 8): d.rectangle([0, i, w, i + h // 16], fill=(38, 132, 58, 255))
    L = (235, 245, 235, 255); lw = max(4, w // 140)
    d.rectangle([lw, lw, w - lw, h - lw], outline=L, width=lw)
    d.rectangle([w * .2, lw, w * .8, h * .3], outline=L, width=lw); d.rectangle([w * .37, lw, w * .63, h * .11], outline=L, width=lw)
    d.arc([w * .38, h * .2, w * .62, h * .38], 20, 160, fill=L, width=lw); d.arc([w * .3, h * .82, w * .7, h * 1.18], 180, 360, fill=L, width=lw)
    d.rectangle([w * .43, 0, w * .57, lw * 2], fill=L)
    if heat:
        g = np.zeros((h, w)); yy, xx = np.mgrid[0:h, 0:w]
        for (x, y, r, k) in heat: g += k * np.exp(-((xx - x * w) ** 2 + (yy - y * h) ** 2) / (2 * (r * w) ** 2))
        g = np.clip(g, 0, 1); col = np.zeros((h, w, 4), np.uint8)
        col[..., 0] = 255; col[..., 1] = (220 * (1 - g)).astype(np.uint8); col[..., 2] = 30; col[..., 3] = (235 * g).astype(np.uint8)
        P.alpha_composite(Image.fromarray(col))
    for (x, y) in dots: d.ellipse([x * w - 13, y * h - 13, x * w + 13, y * h + 13], fill=(255, 255, 255), outline=(0, 0, 0), width=4)
    if goal_dot:
        x, y = goal_dot; d.ellipse([x * w - 26, y * h - 26, x * w + 26, y * h + 26], fill=(255, 214, 0), outline=(0, 0, 0), width=6)
    return T.B.outline2(T.pad(P, 12), 8)
TOUCHES = [(.5, .55), (.42, .6), (.6, .48), (.3, .7), (.55, .75), (.7, .62), (.48, .42), (.36, .5), (.64, .35), (.5, .9), (.25, .45), (.75, .8)]
def dark():
    im = Image.new("RGBA", (W, H), (12, 18, 28, 255)); g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).ellipse([700, -100, 1400, 800], fill=255)
    im.paste(Image.composite(Image.new("RGB", (W, H), (60, 120, 190)), Image.new("RGB", (W, H), (12, 18, 28)), g.filter(ImageFilter.GaussianBlur(160)))); return im
def H1():
    """The number, and the map that proves it: a few dots, one gold one in the six-yard box (the goal)."""
    im = dark(); P = half_pitch(470, 560, dots=TOUCHES, goal_dot=(.46, .07)); P = P.rotate(4, expand=True, resample=Image.BICUBIC); T.shadowed(im, P, 40, 130)
    S, _ = T.cut(SCREAM, 720, 8); T.shadowed(im, S, W - S.width + 120, H - S.height + 20)
    T.label(im, "24 TOUCHES", 30, 22, 640, size=96, anchor="tl", tilt=-2); txt(im, "1 GOAL", 560, 660, 84, (255, 214, 0), "la"); return im
def H2():
    """The heat map is empty everywhere... except the six-yard box."""
    im = dark(); P = half_pitch(560, 660, heat=[(.5, .07, .07, 1.2), (.45, .12, .05, .6)]); T.shadowed(im, P, 30, 40)
    S, _ = T.cut(FISTS, 700, 8); T.shadowed(im, S, W - S.width + 60, H - S.height + 20)
    T.label(im, "HE'S HIDING", W - 30, 22, 560, size=96, anchor="tr", tilt=2)
    ImageDraw.Draw(im).line([(420, 130), (338, 85)], fill=(255, 214, 0), width=10); return im
def H3():
    """The mystery: Haaland on the left, a big '?' and the question."""
    im = dark(); S, _ = T.cut(SCREAM, 760, 8); T.shadowed(im, S, -160, H - S.height + 20)
    txt(im, "?", 980, 400, 520, (255, 214, 0), "mm", 18)
    T.label(im, "WHERE IS HE?", W - 30, 22, 560, size=88, anchor="tr", tilt=-2); return im
def short_cover():
    Wc, Hc = 1080, 1920; im = Image.new("RGBA", (Wc, Hc), (12, 18, 28, 255))
    P = half_pitch(800, 940, heat=[(.5, .07, .07, 1.2), (.45, .12, .05, .6)]); im.alpha_composite(P, ((Wc - P.width) // 2, 330))
    S, _ = T.cut(SCREAM, 760, 10); im.alpha_composite(S, ((Wc - S.width) // 2 + 60, Hc - S.height + 30))
    d = ImageDraw.Draw(im)
    d.text((540, 1290), "WHY HAALAND BARELY", font=T.B.PX(78), fill=(255, 255, 255), stroke_width=12, stroke_fill=(0, 0, 0), anchor="mm")
    d.text((540, 1390), "TOUCHES THE BALL", font=T.B.PX(92), fill=(255, 214, 0), stroke_width=12, stroke_fill=(0, 0, 0), anchor="mm")
    return im
out = []
for n, f in (("H1", H1), ("H2", H2), ("H3", H3)):
    p = R + f"thumb_{n}.jpg"; T.save(f(), p); out.append(p)
T.save(short_cover(), R + "short_cover.jpg")
s = Image.new("RGB", (3 * 640 + 20, 360 + 190), (40, 40, 40))
for i, p in enumerate(out):
    t = Image.open(p); s.paste(t.resize((640, 360)), (i * 650, 0)); s.paste(t.resize((320, 180)), (i * 650, 370))
s.save(R + "thumbs.jpg"); print(R + "thumbs.jpg")
