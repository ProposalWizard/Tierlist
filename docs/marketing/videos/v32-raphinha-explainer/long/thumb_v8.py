"""v8 thumbnails, 8 Dec 2026 (Harry on v7: "could be improved"). v7 was one static pose on a big empty pitch. Cunha
worked because it had a SECOND thing that tells the story (the circled foot + arrow). So here: Raphinha bigger, in
colour, and the story told by a picture: Mbappe greyed behind him (S, S2), or the 10 struck out beside the 34 (T).
python3 thumb_v8.py -> .recordings/v32long/thumb_v8_{S,S2,T}.jpg + thumbs_v8.jpg"""
import sys; sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/_shared")
import yt_thumb3 as T
from PIL import Image, ImageDraw, ImageOps, ImageEnhance
W, H = T.W, T.H; B = T.B
PH = "/home/user/Tierlist/.recordings/v32/photos/v2cut/"; O = "/home/user/Tierlist/.recordings/v32long/"

def grey(C):
    a = C.getchannel("A"); g = ImageEnhance.Brightness(ImageOps.grayscale(C.convert("RGB"))).enhance(0.8).convert("RGBA"); g.putalpha(a); return g

def S():
    im = T.T2.pitch()
    M, _ = T.cut(PH + "mb_rm.png", 620); T.shadowed(im, grey(M), W - M.width - 10, H - M.height + 40)
    R, _ = T.cut(PH + "bay_three.png", 880); T.shadowed(im, R, 40, H - R.height + 160)
    T.label(im, "BETTER THAN|MBAPPÉ?", W - 30, H - 30, 600, size=120, anchor="br", tilt=-3); return im

def S2():
    im = T.T2.pitch()
    M, _ = T.cut(PH + "mb_rm.png", 600); T.shadowed(im, grey(M), 30, H - M.height + 40)
    R, _ = T.cut(PH + "now_fcb.png", 980); T.shadowed(im, R, W - R.width + 60, H - R.height + 200)
    T.label(im, "BETTER THAN|MBAPPÉ?", 30, H - 30, 560, size=120, anchor="bl", tilt=3); return im

def T_():
    im = T.T2.pitch()
    R, _ = T.cut(PH + "bay_three.png", 900); T.shadowed(im, R, -10, H - R.height + 170)
    d = ImageDraw.Draw(im); f = B.PX(210); x, y = 690, 70
    for dx, dy, c in ((8, 8, (0, 0, 0)), (0, 0, (255, 255, 255))): d.text((x + dx, y + dy), "10", font=f, fill=c)
    bb = d.textbbox((x, y), "10", font=f); d.line([bb[0] - 14, bb[3] - 20, bb[2] + 14, bb[1] + 30], fill=(235, 30, 40), width=22)
    T.label(im, "34 GOALS", W - 40, 330, 560, size=150, anchor="tr", tilt=-3)
    return im

out = []
for n, f in (("S", S), ("S2", S2), ("T", T_)):
    p = O + f"thumb_v8_{n}.jpg"; T.save(f(), p); out.append(p)
s = Image.new("RGB", (3 * 640 + 20, 360 + 190), (40, 40, 40))
for i, p in enumerate(out):
    t = Image.open(p); s.paste(t.resize((640, 360)), (i * 650, 0)); s.paste(t.resize((320, 180)), (i * 650, 370))
s.save(O + "thumbs_v8.jpg"); print(O + "thumbs_v8.jpg")
