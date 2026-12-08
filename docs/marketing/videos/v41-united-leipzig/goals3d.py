"""3D recreations of Man United 1-1 Leipzig moments for v41 (Harry 8 Dec: "maybe using 3d models to recreate some of the goals").
Reuses the explainer 3D kit (v32 build4.py: players, strike, keeper dive, ball flight). Our own 3D, marked ILLUSTRATION.
What each shot is comes from ESPN's play-by-play (event 401915371): the spot it was hit from, the foot, the corner.
python3 goals3d.py [index ...]  ->  .recordings/v41/g3d/<index>/f000.jpg ... (1080 x 950, 30 fps, 2.5 s each)"""
import os, sys, math
os.environ.setdefault("V32_EST", "1")
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + "/../v32-raphinha-explainer")
import numpy as np
import build4 as B
from PIL import Image, ImageDraw
OUT = os.path.abspath(HERE + "/../../../../.recordings/v41/g3d/")
KITS = dict(B.KITS)
KITS["united"] = dict(shirt=(218, 2, 14), shorts=(250, 250, 250), socks=(20, 20, 20), skin=(214, 172, 140), hair=(70, 50, 30), boots=(250, 250, 250))
KITS["leipzig"] = dict(shirt=(248, 248, 250), shorts=(248, 248, 250), socks=(248, 248, 250), skin=(226, 186, 156), hair=(60, 42, 24), boots=(200, 20, 40))
KITS["leipzig_gk"] = dict(B.KITS["keeper"], shirt=(40, 200, 120), socks=(40, 200, 120))
KITS["united_gk"] = dict(B.KITS["keeper"], shirt=(250, 200, 40), socks=(250, 200, 40), shorts=(250, 200, 40))
B.KITS.update(KITS)
GX = B.GX
# index in data.json -> the shot. x0: where his run starts (contact is about 7.8 m on); z: the side; tgt: where it goes in.
SHOTS = {
    1: dict(who="united", gk="leipzig_gk", x0=-19.5, z0=0.2, tgt=(GX + 0.3, 0.25, 3.0), curl=-0.3, tag="MOUNT · 33'"),   # centre of the box, bottom right corner
    4: dict(who="leipzig", gk="united_gk", x0=-15.0, z0=10.5, tgt=(GX + 0.3, 0.7, 0.4), curl=0.4, tag="BAKU · 63'"),    # difficult angle on the right, centre of the goal
    5: dict(who="united", gk="leipzig_gk", x0=-20.0, z0=0.3, tgt=(GX + 16.0, 11.0, 1.5), curl=0.2, tag="CUNHA · 67'"),    # centre of the box, too high
    7: dict(who="united", gk="leipzig_gk", x0=-12.8, z0=-0.4, tgt=(GX + 2.5, 0.4, 6.0), curl=0.0, kz=1.2, tag="HEAVEN · 90+1'"),# very close range, wide right
}
FPS, SEC, CROP = 30, 2.5, 950
def at_of(v):             # video seconds -> strike time: the ball hits the net 1.0 s in (the moment the score changes)
    return 0.32 + 1.5 * v if v < 1.0 else 1.82 + (v - 1.0) * 0.9
def frame(s, v):
    at = at_of(v); x0, z0, tgt, curl = s["x0"], s["z0"], s["tgt"], s["curl"]
    R = B.striker("raph", at, x0, z0)
    b = B.ball_at("raph", at, x0, z0, tgt, curl)
    tr = [B.ball_at("raph", at - i * 0.025, x0, z0, tgt, curl) for i in range(10, -1, -1)] if B.TC < at < B.TC + 0.75 else None
    K = B.keeper_at(at, s.get("kz", tgt[2]), B.TC + 0.28)
    c = B.contact_spot("raph", x0, z0)
    # behind the shooter's shoulder, then the camera follows the ball towards the goal (flight is v = 0.6 .. 1.0)
    k = B.sstep(0.55, 1.05, v); e0 = np.array([c[0] - 6.8, 2.2, c[2] + 0.9]); e1 = np.array([GX - 8.5, 1.5, c[2] * 0.3 + 1.2])
    l0 = np.array([GX - 2.0, 1.0, c[2] * 0.4]); l1 = np.array([GX, 1.0, min(tgt[2], 3.0) * 0.6])
    cam = B.Cam(list(e0 + (e1 - e0) * k), list(l0 + (l1 - l0) * k), fov=48, cy=640)
    im = B.scene3d(cam, [(K, KITS[s["gk"]], "keeper"), (R, KITS[s["who"]], "raph")], [(b, tr)]).crop((0, 0, B.W, CROP))
    return im
if __name__ == "__main__":
    for k in [int(a) for a in sys.argv[1:]] or SHOTS:
        d = f"{OUT}/{k}"; os.makedirs(d, exist_ok=True)
        for f in range(int(SEC * FPS)):
            frame(SHOTS[k], f / FPS).convert("RGB").save(f"{d}/f{f:03d}.jpg", quality=88)
        print("done", k, d)
