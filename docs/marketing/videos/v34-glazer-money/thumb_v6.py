"""v6 thumbnails, 8 Dec 2026 (Harry: "look at the cunha thumbnail that has done well - it's so simplistic"). Copies the
Cunha black thumbnail (_shared/yt_thumb3.py thumb_D): dark ground with one soft spotlight, ONE colour cut-out with a
white outline and soft shadow, two lines of big white words, one green box. python3 thumb_v6.py"""
import sys; sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/_shared")
import yt_thumb3 as T
from PIL import Image, ImageDraw, ImageFilter
B = T.B; W, H = T.W, T.H
O = "/home/user/Tierlist/.recordings/glazer-long/"; GL = "/home/user/Tierlist/.recordings/news-utd/real/glazer_cut.png"
def ground(spot_x=820):
    im = Image.new("RGBA", (W, H), (12, 14, 18, 255))
    g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).ellipse([spot_x - 420, -120, spot_x + 420, 820], fill=120)
    return Image.composite(Image.new("RGBA", (W, H), (70, 84, 96, 255)), im, g.filter(ImageFilter.GaussianBlur(120)))
def words(im, lines, box, boxcol=None, x=60, y=120, maxw=600):
    d = ImageDraw.Draw(im)
    for ln in lines:
        f = B.PX(140)
        while d.textlength(ln, font=f) > maxw: f = B.PX(f.size - 4)
        bb = d.textbbox((0, 0), ln, font=f); d.text((x + 7 - bb[0], y + 7 - bb[1]), ln, font=f, fill=(0, 0, 0)); d.text((x - bb[0], y - bb[1]), ln, font=f, fill=(255, 255, 255)); y += bb[3] - bb[1] + 28
    if box:
        f2 = B.PX(72); bb = d.textbbox((0, 0), box, font=f2); y += 16
        d.rectangle([x - 8, y, x - 8 + bb[2] - bb[0] + 56, y + bb[3] - bb[1] + 42], fill=boxcol or B.GREEN); d.text((x + 20 - bb[0], y + 21 - bb[1]), box, font=f2, fill=(10, 12, 16))
def glazer(im, h=700):
    C, s = T.cut(GL, h, 10); T.shadowed(im, C, W - C.width - 40, H - C.height + 20)
def badge(im, h=520):
    b = Image.open(O + "mu_badge.png").convert("RGBA").resize((h, h), Image.LANCZOS); b = B.outline2(b, 10); T.shadowed(im, b, W - b.width - 80, (H - b.height) // 2)
def L():
    im = ground(); glazer(im); words(im, ["THE GLAZER", "TAKEOVER"], "EXPLAINED"); return im
def M():
    im = ground(); badge(im); words(im, ["UNITED'S", "£1BN DEBT"], "EXPLAINED"); return im
def N():
    im = ground(); glazer(im); words(im, ["WHO PAID", "FOR UNITED?"], None, maxw=620, y=170); return im
for n, f in (("L", L), ("M", M), ("N", N)): f().convert("RGB").save(O + f"thumb_{n}.png", quality=95)
s = Image.new("RGB", (3 * 640 + 20, 360 + 190), (40, 40, 40))
for i, n in enumerate("LMN"):
    t = Image.open(O + f"thumb_{n}.png"); s.paste(t.resize((640, 360)), (i * 650, 0)); s.paste(t.resize((320, 180)), (i * 650, 370))
s.save(O + "thumbs_LMN.jpg"); print(O + "thumbs_LMN.jpg")
