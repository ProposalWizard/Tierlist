"""v55 v6: how our men move. Keyframed clips on the shared skeleton (men3d.skeleton7), with three things the old clips did not have:
  1. the pelvis has a height of its own (py), so a man on the grass LIES on it instead of bridging on one hand;
  2. hands, elbows, knees and feet are stopped by the grass, and arms by the body and the thighs (tidy), RUL-3D-005;
  3. elbows bend forwards. A viewer of part 1 was right ("especially the arms and elbows face the wrong way"): every shared pose has the
     elbow angle negative, which folds the forearm BEHIND the arm. ps() turns it round.
Every clip takes t in seconds and returns the joints. He runs along +x; place() turns and moves him. python3 anim6.py checks every clip:
nobody under the grass, no limb through his own body. Angles as fig3d: f forward (90 = level), k knee, ab out to the side, e elbow."""
import math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); V32 = HERE + "/../../v32-raphinha-explainer/long"
sys.path.insert(0, HERE); sys.path.insert(0, V32)
import men3d as M
from poses_snap import K_SET as _KS, K_DIVE_L as _KD
KEYS = M.POSE7 + ["py", "nod"]
R_ = dict(pelvis=0.125, chest=0.13, head=0.115, shoL=0.08, shoR=0.08, elbL=0.05, elbR=0.05, handL=0.04, handR=0.04, kneeL=0.07, kneeR=0.07, ankL=0.05, ankR=0.05, toeL=0.036, toeR=0.036)
def _raw(p): return M.skeleton7(p, (0, 0), 0)
def ps(base=None, py=None, **k):
    """A pose: base changed by k. Elbows always fold forwards. py None = he stands on his lowest foot."""
    p = {q: 0.0 for q in KEYS}; p.update({q: v for q, v in (base or {}).items() if q in KEYS}); p.update(k)
    p["aLe"], p["aRe"] = abs(p["aLe"]), abs(p["aRe"])
    if py is None and (base is None or "py" not in base):
        J = _raw(p); lo = min(J[n][1] - r for n, r in R_.items()); p["py"] = float(J["pelvis"][1] - lo + p["air"])
    elif py is not None: p["py"] = py
    p["air"] = 0.0; return p
def mix(a, b, t): return {k: a[k] + (b[k] - a[k]) * t for k in KEYS}
def ease(t): t = min(1.0, max(0.0, t)); return t * t * (3 - 2 * t)
def _keep(par, ch, L, r):
    """A joint that would be under the grass goes onto it, at its own length from the joint above."""
    if ch[1] >= r: return ch
    d = ch - par; hz = np.array([d[0], 0, d[2]]); n = np.linalg.norm(hz); hz = hz / n if n > 1e-4 else np.array([1.0, 0, 0]); v = min(L, abs(par[1] - r)); return np.array([par[0], r, par[2]]) + hz * math.sqrt(max(0.0, L * L - v * v))
def tidy(J):
    """Ground contact for the limbs, then arms out of the body and off the thighs."""
    ln = {(a, b): float(np.linalg.norm(J[b] - J[a])) for a, b in (("shoL", "elbL"), ("elbL", "handL"), ("shoR", "elbR"), ("elbR", "handR"), ("hipL", "kneeL"), ("kneeL", "ankL"), ("ankL", "toeL"), ("hipR", "kneeR"), ("kneeR", "ankR"), ("ankR", "toeR"))}
    up = J["chest"] - J["pelvis"]; up = up / np.linalg.norm(up); rt = J["shoR"] - J["shoL"]; rt = rt / np.linalg.norm(rt); fw = np.cross(up, rt)
    for s in "LR":
        for a, b in (("hip" + s, "knee" + s), ("knee" + s, "ank" + s), ("ank" + s, "toe" + s)): J[b] = _keep(J[a], J[b], ln[(a, b)], R_[b])
        sg = 1 if s == "R" else -1
        for it in range(3):
            for a, b in (("sho" + s, "elb" + s), ("elb" + s, "hand" + s)):
                q = J[b]; d = q - J["pelvis"]; u, r, f = d @ up, d @ rt, d @ fw
                if -0.18 < u < 0.52:                              # the body: an oval, out to the side or the front
                    ax, bx = 0.262, 0.185; e = math.sqrt((r / ax) ** 2 + (f / bx) ** 2)
                    if e < 1:
                        if e < 0.05: r, f, e = 0.05 * sg, 0.05, 0.35
                        q = q + rt * (r / e - r) + fw * (f / e - f)
                if b[:4] == "hand":
                    for t in "LR":                                # the thighs and shins
                        for g0, g1, rr in (("hip" + t, "knee" + t, 0.150), ("knee" + t, "ank" + t, 0.115)):
                            v = J[g1] - J[g0]; k = float(np.clip((q - J[g0]) @ v / (v @ v), 0, 1)); c = J[g0] + v * k; n = q - c; l = np.linalg.norm(n)
                            if l < rr: q = c + (n / l if l > 1e-3 else fw) * rr
                n = q - J[a]; q = J[a] + n / max(1e-6, np.linalg.norm(n)) * ln[(a, b)]; J[b] = _keep(J[a], q, ln[(a, b)], R_[b])
    K = np.linspace(0, 1, 9)
    for it in range(6):                                           # the forearms off each other: the hands go apart, each at its own length
        P, Q = [J["elb" + s] + (J["hand" + s] - J["elb" + s]) * K[:, None] for s in "LR"]; D = np.linalg.norm(P[:, None] - Q[None], axis=2); gap = 0.10 - float(D.min())
        if gap <= 0: break
        for s, g in (("L", -1), ("R", 1)):
            e = J["elb" + s]; n = J["hand" + s] + rt * g * (gap * 0.8 + 0.01) - e; J["hand" + s] = _keep(e, e + n / np.linalg.norm(n) * ln[("elb" + s, "hand" + s)], ln[("elb" + s, "hand" + s)], R_["hand" + s])
    return J
def pose_at(p, x=0.0, z=0.0, yaw=0.0):
    q = dict(p); q["air"] = 0.0; J = _raw(q); d = p["py"] - J["pelvis"][1]; J = {k: v + np.array([0, d, 0]) for k, v in J.items()}
    lo = min(J[n][1] - R_[n] for n in ("chest", "head", "pelvis"))
    if lo < 0: J = {k: v + np.array([0, -lo, 0]) for k, v in J.items()}
    if p["nod"]:                                                  # look up (-) or down (+): the head goes with the neck
        a = math.radians(p["nod"]); up = J["chest"] - J["pelvis"]; up /= np.linalg.norm(up); rt = J["shoR"] - J["shoL"]; rt /= np.linalg.norm(rt); fw = np.cross(up, rt); h = np.linalg.norm(J["head"] - J["neck"]); J["head"] = J["neck"] + (up * math.cos(a) + fw * math.sin(a)) * h
    J = tidy(J); return put(J, x, z, yaw)
def put(J, x, z, yaw):
    a = math.radians(yaw); c, s = math.cos(a), math.sin(a)
    return {k: np.array([v[0] * c + v[2] * s + x, v[1], v[2] * c - v[0] * s + z]) for k, v in J.items()}      # yaw turns him to his left, as men3d
class Clip:
    """[(time, pose, x, z)] with smooth (Hermite) motion through the keys."""
    def __init__(s, keys):
        s.t = np.array([k[0] for k in keys], float); s.v = np.array([[k[1][q] for q in KEYS] + [k[2], k[3] if len(k) > 3 else 0.0] for k in keys], float); n = len(keys); s.m = np.zeros_like(s.v)
        for i in range(1, n - 1):
            a = (s.v[i] - s.v[i - 1]) / (s.t[i] - s.t[i - 1]); b = (s.v[i + 1] - s.v[i]) / (s.t[i + 1] - s.t[i]); s.m[i] = np.where(a * b <= 0, 0, 2 * a * b / np.where(np.abs(a + b) < 1e-9, 1, a + b))
        s.m[0, -2] = 0 if n < 2 else (s.v[1, -2] - s.v[0, -2]) / (s.t[1] - s.t[0])
    def raw(s, t):
        t = float(np.clip(t, s.t[0], s.t[-1])); i = int(np.clip(np.searchsorted(s.t, t, "right") - 1, 0, len(s.t) - 2)); h = s.t[i + 1] - s.t[i]; q = (t - s.t[i]) / h
        v = (2 * q ** 3 - 3 * q * q + 1) * s.v[i] + (q ** 3 - 2 * q * q + q) * h * s.m[i] + (3 * q * q - 2 * q ** 3) * s.v[i + 1] + (q ** 3 - q * q) * h * s.m[i + 1]
        return dict(zip(KEYS, v[:-2])), v[-2], v[-1]
    def __call__(s, t, x=0.0, z=0.0, yaw=0.0):
        p, dx, dz = s.raw(t); return put(pose_at(p, dx, dz), x, z, yaw)

# ================================================================== the poses
STAND = ps(pitch=1, Lf=4, Rf=-3, Lk=5, Rk=5, Lab=6, Rab=6, aLab=11, aRab=11, aLf=4, aRf=-4, aLe=14, aRe=14)
RUN1 = ps(M.RUN1, aLab=16, aRab=16, aLf=-38, aRf=38, aLe=78, aRe=84); RUN2 = ps(M.RUN2, aLab=16, aRab=16, aRf=-38, aLf=38, aRe=78, aLe=84)
def run_p(t, f=1.5, k=1.0):
    p = mix(RUN1, RUN2, 0.5 - 0.5 * math.cos(2 * math.pi * f * t)); return p if k >= 1 else mix(STAND, p, k)
def run(t, x=0.0, z=0.0, yaw=0.0, v=6.5, f=1.5, k=1.0): return put(pose_at(run_p(t, f, k), v * t), x, z, yaw)
CROUCH = ps(pitch=42, Lf=88, Lk=118, Rf=34, Rk=96, aLf=52, aRf=30, aLe=20, aRe=34, aLab=22, aRab=24)
SIT = ps(py=0.13, pitch=-30, Lf=126, Lk=104, Rf=116, Rk=92, Lab=9, Rab=10, aLf=-42, aRf=-42, aLab=20, aRab=20, aLe=4, aRe=4)       # sat on the grass, hands behind him
LIE = ps(py=0.13, pitch=-86, Lf=88, Lk=6, Rf=116, Rk=74, Lab=8, Rab=12, aLf=8, aRf=6, aLab=52, aRab=66, aLe=14, aRe=18)                # flat on his back, one knee up
LIEUP = ps(LIE, py=0.13, pitch=-62, nod=22, aLf=-32, aRf=-36, aLab=28, aRab=30, aLe=30, aRe=34)                                              # up on his elbows, looking
FRONT = ps(py=0.135, pitch=86, Lf=-84, Rf=-80, Lk=4, Rk=22, Lab=9, Rab=12, aLf=150, aRf=128, aLab=34, aRab=42, aLe=16, aRe=22, nod=-34)       # flat on his front, head up
SIDE = ps(py=0.19, roll=80, pitch=4, Lf=6, Lk=10, Rf=56, Rk=40, Rab=24, Lab=-4, aLf=84, aLab=10, aLe=36, aRf=52, aRab=8, aRe=48)                # on his left side
CELEB = ps(pitch=-7, Lab=9, Rab=9, Lf=3, Rf=3, Lk=5, Rk=5, aLab=94, aRab=94, aLf=4, aRf=4, aLe=8, aRe=8, nod=-12)                               # arms out wide
HEADINH = ps(py=0.13, pitch=24, Lf=128, Lk=112, Rf=128, Rk=112, Lab=10, Rab=10, aLf=72, aRf=72, aLe=84, aRe=84, aLab=6, aRab=6, nod=36)             # sat, knees up, head down in his hands
KNEEL = ps(py=0.52, pitch=4, Lf=4, Rf=4, Lk=94, Rk=94, Lab=8, Rab=8, aLab=14, aRab=14, aLe=24, aRe=24)
KEEP = ps(_KS); KDIVE = ps(_KD, py=0.95, aLe=6, aRe=6); KLAND = ps(_KD, py=0.235, roll=86, aLf=10, aRf=10, aLab=168, aRab=150, aLe=8, aRe=14, Rk=30)
def mirror(p):
    q = dict(p)
    for a, b in (("Lf", "Rf"), ("Lab", "Rab"), ("Lk", "Rk"), ("aLf", "aRf"), ("aLab", "aRab"), ("aLe", "aRe"), ("aLy", "aRy")): q[a], q[b] = p[b], p[a]
    q["roll"] = -p["roll"]; q["yawT"] = -p["yawT"]; return q
# ---- the shot he falls from (right foot). TC = the strike
TC = 1.2; _v = 6.4; _r0 = 0.86
PLANT = ps(pitch=-2, roll=14, Lf=24, Lk=14, Lab=10, Rf=-46, Rk=96, Rab=10, aLf=30, aLab=62, aLe=16, aRf=-46, aRab=24, aRe=34)
STRIKE = ps(pitch=-6, roll=27, Lf=6, Lk=24, Lab=12, Rf=42, Rk=12, Rab=-2, aLf=-6, aLab=82, aLe=16, aRf=-34, aRab=38, aRe=30)
FOLLOW = ps(pitch=-20, roll=30, py=0.70, Lf=34, Lk=16, Lab=20, Rf=84, Rk=6, Rab=-4, aLf=-30, aLab=76, aLe=14, aRf=-24, aRab=46, aRe=26)
DROP = ps(pitch=-34, roll=22, py=0.30, Lf=78, Lk=22, Lab=18, Rf=94, Rk=14, Rab=2, aLf=-58, aLab=40, aLe=10, aRf=-44, aRab=40, aRe=18)
DOWN = ps(pitch=-54, roll=8, py=0.13, Lf=92, Lk=26, Lab=16, Rf=92, Rk=6, Rab=8, aLf=-46, aLab=34, aLe=30, aRf=-40, aRab=34, aRe=34, nod=16)
_x = _v * _r0
SHOTFALL = Clip([(_r0, run_p(_r0), _x), (TC - 0.13, PLANT, _x + 1.28), (TC, STRIKE, _x + 1.72), (TC + 0.18, FOLLOW, _x + 2.40), (TC + 0.42, DROP, _x + 3.10), (TC + 0.62, DOWN, _x + 3.55), (TC + 1.1, ps(DOWN, py=0.13, pitch=-60), _x + 4.1), (TC + 2.2, LIEUP, _x + 4.15)])
def shotfall(t, x=0.0, z=0.0, yaw=0.0): return run(t, x, z, yaw, v=_v) if t < _r0 else SHOTFALL(t, x, z, yaw)
# the same strike, and he stays up: over the ball, lands on the shooting foot, runs on
UPF = ps(pitch=6, roll=8, py=1.02, Lf=-12, Lk=36, Lab=6, Rf=74, Rk=10, aLf=30, aLab=56, aLe=20, aRf=-40, aRab=24, aRe=40)
UPL = ps(pitch=14, Rf=20, Rk=30, Lf=-44, Lk=84, aRf=-34, aRe=70, aLf=38, aLe=80, aLab=20, aRab=14)
SHOTUP = Clip([(_r0, run_p(_r0), _x), (TC - 0.13, PLANT, _x + 1.28), (TC, ps(STRIKE, roll=14, pitch=2), _x + 1.76), (TC + 0.17, UPF, _x + 2.6), (TC + 0.36, UPL, _x + 3.6), (TC + 0.70, run_p(0.0), _x + 5.3)])
def shotup(t, x=0.0, z=0.0, yaw=0.0):
    if t < _r0: return run(t, x, z, yaw, v=_v)
    if t < TC + 0.70: return SHOTUP(t, x, z, yaw)
    u = t - TC - 0.70; k = max(0.0, 1 - u / 2.6); return put(pose_at(run_p(u, 1.4, 0.45 + 0.55 * k), _x + 5.3 + 4.6 * u - 0.6 * u * u), x, z, yaw)
def strike_ball(clip=SHOTFALL): J = clip(TC); return np.array([J["toeR"][0] + 0.10, 0.11, J["toeR"][2]])
# ---- the stretch: a pass (or a block) with the front leg right out, down on the back hip
REACH = ps(pitch=16, py=0.40, Lf=80, Lk=2, Lab=4, Rf=-46, Rk=62, Rab=8, aLf=-32, aLab=46, aLe=22, aRf=58, aRab=34, aRe=20)
REACHDN = ps(pitch=-8, py=0.16, Lf=88, Lk=2, Lab=6, Rf=16, Rk=120, Rab=34, aLf=-34, aLab=48, aLe=12, aRf=-10, aRab=60, aRe=12)
STRETCH = Clip([(0.0, run_p(0.0), 0), (0.16, ps(run_p(0.33), pitch=20), 1.1), (0.50, REACH, 2.9), (0.68, REACHDN, 3.6), (0.95, ps(DOWN, py=0.13, pitch=-40, Rf=70, Rk=60, Rab=20), 4.3), (1.45, ps(DOWN, py=0.13, pitch=-64), 4.75), (2.4, LIEUP, 4.8)])
def stretch(t, x=0.0, z=0.0, yaw=0.0): return put(pose_at(run_p(t, 1.5), 6.6 * t), x, z, yaw) if t < 0 else STRETCH(t, x, z, yaw)
SAFE = ps(pitch=20, Lf=50, Lk=22, Rf=-24, Rk=36, aLf=-26, aLab=34, aLe=30, aRf=38, aRab=26, aRe=40)
SAFESTEP = Clip([(0.0, run_p(0.0, 1.5, 0.7), 0), (0.45, SAFE, 1.9), (0.85, ps(SAFE, pitch=14, Lf=44), 2.1), (1.4, ps(STAND, pitch=6), 2.35), (3.0, STAND, 2.4)])
# ---- the slide tackle: down on the left hip, the leading (right) leg along the grass
SL1 = ps(pitch=-26, roll=14, py=0.36, Rf=70, Rk=6, Lf=46, Lk=88, Lab=22, Rab=2, aLf=-30, aLab=52, aLe=20, aRf=24, aRab=46, aRe=30)
SL2 = ps(pitch=-46, roll=16, py=0.14, Rf=90, Rk=2, Lf=74, Lk=112, Lab=26, Rab=2, aLf=-44, aLab=36, aLe=40, aRf=30, aRab=48, aRe=26, nod=18)
TACKLE = Clip([(0.0, run_p(0.0), 0), (0.18, ps(run_p(0.0), pitch=-6), 1.2), (0.36, SL1, 2.4), (0.52, SL2, 3.4), (1.0, ps(SL2, py=0.13, pitch=-52), 5.3), (1.5, ps(SL2, py=0.13, pitch=-60, Lf=80, Lk=80), 6.0), (2.5, LIEUP, 6.1)])
def tackle(t, x=0.0, z=0.0, yaw=0.0): return put(pose_at(run_p(t, 1.5), 7.0 * t), x, z, yaw) if t < 0 else TACKLE(t, x, z, yaw)
# ---- the interception: he throws a leg out across the ball's path and goes down on his side
INT1 = ps(pitch=6, roll=22, py=0.50, Lf=20, Lk=56, Lab=2, Rf=26, Rk=2, Rab=64, aLf=10, aLab=60, aLe=30, aRf=-10, aRab=82, aRe=16)
INTERCEPT = Clip([(0.0, run_p(0.0), 0, 0), (0.20, ps(run_p(0.33), roll=8), 1.2, 0.05), (0.50, INT1, 2.3, 0.35), (0.74, ps(SIDE, py=0.22, roll=62, Rab=44, Rf=30, Rk=10), 2.9, 0.75), (1.1, ps(SIDE, py=0.19), 3.2, 0.95), (2.2, ps(SIDE, py=0.19), 3.25, 0.98)])
def intercept(t, x=0.0, z=0.0, yaw=0.0): return put(pose_at(run_p(t, 1.5), 6.4 * t), x, z, yaw) if t < 0 else INTERCEPT(t, x, z, yaw)
# ---- the cut that skids out: leans in, the outside foot goes, down on his left hip
CUT = ps(pitch=14, roll=32, py=0.72, Lf=26, Lk=54, Lab=4, Rf=4, Rk=26, Rab=30, aLf=14, aLab=40, aLe=40, aRf=-14, aRab=80, aRe=24)
SKID = Clip([(0.0, run_p(0.0), 0, 0), (0.20, ps(run_p(0.33), roll=14), 1.3, 0.0), (0.42, CUT, 2.3, -0.25), (0.66, ps(CUT, py=0.36, roll=54, Rab=60, Rk=8, Lk=36, Lf=16), 2.9, -0.9), (0.92, ps(SIDE, py=0.19, roll=72, Rab=24), 3.2, -1.7), (1.4, ps(SIDE, py=0.19), 3.35, -2.3), (2.4, ps(SIDE, py=0.19), 3.4, -2.4)])
def skid(t, x=0.0, z=0.0, yaw=0.0): return put(pose_at(run_p(t, 1.5), 6.4 * t), x, z, yaw) if t < 0 else SKID(t, x, z, yaw)
# ---- the poke at full stretch, over his own front foot, onto his front
POKE = Clip([(0.0, run_p(0.0), 0), (0.40, ps(REACH, py=0.44, pitch=30), 2.2), (0.58, ps(REACH, py=0.50, pitch=56, Lf=40, Lk=14, Rf=-60, Rk=50, aLf=80, aRf=90), 2.9), (0.80, ps(FRONT, py=0.28, pitch=76, Lf=-40, Rf=-76, Rk=30), 3.6), (1.0, FRONT, 4.0), (1.4, FRONT, 4.3), (2.4, ps(FRONT, nod=-46), 4.35)])
def poke(t, x=0.0, z=0.0, yaw=0.0): return put(pose_at(run_p(t, 1.5), 6.0 * t), x, z, yaw) if t < 0 else POKE(t, x, z, yaw)
# ---- the overhead kick (his back to the goal). TO = the ball is met
TO = 0.62
OH1 = ps(CROUCH, pitch=10, Lf=52, Lk=80, Rf=40, Rk=74, aLf=-30, aRf=-30, aLab=30, aRab=30)
OH2 = ps(pitch=-42, py=1.02, Lf=104, Lk=66, Rf=22, Rk=62, Lab=6, Rab=6, aLf=-24, aRf=-24, aLab=70, aRab=70, aLe=16, aRe=16)
OH3 = ps(pitch=-92, py=1.22, Lf=96, Lk=74, Rf=176, Rk=4, Lab=8, Rab=4, aLf=-16, aRf=-16, aLab=78, aRab=78, aLe=12, aRe=12, nod=30)
OH4 = ps(pitch=-104, py=0.72, Lf=112, Lk=60, Rf=196, Rk=30, Lab=8, Rab=8, aLf=-50, aRf=-50, aLab=52, aRab=52, aLe=14, aRe=14, nod=30)
OVERHEAD = Clip([(0.0, STAND, 0), (0.22, OH1, 0.0), (0.42, OH2, -0.10), (TO, OH3, -0.30), (0.84, OH4, -0.52), (1.02, ps(LIE, py=0.14, pitch=-88, Lf=112, Lk=50, Rf=150, Rk=40, nod=24), -0.66), (1.35, ps(LIE, py=0.13, Lf=104, Lk=40, Rf=112, Rk=50), -0.72), (1.9, LIE, -0.72), (4.0, ps(LIE, py=0.13, nod=10), -0.72)])
def overhead(t, x=0.0, z=0.0, yaw=0.0): return OVERHEAD(max(0.0, t), x, z, yaw)
# ---- the penalty (right foot): four steps, the plant, the standing foot goes. TP = the plant
TP = 1.7
PSLIP = ps(pitch=-22, roll=10, py=0.50, Lf=52, Lk=4, Lab=16, Rf=30, Rk=22, Rab=0, aLf=-26, aLab=74, aLe=16, aRf=-30, aRab=60, aRe=20)
PSIT = ps(pitch=-36, roll=4, py=0.13, Lf=90, Lk=6, Lab=14, Rf=96, Rk=44, Rab=10, aLf=-44, aLab=30, aLe=10, aRf=-44, aRab=34, aRe=10)
PENSLIP = Clip([(TP - 0.30, run_p(0.0, 1.3, 0.7), 2.35), (TP, ps(PLANT, roll=8), 3.25), (TP + 0.12, PSLIP, 3.45), (TP + 0.36, PSIT, 3.78), (TP + 1.2, ps(PSIT, py=0.13, pitch=-28), 3.92), (TP + 2.4, ps(PSIT, py=0.13, pitch=-14, nod=24), 3.94)])
def penslip(t, x=0.0, z=0.0, yaw=0.0):
    if t < 0: return pose_at(STAND, *(0, 0)) if not (x or z or yaw) else put(pose_at(STAND), x, z, yaw)
    if t < TP - 0.30: k = ease(t / 0.4); return put(pose_at(run_p(t - TP + 0.30, 1.3, 0.7 * k), 2.35 * (t / (TP - 0.30)) ** 1.15), x, z, yaw)
    return PENSLIP(t, x, z, yaw)
# ---- the dive: nobody there; arms up, down on his front, then up on his knees asking for it
DV1 = ps(pitch=-8, py=0.92, Lf=20, Lk=70, Rf=-24, Rk=84, aLf=150, aRf=150, aLab=30, aRab=30, aLe=14, aRe=14)
DIVE = Clip([(0.0, run_p(0.0), 0), (0.24, DV1, 1.6), (0.50, ps(FRONT, py=0.62, pitch=52, Lf=-46, Rf=-60, Lk=30, Rk=50, nod=-10), 2.9), (0.74, FRONT, 3.9), (1.15, FRONT, 4.5), (1.75, ps(KNEEL, pitch=22, aLf=60, aRf=60), 4.45), (2.15, ps(KNEEL, pitch=-4, aLf=78, aRf=78, aLab=26, aRab=26, aLe=20, aRe=20, nod=-8), 4.45), (4.0, ps(KNEEL, pitch=-6, aLf=88, aRf=88, aLab=30, aRab=30, aLe=16, aRe=16, nod=-10), 4.45)])
def dive(t, x=0.0, z=0.0, yaw=0.0): return put(pose_at(run_p(t, 1.5), 6.2 * t), x, z, yaw) if t < 0 else DIVE(t, x, z, yaw)
# ---- getting up, from wherever he ended
def getup(start, t, d=1.25, end=STAND):
    k = getattr(getup, "c", None) or {}; getup.c = k; key = (id(start), d, id(end))
    if key not in k: k[key] = Clip([(0, start, 0), (0.36 * d, ps(SIT, py=0.13, pitch=8), 0.0), (0.64 * d, CROUCH, 0.35), (d, end, 0.45), (d + 3, end, 0.45)])
    return k[key](max(0.0, t))
# ---- going down hurt (the study): a stumble, then one of five ways to lie there
HURT = [ps(LIE, py=0.13, pitch=-80, Lf=134, Lk=112, aLf=58, aRf=58, aLab=6, aRab=6, aLe=20, aRe=20, nod=16), ps(SIDE, py=0.19, Lf=78, Lk=92, Rf=88, Rk=96, aLf=66, aRf=62), ps(FRONT, py=0.135, aLf=165, aRf=95, aLab=30, aRab=60, aLe=10, aRe=20, nod=-8),
        ps(SIT, py=0.13, pitch=14, Lf=96, Lk=16, Rf=124, Rk=96, aLf=62, aRf=62, aLe=8, aRe=8, aLab=6, aRab=6, nod=22), ps(LIE, py=0.13, Lf=88, Rf=88, Lk=4, Rk=6, aLf=120, aRf=20, aLe=60)]
_HC = {}
def hurt(i, t, x=0.0, z=0.0, yaw=0.0, v=3.6):
    """He runs, trips (t = 0) and ends in HURT[i]; he rocks a little."""
    if i not in _HC:
        e = HURT[i]; fr = i in (1, 2); mid = ps(FRONT, py=0.55, pitch=48, Lf=-20, Rf=-50, Lk=60, Rk=40, aLf=70, aRf=64) if fr else ps(DROP, py=0.45, pitch=-24, roll=6)
        _HC[i] = Clip([(0.0, run_p(0.0), 0), (0.26, mid, 0.75), (0.55, ps(e), 1.35), (0.9, ps(e), 1.5), (6.0, ps(e), 1.5)])
    if t < 0: return put(pose_at(run_p(t, 1.4, 0.8), v * t), x, z, yaw)
    p, dx, dz = _HC[i].raw(t); r = 5 * math.sin(t * 4.0 + i) * ease((t - 0.8) / 0.4); p["roll"] += r if i in (0, 4) else 0; p["pitch"] += r * 0.6 if i == 3 else 0; return put(pose_at(p, dx, dz), x, z, yaw)
# ---- the keeper on his line (faces the pitch). td = he goes, side +1 = towards +z
def keeper(t, td, zt, z0=0.0, reach=1.0, x=-0.45):
    s = 1 if zt >= z0 else -1; u = t - td; hop = 0.05 * abs(math.sin(t * 7)) if u < 0 else 0
    a = KDIVE if s > 0 else mirror(KDIVE); b = KLAND if s > 0 else mirror(KLAND)
    if u <= 0: p = dict(KEEP); p["py"] += hop; z = z0
    elif u < 0.34: k = ease(u / 0.34); p = mix(KEEP, a, k); z = z0 + (zt - z0) * 0.72 * reach * k
    else: k = min(1, (u - 0.34) / 0.30); p = mix(a, b, k * k); z = z0 + (zt - z0) * reach * (0.72 + 0.28 * ease(k))
    return pose_at(p, x, z, 180)
def walk(t, x=0.0, z=0.0, yaw=0.0, v=1.5): return put(pose_at(mix(STAND, run_p(t, 0.85), 0.42), v * t), x, z, yaw)

# ================================================================== the check
def overlaps(J, tol=0.035):
    """Limbs of one man that go into each other by more than tol (metres), and anything under the grass."""
    S = dict(torso=("pelvis", "chest", 0.13), head=("head", "head", 0.10)); bad = []
    for s in "LR": S.update({"fore" + s: ("elb" + s, "hand" + s, 0.038), "thigh" + s: ("hip" + s, "knee" + s, 0.075), "shin" + s: ("knee" + s, "ank" + s, 0.055)})
    def cl(a, b):
        p = [J[S[a][0]] + (J[S[a][1]] - J[S[a][0]]) * k for k in np.linspace(0, 1, 9)]; q = [J[S[b][0]] + (J[S[b][1]] - J[S[b][0]]) * k for k in np.linspace(0, 1, 9)]
        return min(np.linalg.norm(u - v) for u in p for v in q)
    pairs = [("fore" + s, o) for s in "LR" for o in ("torso", "head", "thighL", "thighR", "shinL", "shinR")] + [("foreL", "foreR"), ("shinL", "shinR"), ("shinL", "thighR"), ("shinR", "thighL"), ("shinL", "torso"), ("shinR", "torso")]
    for a, b in pairs:
        g = cl(a, b) - S[a][2] - S[b][2]
        if g < -tol: bad.append((a, b, round(-g, 3)))
    for n, r in R_.items():
        if J[n][1] < r - 0.03: bad.append((n, "grass", round(r - J[n][1], 3)))
    return bad
ALL = dict(shotfall=(shotfall, 0, 3.4), shotup=(shotup, 0, 4), stretch=(stretch, -0.4, 2.4), safe=(SAFESTEP, 0, 3), tackle=(tackle, -0.4, 2.5), intercept=(intercept, -0.4, 2.2), skid=(skid, -0.4, 2.4), poke=(poke, -0.4, 2.4), overhead=(overhead, 0, 4),
           penslip=(penslip, 0, 4), dive=(dive, -0.4, 4), getup=(lambda t: getup(LIE, t), 0, 1.6), keeper=(lambda t: keeper(t, 0.3, 2.6), 0, 1.4), **{f"hurt{i}": ((lambda t, i=i: hurt(i, t)), -0.4, 2.5) for i in range(5)})
if __name__ == "__main__":
    for n, (f, a, b) in ALL.items():
        worst = {}
        for t in np.arange(a, b, 1 / 30):
            for x, y, g in overlaps(f(t)): worst[(x, y)] = max(worst.get((x, y), (0, 0)), (g, round(float(t), 2)))
        print(f"{n:10s}", "ok" if not worst else worst)
