"""PLAIN explainer cover (Harry, 7 Dec 2026: "plain background, very plain: 'The Cunha slip' / 'explained'").
python3 plain_cover.py <out.jpg> "<TITLE LINE 1>" "<TITLE LINE 2>" [bg=dark|green|white] [hero.png]"""
import os, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, "../../../.."))
sys.path.insert(0, os.path.join(HERE, "../v31-cunha-slip")); os.environ.setdefault("V31", "A")
import build7 as B
W, H = 1080, 1920
BGS = {"dark": (10, 12, 16), "green": (52, 208, 88), "white": (245, 245, 240)}
def fit(d, s, size, maxw):
    f = B.PX(size)
    while d.textlength(s, font=f) > maxw: size -= 4; f = B.PX(size)
    return f
def cover(out, l1, l2, bg="dark", hero=None):
    c = BGS[bg]; ink = (10, 12, 16) if bg != "dark" else (255, 255, 255)
    im = Image.new("RGBA", (W, H), c + (255,)); d = ImageDraw.Draw(im)
    y_mid = 960 if not hero else 640
    f1 = fit(d, l1, 170, W - 140)
    if f1.size < 120 and " " in l1:   # too long for one line: split into two balanced lines
        w = l1.split(); k = min(range(1, len(w)), key=lambda i: abs(len(" ".join(w[:i])) - len(" ".join(w[i:]))))
        l1 = " ".join(w[:k]) + "\n" + " ".join(w[k:]); f1 = B.PX(150)
        while max(d.textlength(x, font=f1) for x in l1.split("\n")) > W - 140: f1 = B.PX(f1.size - 4)
    bb1 = d.multiline_textbbox((0, 0), l1, font=f1, align="center", spacing=14)
    tag = l2.upper(); f2 = B.PX(84); bb2 = d.textbbox((0, 0), tag, font=f2)
    h1 = bb1[3] - bb1[1]; h2 = bb2[3] - bb2[1] + 40; gap = 46; top = y_mid - (h1 + gap + h2) // 2
    d.multiline_text(((W - (bb1[2] - bb1[0])) // 2 - bb1[0], top - bb1[1]), l1, font=f1, fill=ink, align="center", spacing=14)
    tw = bb2[2] - bb2[0]; x = (W - tw) // 2; y = top + h1 + gap
    pill = B.GREEN if bg != "green" else (10, 12, 16); tc = (10, 12, 16) if bg != "green" else (255, 255, 255)
    d.rectangle([x - 34, y, x + tw + 34, y + h2], fill=pill); d.text((x - bb2[0], y + 20 - bb2[1]), tag, font=f2, fill=tc)
    if hero:
        Hc = Image.open(hero).convert("RGBA"); s = 820 / Hc.height; Hc = Hc.resize((int(Hc.width * s), int(Hc.height * s)), Image.LANCZOS)
        if os.environ.get("COVER_OUTLINE", "0") == "1": Hc = B.outline2(Hc, 8)   # Harry, 9 Dec: no white outline on players
        import numpy as np; a = np.array(Hc); n = 90; a[-n:, :, 3] = (a[-n:, :, 3] * np.linspace(1, 0, n)[:, None]).astype(np.uint8); Hc = Image.fromarray(a)   # the photo is cut at the boot: fade it, no hard edge
        im.alpha_composite(Hc, ((W - Hc.width) // 2, 880))
    f3 = B.PX(34); s3 = "KNOWITBALL"; d.text(((W - d.textlength(s3, font=f3)) // 2, 1560 if not hero else 1740), s3, font=f3, fill=ink if bg != "dark" else (150, 156, 166))
    im.convert("RGB").save(out, quality=95); return out
if __name__ == "__main__":
    a = sys.argv; print(cover(a[1], a[2], a[3], a[4] if len(a) > 4 else "dark", a[5] if len(a) > 5 else None))
