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

FACE, TOP, CUT = 92.0, 40, 398     # every face is scaled to this width (px), face top at TOP, all four cut flat at y=CUT (a card edge)
CYAN, MAG = t2.CYAN, t2.MAGENTA
H4 = REPO + "/.recordings/pl-images/hq/"
# cut file, face x, face y, face width in the cut file, slot centre on the page, rim colour. Photos: 2026/27 match reports.
CAST = [("c_mateta1.png", 607, 54, 166, 385, CYAN), ("c_jackson.png", 286, 231, 449, 615, MAG, 1.12),
        ("c_haaland.png", 526, 113, 119, 150, CYAN), ("c_palmer.png", 343, 81, 221, 762, MAG, 1.34)]   # drawn in this order: outer two in front
def layer(im, f, fx, fy, fw, cx, scale=1.0, face=None):
    c = Image.open(H4 + f).convert("RGBA"); k = (face or FACE) * scale / fw
    c = c.resize((int(c.width * k), int(c.height * k)), Image.LANCZOS)
    X = int(cx - (fx + fw / 2) * k); Y = int(TOP - (fy - fw * 0.28) * k)          # hair top ~0.28 face above the face box
    o = Image.new("RGBA", im.size, (0, 0, 0, 0)); o.paste(c, (X, Y), c)
    ys = np.arange(im.height)[:, None]
    rows = np.where(np.array(o.split()[3]).max(1) > 128)[0]; bot = min(CUT + 8, int(rows[-1]) + 1)   # a photo that ends early fades out where it ends
    fade = np.clip((bot - ys) / 120.0, 0, 1)                                    # bottom melts into the title band (no hard cut)
    a = (np.array(o.split()[3]).astype(float) * fade).astype("uint8"); o.putalpha(Image.fromarray(a)); return o
def players(im):
    o = ov = 38; face = FACE
    ext = []
    for f, fx, fy, fw, cx, rim, *sc in CAST:
        a = np.array(layer(im, f, fx, fy, fw, 540, *(sc or [1.0]), face=face).split()[3]); xs = np.where(a[: CUT - 40].max(0) > 40)[0]; ext.append((xs[0] - 540, xs[-1] - 540))
    # CAST order is drawing order; page order left to right is HAALAND, MATETA, JACKSON, PALMER
    order = [2, 0, 1, 3]; total = sum(ext[i][1] - ext[i][0] for i in order) - ov * 3
    left = (im.width - total) / 2; pos = {}
    for n, i in enumerate(order):
        pos[i] = left - ext[i][0]; left += ext[i][1] - ext[i][0] - ov
    print("group width", total, "margin", (im.width - total) / 2)
    for i, (f, fx, fy, fw, cx, rim, *sc) in enumerate(CAST):
        o = layer(im, f, fx, fy, fw, pos[i], *(sc or [1.0]), face=face); a = o.split()[3]
        sil = Image.new("RGBA", im.size, rim + (0,)); sil.putalpha(a.filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v * 0.7)))
        im.alpha_composite(sil); im.alpha_composite(o)
b = Image.open(REPO + "/tools/video-render/batch/ucl/brand.png").convert("RGBA"); logo = b.resize((int(b.width * 46 / b.height), 46), Image.LANCZOS)
im = t2.render_split(rows, pill, [players], logo=logo, lay=dict(band=(CUT - 4, 600), title=CUT + 8, pill=(CUT + 112, CUT + 156), top=612, rh=66))
im.convert("RGB").save(out, optimize=True); print(out)
for i, r in enumerate(rows): print(i + 1, r["team"], r["Pts"], r["F"] - r["A"])
