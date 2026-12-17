#!/usr/bin/env python3
"""Cover for a where-are-they-now short (v63 United, v64 Arsenal, v65 Benfica).

short-cover skill: full screen (Harry 10 Dec, MSN cover: "Full screen"), the real team photo,
a huge hook, everything that matters inside y 285-1635 so the 4:5 and Facebook crops keep it,
no white sticker outlines, no bottom blur, logo by kit2.brand_big only (RUL-KIB-012).
The cover carries a press photo, so it stays in .recordings/, never in git.

  python3 cover.py --photo PHOTO --out cover.jpg --line1 "MAN UNITED 2017" --line2 "WHERE ARE THEY NOW?" \
      [--fx 0.5] [--crop x0,y0,x1,y1]   (crop = the part of the photo to show, in photo px)
"""
import argparse, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(HERE + "/../../statics"))
import kit2  # noqa: E402

W, H = 1080, 1920
FONT = "/home/user/Tierlist/.recordings/fonts/Poppins-ExtraBold.ttf"
GOLD = (255, 205, 40)


def fit(d, t, size, maxw):
    while size > 40 and d.textlength(t, font=ImageFont.truetype(FONT, size)) > maxw:
        size -= 4
    return ImageFont.truetype(FONT, size)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--photo", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--line1", required=True)
    ap.add_argument("--line2", default="WHERE ARE THEY NOW?")
    ap.add_argument("--crop", default=None)
    ap.add_argument("--fx", type=float, default=0.5)
    a = ap.parse_args()

    ph = Image.open(a.photo).convert("RGB")
    if a.crop:
        ph = ph.crop(tuple(int(v) for v in a.crop.split(",")))
    # the team fills the lower two thirds: fit the photo to the width, then make it tall enough
    top = 520                                            # the team fills everything under the hook (Harry: no empty top half)
    k = max(W / ph.width, (H - top) / ph.height)
    big = ph.resize((round(ph.width * k), round(ph.height * k)), Image.LANCZOS)
    x0 = int((big.width - W) * a.fx)
    im = Image.new("RGB", (W, H), (8, 10, 16))
    # a blurred, darkened copy behind fills the top; the sharp team sits from y 560
    bg = ph.resize((round(ph.width * H / ph.height), H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(30))
    bx = (bg.width - W) // 2
    im.paste(bg.crop((bx, 0, bx + W, H)).point(lambda v: int(v * 0.45)), (0, 0))
    team = big.crop((x0, 0, x0 + W, min(big.height, H - top)))
    m = Image.new("L", team.size, 255)
    ImageDraw.Draw(m).rectangle([0, 0, W, 90], fill=0)
    m = m.filter(ImageFilter.GaussianBlur(40))           # soft top edge into the dark band
    im.paste(team, (0, top), m)
    im = im.convert("RGBA")

    d = ImageDraw.Draw(im)
    sh = Image.new("RGBA", (W, H)); ds = ImageDraw.Draw(sh)
    y = 300
    for t, fill, s in ((a.line1, (255, 255, 255, 255), 120), (a.line2, GOLD + (255,), 112)):
        f = fit(d, t, s, W - 110)
        ds.text((W / 2 + 5, y + 9), t, font=f, fill=(0, 0, 0, 240), anchor="ma", stroke_width=10, stroke_fill=(0, 0, 0, 240))
        d.text((W / 2, y), t, font=f, fill=fill, anchor="ma", stroke_width=7, stroke_fill=(10, 10, 14, 255))
        y += int(f.size * 1.08)
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))   # soft shadow, then the text again on top
    d = ImageDraw.Draw(im); y = 300
    for t, fill, s in ((a.line1, (255, 255, 255, 255), 120), (a.line2, GOLD + (255,), 112)):
        f = fit(d, t, s, W - 110)
        d.text((W / 2, y), t, font=f, fill=fill, anchor="ma", stroke_width=7, stroke_fill=(10, 10, 14, 255))
        y += int(f.size * 1.08)
    kit2.brand_big(im, cx=W // 2, y=1838, icon=72, size=40)   # on the grass, under the players
    im.convert("RGB").save(a.out, quality=93)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
