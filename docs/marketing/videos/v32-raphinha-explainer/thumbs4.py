"""Thumbnail C, round 4 (Harry 8 Dec: "still don't really think the HOW is good, let's fit it in better").
Same 2022 v 2026 split; three ways to place HOW?:
  D1  a tilted sticker sitting on the split line (the question IS the gap between the two)
  D2  the story read along the bottom: 10 GOALS -> HOW? -> TOP SCORER
  D3  a giant HOW? behind both players, half hidden by them (editorial poster)
    python3 thumbs4.py -> .recordings/v32long/thumb-v4-D{1,2,3}.jpg"""
from PIL import Image, ImageDraw, ImageFilter
import thumbs2 as T
from thumbs3 import mono, year
W, H = T.W, T.H
GOLD = (255, 190, 30)

def ground():
    left = Image.new("RGBA", (W, H), (28, 30, 36, 255)); right = T.base(cx=960, tint=(90, 20, 60))
    mask = Image.new("L", (W, H), 0); ImageDraw.Draw(mask).polygon([(0, 0), (560, 0), (460, H), (0, H)], fill=255)
    return Image.composite(left, right, mask)

def people(im, line=True):
    g = mono("raph_sign_src", 700); im.alpha_composite(g, (-90, H - g.height + 10))
    T.hero(im, "now_roar", 560, 430, 170)
    if line: ImageDraw.Draw(im).line([(560, 0), (460, H)], fill=T.WHITE, width=10)

def sticker(im, cx, cy, t, size, fill, ink, angle):
    f = T.P(size); d = ImageDraw.Draw(im); bb = d.textbbox((0, 0), t, font=f); w, h = bb[2] - bb[0], bb[3] - bb[1]
    s = Image.new("RGBA", (w + 80, h + 70)); sd = ImageDraw.Draw(s)
    sd.rounded_rectangle([6, 6, s.width - 6, s.height - 6], 22, fill=fill, outline=T.WHITE, width=6)
    sd.text((s.width / 2, s.height / 2), t, font=f, fill=ink, anchor="mm")
    s = s.rotate(angle, expand=True, resample=Image.BICUBIC)
    sh = Image.new("RGBA", im.size); shm = Image.new("RGBA", s.size, (0, 0, 0, 170)); shm.putalpha(s.getchannel("A").point(lambda v: v * 170 // 255))
    sh.alpha_composite(shm, (int(cx - s.width / 2) + 10, int(cy - s.height / 2) + 14)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
    im.alpha_composite(s, (int(cx - s.width / 2), int(cy - s.height / 2)))

def arrow(im, x0, x1, y, col=T.WHITE):
    d = ImageDraw.Draw(im); d.line([(x0, y), (x1 - 20, y)], fill=col, width=10); d.polygon([(x1 - 26, y - 22), (x1 + 6, y), (x1 - 26, y + 22)], fill=col)

out = {}
# D1: HOW? as a sticker on the split line
im = ground(); people(im)
year(im, (130, 80), "2022", (60, 64, 74), (230, 232, 238)); year(im, (1150, 520), "2026", T.GREEN, T.INK)
T.label(im, (215, 640), "10 GOALS", T.P(62), (230, 232, 238), T.INK, pad=16); T.label(im, (1020, 640), "TOP SCORER", T.P(72), T.WHITE, T.INK, pad=18)
sticker(im, 505, 345, "HOW?", 118, T.GREEN, T.INK, 8); T.logo(im); out["D1"] = im

# D2: the story along the bottom: 10 GOALS -> HOW? -> TOP SCORER
im = ground(); people(im)
year(im, (130, 80), "2022", (60, 64, 74), (230, 232, 238)); year(im, (1150, 175), "2026", T.GREEN, T.INK)
band = Image.new("RGBA", (W, 150), (8, 10, 16, 235)); im.alpha_composite(band, (0, H - 150))
T.label(im, (170, H - 75), "10 GOALS", T.P(54), (230, 232, 238), T.INK, pad=14); arrow(im, 330, 430, H - 75)
T.glow(im, (580, H - 78), "HOW?", T.P(96), T.GREEN, T.GREEN, r=22); arrow(im, 730, 830, H - 75)
T.label(im, (1050, H - 75), "TOP SCORER", T.P(60), T.GREEN, T.INK, pad=14); T.logo(im); out["D2"] = im

# D3: a giant HOW? behind both players
im = ground(); d = ImageDraw.Draw(im)
f = T.P(330); d.text((660, 210), "HOW?", font=f, fill=GOLD, anchor="mm", stroke_width=6, stroke_fill=(60, 22, 0))
people(im, line=False)
year(im, (130, 80), "2022", (60, 64, 74), (230, 232, 238)); year(im, (1150, 520), "2026", T.GREEN, T.INK)
T.label(im, (215, 640), "10 GOALS", T.P(62), (230, 232, 238), T.INK, pad=16); T.label(im, (1020, 640), "TOP SCORER", T.P(72), T.WHITE, T.INK, pad=18)
T.logo(im, y=H - 112) if False else T.logo(im, x1=1268, y=14); out["D3"] = im

for k, im in out.items():
    p = T.OUT + f"thumb-v4-{k}.jpg"; im.convert("RGB").save(p, quality=94); print(p)
