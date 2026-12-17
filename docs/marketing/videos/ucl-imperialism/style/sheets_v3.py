"""Round 3 comparison sheets. python3 sheets_v3.py <out-dir> <structure/img> <decode/img>"""
import sys
from PIL import Image, ImageDraw, ImageFont
out, st, de = sys.argv[1:4]
try: F = ImageFont.truetype("/home/user/Tierlist/.recordings/fonts/Outfit-VF.ttf", 44)
except Exception: F = ImageFont.load_default()
W = 1600
def tile(path, label, w=W):
    im = Image.open(path).convert("RGB"); h = round(im.height * w / im.width)
    im = im.resize((w, h), Image.LANCZOS)
    t = Image.new("RGB", (w, h + 76), (8, 10, 30)); t.paste(im, (0, 76))
    ImageDraw.Draw(t).text((22, 12), label, font=F, fill=(255, 255, 255)); return t
def stack(tiles, name, cols=1):
    rows = [tiles[i:i + cols] for i in range(0, len(tiles), cols)]
    w = max(sum(t.width for t in r) + 16 * (len(r) - 1) for r in rows)
    h = sum(max(t.height for t in r) for r in rows) + 16 * (len(rows) - 1)
    s = Image.new("RGB", (w, h), (0, 0, 0)); y = 0
    for r in rows:
        x = 0
        for t in r: s.paste(t, (x, y)); x += t.width + 16
        y += max(t.height for t in r) + 16
    s.save(f"{out}/{name}", quality=90); print("wrote", f"{out}/{name}", s.size)
stack([tile(f"{de}/pp_000024.jpg", "HIS VIDEO (the board)"), tile(f"{out}/board-B1.png", "B1  Night pitch under the floodlights"), tile(f"{out}/board-B2.png", "B2  Light show (prism colours and stars)")], "compare-board-v3.jpg")
stack([tile(f"{st}/wheel.jpg", "HIS VIDEO (the wheel)"), tile(f"{out}/wheel-B1.png", "B1  wheel"), tile(f"{out}/wheel-B2.png", "B2  wheel")], "compare-wheel-v3.jpg")
stack([tile(f"{st}/card.jpg", "HIS VIDEO (the match card)"), tile(f"{out}/card-C.png", "C  Match card (night broadcast)"), tile(f"{out}/lineup-C.png", "C  Line-up card, attackers"), tile(f"{out}/lineup2-C.png", "C  Line-up card, defenders")], "compare-pregame-v3.jpg")
