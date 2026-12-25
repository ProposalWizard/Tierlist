"""THE LONG SLIDE: a full sprint, down on both knees, and a long slide at the fans with the arms thrown wide.

What the real one does (watched beat by beat, docs/celebrations/PLAN.md): he does not kneel, he FALLS onto his
knees at a run. The last stride gives way, the hips drop about 35 cm in a quarter of a second, the front knee
touches first; he sinks and folds on the hit, then opens up, leaning back against the drag of the grass; when
the slide runs out the lean has nothing to push against and he rocks forward, and lets it all out.

Everything here is on the corner's own frame: the flag at the origin, the pitch x < 0 and z > 0.
"""
import numpy as np

from body import FPS, RAD, Take, keys, qm, qr, qx, ramp, spring, turn, unit
from capture import along, line, run_to
from clash import tidy

STOP = np.array([-3.1, 2.75])         # where the knees come to rest
AIM = unit(np.array([0.972, -0.235]))  # the way he slides: at the corner, a touch towards the goal line
YAW = float(np.arctan2(AIM[0], AIM[1]))
OFF, HIT, STOPS, END = 1.10, 1.38, 3.05, 6.2
V_RUN, V_HIT = 5.7, 5.3
KNEE = 0.034                          # the knee joint over the grass when he kneels (the skin a hair into it)


def slide_path(t):
    """How far the knees are from where they stop (m, negative before): run speed, then the grass slows him evenly."""
    T = STOPS - HIT
    f = np.linspace(0, 1, 2001)
    g = np.power(1 - f, 0.94)
    d = np.concatenate([[0], np.cumsum((g[1:] + g[:-1]) / 2 / 2000)]) * T * V_HIT
    s = np.interp(np.clip((t - HIT) / T, 0, 1), f, d) - d[-1]
    return np.where(t < HIT, -d[-1] + (t - HIT) * V_RUN, s)


def kneeling(body, t, H, S, end, x, z, yaw, thighL, thighR, hy, pelvis, roll, back, twist, look, turnh, gap, bump=0.0, side=0.0):
    """A man on (or falling onto) his knees: the knees at x, z, everything else above them."""
    n = len(t)
    k = Take(body, n)
    fwd, left = np.stack([np.sin(yaw), 0 * yaw, np.cos(yaw)], -1), np.stack([np.cos(yaw), 0 * yaw, -np.sin(yaw)], -1)
    Lt = body.L["shinL"]
    th = (thighL + thighR) / 2
    hip = np.stack([x, 0 * x, z], -1) - fwd * (Lt * np.sin(th * RAD))[:, None] + left * np.broadcast_to(side, (n,))[:, None]
    k.h = hip + np.stack([0 * hy, hy + bump, 0 * hy], -1)
    k.r["hips"] = qm(qx([0, 1, 0], yaw), turn(pelvis, 0, roll))
    for i, f in zip((1, 2, 3), (0.3, 0.35, 0.35)):
        k.r[f"spine{i}"] = turn(back * f, twist * f, -roll * f * 0.7)
    trunk = pelvis + back
    for bone, f in (("neck", 0.4), ("head", 0.6)):
        k.r[bone] = turn((look - trunk) * f, turnh * f, 0)
    up = np.array([0, 1.0, 0])
    for sd, a, sg in (("L", thighL, 1), ("R", thighR, -1)):
        out = np.arcsin(np.clip((gap - 0.098) / Lt, -0.4, 0.4))
        td = (np.sin(a * RAD)[:, None] * fwd - np.cos(a * RAD)[:, None] * up) * np.cos(out)[:, None] + sg * np.sin(out)[:, None] * left
        rise = keys([(H - 0.33, -36), (H - 0.18, -29), (H - 0.05, -9), (H, -2.6), (H + 0.08, -1.8), (end, -1.8)], t)
        inn = keys([(H - 0.28, 0), (H, 3), (H + 0.4, 6), (end, 6)], t) * -sg
        sd3 = (-np.cos(rise * RAD) * np.cos(inn * RAD))[:, None] * fwd + np.sin(rise * RAD)[:, None] * up + (np.cos(rise * RAD) * np.sin(inn * RAD))[:, None] * left
        k.shank(sd, td, sd3, fwd + np.array([0, 0.25, 0]))
        D, _ = k.fk()
        k.put("foot" + sd, qm(D["shin" + sd], turn(keys([(H - 0.28, 32), (H - 0.16, 46), (H - 0.04, 53), (H + 0.05, 56), (end, 56)], t), 0, 0)))
        k.r["toe" + sd] = turn(keys([(H - 0.28, 0), (H - 0.1, 12), (H, 17), (end, 17)], t), 0, 0)
    return k


def scorer(body, caps, n):
    t = np.arange(n) / FPS
    H, S = HIT, STOPS
    s = slide_path(t)
    v = np.gradient(s) * FPS
    ride = np.clip(v / 5, 0, 1) * (t > H)       # how much the grass still shakes him
    Lt = body.L["shinL"]

    cheer = pulse(t, CHEER, 0.12, 0.3)
    hug, shove = pulse(t, STOP1 + .02, 0.08, 0.5), pulse(t, LAND2, 0.06, 0.4)

    # ── hips and thighs: he sinks on the hit, rises as he leans back, comes upright when it stops ──
    thigh = keys([(OFF - .05, 40), (OFF + .12, 38), (H, 25), (H + .09, 46), (H + .20, 40), (H + .42, 26), (H + .9, 20), (S - .15, 17), (S + .04, 12), (S + .18, 1), (S + .27, 4), (S + .50, 19), (S + .60, 17), (S + .82, 5), (S + 1.14, 9), (S + 1.7, 15), (END, 16)], t) - 11 * shouts(t) + 3 * shove
    thighL = thigh + keys([(OFF, -6), (H - .08, -2), (H, 3), (H + .06, 1), (H + .3, 0), (END, 0)], t)
    thighR = thigh + keys([(OFF, 0), (H, 0), (H + .3, 1.5), (S, 2), (END, 1)], t)
    contact = KNEE + Lt * np.cos(thigh * RAD)
    y_off = contact[int(round(H * FPS))] + 0.5 * 9.81 * (H - OFF) ** 2     # a plain fall from the last step
    hy = np.where(t < H, np.minimum(y_off - 0.5 * 9.81 * np.maximum(t - OFF, 0) ** 2, y_off), contact)
    bump = (np.sin(s * 5.1) * 0.5 + np.sin(s * 11.7 + 1) * 0.3 + np.sin(s * 23 + 2) * 0.2) * 0.007 * ride
    # the knees do not run true: he comes round to his right, towards the touchline's fans
    yaw = YAW + RAD * keys([(OFF, 0), (H, 0), (H + .5, -2), (H + 1.1, -8), (S, -15), (S + .3, -19), (S + .9, -20), (END, -18)], t)
    pelvis = keys([(OFF - .1, 6), (OFF + .1, -2), (H, -7), (H + .11, 4), (H + .32, -8), (H + .8, -10), (S - .1, -8), (S + .16, 4), (S + .27, -2), (S + .50, 14), (S + .60, 11), (S + .82, -9), (S + 1.2, -5), (END, -4)], t)
    roll = keys([(OFF, 0), (H, -2), (H + .1, 3), (H + .4, -2), (H + .9, 2.5), (S - .1, -1), (S + .5, 0), (END, 0)], t)
    back = keys([(OFF - .1, 8), (OFF + .12, -4), (H, -9), (H + .13, 14), (H + .25, 6), (H + .52, -17), (H + 1.0, -21), (S - .05, -15), (S + .16, 8), (S + .27, -11), (S + .50, 26), (S + .61, 22), (S + .84, -17), (S + 1.06, -14), (S + 1.5, -6), (END, -5)], t)
    back = spring(back, 5.6, 0.7) + ride * 1.2 * np.sin(t * 2 * np.pi * 6.3)
    back = back - 9 * shouts(t) + 7 * shove
    roll = roll - 5 * spring(hug, 3.5, .5)
    twist = keys([(OFF, -6), (H, 3), (H + .15, -4), (H + .5, 3), (H + 1.0, -4), (S, 4), (S + .5, 0), (END, 0)], t)
    # the head: eyes on the fans, a nod when he hits, thrown back for the shout, then the roar from low to high
    look = keys([(OFF - .1, -2), (H, -9), (H + .17, 13), (H + .36, 0), (H + .64, -15), (H + 1.1, -24), (S - .1, -14), (S + .17, 2), (S + .27, -16), (S + .52, 15), (S + .63, 9), (S + .87, -22), (S + 1.12, -16), (S + 1.6, -12), (END, -10)], t)
    look = spring(look, 4.8, 0.62) + 1.5 * ride * np.sin(t * 2 * np.pi * 6.3 + 1.2)
    look = look - 8 * cheer + 8 * shove
    turnh = keys([(OFF, 0), (H + .4, 6), (H + 1.0, -8), (S, 5), (S + .55, 0), (S + 1.1, -6), (END, 4)], t)
    gap = keys([(OFF, 0.115), (H, 0.15), (H + .1, 0.19), (H + .5, 0.20), (S, 0.185), (END, 0.185)], t)
    k = kneeling(body, t, H, S, END, STOP[0] + AIM[0] * s, STOP[1] + AIM[1] * s, yaw, thighL, thighR, hy, pelvis, roll, back, twist, look, turnh, gap, bump)

    # ── arms: opening through the last steps, floating up as he drops, jolted down by the hit, then wide open;
    #    when he stops they swing on, go up, and he pulls both fists down with the roar ──
    def arms(a, w=1.0):
        for sd, dly, ex, sg in (("L", 0.0, 2.0, 1), ("R", 0.03, -3.0, -1)):
            tt = t - dly
            out = keys([(0.3, 30), (OFF - .1, 10), (OFF + .12, 4), (H, 0), (H + .11, 6), (H + .36, -10), (H + .8, -14), (S - .1, -8), (S + .13, 6), (S + .25, 10), (S + .50, 12), (S + .60, 8), (S + .82, -20), (S + 1.14, -14), (END, 4)], tt)
            up = keys([(0.3, -52), (OFF - .1, -20), (OFF + .12, -12), (H - .02, 22), (H + .14, -5), (H + .38, 24), (H + .7, 36), (H + 1.05, 50), (S - .1, 48), (S + .07, 40), (S + .23, 64), (S + .50, -54), (S + .60, -54), (S + .80, -50), (S + 1.02, -44), (S + 1.6, 22), (END, 18)], tt)
            bend = keys([(0.3, 70), (OFF - .1, 30), (OFF + .12, 24), (H, 18), (H + .15, 35), (H + .42, 15), (H + .8, 12), (S - .1, 20), (S + .10, 36), (S + .24, 56), (S + .48, 100), (S + .60, 98), (S + .82, 58), (S + 1.02, 54), (S + 1.32, 40), (END, 34)], tt)
            wave = np.clip((tt - H - .4) / .4, 0, 1) * np.clip((S - tt) / .3, 0, 1)
            up = up + wave * (4 * sg * np.sin(2 * np.pi * 0.95 * (tt - H)) + 2.0 * np.sin(2 * np.pi * 6.3 * tt + sg) * ride) - 13 * pulse(tt, [H + .92, H + 1.24], .1, .2)
            bend = bend + 26 * pulse(tt, [H + .92, H + 1.24], .1, .2)
            out = out + wave * 4 * np.sin(2 * np.pi * 0.7 * (tt - H) + 1)
            if sd == "R":
                take = ramp(tt, S + .76, S + 1.0) * (1 - ramp(tt, STOP1 + .02, STOP1 + .34))
                up, out, bend = up + (50 - up) * take, out + (6 - out) * take, bend + (26 - bend) * take
            shake = ramp(tt, S + .50, S + .56) * (1 - ramp(tt, S + 1.0, S + 1.2)) * np.sin(2 * np.pi * 9 * tt + sg)
            # running arms still swing a little while they open
            swing = (1 - ramp(tt, OFF - .1, OFF + .1)) * sg * 9 * np.sin(2 * np.pi * (tt - OFF) / 0.56)
            out, up, bend = spring(out + ex + swing, 3.8, 0.6), spring(up + ex * 1.2, 3.8, 0.55) + 1.2 * shake, spring(bend, 4.4, 0.6) + 2 * shake
            wr = spring(keys([(OFF, 0), (H, 16), (H + .13, -24), (H + .42, 26), (S, 20), (S + .12, 6), (S + .25, 10), (S + .52, 24), (S + .82, 12), (S + 1.14, 10), (END, 8)], tt), 4.5, 0.5)
            # palms at the fans while the arms are up; the pull turns them in, his fists facing him
            fw = np.stack([np.sin(yaw), 0 * yaw, np.cos(yaw)], -1)
            inn = (ramp(tt, S + .25, S + .50) * (1 - ramp(tt, S + 1.0, S + 1.3)))[:, None]
            pf = (fw + np.array([0, 0.45, 0])) * (1 - inn) + (np.array([0, 0.75, 0]) - fw * .8) * inn
            a.arm(sd, out, up, swivel=keys([(OFF, 0), (H, -8), (S, -10), (S + .12, -36), (S + .25, -56), (S + .48, -14), (S + .60, 0), (S + .82, -26), (S + 1.14, -20), (END, -20)], tt), bend=np.clip(bend, 4, 135), palm=unit(pf), wrist=wr, w=w)
    arms(k)

    # ── the sprint into it ──
    c = caps.cycle("127_08", 0.35, 1.155, (0.48, 0.7))
    i = int(round(OFF * FPS))
    knees0 = STOP + AIM * (s[i] - Lt * np.sin(thigh[i] * RAD))
    dist = V_RUN * t
    p0 = knees0 - AIM * dist[i]
    stretch = 1.16
    # the last push-off is the left foot's (share 0.44 of the stride); the right knee leads him down
    r = along(c, dist, line(p0, p0 + AIM), 0.44 - dist[i] / (c.dist * stretch), stretch)
    r.over(r.plant())
    r.clear()
    # running at the fans: the head comes up, the arms start to open
    up_ = ramp(t, 0.1, 0.5)
    for bone, f in (("neck", 0.4), ("head", 0.6)):
        r.r[bone] = qm(r.r[bone], turn(-13 * f * up_, 0, 0))
    arms(r, ramp(t, 0.35, 0.95))
    o = r.then(i, k, settle=0.26, slow={"thighR": 0.20, "shinR": 0.20})
    # the boot he falls off flicks up behind him: it does not drag through the grass
    o.clear(floor=.012, only=ramp(t, OFF + .02, OFF + .07) * (1 - ramp(t, H - .05, H + .02)))
    return o


# ── the team-mates ──
CHEER = [5.06, 5.46, 5.86]             # three shouts together
HIT1, STOP1 = 3.92, 4.34              # the first one there goes down on his knees beside him
FACE = YAW - 19 * RAD                 # the way the scorer ends up looking
FWD, LEFT = np.array([np.sin(FACE), np.cos(FACE)]), np.array([np.cos(FACE), -np.sin(FACE)])
KNEES1 = STOP - LEFT * 0.60 - FWD * 0.03
LAND2 = 4.80                          # the second one's hand on his shoulder


def pulse(t, at, rise=0.05, fall=0.35):
    """0 to 1 and back: a knock at each of these moments."""
    p = np.zeros_like(t)
    for a in np.atleast_1d(at):
        p = np.maximum(p, ramp(t, a - rise, a) * (1 - ramp(t, a, a + fall)))
    return p


def shouts(t):
    """The three shouts: how far up he is thrown by each (1 at the shout), less the dip that loads it."""
    return pulse(t, CHEER, 0.11, 0.24) - 0.8 * pulse(t, np.array(CHEER) - 0.17, 0.12, 0.10)


def mate1(body, caps, n):
    """Sprints in on his heels, drops onto his knees and slides into him, one arm round his shoulders."""
    t = np.arange(n) / FPS
    H, S = HIT1, STOP1
    Lt = body.L["shinL"]
    aim = unit(np.array([0.962, -0.275]))
    yaw0 = float(np.arctan2(aim[0], aim[1]))
    f = np.linspace(0, 1, 2001)
    g = np.power(1 - f, 0.9)
    d = np.concatenate([[0], np.cumsum((g[1:] + g[:-1]) / 2 / 2000)]) * (S - H) * 3.3
    s = np.where(t < H, -d[-1] + (t - H) * 4.4, np.interp(np.clip((t - H) / (S - H), 0, 1), f, d) - d[-1])
    O = H - 0.24
    cheer = pulse(t, CHEER, 0.12, 0.3)
    thigh = keys([(O - .05, 36), (O + .1, 36), (H, 27), (H + .09, 44), (H + .24, 32), (S, 24), (S + .2, 16), (S + .5, 24), (S + .9, 22), (END, 22)], t) - 9 * shouts(t)
    contact = KNEE + Lt * np.cos(thigh * RAD)
    y0 = contact[int(round(H * FPS))] + 0.5 * 9.81 * (H - O) ** 2
    hy = np.where(t < H, np.minimum(y0 - 0.5 * 9.81 * np.maximum(t - O, 0) ** 2, y0), contact)
    yaw = yaw0 + RAD * keys([(H, 0), (S, 5), (S + .3, 9), (END, 5)], t)
    pelvis = keys([(O, 4), (H, -4), (H + .1, 6), (H + .3, 2), (S + .1, 6), (S + .4, 1), (END, 0)], t)
    back = spring(keys([(O - .1, 10), (H, 2), (H + .1, 18), (H + .28, 9), (S + .08, 12), (S + .35, 2), (S + .8, 0), (END, 0)], t) - 7 * shouts(t), 5, .7)
    roll = keys([(O, 0), (S - .1, -2), (S + .06, 3), (S + .3, -7), (S + .7, -8), (END, -8)], t)
    look = spring(keys([(O, 2), (H, 0), (H + .15, 12), (H + .4, 2), (S + .3, -4), (END, -8)], t) - 9 * cheer, 4.5, .6)
    turnh = keys([(O, 0), (H, 18), (S, 34), (S + .5, 30), (S + .8, -6), (END, -10)], t)
    gap = keys([(O, .11), (H, .15), (H + .1, .18), (END, .185)], t)
    k = kneeling(body, t, H, S, END, KNEES1[0] + aim[0] * s, KNEES1[1] + aim[1] * s, yaw, thigh + 1.5, thigh - 1, hy, pelvis, roll, back, 0 * t, look, turnh, gap)

    c = caps.cycle("127_07", 0.3, 1.2, (0.48, 0.75))
    i = int(round(O * FPS))
    dist = 4.75 * t
    kn = KNEES1 + aim * (s[i] - Lt * np.sin(thigh[i] * RAD))
    p0 = kn - aim * dist[i]
    st = 1.12
    r = along(c, dist, line(p0, p0 + aim), 0.44 - dist[i] / (c.dist * st), st)
    r.over(r.plant())
    r.clear()
    for bone, f_ in (("neck", 0.4), ("head", 0.6)):
        r.r[bone] = qm(r.r[bone], turn(-8 * f_, 0, 0))
    # his right fist is already going as he runs; the left arm opens for the hug
    def arms(a, w):
        pf = np.stack([np.sin(yaw), 0 * yaw, np.cos(yaw)], -1) + np.array([0, .4, 0])
        up = spring(keys([(O - .7, 10), (O - .3, 40), (O, 20), (H, 30), (H + .12, -8), (H + .3, 6), (S, -4), (END, -6)], t), 4, .55)
        bend = spring(keys([(O - .7, 70), (O - .3, 52), (O, 60), (H, 60), (H + .12, 96), (S, 108), (END, 112)], t), 4.4, .6)
        a.arm("R", 30, up, swivel=keys([(O - .5, -34), (H, -60), (H + .2, -74), (END, -74)], t), bend=np.clip(bend, 8, 130), palm=pf, wrist=10, w=w)
        a.arm("L", keys([(O - .3, 20), (H, 8), (H + .15, 16), (S, 30), (END, 30)], t), spring(keys([(O - .3, -30), (H, -6), (H + .12, -26), (S - .1, -22), (END, -20)], t), 4, .6), swivel=0, bend=keys([(O - .3, 50), (H, 26), (S, 30), (END, 40)], t), palm=pf, wrist=0, w=w)
    arms(k, 1.0)
    arms(r, ramp(t, O - .75, O - .3))
    o = r.then(i, k, settle=0.24)
    o.clear(floor=.012, only=ramp(t, O + .02, O + .07) * (1 - ramp(t, H - .04, H + .03)))
    return o


def mate2(body, caps, n):
    """Runs in behind them, pulls up at his shoulder, leans down over the two and shakes him."""
    at = STOP + LEFT * 0.66 - FWD * 0.58
    c = caps.cycle("16_45", 0.1, 1.12, (0.55, 0.8))
    stop, _ = caps.raw("104_57", 0, 3.15, face="travel")
    k, _ = run_to(c, stop, n, int((LAND2 + 0.55) * FPS), at, FACE - 14 * RAD, 4.5, 1.12, curve=-16)
    k.over(k.plant())
    k.clear()
    return k


def mate3(body, caps, n):
    """Last of the three: a leap on the run behind them, then both arms up at the fans."""
    at = np.array([-4.25, 2.62])
    c = caps.cycle("128_03", 0.2, 1.36, (0.55, 0.8))
    leap, _ = caps.raw("75_02", 0.30, 3.0, face="travel")
    k, _ = run_to(c, leap, n, int(5.72 * FPS), at, 96 * RAD, 3.3, 1.0, curve=-20)
    k.over(k.plant())
    k.clear()
    return k


def together(body, you, a, b, c):
    """The parts that need two men: arms round each other, hands on shoulders, everyone looking the right way."""
    n = you.n
    t = np.arange(n) / FPS
    up = np.array([0, 1.0, 0])
    cheer = pulse(t, CHEER, 0.12, 0.3)
    f3, l3 = np.array([FWD[0], 0, FWD[1]]), np.array([LEFT[0], 0, LEFT[1]])
    pf = np.broadcast_to(unit(f3 + up * .4), (n, 3))

    # the second one bends his knees and leans down over them, one hand up at the fans
    lean = spring(keys([(LAND2 - .5, 0), (LAND2 - .05, 1), (LAND2 + .3, .84), (END, .9)], t), 3.2, .6)
    sh = shouts(t)
    b.weight(np.stack([FWD[0] * .06 * lean, -(.085 * lean - .055 * sh), FWD[1] * .06 * lean], -1), turn(20 * lean - 5 * sh, 0, 3 * lean))
    b.bend(20 * lean - 7 * sh, -8 * lean, 5 * lean, head=-26 * lean + 3 * sh)
    # the third keeps bouncing on his toes behind them
    hop = np.maximum(0, np.sin(2 * np.pi * 2.1 * (t - 5.45))) * ramp(t, 5.4, 5.7)
    c.weight(np.stack([0 * t, -.045 * (1 - hop) * ramp(t, 5.3, 5.7), 0 * t], -1), turn(3 * hop, 0, 0))
    c.bend(-7 * ramp(t, 5.3, 5.7), 0, 0, head=-6 * ramp(t, 5.3, 5.7))
    c.face(np.array([3.0, 2.2, 2.0]), ramp(t, 4.2, 4.6) * .7)

    # who looks where: the scorer turns to the first man as he comes, then both shout at the fans
    head = lambda m: m.fk()[1]["head"]
    fans = np.array([3.0, 1.9, 1.2])
    you.face(head(a), pulse(t, STOP1 - .02, .3, .55) * .8, most=62)
    a.face(head(you), ramp(t, 3.4, 3.7) * (1 - ramp(t, 4.6, 4.9)) * .85)
    a.face(fans, ramp(t, 4.7, 5.0) * .7)
    b.face(head(you) * .6 + head(a) * .4, ramp(t, 3.6, 4.2) * (1 - ramp(t, 5.0, 5.3)) * .8)
    b.face(fans, ramp(t, 5.0, 5.35) * .75)

    # the first man's left arm goes low round the scorer's back, the scorer's right arm over his shoulders
    # (the places and the elbows are clash.way_round's: the pair that touches without passing through; every hand
    # comes to its place from outside, never across the other man; the gaps are for the middle of the six bodies: a hand a
    # centimetre off a slim man's shirt is not seen, a hand inside a big man's is)
    near = lambda a0, a1, far=.16: far * (1 - ramp(t, a0, a1))
    p, m = you.mark([0.06, 1.10, -0.13], ["spine1", "spine2", "spine3"])
    a.hold("L", p, m, l3 + up * .12, -f3 * .2 - up, w=ramp(t, STOP1 - .34, STOP1 - .06), gap=.058, press=near(STOP1 - .10, STOP1 + .28))
    p, m = a.mark([0.0, 1.41, -0.12], ["spine3", "shR", "shL", "armR"])
    you.hold("R", p, m, -l3 * .95 - up * .25, -f3 * .2 + up, w=ramp(t, STOP1 - .04, STOP1 + .24), gap=.066, press=near(STOP1 + .08, STOP1 + .32, .10))
    # the outer fists go at the fans, three times together
    w, fist = ramp(t, STOP1 - .05, STOP1 + .4), pulse(t, CHEER, .165, .24)
    you.arm("L", 64, spring(-34 + 78 * fist, 4.6, .5), swivel=-72, bend=np.clip(spring(118 - 70 * fist, 4.8, .55), 10, 130), palm=pf, wrist=12, w=w)
    a.arm("R", 34, spring(-6 + 54 * fist, 4.6, .5), swivel=-74, bend=np.clip(spring(112 - 64 * fist, 4.8, .55), 10, 130), palm=pf, wrist=12, w=ramp(t, STOP1, STOP1 + .4))
    # the second man: a hand across the scorer's shoulders that shakes him, the other fist high
    p, m = you.mark([0.09, 1.42, -0.09], ["shL", "shR", "spine3", "spine2"])
    b.hold("R", p, m, -l3 * .6 - up * .6, -f3 * .6 - up * .5, w=ramp(t, LAND2 - .34, LAND2 - .06), gap=.066, press=near(LAND2 - .16, LAND2 + .06))
    bw = ramp(t, LAND2 - .9, LAND2 - .3)
    b.arm("L", 14, spring(34 + 22 * cheer - 30 * (1 - ramp(t, 4.5, 4.9)), 4, .55), swivel=-82, bend=np.clip(spring(74 - 44 * cheer, 4.5, .55), 8, 120), palm=pf, wrist=0, w=bw)
    # the third: both arms up at the stand, shaking them
    for sd, sg in (("L", 1), ("R", -1)):
        cw = ramp(t, 4.32 + .03 * sg, 4.66 + .03 * sg)
        c.arm(sd, 12, 52 - 26 * pulse(t, 5.12, .2, .3) + 9 * hop + 4 * np.sin(2 * np.pi * 1.3 * t + sg), swivel=-30, bend=34 - 16 * hop, palm=unit(np.array([np.sin(96 * RAD), .3, np.cos(96 * RAD)])), wrist=10, w=cw)
    return tidy([you, a, b, c], [STOP1 - .1, STOP1 - .1, LAND2 - .4, 99])     # the last man holds nobody


def make(body, caps):
    n = int(round(END * FPS)) + 1
    you, a, b, c = together(body, scorer(body, caps, n), mate1(body, caps, n), mate2(body, caps, n), mate3(body, caps, n))
    return {"men": dict(you=you, mate1=a, mate2=b, mate3=c), "from": dict(mate1=72, mate2=72, mate3=93),     # the last is straight behind the scorer at the cut: he is there from when the scorer hides him
            
            "moments": dict(off=OFF, hit=HIT, stop=STOPS, hit1=HIT1, stop1=STOP1, land2=LAND2, cheer=CHEER[0], end=END),
            "source": "CMU 127_08, 127_07, 16_45, 128_03, 104_57 (the runs and the stop), 75_02 (the leap), the rest made by hand"}
