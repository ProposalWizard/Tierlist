"""Puts finished raiders on the map without printing everything else again: `python join.py <folder with man-<name>.png> <public/royale> <kind>=<name> ...`. Each takes the place of that kind of raider, on a sheet of their own; the old pictures stay where they are."""
import sys, json, os
import numpy as np
from PIL import Image
src, dst = sys.argv[1:3]; J = json.load(open(f"{dst}/sheets.json")); n = J.get("cast", J["sheets"]); J["cast"] = n; J["sheets"] = n + 1; W, H, FEET, K, PAD = 232, 236, 174, 0.86, 4; items = []
for a in sys.argv[3:]:
    kind, name = a.split("="); im = Image.open(f"{src}/man-{name}.png")
    for j in range(5):
        for i in range(12):
            c = im.crop((i * W, j * H, i * W + W, j * H + H)); b = c.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox(); c = c.crop(b); k = (max(1, round(c.width * K)), max(1, round(c.height * K))); items.append((f"m-{kind}-{j}-{i}", c.convert("RGBa").resize(k, Image.LANCZOS).convert("RGBA"), (W / 2 - b[0]) * K, (FEET - b[1]) * K))
items.sort(key=lambda t: -t[1].height); S = Image.new("RGBA", (2048, 2048)); x = y = row = 0
for name, c, ax, ay in items:
    if x + c.width + PAD > 2048: x = 0; y += row + PAD; row = 0
    S.paste(c, (x, y)); J["pics"][name] = [n, x, y, c.width, c.height, round(ax, 1), round(ay, 1), round(1 / K, 4)]; x += c.width + PAD; row = max(row, c.height)
S = S.crop((0, 0, 2048, 2048)); assert y + row < 2048; S.save(f"{dst}/sheet{n}.webp", quality=86, alpha_quality=92, method=5); json.dump(J, open(f"{dst}/sheets.json", "w"), separators=(",", ":")); print(len(items), "pictures,", os.path.getsize(f"{dst}/sheet{n}.webp") // 1024, "KB, sheet filled to", y + row)
