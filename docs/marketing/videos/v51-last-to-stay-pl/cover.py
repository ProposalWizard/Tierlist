"""v51 cover (v35's cover, in Premier League colours). A big hook, the ring with the PL trophy inside, the big six
large on white discs, one club flying out of the gap. Everything sits inside the phone safe zone (x 130-950, y 270-1480).
    python3 cover.py   ->  .recordings/v51/cover.jpg (1080x1920)"""
import math, os, sys
sys.argv = [sys.argv[0]]
import build as B
from PIL import Image, ImageDraw, ImageFilter

W, H = 1080, 1920
ID = {n: i for n, i in B.CLUBS}
im = B._bg_pl(cover=True)

def glow_text(xy, text, font, fill, glow=(190, 40, 200), r=22, op=200):
    g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).text(xy, text, font=font, fill=glow + (op,), anchor="mm")
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(r)))
    s = Image.new("RGBA", (W, H)); ImageDraw.Draw(s).text((xy[0], xy[1] + 8), text, font=font, fill=(10, 0, 14, 190), anchor="mm")
    im.alpha_composite(s.filter(ImageFilter.GaussianBlur(8)))
    ImageDraw.Draw(im).text(xy, text, font=font, fill=fill, anchor="mm")

def put(name, size, cx, cy, rot=0):
    b = B._badge(ID[name], int(size))
    if rot: b = b.rotate(rot, resample=Image.BICUBIC, expand=True)
    im.alpha_composite(b, (int(cx - b.width / 2), int(cy - b.height / 2)))

glow_text((W / 2, 340), "LAST ONE IN", B.fit("LAST ONE IN", B.PX, 130, 800), B.WHITE)
glow_text((W / 2, 470), "WINS THE PL", B.fit("WINS THE PL", B.PX, 120, 800), B.GREEN, glow=(0, 160, 90), op=200)

CX, CY, R, LN = 540, 990, 380, 16
gap_c, gw = math.radians(-38), math.radians(34)
ring = Image.new("RGBA", (W, H)); rd = ImageDraw.Draw(ring)
rd.arc([CX - R, CY - R, CX + R, CY + R], math.degrees(gap_c + gw / 2), math.degrees(gap_c - gw / 2) + 360, fill=B.WHITE + (255,), width=LN)
for a in (gap_c + gw / 2, gap_c - gw / 2):
    x, y = CX + (R - LN / 2) * math.cos(a), CY + (R - LN / 2) * math.sin(a); rd.ellipse([x - LN / 2, y - LN / 2, x + LN / 2, y + LN / 2], fill=B.WHITE)
g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([CX - 320, CY - 350, CX + 320, CY + 320], fill=(170, 40, 190, 140))
im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
im.alpha_composite(ring.filter(ImageFilter.GaussianBlur(18))); im.alpha_composite(ring)
th = 520; tr = B.TROPHY.resize((int(B.TROPHY.width * th / B.TROPHY.height), th), Image.LANCZOS)
im.alpha_composite(tr, (CX - tr.width // 2, CY - th // 2 - 60))

for n, x, y, s, rt in (("LIVERPOOL", 330, 900, 150, -8), ("ARSENAL", 750, 880, 150, 8), ("MAN CITY", 300, 1150, 140, 6),
                       ("CHELSEA", 780, 1140, 140, -6), ("SPURS", 540, 1230, 150, 0)):
    put(n, s, x, y, rt)
ex, ey = CX + (R + 10) * math.cos(gap_c), CY + (R + 10) * math.sin(gap_c)
pr = Image.new("RGBA", (W, H)); ImageDraw.Draw(pr).ellipse([ex - 105, ey - 105, ex + 105, ey + 105], outline=B.PINK + (230,), width=7)
im.alpha_composite(pr); put("MAN UNITED", 150, ex - 20, ey + 10, -16)
B.pill(im, 1356, "20 CLUBS · 1 WINNER", B.PX(44), B.PURPLE)
B.grade(im, 0); im.convert("RGB").save(B.WK + "/cover.jpg", quality=93)
print(B.WK + "/cover.jpg")
