"""v9, 8 Dec 2026 (Harry: "try one in the cunha colour scheme too"). Copies the Cunha black thumbnail (v31 thumb_C):
near-black ground, ONE colour cut-out with a white outline, big white words, ONE green box. Reuses the Glazer v6
ground/words. python3 thumb_v9.py -> .recordings/v32long/thumb_v9_{K1,K2,K3}.jpg + thumbs_v9.jpg"""
import sys; sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/_shared"); sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/v34-glazer-money")
import importlib.util, yt_thumb3 as T
from PIL import Image, ImageOps, ImageEnhance, ImageDraw, ImageFilter
W, H = T.W, T.H; B = T.B
PH = "/home/user/Tierlist/.recordings/v32/photos/v2cut/"; O = "/home/user/Tierlist/.recordings/v32long/"
def ground(spot_x=880):
    im = Image.new("RGBA", (W, H), (12, 14, 18, 255))
    g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).ellipse([spot_x - 420, -120, spot_x + 420, 820], fill=110)
    return Image.composite(Image.new("RGBA", (W, H), (60, 66, 78, 255)), im, g.filter(ImageFilter.GaussianBlur(120)))
def words(im, lines, box, x=60, y=110, maxw=600, size=140):
    d = ImageDraw.Draw(im)
    for ln in lines:
        f = B.PX(size)
        while d.textlength(ln, font=f) > maxw: f = B.PX(f.size - 4)
        bb = d.textbbox((0, 0), ln, font=f); d.text((x + 7 - bb[0], y + 7 - bb[1]), ln, font=f, fill=(0, 0, 0)); d.text((x - bb[0], y - bb[1]), ln, font=f, fill=(255, 255, 255)); y += bb[3] - bb[1] + 28
    if box:
        f2 = B.PX(72); bb = d.textbbox((0, 0), box, font=f2); y += 16
        d.rectangle([x - 8, y, x - 8 + bb[2] - bb[0] + 56, y + bb[3] - bb[1] + 42], fill=B.GREEN); d.text((x + 20 - bb[0], y + 21 - bb[1]), box, font=f2, fill=(10, 12, 16))
def grey(C):
    a = C.getchannel("A"); g = ImageEnhance.Brightness(ImageOps.grayscale(C.convert("RGB"))).enhance(0.75).convert("RGBA"); g.putalpha(a); return g
def K1():
    im = ground(); R, _ = T.cut(PH + "now_fcb.png", 900); T.shadowed(im, R, W - R.width + 40, H - R.height + 180)
    words(im, ["10 GOALS", "TO 34"], "EXPLAINED"); return im
def K2():
    im = ground(); M, _ = T.cut(PH + "mb_rm.png", 560); T.shadowed(im, grey(M), W - M.width - 0, H - M.height + 40)
    R, _ = T.cut(PH + "bay_three.png", 860); T.shadowed(im, R, W - R.width - 230, H - R.height + 160)
    words(im, ["BETTER", "THAN", "MBAPPÉ?"], None, x=50, y=110, maxw=400, size=104); return im
def K3():
    im = ground(); R, _ = T.cut(PH + "bay_three.png", 900); T.shadowed(im, R, W - R.width - 60, H - R.height + 170)
    words(im, ["THE RAPHINHA", "HABIT"], "EXPLAINED", maxw=620); return im
out = []
for n, f in (("K1", K1), ("K2", K2), ("K3", K3)):
    p = O + f"thumb_v9_{n}.jpg"; T.save(f(), p); out.append(p)
s = Image.new("RGB", (3 * 640 + 20, 360 + 190), (40, 40, 40))
for i, p in enumerate(out):
    t = Image.open(p); s.paste(t.resize((640, 360)), (i * 650, 0)); s.paste(t.resize((320, 180)), (i * 650, 370))
s.save(O + "thumbs_v9.jpg"); print(O + "thumbs_v9.jpg")
