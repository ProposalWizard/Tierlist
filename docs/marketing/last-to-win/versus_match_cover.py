# Cover for the Versus MATCH short (074). Harry, 20 Dec 2026: "cover also sucks just basically showing a random moment,
# customise it like a thumbnail it doesnt have to show the contents". So: a clash graphic, not a frame.
# Red Arsenal half v black United half on a slash, both badges huge, a ring with a gap behind VS (the format, not the result),
# one hook line. Everything inside y 285-1635 for the Facebook / 4:5 crop.
#   python3 versus_match_cover.py [--cfg versus/arsenal-v-united-match.json] [out.jpg]
import sys, os, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
REPO = "/home/user/Tierlist"; REC = REPO + "/.recordings/"; ASSETS = REC + "last-to-win/assets/"
sys.path.insert(0, REPO + "/docs/marketing/statics"); import kit2
a = sys.argv[1:]; cfgp = a[a.index("--cfg") + 1] if "--cfg" in a else "versus/arsenal-v-united-match.json"
here = os.path.dirname(os.path.abspath(__file__)); CFG = json.load(open(os.path.join(here, cfgp)))
cid = os.path.splitext(os.path.basename(cfgp))[0]
OUT = [x for x in a if x.endswith(".jpg")]; OUT = OUT[0] if OUT else REC + f"last-to-win/versus/{cid}/cover.jpg"
W, H = 1080, 1920
def PX(n): return ImageFont.truetype(REC + "fonts/Poppins-ExtraBold.ttf", n)
A, B = CFG["teams"]
CA = tuple(A["color"]); CB = (200, 16, 30) if sum(B["color"]) < 120 else tuple(B["color"])   # United's red as its accent
YEL = (255, 214, 0)

# ---- background: a diagonal split, Arsenal red top-left, United black bottom-right, lit from the slash
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
s = (xx - W / 2) * 0.5 + (yy - 900)                 # signed distance-ish to a slash running down-left to up-right
side = s < 0
r = np.sqrt(((xx - W / 2) / 700) ** 2 + ((yy - 900) / 1000) ** 2).clip(0, 1)[..., None]
red = np.array(CA, np.float32) * (1.05 - 0.6 * r); blk = np.array((30, 30, 36), np.float32) * (1.25 - 0.7 * r)
col = np.where(side[..., None], red, blk)
band = ((xx * 0.45 - yy * 0.9) // 90) % 2           # faint stadium-light streaks
col *= (1 + (band * 0.05 - 0.025))[..., None]
im = Image.fromarray(col.clip(0, 255).astype(np.uint8)).convert("RGBA")
# white-hot slash with glow
def slash_poly(w):
    # line: (x - 540)*0.5 + (y - 960) = 0  ->  y = 960 - 0.5(x-540)
    return [(-50, 900 + 0.5 * 590 - w), (W + 50, 900 - 0.5 * 590 - w), (W + 50, 900 - 0.5 * 590 + w), (-50, 900 + 0.5 * 590 + w)]
g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).polygon(slash_poly(40), fill=(255, 240, 200, 150)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(40)))
g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).polygon(slash_poly(7), fill=(255, 255, 255, 255)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(1.5)))
# United red edge just under the slash
g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).polygon([(x, y + 22) for x, y in slash_poly(5)], fill=CB + (255,)); im.alpha_composite(g)

# ---- the ring with its gap, behind VS (says the format, shows no result)
RCX, RCY, RR = 540, 900, 250
g = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(g)
d.ellipse([RCX - RR, RCY - RR, RCX + RR, RCY + RR], fill=(0, 0, 0, 120))
im.alpha_composite(g.filter(ImageFilter.GaussianBlur(6)))
g = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(g)
gap = 34; mid = -30
d.arc([RCX - RR, RCY - RR, RCX + RR, RCY + RR], mid + gap / 2, mid - gap / 2 + 360, fill=(255, 255, 255, 255), width=14)
im.alpha_composite(g.filter(ImageFilter.GaussianBlur(10))); im.alpha_composite(g)
# a little net in the gap
gx, gy = RCX + RR * math.cos(math.radians(mid)), RCY + RR * math.sin(math.radians(mid))
g = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(g)
ux, uy = math.cos(math.radians(mid)), math.sin(math.radians(mid)); vx, vy = -uy, ux
hw = RR * math.sin(math.radians(gap / 2)) + 4; dep = 58
p1 = (gx + vx * hw, gy + vy * hw); p2 = (gx - vx * hw, gy - vy * hw)
q1 = (p1[0] + ux * dep, p1[1] + uy * dep); q2 = (p2[0] + ux * dep, p2[1] + uy * dep)
d.polygon([p1, q1, q2, p2], fill=(255, 255, 255, 40))
for k in range(1, 6):
    t = k / 6; d.line([(p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t), (q1[0] + (q2[0] - q1[0]) * t, q1[1] + (q2[1] - q1[1]) * t)], fill=(255, 255, 255, 140), width=2)
for k in range(1, 4):
    t = k / 4; d.line([(p1[0] + ux * dep * t, p1[1] + uy * dep * t), (p2[0] + ux * dep * t, p2[1] + uy * dep * t)], fill=(255, 255, 255, 140), width=2)
d.line([p1, q1], fill=(255, 255, 255, 255), width=8); d.line([p2, q2], fill=(255, 255, 255, 255), width=8); d.line([q1, q2], fill=(255, 255, 255, 230), width=6)
im.alpha_composite(g)

# ---- badges, huge, each on its own half, with a coloured glow and a white disc like the balls in the video
def badge(t, cx, cy, size, glow):
    b = Image.open(ASSETS + t["img"]).convert("RGBA"); b = b.crop(b.getchannel("A").getbbox())
    k = size * 0.78 / max(b.size); b = b.resize((int(b.width * k), int(b.height * k)), Image.LANCZOS)
    g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([cx - size * 0.62, cy - size * 0.62, cx + size * 0.62, cy + size * 0.62], fill=glow + (190,))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(60)))
    sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).ellipse([cx - size / 2 + 10, cy - size / 2 + 22, cx + size / 2 + 10, cy + size / 2 + 22], fill=(0, 0, 0, 170))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)))
    dd = ImageDraw.Draw(im); dd.ellipse([cx - size / 2, cy - size / 2, cx + size / 2, cy + size / 2], fill=(255, 255, 255, 255), outline=(20, 20, 30, 255), width=9)
    im.alpha_composite(b, (int(cx - b.width / 2), int(cy - b.height / 2)))
badge(A, 300, 660, 400, (255, 120, 90))
badge(B, 780, 1140, 400, (255, 60, 60))

# ---- VS in the ring
d = ImageDraw.Draw(im)
g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).text((RCX + 6, RCY + 12), "VS", font=PX(150), fill=(0, 0, 0, 200), anchor="mm"); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(8)))
d.text((RCX, RCY), "VS", font=PX(150), fill=YEL, anchor="mm", stroke_width=8, stroke_fill=(20, 20, 30))

# ---- words: names on top, the hook at the bottom
def text_c(t, y, f, fill, stroke=8):
    g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).text((W // 2 + 6, y + 10), t, font=f, fill=(0, 0, 0, 190), anchor="mm"); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(9)))
    ImageDraw.Draw(im).text((W // 2, y), t, font=f, fill=fill, anchor="mm", stroke_width=stroke, stroke_fill=(15, 15, 22))
def fit(t, n, maxw):
    while ImageDraw.Draw(im).textlength(t, font=PX(n)) > maxw: n -= 2
    return PX(n)
top = CFG.get("cover_top", f"{A['name']} v {B['name']}")
text_c(top, 360, fit(top, 84, W - 120), (255, 255, 255))
hook = CFG.get("cover_hook", ["THE RING", "PLAYS IT OUT"])
text_c(hook[0], 1425, fit(hook[0], 112, W - 100), (255, 255, 255), 10)
text_c(hook[1], 1545, fit(hook[1], 150, W - 100), YEL, 10)
kit2.brand_big(im, cx=W // 2, y=1690, icon=74, size=44)
im.convert("RGB").save(OUT, quality=93); print(OUT)
