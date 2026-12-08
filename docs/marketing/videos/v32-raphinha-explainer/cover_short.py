"""9:16 cover for the Raphinha short (Harry, 8 Dec 2026: "need a cover photo also").
The E1 thumbnail idea stood up: a giant gold HOW? behind, 2022 Raphinha in black and white over 2026 Raphinha
in colour, the locked logo. Photos live in .recordings only.
    python3 cover_short.py -> .recordings/v32/knowitball-raphinha-cover-v4.jpg"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import thumbs2 as T
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics")
import kit2
W, H = 1080, 1920

def ground():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - 540) / 900) ** 2 + ((yy - 1150) / 1100) ** 2).clip(0, 1)[..., None]
    col = np.array((96, 22, 64), np.float32) * (1 - r) ** 1.3 + np.array((10, 10, 18), np.float32) * (1 - (1 - r) ** 1.3)
    return Image.fromarray(col.astype("uint8")).convert("RGBA")

def big_word(im, t, cx, cy, size):
    f = T.P(size); m = Image.new("L", im.size); ImageDraw.Draw(m).text((cx, cy), t, font=f, fill=255, anchor="mm")
    r = Image.new("L", im.size); ImageDraw.Draw(r).text((cx, cy), t, font=f, fill=255, anchor="mm", stroke_width=10, stroke_fill=255)
    g = Image.new("RGBA", im.size, (255, 170, 0, 0)); g.putalpha(r.filter(ImageFilter.GaussianBlur(40)).point(lambda v: v * 150 // 255)); im.alpha_composite(g)
    im.paste(Image.new("RGBA", im.size, (70, 26, 0, 255)), (0, 0), r)
    bb = m.getbbox(); grad = Image.new("RGBA", im.size); gd = ImageDraw.Draw(grad)
    stops = [(0, (255, 246, 170)), (0.45, (255, 205, 40)), (0.6, (255, 176, 0)), (1, (214, 100, 0))]
    for y in range(bb[1], bb[3] + 1):
        k = (y - bb[1]) / max(1, bb[3] - bb[1])
        for (k0, c0), (k1, c1) in zip(stops, stops[1:]):
            if k0 <= k <= k1: u = (k - k0) / (k1 - k0); col = tuple(int(a + (b - a) * u) for a, b in zip(c0, c1)); break
        gd.line([(0, y), (W, y)], fill=col + (255,))
    im.paste(grad, (0, 0), m)

def mono(name, h):
    c = T.cut(name); c = c.resize((int(c.width * h / c.height), h), Image.LANCZOS)
    g = ImageEnhance.Contrast(c.convert("L").convert("RGB")).enhance(1.25).convert("RGBA"); g.putalpha(c.getchannel("A")); return g

def hero(im, name, h, x, y):
    c = T.cut(name); c = c.resize((int(c.width * h / c.height), h), Image.LANCZOS)
    m = c.getchannel("A").filter(ImageFilter.MaxFilter(13))
    sh = Image.new("RGBA", im.size); s = Image.new("RGBA", c.size, (0, 0, 0, 255)); s.putalpha(m)
    sh.alpha_composite(s, (x + 14, y + 20)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(20)))
    ol = Image.new("RGBA", c.size, (255, 255, 255, 0)); ol.putalpha(m); im.alpha_composite(ol, (x, y)); im.alpha_composite(c, (x, y))

im = ground()
big_word(im, "HOW?", 540, 400, 360)
g = mono("raph_sign_src", 700)
fa = np.array(g.getchannel("A"), np.float32); fa[-160:] *= np.linspace(1, 0, 160)[:, None]; g.putalpha(Image.fromarray(fa.astype("uint8")))   # the photo is cut flat at the waist: fade it out
im.alpha_composite(g, (540 - g.width // 2 - 40, 300))       # 2022, black and white, on the HOW?
c = T.cut("now_roar"); hh = int(c.height * 1120 / c.width)
hero(im, "now_roar", hh, -20, 1050)                                                          # 2026, in colour, bottom half
T.label(im, (190, 250), "2022", T.P(66), (60, 64, 74), (230, 232, 238), pad=16)
T.label(im, (260, 960), "10 GOALS", T.P(74), (230, 232, 238), T.INK, pad=18)
T.label(im, (900, 1090), "2026", T.P(66), T.GREEN, T.INK, pad=16)
T.label(im, (540, 1820), "EUROPE'S TOP SCORER", T.P(80), T.WHITE, T.INK, pad=22)
kit2.brand_big(im, cx=540, y=50, icon=96, size=54)
out = "/home/user/Tierlist/.recordings/v32/knowitball-raphinha-cover-v4.jpg"
im.convert("RGB").save(out, quality=94); print(out)
