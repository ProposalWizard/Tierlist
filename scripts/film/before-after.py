#!/usr/bin/env python3
"""ONE BEFORE-AND-AFTER PICTURE for Harry (Everything Left, 25 Dec 2026).

  python3 scripts/film/before-after.py out.png "red:TODAY: words=a.jpg,b.jpg" "green:NEW: words=c.jpg,d.jpg"

Each argument is a row: colour (red, green or grey), its heading, then the stills side by side.
A still may be cut to part of its height: a.jpg@0.25-0.85. One still a row is readable on a phone without zooming.
"""
import re, sys, textwrap
from PIL import Image, ImageDraw, ImageFont

COL = {"red": (178, 34, 34), "green": (22, 122, 62), "grey": (70, 80, 90)}
BG, PAD, GAP = (246, 248, 250), 24, 24

def font(px):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
        try: return ImageFont.truetype(p, px)
        except OSError: pass
    return ImageFont.load_default(px)

def still(arg):
    m = re.match(r"(.+?)(?:@([\d.]+)-([\d.]+))?$", arg)
    im = Image.open(m[1]).convert("RGB")
    return im.crop((0, int(im.height * float(m[2])), im.width, int(im.height * float(m[3])))) if m[2] else im

out, rows = sys.argv[1], sys.argv[2:]
W, parts = 0, []
for r in rows:
    m = re.match(r"(red|green|grey):(.*?)=(.+)$", r)
    ims = [still(x) for x in m[3].split(",")]
    parts.append((COL[m[1]], m[2].strip(), ims)); W = max(W, sum(i.width for i in ims) + GAP * (len(ims) - 1))
f = font(46 if W > 900 else 38); per = max(12, int(W / (f.getlength("abcdefghijklmnop") / 16)))
blocks = []
for c, head, ims in parts:
    lines = textwrap.wrap(head, per)
    blocks.append((c, lines, ims, 58 * len(lines) + 22, max(i.height for i in ims)))
H = PAD + sum(t + h + 40 for _, _, _, t, h in blocks)
o = Image.new("RGB", (W + PAD * 2, H), BG); d = ImageDraw.Draw(o); y = PAD
for c, lines, ims, t, h in blocks:
    for n, l in enumerate(lines): d.text((PAD, y + n * 58), l, font=f, fill=c)
    y += t; x = PAD + (W - sum(i.width for i in ims) - GAP * (len(ims) - 1)) // 2
    for i in ims: o.paste(i, (x, y)); x += i.width + GAP
    y += h + 40
o.save(out); print(out, o.size)
