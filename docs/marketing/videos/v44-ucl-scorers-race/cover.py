"""v44 cover in the v36 style (UCL night, big hook, face stickers, pill). The leaders of each era sit round a big "?"
so the cover asks the question without giving the answer. Faces come from .recordings (never in git).
    python3 cover.py  ->  .recordings/v44/003 - cover - v3.jpg (1080x1920)"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); V36 = os.path.join(HERE, "../v36-last-to-stay-ucl-golden-boot")
sys.path.insert(0, V36); cwd = os.getcwd(); os.chdir(V36); sys.argv = [sys.argv[0]]
import build as B
os.chdir(cwd)
from PIL import Image, ImageDraw, ImageFilter, ImageFont
W, H = 1080, 1920; REPO = os.path.abspath(os.path.join(HERE, "../../../.."))
FACES = REPO + "/.recordings/v44/faces/era/out/"
def PX(n): return ImageFont.truetype(B.FONT + "Poppins-ExtraBold.ttf", n)
def MB(n): return ImageFont.truetype(B.FONT + "Montserrat-ExtraBold.ttf", n)
WHITE, ICE, NAVY, GOLD = (255, 255, 255), (150, 200, 255), (4, 10, 48), (255, 200, 60)
im = B._bg_ucl(logo=False)
def glow_text(xy, text, font, fill, glow=(90, 150, 255), r=22, op=200):
    g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).text(xy, text, font=font, fill=glow + (op,), anchor="mm")
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(r)))
    s = Image.new("RGBA", (W, H)); ImageDraw.Draw(s).text((xy[0], xy[1] + 8), text, font=font, fill=(0, 0, 20, 180), anchor="mm")
    im.alpha_composite(s.filter(ImageFilter.GaussianBlur(8))); ImageDraw.Draw(im).text(xy, text, font=font, fill=fill, anchor="mm")
def sticker(name, size, rim, rot=0):
    f = Image.open(FACES + name + ".png").convert("RGBA"); f = f.crop(f.getbbox())
    s = size / max(f.size); f = f.resize((int(f.width * s), int(f.height * s)), Image.LANCZOS)
    p = 14; c = Image.new("RGBA", (f.width + 2 * p, f.height + 2 * p)); c.alpha_composite(f, (p, p))
    a = c.getchannel("A").point(lambda v: 255 if v > 90 else 0).filter(ImageFilter.MaxFilter(17))
    o = Image.new("RGBA", c.size, WHITE + (255,)); o.putalpha(a)
    a2 = c.getchannel("A").point(lambda v: 255 if v > 90 else 0).filter(ImageFilter.MaxFilter(25))
    r = Image.new("RGBA", c.size, rim + (255,)); r.putalpha(a2); r.alpha_composite(o); r.alpha_composite(c)
    return r.rotate(rot, resample=Image.BICUBIC, expand=True) if rot else r
def put(b, cx, cy):
    s = Image.new("RGBA", (W, H)); sh = Image.new("RGBA", b.size, (0, 0, 20, 255)); sh.putalpha(b.getchannel("A").point(lambda v: v * 160 // 255))
    s.alpha_composite(sh, (int(cx - b.width / 2 + 6), int(cy - b.height / 2 + 14))); im.alpha_composite(s.filter(ImageFilter.GaussianBlur(14)))
    im.alpha_composite(b, (int(cx - b.width / 2), int(cy - b.height / 2)))

lg = B.LOGO.resize((int(B.LOGO.width * 90 / B.LOGO.height), 90), Image.LANCZOS); im.alpha_composite(lg, (W // 2 - lg.width // 2, 150))
glow_text((W / 2, 360), "WHO HAS SCORED", PX(104), WHITE)
glow_text((W / 2, 480), "THE MOST", PX(104), WHITE)
glow_text((W / 2, 615), "UCL GOALS?", PX(140), GOLD, glow=(255, 170, 40))

# Messi and Ronaldo as the centre piece (Harry: "make messi and ronny for center piece"; no thick white outlines)
CUTS = {"messi": REPO + "/.recordings/statics/photos/cut_messi.png", "ronaldo": REPO + "/.recordings/v44/faces/cut_ronaldo_25.png"}
def person(key, h):
    p = Image.open(CUTS[key]).convert("RGBA"); p = p.crop(p.getbbox()); s = h / p.height
    return p.resize((int(p.width * s), h), Image.LANCZOS)
def place(p, x, y, glow):
    g = Image.new("RGBA", (W, H)); gl = Image.new("RGBA", p.size, glow + (255,)); gl.putalpha(p.getchannel("A"))
    g.alpha_composite(gl, (x, y)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(26)))   # soft rim light, not an outline
    sh = Image.new("RGBA", (W, H)); s2 = Image.new("RGBA", p.size, (0, 0, 20, 255)); s2.putalpha(p.getchannel("A").point(lambda v: v * 170 // 255))
    sh.alpha_composite(s2, (x + 14, y + 18)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16)))
    im.alpha_composite(p, (x, y))
g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([140, 760, 940, 1560], fill=(255, 185, 60, 90))
im.alpha_composite(g.filter(ImageFilter.GaussianBlur(120)))
glow_text((540, 900), "?", PX(330), GOLD, glow=(255, 170, 40), r=30, op=230)
m = person("messi", 900); place(m, -60, 700, (120, 170, 255))
r = person("ronaldo", 960); place(r, W - r.width + 70, 690, (255, 210, 120))
fade = Image.new("L", (W, H), 0); fd = ImageDraw.Draw(fade)
for yy in range(1450, H): fd.line([(0, yy), (W, yy)], fill=min(255, int((yy - 1450) * 1.6)))
base = B._bg_ucl(logo=False); base.putalpha(fade); im.alpha_composite(base)   # bodies fade into the night at the bottom
d = ImageDraw.Draw(im); f = MB(46); t = "1999 TO TODAY  ·  TOP 5 RACE"; tw = d.textlength(t, font=f); y = 1660
o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
od.rounded_rectangle([W / 2 - tw / 2 - 46, y - 50, W / 2 + tw / 2 + 46, y + 50], 50, fill=NAVY + (240,), outline=ICE + (255,), width=5)
im.alpha_composite(o.filter(ImageFilter.GaussianBlur(14))); im.alpha_composite(o)
ImageDraw.Draw(im).text((W / 2, y + 2), t, font=f, fill=WHITE, anchor="mm")
glow_text((W / 2, 1765), "WHO ENDS UP NUMBER 1?", PX(52), WHITE, r=16, op=150)
sys.path.insert(0, os.path.join(HERE, "../../statics")); from kit2 import brand_big
brand_big(im, cx=W // 2, y=1845, icon=70, size=42)
B.grade(im, 0); out = REPO + "/.recordings/v44/003 - cover - v3.jpg"; im.convert("RGB").save(out, quality=93); print(out)
