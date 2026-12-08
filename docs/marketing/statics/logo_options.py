"""Logo colour options side by side, big, on the two grounds we use (dark video, pitch green).
    python3 logo_options.py  ->  .recordings/look/logo-options.png"""
import sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics")
import kit2
FT = "/home/user/Tierlist/.recordings/fonts/Poppins-Bold.ttf"
OPTS = [
    ("A  Now: gold to orange", dict(kit2.GOLD), True),
    ("B  Gold, no orange", dict(stops=[(0.0, (255, 248, 190)), (0.45, (255, 214, 70)), (0.6, (240, 190, 40)), (1.0, (196, 140, 20))],
        rim=(120, 80, 10), drop=(50, 32, 0), glow=(255, 210, 80, 90), edge=(255, 210, 80, 230)), True),
    ("C  Ballon d'Or champagne", dict(stops=[(0.0, (255, 250, 220)), (0.45, (236, 210, 140)), (0.6, (214, 180, 100)), (1.0, (160, 120, 50))],
        rim=(95, 70, 25), drop=(40, 28, 8), glow=(240, 215, 150, 70), edge=(230, 205, 140, 230)), True),
    ("D  Old cream", dict(kit2.GOLD), False),
]
W, RH = 1400, 230; grounds = [(10, 12, 18), (24, 70, 40)]
out = Image.new("RGBA", (W, RH * len(OPTS)), (0, 0, 0, 255)); d = ImageDraw.Draw(out)
for i, (name, g, gold) in enumerate(OPTS):
    kit2.GOLD = g; kit2.WORD_GOLD = gold
    for j, gc in enumerate(grounds):
        tile = Image.new("RGBA", (W // 2, RH), gc + (255,))
        kit2.brand_big(tile, cx=W // 4, y=55, icon=110, size=64)
        out.alpha_composite(tile, (j * W // 2, i * RH))
    d.text((18, i * RH + 12), name, font=ImageFont.truetype(FT, 26), fill=(255, 255, 255))
    d.line([(0, i * RH), (W, i * RH)], fill=(80, 80, 80), width=2)
out.convert("RGB").save("/home/user/Tierlist/.recordings/look/logo-options.png"); print("ok")
