"""The goal at the end of the ground, straight on. python goal.py out.png mood scale spp part"""
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from kit import *; from stands import stands
out, mood, scale, spp, part = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4]), sys.argv[5]   # part: all | plate | net | ball
W, H, DEEP = 3.6, 2.67, 0.62      # the goal's mouth and depth, metres
PW, PH = 1060, 1900               # the picture at full size (2 px a point): 530 x 950 points
PT = 83.0                         # points a metre at the goal: the mouth is 300 points wide
cut = part in ("net", "ball")
s = reset(int(PW * scale), int(PH * scale), spp, threads=int(os.environ.get("TH", 4)), transparent=cut, exposure={"night": 0.55, "gold": 0.1, "day": 0.0}[mood])
D = 15.0; cam_z = 1.32
# the middle of the picture is the middle of the goal; the goal line sits 41% of the way up from the bottom
width_at = PW / 2 / PT; line_up = 0.415                    # where z = 0 at the goal sits, as a share of the height from the bottom
tall = PH / 2 / PT; shift_y = ((0.5 - line_up) * tall + 0 - cam_z) / width_at
camera((0, -D, cam_z), (0, 0, cam_z), width_at, D, shift=(0, shift_y), dof=D, f=float(os.environ.get("FS", 2.2)))
L = {"night": dict(w=(.10, .20, .5), ws=.10, key=(.93, .97, 1.0)), "gold": dict(w=(.85, .55, .45), ws=.42, key=(1, .70, .38)), "day": dict(w=(.55, .72, 1.0), ws=.95, key=(1, .96, .88))}[mood]
world(L["w"], L["ws"])
if mood == "night":
    area((-9, 9, 11), (0, 0, 1), 1.6, 5200, L["key"]); area((9, 9, 11), (0, 0, 1), 1.6, 5200, L["key"])          # floodlights behind: long shadows to you
    area((-7, -9, 9), (0, -2, 1), 2.2, 1500, L["key"]); area((7, -9, 9), (0, -2, 1), 2.2, 1500, L["key"])        # and in front
elif mood == "gold":
    area((-13, 9, 5.5), (0, -1, 1), 1.4, 9000, L["key"]); area((6, -12, 9), (0, -2, 1), 7, 700, (.7, .8, 1))
else:
    area((-7, 4, 14), (0, -1, 1), 1.2, 9000, L["key"]); area((6, -12, 9), (0, -2, 1), 8, 900, (.8, .9, 1))
white = mat("post", (.86, .87, .88), .28, .5, coat=.5)
hold = lambda o: setattr(o, "is_holdout", True) if cut else None
R = 0.068
if part != "ball":
    fr = tube("frame", [(-W / 2 - R, 0, 0), (-W / 2 - R, 0, H + R), (W / 2 + R, 0, H + R), (W / 2 + R, 0, 0)], R, white, res=8); hold(fr)
    from mathutils import Vector
    for x in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=R, location=(x * (W / 2 + R), 0, H + R)); j = bpy.context.object; j.data.materials.append(white); hold(j)
if part in ("all", "net"):
    cord = mat("cord", (.9, .92, .95), .5, .4, sheen=.3); pitch = 0.12; r_ = np.random.default_rng(2)
    nx, nz = int(round(W / pitch)), int(round(H / pitch)); xs, zs = np.linspace(-W / 2, W / 2, nx + 1), np.linspace(0, H, nz + 1)
    sag = lambda x, z: DEEP + 0.05 * math.sin(math.pi * z / H) + 0.018 * math.sin(3 * x + 1) * math.sin(2.3 * z) 
    lines = [[(x, sag(x, z), z) for z in np.linspace(0, H, 34)] for x in xs] + [[(x, sag(x, z), z) for x in np.linspace(-W / 2, W / 2, 46)] for z in zs]
    for sx in (-1, 1):                                       # side nets and roof
        X = sx * W / 2
        lines += [[(X, y, z) for y in np.linspace(0, DEEP, 6)] for z in zs] + [[(X, y, z) for z in np.linspace(0, H, 12)] for y in np.linspace(0, DEEP, 6)[1:-1]]
    lines += [[(x, y, H) for y in np.linspace(0, DEEP, 6)] for x in xs] + [[(x, y, H) for x in np.linspace(-W / 2, W / 2, 12)] for y in np.linspace(0, DEEP, 6)[1:-1]]
    tube("net", lines, 0.0040, cord, res=1)
    tape = mat("tape", (.92, .94, .96), .6, .3, emit=(1, 1, 1) if mood == "night" else None, power=.55)
    for k in (1, 2):
        x = -W / 2 + W * k / 3; ribbon("tv", [(x, sag(x, z) - .012, z) for z in np.linspace(0, H, 30)], 0.07, tape, (1, 0, 0))
        z = H * k / 3; ribbon("th", [(x, sag(x, z) - .012, z) for x in np.linspace(-W / 2, W / 2, 40)], 0.07, tape, (0, 0, 1))
if part in ("all", "plate"):
    def paint(N, K, x, y):
        a = band(N, K, y, -0.06, 0.06); b = band(N, K, y, -5.56, -5.44); return both(N, K, a, b, "ADD")
    pal = {"night": ((.030, .115, .016), (.070, .20, .030)), "gold": ((.055, .13, .010), (.13, .23, .018)), "day": ((.045, .16, .012), (.10, .27, .025))}[mood]
    grass(-4.2, 4.2, -13.2, 3.4, step=.2, blades=int(os.environ.get("BL", 380)), stripe=1.5, paint=paint, green=pal, rough=.30 if mood == "night" else .42)
    img = stands(mood=mood); BW = 24.0; BH = BW * img.shape[0] / img.shape[1]; picture("stands", img, BW, BH, (0, 26, BH / 2 - 0.15), power=1.0)
    far = mesh("far", [(-30, 3.2, .012), (30, 3.2, .012), (30, 27, .012), (-30, 27, .012)], [(0, 1, 2, 3)]); obj("far", far, mat("far", tuple(c * .55 for c in pal[1]), .6, .3))
if part in ("all", "ball"):
    ball((0, -9.2, 0.118), 0.11, rot=(1.15, .35, .5))
render(out)
