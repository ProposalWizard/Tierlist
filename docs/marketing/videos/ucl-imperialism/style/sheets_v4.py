"""Round 4 comparison sheets. python3 sheets_v4.py <v4-dir> <v3-dir>"""
import sys
from PIL import Image, ImageDraw, ImageFont
out, v3 = sys.argv[1:3]
try: F = ImageFont.truetype("/home/user/Tierlist/.recordings/fonts/Outfit-VF.ttf", 44)
except Exception: F = ImageFont.load_default()
def tile(path, label, w=1600):
    im = Image.open(path).convert("RGB"); h = round(im.height * w / im.width)
    t = Image.new("RGB", (w, h + 76), (8, 10, 30)); t.paste(im.resize((w, h), Image.LANCZOS), (0, 76))
    ImageDraw.Draw(t).text((22, 12), label, font=F, fill=(255, 255, 255)); return t
def stack(tiles, name):
    s = Image.new("RGB", (tiles[0].width, sum(t.height for t in tiles) + 16 * (len(tiles) - 1)), (0, 0, 0)); y = 0
    for t in tiles: s.paste(t, (0, y)); y += t.height + 16
    s.save(f"{out}/{name}", quality=90); print("wrote", f"{out}/{name}", s.size)
stack([tile(f"{v3}/board-B2.png", "LAST ROUND  B2"), tile(f"{out}/board-B2w.png", "NEW  B2: higher camera, real water, more cartoon"), tile(f"{out}/wheel-B2.png", "NEW  B2 wheel (kept)")], "compare-board-v4.jpg")
stack([tile(f"{out}/stadium-still.png", "THE STADIUM  from the game's own 3D match, at night"), tile(f"{out}/card-S.png", "Match card over the stadium"), tile(f"{out}/lineup-S.png", "Line-up card, attackers"), tile(f"{out}/lineup2-S.png", "Line-up card, defenders")], "compare-pregame-v4.jpg")
