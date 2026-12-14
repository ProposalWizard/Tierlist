import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, HERE + "/../../v32-raphinha-explainer/long")
import men3d as M; from men3d import skeleton7, draw_men7, KITS
from core_long import cam16, scene3d
import poses55 as P
from PIL import Image
names = ["STAND", "TIP", "TIP_FALL", "LUNGE", "LUNGE_SAFE", "LUNGE_DOWN", "CUT_LEAN", "CUT_SLIP", "CUT_DOWN", "OH_JUMP", "OH_KICK", "OH_LAND", "P_PLANT", "P_SLIP", "P_SIT", "P_HEAD", "LIE_POINT"]
yaw = float(sys.argv[1]) if len(sys.argv) > 1 else 0
tiles = []
for n in names:
    J = skeleton7(getattr(P, n), (-12, 0), yaw=yaw)
    cam = cam16([-12 + 0.5, 1.2, 6.0], [-12 + 0.5, 0.8, 0], foc=1100, cy=600)
    im = scene3d(cam, [(J, dict(KITS["ghost"]), "x")])
    from PIL import ImageDraw; d = ImageDraw.Draw(im); d.text((30, 30), n, fill=(255, 255, 0), font=M.PX(60))
    tiles.append(im.resize((480, 270)))
S = Image.new("RGB", (480 * 6, 270 * 3))
for i, t in enumerate(tiles): S.paste(t, ((i % 6) * 480, (i // 6) * 270))
S.save("/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v55/poses.jpg")
