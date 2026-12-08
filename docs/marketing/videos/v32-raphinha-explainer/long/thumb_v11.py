"""v11 thumbnails for the Raphinha long video, 8 Dec 2026 (Harry: "we need to try a different raphinha thumbnail, ctr is 1.8%").
The black 'THE 200% RULE' card (H3) dropped to 1.8%. Back to what scored best (Cunha, 6.2%): the green pitch, ONE big
cut-out, ONE short yellow label. Raphinha roaring is the face; each card adds one idea.
python3 thumb_v11.py  ->  .recordings/v32long/thumb_v11_{L1,L2,L3}.jpg + thumbs_v11.jpg"""
import sys; sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/_shared")
import yt_thumb3 as T
from PIL import Image, ImageDraw
W, H = T.W, T.H
PH = "/home/user/Tierlist/.recordings/v32/photos/v2cut/"; O = "/home/user/Tierlist/.recordings/v32long/"
OL = 8
def roar(im, h=900, x=None, y=-20):
    R, _ = T.cut(PH + "now_roar.png", h, OL); x = W - R.width + 60 if x is None else x; T.shadowed(im, R, x, y); return R, x
def L1():
    """HOW?! — the one-word question, as big as it goes."""
    im = T.T2.pitch(); roar(im, 860)
    T.label(im, "HOW?!", 40, 60, 560, size=230, anchor="tl", tilt=-4)
    T.label(im, "10 → 34 GOALS".replace("→", "TO"), 50, 420, 520, size=70, anchor="tl", tilt=2); return im
def L2():
    """The jump in two numbers: 10 struck through, 34 huge."""
    im = T.T2.pitch(); roar(im, 860); d = ImageDraw.Draw(im); f = T.B.PX(250)
    d.text((60, 60), "10", font=f, fill=(255, 255, 255), stroke_width=10, stroke_fill=(0, 0, 0))
    d.line([40, 230, 360, 110], fill=(235, 30, 40), width=26)
    T.label(im, "34 GOALS", 50, 340, 600, size=150, anchor="tl", tilt=-3); return im
def L3():
    """Ballon d'Or? — the trophy beside him, the question in yellow."""
    im = T.T2.pitch(); roar(im, 860)
    B, _ = T.cut(PH + "ballondor2.png", 330, OL); T.shadowed(im, B, 300, H - B.height - 30)
    d = ImageDraw.Draw(B)
    T.label(im, "BALLON|D'OR?", 40, 50, 560, size=150, anchor="tl", tilt=-3); return im
out = []
for n, f in (("L1", L1), ("L2", L2), ("L3", L3)):
    p = O + f"thumb_v11_{n}.jpg"; T.save(f(), p); out.append(p)
s = Image.new("RGB", (3 * 640 + 20, 360 + 190), (40, 40, 40))
for i, p in enumerate(out):
    t = Image.open(p); s.paste(t.resize((640, 360)), (i * 650, 0)); s.paste(t.resize((320, 180)), (i * 650, 370))
s.save(O + "thumbs_v11.jpg"); print(O + "thumbs_v11.jpg")
