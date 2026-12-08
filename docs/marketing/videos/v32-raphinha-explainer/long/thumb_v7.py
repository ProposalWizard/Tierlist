"""v7 thumbnails for the Raphinha long video, 8 Dec 2026 (Harry: "thumbnail click through for raphina vid down at 2.9%
let's change it"). The live one (thumb-v4-D3) is busy: two photos, HOW?, four labels. These copy the Cunha thumbnail
(6.2%): ONE cut-out with a white outline on the striped pitch, ONE yellow box of 2-3 words, at most one arrow or ring.
python3 thumb_v7.py  ->  .recordings/v32long/thumb_v7_{P,Q,R}.jpg + thumbs_v7.jpg"""
import sys; sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/_shared")
import yt_thumb3 as T
from PIL import Image, ImageDraw
W, H = T.W, T.H
PH = "/home/user/Tierlist/.recordings/v32/photos/v2cut/"; O = "/home/user/Tierlist/.recordings/v32long/"

def arrow(im, pts):
    T.trail(im, pts); d = ImageDraw.Draw(im); (x0, y0), (x1, y1) = pts[-2], pts[-1]
    import math; a = math.atan2(y1 - y0, x1 - x0); L = 46
    tri = [(x1 + 10 * math.cos(a), y1 + 10 * math.sin(a)), (x1 - L * math.cos(a - .5), y1 - L * math.sin(a - .5)), (x1 - L * math.cos(a + .5), y1 - L * math.sin(a + .5))]
    d.polygon(tri, fill=(0, 0, 0)); d.polygon([(x + (x1 - x) * .15, y + (y1 - y) * .15) for x, y in tri], fill=T.YEL)

def P():
    """10 -> 34 GOALS: the jump in one line, hat-trick hand."""
    im = T.T2.pitch(); C, s = T.cut(PH + "bay_three.png", 730); T.shadowed(im, C, 10, H - C.height + 20)
    T.label(im, "FROM 10|TO 34 GOALS", W - 40, 130, 660, size=140, anchor="tr"); return im

def Q():
    """BETTER THAN MBAPPÉ? (true in the league race when posted)."""
    im = T.T2.pitch(); C, s = T.cut(PH + "bay_fcb_nocam.png", 1080); T.shadowed(im, C, -150, -40)
    T.label(im, "BETTER THAN|MBAPPÉ?", W - 20, 30, 620, size=130, anchor="tr", tilt=-3); return im

def R():
    """NOT HIS SHOOTING: the video's own promise, arrow down to his legs (the press)."""
    im = T.T2.pitch(); C, s = T.cut(PH + "now_fcb.png", 1000); x0 = -60; T.shadowed(im, C, x0, -30)
    T.label(im, "IT'S NOT HIS|SHOOTING", W - 30, 60, 600, size=120, anchor="tr")
    return im

out = []
for n, f in (("P", P), ("Q", Q), ("R", R)):
    p = O + f"thumb_v7_{n}.jpg"; T.save(f(), p); out.append(p)
s = Image.new("RGB", (3 * 640 + 20, 360 + 190), (40, 40, 40))
for i, p in enumerate(out):
    t = Image.open(p); s.paste(t.resize((640, 360)), (i * 650, 0)); s.paste(t.resize((320, 180)), (i * 650, 370))
s.save(O + "thumbs_v7.jpg"); print(O + "thumbs_v7.jpg")
