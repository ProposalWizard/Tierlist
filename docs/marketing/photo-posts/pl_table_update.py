# Mikey 13 Dec 2026: the Premier League table after Palace 2-1 Man United, four players at the top, all the same size:
# Haaland, Mateta, Jackson, Palmer. The table is ESPN's standings; arrows = places gained/lost since the end of matchweek 14
# (football-data.co.uk table). Cut-outs (rembg birefnet-general) are in .recordings/pl-images/new/ and never go in git:
#   haaland_cut / palmer_cut: cut from the supplied image's top; mateta_cut: Selhurst Park goal photo ("14 JEAN-PHILIPPE MATETA GOAL" board in it);
#   jackson2_cut: The Sun's photo of Jackson in the 2026/27 Villa kit (Coventry 0-6 Villa, hat-trick).
#   python3 pl_table_update.py "PILL TEXT" out.png
import csv, io, sys, importlib.util, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../..")
REPO = os.path.abspath(HERE + "/../../..")
_s = importlib.util.spec_from_file_location("t2", HERE + "/pl_table_v2.py"); t2 = importlib.util.module_from_spec(_s); _s.loader.exec_module(t2)
pill, out = sys.argv[1:3]
N = REPO + "/.recordings/pl-images/new/"
rows = t2.standings()
base = {}
for r in csv.DictReader(io.StringIO(t2.get("https://www.football-data.co.uk/mmz4281/2627/E0.csv").decode("utf-8-sig"))):
    if not r.get("FTHG"): continue
    for tm, gf, ga in ((r["HomeTeam"], int(r["FTHG"]), int(r["FTAG"])), (r["AwayTeam"], int(r["FTAG"]), int(r["FTHG"]))):
        tm = t2.FD.get(tm, tm); v = base.setdefault(tm, [0, 0, 0]); w, d = gf > ga, gf == ga
        v[0] += 3 * w + d; v[1] += gf - ga; v[2] += gf
t2.PREV = {k: i + 1 for i, k in enumerate(sorted(base, key=lambda k: (-base[k][0], -base[k][1], -base[k][2])))}

HEAD, TOP, VIS = 185.0, 30, 300     # every head is scaled to this width (px), head top at TOP, visible down to TOP+VIS
CYAN, MAG = t2.CYAN, t2.MAGENTA
# name, cut file, head centre x and head width in the cut file, slot centre on the page, rim colour
CAST = [("mateta", "mateta_cut.png", 377, 168, 425, CYAN, 70),
        ("jackson", "jackson2_cut.png", 379, 475, 660, MAG, 70),
        ("haaland", "haaland_cut.png", 212, 172, 165, CYAN, 0),
        ("palmer", "palmer_cut.png", 168, 145, 915, MAG, 0)]     # drawn in this order: the two outer men are in front
def person(im, f, hx, hw, cx, rim, fr):
    c = Image.open(N + f).convert("RGBA"); a = np.array(c.split()[3]); ys = np.where(a.max(1) > 128)[0]; y0 = int(ys[0])
    k = HEAD / hw; half = int(HEAD * 1.05)                          # keep ~1.05 head-widths either side of the head
    x0 = int(hx - half / k); x1 = int(hx + half / k); y1 = int(y0 + VIS / k)
    c = c.crop((x0, y0, x1, y1)); c = c.resize((int(c.width * k), int(c.height * k)), Image.LANCZOS)
    al = np.array(c.split()[3]).astype(float); h_, w_ = al.shape
    ramp = np.ones(w_); e = 55
    ramp[:e] = np.linspace(0, 1, e) ** 1.2; ramp[-e:] = np.linspace(1, 0, e) ** 1.2        # soft side edges where the crop cuts the body
    fade = np.clip((h_ - np.arange(h_)) / (h_ * 0.42), 0, 1)[:, None]                    # bottom melts into the page
    c.putalpha(Image.fromarray((al * ramp[None, :] * fade).astype("uint8")))
    pad = 50; o = Image.new("RGBA", (w_ + 2 * pad, h_ + 2 * pad), (0, 0, 0, 0)); o.alpha_composite(c, (pad, pad))
    sil = Image.new("RGBA", o.size, rim + (0,)); sil.putalpha(o.split()[3].filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * 0.75)))
    X, Y = int(cx - o.width / 2), TOP - pad
    im.alpha_composite(sil, (X, Y)); im.alpha_composite(o, (X, Y))
def players(im):
    for _, f, hx, hw, cx, rim, fr in CAST: person(im, f, hx, hw, cx, rim, fr)
b = Image.open(REPO + "/tools/video-render/batch/ucl/brand.png").convert("RGBA"); logo = b.resize((int(b.width * 46 / b.height), 46), Image.LANCZOS)
im = t2.render_split(rows, pill, [players], logo=logo)
im.convert("RGB").save(out, optimize=True); print(out)
for i, r in enumerate(rows): print(i + 1, r["team"], r["Pts"], r["F"] - r["A"])
