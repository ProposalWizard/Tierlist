"""The locked Knowitball brand kit (Harry, 8 Dec 2026, picked logo D: the cream wordmark).
One source: kit2.brand_big. Every static, thumbnail and watermark uses it.
    python3 socials.py  ->  .recordings/brand-kit/*.png"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics")
import kit2
kit2.WORD_GOLD = False
OUT = "/home/user/Tierlist/.recordings/brand-kit/"; os.makedirs(OUT, exist_ok=True)
GREEN_D, GREEN_L = (30, 70, 44), (44, 96, 60)

def pitch(w, h):
    """The banner's green: soft vertical mowing stripes, darker at the edges."""
    x = np.arange(w)[None, :, None]; y = np.arange(h)[:, None, None]
    stripe = ((x // max(1, w // 14)) % 2).astype(np.float32)
    base = np.array(GREEN_D, np.float32) + stripe * 8
    vig = 1 - 0.35 * (((x - w / 2) / (w / 2)) ** 2 * 0.6 + ((y - h / 2) / (h / 2)) ** 2 * 0.4)
    return Image.fromarray(np.clip(base * vig + 0 * y, 0, 255).astype("uint8")).convert("RGBA")

def lockup(icon, size):
    """The logo on transparent: icon in its rounded square + KNOWITBALL."""
    c = Image.new("RGBA", (icon * 7, int(icon * 1.6)))
    kit2.brand_big(c, cx=c.width // 2, y=int(icon * 0.25), icon=icon, size=size)
    return c.crop(c.getbbox())

L = lockup(300, 168); L.save(OUT + "logo-transparent.png")
for name, bg in [("logo-on-dark.png", (10, 12, 18)), ("logo-on-green.png", GREEN_D)]:
    im = Image.new("RGBA", (L.width + 160, L.height + 160), bg + (255,)); im.alpha_composite(L, (80, 80)); im.convert("RGB").save(OUT + name)

# profile picture: the icon alone, square (platforms crop it to a circle, so the ball sits in the middle)
ic = Image.open("/home/user/Tierlist/public/brand/knowitball-icon.png").convert("RGB").crop((150, 60, 470, 380)).resize((1080, 1080), Image.LANCZOS)   # same crop as the logo square, no cut-off text
ic.save(OUT + "profile-1080.png")

def banner(w, h, safe_w, safe_h, fname):
    im = pitch(w, h)
    lw = int(safe_w * 0.82); ll = L.resize((lw, int(L.height * lw / L.width)), Image.LANCZOS)
    if ll.height > safe_h * 0.8:
        lh = int(safe_h * 0.8); ll = L.resize((int(L.width * lh / L.height), lh), Image.LANCZOS)
    im.alpha_composite(ll, ((w - ll.width) // 2, (h - ll.height) // 2))
    im.convert("RGB").save(OUT + fname, quality=95)
    chk = im.copy(); d = ImageDraw.Draw(chk); x0, y0 = (w - safe_w) // 2, (h - safe_h) // 2
    d.rectangle([x0, y0, x0 + safe_w, y0 + safe_h], outline=(255, 60, 60), width=4)
    chk.convert("RGB").save(OUT + fname.replace(".", "-safe."), quality=85)

banner(2560, 1440, 1546, 423, "youtube-banner-2560x1440.jpg")   # YouTube: text safe area 1546x423
banner(1500, 500, 1500 - 2 * 160, 360, "x-header-1500x500.jpg")  # X: avatar overlaps bottom-left
print("\n".join(sorted(os.listdir(OUT))))
