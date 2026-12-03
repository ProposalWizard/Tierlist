#!/usr/bin/env python3
"""Make a labelled picture for the Everything Left list.
Usage:
  label.py OUT.jpg  IMG[:LABEL] [IMG[:LABEL] ...]  [--box IDX,x,y,w,h[,TEXT]] ...
Each IMG becomes one panel (side by side), with LABEL in a bar on top.
--box draws a yellow ring on panel IDX (0-based) at x,y,w,h in the picture's
own pixels (a 390x844 screenshot at 2x is 780x1688), with TEXT beside it.
Keep to 3 panels at most. Text: plain English, a few words.
"""
import sys
from PIL import Image, ImageDraw, ImageFont
F = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
out, rest = sys.argv[1], sys.argv[2:]
panels, boxes = [], []
i = 0
while i < len(rest):
    if rest[i] == "--box":
        p = rest[i + 1].split(",", 5); boxes.append((int(p[0]), *map(int, p[1:5]), p[5] if len(p) > 5 else "")); i += 2
    else:
        path, _, label = rest[i].partition(":"); panels.append((Image.open(path).convert("RGB"), label)); i += 1
H = max(im.size[1] for im, _ in panels)
panels = [(im.resize((round(im.size[0] * H / im.size[1]), H)) if im.size[1] != H else im, l) for im, l in panels]
bar = 110 if any(l for _, l in panels) else 0
gap = 20
W = sum(im.size[0] for im, _ in panels) + gap * (len(panels) - 1)
canvas = Image.new("RGB", (W, H + bar), (15, 15, 20))
d = ImageDraw.Draw(canvas)
xs, x = [], 0
for im, label in panels:
    canvas.paste(im, (x, bar)); xs.append(x)
    if label:
        size = 52
        f = ImageFont.truetype(F, size)
        while d.textlength(label, font=f) > im.size[0] - 40 and size > 24:
            size -= 2; f = ImageFont.truetype(F, size)
        d.text((x + 24, (bar - size) // 2 - 4), label, fill=(255, 205, 70), font=f)
    x += im.size[0] + gap
fb = ImageFont.truetype(F, 34)
for idx, bx, by, bw, bh, text in boxes:
    X, Y = xs[idx] + bx, bar + by
    for k in range(7):
        d.rounded_rectangle((X - k, Y - k, X + bw + k, Y + bh + k), radius=18, outline=(255, 225, 0) if k < 5 else (0, 0, 0))
    if text:
        tw = d.textlength(text, font=fb); ty = Y + bh + 12 if Y + bh + 60 < H + bar else Y - 52
        tx = min(max(X, xs[idx] + 8), xs[idx] + panels[idx][0].size[0] - tw - 24)
        d.rounded_rectangle((tx - 10, ty - 4, tx + tw + 10, ty + 44), radius=10, fill=(0, 0, 0))
        d.text((tx, ty), text, fill=(255, 225, 0), font=fb)
if canvas.size[0] > 2400:
    r = 2400 / canvas.size[0]; canvas = canvas.resize((2400, round(canvas.size[1] * r)))
canvas.save(out, quality=82)
print(out, canvas.size)
