"""Stadium: the grass, and the words that go round the ground.   python stadium_tex.py PACKS WORK

Prints how wide each word is against its height: those numbers live in components/toss/worlds/stadium/surfaces.ts (WIDE).
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from pics import finder, surface
PACKS, WORK = sys.argv[1], sys.argv[2]; OUT = f"{WORK}/tex"; os.makedirs(OUT, exist_ok=True)
surface(finder(PACKS), OUT, "turf", "tex_grass_ground", 1024, (.082, .165, .040), .9, .8)
WORDS = ["KNOWITBALL", "MIND THE WINDOW", "GOAL!", "WHAT A HIT!", "ROW Z!", "FULL HOUSE", "ONE MORE!", "LOUDER!"]
H, W, sq = 128, 1024, .74; im = Image.new("L", (W, 8 * H)); wide = []
for i, t in enumerate(WORDS):
    f = ImageFont.truetype("/usr/share/fonts/opentype/inter/InterDisplay-Black.otf", 400); b = f.getbbox(t); w, h = b[2] - b[0], b[3] - b[1]; g = Image.new("L", (w, h)); ImageDraw.Draw(g).text((-b[0], -b[1]), t, font=f, fill=255); wide.append(round(w * sq / h, 2)); im.paste(g.resize((W - 8, H - 16), Image.LANCZOS), (4, i * H + 8))
im.save(f"{OUT}/words_d.png"); print("WIDE =", wide)
