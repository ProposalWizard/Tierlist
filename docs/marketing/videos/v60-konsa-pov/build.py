"""v60: POV: YOU'RE KONSA. The Mbappé chop from Konsa's own eyes (YouTube Short / TikTok, 9:16, 1080x1920, 30 fps).

Harry, 14 Dec 2026: "a konsa pov short and a ref pov short using the amazing animation from the video ... but vertical".
Arsenal 2-4 Real Madrid, UCL, 9 Dec 2026, 19'. Promotes the long video v56 "The Mbappe Chop" (long-form 009).
The move, men, kits, film look and sounds are v58's (imported through pov3d.py, which imports v58/build.py).
One continuous first-person take: shoulder to shoulder with Mbappé -> the chop behind his standing leg (slow-mo) ->
the ball goes behind you, you turn to find it -> your feet go, the world tips, you see the sky -> thud, propped on the
grass you look back: Mbappé shoots, your eyes follow the ball into the net past Raya -> 3-1. Then lying there looking
at the sky (subbed off at half-time), then the end card.

    python3 build.py --list | --still 0 3 6 | --range 2-8 | --sheet | --picture | --sound | --mux | --cover | --all
Frames pipe straight into ffmpeg. Media: .recordings/v60-konsa-pov/ (never in git)."""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import pov3d as P
from pov3d import B, SIM, KON, MBG, GK1, W, H, SAFE, sstep, eout, lerp, tifo, stamp, chip, illus, name_tags, speed_tag, WHITE, RED, YEL, INK
import chop3d

SH = P.Short("/home/user/Tierlist/.recordings/v60-konsa-pov", "/tmp/claude-0/s/650697823598/scratchpad/v60", "v60-konsa-pov")
T_SHOT, T_ARRIVE = B.T_SHOT, B.T_ARRIVE
T_LAND = chop3d.T_LAND

# ================================================================== Konsa's eyes, worked out once per match time (smooth, no jerks)
TG = np.arange(-2.9, 2.9, 1 / 240.0)
def _raw(tau):
    J = SIM.dfd(tau); hd = np.array(J["head"], float)
    m = np.array(SIM.att(tau)["pelvis"], float); b = np.array(SIM.ball(tau), float) if tau < T_SHOT else np.array(B.ball_at(tau)[0], float)
    run_t = m + np.array([0.3, -0.35, 0])           # running: Mbappé at your right shoulder, the ball at his feet
    bl = np.array(SIM.ball(min(tau, 0.06)), float)  # the eyes follow the ball up to the chop, then lose it
    if tau < 0.25:
        ya = P.yaw_to(hd, run_t); yb = P.yaw_to(hd, bl); yb = ya + ((yb - ya + 180) % 360 - 180)
        w = sstep(-0.6, -0.15, tau); yw = lerp(ya, yb, w)
        pt = lerp(-22.0, max(-44.0, P.pitch_to(hd, bl)), w)
    elif tau < 0.55:                                # it went behind you: turn and find it
        ya = P.yaw_to(hd, bl); yb = P.yaw_to(hd, b); yb = ya + ((yb - ya + 180) % 360 - 180)
        w = sstep(0.25, 0.46, tau); yw = lerp(ya, yb, w); pt = lerp(max(-44.0, P.pitch_to(hd, bl)), -26.0, w)
    elif tau < 0.95:                                # feet go: the world tips, then the grass comes up at you
        yw = P.yaw_to(hd, m); pt = lerp(-26.0, 6.0, sstep(0.55, 0.74, tau)); pt = lerp(pt, -46.0, sstep(0.76, 0.87, tau))
    else:                                           # on the grass: look up, Mbappé shoots, your eyes follow the ball into the net
        yw = P.yaw_to(hd, b if tau > T_SHOT + 0.02 else m); pt = P.pitch_to(np.array([hd[0], 0.62, hd[2]]), b if tau > T_SHOT + 0.02 else m + np.array([0, 0.3, 0]))
        pt = float(np.clip(pt, -12, 8))
    return hd, yw, pt
def _tables():
    hs, ys, ps = [], [], []
    for t in TG: h, y, p = _raw(t); hs.append(h); ys.append(y); ps.append(p)
    hs, ys, ps = np.array(hs), np.unwrap(np.radians(ys)), np.array(ps)
    # one-pole smoothing in match time (eyes ease onto a target), both ways so nothing lags behind the action
    def smooth(a, tc):
        k = 1 - math.exp(-(1 / 240.0) / tc); o = a.copy()
        for i in range(1, len(o)): o[i] = o[i - 1] + (o[i] - o[i - 1]) * k
        for i in range(len(o) - 2, -1, -1): o[i] = o[i + 1] + (o[i] - o[i + 1]) * k
        return o
    ys = np.degrees(smooth(ys, 0.06)); ps = smooth(ps, 0.06)
    hy = smooth(hs[:, 1], 0.05)
    return hs, ys, ps, hy
_HS, _YS, _PS, _HY = _tables()
def eyes(tau):
    i = int(np.clip(round((tau - TG[0]) * 240), 0, len(TG) - 1)); hd = _HS[i]; yw, pt = float(_YS[i]), float(_PS[i])
    fall = sstep(0.55, 0.90, tau); y = lerp(float(_HY[i]) + 0.06, 0.62, fall)
    y = lerp(y, 0.48, sstep(0.80, 0.88, tau) * (1 - sstep(0.90, 1.0, tau)))                 # face to the grass at the thud, then lifts                    # the head bounces once on the grass
    fwd = np.array([math.cos(math.radians(yw)), 0, math.sin(math.radians(yw))])
    eye = np.array([hd[0], y, hd[2]]) + fwd * 0.08 * (1 - fall)
    sway = 1.2 * math.sin(2 * math.pi * 1.7 * tau) * (1 - sstep(-0.4, -0.1, tau))         # a little stride sway while running
    roll = sway - 34.0 * sstep(0.5, 0.86, tau) + 22.0 * sstep(0.86, 1.15, tau)            # the world tips as the feet go, settles on the grass
    return eye, yw, pt, roll

# ================================================================== the take
RAMP = P.TauRamp(-2.7, [(-2.7, 1.0), (-0.5, 1.0), (-0.2, 0.16), (0.10, 0.16), (0.30, 0.32), (0.80, 0.32), (0.86, 0.12),
                        (0.93, 0.25), (0.97, 0.42), (1.45, 0.42), (1.65, 0.65), (2.6, 0.65)], 2.6)
class Take:
    def tau(s, u): return RAMP(u)
    def rate(s, u): return RAMP.rate(u)
    def cam(s, u):
        tau = RAMP(u); eye, yw, pt, roll = eyes(tau); foc = lerp(560, 640, sstep(-0.5, -0.1, tau)) * (1 - sstep(0.4, 0.6, tau)) + 600 * sstep(0.4, 0.6, tau)
        foc = lerp(foc, 1050, sstep(0.88, 1.0, tau))                                  # on the grass the eyes lock on: Mbappé, then the ball
        foc = lerp(foc, 820, sstep(T_SHOT + 0.05, T_SHOT + 0.2, tau)); foc = lerp(foc, 1500, sstep(T_SHOT + 0.25, T_ARRIVE + 0.1, tau))   # eyes lock onto the net
        return P.fpcam(eye, yw, pt, roll, foc=foc, cy=960), tau
    def frame(s, u):
        c, tau = s.cam(u); men = [(SIM.att(tau), MBG, "mbg"), (B.keeper(tau), GK1, "gk")]
        im = P.scene(c, tau, men, dof=0.8, trail=(tau > T_SHOT), smear=0.0)
        P.own_body(im, c, SIM.dfd(tau), KON, parts=P.LIMBS[:6], maxw=150) if tau < 0.8 else None        # your own legs and boots (arms are too close to read)
        B.contact_ring(im, c, tau)
        return im
    def nsub(s, u):
        tau = RAMP(u); return 3 if (0.80 < tau < 0.92 or T_SHOT < tau < T_ARRIVE) else 1    # blur on the fall and the pan with the ball
    def t_land(s): return RAMP.inv(0.88)
    def t_net(s): return RAMP.inv(T_ARRIVE + 0.16)
    def fx(s, u):
        tau = RAMP(u); out = dict(bars=float(np.clip((1 - RAMP.rate(u)) / 0.84, 0, 1)) * (tau < 0.5))
        k = u - s.t_land()
        if k > 0: out.update(flash=0.4 * math.exp(-k / 0.05), shake=30 * math.exp(-k / 0.2), seed=u)
        k2 = u - s.t_net()
        if k2 > 0: out.update(shake=10 * math.exp(-k2 / 0.2), punch=1.0 + 0.04 * math.exp(-k2 / 0.3), seed=u)
        return out
    def over(s, im, u):
        c, tau = s.cam(u); speed_tag(im, RAMP.rate(u)); illus(im)
        if tau < -0.5:
            tifo(im, "POV:", 370, size=110, k=1.0)
            tifo(im, "YOU'RE KONSA", 510, size=104, bg=YEL, k=1.0)
            B.TAG_TOP[0] = 620; name_tags(im, c, [(SIM.att(tau), "MBAPPÉ", (20, 58, 44), WHITE)])
            if u > 0.6: chip(im, "ARSENAL 2-4 REAL MADRID · 19'", W / 2, 600, size=28, anchor="c")
        elif tau < -0.02:
            tifo(im, "STAY WITH HIM...", 1220, size=80, k=(tau + 0.5) * 6)
        elif tau < 0.24:
            stamp(im, "WAIT.", tau * 12 + 0.05, 1120, size=110, bg=RED, rot=-3)
            if tau > 0.08: tifo(im, "WHERE'S THE BALL?", 1270, size=70, bg=YEL, k=(tau - 0.08) * 8)
        elif tau < 0.45:
            stamp(im, "BEHIND YOU.", (tau - 0.24) * 8, 420, size=100, bg=RED, rot=3)
        elif tau < 0.86:
            tifo(im, "YOUR FEET:", 420, size=86, k=(tau - 0.45) * 8)
            if tau > 0.62: stamp(im, "GONE", (tau - 0.62) * 8, 580, size=150, bg=RED, rot=4)
        elif u < s.t_land() + 0.6:
            stamp(im, "ON THE GRASS", (u - s.t_land()) * 3, 470, size=96, bg=RED, rot=-4)
        elif tau < T_SHOT + 0.15:
            tifo(im, "LOOK UP.", 470, size=86, bg=YEL, k=(u - s.t_land() - 0.6) * 4)
        k = u - s.t_net()
        if k > 0:
            stamp(im, "3-1", k * 2.5, 520, size=210, bg=RED, rot=-3)
            if k > 0.45: tifo(im, "AND YOU WATCHED IT", 760, size=62, k=(k - 0.45) * 3)
        if T_SHOT - 0.5 < tau < T_SHOT + 0.1 and u > s.t_land() + 0.6: B.TAG_TOP[0] = 620; name_tags(im, c, [(SIM.att(tau), "MBAPPÉ", (20, 58, 44), WHITE)])

FLAG = np.array([-1.0, -30.0])                     # away from Konsa, towards the far corner
def mbappe_off(tau):
    """After the goal he jogs away to the corner flag to celebrate (our reading; the camera only sees his back)."""
    a = SIM.att_xz(2.2); d = FLAG - a; L = np.linalg.norm(d); s_ = min(L - 2, 5.0 * max(0.0, tau - 2.2)); p = a + d / L * s_
    from men3d import skeleton7, run_pose
    return skeleton7(run_pose(tau, 1.4), (p[0], p[1]), yaw=math.degrees(math.atan2(d[1], d[0])))
class Sky:
    """Still on the grass: Mbappé runs off to celebrate, away from you. The comment question."""
    def cam(s, u):
        e, yw, pt, roll = eyes(2.5); tau = 2.6 + u * 0.8; m = np.array(mbappe_off(tau)["pelvis"]); k = sstep(0, 3.0, u)
        return P.fpcam([e[0], 0.5, e[2]], P.yaw_to(e, m), 4.0, lerp(-6, -9, k), foc=lerp(1250, 1550, k), cy=1050)
    def frame(s, u):
        tau = 2.6 + u * 0.8; c = s.cam(u); im = P.scene(c, tau, [(mbappe_off(tau), MBG, "mbg"), (B.keeper(tau), GK1, "gk")], dof=1.4, ball=np.array([0.8, 0.11, 2.9]))
        return im
    def fx(s, u): return {}
    def over(s, im, u):
        illus(im)
        tifo(im, "KONSA:", 420, size=70, k=min(1, u * 3 + 0.34))
        tifo(im, "SUBBED OFF AT HALF-TIME", 540, size=60, bg=RED, fg=WHITE, edge=INK, k=(u - 0.35) * 3)
        if u > 1.3: stamp(im, "WOULD YOU HAVE STAYED UP?", (u - 1.3) * 3, 1280, size=54, bg=YEL, fg=INK)

TAKE = SH.add(Take(), RAMP.span)
SKY = SH.add(Sky(), 3.0)
END = SH.add(P.EndCard(lambda: SKY.frame(3.0)), 2.8)

# ================================================================== sound: only what is on screen, cued from the match time
def sound():
    ld = B.load; S = B.SFX
    kick_s, kick_h, net, cheer, groan = (ld(S + f) for f in ("kick-soft.mp3", "kick-hard.mp3", "goal-net.mp3", "crowd-cheer-stadium.mp3", "crowd-groan.mp3"))
    cues = []
    for tau in np.arange(-2.7, -0.22, 1 / (2 * 1.7)): cues.append((tau, B.step_sound(int(abs(tau) * 100) % 97), 0.16, 0.35, None))        # Mbappé's strides
    for tau in np.arange(-2.7 + 0.08, 0.40, 1 / (2 * 1.7)): cues.append((tau, B.step_sound(int(abs(tau) * 100 + 7) % 97, 1.1), 0.42, 0.35, None))   # YOUR strides: close, heavy
    cues += [(chop3d.T_PUSH, kick_s, 0.4, 0.35, None), (chop3d.T_PLANT, B.step_sound(5, 1.6), 0.5, 0.35, None),
             (chop3d.T_CONTACT, kick_s, 1.0, 0.35, None),
             (chop3d.T_SKID - 0.05, B.skid_sound(0.35), 0.9, 0.35, None),            # your plant foot slides
             (0.88, B.thud_sound(), 1.5, 0.5, None),                                 # you hit the grass (the frame the head bounces)
             (0.9, groan, 0.4, 0.75, None),
             (T_SHOT, kick_h, 0.8, 0.4, None), (T_ARRIVE + 0.16, net, 0.8, 0.6, None), (T_ARRIVE + 0.2, cheer, 0.75, 0.85, None)]
    def crowd(g, u):
        if g is TAKE: return 1.0
        if g is SKY: return 0.8
        return float(np.clip(1 - u / 2.6, 0, 1)) * 0.6
    P.make_sound(SH, cues, crowd)

def cover():
    u = RAMP.inv(-0.05); im = B.post(np.asarray(TAKE.frame(u), np.float32))        # the chop, as Konsa sees it: the foot behind the standing leg
    P.cover(SH, im, [("POV:", 140, WHITE), ("YOU'RE", 150, WHITE), ("KONSA", 190, YEL)], "THE MBAPPÉ CHOP", drop=600, logo_y=1790)

if __name__ == "__main__":
    P.main(SH, cover_fn=cover, sound_fn=sound)
