# Cunha static (Harry, 13 Dec 2026: "Statics are NOT performing for us on facebook, change it up ... maybe a cunha static
# with smth abt his recent performances + the slip"). A personality post, not an info card: the slip (our YouTube hit),
# his last game, and a debate question. Numbers:
#   - 2 goals v Coventry (Man United 3-1 Coventry, 5 Dec 2026): score on ESPN + football-data.co.uk; scorer from ESPN.
#   - 3 goals, 2 assists in 14 Premier League games this season: ESPN season stats = ESPN match-by-match events.
#   python3 docs/marketing/photo-posts/cunha_static.py   -> .recordings/pl-images/cunha_static.png
import importlib.util, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../..")
sp = importlib.util.spec_from_file_location("pp", HERE + "/build.py"); pp = importlib.util.module_from_spec(sp); sp.loader.exec_module(pp)
W, H = 1080, 1350; GREEN = (46, 204, 113); WHITE = (255, 255, 255); INK = (6, 16, 10); RED = (218, 41, 28)
# dark pitch, like the slip video
y = np.linspace(0, 1, H)[:, None, None]; col = np.array([10, 40, 22]) * (1 - y) + np.array([4, 16, 9]) * y
im = Image.fromarray(np.broadcast_to(col, (H, W, 3)).astype("uint8")).convert("RGBA"); d = ImageDraw.Draw(im)
st = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(st)
for i in range(0, W + H, 120): ds.line([(i, H), (i - H * 0.6, 0)], fill=(255, 255, 255, 9), width=40)
im.alpha_composite(st)
g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).ellipse([300, 160, 1260, 1160], fill=120); im.paste(Image.new("RGBA", (W, H), (40, 140, 70, 255)), (0, 0), g.filter(ImageFilter.GaussianBlur(160)))
# Cunha, mid-strike, big on the right
p = Image.open(REPO + "/.recordings/pl-images/cut/cunha_b.png").convert("RGBA"); k = 1.36; p = p.resize((int(p.width * k), int(p.height * k)), Image.LANCZOS)
sh = Image.new("RGBA", p.size, (0, 0, 0, 0)); sh.putalpha(p.getchannel("A").point(lambda v: int(v * 0.55)))
px, py = W - p.width + 50, 200; im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(20)), (px + 18, py + 24)); im.alpha_composite(p, (px, py))
# the three beats, stacked left
yy = 90
for t, c, s in (("HIT IT.", WHITE, 150), ("FALL OVER.", GREEN, 150), ("SCORE.", WHITE, 150)):
    l = pp.fit_italic(t, s, c, 620, shadow=INK, sw=6); im.alpha_composite(l, (40, yy)); yy += l.height - 18
# the proof: last game + season, on solid plates
d = ImageDraw.Draw(im); by = 990
d.rounded_rectangle([40, by, 620, by + 120], radius=22, fill=WHITE)
d.text((70, by + 38), "LAST GAME v COVENTRY", font=pp.INT(26, "ExtraBold"), fill=(90, 100, 95), anchor="lm")
d.text((70, by + 84), "2 GOALS", font=pp.ANT(62), fill=INK, anchor="lm")
pl = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(pl).rounded_rectangle([40, by + 136, 640, by + 236], radius=22, fill=(0, 0, 0, 150)); im.alpha_composite(pl); d = ImageDraw.Draw(im)
d.text((70, by + 170), "THIS SEASON (PL)", font=pp.INT(24, "ExtraBold"), fill=(200, 230, 210), anchor="lm")
d.text((70, by + 210), "3 GOALS · 2 ASSISTS · 14 GAMES", font=pp.INT(30, "ExtraBold"), fill=WHITE, anchor="lm")
# the question
q = "GENIUS OR JUST CLUMSY?"; f = pp.ANT(58); tw = d.textlength(q, font=f)
d.rounded_rectangle([W / 2 - tw / 2 - 40, by + 252, W / 2 + tw / 2 + 40, by + 330], radius=39, fill=GREEN); d.text((W / 2, by + 292), q, font=f, fill=INK, anchor="mm")
ic = Image.open(pp.ICON).convert("RGBA"); ic.thumbnail((54, 54)); im.alpha_composite(ic, (W - 40 - ic.width, 30))
d.text((W - 40 - ic.width - 12, 57), "KNOWITBALL", font=pp.INT(22, "ExtraBold"), fill=WHITE, anchor="rm")
out = REPO + "/.recordings/pl-images/cunha_static.png"; im.convert("RGB").save(out); print(out)
