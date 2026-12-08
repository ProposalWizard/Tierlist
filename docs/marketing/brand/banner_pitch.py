"""Social headers: the goal frame (net, ball, gold streak) lifted off the old banner art and set on a real-looking
mown pitch, with the locked wordmark. Harry, 8 Dec 2026: "keep the banner the pitch style with the goal, improve
the texture of the pitch though".
    python3 banner_pitch.py  ->  .recordings/brand-kit/header-pitch-*.jpg"""
import sys
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/brand")
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics")
import kit2
kit2.WORD_GOLD = False
OUT = "/home/user/Tierlist/.recordings/brand-kit/"
rng = np.random.default_rng(7)

def noise(w, h, cell_x, cell_y, sd=1.0):
    """Smooth random field: one random value per cell, scaled up."""
    n = rng.normal(0, sd, (max(1, h // cell_y) + 1, max(1, w // cell_x) + 1)).astype(np.float32)
    im = Image.fromarray(((n / 4 + 0.5) * 255).clip(0, 255).astype("uint8")).resize((w, h), Image.BICUBIC)
    return np.array(im, np.float32) / 127.5 - 1

def grass(w, h, stripes=9):
    """Mown grass, built like a broadcast pitch: broad mowing stripes, short sharp blades, small clumps, worn
    patches, floodlight from the top. Every layer is a different size so nothing repeats."""
    x = np.arange(w, dtype=np.float32)[None, :]; y = np.arange(h, dtype=np.float32)[:, None]
    sw = w / stripes
    band = 0.5 + 0.5 * np.tanh(12 * np.sin(np.pi * (x + 6 * noise(w, h, 300, 300)) / sw))   # stripe edges wobble a little
    blades = noise(w, h, 1, 4) * 0.55 + noise(w, h, 2, 7) * 0.45                            # short upright blades
    speck = rng.normal(0, 1, (h, w)).astype(np.float32)                                    # single-pixel grain
    clump = noise(w, h, 14, 10)                                                             # tufts
    wear = noise(w, h, 220, 160)                                                            # big light and dark patches
    dark = np.array([30, 82, 44], np.float32); light = np.array([50, 114, 62], np.float32)
    col = dark + (light - dark) * band[..., None]
    shade = 1 + 0.11 * blades + 0.05 * speck + 0.07 * clump + 0.05 * wear
    col = col * shade[..., None]
    col[..., 0] *= 1 + 0.04 * wear; col[..., 2] *= 1 - 0.03 * wear                         # worn bits go a touch yellow
    light_top = 1.10 - 0.25 * (y / h)
    vig = 1 - 0.30 * (((x - w / 2) / (w / 2)) ** 2)
    col = col * (light_top * vig)[..., None]
    return Image.fromarray(col.clip(0, 255).astype("uint8")).convert("RGBA")

def goal_layer():
    """The net, post, ball and gold streak from the old banner, with its green board ground keyed out."""
    src = Image.open("/home/user/Tierlist/docs/marketing/brand/knowitball-youtube-banner.jpg").convert("RGB")
    a = np.array(src).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    greenness = g - np.maximum(r, b)                                    # the ground is green, the art is cream/white/gold
    alpha = np.clip((26 - greenness) / 16, 0, 1)
    alpha[:, 780:] = 0                                                  # only the goal (left), never the old wordmark
    m = Image.fromarray((alpha * 255).astype("uint8")).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    lay = src.convert("RGBA"); lay.putalpha(m); return lay

def word_only(size):
    c = Image.new("RGBA", (size * 9, int(size * 3)))
    kit2.brand_big(c, cx=c.width // 2, y=int(size * 1.2), icon=2, size=size)
    c = c.crop(c.getbbox()); col = np.array(c)[..., 3].max(0) > 8
    gap = next(i for i in range(len(col)) if not col[i]); start = next(i for i in range(gap, len(col)) if col[i])
    c = c.crop((start, 0, c.width, c.height)); return c.crop(c.getbbox())

def put(base, mark, cx, cy, w):
    m = mark.resize((w, int(mark.height * w / mark.width)), Image.LANCZOS)
    base.alpha_composite(m, (int(cx - m.width / 2), int(cy - m.height / 2)))

G = goal_layer()
# a soft shadow of the goal on the grass
sh = Image.new("RGBA", G.size, (0, 0, 0, 0)); sh.putalpha(G.getchannel("A").point(lambda v: v * 110 // 255))
sh = sh.filter(ImageFilter.GaussianBlur(10))

yt = grass(2560, 1440)
yt.alpha_composite(sh, (14, 22)); yt.alpha_composite(G)
put(yt, word_only(260), 1430, 720, 1180)
yt.convert("RGB").save(OUT + "header-pitch-youtube-2560x1440.jpg", quality=95)

xh = grass(2560, 853)
xh.alpha_composite(sh.crop((0, 300, 2560, 1153)), (14, 22)); xh.alpha_composite(G.crop((0, 300, 2560, 1153)))
xh = xh.resize((1500, 500), Image.LANCZOS); put(xh, word_only(200), 930, 250, 820)
xh.convert("RGB").save(OUT + "header-pitch-x-1500x500.jpg", quality=95)
print("ok")

# Facebook cover 1640x624 (Harry, 8 Dec 2026: "for facebook can you move it higher"). Facebook puts the profile
# picture over the bottom-left and the page name under it, so the goal and the word sit high.
fb = grass(2560, 974)
fb.alpha_composite(sh.crop((0, 380, 2560, 1354)), (14, 22)); fb.alpha_composite(G.crop((0, 380, 2560, 1354)))
fb = fb.resize((1640, 624), Image.LANCZOS); put(fb, word_only(220), 1000, 215, 900)
fb.convert("RGB").save(OUT + "header-pitch-facebook-1640x624.jpg", quality=95)
print("facebook ok")

# Facebook cover, phone-safe 1640x924 (Harry's phone preview, 8 Dec 2026: the round profile picture sits in the
# bottom middle and covered the word). The word goes high, clear of the circle; desktop shows the middle 1640x624
# band (y 150-774), which still holds the whole word.
fb2 = grass(1640, 924)
# Harry, 8 Dec 2026: "too big for facebook now, make all the bits we need to see smaller". The goal is scaled to
# 70% and kept on the bottom-left edge (its art is a corner, so it must touch the edges); the word is smaller.
gs = 0.70; gw, gh = int(1640 * gs), int(922 * gs)
g_small = G.resize((1640, 922), Image.LANCZOS).resize((gw, gh), Image.LANCZOS)
s_small = sh.resize((1640, 922), Image.LANCZOS).resize((gw, gh), Image.LANCZOS)
fb2.alpha_composite(s_small, (8, 924 - gh + 12)); fb2.alpha_composite(g_small, (0, 924 - gh))
put(fb2, word_only(200), 900, 330, 660)
fb2.convert("RGB").save(OUT + "header-pitch-facebook-1640x924.jpg", quality=95)
chk = fb2.copy(); from PIL import ImageDraw; d = ImageDraw.Draw(chk)
d.ellipse([820 - 200, 924 - 330, 820 + 200, 924 + 70], outline=(255, 60, 60), width=5)   # roughly where the phone puts the profile picture
d.rectangle([0, 150, 1639, 774], outline=(60, 160, 255), width=4)                           # what a computer shows
chk.convert("RGB").save(OUT + "header-pitch-facebook-1640x924-check.jpg", quality=85)
print("facebook phone ok")

# YouTube banner in the Facebook layout (Harry, 8 Dec 2026: "make this youtube banner size"). YouTube only shows the
# middle 1546x423 strip (y 508-931) on phones, so the word sits at the top of that strip, not as high as on Facebook.
yt2 = grass(2560, 1440)
# Harry, 8 Dec 2026: "that's missing too much of the good stuff on youtube". Phones only show the middle strip, so
# the goal is shrunk and moved INTO the strip, its cut left and bottom edges faded into the grass, word beside it.
gs = 0.56; gw, gh = int(2560 * gs), int(1440 * gs); ox, oy = 560, 300
gl = G.resize((gw, gh), Image.LANCZOS); sl = sh.resize((gw, gh), Image.LANCZOS)
fade = np.ones((gh, gw), np.float32)
xx = np.arange(gw)[None, :]; yy = np.arange(gh)[:, None]
fade *= np.clip(xx / 150, 0, 1)                          # the art's left edge melts into the pitch
fade *= np.clip((gh - 40 - yy) / 230, 0, 1)              # and its bottom edge
for lay in (gl, sl):
    al = np.array(lay.getchannel("A"), np.float32) * fade; lay.putalpha(Image.fromarray(al.astype("uint8")))
yt2.alpha_composite(sl, (ox + 10, oy + 14)); yt2.alpha_composite(gl, (ox, oy))
put(yt2, word_only(260), 1540, 700, 960)
yt2.convert("RGB").save(OUT + "header-pitch-youtube-fblayout-2560x1440.jpg", quality=95)
c = yt2.copy(); from PIL import ImageDraw; ImageDraw.Draw(c).rectangle([507, 508, 2053, 931], outline=(255, 60, 60), width=6)
c.convert("RGB").save(OUT + "header-pitch-youtube-fblayout-check.jpg", quality=85)
print("yt fb layout ok")
