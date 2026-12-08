"""YouTube thumbnails for the v32 long video (1280x720). python3 thumbs.py -> .recordings/v32long/thumb-{A,B,C}.jpg
Plain near-black, the real cut-out (kept in .recordings, never git), one big idea in huge type, one green accent."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
REC = "/home/user/Tierlist/.recordings/"; OUT = REC + "v32long/"; FT = REC + "fonts/"
W, H = 1280, 720; GREEN = (52, 208, 88); BG = (10, 12, 16); GREY = (120, 126, 138); WHITE = (255, 255, 255)
def P(n, w="ExtraBold"): return ImageFont.truetype(FT + f"Poppins-{w}.ttf", n)
def base():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - 330) / 700) ** 2 + ((yy - 330) / 600) ** 2).clip(0, 1)[..., None]
    col = np.array((34, 40, 52), np.float32) * (1 - r) + np.array(BG, np.float32) * r
    return Image.fromarray(col.astype("uint8")).convert("RGBA")
def hero(im, h=1180, x=-80, y=30):
    c = Image.open(REC + "v32/photos/cut_raphinha_raw.png").convert("RGBA"); c = c.crop(c.getbbox())
    c = c.resize((int(c.width * h / c.height), h), Image.LANCZOS)
    a = np.array(c); a[..., 3] = np.where(a[..., 3] > 10, a[..., 3], 0); c = Image.fromarray(a)
    ol = Image.new("RGBA", c.size, WHITE + (0,)); m = c.getchannel("A").filter(ImageFilter.MaxFilter(13)); ol.putalpha(m)
    sh = Image.new("RGBA", im.size); sh.alpha_composite(Image.new("RGBA", c.size, (0, 0, 0, 0)), (0, 0))
    g = Image.new("RGBA", im.size); gm = Image.new("RGBA", c.size, (0, 0, 0, 255)); gm.putalpha(m)
    g.alpha_composite(gm, (x + 14, y + 18)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(18)))
    im.alpha_composite(ol, (x, y)); im.alpha_composite(c, (x, y))
def glow(im, xy, t, f, fill, gc, r=26, anchor="mm"):
    g = Image.new("RGBA", im.size); ImageDraw.Draw(g).text(xy, t, font=f, fill=gc + (220,), anchor=anchor)
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(r))); ImageDraw.Draw(im).text(xy, t, font=f, fill=fill, anchor=anchor)
def label(im, xy, t, f, fill, ink, pad=18, anchor="mm"):
    d = ImageDraw.Draw(im); bb = d.textbbox(xy, t, font=f, anchor=anchor)
    d.rectangle([bb[0] - pad, bb[1] - pad * 0.7, bb[2] + pad, bb[3] + pad * 0.7], fill=fill); d.text(xy, t, font=f, fill=ink, anchor=anchor)
def brand(im):
    ImageDraw.Draw(im).text((W - 30, 46), "KNOWITBALL", font=P(26, "Bold"), fill=(150, 156, 166), anchor="rs")

# A: 10 -> 1st
im = base(); hero(im)
d = ImageDraw.Draw(im); cx = 900
d.text((cx - 170, 250), "10", font=P(230), fill=GREY, anchor="mm")
d.line([(cx - 300, 300), (cx - 40, 190)], fill=(235, 60, 70), width=22)
d.text((cx - 170, 395), "GOALS A SEASON", font=P(30, "Bold"), fill=GREY, anchor="mm")
glow(im, (cx + 150, 520), "1st", P(250), WHITE, GREEN, r=34)
label(im, (cx + 150, 668), "IN EUROPE", P(40), GREEN, BG)
d = ImageDraw.Draw(im); d.polygon([(cx - 20, 420), (cx + 50, 470), (cx - 20, 520)], fill=WHITE)
brand(im); im.convert("RGB").save(OUT + "thumb-A.jpg", quality=94)

# B: WINGER -> No.9
im = base(); hero(im)
d = ImageDraw.Draw(im); cx = 905
label(im, (cx, 190), "WINGER", P(96), (60, 64, 74), (200, 204, 212), pad=22)
d = ImageDraw.Draw(im); d.polygon([(cx - 50, 290), (cx + 50, 290), (cx, 360)], fill=WHITE)
glow(im, (cx + 40, 520), "9", P(260), WHITE, GREEN, r=34); ImageDraw.Draw(im).text((cx - 60, 590), "No.", font=P(80), fill=WHITE, anchor="rs")
label(im, (cx, 672), "EUROPE'S TOP SCORER", P(38), GREEN, BG)
brand(im); im.convert("RGB").save(OUT + "thumb-B.jpg", quality=94)

# C: the question
im = base(); hero(im)
cx = 905
label(im, (cx, 170), "10 GOALS", P(92), (60, 64, 74), (200, 204, 212), pad=22)
d = ImageDraw.Draw(im); d.polygon([(cx - 50, 260), (cx + 50, 260), (cx, 325)], fill=WHITE)
label(im, (cx, 420), "TOP SCORER", P(100), WHITE, BG, pad=24)
glow(im, (cx, 590), "HOW?", P(150), GREEN, GREEN, r=30)
brand(im); im.convert("RGB").save(OUT + "thumb-C.jpg", quality=94)
print("ok")
