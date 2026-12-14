"""v58: the Mbappé chop on Konsa, fully 3D, "crazy edit" YouTube Short (9:16, 1080x1920, 30 fps, ~24 s).

Promotes the long video v56 "The Mbappe Chop" (long-form 009); the Short's related-video link points to it.
Silent viral short: captions + sounds of things on screen only (RUL-KIB-010), our own 3D (clean models, no bloom),
ILLUSTRATION on every 3D frame. Copies the v56 long v4 method, not its picture:
  - the move is v56's chop3d.konsa() (Harry's v2/v3 notes: right edge of the box, the real chop mechanics, Konsa #15,
    the real kits of the night: Real Madrid's dark green third kit, Arsenal red with white sleeves; plain, no badges);
  - the look is v56's cold-open "film look" (Harry on the mb-ref4 Konsa fan edit, 14 Dec: "like this angle, this pace,
    everything is so cool"): pitch-level long lens, stands soft behind, dark grade, the finish from behind the net;
  - the slow-mo is v56's cine_cam (push in on the foot behind the standing leg, orbit round, ramp out).
Ported here (not imported) because v56's build.py needs its voice timings to load. 9:16 framing: FOCK scales v56 lenses.

    python3 build.py --list                 # the edit: every segment with start / end
    python3 build.py --still 0 3.1 8.2      # full-size stills -> scratchpad/v58/still_*.jpg
    python3 build.py --sheet                # contact sheets: 1 frame a second, and 4 a second
    python3 build.py --picture [--procs 4]  # -> .recordings/v58-mbappe-chop-3d/picture.mp4 (silent)
    python3 build.py --sound                # -> .recordings/.../sound_raw.wav (every sound cued from the picture code)
    python3 build.py --mux                  # -> .recordings/.../v58-mbappe-chop-3d.mp4 (AAC, loudnorm -15 LUFS)
    python3 build.py --cover                # -> .recordings/.../cover.jpg
    python3 build.py --all                  # all of the above
Frames never touch the disk: they pipe straight into ffmpeg."""
import math, os, subprocess, sys, json
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
V56 = os.path.join(HERE, "../v56-mbappe-chop/long"); V32 = os.path.join(HERE, "../v32-raphinha-explainer/long")
sys.path.insert(0, V56); sys.path.insert(0, V32); sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics")
import men3d
from men3d import skeleton7, mix7, PX, mirror as mirror_pose
from fig3d_snap import Cam, pitch, goal, clip_poly, ball as draw_ball, pose
from poses_snap import K_SET, K_DIVE_L
import chop3d
import kit32 as KT
from kit2 import brand_big

W, H, FPS = 1080, 1920, 30
SAFE = (64, 270, 940, 1420)                       # FACT-KIB-019: readable things stay in here
REC = "/home/user/Tierlist/.recordings/v58-mbappe-chop-3d"
SCR = "/tmp/claude-0/s/650697823598/scratchpad/v58"
SFX = "/home/user/Tierlist/public/sfx/"           # our own game sounds (made for the game, manifest.json)
WHITE, DARK, RED, YEL, INK, GREEN = (255, 255, 255), (8, 12, 18), (226, 30, 48), (255, 214, 40), (12, 12, 14), (52, 208, 88)
ARGS = sys.argv[1:]
def arg(n, d=None): return ARGS[ARGS.index(n) + 1] if n in ARGS and ARGS.index(n) + 1 < len(ARGS) else d
def sstep(a, b, x): x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x)
def eout(x): x = min(1, max(0, x)); return 1 - (1 - x) ** 3
def lerp(a, b, k): return a + (b - a) * k

# ================================================================== the move and the kits (v56 v4, unchanged)
SIM = chop3d.konsa()                               # Arsenal 2-4 Real Madrid, 9 Dec 2026, 19': right edge of the box, near post past Raya
T_SHOT, T_TGT, T_FLY, _ = SIM.shot
T_ARRIVE = T_SHOT + T_FLY
_F = dict(look="mbappe")
MBG = dict(_F, shirt=(20, 58, 44), shorts=(20, 58, 44), socks=(20, 58, 44), skin=(120, 80, 58), hair=(24, 18, 14), boots=(255, 120, 40))   # Real third kit
KON = dict(_F, shirt=(204, 22, 40), sleeve=(246, 246, 248), shorts=(246, 246, 248), socks=(204, 22, 40), skin=(92, 62, 46), hair=(20, 16, 12), boots=(20, 20, 20))   # Arsenal home
GK1 = dict(shirt=(40, 170, 150), shorts=(30, 34, 44), socks=(40, 170, 150), skin=(214, 172, 140), hair=(40, 30, 20), boots=(20, 20, 20))
men3d.SHIRT_TXT.update({"mbg": ((236, 236, 226), "10"), "konsa": ((255, 255, 255), "15")})

# ================================================================== v56's cleaner men (draw_clean), ported
_BALLS = []
def draw_clean(im, cam, men, outline_=True, text=True):
    d = ImageDraw.Draw(im, "RGBA"); items = []
    for J, kt, name in men:
        pc = J["pelvis"]; s0 = cam.p([pc[0], 0, pc[2]]); rx_ = cam.foc * 0.45 / s0[2]
        d.ellipse([s0[0] - rx_ * 1.15, s0[1] - rx_ * 0.33, s0[0] + rx_ * 1.15, s0[1] + rx_ * 0.33], fill=(0, 0, 0, 40))
        d.ellipse([s0[0] - rx_ * 0.8, s0[1] - rx_ * 0.22, s0[0] + rx_ * 0.8, s0[1] + rx_ * 0.22], fill=(0, 0, 0, 70))
    for B in _BALLS: items.append((cam.p(B[0])[2], "ball", B))
    for J, kt, name in men:
        tz = tzt = 1e9
        for a, b, part, w in men3d.SEGS:
            col = kt.get("sleeve", kt["shirt"]) if (part == "shirt" and a[:3] == "sho" and b[:3] == "elb") else kt[part]
            pa, pb = cam.p(J[a]), cam.p(J[b]); zz = (pa[2] + pb[2]) / 2; items.append((zz, "seg", pa, pb, col, w))
            if part == "shirt" and a in ("pelvis", "chest"): tz = min(tz, zz)
            tzt = min(tzt, zz)
        items.append((min(cam.p(J["head"])[2] - 0.05, tzt - 0.02), "head", cam.p(J["head"]), kt, J))
        if text and name in men3d.SHIRT_TXT: items.append((tz - 0.012, "txt", J, name))
    items.sort(key=lambda t: -t[0]); d = ImageDraw.Draw(im)
    for it in items:
        if it[1] == "seg":
            _, _, pa, pb, col, w = it; z = (pa[2] + pb[2]) / 2; px = max(2, cam.foc * w / z)
            if outline_: d.line([pa[:2], pb[:2]], fill=(14, 17, 22), width=int(px + 4))
            d.line([pa[:2], pb[:2]], fill=col, width=int(px))
            for q in (pa, pb):
                r = px / 2; d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=col)
            if px > 7:
                o = px * 0.22; hl = men3d.shade(col, 1.22) if sum(col) < 600 else men3d.shade(col, 1.04)
                d.line([(pa[0] - o * 0.3, pa[1] - o), (pb[0] - o * 0.3, pb[1] - o)], fill=hl, width=max(2, int(px * 0.28)))
        elif it[1] == "txt":
            men3d.shirt_text(im, cam, it[2], it[3]); d = ImageDraw.Draw(im)
        elif it[1] == "ball":
            draw_ball(im, cam, it[2][0], it[2][1]); d = ImageDraw.Draw(im)
        else:
            _, _, ph, kt, J = it; r = cam.foc * (0.15 if kt.get("look") else 0.13) / ph[2]
            d.ellipse([ph[0] - r - 2, ph[1] - r - 2, ph[0] + r + 2, ph[1] + r + 2], fill=(14, 17, 22))
            if kt.get("look"): men3d.draw_head(im, cam, J, ph, r, kt); d = ImageDraw.Draw(im)
            else:
                d.ellipse([ph[0] - r, ph[1] - r, ph[0] + r, ph[1] + r], fill=kt["skin"])
                d.chord([ph[0] - r, ph[1] - r, ph[0] + r, ph[1] + r], 180, 360, fill=kt["hair"])

# ================================================================== v56's keeper (dives, lands, lies, pushes up), ported
K_LANDED = dict(K_DIVE_L, air=0.0, roll=94, Rab=10, Rk=18, aLab=165, aRab=140)
K_UP = dict(K_DIVE_L, air=0.0, roll=70, pitch=-8, Rab=4, Rk=60, Lk=50, aLf=10, aLab=40, aLe=-10, aRf=40, aRab=100, aRe=-40)
K_LIE = dict(K_DIVE_L, air=0.0, roll=98, Rab=6, Rk=30, Lk=20, aLf=40, aLab=120, aRf=30, aRab=95, aRe=-30)
def keeper(tau):
    tg = SIM.W3([T_TGT[0] - SIM.x0, T_TGT[1], T_TGT[2] - SIM.z0]); kz0 = float(np.clip(tg[2] * 0.35, -1.6, 1.6))
    side = 1 if tg[2] > kz0 else -1; t0 = T_SHOT
    u = sstep(t0 + 0.05, t0 + 0.48, tau); g = sstep(t0 + 0.40, t0 + 0.56, tau); r = sstep(t0 + 0.56, t0 + 0.82, tau); w = sstep(t0 + 0.82, t0 + 1.15, tau)
    p = mix7(mix7(mix7(mix7(K_SET, K_DIVE_L, u), K_LANDED, g), K_LIE, r), K_UP, w)
    if side < 0: p = mirror_pose(p)
    return skeleton7(p, (-0.7 - 0.25 * g, kz0 + side * (1.2 * u + 0.15 * g + 0.05 * r)), yaw=180)
NET_X = 2.2
def ball_at(tau):
    """v56 net_ball: over the line the ball carries into the back netting, pushes it out, drops and rolls back."""
    if tau <= T_ARRIVE: return SIM.ball(tau), 0.0
    v = tau - T_ARRIVE; tgv = np.array(T_TGT, float)
    if v < 0.16: q = eout(v / 0.16); return np.array([tgv[0] + (NET_X - 0.15) * q, tgv[1] + 0.12 * q, tgv[2] + 0.25 * q]), 0.0
    w = v - 0.16; push = math.exp(-w * 7.0) * math.cos(w * 18.0)
    y = max(0.11, tgv[1] + 0.12 - 4.9 * w * w); x = NET_X - 0.15 + 0.18 * max(0.0, push) - 1.1 * sstep(0.12, 0.9, w)
    return np.array([x, y, tgv[2] + 0.25]), max(0.0, push) * (1 if w < 0.6 else 0)
def ball_trail(tau, n=8, dt=0.03): return [ball_at(tau - i * dt)[0] for i in range(n, -1, -1)]
def cast(tau, gk=False, att=True):
    m = [(SIM.dfd(tau), KON, "konsa")]
    if att: m.insert(0, (SIM.att(tau), MBG, "mbg"))
    if gk: m.append((keeper(tau), GK1, "gk"))
    return m

# ================================================================== v56's film look (stands, crowd, boards, depth of field, grade), ported to 9:16
def cam9(eye, look, foc=1250, cy=960):
    c = Cam(list(eye), list(look), fov=2 * math.degrees(math.atan((W / 2) / foc)), W=W, H=H, cy=cy); c.dist = float(np.linalg.norm(np.array(eye) - np.array(look))); return c
_RNG = np.random.default_rng(56); _CROWD = []
for _side in (1, -1):
    xs = _RNG.uniform(-70, 40, 5200); hs = _RNG.uniform(0.0, 1.0, 5200)
    cols = _RNG.choice(np.array([[150, 40, 46], [210, 200, 196], [60, 54, 62], [120, 30, 40], [40, 44, 56], [190, 60, 60]]), 5200)
    _CROWD.append((np.stack([xs, 1.4 + hs * 11.0, _side * (40.0 + hs * 18.0)], 1), cols))
_ENDC = []                                         # and a stand behind the goal (the finish looks at it)
_xs = _RNG.uniform(9.5, 24, 3000); _zs = _RNG.uniform(-38, 38, 3000)
_ENDC.append((np.stack([_xs, 1.4 + (_xs - 9.5) / 14.5 * 11.0, _zs], 1), _RNG.choice(np.array([[150, 40, 46], [210, 200, 196], [60, 54, 62], [120, 30, 40], [40, 44, 56]]), 3000)))
def stands(im, cam):
    d = ImageDraw.Draw(im)
    for sd in (1, -1):
        st = clip_poly(cam, [[-90, 1.2, sd * 39.5], [50, 1.2, sd * 39.5], [50, 14.0, sd * 59.0], [-90, 14.0, sd * 59.0]])
        if len(st) > 2: d.polygon(st, fill=(26, 22, 30))
    for P, cols in _CROWD + _ENDC:
        dd = P - cam.e; z = dd @ cam.f; ok = z > 0.5; zz = np.maximum(z, 0.5)
        x = W / 2 + cam.foc * (dd @ cam.r) / zz; y = cam.cy - cam.foc * (dd @ cam.u) / zz; r = np.clip(cam.foc * 0.28 / zz, 1, 30)
        for i in np.flatnonzero(ok & (x > -40) & (x < W + 40) & (y > -40) & (y < H + 40)):
            d.ellipse([x[i] - r[i], y[i] - r[i] * 1.3, x[i] + r[i], y[i] + r[i] * 1.3], fill=tuple(int(c) for c in cols[i]))
    pal = [(200, 40, 52), (236, 236, 240), (30, 60, 140), (200, 40, 52), (250, 196, 40), (236, 236, 240)]
    for sd in (1, -1):
        for k, x0 in enumerate(range(-90, 50, 6)):
            q = clip_poly(cam, [[x0, 0, sd * 37.0], [x0 + 6, 0, sd * 37.0], [x0 + 6, 0.95, sd * 37.0], [x0, 0.95, sd * 37.0]])
            if len(q) > 2: d.polygon(q, fill=pal[k % len(pal)])
    for k, z0 in enumerate(range(-36, 36, 6)):    # boards behind the goal
        q = clip_poly(cam, [[7.5, 0, z0], [7.5, 0, z0 + 6], [7.5, 0.95, z0 + 6], [7.5, 0.95, z0]])
        if len(q) > 2: d.polygon(q, fill=pal[(k + 2) % len(pal)])
def lines_extra(im, cam):
    d = ImageDraw.Draw(im)
    def L(a, b, w=4):
        q = clip_poly(cam, [a, b, b])
        if len(q) >= 2: d.line(q[:2], fill=(236, 244, 236), width=w)
    L([0, 0, 34], [-60, 0, 34]); L([0, 0, -34], [-60, 0, -34])
SKY = ((8, 12, 26), (26, 36, 62))
def film(cam, tau, gk=False, att=True, dof=None, smear=0.0, trail=False, trails=None, ball=None):
    """v56 draw3d_film: the background alone, blurred for depth (streaked when the camera pans), the men sharp on top."""
    bg = Image.new("RGB", (W, H)); pitch(bg, cam, gx=0.0, sky=SKY, stand=(20, 24, 36)); lines_extra(bg, cam); stands(bg, cam); goal(bg, cam, gx=0.0)
    if dof is None: dof = float(np.clip(cam.foc / max(1.0, cam.dist) / 110.0, 0, 7))
    if smear > 1.5:
        k = int(min(60, smear)); bg = bg.resize((max(8, W // k), H), Image.BILINEAR).resize((W, H), Image.BILINEAR)
    if dof > 0.3: bg = bg.filter(ImageFilter.GaussianBlur(dof))
    if trails:
        d = ImageDraw.Draw(bg)
        for pts, col, w in trails:
            q = [cam.p([p[0], 0.02, p[1]]) for p in pts]; q = [(a, b) for a, b, z in q if z > 0.3]
            if len(q) > 1: d.line(q, fill=(10, 14, 18), width=w + 6, joint="curve"); d.line(q, fill=col, width=w, joint="curve")
    b = ball_at(tau)[0] if ball is None else ball
    _BALLS[:] = [(b, ball_trail(tau) if trail else None)]
    try: draw_clean(bg, cam, cast(tau, gk, att))
    finally: _BALLS[:] = []
    return bg
_VIG = {}
def film_grade(a, k=1.0):
    """v56 film_grade on a float array: dark, contrasty, a little desaturated, warm reds, soft vignette."""
    a = a / 255.0; g = a.mean(2, keepdims=True); a = g + (a - g) * (1 - 0.16 * k)
    a = np.clip((a - 0.06 * k) / (1 - 0.06 * k), 0, 1); a = a + (a - 0.5) * 0.22 * k * (1 - np.abs(a - 0.5) * 1.2)
    red = np.clip(a[..., 0] - (a[..., 1] + a[..., 2]) / 2, 0, 1); a[..., 0] += red * 0.10 * k; a[..., 1] -= red * 0.03 * k; a[..., 2] *= 1 - 0.04 * k
    if k not in _VIG:
        yy, xx = np.ogrid[:H, :W]; _VIG[k] = np.clip(1 - 0.38 * k * (((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H / 2) / (H * 0.62)) ** 2), 0.55, 1)[..., None]
    return np.clip(a * _VIG[k], 0, 1) * 255
def contact_ring(im, cam, tau):
    for t0, big in ((chop3d.T_CONTACT, 1.0), (chop3d.T_PUSH, 0.55)):
        q = (tau - t0) / 0.03
        if 0 <= q < 1:
            b = cam.p(SIM.ball(min(tau, chop3d.T_RELEASE))); r0 = cam.foc * 0.11 / b[2]; r = r0 * (1.2 + 0.75 * eout(q) * big); d = ImageDraw.Draw(im, "RGBA")
            d.ellipse([b[0] - r, b[1] - r, b[0] + r, b[1] + r], outline=(255, 255, 255, int(220 * (1 - q))), width=max(3, int(r0 * 0.22 * (1 - q)) + 2))
def net_mesh(im, cam, bulge):
    """v56 open_net's soft netting across the lens, pushed out round the ball."""
    tg = np.array(T_TGT, float); hit = np.array([NET_X, tg[1] + 0.12, tg[2] + 0.25])
    def P(y, z):
        r2 = (y - hit[1]) ** 2 + (z - hit[2]) ** 2; return cam.p([NET_X + 0.45 * bulge * math.exp(-r2 / 0.35), y, z])
    N = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(N)
    ys, zs = np.arange(0.0, 2.21, 0.11), np.arange(-3.66, 3.67, 0.11)
    for zz in zs:
        pts = [P(yy, zz) for yy in ys]
        if min(p_[2] for p_ in pts) > 0.1: d.line([p_[:2] for p_ in pts], fill=(225, 230, 236, 140), width=max(2, int(cam.foc * 0.01 / pts[0][2])))
    for yy in ys:
        pts = [P(yy, zz) for zz in zs]
        if min(p_[2] for p_ in pts) > 0.1: d.line([p_[:2] for p_ in pts], fill=(225, 230, 236, 140), width=max(2, int(cam.foc * 0.01 / pts[len(pts) // 2][2])))
    for zs_ in (-3.66, 3.66):
        for xx in np.arange(0.0, NET_X + 0.01, 0.11):
            p0, p1 = cam.p([xx, 0.0, zs_]), cam.p([xx, 2.2, zs_])
            if p0[2] > 0.1 and p1[2] > 0.1: d.line([p0[:2], p1[:2]], fill=(225, 230, 236, 110), width=max(1, int(cam.foc * 0.008 / p0[2])))
    im.alpha_composite(N.filter(ImageFilter.GaussianBlur(1.6)))

# ================================================================== v56's cinematic slow-mo (CINE_RATE + keys), ported
CINE_RATE = [(-0.30, 1.0), (-0.10, 0.25), (-0.015, 0.07), (0.06, 0.07), (0.13, 0.25), (0.42, 1.0)]
def _cine_table():
    tg = np.arange(-9.0, 3.0, 0.002); ks = [(-9.0, 1.0)] + CINE_RATE; r = np.full(len(tg), 1.0)
    for (a, ra), (b, rb) in zip(ks, ks[1:]):
        m = (tg >= a) & (tg < b); x = np.clip((tg[m] - a) / (b - a), 0, 1); r[m] = ra + (rb - ra) * x * x * (3 - 2 * x)
    r[tg >= ks[-1][0]] = ks[-1][1]; s = np.concatenate([[0], np.cumsum(0.002 / r[:-1])]); return s, tg, r
_S, _TG, _R = _cine_table()
TAU0 = -2.35                                       # the open starts mid-sprint, 2.35 s of match time before the touch
def open_tau(t): return float(np.interp(t + np.interp(TAU0, _TG, _S), _S, _TG))
def open_t(tau): return float(np.interp(tau, _TG, _S) - np.interp(TAU0, _TG, _S))
def open_rate(tau): return float(np.interp(tau, _TG, _R))
FOCK = 0.78                                        # 16:9 focal lengths (1920 wide) -> this 1080-wide portrait frame
# (tau, azimuth in the chop frame: 180 behind him, 90 his right, 270 his left (TV side); distance, height, focal, pivot, look height)
OPEN_KEYS = [(-2.4, 286, 15.0, 1.0, 8200, 0.0, 1.30), (-0.30, 278, 13.0, 1.0, 7600, 0.0, 1.05),
             (-0.06, 205, 3.4, 1.3, 1600, 1.0, 0.72), (0.015, 188, 2.5, 0.72, 1900, 1.0, 0.34),
             (0.075, 150, 2.65, 0.85, 1850, 1.0, 0.38), (0.30, 128, 9.0, 1.0, 3200, 0.3, 0.6), (0.50, 118, 13.0, 0.95, 3800, 0.0, 0.7)]
LEAD = -0.35
def open_cam(t):
    tau = open_tau(t); keys = OPEN_KEYS; kt = [open_t(k[0]) for k in keys]
    i = max([j for j in range(len(keys)) if t >= kt[j]] or [0]); j = min(i + 1, len(keys) - 1); q = 0.0 if i == j else sstep(kt[i], kt[j], t)
    A, r, h, foc, pw, ly = [keys[i][n] + (keys[j][n] - keys[i][n]) * q for n in (1, 2, 3, 4, 5, 6)]
    a, dd = SIM.att_l(tau), SIM.def_l(tau); tr = np.array([(a[0] + dd[0]) / 2 + LEAD, (a[1] + dd[1]) / 2])
    tc = (SIM._pin + SIM._bc) / 2 + np.array([-0.05, 0.0]); pv = tr + (tc - tr) * pw
    eye = SIM.W3([pv[0] + r * math.cos(math.radians(A)), h, pv[1] + r * math.sin(math.radians(A))]); look = SIM.W3([pv[0], ly, pv[1]])
    a_ = r * 0.0035; look = look + np.array([0.0, a_ * (math.sin(1.7 * t) + 0.5 * math.sin(3.1 * t + 1.0)), a_ * (math.sin(1.1 * t + 2.0) + 0.4 * math.sin(2.6 * t))])
    c = cam9(eye, look, foc=foc * FOCK, cy=1000); c.dist = r
    c.smear = (1 - pw) * 8.0 * open_rate(tau) * c.foc / max(r, 0.5) / FPS * 0.5
    return c, tau

# ================================================================== captions (kit32's Tifo boxes and stamps, fitted to 9:16)
def fit(t, size, maxw=SAFE[2] - SAFE[0] - 90):
    d = ImageDraw.Draw(Image.new("L", (1, 1)))
    while size > 20 and d.textlength(t, font=PX(size)) > maxw: size -= 2
    return size
def tifo(im, t, cy, size=70, bg=WHITE, fg=INK, edge=RED, k=1.0, cx=W / 2):
    if k <= 0: return
    KT.tifo(im, t, cx, cy, size=fit(t, size), bg=bg, fg=fg, edge=edge, s=KT.pop(k) if k < 1 else 1.0)
def stamp(im, t, k, cy, size=76, bg=RED, fg=WHITE, cx=W / 2, rot=0):
    if k <= 0: return
    KT.stamp(im, t, k, cx, cy, size=fit(t, size), bg=bg, fg=fg, rot=rot)
def chip(im, t, x, y, size=30, bg=(14, 17, 22), fg=WHITE, anchor="l"):
    d = ImageDraw.Draw(im); f = PX(size); w = d.textlength(t, font=f); x = x - w - 36 if anchor == "r" else (x - w / 2 - 18 if anchor == "c" else x)
    d.rounded_rectangle([x, y, x + w + 36, y + size * 1.5], radius=12, fill=bg); d.text((x + 18, y + size * 0.16), t, font=f, fill=fg)
def illus(im): chip(im, "ILLUSTRATION", SAFE[2], SAFE[1] + 6, size=22, anchor="r")
TAG_TOP = [SAFE[1] + 60]                           # name chips stay below the captions
def name_tag(im, cam, J, t, bg, fg=INK): name_tags(im, cam, [(J, t, bg, fg)])
def name_tags(im, cam, tags):
    """Name chips over heads; a chip that would overlap the one before moves up above it (never on top of it)."""
    placed = []; d = ImageDraw.Draw(im)
    for J, t, bg, fg in tags:
        h = cam.p(J["head"])
        if h[2] < 0.5: continue
        w = d.textlength(t, font=PX(28)) + 36; y = h[1] - cam.foc * 0.30 / h[2] - 58; x = min(max(h[0], SAFE[0] + w / 2), SAFE[2] - w / 2)
        for (px_, py_, pw_) in placed:
            if abs(px_ - x) < (pw_ + w) / 2 + 8 and abs(py_ - y) < 50: y = py_ - 52
        if TAG_TOP[0] < y < SAFE[3] - 60: chip(im, t, x, y, size=28, bg=bg, fg=fg, anchor="c"); placed.append((x, y, w))
def speed_tag(im, rate, replay=False):
    if replay: chip(im, "REPLAY", SAFE[0], SAFE[1] + 6, size=30, bg=RED); return
    slow = rate < 0.9; chip(im, f"{max(0.1, rate):.1f}x", SAFE[0], SAFE[1] + 6, size=30, bg=YEL if slow else (14, 17, 22), fg=INK if slow else WHITE)

# ================================================================== post: shake, flash, punch, letterbox
def post(a, shake=0.0, flash=0.0, punch=1.0, seed=0.0, bars=0.0, grade=1.0):
    if grade > 0: a = film_grade(a, grade)
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    if punch > 1.001 or shake > 0.5:
        s = punch * (1.0 + (0.035 if shake > 0.5 else 0)); w, h = int(W * s), int(H * s); Z = im.resize((w, h), Image.BILINEAR)
        dx = shake * (math.sin(seed * 91.0) + 0.5 * math.sin(seed * 213.0)); dy = shake * math.cos(seed * 77.0)
        x0 = int(max(0, min(w - W, (w - W) / 2 - dx))); y0 = int(max(0, min(h - H, (h - H) / 2 - dy))); im = Z.crop((x0, y0, x0 + W, y0 + H))
    if flash > 0.01:
        a2 = np.asarray(im, np.float32); im = Image.fromarray((a2 + (255 - a2) * min(1, flash)).astype(np.uint8))
    if bars > 0.01:
        d = ImageDraw.Draw(im); bh = int(150 * eout(bars)); d.rectangle([0, 0, W, bh], fill=(6, 8, 12)); d.rectangle([0, H - bh, W, H], fill=(6, 8, 12))
    return im.convert("RGBA")

# ================================================================== the edit
class Ramp:
    """tau(u) = tau0 + integral of rate; keys = [(u, rate)], rate linear between keys."""
    def __init__(s, tau0, keys, span):
        s.tg = np.arange(0, span + 1e-6, 1 / 600.0); kt, kr = zip(*keys)
        s.r = np.interp(s.tg, kt, kr); s.tau = tau0 + np.concatenate([[0], np.cumsum((s.r[1:] + s.r[:-1]) / 2 * np.diff(s.tg))])
    def __call__(s, u): return float(np.interp(u, s.tg, s.tau))
    def rate(s, u): return float(np.interp(u, s.tg, s.r))
    def inv(s, tau):
        i = np.nonzero(s.tau >= tau)[0]; return float(s.tg[i[0]]) if len(i) and s.tau[0] <= tau else None
SEG = []
def seg(name, start, end):
    def deco(cls): cls.name, cls.start, cls.end = name, start, end; SEG.append(cls()); return cls
    return deco

T_OPEN_END = round(open_t(0.42) * FPS) / FPS                   # the open is one take: sprint, ramp, slow-mo orbit, back to speed
@seg("A+B the open: sprint at real speed, ramp to 0.07x, orbit round the standing foot, back to speed", 0.0, T_OPEN_END)
class Open:
    def tau(s, u): return open_tau(u)
    def rate(s, u): return open_rate(open_tau(u))
    def frame(s, u):
        cam, tau = open_cam(u); im = film(cam, tau, trail=chop3d.T_RELEASE < tau < 0.9, smear=cam.smear); contact_ring(im, cam, tau); return im
    def nsub(s, u): return 1
    def fx(s, u):
        tau = open_tau(u); k = float(np.clip((1 - open_rate(tau)) / 0.93, 0, 1)); return dict(bars=k)
    def over(s, im, u):
        cam, tau = open_cam(u); speed_tag(im, open_rate(tau)); illus(im)
        if tau < -0.35:
            TAG_TOP[0] = 620
            name_tags(im, cam, [(SIM.att(tau), "MBAPPÉ", (20, 58, 44), WHITE), (SIM.dfd(tau), "KONSA", RED, WHITE)])
        tifo(im, "HE KEPT UP.", 400, size=96, k=1.0) if tau < -0.12 else None
        if 0.75 < u and tau < -0.12: tifo(im, "THAT WAS THE PROBLEM.", 530, size=66, bg=YEL, k=(u - 0.75) * 2.5)
        if 1.3 < u and tau < -0.12: chip(im, "ARSENAL 2-4 REAL MADRID · 19'", W / 2, SAFE[3] - 70, size=28, anchor="c")
        if chop3d.T_CONTACT - 0.004 < tau: stamp(im, "THE CHOP", (tau - chop3d.T_CONTACT) * 6 + 0.05, 1290, size=96, bg=RED, rot=-3)
        if 0.07 < tau: tifo(im, "BEHIND HIS OWN LEG", 1392, size=46, bg=YEL, k=(tau - 0.07) * 6)

T_C0 = T_OPEN_END; T_C1 = T_C0 + 3.2
@seg("C Konsa: snap zoom on his feet as they go, he lands: flash + shake", T_C0, T_C1)
class Fall:
    def __init__(s): s.R = Ramp(0.36, [(0, 0.30), (2.55, 0.30), (2.75, 0.12), (3.2, 0.12)], 3.2)
    def tau(s, u): return s.R(u)
    def rate(s, u): return s.R.rate(u)
    def zoom_k(s, u): return sstep(0.25, 0.37, u) * (1 - sstep(1.45, 1.60, u))
    def cam(s, u):
        tau = s.R(u); dp = SIM.def_xz(tau); z = s.zoom_k(u); fall = sstep(1.45, 2.2, u)
        eye_w = [dp[0] - 2.0, 1.1, dp[1] + 6.8]; look_w = [dp[0] - 0.4, 0.7, dp[1] + 0.3]            # the far side: Mbappé runs away from the lens
        eye_t = [dp[0] - 0.9, 0.32, dp[1] + 3.6]; look_t = [dp[0] + 0.3, 0.12, dp[1]]                 # down at his boots
        eye = [lerp(eye_w[i], eye_t[i], z) for i in range(3)]; look = [lerp(look_w[i], look_t[i], z) for i in range(3)]
        eye[1] = lerp(eye[1], 1.0, fall); look[1] = lerp(look[1], 0.45, fall)
        c = cam9(eye, look, foc=lerp(lerp(1700, 1950, fall), 1900, z), cy=lerp(1050, 1060, z)); return c
    def frame(s, u):
        tau = s.R(u); c = s.cam(u); return film(c, tau, dof=2.2)
    def nsub(s, u): return 3 if (0.22 < u < 0.40 or 1.42 < u < 1.62) else 1        # motion blur only on the two snaps
    def t_land(s): return s.R.inv(chop3d.T_LAND)
    def fx(s, u):
        k = u - s.t_land()
        if k < 0: return dict(punch=1.0 + 0.04 * sstep(0.25, 0.37, u) * (1 - sstep(0.37, 0.6, u)))
        return dict(flash=0.8 * math.exp(-k / 0.07), shake=28 * math.exp(-k / 0.22), punch=1.0 + 0.06 * math.exp(-k / 0.25), seed=u)
    def over(s, im, u):
        speed_tag(im, s.R.rate(u)); illus(im)
        if 0.36 < u < min(1.5, s.t_land()): tifo(im, "KONSA'S FEET:", 470, size=72, k=(u - 0.36) * 3)
        if 0.95 < u < min(1.5, s.t_land()): stamp(im, "GONE", (u - 0.95) * 3, 620, size=130, bg=RED, rot=4)
        k = u - s.t_land()
        if k > 0: stamp(im, "ON THE GRASS", k * 3, 500, size=100, bg=RED, rot=-4)

T_D0 = T_C1; T_D1 = T_D0 + 3.0
@seg("D the finish from behind the net: near post past Raya, 3-1", T_D0, T_D1)
class Finish:
    def __init__(s): s.R = Ramp(0.62, [(0, 1.0), (0.22, 1.0), (0.32, 0.35), (0.62, 0.35), (0.72, 0.6), (3.0, 0.45)], 3.0); s.u_cut = s.R.inv(T_SHOT + 0.05)
    def tau(s, u): return s.R(u)
    def rate(s, u): return s.R.rate(u)
    def cam(s, u):
        tau = s.R(u)
        if u < s.u_cut:                                    # over his shoulder: the "10", the goal and Raya behind, long lens
            tg = np.array([T_TGT[0], T_TGT[2]]); a = SIM.att_xz(min(tau, T_SHOT)); d = tg - a; d = d / np.linalg.norm(d); n = np.array([-d[1], d[0]])
            e = a - d * 4.2 + n * 1.1; c = cam9([e[0], 1.45, e[1]], [tg[0] - 2.0, 0.9, tg[1] + 0.5], foc=2300 + 300 * u, cy=1060); c.dist = 4.4; return c
        m = eout(min(1.0, (u - s.u_cut) / 2.2))          # behind the net (mb-ref4): the ball comes at the lens, under the dive
        c = cam9([3.4 + 0.25 * m, 0.95, 2.2 + 0.2 * m], [-6.0, 0.5, 5.0], foc=1250 + 200 * m, cy=1000); c.dist = 6.0; return c
    def frame(s, u):
        tau = s.R(u); c = s.cam(u); b, bulge = ball_at(tau)
        if u < s.u_cut: return film(c, tau, gk=True, dof=2.0)
        im = film(c, tau, gk=True, dof=1.6, ball=b).convert("RGBA"); net_mesh(im, c, bulge); return im.convert("RGB")
    def nsub(s, u): return 1
    def t_net(s): return s.R.inv(T_ARRIVE + 0.16)
    def fx(s, u):
        k = u - s.t_net()
        if k < 0: return {}
        return dict(shake=12 * math.exp(-k / 0.2), punch=1.0 + 0.05 * math.exp(-k / 0.3), seed=u)
    def over(s, im, u):
        tau = s.R(u); speed_tag(im, s.R.rate(u)); illus(im)
        TAG_TOP[0] = SAFE[1] + 60
        if u < s.u_cut: name_tag(im, s.cam(u), keeper(tau), "RAYA", (40, 170, 150), WHITE)
        k = u - s.t_net()
        if k > 0:
            stamp(im, "3-1", k * 2.5, 560, size=210, bg=RED, rot=-3)
            if k > 0.4: tifo(im, "LOW, NEAR POST", 790, size=60, k=(k - 0.4) * 3)

T_E0 = T_D1; T_E1 = T_E0 + 4.3
@seg("E replay, a second angle from above: the paths", T_E0, T_E1)
class Replay:
    def __init__(s): s.R = Ramp(-1.3, [(0, 1.0), (1.0, 1.0), (1.25, 0.25), (2.95, 0.25), (3.25, 1.0), (4.3, 1.0)], 4.3)
    def tau(s, u): return s.R(u)
    def rate(s, u): return s.R.rate(u)
    def cam(s, u):
        k = sstep(0, 4.3, u); x, z = SIM.x0, SIM.z0; c = np.array([lerp(x - 4.0, x + 1.5, k), lerp(z, z - 1.4, k)])
        return cam9([c[0] - 8.0, 8.0, c[1] + 3.0], [c[0] + 1.8, 0.0, c[1] - 0.8], foc=1300, cy=980)
    def frame(s, u):
        tau = s.R(u); ts = np.linspace(-1.3, max(-1.29, min(tau, 0.95)), 70); td = np.linspace(-1.3, max(-1.29, tau), 70)
        tr = [([SIM.def_xz(x) for x in td], RED, 10), ([SIM.att_xz(x) for x in ts], (60, 190, 140), 10), ([SIM.ball(x)[[0, 2]] for x in ts], YEL, 6)]
        return film(s.cam(u), tau, dof=0.0, trails=tr)
    def nsub(s, u): return 1
    def fx(s, u): return dict(punch=1.0 + 0.05 * (1 - sstep(0, 0.2, u)))
    def over(s, im, u):
        tau = s.R(u); speed_tag(im, 0, replay=True); illus(im); c = s.cam(u); TAG_TOP[0] = 560
        if tau < 0.5: name_tags(im, c, [(SIM.att(tau), "MBAPPÉ", (20, 58, 44), WHITE), (SIM.dfd(tau), "KONSA", RED, WHITE)])
        if 0.2 < u < 1.9: tifo(im, "HE STAYED WITH HIM", 470, size=68, k=(u - 0.2) * 3)
        if u > 1.9: tifo(im, "SO HE COULDN'T STOP", 470, size=68, bg=YEL, k=(u - 1.9) * 3)

T_F0 = T_E1; T_F1 = T_F0 + 3.3
@seg("F payoff: Konsa on the grass, the comment question", T_F0, T_F1)
class Payoff:
    def cam(s, u):
        p = np.array(SIM.dfd(2.2)["pelvis"]); k = sstep(0, 3.3, u)
        return cam9([p[0] + lerp(1.4, 1.0, k), lerp(0.7, 0.55, k), p[2] - lerp(3.6, 2.8, k)], [p[0] - 0.1, 0.3, p[2]], foc=lerp(1500, 1750, k), cy=1060)
    def frame(s, u): return film(s.cam(u), 2.2, att=False, dof=3.0, ball=np.array([0.8, 0.11, 2.9]))
    def nsub(s, u): return 1
    def fx(s, u): return {}
    def over(s, im, u):
        illus(im)
        tifo(im, "KONSA:", 440, size=66, k=min(1, u * 3 + 0.34))
        tifo(im, "SUBBED OFF AT HALF-TIME", 560, size=60, bg=RED, fg=WHITE, edge=INK, k=(u - 0.35) * 3)
        if u > 1.55: stamp(im, "WHOSE MOVE IS IT REALLY?", (u - 1.55) * 3, 1300, size=58, bg=YEL, fg=INK)

T_G0 = T_F1; T_G1 = T_G0 + 3.6
@seg("G end card: full breakdown on YouTube", T_G0, T_G1)
class EndCard:
    _bg = None; logo = None
    def frame(s, u):
        if EndCard._bg is None:
            a = Image.fromarray(film_grade(np.asarray(SEG[-2].frame(3.3), np.float32)).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18))
            EndCard._bg = Image.blend(a, Image.new("RGB", (W, H), (10, 12, 22)), 0.6)
        return EndCard._bg
    def nsub(s, u): return 1
    def fx(s, u): return dict(punch=1.0 + 0.02 * u / 3.6, grade=0.0)
    def over(s, im, u):
        d = ImageDraw.Draw(im)
        KT.big_text(im, "THE MBAPPÉ", W / 2, 440, 110, fg=WHITE, name="e1")
        KT.big_text(im, "CHOP", W / 2, 650, 170, fg=YEL, name="e2")
        tifo(im, "FULL BREAKDOWN", 860, size=72, k=min(1, u * 3 + 0.34))
        tifo(im, "ON YOUTUBE", 975, size=72, bg=RED, fg=WHITE, edge=INK, k=(u - 0.15) * 3)
        if u > 0.5:
            k = min(1, (u - 0.5) * 3); bob = 10 * math.sin((u - 0.5) * 6)
            chip(im, "LINK BELOW", W / 2, 1085, size=40, bg=YEL, fg=INK, anchor="c")
            x, y = W / 2, 1175 + bob
            d.polygon([(x - 44, y), (x + 44, y), (x, y + 56 * k)], fill=YEL, outline=INK)
        if EndCard.logo is None:
            Lg = Image.new("RGBA", (W, 200), (0, 0, 0, 0)); brand_big(Lg, cx=W // 2, y=40, icon=104, size=58); EndCard.logo = Lg
        im.alpha_composite(EndCard.logo, (0, 1250))

def seg_at(t):
    for s in SEG:
        if s.start <= t < s.end: return s
    return SEG[-1]
TOTAL = SEG[-1].end
def frame_at(t):
    s = seg_at(t); u = t - s.start; n = s.nsub(u)
    if n <= 1: arr = np.asarray(s.frame(u), np.float32)
    else:
        acc = None
        for i in range(n):
            a = np.asarray(s.frame(max(0.0, u - (i / n) * 0.5 / FPS)), np.float32); acc = a if acc is None else acc + a
        arr = acc / n
    im = post(arr, **s.fx(u)); s.over(im, u)
    return im.convert("RGB")

# ================================================================== outputs
def render_range(args):
    i0, i1, out = args
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for i in range(i0, i1): p.stdin.write(frame_at(i / FPS).tobytes())
    p.stdin.close(); p.wait(); return out
def picture():
    n = int(round(TOTAL * FPS)); procs = int(arg("--procs", "4")); os.makedirs(REC + "/parts", exist_ok=True)
    cuts = np.linspace(0, n, procs * 3 + 1).astype(int)
    jobs = [(cuts[i], cuts[i + 1], f"{REC}/parts/p{i:02d}.mp4") for i in range(len(cuts) - 1)]
    with Pool(procs) as pool: outs = pool.map(render_range, jobs)
    lst = REC + "/parts/list.txt"; open(lst, "w").write("".join(f"file '{o}'\n" for o in outs))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", REC + "/picture.mp4"], check=True)
    print(REC + "/picture.mp4", n, "frames")
def stills(ts):
    for t in ts: p = f"{SCR}/still_{float(t):05.2f}.jpg"; frame_at(float(t)).save(p, quality=90); print(p)
def _sheet_job(t): return frame_at(float(t)).resize((270, 480), Image.LANCZOS)
def sheet(step=1.0, name="sheet.jpg", cols=6, w=270, t0=0.0, t1=None):
    ts = np.arange(t0, t1 or TOTAL, step); h = int(w * H / W); rows = int(math.ceil(len(ts) / cols))
    with Pool(4) as pool: ims = pool.map(_sheet_job, list(ts))
    S = Image.new("RGB", (cols * w, rows * (h + 24)), (30, 30, 30)); d = ImageDraw.Draw(S)
    for i, (t, im) in enumerate(zip(ts, ims)):
        x, y = (i % cols) * w, (i // cols) * (h + 24); S.paste(im.resize((w, h), Image.LANCZOS), (x, y + 24)); d.text((x + 6, y + 2), f"{t:.2f}s", font=PX(16), fill=WHITE)
    S.save(f"{SCR}/{name}", quality=88); print(f"{SCR}/{name}")

# ================================================================== sound: only what is on screen, cued from the picture's own contact frames
SR = 48000
def load(p):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()
def resample(x, rate):
    if abs(rate - 1) < 1e-3: return x
    n = int(len(x) / rate); return np.interp(np.arange(n) * rate, np.arange(len(x)), x).astype(np.float32)
def lowpass(x, fc):
    from scipy.signal import butter, sosfilt
    return sosfilt(butter(2, fc, fs=SR, output="sos"), x).astype(np.float32)
def step_sound(seed, heavy=1.0):
    """A boot on grass: a low thump and a little grit (made here, from noise)."""
    rng = np.random.default_rng(seed); n = int(0.09 * SR); t = np.arange(n) / SR
    thump = np.sin(2 * np.pi * (70 + 30 * heavy) * t) * np.exp(-t / 0.025)
    grit = lowpass(rng.normal(0, 1, n).astype(np.float32), 1800) * np.exp(-t / 0.018) * 0.6
    return ((thump * 0.8 + grit) * 0.5 * heavy).astype(np.float32)
def thud_sound():
    """A body landing on turf: a low drop and a grass brush."""
    rng = np.random.default_rng(3); n = int(0.6 * SR); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 52 * t) * np.exp(-t / 0.09) + 0.5 * np.sin(2 * np.pi * 88 * t) * np.exp(-t / 0.05)
    grass = lowpass(rng.normal(0, 1, n).astype(np.float32), 2500) * np.exp(-t / 0.16) * 0.5
    return ((body + grass) * 0.9).astype(np.float32)
def skid_sound(dur):
    """A boot sliding on wet grass."""
    rng = np.random.default_rng(9); n = int(dur * SR); t = np.arange(n) / SR
    return (lowpass(rng.normal(0, 1, n).astype(np.float32), 3200) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7 * 0.35).astype(np.float32)
def crowd_bed(N):
    """The stadium under everything: windowed grains of our own match-crowd sound at random offsets (no audible loop)."""
    src = load(SFX + "match-crowd.mp3"); rng = np.random.default_rng(11); g = int(1.0 * SR); hop = g // 2
    win = np.hanning(g).astype(np.float32); out = np.zeros(N + g, np.float32)
    for i in range(0, N, hop):
        o = rng.integers(0, len(src) - g); out[i:i + g] += src[o:o + g] * win
    return out[:N]
def sound():
    N = int(TOTAL * SR); mix = np.zeros(N + SR * 4, np.float32)
    def put(x, t, gain):
        i = int(t * SR)
        if 0 <= i < N: mix[i:i + len(x)] += x * gain
    tt = np.arange(N) / SR; rate = np.ones(N, np.float32); level = np.ones(N, np.float32)
    for s in SEG:
        m = (tt >= s.start) & (tt < s.end)
        if hasattr(s, "rate"):
            uu = tt[m][::480] - s.start; rr = np.array([s.rate(u) for u in uu]); rate[m] = np.interp(tt[m] - s.start, uu, rr)
        if isinstance(s, Replay): level[m] = 0.6
        if isinstance(s, Payoff): level[m] = 0.75
        if isinstance(s, EndCard): level[m] = np.clip(1 - (tt[m] - s.start) / 2.8, 0, 1) * 0.6
    # the crowd slows (and so drops in pitch) with the picture, and goes muffled in the deepest slow motion
    bed = crowd_bed(int(TOTAL * SR * 1.1) + SR)
    ar = np.maximum(0.45, rate) ** 0.8; pos = np.concatenate([[0], np.cumsum(ar[:-1])])
    b = np.interp(pos, np.arange(len(bed)), bed).astype(np.float32); k = np.clip((1 - ar) / 0.55, 0, 1)
    b = b * (1 - k) + lowpass(b, 800) * k * 1.5
    mix[:N] += b * level * 0.5
    kick_s, kick_h, net, cheer, groan = (load(SFX + f) for f in ("kick-soft.mp3", "kick-hard.mp3", "goal-net.mp3", "crowd-cheer-stadium.mp3", "crowd-groan.mp3"))
    def ev(s, tau, x, gain, minrate=0.35):
        """Sound x when segment s's match time passes tau, pitched down by the slow motion at that moment."""
        u = s.tg_inv(tau)
        if u is None: return
        r = max(minrate, min(1.0, s.rate(u))); put(resample(x, r), s.start + u, gain)
    for s in SEG:
        if not hasattr(s, "tau"): continue
        g = 0.6 if isinstance(s, Replay) else 1.0
        for tau in np.arange(-2.6, -0.22, 1 / (2 * 1.7)): ev(s, tau, step_sound(int(abs(tau) * 100) % 97), 0.28 * g)          # his strides
        for tau in np.arange(-2.6 + 0.08, 0.30, 1 / (2 * 1.7)): ev(s, tau, step_sound(int(abs(tau) * 100 + 7) % 97, 0.8), 0.22 * g)   # Konsa's
        ev(s, chop3d.T_PUSH, kick_s, 0.35 * g)                     # the push ahead
        ev(s, chop3d.T_PLANT, step_sound(5, 1.6), 0.55 * g)         # the standing foot lands past the ball
        ev(s, chop3d.T_CONTACT, kick_s, 1.0 * g)                    # the chop: the inside of the foot
        ev(s, chop3d.T_SKID - 0.05, skid_sound(0.3), 0.6 * g)       # Konsa's plant foot slides
        ev(s, chop3d.T_LAND, thud_sound(), 1.0 * g, minrate=0.5)    # Konsa hits the grass
        if not isinstance(s, Replay): ev(s, chop3d.T_LAND + 0.05, groan, 0.45, minrate=0.75)
        ev(s, T_SHOT, kick_h, 0.9 * g)                              # the finish
        ev(s, T_ARRIVE + 0.16, net, 0.9 * g, minrate=0.6)           # into the netting
        if isinstance(s, Finish): ev(s, T_ARRIVE + 0.2, cheer, 0.6, minrate=0.85)
    mix = mix[:N]; fo = int(0.5 * SR); mix[-fo:] *= np.linspace(1, 0, fo)
    import soundfile as sf
    sf.write(REC + "/sound_raw.wav", mix / max(1.0, float(np.abs(mix).max()) / 0.95), SR, subtype="FLOAT"); print(REC + "/sound_raw.wav")
def _tg_inv(self, tau):
    """First time u into this segment at which its match time reaches tau (None if it never does)."""
    us = np.arange(0, self.end - self.start, 1 / 600.0); ts = np.array([self.tau(u) for u in us])
    if ts[0] > tau or ts.max() < tau: return None
    return float(us[np.nonzero(ts >= tau)[0][0]])
for _s in SEG:
    if hasattr(_s, "tau"): _s.tg_inv = _tg_inv.__get__(_s)
def integ(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float([l for l in r.splitlines() if l.strip().startswith("I:")][-1].split()[1])
def loudnorm(src, dst, I=-15.0):
    gain = I - integ(src)
    for _ in range(4):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", f"volume={gain:.2f}dB,alimiter=limit=0.84:level=false",
                        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", dst], check=True)
        got = integ(dst)
        if abs(got - I) < 0.15: break
        gain += I - got
def mux():
    loudnorm(REC + "/sound_raw.wav", REC + "/sound.wav")
    out = REC + "/v58-mbappe-chop-3d.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", REC + "/picture.mp4", "-i", REC + "/sound.wav", "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], check=True)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", out, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    print(out); print("\n".join(l.strip() for l in r.splitlines() if l.strip().startswith(("I:", "Peak:"))))

# ================================================================== cover: a huge hook, a made 3D still (not a video frame), the mark
def cover():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - 540) / 900) ** 2 + ((yy - 1150) / 1100) ** 2).clip(0, 1)[..., None]
    bg = np.array((120, 16, 32), np.float32) * (1 - r) ** 1.4 + np.array((10, 10, 18), np.float32) * (1 - (1 - r) ** 1.4)
    im = Image.fromarray(bg.astype("uint8")).convert("RGBA")
    # the two men, drawn alone on a plain ground (real positions from the sim): Mbappé away with the ball, Konsa wrong-footed
    tau = 0.45; m = (SIM.att_xz(tau) + SIM.def_xz(tau)) / 2
    cam = cam9([m[0] + 2.5, 0.9, m[1] + 4.5], [m[0], 0.75, m[1]], foc=1400)
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); _BALLS[:] = [(SIM.ball(tau), None)]
    try: draw_clean(L, cam, [(SIM.att(tau), MBG, "mbg"), (SIM.dfd(tau), KON, "konsa")])
    finally: _BALLS[:] = []
    bb = L.getbbox(); L = L.crop(bb); s = min(820 / L.height, 1000 / L.width); L = L.resize((int(L.width * s), int(L.height * s)), Image.LANCZOS)
    sh = Image.new("RGBA", L.size, (0, 0, 0, 255)); sh.putalpha(L.getchannel("A").point(lambda v: int(v * 0.55)))
    x = int(W / 2 - L.width / 2); y = 1610 - L.height
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(24)), (x + 16, y + 22)); im.alpha_composite(L, (x, y))
    d = ImageDraw.Draw(im)
    for t, cy, size, col in (("HE KEPT", 400, 220, WHITE), ("UP.", 600, 240, YEL)):
        f = PX(fit(t, size, maxw=W - 120)); d.text((W / 2 + 8, cy + 12), t, font=f, fill=(0, 0, 0), anchor="mm")
        d.text((W / 2, cy), t, font=f, fill=col, anchor="mm", stroke_width=8, stroke_fill=DARK)
    KT.tifo(im, "THE MBAPPÉ CHOP", W / 2, 770, size=60, bg=WHITE, edge=RED)
    chip(im, "ILLUSTRATION", W - 80, 860, size=22, anchor="r")
    brand_big(im, cx=W // 2, y=1660, icon=96, size=54)
    out = REC + "/cover.jpg"; im.convert("RGB").save(out, quality=94); print(out)
    im.convert("RGB").resize((200, 356), Image.LANCZOS).save(SCR + "/cover_grid.jpg"); im.convert("RGB").crop((0, 285, 1080, 1635)).save(SCR + "/cover_45.jpg")

if __name__ == "__main__":
    os.makedirs(SCR, exist_ok=True); os.makedirs(REC, exist_ok=True)
    if "--list" in ARGS:
        for s in SEG: print(f"{s.start:6.2f} - {s.end:6.2f}  {s.name}")
        print("total", TOTAL, " open: touch at", round(open_t(chop3d.T_CONTACT), 2), "s")
    if "--still" in ARGS: stills([a for a in ARGS[ARGS.index("--still") + 1:] if not a.startswith("--")])
    if "--picture" in ARGS or "--all" in ARGS: picture()
    if "--sound" in ARGS or "--all" in ARGS: sound()
    if "--mux" in ARGS or "--all" in ARGS: mux()
    if "--cover" in ARGS or "--all" in ARGS: cover()
    if "--sheet" in ARGS or "--all" in ARGS: sheet(); sheet(0.25, "sheet_4fps.jpg", cols=10, w=180)
