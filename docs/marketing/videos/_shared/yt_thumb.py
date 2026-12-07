"""YouTube THUMBNAIL (1280x720) for the long explainers, in the plain cover look.
python3 yt_thumb.py <out.jpg> "<BIG WORDS>" "<GREEN BOX>" <hero.png> [mystery.png] [bg=dark|green]
Big words left, the hero cut-out right (outlined, big), an optional black "?" silhouette behind him."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../v31-cunha-slip")); os.environ.setdefault("V31", "A")
import build7 as B
W, H = 1280, 720
OUTLINE = int(os.environ.get("OUTLINE", "9"))   # white edge round the cut-out (Harry 7 Dec: 9 too thick for the Cunha slip)
def thumb(out, big, box, hero, mystery=None, bg="dark"):
    c = (10, 12, 16) if bg == "dark" else (52, 208, 88)
    im = Image.new("RGBA", (W, H), c + (255,)); d = ImageDraw.Draw(im)
    # soft light behind the hero
    g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).ellipse([700, 40, 1300, 760], fill=70)
    from PIL import ImageFilter
    im = Image.composite(Image.new("RGBA", (W, H), (60, 70, 80, 255)), im, g.filter(ImageFilter.GaussianBlur(110))); d = ImageDraw.Draw(im)
    if mystery:
        M = Image.open(mystery).convert("RGBA"); s = 470 / M.height; M = M.resize((int(M.width * s), int(M.height * s)), Image.LANCZOS)
        S = B.outline2(B.silhouette(M), 6); qx, qy, q = B.fit_q(S, margin=10, top=200); S.alpha_composite(q, (int(qx), int(qy)))
        im.alpha_composite(S, (W - S.width - 10, H - S.height - 20))
    Hc = Image.open(hero).convert("RGBA"); s = (600 if mystery else 690) / Hc.height; Hc = Hc.resize((int(Hc.width * s), int(Hc.height * s)), Image.LANCZOS)
    Hc = B.outline2(Hc, OUTLINE); a = np.array(Hc); n = 70; a[-n:, :, 3] = (a[-n:, :, 3] * np.linspace(1, 0, n)[:, None]).astype(np.uint8)
    Hc = Image.fromarray(a); im.alpha_composite(Hc, (W - Hc.width - (250 if mystery else 40), H - Hc.height + 10))
    d = ImageDraw.Draw(im)
    # big words, up to 3 lines, left half
    lines = big.split("|"); y = 110
    for ln in lines:
        size = 132; f = B.PX(size)
        while d.textlength(ln, font=f) > (540 if mystery else 600): size -= 4; f = B.PX(size)
        bb = d.textbbox((0, 0), ln, font=f)
        d.text((60 + 6 - bb[0], y + 6 - bb[1]), ln, font=f, fill=(0, 0, 0))
        d.text((60 - bb[0], y - bb[1]), ln, font=f, fill=(255, 255, 255)); y += bb[3] - bb[1] + 26
    f2 = B.PX(68); bb = d.textbbox((0, 0), box, font=f2); y += 14
    d.rectangle([52, y, 52 + bb[2] - bb[0] + 52, y + bb[3] - bb[1] + 40], fill=B.GREEN)
    d.text((78 - bb[0], y + 20 - bb[1]), box, font=f2, fill=(10, 12, 16))
    im.convert("RGB").save(out, quality=95); return out
if __name__ == "__main__":
    a = sys.argv; print(thumb(a[1], a[2], a[3], a[4], a[5] if len(a) > 5 and a[5] != "-" else None, a[6] if len(a) > 6 else "dark"))
