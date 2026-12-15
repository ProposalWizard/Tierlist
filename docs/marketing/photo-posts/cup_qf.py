# Carabao Cup quarter-finals static (15 Dec 2026): week's 4 ties, TONIGHT hero card, each club's own-league position chip.
# Positions: ESPN standings (eng.1/eng.3/eng.4) = football-data.co.uk 2026/27 CSVs worked out = BBC tables, 15 Dec 2026.
import importlib.util, os, subprocess, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("v2", HERE + "/pl_round_v2.py"); v2 = importlib.util.module_from_spec(_s); _s.loader.exec_module(v2)
pp, pr = v2.pp, v2.pr; ANT, INT = pp.ANT, pp.INT; W, H = 1080, 1350
WHITE, DEEP, MAGENTA, CYAN, LIME, SOFT = v2.WHITE, v2.DEEP, v2.MAGENTA, v2.CYAN, v2.LIME, v2.SOFT
GOLD = (255, 214, 10)
T = {"Man City": 382, "Bradford": 387, "Palace": 384, "Sunderland": 366, "Liverpool": 364, "Bournemouth": 349, "Fleetwood": 3891, "Everton": 368}
LG = {"PL": ("PL", MAGENTA), "L1": ("LEAGUE ONE", CYAN), "L2": ("LEAGUE TWO", LIME)}
def ordn(n): return f"{n}{'th' if 10 <= n % 100 <= 20 else {1:'st',2:'nd',3:'rd'}.get(n % 10, 'th')}"
TIES = [  # day, time, home, away, (league, pos) home, away
 ("TUE", "20:00", "Man City", "Bradford", ("PL", 2), ("L1", 5)),
 ("WED", "19:30", "Palace", "Sunderland", ("PL", 20), ("PL", 17)),
 ("WED", "20:00", "Liverpool", "Bournemouth", ("PL", 4), ("PL", 11)),
 ("THU", "20:00", "Fleetwood", "Everton", ("L2", 9), ("PL", 13)),
]
NAMES = {"Man City": "MAN CITY", "Bradford": "BRADFORD", "Palace": "PALACE", "Fleetwood": "FLEETWOOD"}
def badge(name, size):
    p = f"{pr.OUT}/badges/{T[name]}.png"
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        subprocess.run(["curl", "-sf", "-o", p, f"https://a.espncdn.com/i/teamlogos/soccer/500/{T[name]}.png"], check=True)
    b = Image.open(p).convert("RGBA"); b = b.crop(b.getbbox()); k = size / max(b.size)
    return b.resize((max(1, round(b.width * k)), max(1, round(b.height * k))), Image.LANCZOS)
def chip(im, cx, cy, lp, size=26):
    d = ImageDraw.Draw(im); lg, col = LG[lp[0]]; t = f"{lg} · {ordn(lp[1])}"; f = INT(size, "ExtraBold"); tw = d.textlength(t, font=f)
    d.rounded_rectangle([cx - tw / 2 - 16, cy - size * 0.85, cx + tw / 2 + 16, cy + size * 0.85], radius=int(size), fill=col)
    d.text((cx, cy), t, font=f, fill=DEEP if lp[0] != "PL" else WHITE, anchor="mm")
def tie(im, t, box, hero):
    day, time, h, a, hl, al = t; x0, y0, x1, y1 = box; w = x1 - x0
    lay = Image.new("RGBA", (w, y1 - y0), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
    ld.rounded_rectangle([0, 0, w - 1, y1 - y0 - 1], radius=28, fill=(26, 0, 34, 225), outline=(GOLD if hero else (255, 255, 255)) + (255 if hero else 70,), width=5 if hero else 2)
    im.alpha_composite(lay, (x0, y0)); d = ImageDraw.Draw(im); cx = (x0 + x1) / 2; cy = (y0 + y1) / 2
    bs = 150 if hero else 92; r = bs / 2 + 12; off = 0.25 if hero else 0.2; by = cy - (22 if hero else 26)
    for nm, lp, bx in ((h, hl, x0 + w * off), (a, al, x1 - w * off)):
        d.ellipse([bx - r, by - r, bx + r, by + r], fill=WHITE); b = badge(nm, bs); im.alpha_composite(b, (int(bx - b.width / 2), int(by - b.height / 2)))
        f = INT(34 if hero else 24, "ExtraBold"); s = (NAMES.get(nm) or nm).upper()
        d.text((bx, by + r + (24 if hero else 18)), s, font=f, fill=WHITE, anchor="mm"); chip(im, bx, by + r + (68 if hero else 50), lp, 27 if hero else 21)
    d.text((cx, by - (18 if hero else 22)), "V", font=ANT(70 if hero else 38), fill=SOFT, anchor="mm")
    lab = f"{day} {time}"; f = ANT(44 if hero else 34); tw = d.textlength(lab, font=f)
    if hero:
        d.rounded_rectangle([cx - 110, y0 - 22, cx + 110, y0 + 30], radius=26, fill=GOLD); d.text((cx, y0 + 4), "TONIGHT", font=INT(32, "ExtraBold"), fill=DEEP, anchor="mm")
        d.text((cx, by + 44), time, font=ANT(54), fill=GOLD, anchor="mm")
    else:
        d.text((cx, by + 28), lab, font=f, fill=CYAN, anchor="mm")
def main(out):
    im = v2.background(); d = ImageDraw.Draw(im)
    pp.paste(im, pp.italic("CARABAO CUP", ANT(92), WHITE, shadow=DEEP, sw=4), W / 2 - 90, 48, "mt")
    f = INT(32, "ExtraBold"); sub = "QUARTER-FINALS  ·  THIS WEEK"; tw = d.textlength(sub, font=f)
    d.rounded_rectangle([W / 2 - tw / 2 - 30, 190, W / 2 + tw / 2 + 30, 244], radius=27, fill=MAGENTA); d.text((W / 2, 217), sub, font=f, fill=WHITE, anchor="mm")
    tie(im, TIES[0], (40, 310, W - 40, 625), True)
    ch = 200; y = 652
    for t in TIES[1:]:
        tie(im, t, (40, y, W - 40, y + ch), False); y += ch + 12
    d = ImageDraw.Draw(im)
    d.text((W / 2, 1298), "Who goes out? 👇" if False else "WHO GOES OUT?", font=ANT(46), fill=GOLD, anchor="mm")
    d.text((W / 2, 1334), "Chips = each club's league position  ·  UK times  ·  15 Dec 2026", font=INT(18, "SemiBold"), fill=SOFT, anchor="mm")
    ic = Image.open(pp.ICON).convert("RGBA"); ic.thumbnail((64, 64)); im.alpha_composite(ic, (W - 40 - ic.width, 26))
    d.text((W - 40 - ic.width - 12, 58), "KNOWITBALL", font=INT(22, "ExtraBold"), fill=WHITE, anchor="rm")
    im.convert("RGB").save(out, optimize=True); print(out)
if __name__ == "__main__": main(sys.argv[1] if len(sys.argv) > 1 else f"{pr.OUT}/carabao_cup_qf_2026-12-15.png")
