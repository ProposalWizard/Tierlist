"""v35 cover, designed (Harry 7 Dec: "that's basically a screenshot, you can do better").
A big hook, the ring with the trophy inside, the big six large, one club flying out of the gap.
The key parts sit in the middle 4:5 band (y 285-1635) so the Instagram grid crop still reads.
    python3 cover.py   ->  cover.jpg (1080x1920)"""
import math, os, sys
sys.argv = [sys.argv[0]]
import build as B
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1080, 1920
F = B.FONT
def PX(n): return ImageFont.truetype(F + "Poppins-ExtraBold.ttf", n)
def MB(n): return ImageFont.truetype(F + "Montserrat-ExtraBold.ttf", n)
WHITE, ICE, NAVY = (255, 255, 255), (150, 200, 255), (4, 10, 48)
ID = {n: i for n, i in B.CLUBS}

im = B._bg_ucl(logo=False)

def glow_text(xy, text, font, fill, glow=(90, 150, 255), r=22, op=200, anchor="mm"):
    g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).text(xy, text, font=font, fill=glow + (op,), anchor=anchor)
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(r)))
    s = Image.new("RGBA", (W, H)); ImageDraw.Draw(s).text((xy[0], xy[1] + 8), text, font=font, fill=(0, 0, 20, 180), anchor=anchor)
    im.alpha_composite(s.filter(ImageFilter.GaussianBlur(8)))
    ImageDraw.Draw(im).text(xy, text, font=font, fill=fill, anchor=anchor)

def badge(name, size, rot=0, alpha=255):
    b = B._badge(ID[name], int(size))
    if rot: b = b.rotate(rot, resample=Image.BICUBIC, expand=True)
    if alpha < 255: b.putalpha(b.getchannel("A").point(lambda v: v * alpha // 255))
    return b

def put(b, cx, cy, shadow=True):
    if shadow:
        s = Image.new("RGBA", (W, H)); sh = Image.new("RGBA", b.size, (0, 0, 20, 255)); sh.putalpha(b.getchannel("A").point(lambda v: v * 160 // 255))
        s.alpha_composite(sh, (int(cx - b.width / 2 + 6), int(cy - b.height / 2 + 14))); im.alpha_composite(s.filter(ImageFilter.GaussianBlur(14)))
    im.alpha_composite(b, (int(cx - b.width / 2), int(cy - b.height / 2)))

# ---- headline (inside the grid-safe band)
logo = B.LOGO; lg = logo.resize((int(logo.width * 90 / logo.height), 90), Image.LANCZOS)
im.alpha_composite(lg, (W // 2 - lg.width // 2, 150))
glow_text((W / 2, 372), "LAST ONE IN", PX(150), WHITE)
glow_text((W / 2, 520), "WINS THE UCL", PX(128), ICE, glow=(60, 120, 255), op=230)

# ---- the ring, trophy inside
CX, CY, R, LN = 540, 1080, 410, 16
gap_c, gw = math.radians(-38), math.radians(34)
ring = Image.new("RGBA", (W, H)); rd = ImageDraw.Draw(ring)
a0 = math.degrees(gap_c + gw / 2); a1 = math.degrees(gap_c - gw / 2) + 360
rd.arc([CX - R, CY - R, CX + R, CY + R], a0, a1, fill=WHITE + (255,), width=LN)
for a in (gap_c + gw / 2, gap_c - gw / 2):
    x, y = CX + (R - LN / 2) * math.cos(a), CY + (R - LN / 2) * math.sin(a); rd.ellipse([x - LN / 2, y - LN / 2, x + LN / 2, y + LN / 2], fill=WHITE)
g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([CX - 330, CY - 360, CX + 330, CY + 330], fill=(70, 130, 255, 120))
im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
im.alpha_composite(ring.filter(ImageFilter.GaussianBlur(18))); im.alpha_composite(ring)
th = 560; tr = B.TROPHY.resize((int(B.TROPHY.width * th / B.TROPHY.height), th), Image.LANCZOS)
im.alpha_composite(tr, (CX - tr.width // 2, CY - th // 2 - 30))

# ---- smaller clubs round the inside edge, then the big six large in front
small = [("PARIS SAINT-GERMAIN", 420, 1435, -8), ("MANCHESTER CITY", 330, 800, 6),
         ("BORUSSIA DORTMUND", 240, 1120, -12), ("NAPOLI", 850, 1080, 8), ("ATLETICO MADRID", 690, 1410, -6)]
for n, x, y, rt in small:
    if n in ID: put(badge(n, 104, rt), x, y)
big = [("REAL MADRID", 380, 960, -10, 176), ("BARCELONA", 720, 900, 8, 168), ("BAYERN MUNICH", 300, 1240, 6, 160),
       ("LIVERPOOL", 780, 1220, -8, 150), ("ARSENAL", 560, 1330, 4, 164)]
for n, x, y, rt, s in big: put(badge(n, s, rt), x, y)

# ---- Man United flying out of the gap: motion streaks, a pop ring, the badge tilted
ex, ey = CX + (R + 30) * math.cos(gap_c), CY + (R + 30) * math.sin(gap_c)
dxn, dyn = math.cos(gap_c), math.sin(gap_c)
st = Image.new("RGBA", (W, H)); sd = ImageDraw.Draw(st)
for k, off in enumerate((-34, -12, 12, 34)):
    px, py = -dyn * off, dxn * off
    sd.line([(ex - dxn * 240 + px, ey - dyn * 240 + py), (ex - dxn * 40 + px, ey - dyn * 40 + py)], fill=(220, 235, 255, 150 - k * 15), width=7)
im.alpha_composite(st.filter(ImageFilter.GaussianBlur(3)))
pr = Image.new("RGBA", (W, H)); ImageDraw.Draw(pr).ellipse([ex - 120, ey - 120, ex + 120, ey + 120], outline=(255, 255, 255, 200), width=6)
im.alpha_composite(pr)
put(badge("MANCHESTER UNITED", 170, -18), ex + dxn * 30, ey + dyn * 30)
tag = PX(34); d = ImageDraw.Draw(im)
d.text((ex + 10, ey + 150), "OUT!", font=tag, fill=(255, 120, 140), anchor="mm", stroke_width=4, stroke_fill=NAVY)

# ---- bottom line, inside the band
f = MB(52); t = "36 CLUBS  ·  1 WINNER"; tw = d.textlength(t, font=f); y = 1575
o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
od.rounded_rectangle([W / 2 - tw / 2 - 46, y - 50, W / 2 + tw / 2 + 46, y + 50], 50, fill=NAVY + (240,), outline=ICE + (255,), width=5)
im.alpha_composite(o.filter(ImageFilter.GaussianBlur(14))); im.alpha_composite(o)
ImageDraw.Draw(im).text((W / 2, y + 2), t, font=f, fill=WHITE, anchor="mm")
glow_text((W / 2, 1720), "WHO'S YOUR PICK?", PX(58), WHITE, r=16, op=150)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../statics")); from kit2 import brand_big
brand_big(im, cx=W // 2, y=1790, icon=96, size=54)
B.grade(im, 0); im.convert("RGB").save(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cover.jpg"), quality=93)
print("cover.jpg")
