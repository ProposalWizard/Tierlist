# Carabao Cup QF result card: Man City 5-0 Bradford (15 Dec 2026). Goals from ESPN eng.league_cup event 401932185.
import importlib.util, os, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("q", HERE + "/cup_qf.py"); q = importlib.util.module_from_spec(_s); _s.loader.exec_module(q)
v2, pp, pr = q.v2, q.pp, q.pr; ANT, INT = q.ANT, q.INT; W, H = 1080, 1350
WHITE, DEEP, MAGENTA, CYAN, GOLD, SOFT = q.WHITE, q.DEEP, q.MAGENTA, q.CYAN, q.GOLD, q.SOFT
GOALS = ["Nico O'Reilly 3'", "Rico Lewis 33'", "Rayan Aït-Nouri 47'", "Rayan Cherki 51'", "Macaulay Gillesphey (OG) 53'"]
im = v2.background(); d = ImageDraw.Draw(im)
pp.paste(im, pp.italic("CARABAO CUP", ANT(92), WHITE, shadow=DEEP, sw=4), W / 2 - 90, 48, "mt")
f = INT(32, "ExtraBold"); sub = "QUARTER-FINAL  ·  FULL TIME"; tw = d.textlength(sub, font=f)
d.rounded_rectangle([W / 2 - tw / 2 - 30, 190, W / 2 + tw / 2 + 30, 244], radius=27, fill=MAGENTA); d.text((W / 2, 217), sub, font=f, fill=WHITE, anchor="mm")
# score card
x0, y0, x1, y1 = 40, 290, W - 40, 700
lay = Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0)); ImageDraw.Draw(lay).rounded_rectangle([0, 0, x1 - x0 - 1, y1 - y0 - 1], radius=28, fill=(26, 0, 34, 225), outline=GOLD + (255,), width=5)
im.alpha_composite(lay, (x0, y0)); d = ImageDraw.Draw(im)
by = 440
for nm, bx, lp in (("Man City", 270, ("PL", 2)), ("Bradford", 810, ("L1", 5))):
    d.ellipse([bx - 87, by - 87, bx + 87, by + 87], fill=WHITE); b = q.badge(nm, 150); im.alpha_composite(b, (int(bx - b.width / 2), int(by - b.height / 2)))
    d.text((bx, by + 118), {"Man City": "MAN CITY", "Bradford": "BRADFORD CITY"}[nm], font=INT(32, "ExtraBold"), fill=WHITE, anchor="mm")
for i, sx in enumerate((470, 610)):
    d.rounded_rectangle([sx - 54, by - 70, sx + 54, by + 70], radius=18, fill=WHITE); d.text((sx, by + 4), "5" if i == 0 else "0", font=ANT(130), fill=DEEP, anchor="mm")
d.text((540, by + 98), "FT", font=ANT(36), fill=GOLD, anchor="mm")
d.rounded_rectangle([160, 600, 920, 668], radius=34, fill=GOLD); d.text((540, 634), "MAN CITY INTO THE SEMI-FINALS", font=INT(34, "ExtraBold"), fill=DEEP, anchor="mm")
# goals
d.text((540, 742), "GOALS", font=ANT(40), fill=CYAN, anchor="mm")
y = 790
for g in GOALS:
    _l = Image.new("RGBA", (800, 52), (0, 0, 0, 0)); ImageDraw.Draw(_l).rounded_rectangle([0, 0, 799, 51], radius=14, fill=(255, 255, 255, 28)); im.alpha_composite(_l, (140, y)); d = ImageDraw.Draw(im); d.text((170, y + 26), "⚽" if False else "●", font=INT(22, "ExtraBold"), fill=CYAN, anchor="lm")
    d.text((205, y + 26), g, font=INT(30, "ExtraBold"), fill=WHITE, anchor="lm"); y += 62
d.text((540, y + 14), "Bradford down to 10 men from the 7th minute (Pennington, red card)", font=INT(22, "SemiBold"), fill=SOFT, anchor="mm")
# remaining strip
d.text((540, 1162), "STILL TO PLAY", font=ANT(32), fill=CYAN, anchor="mm")
ties = [("WED 19:30", "Palace", "Sunderland"), ("WED 20:00", "Liverpool", "Bournemouth"), ("THU 20:00", "Fleetwood", "Everton")]
for i, (t, h, a) in enumerate(ties):
    cx = 40 + 170 + i * 350; d.text((cx, 1196), t, font=INT(20, "ExtraBold"), fill=GOLD, anchor="mm")
    for nm, bx in ((h, cx - 62), (a, cx + 62)):
        d.ellipse([bx - 27, 1238 - 27, bx + 27, 1238 + 27], fill=WHITE); b = q.badge(nm, 40); im.alpha_composite(b, (int(bx - b.width / 2), int(1238 - b.height / 2)))
    d.text((cx, 1238), "v", font=INT(20, "ExtraBold"), fill=SOFT, anchor="mm")
d.text((540, 1306), "CAN ANYONE STOP CITY?", font=ANT(46), fill=GOLD, anchor="mm")
ic = Image.open(pp.ICON).convert("RGBA"); ic.thumbnail((64, 64)); im.alpha_composite(ic, (W - 40 - ic.width, 26))
d.text((W - 40 - ic.width - 12, 58), "KNOWITBALL", font=INT(22, "ExtraBold"), fill=WHITE, anchor="rm")
out = f"{pr.OUT}/carabao_cup_city_bradford_ft_2026-12-15.png"; im.convert("RGB").save(out, optimize=True); print(out)
