# Cunha static, final (Harry, 13 Dec 2026: "perfect version 24 (arrows sitting randomly, colours etc)").
# v24 of cunha_variants.py (12/12 research rules), polished by hand:
#   - the arrow now MEANS something: a dashed upright line from his hips and a yellow line hips -> head, with an angle arc
#     between them = how far he leans back away from the ball (the technique the YouTube video explains).
#   - red ring sits fully on the planted boot; the yellow number box and ring no longer touch.
#   - cleaner grass (no touchline behind the words), darker edges so he and the words stand out, still bright (100-135).
#   - name on a small red tag; colours: white / yellow (#FFD400) / Man United red only.
# Numbers: 2 goals v Coventry (Man United 3-1 Coventry, 5 Dec 2026), ESPN; score also on football-data.co.uk.
#   python3 docs/marketing/photo-posts/cunha_static_final.py  -> .recordings/pl-images/cunha_static_final.png
import importlib.util, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../..")
def load(name, path):
    sp = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
pp = load("pp", HERE + "/build.py"); kit2 = load("kit2", REPO + "/docs/marketing/statics/kit2.py")
W, H = 1080, 1350
WHITE = (255, 255, 255); INK = (8, 12, 10); YEL = (255, 212, 0); RED = (218, 32, 40)
CUT = Image.open(REPO + "/.recordings/pl-images/cut/cunha_b.png").convert("RGBA")
SEQ = Image.open(REPO + "/.recordings/pl-images/cunha/c_KBNk632IS_c.jpg").convert("RGB")
PLANT, HIP, HEAD = (240, 642), (292, 372), (214, 78)        # in CUT pixels, read off a grid

# background: clean grass (right of the touchline), a little richer, darker at the edges
g = SEQ.crop((560, 0, 940, 160)).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5))
g = ImageEnhance.Color(g).enhance(1.15)
im = g.convert("RGBA")
yy, xx = np.mgrid[0:H, 0:W]; r = np.hypot((xx - W * 0.62) / (W * 0.75), (yy - H * 0.52) / (H * 0.7))
vig = (np.clip(r - 0.45, 0, 1) * 190).astype("uint8"); im.alpha_composite(Image.merge("RGBA", [Image.new("L", (W, H), 0)] * 3 + [Image.fromarray(vig)]))

# Cunha
k = 1.4; p = CUT.resize((int(CUT.width * k), int(CUT.height * k)), Image.LANCZOS); x0, y0 = W - p.width + 36, H - p.height + 2   # the photo ends under his boot: put that edge on the frame edge
def at(pt): return x0 + pt[0] * k, y0 + pt[1] * k
fade = np.asarray(p.getchannel("A")).astype(float); fade[:, :40] *= np.linspace(0, 1, 40)[None, :]; p.putalpha(Image.fromarray(fade.astype("uint8")))
# soft light behind him so he lifts off the grass
gl = Image.new("RGBA", (W, H), (0, 0, 0, 0)); gm = Image.new("L", (W, H)); gm.paste(p.getchannel("A").filter(ImageFilter.MaxFilter(41)), (x0, y0))
gl.paste(Image.new("RGBA", (W, H), (255, 250, 200, 255)), (0, 0), gm.point(lambda v: int(v * 0.55)).filter(ImageFilter.GaussianBlur(45))); im.alpha_composite(gl)
sh = Image.new("RGBA", p.size, (0, 0, 0, 0)); sh.putalpha(p.getchannel("A").point(lambda v: int(v * 0.5)))
im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(20)), (x0 + 18, y0 + 24))
ol = Image.new("RGBA", p.size, WHITE + (255,)); ol.putalpha(p.getchannel("A").filter(ImageFilter.MaxFilter(15))); im.alpha_composite(ol, (x0, y0))

# the lean, drawn BEHIND him, so it shows only above his head: a dashed upright from his hips, the yellow line hips -> head
# carried on past his head, and the angle between them (about 15 degrees back, away from the ball)
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
hx, hy = at(HIP); ex, ey = at(HEAD); L = 660
ang = np.arctan2(hx - ex, hy - ey); tx, ty = hx - np.sin(ang) * L, hy - np.cos(ang) * L
for s_ in range(0, L, 36): d.line([(hx, hy - s_), (hx, hy - s_ - 20)], fill=(255, 255, 255, 245), width=11)
ux, uy = (tx - hx) / L, (ty - hy) / L
for col, wd, hd in ((INK + (255,), 24, 8), (YEL + (255,), 15, 0)):       # yellow with a dark edge
    d.line([(hx, hy), (tx, ty)], fill=col, width=wd)
    d.polygon([(tx + ux * (52 + hd), ty + uy * (52 + hd)), (tx - uy * (32 + hd), ty + ux * (32 + hd)), (tx + uy * (32 + hd), ty - ux * (32 + hd))], fill=col)
R = 585
for col, wd in ((INK + (255,), 20), (YEL + (255,), 12)):
    d.arc([hx - R, hy - R, hx + R, hy + R], start=-90 - np.degrees(ang), end=-90, fill=col, width=wd)
lab = f"{np.degrees(ang):.0f}°"; f_ = pp.ANT(64); am = -np.pi / 2 - ang / 2; lx, ly = hx + (R + 58) * np.cos(am), hy + (R + 58) * np.sin(am)
d.text((lx + 4, ly - 8), lab, font=f_, fill=YEL + (255,), anchor="mm", stroke_width=6, stroke_fill=INK + (255,))
im.alpha_composite(ov.filter(ImageFilter.GaussianBlur(0.6))); im.alpha_composite(p, (x0, y0))
# show the body under the line again so the line reads as passing behind his chest, then the ring on the boot
d = ImageDraw.Draw(im); bx, by = at(PLANT); rr = 66
rr = 74
d.ellipse([bx - rr, by - rr * 0.6, bx + rr, by + rr * 0.6], outline=WHITE, width=17)
d.ellipse([bx - rr, by - rr * 0.6, bx + rr, by + rr * 0.6], outline=RED, width=10)

# words: 2 words, the second in yellow; name on a red tag
y = 104
for t, c in (("NOT", WHITE), ("CLUMSY.", YEL)):
    l = pp.fit_italic(t, 168, c, 470, shadow=INK, sw=7); im.alpha_composite(l, (36, y)); y += l.height - 20
d = ImageDraw.Draw(im); f = pp.INT(34, "ExtraBold"); n = "MATHEUS CUNHA"; nw = d.textlength(n, font=f)
d.rounded_rectangle([46, y + 22, 46 + nw + 36, y + 80], radius=12, fill=RED); d.text((64, y + 51), n, font=f, fill=WHITE, anchor="lm")

# the number
bxl, byt = 40, H - 262; f = pp.ANT(128); t = "2 GOALS"; tw = d.textlength(t, font=f)
d.rounded_rectangle([bxl, byt, bxl + tw + 60, byt + 210], radius=22, fill=YEL)
d.text((bxl + 30, byt + 38), "LAST GAME v COVENTRY", font=pp.INT(28, "ExtraBold"), fill=INK, anchor="lm")
d.text((bxl + 30, byt + 134), t, font=f, fill=INK, anchor="lm")

kit2.brand_big(im, x1=W - 34, y=30, icon=74, size=40)
out = REPO + "/.recordings/pl-images/cunha_static_final.png"; im.convert("RGB").save(out)
print(out, "brightness", round(float(np.asarray(im.convert("L")).mean())), "lean", round(float(np.degrees(ang)), 1), "deg")
