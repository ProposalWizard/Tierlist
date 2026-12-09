"""PLAIN YouTube thumbnail, 16:9: the "The Cunha slip / EXPLAINED" cover look turned sideways (Harry, 9 Dec 2026:
"give me the Haaland paradox explained in the same look as cunha slip explained"; "people read from top left to
bottom right"). Near-black background, title top-left in white, the green EXPLAINED box under it, the hero on the right
(no white outline, bottom faded), small KNOWITBALL bottom-left.
python3 plain_thumb.py <out.jpg> "<title>" "<tag>" <hero.png> [hero_height] [hero_x_offset]"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
W, H = 1280, 720; BG = (10, 12, 16); GREEN = (52, 208, 88)
F = "/home/user/Tierlist/.recordings/fonts/Poppins-ExtraBold.ttf"
def PX(n): return ImageFont.truetype(F, n)
def thumb(out, title, tag, hero, hh=700, dx=0, maxw=640):
    im = Image.new("RGBA", (W, H), BG + (255,))
    Hc = Image.open(hero).convert("RGBA"); Hc = Hc.crop(Hc.getbbox()); s = hh / Hc.height
    Hc = Hc.resize((int(Hc.width * s), hh), Image.LANCZOS)
    a = np.array(Hc); n = min(110, hh // 5); a[-n:, :, 3] = (a[-n:, :, 3] * np.linspace(1, 0, n)[:, None]).astype(np.uint8)
    im.alpha_composite(Image.fromarray(a), (W - Hc.width + dx, H - Hc.height + 10))
    d = ImageDraw.Draw(im); words = title.split(); lines = []
    # split the title into 2 lines, then make it as big as fits the left 640 px
    k = min(range(1, len(words)), key=lambda i: abs(len(" ".join(words[:i])) - len(" ".join(words[i:])))) if len(words) > 1 else 1
    lines = [" ".join(words[:k]), " ".join(words[k:])] if len(words) > 1 else words
    size = 150
    while max(d.textlength(l, font=PX(size)) for l in lines) > maxw: size -= 4
    f = PX(size); y = 60
    for l in lines:
        bb = d.textbbox((0, 0), l, font=f); d.text((56 - bb[0], y - bb[1]), l, font=f, fill=(255, 255, 255)); y += bb[3] - bb[1] + 22
    f2 = PX(74); t = tag.upper(); bb = d.textbbox((0, 0), t, font=f2); y += 22
    d.rectangle([50, y, 50 + bb[2] - bb[0] + 60, y + bb[3] - bb[1] + 40], fill=GREEN); d.text((80 - bb[0], y + 20 - bb[1]), t, font=f2, fill=BG)
    f3 = PX(30); d.text((56, H - 64), "KNOWITBALL", font=f3, fill=(150, 156, 166))
    im.convert("RGB").save(out, quality=95); return out
if __name__ == "__main__":
    a = sys.argv; print(thumb(a[1], a[2], a[3], a[4], int(a[5]) if len(a) > 5 else 700, int(a[6]) if len(a) > 6 else 0))
