"""v4 thumbnails, 8 Dec 2026 (Harry: "it's just not pushing out"). Tifo print look (RUL-KIB-013): flat colour + grain,
greyscale cut-out with a hard shadow, chunky blocks. G = a receipt United paid; H = the 20 Feb 2027 deadline.
python3 thumb_v4.py -> .recordings/glazer-long/thumb_G.png, thumb_H.png, thumbs_GH.jpg"""
import sys, random; sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/v33-utd-saudi")
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics")
import numpy as np
from static3 import person, P
from PIL import Image, ImageDraw, ImageOps
import kit2
O = "/home/user/Tierlist/.recordings/glazer-long/"; W, H = 1280, 720
INK, CREAM, GOLD, RED = (14, 15, 18), (246, 240, 226), (255, 196, 40), (200, 26, 36)
def ground(c):
    a = np.zeros((H, W, 3), np.float32) + c
    a += np.random.default_rng(3).normal(0, 7, (H, W, 1)); y = np.linspace(-1, 1, H)[:, None]; x = np.linspace(-1, 1, W)[None]
    a *= (1 - 0.28 * (x ** 2 + y ** 2))[..., None]
    return Image.fromarray(a.clip(0, 255).astype("uint8")).convert("RGBA")
def grey_cut(name, h):
    p = person(name, h); g = ImageOps.grayscale(p.convert("RGB")); g = ImageOps.autocontrast(g, cutoff=1)
    out = Image.merge("RGBA", (g, g, g, p.getchannel("A"))); return out
def hard(im, layer, x, y, off=(16, 14)):
    sh = Image.new("RGBA", layer.size, INK + (0,)); sh.putalpha(layer.getchannel("A").point(lambda v: 235 if v > 40 else 0))
    im.alpha_composite(sh, (x + off[0], y + off[1])); im.alpha_composite(layer, (x, y))
def block(im, x, y, t, f, bg, fg, pad=(26, 14), rot=0, off=10):
    d0 = ImageDraw.Draw(Image.new("L", (1, 1))); bb = d0.textbbox((0, 0), t, font=f)
    w, h = bb[2] - bb[0] + 2 * pad[0], bb[3] - bb[1] + 2 * pad[1]
    L = Image.new("RGBA", (w + off, h + off), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rectangle((off, off, w + off - 1, h + off - 1), fill=INK); d.rectangle((0, 0, w - 1, h - 1), fill=bg)
    d.text((pad[0] - bb[0], pad[1] - bb[1]), t, font=f, fill=fg)
    if rot: L = L.rotate(rot, resample=Image.BICUBIC, expand=True)
    im.alpha_composite(L, (int(x), int(y))); return L.size
def receipt(h):
    w = int(h * 0.74); R = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(R)
    teeth = [(i, 0 if (i // 18) % 2 else 14) for i in range(0, w + 18, 18)]
    d.polygon([(0, 14)] + teeth + [(w, 14), (w, h - 14)] + [(i, h - (0 if (i // 18) % 2 else 14)) for i in range(w, -18, -18)] + [(0, h - 14)], fill=CREAM)
    x0 = 40; f = P(46)
    d.text((w / 2, 46), "MAN UNITED", font=P(50), fill=INK, anchor="mt")
    d.text((w / 2, 150), "Interest", font=f, fill=INK, anchor="mt"); d.text((w / 2, 215), "+ fees", font=f, fill=RED, anchor="mt")
    for x in range(x0, w - x0, 22): d.line((x, 300, x + 11, 300), fill=INK, width=4)
    d.text((w / 2, 325), "£1BN+", font=P(118), fill=INK, anchor="mt")
    return R
def G():
    im = ground(RED); g = grey_cut("glazer_cut.png", 660); hard(im, g, -10, H - g.height + 30)
    r = receipt(500).rotate(-5, resample=Image.BICUBIC, expand=True); hard(im, r, 660, 30, (18, 18))
    block(im, 600, 575, "PAID BY UNITED", P(66), GOLD, INK, rot=-3)
    return im
def H_():
    im = ground((24, 26, 32)); g = grey_cut("glazer_cut.png", 640); hard(im, g, W - g.width + 30, H - g.height + 30)
    cw, ch = 400, 430; C = Image.new("RGBA", (cw, ch), (0, 0, 0, 0)); d = ImageDraw.Draw(C)
    d.rectangle((0, 0, cw, ch), fill=CREAM); d.rectangle((0, 0, cw, 110), fill=RED)
    d.text((cw / 2, 55), "FEBRUARY", font=P(58), fill=CREAM, anchor="mm"); d.text((cw / 2, 270), "20", font=P(230), fill=INK, anchor="mm")
    for x in (90, cw - 90): d.ellipse((x - 14, -14, x + 14, 14), fill=INK)
    C = C.rotate(4, resample=Image.BICUBIC, expand=True); hard(im, C, 70, 90, (18, 18))
    block(im, 60, 560, "UNITED SOLD?", P(76), GOLD, INK, rot=-3)
    return im
G().convert("RGB").save(O + "thumb_G.png"); H_().convert("RGB").save(O + "thumb_H.png")
s = Image.new("RGB", (1290, 550), (40, 40, 40))
s.paste(Image.open(O + "thumb_G.png").resize((640, 360)), (0, 0)); s.paste(Image.open(O + "thumb_H.png").resize((640, 360)), (650, 0))
s.paste(Image.open(O + "thumb_G.png").resize((320, 180)), (0, 370)); s.paste(Image.open(O + "thumb_H.png").resize((320, 180)), (330, 370))
s.save(O + "thumbs_GH.jpg"); print(O + "thumbs_GH.jpg")
