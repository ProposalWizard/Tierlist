"""v10, 8 Dec 2026 (Mikey 18:49: Mbappe smaller, head outline not cut off; Harry: circle his heart. Harry: "I like the raphina habit ... mbappe behind him with his eyes crossed out", and wants more
names like "the Cunha slip"). Cunha black scheme (v9), Raphinha in colour, Mbappe grey behind with red X eyes.
python3 thumb_v10.py -> .recordings/v32long/thumb_v10_{H1,H2,H3}.jpg + thumbs_v10.jpg"""
import sys; sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/v32-raphinha-explainer/long")
import importlib; v9 = importlib.import_module("thumb_v9")  # reruns v9 on import (cheap), gives ground/words/grey
T = v9.T; W, H = v9.W, v9.H; PH, O = v9.PH, v9.O
from PIL import Image, ImageDraw
BDO = True
OL = 6  # outline width (Harry 8 Dec: "make the outlines smaller"; was 10)
EYES = ((407, 186), (497, 180))  # in mb_full.png pixels, read off a grid (scratchpad mbgrid.jpg)
def mbappe(h):
    # grey FIRST, then the white outline (Harry 8 Dec: "fix the outlines on mbappe" - greying after dimmed it)
    raw = Image.open(PH + "mb_full.png")  # uncropped: whole hair (Harry 8 Dec)
    raw = raw.convert("RGBA"); s = h / raw.height
    raw = raw.resize((int(raw.width * s), h), Image.LANCZOS); G = T.B.outline2(T.pad(v9.grey(raw), OL + 4), OL); d = ImageDraw.Draw(G); o = OL + 4
    r = int(38 * s)
    for ex, ey in EYES:
        x, y = int(ex * s) + o, int(ey * s) + o
        for c, w in (((0, 0, 0), 16), ((235, 30, 40), 10)):
            d.line([x - r, y - r, x + r, y + r], fill=c, width=w); d.line([x - r, y + r, x + r, y - r], fill=c, width=w)
    return G
def card(title, box):
    im = v9.ground(); M = mbappe(500); T.shadowed(im, M, W - M.width + 40, H - M.height + 40)
    R, sr = T.cut(PH + "bay_three_full.png", 860, OL); rx, ry = W - R.width - 300, -5; T.shadowed(im, R, rx, ry)  # uncropped photo: whole head
    # Harry 8 Dec: "circle Raphinha's heart" -> red ring on the crest (left chest), the Cunha circled-foot trick
    # ring removed (Harry 8 Dec: "remove the circle")
    pass  # T.ring(im, rx + OL + int(333 * sr), ry + OL + int(400 * sr), rx=88, ry=74)
    if BDO:  # Harry 8 Dec: "can we add a balon dor" - the trophy under the words, with a soft gold glow
        from PIL import ImageFilter
        # 8 Dec: "a bit smaller and clearer, maybe with a question mark on it"
        from PIL import ImageEnhance
        src = Image.open(PH + "ballondor2.png").convert("RGBA"); a = src.getchannel("A")
        rgb = ImageEnhance.Contrast(ImageEnhance.Brightness(src.convert("RGB")).enhance(1.15)).enhance(1.25).filter(ImageFilter.UnsharpMask(4, 160, 2))
        rgb.putalpha(a); rgb.save("/tmp/bdo_clear.png")
        Bt, _ = T.cut("/tmp/bdo_clear.png", 235, OL); bx, by = 140, H - Bt.height - 14
        dq = ImageDraw.Draw(Bt); fq = T.B.PX(118); cx, cy = Bt.width // 2, int(Bt.height * 0.27)
        dq.text((cx, cy), "?", font=fq, anchor="mm", fill=(255, 255, 255), stroke_width=9, stroke_fill=(0, 0, 0))
        g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).ellipse([bx - 70, by - 50, bx + Bt.width + 70, by + Bt.height * 0.7], fill=150)
        im.alpha_composite(Image.composite(Image.new("RGBA", (W, H), (230, 180, 60, 255)), Image.new("RGBA", (W, H), (0, 0, 0, 0)), g.filter(ImageFilter.GaussianBlur(60))))
        T.shadowed(im, Bt, bx, by)
    v9.words(im, title, box, x=50, y=90 if BDO else 110, maxw=470, size=120); return im
out = []
for n, t, b in (("H1", ["THE RAPHINHA", "HABIT"], "EXPLAINED"), ("H2", ["THE BIELSA", "HABIT"], "EXPLAINED"), ("H3", ["THE 200%", "RULE"], "EXPLAINED")):
    p = O + f"thumb_v10_{n}.jpg"; T.save(card(t, b), p); out.append(p)
s = Image.new("RGB", (3 * 640 + 20, 360 + 190), (40, 40, 40))
for i, p in enumerate(out):
    t = Image.open(p); s.paste(t.resize((640, 360)), (i * 650, 0)); s.paste(t.resize((320, 180)), (i * 650, 370))
s.save(O + "thumbs_v10.jpg"); print(O + "thumbs_v10.jpg")
