"""v10, 8 Dec 2026 (Mikey 18:49: Mbappe smaller, head outline not cut off; Harry: circle his heart. Harry: "I like the raphina habit ... mbappe behind him with his eyes crossed out", and wants more
names like "the Cunha slip"). Cunha black scheme (v9), Raphinha in colour, Mbappe grey behind with red X eyes.
python3 thumb_v10.py -> .recordings/v32long/thumb_v10_{H1,H2,H3}.jpg + thumbs_v10.jpg"""
import sys; sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/v32-raphinha-explainer/long")
import importlib; v9 = importlib.import_module("thumb_v9")  # reruns v9 on import (cheap), gives ground/words/grey
T = v9.T; W, H = v9.W, v9.H; PH, O = v9.PH, v9.O
from PIL import Image, ImageDraw
EYES = ((385, 185), (480, 180))  # in mb_rm.png pixels, read off a grid (scratchpad mbgrid.jpg)
def mbappe(h):
    M, s = T.cut(PH + "mb_rm.png", h); G = v9.grey(M); d = ImageDraw.Draw(G); o = 10  # outline pad from cut()
    r = int(38 * s)
    for ex, ey in EYES:
        x, y = int(ex * s) + o, int(ey * s) + o
        for c, w in (((0, 0, 0), 16), ((235, 30, 40), 10)):
            d.line([x - r, y - r, x + r, y + r], fill=c, width=w); d.line([x - r, y + r, x + r, y - r], fill=c, width=w)
    return G
def card(title, box):
    im = v9.ground(); M = mbappe(500); T.shadowed(im, M, W - M.width + 40, H - M.height + 40)
    R, sr = T.cut(PH + "bay_three.png", 880); rx, ry = W - R.width - 330, H - R.height + 200; T.shadowed(im, R, rx, ry)
    # Harry 8 Dec: "circle Raphinha's heart" -> red ring on the crest (left chest), the Cunha circled-foot trick
    T.ring(im, rx + int(302 * sr), ry + int(352 * sr), rx=88, ry=74)
    v9.words(im, title, box, x=50, y=110, maxw=470, size=120); return im
out = []
for n, t, b in (("H1", ["THE RAPHINHA", "HABIT"], "EXPLAINED"), ("H2", ["THE BIELSA", "HABIT"], "EXPLAINED"), ("H3", ["THE 200%", "RULE"], "EXPLAINED")):
    p = O + f"thumb_v10_{n}.jpg"; T.save(card(t, b), p); out.append(p)
s = Image.new("RGB", (3 * 640 + 20, 360 + 190), (40, 40, 40))
for i, p in enumerate(out):
    t = Image.open(p); s.paste(t.resize((640, 360)), (i * 650, 0)); s.paste(t.resize((320, 180)), (i * 650, 370))
s.save(O + "thumbs_v10.jpg"); print(O + "thumbs_v10.jpg")
