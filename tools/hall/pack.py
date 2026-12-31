"""Finished pictures for the game: python3 tools/hall/pack.py <folder of renders> <repo>/public/star/hall
Each is brought down to the size it is shown at (which also takes the last of the grain out) and saved as WebP."""
import os, sys
from PIL import Image

SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
# render name: (file name, height in the game, quality)
JOBS = {"ball": ("ball", 900, 86), **{n: (n, 260, 84) for n in ("cup-gold", "cup-silver", "jug-silver", "globe-gold", "star-gold", "plaque-gold", "boot-gold")},
        "still-tall": ("museum-tall", 1800, 74), "still-wide": ("museum-wide", 1080, 76), "still-tall-glow": ("museum-tall-glow", 900, 70), "still-wide-glow": ("museum-wide-glow", 540, 70), "hall-bay": ("museum-bay", 2048, 80), "hall-glow": ("museum-bay-glow", 1024, 74),
        "wall-big": ("wall-big", None, 74), "wall-small": ("wall-small", None, 74), "wall-tile": ("wall-tile", None, 72), "wall-lit": ("wall-lit", None, 74), "shirt": ("shirt", None, 86), "shirt-m": ("shirt-m", None, 70),
        "desk-tall": ("desk-tall", 1800, 72), "desk-wide": ("desk-wide", 1080, 74), "card-front": ("card-front", 1000, 84), "card-back": ("card-back", 900, 82), "card-blank": ("card-blank", 900, 82)}
GAIN = {"wall-big": 1.35, "wall-small": 1.35, "wall-tile": 1.35}      # a phone in daylight
CROP = {"ball", "cup-gold", "cup-silver", "jug-silver", "globe-gold", "star-gold", "plaque-gold", "boot-gold"}      # stood on their own bottom edge
total = 0
for name, (to, high, q) in JOBS.items():
    p = f"{SRC}/{name}.png"
    if not os.path.exists(p): continue
    im = Image.open(p); im = im.convert("RGBA" if im.mode in ("RGBA", "LA") else "RGB")
    if name in GAIN: im = im.point(lambda v: min(255, round(v * GAIN[name])))
    if name in CROP:
        b = im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox(); im = im.crop(b)
        high = round(high * im.height / Image.open(p).height) if name != "ball" else high
    if high and im.height > high: im = im.resize((round(im.width * high / im.height), high), Image.LANCZOS)
    f = f"{OUT}/{to}.webp"; im.save(f, quality=q, method=6, alpha_quality=90); total += os.path.getsize(f); print(f"{to}.webp {im.width}x{im.height} {os.path.getsize(f) // 1024} KB")
print("total", total // 1024, "KB")
