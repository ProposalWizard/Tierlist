"""v36's Golden Boot, drawn here (no third-party image): a gold football boot in side view on a black plinth.
    python3 boot.py   ->  .recordings/v36/golden_boot.png (transparent, 1000 wide)"""
import os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
REPO = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + "/../../../.."); OUT = REPO + "/.recordings/v36/golden_boot.png"
K = 3; W, H = 1000 * K, 700 * K

def smooth(pts, n=16, closed=True):
    """Catmull-Rom through the points, so the outline is one smooth curve."""
    P = [np.array(p, float) * K for p in pts]; out = []; m = len(P)
    rng = range(m) if closed else range(m - 1)
    for i in rng:
        p0, p1, p2, p3 = P[(i - 1) % m], P[i], P[(i + 1) % m], P[(i + 2) % m]
        if not closed: p0 = P[max(i - 1, 0)]; p3 = P[min(i + 2, m - 1)]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(tuple(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)))
    return out

def mask(poly):
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon(poly, fill=255); return m

def gold(m, top=(255, 236, 150), mid=(236, 176, 40), bot=(130, 80, 10), streak=True):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); bb = m.getbbox(); y0, y1 = bb[1], bb[3]
    v = np.clip((yy - y0) / max(1, y1 - y0), 0, 1)[..., None]
    top, mid, bot = (np.array(c, np.float32) for c in (top, mid, bot))
    col = np.where(v < 0.45, top + (mid - top) * (v / 0.45), mid + (bot - mid) * ((v - 0.45) / 0.55))
    if streak:   # diagonal shine bands, like polished metal
        s = np.sin((xx * 0.9 + yy * 1.6) / (95 * K)) ; col = col * (1 + 0.16 * s[..., None])
        hl = np.exp(-(((xx * 0.55 + yy) - 0.55 * 430 * K - 300 * K) / (26 * K)) ** 2)[..., None]; col = col + 120 * hl
    im = Image.fromarray(col.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA"); im.putalpha(m)
    # darker edges (inner shadow) so it reads as a solid object
    e = Image.fromarray((255 - np.array(m.filter(ImageFilter.GaussianBlur(14 * K)))).astype(np.uint8)); e = Image.fromarray((np.array(e) * (np.array(m) / 255)).astype(np.uint8))
    sh = Image.new("RGBA", (W, H), (90, 50, 0, 0)); sh.putalpha(e.point(lambda q: min(255, q * 2) * 150 // 255)); im.alpha_composite(sh)
    return im

im = Image.new("RGBA", (W, H))
# ---- plinth: black, a gold band
pl = [(300 * K, 536 * K), (700 * K, 536 * K), (740 * K, 680 * K), (260 * K, 680 * K)]
plm = mask(pl); yy = np.mgrid[0:H, 0:W][0].astype(np.float32)
pc = (np.array((60, 60, 70), np.float32) * (1 - np.clip((yy - 536 * K) / (144 * K), 0, 1))[..., None] + 8).clip(0, 255)
p = Image.fromarray(pc.astype(np.uint8), "RGB").convert("RGBA"); p.putalpha(plm); im.alpha_composite(p)
band = mask([(278 * K, 595 * K), (722 * K, 595 * K), (728 * K, 620 * K), (272 * K, 620 * K)]); im.alpha_composite(gold(band, streak=False))
ImageDraw.Draw(im).line([(302 * K, 538 * K), (698 * K, 538 * K)], fill=(150, 150, 165, 255), width=3 * K)
# ---- the boot (toe to the right)
up = smooth([(160, 474), (128, 420), (120, 340), (134, 268), (170, 246), (250, 262), (330, 268), (370, 232), (408, 214),
             (440, 236), (520, 272), (610, 312), (700, 348), (790, 374), (870, 396), (922, 428), (916, 466), (860, 482), (500, 486), (200, 488)])
um = mask(up)
# sole: a darker band under the upper, and the studs
sole = smooth([(140, 470), (500, 480), (880, 470), (926, 456), (922, 490), (860, 502), (500, 504), (160, 502), (132, 488)])
sm = mask(sole)
st = Image.new("L", (W, H), 0); sd = ImageDraw.Draw(st)
for x, w_ in ((170, 44), (250, 40), (560, 36), (650, 36), (740, 36), (820, 34)):
    sd.polygon([((x - w_ / 2) * K, 498 * K), ((x + w_ / 2) * K, 498 * K), ((x + w_ / 2 - 8) * K, 537 * K), ((x - w_ / 2 + 8) * K, 537 * K)], fill=255)
im.alpha_composite(gold(st, top=(220, 160, 40), mid=(170, 110, 20), bot=(110, 65, 5), streak=False))
im.alpha_composite(gold(um))
im.alpha_composite(gold(sm, top=(200, 140, 30), mid=(160, 100, 15), bot=(90, 55, 5), streak=False))
d = ImageDraw.Draw(im)
# the collar opening and the tongue
col = smooth([(160, 270), (190, 258), (260, 272), (330, 278), (358, 258), (330, 290), (250, 288), (180, 286)])
d.polygon(col, fill=(70, 38, 0, 255))
# a curved stripe along the side
stripe = smooth([(230, 450), (330, 380), (470, 330), (600, 350), (470, 360), (350, 415), (262, 462)])
o = Image.new("RGBA", (W, H)); ImageDraw.Draw(o).polygon(stripe, fill=(255, 246, 200, 140)); o.putalpha(Image.fromarray(np.minimum(np.array(o.getchannel("A")), np.array(um)))); im.alpha_composite(o)
# lace eyelets and laces along the top
L = [(398 + 30 * k, 240 + 15 * k) for k in range(6)]
for k, (x, y) in enumerate(L):
    d.line([((x - 22) * K, (y + 12) * K), ((x + 18) * K, (y - 14) * K)], fill=(255, 250, 225, 255), width=9 * K)
    d.ellipse([(x - 30) * K, (y + 7) * K, (x - 18) * K, (y + 19) * K], fill=(90, 50, 0, 255))
# a soft white glint on the toe and the heel
g = Image.new("RGBA", (W, H)); gd = ImageDraw.Draw(g)
gd.ellipse([800 * K, 392 * K, 880 * K, 420 * K], fill=(255, 255, 240, 170)); gd.ellipse([134 * K, 300 * K, 152 * K, 400 * K], fill=(255, 255, 240, 120))
im.alpha_composite(g.filter(ImageFilter.GaussianBlur(6 * K)))
im = im.resize((W // K, H // K), Image.LANCZOS); im = im.crop(im.getbbox()); os.makedirs(os.path.dirname(OUT), exist_ok=True); im.save(OUT)
print(OUT, im.size)
