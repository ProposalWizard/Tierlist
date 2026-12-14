"""v61: POV: YOU'RE THE REF. The Mbappé chop on Konsa from the referee's eyes (YouTube Short / TikTok, 9:16, 30 fps).

Harry, 14 Dec 2026: "a konsa pov short and a ref pov short using the amazing animation from the video ... but vertical".
Arsenal 2-4 Real Madrid, UCL, 9 Dec 2026, 19'. Promotes the long video v56 "The Mbappe Chop" (long-form 009).
The 3D is v58's (through ../v60-konsa-pov/pov3d.py, which imports v58/build.py): same move, men, kits, film look, sounds.
The edit:
  1 LIVE      you run behind play: Mbappé and Konsa shoulder to shoulder; the chop at REAL speed; Konsa goes down
  2 FREEZE    time almost stops; your eyes zoom onto Konsa on the grass; your hand brings the whistle up. DO I GIVE IT?
  3 IN YOUR HEAD  a rewind, then the chop again at 0.3x from where you stand: no foul: his own feet went
  4 LIVE      NO. PLAY ON. Mbappé finishes low past Raya: 3-1, your whistle
  5 PAYOFF    Konsa on the grass, arm up for a foul; you turn away and point to the centre circle
  6 END CARD  full breakdown on YouTube (no URL on screen)
Positions, the fall and the finish are our reading (v56 chop3d); the referee's run is ours too. ILLUSTRATION on every 3D frame.

    python3 build.py --list | --still 0 3 6 | --range 2-8 | --sheet | --picture | --sound | --mux | --cover | --all"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "../v60-konsa-pov"))
import pov3d as P
from pov3d import B, SIM, KON, MBG, GK1, W, H, SAFE, sstep, eout, lerp, tifo, stamp, chip, illus, name_tags, speed_tag, WHITE, RED, YEL, INK
import chop3d
from men3d import skeleton7

P.EXTRAS[0] = ("ars", -9.0, -1.5, 2.0, 0.6, 0.0)       # the covering centre-back at the far post (he hid the finish from the ref's spot)
P.EXTRAS[1] = ("ars", -24.0, 5.5, 6.0, 0.2, 0.3)       # the chasing midfielder runs wider of the ref here (he would cross the lens)
SH = P.Short("/home/user/Tierlist/.recordings/v61-ref-pov", "/tmp/claude-0/s/650697823598/scratchpad/v61", "v61-ref-pov")
T_SHOT, T_ARRIVE = B.T_SHOT, B.T_ARRIVE
SKIN, SLEEVE = (176, 124, 92), (16, 18, 22)

# ================================================================== where the ref runs (behind play, infield) and where he looks
TG = np.arange(-3.2, 5.0, 1 / 240.0)
def _ref_path():
    x = np.zeros(len(TG)); x0 = SIM.def_xz(TG[0])[0] - 6.5; x[0] = x0
    for i in range(1, len(TG)):
        t = TG[i]; v = 8.0 if t < 0.3 else lerp(8.0, 1.4, sstep(0.3, 1.4, t)); x[i] = x[i - 1] + v / 240.0
    return x
_RX = _ref_path(); REF_Z = 11.2
def ref_pos(tau):
    i = int(np.clip(round((tau - TG[0]) * 240), 0, len(TG) - 1)); return np.array([_RX[i], REF_Z])
def _look_raw(tau):
    if tau < T_SHOT + 0.03:
        a, d = np.array(SIM.att(tau)["pelvis"]), np.array(SIM.dfd(tau)["pelvis"]); t = (a + d) / 2; t[1] = 0.75
        if tau > 0.4: t = lerp(t, d, sstep(0.4, 0.85, tau))          # the eyes go to the man on the floor
        return t
    return np.array(B.ball_at(tau)[0], float)
def _tables():
    ys, ps = [], []
    for t in TG:
        r = ref_pos(t); e = np.array([r[0], 1.72, r[1]]); L = _look_raw(t); ys.append(math.radians(P.yaw_to(e, L))); ps.append(P.pitch_to(e, L))
    ys, ps = np.unwrap(np.array(ys)), np.array(ps)
    def smooth(a, tc):
        k = 1 - math.exp(-(1 / 240.0) / tc); o = a.copy()
        for i in range(1, len(o)): o[i] = o[i - 1] + (o[i] - o[i - 1]) * k
        for i in range(len(o) - 2, -1, -1): o[i] = o[i + 1] + (o[i] - o[i + 1]) * k
        return o
    return np.degrees(smooth(ys, 0.10)), smooth(ps, 0.10)
_YS, _PS = _tables()
def ref_eyes(tau, bob=True):
    i = int(np.clip(round((tau - TG[0]) * 240), 0, len(TG) - 1)); r = ref_pos(tau)
    run = 1 - sstep(0.4, 1.3, tau); y = 1.72 + (0.025 * abs(math.sin(math.pi * 1.6 * tau)) * run if bob else 0)
    return np.array([r[0], y, r[1]]), float(_YS[i]), float(_PS[i]), (0.8 * math.sin(math.pi * 1.6 * tau) * run if bob else 0.0)

def konsa_appeal(tau):
    """Konsa on the grass with his right arm up for a foul (the payoff only)."""
    p, yaw = SIM._dfd_pose(2.2); p = dict(p); k = sstep(0, 0.5, tau)
    p["aRf"] = lerp(p["aRf"], 150, k); p["aRab"] = lerp(p["aRab"], 30, k); p["aRe"] = lerp(p["aRe"], -10, k)
    xz = SIM.def_l(2.2); return SIM._flip(SIM._place(skeleton7(p, (xz[0], xz[1]), yaw=yaw)))

# ================================================================== the ref's own hand (2D, from the bottom right: he is the camera)
def hand_whistle(im, k):
    """His right hand brings the whistle up towards his mouth: k = 0 (out of shot) .. 1 (at the mouth)."""
    if k <= 0.01: return
    d = ImageDraw.Draw(im); q = eout(k); hx, hy = lerp(1150, 700, q), lerp(2150, 1560, q)
    d.line([(1220, 2300), (hx + 40, hy + 60)], fill=(8, 9, 12), width=230); d.line([(1220, 2300), (hx + 40, hy + 60)], fill=SLEEVE, width=220)
    d.ellipse([hx - 95, hy - 80, hx + 95, hy + 90], fill=(8, 9, 12)); d.ellipse([hx - 88, hy - 73, hx + 88, hy + 83], fill=SKIN)
    for j in range(3): d.rounded_rectangle([hx - 80 + j * 52, hy - 95, hx - 34 + j * 52, hy - 20], radius=20, fill=SKIN, outline=(120, 80, 60), width=3)
    wx, wy = hx - 150, hy - 70                                           # the whistle (black plastic, a silver ring)
    d.rounded_rectangle([wx, wy - 34, wx + 150, wy + 34], radius=30, fill=(20, 22, 26), outline=(200, 204, 210), width=5)
    d.ellipse([wx + 18, wy - 16, wx + 50, wy + 16], fill=(70, 74, 80))
def arm_point(im, k):
    """His arm out straight, pointing to the centre circle."""
    if k <= 0.01: return
    d = ImageDraw.Draw(im); q = eout(k); hx, hy = lerp(1200, 560, q), lerp(1900, 1180, q)
    d.line([(1250, 2050), (hx, hy)], fill=(8, 9, 12), width=200); d.line([(1250, 2050), (hx, hy)], fill=SLEEVE, width=190)
    d.ellipse([hx - 80, hy - 70, hx + 80, hy + 70], fill=(8, 9, 12)); d.ellipse([hx - 73, hy - 63, hx + 73, hy + 63], fill=SKIN)
    d.line([(hx - 40, hy - 20), (hx - 190 * q, hy - 110 * q)], fill=(8, 9, 12), width=46); d.line([(hx - 40, hy - 20), (hx - 190 * q, hy - 110 * q)], fill=SKIN, width=36)

def men_at(tau, appeal=False):
    return [(SIM.att(tau), MBG, "mbg"), (konsa_appeal(tau) if appeal else SIM.dfd(tau), KON, "konsa"), (B.keeper(tau), GK1, "gk")]

# ================================================================== 1 LIVE: real speed, Konsa goes down
T_FREEZE = 0.88
R1 = P.TauRamp(-3.0, [(-3.0, 1.0), (T_FREEZE, 1.0)], T_FREEZE)
class Live:
    def tau(s, u): return R1(u)
    def rate(s, u): return 1.0
    def cam(s, u):
        tau = R1(u); e, yw, pt, roll = ref_eyes(tau); return P.fpcam(e, yw, pt, roll, foc=lerp(1800, 1500, sstep(-1.0, 0.5, tau)), cy=1000), tau
    def frame(s, u): c, tau = s.cam(u); im = P.scene(c, tau, men_at(tau), dof=1.4); return im
    def fx(s, u): return {}
    def over(s, im, u):
        c, tau = s.cam(u); speed_tag(im, 1.0); illus(im)
        if u < 2.4:
            tifo(im, "POV:", 380, size=110, k=1.0); tifo(im, "YOU'RE THE REF", 520, size=96, bg=YEL, k=1.0)
            if u > 0.5: chip(im, "ARSENAL v REAL MADRID · 19'", W / 2, 610, size=28, anchor="c")
        if tau < 0.3:
            B.TAG_TOP[0] = 630; name_tags(im, c, [(SIM.att(tau), "MBAPPÉ", (20, 58, 44), WHITE), (SIM.dfd(tau), "KONSA", RED, WHITE)])
        if 2.4 < u and tau < 0.0: tifo(im, "EYES ON IT...", 420, size=80, k=(u - 2.4) * 5)
        if tau > 0.55: stamp(im, "HE'S DOWN.", (tau - 0.55) * 5, 430, size=110, bg=RED, rot=-3)

# ================================================================== 2 FREEZE: do I give it?
class Freeze:
    D = 2.6
    def tau(s, u): return T_FREEZE + 0.02 * sstep(0, s.D, u)
    def rate(s, u): return 0.02
    def cam(s, u):
        tau = s.tau(u); e, yw, pt, _ = ref_eyes(T_FREEZE, bob=False); z = eout(min(1, u / 0.5))
        return P.fpcam(e, yw, pt, 0.0, foc=lerp(1450, 2600, z) + 60 * u, cy=1000), tau
    def frame(s, u): c, tau = s.cam(u); return P.scene(c, tau, men_at(tau), dof=2.0)
    def nsub(s, u): return 3 if u < 0.45 else 1
    def fx(s, u): return dict(punch=1.0 + 0.03 * math.exp(-u / 0.2))
    def over(s, im, u):
        a = np.asarray(im).astype(np.float32); yy, xx = np.mgrid[0:H, 0:W]       # a squint: the edges close in
        v = np.clip(1 - 0.75 * sstep(0, 0.6, u) * (((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - 980) / (H * 0.42)) ** 2), 0.15, 1)[..., None]
        a[..., :3] *= v; im.paste(Image.fromarray(a.astype(np.uint8)))
        hand_whistle(im, (u - 1.0) / 0.8)
        speed_tag(im, 0.0); illus(im)
        tifo(im, "WAS THAT A FOUL?", 420, size=80, k=(u - 0.15) * 4)
        if u > 1.2: stamp(im, "DO I GIVE IT?", (u - 1.2) * 3, 570, size=96, bg=YEL, fg=INK, rot=2)

# ================================================================== 3 IN YOUR HEAD: rewind, then the chop at 0.3x
class Head:
    REW = 0.55; TA, TB = -0.45, 0.75
    def __init__(s): s.R = P.TauRamp(s.TA, [(s.TA, 0.45), (-0.15, 0.28), (0.45, 0.28), (s.TB, 0.6)], s.TB); s.D = s.REW + s.R.span
    def tau(s, u):
        if u < s.REW: return lerp(T_FREEZE + 0.02, s.TA, eout(u / s.REW) * 0.6 + 0.4 * (u / s.REW))    # the rewind (no sounds)
        return s.R(u - s.REW)
    def rate(s, u): return 1.0 if u < s.REW else s.R.rate(u - s.REW)
    def cam(s, u):
        tau = s.tau(u); e, _, _, _ = ref_eyes(T_FREEZE, bob=False)
        a, d = np.array(SIM.att(tau)["pelvis"]), np.array(SIM.dfd(tau)["pelvis"]); t = (a + d) / 2; t[1] = 0.6
        return P.fpcam(e, P.yaw_to(e, t), P.pitch_to(e, t), 0.0, foc=2500, cy=1000), tau
    def frame(s, u):
        c, tau = s.cam(u); im = P.scene(c, tau, men_at(tau), dof=2.4, trail=False); B.contact_ring(im, c, tau); return im
    def nsub(s, u): return 2 if u < s.REW else 1
    def fx(s, u): return dict(grade=1.0)
    def over(s, im, u):
        a = np.asarray(im).astype(np.float32); g = a[..., :3].mean(2, keepdims=True); a[..., :3] = g + (a[..., :3] - g) * 0.35   # a memory: drained colour
        a[::4, :, :3] *= 0.86                                                                                                     # and scan lines
        im.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
        tau = s.tau(u); c = s.cam(u)[0]; illus(im)
        if u < s.REW: chip(im, "<< REWIND", SAFE[0], SAFE[1] + 6, size=30, bg=RED); return
        chip(im, "IN YOUR HEAD", SAFE[0], SAFE[1] + 6, size=30, bg=YEL, fg=INK)
        if tau < 0.0: B.TAG_TOP[0] = 700; name_tags(im, c, [(SIM.att(tau), "MBAPPÉ", (20, 58, 44), WHITE), (SIM.dfd(tau), "KONSA", RED, WHITE)])
        if -0.2 < tau < 0.25: tifo(im, "ANY CONTACT?", 440, size=84, k=(tau + 0.2) * 6)
        if tau > 0.25: tifo(im, "NO FOUL.", 440, size=96, bg=YEL, k=(tau - 0.25) * 6)
        if tau > 0.45: tifo(im, "HIS FEET JUST WENT.", 570, size=66, k=(tau - 0.45) * 6)

# ================================================================== 4 LIVE: NO. Play on. 3-1.
class Goal:
    def __init__(s): s.R = P.TauRamp(T_FREEZE + 0.02, [(0.9, 0.45), (1.0, 0.55), (1.5, 0.7), (2.6, 1.0)], 2.6); s.D = s.R.span
    def tau(s, u): return s.R(u)
    def rate(s, u): return s.R.rate(u)
    def cam(s, u):
        tau = s.R(u); e, yw, pt, roll = ref_eyes(tau); return P.fpcam(e, yw, pt, roll, foc=lerp(1600, 1900, sstep(T_SHOT, T_ARRIVE, tau)), cy=1000), tau
    def frame(s, u): c, tau = s.cam(u); return P.scene(c, tau, men_at(tau), dof=1.6, trail=tau > T_SHOT)
    def nsub(s, u): tau = s.R(u); return 2 if T_SHOT < tau < T_ARRIVE + 0.1 else 1
    def t_net(s): return s.R.inv(T_ARRIVE + 0.16)
    def fx(s, u):
        k = u - s.t_net()
        return dict(shake=10 * math.exp(-k / 0.2), punch=1.0 + 0.04 * math.exp(-k / 0.3), seed=u) if k > 0 else dict(punch=1.0 + 0.05 * math.exp(-u / 0.15))
    def over(s, im, u):
        c, tau = s.cam(u); speed_tag(im, s.R.rate(u)); illus(im)
        k = u - s.t_net()
        if k < 0:
            stamp(im, "NO.", u * 4 + 0.1, 470, size=230, bg=RED, rot=-4)
            if u > 0.35: tifo(im, "PLAY ON.", 680, size=80, k=(u - 0.35) * 4)
        else:
            stamp(im, "3-1", k * 2.5, 470, size=210, bg=RED, rot=-3)
            if k > 0.4: tifo(im, "GOAL GIVEN.", 690, size=70, bg=YEL, k=(k - 0.4) * 3)

# ================================================================== 5 PAYOFF: Konsa appeals; you turn and point to the centre
class Payoff:
    D = 3.4
    def tau(s, u): return 2.6 + u
    def cam(s, u):
        e, _, _, _ = ref_eyes(2.6, bob=False); e = e + np.array([-0.4 * u, 0, 0]); kp = np.array(SIM.dfd(2.2)["pelvis"])
        y0 = P.yaw_to(e, kp); p0 = P.pitch_to(e, kp); y1 = P.yaw_to(e, np.array([-52.5, 0.0, 0.0])); y1 = y0 + ((y1 - y0 + 180) % 360 - 180)
        q = sstep(1.55, 2.15, u); return P.fpcam(e, lerp(y0, y1, q), lerp(p0, -6.0, q), 0.0, foc=lerp(2500, 900, q), cy=1000)
    def frame(s, u):
        c = s.cam(u); tau = 2.6 + u
        return P.scene(c, tau, [(konsa_appeal(u), KON, "konsa"), (B.keeper(tau), GK1, "gk")], dof=1.6, ball=np.array([0.8, 0.11, 2.9]))
    def nsub(s, u): return 3 if 1.6 < u < 2.1 else 1
    def fx(s, u): return {}
    def over(s, im, u):
        illus(im)
        if u < 1.6:
            tifo(im, "KONSA WANTS A FOUL.", 430, size=76, k=(u - 0.2) * 4)
        else:
            arm_point(im, (u - 2.0) / 0.4)
            tifo(im, "SORRY MATE.", 430, size=96, k=(u - 2.05) * 4)
            if u > 2.45: stamp(im, "THAT'S JUST MBAPPÉ.", (u - 2.45) * 3, 580, size=70, bg=YEL, fg=INK, rot=-2)

LIVE = SH.add(Live(), R1.span); FRZ = SH.add(Freeze(), Freeze.D); HEAD = Head(); SH.add(HEAD, HEAD.D)
GOAL = Goal(); SH.add(GOAL, GOAL.D); PAY = SH.add(Payoff(), Payoff.D)
END = SH.add(P.EndCard(lambda: PAY.frame(1.0)), 2.8)

# ================================================================== sound: only what is on screen
def sound():
    ld = B.load; S = B.SFX
    kick_s, kick_h, net, cheer, groan, whistle = (ld(S + f) for f in ("kick-soft.mp3", "kick-hard.mp3", "goal-net.mp3", "crowd-cheer-stadium.mp3", "crowd-groan.mp3", "whistle-start.mp3"))
    near = (Live, Goal); cues = []
    for tau in np.arange(-3.0, -0.22, 1 / (2 * 1.7)): cues.append((tau, B.step_sound(int(abs(tau) * 100) % 97), 0.10, 0.35, near))
    for tau in np.arange(-3.0 + 0.08, 0.30, 1 / (2 * 1.7)): cues.append((tau, B.step_sound(int(abs(tau) * 100 + 7) % 97, 0.8), 0.09, 0.35, near))
    for tau in np.arange(-3.0 + 0.15, 0.6, 1 / (2 * 1.6)): cues.append((tau, B.step_sound(int(abs(tau) * 100 + 3) % 97, 1.1), 0.30, 0.35, (Live,)))   # YOUR strides
    for cls, g in ((Live, 0.6), (Head, 0.4)):
        cues += [(chop3d.T_PUSH, kick_s, 0.3 * g, 0.35, (cls,)), (chop3d.T_CONTACT, kick_s, 0.9 * g, 0.35, (cls,)),
                 (chop3d.T_SKID - 0.05, B.skid_sound(0.3), 0.6 * g, 0.35, (cls,)), (chop3d.T_LAND, B.thud_sound(), 0.9 * g, 0.5, (cls,))]
    cues += [(chop3d.T_LAND + 0.05, groan, 0.4, 0.75, (Live,)),
             (T_SHOT, kick_h, 0.6, 0.4, (Goal,)), (T_ARRIVE + 0.16, net, 0.6, 0.6, (Goal,)), (T_ARRIVE + 0.2, cheer, 0.75, 0.85, (Goal,))]
    def extra(put):                                                         # your whistle: blown as your arm points to the centre
        put(whistle[: int(0.9 * B.SR)], PAY.start + 2.05, 0.5)
    def crowd(g, u):
        if g is FRZ: return 0.35
        if g is HEAD: return 0.25
        if g is PAY: return 0.8
        if g is END: return float(np.clip(1 - u / 2.6, 0, 1)) * 0.6
        return 1.0
    P.make_sound(SH, cues, crowd, extra=extra)

def cover():
    """A clean still (no captions): Konsa on the grass through your eyes, your hand bringing the whistle up."""
    u = 2.3; im = B.post(np.asarray(FRZ.frame(u), np.float32))
    P.cover(SH, im, [("POV:", 140, WHITE), ("YOU'RE", 150, WHITE), ("THE REF", 170, YEL)], "DO I GIVE IT?", drop=430, logo_y=1790, chip_y=1180, after=lambda c: hand_whistle(c, 0.8))

if __name__ == "__main__":
    P.main(SH, cover_fn=cover, sound_fn=sound)
