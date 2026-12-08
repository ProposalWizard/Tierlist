"""YouTube thumbnails v2 for the v32 long video (1280x720): "10 GOALS -> TOP SCORER. HOW?".
Early-Barca Raphinha (2022 signing, 2022-23 kit) as a dark ghost behind, today's Raphinha sharp in front,
the Knowitball logo as the statics place it (kit2.brand_big). Photos live in .recordings only, never in git.
    python3 thumbs2.py  ->  .recordings/v32long/thumb-v2-{A,B,C}.jpg  (+ a 320 px preview sheet in the scratchpad)"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics")
from kit2 import brand_big
REC = "/home/user/Tierlist/.recordings/"; OUT = REC + "v32long/"; FT = REC + "fonts/"; CUT = REC + "v32/photos/v2cut/"
W, H = 1280, 720; GREEN = (52, 208, 88); BG = (8, 10, 16); GREY = (150, 156, 168); WHITE = (255, 255, 255); INK = (10, 12, 16)
def P(n, w="ExtraBold"): return ImageFont.truetype(FT + f"Poppins-{w}.ttf", n)

def base(cx=420, cy=360, tint=(70, 22, 54)):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - cx) / 760) ** 2 + ((yy - cy) / 620) ** 2).clip(0, 1)[..., None]
    col = np.array(tint, np.float32) * (1 - r) ** 1.4 + np.array(BG, np.float32) * (1 - (1 - r) ** 1.4)
    return Image.fromarray(col.astype("uint8")).convert("RGBA")

def cut(name):
    c = Image.open(CUT + name + ".png").convert("RGBA"); c = c.crop(c.getbbox())
    a = np.array(c); a[..., 3] = np.where(a[..., 3] > 12, a[..., 3], 0); return Image.fromarray(a)

def ghost(im, name, h, x, y, op=0.42, crop=None):
    """The 2022 Raphinha: grey, dark, soft, see-through - a shadow of the player he was."""
    c = cut(name)
    if crop: c = c.crop(crop)
    c = c.resize((int(c.width * h / c.height), h), Image.LANCZOS)
    rgb = ImageEnhance.Brightness(ImageEnhance.Color(c.convert("RGB")).enhance(0.15)).enhance(0.55).convert("RGBA")
    blue = Image.new("RGBA", c.size, (40, 60, 110, 255)); rgb = Image.blend(rgb, blue, 0.25)
    rgb = rgb.filter(ImageFilter.GaussianBlur(2.2)); rgb.putalpha(c.getchannel("A").point(lambda v: int(v * op)))
    im.alpha_composite(rgb, (int(x), int(y)))

def hero(im, name, h, x, y):
    c = cut(name); c = c.resize((int(c.width * h / c.height), h), Image.LANCZOS)
    m = c.getchannel("A").filter(ImageFilter.MaxFilter(11))
    ol = Image.new("RGBA", c.size, WHITE + (0,)); ol.putalpha(m)
    g = Image.new("RGBA", im.size); gm = Image.new("RGBA", c.size, (0, 0, 0, 255)); gm.putalpha(m)
    g.alpha_composite(gm, (int(x) + 12, int(y) + 16)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(16)))
    im.alpha_composite(ol, (int(x), int(y))); im.alpha_composite(c, (int(x), int(y)))

def glow(im, xy, t, f, fill, gc, r=26, anchor="mm"):
    g = Image.new("RGBA", im.size); ImageDraw.Draw(g).text(xy, t, font=f, fill=gc + (220,), anchor=anchor)
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(r))); ImageDraw.Draw(im).text(xy, t, font=f, fill=fill, anchor=anchor, stroke_width=4, stroke_fill=INK)

def label(im, xy, t, f, fill, ink, pad=18, anchor="mm"):
    d = ImageDraw.Draw(im); bb = d.textbbox(xy, t, font=f, anchor=anchor)
    d.rectangle([bb[0] - pad, bb[1] - pad * 0.7, bb[2] + pad, bb[3] + pad * 0.7], fill=fill); d.text(xy, t, font=f, fill=ink, anchor=anchor)

def tag(im, xy, t, size=26, fill=(200, 206, 218)):
    ImageDraw.Draw(im).text(xy, t, font=P(size, "Bold"), fill=fill, anchor="mm")

def down(im, cx, y, s=34):
    ImageDraw.Draw(im).polygon([(cx - s, y), (cx + s, y), (cx, y + s * 1.25)], fill=WHITE)

def logo(im, x1=1252, y=22):
    brand_big(im, x1=x1, y=y, icon=74, size=40)

SIGN_CROP = None
os.makedirs(OUT, exist_ok=True); outs = []

# A: ghost 2022 big behind his shoulder, today's roar in front; the text stack on the right
im = base(cx=360)
ghost(im, "raph_sign_src", 760, -40, 20)
tag(im, (150, 100), "2022", 34, (120, 128, 150))
hero(im, "now_roar", 460, -20, 262)
cx = 975
label(im, (cx, 215), "10 GOALS", P(84), (52, 56, 66), (210, 214, 222), pad=22)
down(im, cx, 290)
label(im, (cx, 420), "TOP SCORER", P(84), WHITE, INK, pad=20)
glow(im, (cx, 590), "HOW?", P(150), GREEN, GREEN, r=30)
logo(im); outs.append(("A", im))

# B: the ghost stands right behind him like a shadow; arms-up Raphinha sharp; one line across the top
im = base(cx=380, tint=(30, 36, 96))
ghost(im, "raph_sign_src", 820, 150, -30, op=0.36)
hero(im, "now_fcb", 700, 60, 70)
cx = 925
label(im, (cx, 200), "10 GOALS", P(80), (52, 56, 66), (210, 214, 222), pad=20)
down(im, cx, 278)
label(im, (cx, 420), "TOP SCORER", P(86), GREEN, INK, pad=22)
glow(im, (cx, 590), "HOW?", P(150), WHITE, GREEN, r=30)
logo(im); outs.append(("B", im))

# C: then and now side by side - the ghost on the left labelled 10, today on the right labelled 1st
im = base(cx=820, tint=(70, 22, 54))
ghost(im, "raph_sign_src", 700, -120, 60, op=0.5)
hero(im, "now_roar", 520, 560, 200)
label(im, (175, 595), "10 GOALS", P(58), (52, 56, 66), (210, 214, 222), pad=16)
tag(im, (175, 660), "2022", 28, (130, 136, 156))
label(im, (870, 150), "TOP SCORER", P(86), GREEN, INK, pad=22)
glow(im, (690, 625), "HOW?", P(120), WHITE, GREEN, r=28)
d = ImageDraw.Draw(im); d.line([(390, 430), (520, 430)], fill=WHITE, width=12); d.polygon([(520, 405), (565, 430), (520, 455)], fill=WHITE)
logo(im, x1=1252, y=22)
outs.append(("C", im))

S = Image.new("RGB", (340 * 3 + 20, 200), (30, 30, 30))
for i, (v, im) in enumerate(outs):
    p = OUT + f"thumb-v2-{v}.jpg"; im.convert("RGB").save(p, quality=94); print(p)
    S.paste(im.convert("RGB").resize((320, 180), Image.LANCZOS), (10 + i * 340, 10))
S.save("/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v32v2/thumbs320.jpg", quality=92)
