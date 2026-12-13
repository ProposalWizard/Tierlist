# Cover for the v56 maze reel (Harry, 13 Dec 2026: "need a cover").
# The real maze full of all 96 badges, dimmed; the VAR monster huge in the middle; "96 CLUBS vs 1 MONSTER";
# six of the biggest badges (one or more from every league) around it; "Which club survives?".
# Everything that matters sits inside the middle 1080x1350, so a 4:5 or square crop of the grid still shows it.
#   python3 docs/marketing/videos/v56-pl-maze/build_top5.py --seed 98 --ending "..." --still 2.05   (the maze still)
#   python3 docs/marketing/videos/v56-pl-maze/cover.py      -> .recordings/v56-pl-maze/top5/cover.png
import math, os, sys
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.argv = ["x"]
import build_top5 as m
W, H = 1080, 1920; WK = m.WK
bg = Image.open(WK + "/still_002.0.jpg").convert("RGBA")
im = bg.copy(); im.alpha_composite(Image.new("RGBA", (W, H), (16, 4, 26, 120)))
# hide the video's own header and the bottom of the maze (with the small monster): fade to the background colour
import numpy as np
y = np.arange(H, dtype=float); a = np.clip((420 - y) / 120, 0, 1) + np.clip((y - 1560) / 140, 0, 1)
fade = Image.fromarray(np.repeat(np.clip(a * 255, 0, 255).astype("uint8")[:, None], W, 1)); cov = Image.new("RGBA", (W, H), (16, 4, 26, 255)); cov.putalpha(fade); im.alpha_composite(cov)
# light behind the monster
gl = Image.new("L", (W, H)); ImageDraw.Draw(gl).ellipse([170, 560, 910, 1300], fill=200)
im.paste(Image.new("RGBA", (W, H), (255, 60, 90, 255)), (0, 0), gl.filter(ImageFilter.GaussianBlur(120)).point(lambda v: int(v * 0.45)))
# title
t1 = m.pp.fit_italic("96 CLUBS", 190, m.WHITE, W - 120, shadow=(0, 0, 0), sw=9); im.alpha_composite(t1, (int(W / 2 - t1.width / 2), 300))
t2 = m.pp.fit_italic("vs 1 MONSTER", 150, m.GOLD, W - 120, shadow=(0, 0, 0), sw=9); im.alpha_composite(t2, (int(W / 2 - t2.width / 2), 300 + t1.height - 30))
# the monster, huge, mid-bite
mon = m.monster_img(s=96, chomp=1.0, look=(0.0, 0.25), T=0.05); mon = mon.resize((mon.width * 4, mon.height * 4), Image.LANCZOS)
sh = Image.new("RGBA", mon.size, (0, 0, 0, 0)); sh.putalpha(mon.getchannel("A").point(lambda v: int(v * 0.6)))
cx, cy = W // 2, 1010
im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(22)), (cx - mon.width // 2 + 14, cy - mon.height // 2 + 24)); im.alpha_composite(mon, (cx - mon.width // 2, cy - mon.height // 2))
# big badges around it: one ring of the giants, every league
big = ["Real Madrid", "Arsenal", "Bayern", "Barcelona", "Man Utd", "PSG", "Milan", "Liverpool"]
for i, c in enumerate(big):
    a = -math.pi / 2 + (i + 0.5) * 2 * math.pi / len(big); r = 390
    b = m.ball_img(c, 66); x, y = cx + r * math.cos(a) * 1.0, cy + r * math.sin(a) * 0.82
    im.alpha_composite(b, (int(x - b.width / 2), int(y - b.height / 2)))
# question
d = ImageDraw.Draw(im); q = "WHICH CLUB SURVIVES?"; f = m.ANT(76); tw = d.textlength(q, font=f)
d.rounded_rectangle([W / 2 - tw / 2 - 44, 1440, W / 2 + tw / 2 + 44, 1550], radius=55, fill=m.GOLD, outline=(20, 10, 0), width=6)
d.text((W / 2, 1495), q, font=f, fill=(16, 4, 26), anchor="mm")
sys.path.insert(0, os.path.abspath(HERE + "/../../statics")); import kit2
kit2.brand_big(im, x1=W // 2 + 282, y=1740, icon=96, size=52)
out = WK + "/cover.png"; im.convert("RGB").save(out); print(out)
