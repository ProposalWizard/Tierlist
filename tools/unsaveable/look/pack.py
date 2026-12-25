"""Pack the game's pictures small. python3 pack.py <folder of renders> <public/unsaveable/img>"""
import os, sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
def put(im, name, q, **k): im.save(f"{out}/{name}.webp", quality=q, method=6, **k); print(f"{name}.webp {im.size} {os.path.getsize(f'{out}/{name}.webp') / 1000:.0f} KB")
o = lambda f: Image.open(f"{src}/{f}")
if os.path.exists(f"{src}/F_plate.png"): put(o("F_plate.png").convert("RGB"), "goal", 80)
# the net is cut to the goal's mouth (300 x 222 points at 115, 334) with 8 points round it
if os.path.exists(f"{src}/F_net.png"): put(o("F_net.png").convert("RGBA").crop((214, 652, 214 + 632, 652 + 476)), "net", 82, alpha_quality=88)
if os.path.exists(f"{src}/F_hero.png"): put(o("F_hero.png").convert("RGB"), "home", 80)
put(o("ball.png").convert("RGBA").resize((200, 200), Image.LANCZOS), "ball", 88)
for k in ("rd", "rt", "rm", "rb", "ct", "cm", "cb"): put(o(f"k2/k_{k}_no.png").convert("RGBA").resize((520, 520), Image.LANCZOS), f"k-{k}", 80, alpha_quality=90)
