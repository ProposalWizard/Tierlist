"""YouTube thumbnail v2 (research 7 Dec 2026: brighter, green pitch, one red circle, a yellow arrow, 2 words, optional presenter face).
python3 yt_thumb2.py <out.jpg> <hero.png> "<WORDS>" [face.png] [foot_x,foot_y in hero px]"""
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../v31-cunha-slip")); os.environ.setdefault("V31", "A")
import build7 as B
W, H = 1280, 720
YEL = (255, 214, 0)
def pitch():
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    for i in range(0, W, 160): d.rectangle([i, 0, i + 80, H], fill=(58, 168, 72)); d.rectangle([i + 80, 0, i + 160, H], fill=(50, 152, 64))
    g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).ellipse([-300, -200, 900, 900], fill=90)
    im = Image.composite(Image.new("RGB", (W, H), (150, 220, 140)), im, g.filter(ImageFilter.GaussianBlur(160)))
    v = Image.new("L", (W, H), 0); ImageDraw.Draw(v).rectangle([0, 0, W, H], outline=120, width=90)
    return Image.composite(Image.new("RGB", (W, H), (20, 60, 25)), im, v.filter(ImageFilter.GaussianBlur(70))).convert("RGBA")
def thumb(out, hero, words, face=None, foot=(476, 1290)):
    im = pitch()
    Hc = Image.open(hero).convert("RGBA"); s = 760 / Hc.height
    Hc = Hc.resize((int(Hc.width * s), int(Hc.height * s)), Image.LANCZOS); Hc = B.outline2(Hc, 10)
    hx, hy = -10, H - Hc.height + 60
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sh.alpha_composite(Hc, (hx + 14, hy + 14))
    a = np.array(sh); a[..., :3] = 0; a[..., 3] = (a[..., 3] * 0.45).astype(np.uint8)
    im.alpha_composite(Image.fromarray(a).filter(ImageFilter.GaussianBlur(10))); im.alpha_composite(Hc, (hx, hy))
    d = ImageDraw.Draw(im)
    fx, fy = hx + 10 + int(foot[0] * s), hy + 10 + int(foot[1] * s)
    fy = min(fy, H - 60)
    d.ellipse([fx - 78, fy - 52, fx + 78, fy + 52], outline=(235, 30, 40), width=12)
    # curved yellow arrow: the lean, from the hip out past the planted foot
    pts = [(fx + 170 + 120 * math.cos(t), fy - 260 + 200 * math.sin(t)) for t in np.linspace(-1.1, 1.3, 30)]
    d.line(pts, fill=(0, 0, 0), width=24, joint="curve"); d.line(pts, fill=YEL, width=14, joint="curve")
    (x1, y1), (x2, y2) = pts[-2], pts[-1]; ang = math.atan2(y2 - y1, x2 - x1)
    tip = [(x2 + 34 * math.cos(ang), y2 + 34 * math.sin(ang)), (x2 + 28 * math.cos(ang + 2.4), y2 + 28 * math.sin(ang + 2.4)), (x2 + 28 * math.cos(ang - 2.4), y2 + 28 * math.sin(ang - 2.4))]
    d.polygon(tip, fill=YEL, outline=(0, 0, 0))
    if face:
        F = Image.open(face).convert("RGBA"); s2 = 430 / F.height; F = F.resize((int(F.width * s2), int(F.height * s2)), Image.LANCZOS)
        F = B.outline2(F, 8); im.alpha_composite(F, (W - F.width + 20, H - F.height + 20))
    # words, top right, black on yellow, slight tilt
    f = B.PX(120); bb = d.textbbox((0, 0), words, font=f)
    while bb[2] - bb[0] > 560: f = B.PX(f.size - 6); bb = d.textbbox((0, 0), words, font=f)
    L = Image.new("RGBA", (bb[2] - bb[0] + 70, bb[3] - bb[1] + 56), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    dl.rectangle([8, 8, L.width - 1, L.height - 1], fill=(0, 0, 0, 200)); dl.rectangle([0, 0, L.width - 9, L.height - 9], fill=YEL)
    dl.text((30 - bb[0], 22 - bb[1]), words, font=f, fill=(12, 12, 12)); L = L.rotate(3, expand=True, resample=Image.BICUBIC)
    im.alpha_composite(L, (W - L.width - 30, 40))
    im.convert("RGB").save(out, quality=95)
    print(out, "brightness", round(np.asarray(im.convert("L")).mean()))
if __name__ == "__main__":
    a = sys.argv; thumb(a[1], a[2], a[3], a[4] if len(a) > 4 and a[4] != "-" else None)
