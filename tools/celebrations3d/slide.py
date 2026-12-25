"""THE LONG SLIDE: a full sprint, down on both knees, and a long slide at the fans with the arms thrown wide.

What the real one does (watched beat by beat, docs/celebrations/PLAN.md): he does not kneel, he FALLS onto his
knees at a run. The last stride gives way, the hips drop about 35 cm in a quarter of a second, the front knee
touches first; he sinks and folds on the hit, then opens up, leaning back against the drag of the grass; when
the slide runs out the lean has nothing to push against and he rocks forward.

Everything here is on the corner's own frame: the flag at the origin, the pitch x < 0 and z > 0.
"""
import numpy as np

from body import FPS, RAD, Take, keys, limb, qm, qr, qx, ramp, soften, spring, turn, unit
from capture import along, line

STOP = np.array([-3.1, 2.75])         # where the knees come to rest
AIM = unit(np.array([0.972, -0.235]))  # the way he slides: at the corner, a touch towards the goal line
YAW = float(np.arctan2(AIM[0], AIM[1]))
OFF, HIT, STOPS, END = 1.10, 1.365, 3.0, 6.4
V_RUN, V_HIT = 5.7, 5.35


def slide_path(t):
    """How far the knees are from where they stop (m, negative before): run speed, the drag on the hit, then steady friction."""
    T = STOPS - HIT
    u = np.clip((t - HIT) / T, 0, 1)
    v = V_HIT * np.power(1 - u, 0.94)
    fine = np.linspace(0, 1, 2001)
    d = np.concatenate([[0], np.cumsum((np.power(1 - fine, 0.94)[1:] + np.power(1 - fine, 0.94)[:-1]) / 2 / 2000)]) * T * V_HIT
    total = d[-1]
    s = np.interp(u, fine, d) - total
    before = t < HIT
    s[before] = -total + (t[before] - HIT) * V_RUN
    return s, v


def scorer(body, caps, n):
    t = np.arange(n) / FPS
    b = body
    fwd = np.array([np.sin(YAW), 0, np.cos(YAW)])
    left = np.array([np.cos(YAW), 0, -np.sin(YAW)])
    s, _ = slide_path(t)
    Lt = b.L["shinL"]

    # ── the slide, hips down ──
    # thighs: how far the knee is in front of the hip (degrees from straight down). He sinks on the hit, then rises
    H, S = HIT, STOPS
    thigh = keys([(OFF - .05, 40), (OFF + .10, 38), (H, 25), (H + .085, 43), (H + .20, 37), (H + .42, 25), (H + .9, 20), (S - .12, 18), (S + .05, 13), (S + .24, 1), (S + .5, 3), (S + 1.0, 8), (END, 7)], t)
    thighR = thigh + keys([(OFF, 0), (H, 0), (H + .3, 1.5), (S, 2), (END, 1)], t)
    thighL = thigh + keys([(OFF, -6), (H - .08, -2), (H, 3), (H + .06, 1), (H + .3, 0), (END, 0)], t)
    knee_y = 0.077
    contact = knee_y + Lt * np.cos(thigh * RAD)
    # the fall: the hips drop like anything dropped, from the run's height, and meet the knees' height at HIT
    y_off = 0.752
    fall = y_off - 0.5 * 9.81 * np.maximum(t - OFF, 0) ** 2 * ((y_off - contact[int(round(HIT * FPS))]) / (0.5 * 9.81 * (HIT - OFF) ** 2))
    hy = np.where(t < HIT, np.minimum(fall, y_off), contact)
    # grass is not flat: little bumps, only while he is moving
    v = np.gradient(s) * FPS
    bump = (np.sin(s * 5.1) * 0.5 + np.sin(s * 11.7 + 1) * 0.3 + np.sin(s * 23 + 2) * 0.2) * 0.008 * np.clip(v / 5, 0, 1) * (t > HIT)
    hip = s - Lt * np.sin(thigh * RAD)
    yaw = YAW + RAD * keys([(OFF, 0), (H, 0), (H + .8, 2), (S, 7), (S + .5, 9), (END, 9)], t)
    k = Take(b, n)
    k.h = np.stack([STOP[0] + AIM[0] * hip, hy + bump, STOP[1] + AIM[1] * hip], -1)
    pelvis = keys([(OFF - .1, 6), (OFF + .1, -2), (H, -7), (H + .09, 3), (H + .3, -8), (H + .8, -9), (S, -8), (S + .26, 3), (S + .5, 2), (S + .85, -5), (END, -4)], t)
    roll = keys([(OFF, 0), (H, -2), (H + .1, 3), (H + .35, -1), (S, 0), (END, 0)], t)
    k.r["hips"] = qm(qx([0, 1, 0], yaw), turn(pelvis, 0, roll))
    back = keys([(OFF - .1, 8), (OFF + .12, -6), (H, -9), (H + .11, 11), (H + .24, 4), (H + .48, -16), (H + 1.0, -18), (S - .05, -15), (S + .28, 13), (S + .46, 9), (S + .8, -13), (S + 1.3, -9), (END, -8)], t)
    twist = keys([(OFF, -6), (H, 3), (H + .15, -3), (H + .5, 2), (S, 3), (S + .3, -2), (END, 0)], t)
    back = spring(back, 5.0, 0.75)
    for i, f in zip((1, 2, 3), (0.3, 0.35, 0.35)):
        k.r[f"spine{i}"] = turn(back * f, twist * f, -roll * f * 0.7)
    trunk = pelvis + back
    # the head: eyes on the fans, a nod when he hits, thrown back for the shout
    look = keys([(OFF - .1, -2), (H, -9), (H + .15, 12), (H + .34, 0), (H + .62, -15), (H + 1.1, -20), (S, -14), (S + .30, 6), (S + .48, 2), (S + .82, -24), (S + 1.3, -14), (END, -12)], t)
    look = spring(look, 4.2, 0.6)
    turnh = keys([(OFF, 0), (H + .4, -4), (S, 6), (S + 1, 10), (END, 4)], t)
    for bone, f in (("neck", 0.4), ("head", 0.6)):
        k.r[bone] = turn((look - trunk) * f, turnh * f, 0)

    # legs: knees a little apart, shins lying back along the grass, boots pointed
    D, P = k.fk()
    gap = keys([(OFF, 0.115), (H, 0.15), (H + .1, 0.18), (H + .5, 0.19), (S, 0.18), (END, 0.18)], t)
    for sd, th, sg in (("L", thighL, 1), ("R", thighR, -1)):
        out = np.arcsin(np.clip((gap - 0.098) / Lt, -0.4, 0.4))
        f3, l3 = fwd, left
        td = (np.sin(th * RAD)[:, None] * f3 - np.cos(th * RAD)[:, None] * np.array([0, 1.0, 0])) * np.cos(out)[:, None] + sg * np.sin(out)[:, None] * l3
        rise = keys([(OFF - .05, -34), (OFF + .10, -24), (H - .03, -4), (H, 1.0), (H + .08, 3.0), (H + .4, 2.2), (S, 2.2), (END, 2.2)], t)
        inn = keys([(OFF, 0), (H, 3), (H + .4, 7), (END, 7)], t) * -sg
        sd3 = (-np.cos(rise * RAD) * np.cos(inn * RAD))[:, None] * f3 + np.sin(rise * RAD)[:, None] * np.array([0, 1.0, 0]) + (np.cos(rise * RAD) * np.sin(inn * RAD))[:, None] * l3
        k.shank(sd, td, sd3, np.broadcast_to(fwd, td.shape) * 1.0 + np.array([0, 0.25, 0]))
        point = keys([(OFF, 40), (H, 62), (H + .1, 70), (END, 68)], t)
        D, P = k.fk()
        k.put("foot" + sd, qm(D["shin" + sd], turn(point, 0, 0)))
        k.r["toe" + sd] = turn(keys([(OFF, 0), (H, 12), (END, 14)], t), 0, 0)

    # arms: flung out for balance as he falls, jolted down by the hit, then thrown wide open to the stand
    def arm(sd, dly, ex):
        tt = t - dly
        out = keys([(OFF - .1, 46), (OFF + .10, 14), (H, 2), (H + .11, 6), (H + .36, -12), (H + .8, -18), (S - .1, -14), (S + .13, 8), (S + .34, 58), (S + .5, 62), (S + .72, 26), (S + 1.1, 16), (END, 14)], tt)
        up = keys([(OFF - .1, -42), (OFF + .10, -8), (H, 24), (H + .11, 1), (H + .38, 27), (H + .8, 34), (S - .1, 32), (S + .13, 22), (S + .34, -26), (S + .5, -34), (S + .72, 6), (S + 1.1, 18), (END, 14)], tt)
        bend = keys([(OFF - .1, 86), (OFF + .10, 42), (H, 24), (H + .12, 40), (H + .40, 15), (H + .8, 10), (S - .1, 13), (S + .15, 34), (S + .34, 118), (S + .5, 124), (S + .72, 72), (S + 1.1, 48), (END, 52)], tt)
        out, up, bend = spring(out + ex, 3.6, 0.6), spring(up + ex * 1.2, 3.6, 0.55), spring(bend, 4.0, 0.6)
        wr = spring(keys([(OFF, 0), (H, 14), (H + .13, -22), (H + .42, 24), (S, 20), (S + .2, -10), (S + .36, -6), (S + .8, 10), (END, 6)], tt), 4.5, 0.5)
        palm = qr(qx([0, 1, 0], yaw), np.tile(unit(np.array([0, 0.45, 1.0])), (n, 1)))
        k.arm(sd, out, up, swivel=keys([(OFF, 0), (H, -8), (S, -10), (S + .35, 10), (END, -4)], tt), bend=np.clip(bend, 4, 135), palm=palm, wrist=wr)
    arm("L", 0.0, 2.0)
    arm("R", 0.035, -3.0)

    # ── the sprint into it ──
    c = caps.cycle("127_08", 0.35, 1.155, (0.48, 0.7))
    i = int(round(OFF * FPS))
    start_hip = hip[i] - V_RUN * OFF
    dist = V_RUN * t
    p0 = STOP + AIM * start_hip
    stretch = 1.16
    # the last push-off is the left foot's (share 0.44 of the stride); the right knee leads him down
    phase0 = 0.44 - V_RUN * OFF / (c.dist * stretch)
    r = along(c, dist, line(p0, p0 + AIM), phase0, stretch)
    # running at the fans: head up, eyes on them, and the arms already starting to open
    up_ = ramp(t, 0.1, 0.5)
    for bone, f in (("neck", 0.4), ("head", 0.6)):
        r.r[bone] = qm(r.r[bone], turn(-13 * f * up_, 0, 0))
    out = r.then(i, k, settle=0.26, slow={"thighR": 0.20, "shinR": 0.20, "armL": 0.3, "armR": 0.3, "foreL": 0.3, "foreR": 0.3})
    return out


def make(body, caps):
    n = int(round(END * FPS)) + 1
    return dict(men=dict(you=scorer(body, caps, n)), moments=dict(off=OFF, hit=HIT, stop=STOPS, end=END),
                source="CMU 127_08 (the sprint), the rest made by hand")
