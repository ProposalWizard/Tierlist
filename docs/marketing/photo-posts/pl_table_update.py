# Mikey 13 Dec 2026: "redo this image ... with the updated Premier League table after Man United v Crystal Palace".
# Keeps the top of the supplied image (Haaland, Palmer, title; the photo cut-outs are not in the repo), swaps the pill,
# and redraws the table from ESPN's standings. Arrows = places gained/lost since the end of matchweek 14 (football-data.co.uk table).
#   python3 pl_table_update.py <supplied.jpg> "PILL TEXT" out.png
import csv, io, sys, importlib.util, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + '/../../..')
_s = importlib.util.spec_from_file_location("t2", HERE + "/pl_table_v2.py"); t2 = importlib.util.module_from_spec(_s); _s.loader.exec_module(t2)
src, pill, out = sys.argv[1:4]
rows = t2.standings()
base = {}
for r in csv.DictReader(io.StringIO(t2.get("https://www.football-data.co.uk/mmz4281/2627/E0.csv").decode("utf-8-sig"))):
    if not r.get("FTHG"): continue
    for tm, gf, ga in ((r["HomeTeam"], int(r["FTHG"]), int(r["FTAG"])), (r["AwayTeam"], int(r["FTAG"]), int(r["FTHG"]))):
        tm = t2.FD.get(tm, tm); v = base.setdefault(tm, [0, 0, 0]); w, d = gf > ga, gf == ga
        v[0] += 3 * w + d; v[1] += gf - ga; v[2] += gf
t2.PREV = {k: i + 1 for i, k in enumerate(sorted(base, key=lambda k: (-base[k][0], -base[k][1], -base[k][2])))}
new = t2.render_split(rows, pill, [])
orig = Image.open(src).convert("RGB").resize((1080, 1350))
new = new.convert("RGB")
# the top (photos + title) comes from the supplied image; the table comes from the new render
from PIL import ImageFilter
m = Image.new("L", (1080, 1350), 0); ImageDraw.Draw(m).rectangle([0, 0, 1080, 440], fill=255); m = m.filter(ImageFilter.GaussianBlur(14))
head = orig.convert("RGBA")
# Mikey 13 Dec: "add an image of Mateta ... and Nicolas Jackson ... recent images from the 2026/27 season". Cut-outs (rembg birefnet-general)
# of this season's match photos kept in .recordings/pl-images/new/ (never in git): Mateta at Selhurst (the "14 JEAN-PHILIPPE MATETA GOAL" board
# is in the photo), Jackson with the match ball after his hat-trick for Aston Villa.
N = REPO + "/.recordings/pl-images/new/"
import numpy as np
def prep(name, crop, fl=0, fr=0, pad=40):
    """crop a cut-out, soften the vertical edges where the crop cuts through the body, pad with clear room so the rim light is not clipped"""
    c = Image.open(N + name).convert("RGBA").crop(crop); a_ = np.array(c.split()[3]).astype(float); w = c.width
    ramp = np.ones(w)
    if fl: ramp[:fl] = np.linspace(0, 1, fl)
    if fr: ramp[-fr:] = np.linspace(1, 0, fr)
    c.putalpha(Image.fromarray((a_ * ramp[None, :]).astype("uint8")))
    o = Image.new("RGBA", (c.width + 2 * pad, c.height + pad), (0, 0, 0, 0)); o.alpha_composite(c, (pad, pad)); p_ = N + "prep_" + name; o.save(p_); return p_
t2.v2.player(head, prep("mateta_cut.png", (110, 10, 560, 440), fr=60), "left", top=4, height=310, cx=405)
t2.v2.player(head, prep("jackson_cut.png", (350, 0, 880, 440), fl=40, fr=40), "right", top=4, height=300, cx=630)
new.paste(head.convert("RGB"), (0, 0), m)
# a new, wider pill over the old one (the old pill is inside it)
d = ImageDraw.Draw(new); f = t2.INT(28); tw = d.textlength(pill, font=f)
x0, x1 = 1080 / 2 - max(tw / 2 + 30, 250), 1080 / 2 + max(tw / 2 + 30, 250)
d.rounded_rectangle([x0, 486, x1, 532], radius=23, fill=t2.MAGENTA); d.text((540, 509), pill, font=f, fill=t2.WHITE, anchor="mm")
new.save(out, optimize=True); print(out)
for i, r in enumerate(rows): print(i + 1, r["team"], r["Pts"], r["F"] - r["A"], t2.PREV.get(r["team"]))
