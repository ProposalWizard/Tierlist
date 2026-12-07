"""YouTube thumbnail v2 (research 7 Dec 2026: brighter, green pitch, one red circle, a yellow arrow, 2 words, optional presenter face; "|" splits the words into lines).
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
    hx, hy = -10, H - Hc.height + 10
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sh.alpha_composite(Hc, (hx + 14, hy + 14))
    a = np.array(sh); a[..., :3] = 0; a[..., 3] = (a[..., 3] * 0.45).astype(np.uint8)
    im.alpha_composite(Image.fromarray(a).filter(ImageFilter.GaussianBlur(10))); im.alpha_composite(Hc, (hx, hy))
    d = ImageDraw.Draw(im)
    fx, fy = hx + 10 + int(foot[0] * s), hy + 10 + int(foot[1] * s)
    fy = min(fy, H - 60)
    d.ellipse([fx - 78, fy - 52, fx + 78, fy + 52], outline=(235, 30, 40), width=12)
    if face:
        F = Image.open(face).convert("RGBA"); s2 = 430 / F.height; F = F.resize((int(F.width * s2), int(F.height * s2)), Image.LANCZOS)
        F = B.outline2(F, 8); im.alpha_composite(F, (W - F.width + 20, H - F.height + 20))
    # words, top right, black on yellow, slight tilt; two lines when there is no face (more room, bigger)
    lines = words.split("|"); f = B.PX(150 if not face else 120); dd = ImageDraw.Draw(Image.new("L", (1, 1)))
    def size(f): bbs = [dd.textbbox((0, 0), ln, font=f) for ln in lines]; return bbs, max(b[2] - b[0] for b in bbs), sum(b[3] - b[1] for b in bbs) + 24 * (len(lines) - 1)
    bbs, tw, th = size(f)
    while tw > (600 if not face else 560): f = B.PX(f.size - 6); bbs, tw, th = size(f)
    L = Image.new("RGBA", (tw + 70, th + 56), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    dl.rectangle([8, 8, L.width - 1, L.height - 1], fill=(0, 0, 0, 200)); dl.rectangle([0, 0, L.width - 9, L.height - 9], fill=YEL)
    y = 22
    for ln, bb in zip(lines, bbs): dl.text((30 - bb[0], y - bb[1]), ln, font=f, fill=(12, 12, 12)); y += bb[3] - bb[1] + 24
    L = L.rotate(3, expand=True, resample=Image.BICUBIC); bx, by = W - L.width - 40, 60
    im.alpha_composite(L, (bx, by))
    # one curved yellow arrow from the words, under the kicking boot, into the circled foot
    d = ImageDraw.Draw(im); P0 = (bx + L.width * 0.45, by + L.height + 5); P1 = (W - 300, H + 40); P2 = (fx + 92, fy + 12)
    pts = [((1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0], (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1]) for t in np.linspace(0, 0.93, 40)]
    d.line(pts, fill=(0, 0, 0), width=26, joint="curve"); d.line(pts, fill=YEL, width=16, joint="curve")
    (ax, ay), (ex, ey) = pts[-3], pts[-1]; ang = math.atan2(ey - ay, ex - ax)
    tip = [(ex + 34 * math.cos(ang), ey + 34 * math.sin(ang)), (ex + 26 * math.cos(ang + 2.0), ey + 26 * math.sin(ang + 2.0)), (ex + 26 * math.cos(ang - 2.0), ey + 26 * math.sin(ang - 2.0))]
    d.polygon(tip, fill=YEL, outline=(0, 0, 0), width=4)
    im.convert("RGB").save(out, quality=95)
    print(out, "brightness", round(np.asarray(im.convert("L")).mean()))
if __name__ == "__main__":
    a = sys.argv; thumb(a[1], a[2], a[3], a[4] if len(a) > 4 and a[4] != "-" else None)
