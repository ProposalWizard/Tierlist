"""THE BIG LANDING: a run at the corner, a leap with half a turn in the air, and a landing with the legs wide and
both arms thrown down and out, his back to the fans and his face to the world.

What the real one does (watched beat by beat, docs/celebrations/PLAN.md): the last step is a brake, he sits into
it and goes UP, not along; the free knee drives up and across him and that starts the turn; the shoulders go
first, the hips and legs come after; both hands rise above his head on the way up, and on the way down everything
opens at once: feet a metre apart, knees giving, arms thrown straight down and back, then the chest comes up and
he holds it, chin high, shouting.

Everything here is on the corner's own frame: the flag at the origin, the pitch x < 0 and z > 0.
"""
import numpy as np

from body import CANON, FPS, RAD, SOLE, Take, keys, mix, qm, qr, qx, ramp, spring, turn, unit
from capture import run_to
from slide import pulse

G = 9.81
SPOT = np.array([-3.15, 2.05])         # where the scorer comes to rest
FACE = -28.0                           # the way he ends up looking (degrees; the camera is out there)
OFF, AIR, END = 1.30, 0.60, 5.6
LAND = OFF + AIR
SECOND = 3.36                          # the second man lands the same thing beside him
HUG = 4.02                             # the third man's arm round his neck
UP = np.array([0, 1.0, 0])


def leaper(body, caps, n, spot, face, land, side=1, air=AIR, run=("127_08", 0.35, 1.155, (0.48, 0.7)), v=5.0,
           wide=0.45, top=1.0, sink=1.0, late=0.0, curve=0.0, seed=0, roar=(0.30, 1.35), after=None):
    """A man who runs in, brakes, leaps, turns half round (side 1: to his left) and lands wide with his arms thrown
    out. -> his whole take. top: how high his hands go; late: his arms' delay; roar: from, to (after the landing)."""
    t = np.arange(n) / FPS
    end = n / FPS
    L, O = land, land - air
    P = O - 0.21                                        # the last boot down
    way = (face + 180.0) * RAD                          # he runs away from where he will look
    r2 = np.array([np.sin(way), np.cos(way)])           # and keeps travelling that way through the air
    r3 = np.array([r2[0], 0, r2[1]])
    free, push = ("R", "L") if side > 0 else ("L", "R")
    Lt, Ls = body.L["shinL"], body.L["footL"]
    leg = Lt + Ls

    # ── how far along: the run, two shorter steps, the brake, a steady drift through the air, the feet stop him ──
    vel = keys([(0, v), (P - .50, v), (P - .03, v * .74), (P + .10, 2.3), (O, 1.35), (L, 1.35), (L + .10, .50), (L + .26, -.09), (L + .5, 0), (end, 0)], t)
    s = np.cumsum((vel + np.concatenate([[vel[0]], vel[:-1]])) / 2) / FPS
    s = s - np.interp(L + .5, t, s)                     # 0 where he comes to rest
    ang = way + side * curve * RAD * np.clip((P - t) / max(P, .1), 0, 1) ** 1.4
    st = np.stack([np.sin(ang), np.cos(ang)], -1) * (vel / FPS)[:, None]
    iP, iO = int(round(P * FPS)), int(round(O * FPS))
    XZ = np.asarray(spot, float) + r2 * s[:, None]
    for i in range(iP - 1, -1, -1):
        XZ[i] = XZ[i + 1] - (st[i] + st[i + 1]) / 2

    # ── the plant: ahead of his hips, the ball of the foot is the pivot he leaves from ──
    at = lambda x: np.array([np.interp(x, t, XZ[:, 0]), np.interp(x, t, XZ[:, 1])])
    side2 = np.array([r2[1], -r2[0]]) * (1 if push == "L" else -1)   # out to the push leg's side
    toeO = body.O["toe" + push]
    ankle0 = at(P) + r2 * .30 + side2 * .055            # where that ankle stands when the boot is flat
    ball = ankle0 + r2 * toeO[2]
    tip = keys([(P - .05, -14), (P, -10), (P + .045, 0), (O - .105, 0), (O, 58), (O + .08, 62)], t)
    pq = qm(qx([0, 1, 0], np.full(n, way)), qx([1, 0, 0], tip * RAD))
    pank = np.stack([np.full(n, ball[0]), np.full(n, body.restP["toeL"][1]), np.full(n, ball[1])], -1) - qr(pq, np.array([0, toeO[1], toeO[2]]))
    flat = np.array([ankle0[0], SOLE, ankle0[1]])
    pank = np.where((tip <= 0)[:, None], flat, pank)

    # ── up and down: he sits into the brake, is driven up, then a plain throw between the last touch and the first ──
    dx = np.linalg.norm(at(O) - pank[iO, [0, 2]])
    hO = pank[iO, 1] + np.sqrt((leg * .992) ** 2 - dx**2) + .012
    hL = SOLE + np.sqrt((leg * .985) ** 2 - (wide - body.O["thighL"][0]) ** 2) + .012
    v0 = (hL - hO) / air + 0.5 * G * air
    ta = np.clip(t - O, 0, None)
    fly = hO + v0 * ta - 0.5 * G * ta**2
    Q = O - .115                                        # the bottom of the brake
    low0 = hO - v0 * (O - Q) / 2                        # an even push from there
    u = np.clip((t - Q) / (O - Q), 0, 1)
    drive = low0 + (hO - low0) * u**2
    vL = v0 - G * air
    rest = SOLE + np.sqrt((leg * .972) ** 2 - (wide - body.O["thighL"][0]) ** 2)
    low = hL - 0.118 * sink
    ts = np.clip(t - L, 0, None)
    drop = keys([(0, hL), (0.045, hL + vL * .036), (0.12, low), (0.19, low + .012), (0.40, rest + .010), (0.62, rest - .006), (0.9, rest), (max(end - L, 1), rest)], ts)
    y = np.where(t < O, drive, np.where(t < L, fly, drop))

    # ── the turn: the shoulders wind up against it, the hips start with the push, most of it is made in the air ──
    yaw = way + side * RAD * keys([(P + .02, 0), (O - .07, 7), (O, 21), (O + air * .5, 106), (L, 168), (L + .09, 180), (L + .2, 182), (L + .5, 180), (end, 180)], t)
    twist = side * keys([(P - .10, 4), (P + .07, -16), (O, 16), (O + .16, 28), (O + .36, 18), (L, 5), (L + .1, -4), (L + .3, 0), (end, 0)], t)
    pelvis = keys([(P - .12, 8), (P + .03, -9), (O - .06, -5), (O + .1, -3), (L - .1, 2), (L, 4), (L + .1, 11), (L + .24, 3), (L + .42, -6), (L + .9, -7), (end, -5)], t)
    back = keys([(P - .12, 9), (P + .06, 15), (O - .05, 1), (O + .1, -9), (O + .26, -14), (L - .12, -5), (L, 3), (L + .1, 10), (L + .2, 3), (L + .40, -15), (L + .85, -15), (end, -11)], t)
    back = spring(back, 6.5, .75)
    roll = side * keys([(P, 0), (O, 5), (O + .2, 8), (L - .05, 2), (L + .1, 0), (end, 0)], t)
    look = keys([(P - .12, -2), (P + .06, 6), (O, -12), (O + .24, -12), (L - .08, 8), (L + .09, 13), (L + .20, 4), (L + .40, -10), (L + .9, -8), (end, -6)], t)
    look = spring(look, 5, .65)
    # the head goes round ahead of the body and is there first: he finds the lens before he lands
    turnh = side * keys([(P, 0), (O - .02, 8), (O + .18, 44), (O + .36, 38), (L - .04, 11), (L + .1, 0), (end, 0)], t)

    k = Take(body, n)
    k.h = np.stack([XZ[:, 0], y, XZ[:, 1]], -1)
    k.r["hips"] = qm(qx([0, 1, 0], yaw), turn(pelvis, 0, roll))
    for i, f in zip((1, 2, 3), (0.3, 0.35, 0.35)):
        k.r[f"spine{i}"] = turn(back * f, twist * f, -roll * f * .8)
    for bone, f in (("neck", 0.4), ("head", 0.6)):
        k.r[bone] = turn((look - pelvis - back) * f, (turnh - twist * .5) * f, 0)

    # ── the legs by their angles: the push leg reaches for the brake and trails; the free knee drives up and across;
    #    then both open wide ──
    fwd, left = np.stack([np.sin(yaw), 0 * yaw, np.cos(yaw)], -1), np.stack([np.cos(yaw), 0 * yaw, -np.sin(yaw)], -1)
    A = {  # thigh forward, thigh out to its side, knee, boot (toes down), toes turned out
        push: (keys([(P - .14, 44), (P - .02, 31), (P + .1, 8), (O, -17), (O + .07, -20), (O + .24, 2), (L - .1, 7), (L, 8)], t),
               keys([(O, 1), (O + .14, 6), (O + .34, 19), (L, 25)], t),
               keys([(P - .14, 58), (P - .02, 16), (P + .07, 44), (O, 8), (O + .11, 40), (O + .24, 38), (O + .42, 22), (L, 15)], t),
               keys([(P - .1, -4), (P, -10), (O - .08, 0), (O, 58), (O + .2, 42), (L - .14, 22), (L, 7)], t)),
        free: (keys([(P - .14, -28), (P, -8), (P + .10, 30), (O - .02, 66), (O + .09, 68), (O + .26, 36), (L - .1, 10), (L, 8)], t),
               keys([(P, 0), (O - .02, -7), (O + .12, -9), (O + .34, 17), (L, 25)], t),
               keys([(P - .14, 84), (P, 112), (P + .10, 112), (O, 92), (O + .11, 86), (O + .28, 50), (O + .42, 22), (L, 15)], t),
               keys([(P - .14, 40), (O - .02, 22), (O + .2, 34), (L - .14, 22), (L, 7)], t)),
    }
    for sd, sg in (("L", 1), ("R", -1)):
        a, b, kn, ft = A[sd]
        o = left * sg
        flatd = lambda x: np.sin(x * RAD)[:, None] * fwd - np.cos(x * RAD)[:, None] * UP
        td = flatd(a) * np.cos(b * RAD)[:, None] + o * np.sin(b * RAD)[:, None]
        sh = flatd(a - kn) * np.cos(b * RAD * .9)[:, None] + o * np.sin(b * RAD * .9)[:, None]
        toe = keys([(O, 3), (O + .3, 16), (L, 27)], t)
        fr = (np.cos(a * RAD)[:, None] * fwd + np.sin(a * RAD)[:, None] * UP) * np.cos(toe * RAD)[:, None] + o * np.sin(toe * RAD)[:, None]
        k.shank(sd, td, sh, fr)
        k.put("foot" + sd, qm(qx([0, 1, 0], yaw + sg * toe * RAD), turn(ft, 0, 0)))
    k.leg(push, pank, pq, r3 + UP * .2, w=ramp(t, P - .07, P) * (1 - ramp(t, O - .005, O + .10)))

    # ── and on the grass: the boots land a hair ahead of him and stay; the knees take the weight ──
    fy = face * RAD
    f2, l2 = np.array([np.sin(fy), np.cos(fy)]), np.array([np.cos(fy), -np.sin(fy)])
    for sd, sg in (("L", 1), ("R", -1)):
        dly = 0.018 if sd == free else 0.0
        c = np.asarray(spot, float) + f2 * .03 + l2 * sg * wide
        w = ramp(t, L + dly - .11, L + dly - .005)
        toe = fy + sg * 25 * RAD
        pit = keys([(L + dly - .1, 24), (L + dly, 14), (L + dly + .045, 0), (end, 0)], t)
        q = qm(qx([0, 1, 0], np.full(n, toe)), turn(pit, 0, 0))
        b0 = np.array([c[0], body.restP["toeL"][1], c[1]]) + qr(qx([0, 1, 0], np.array(toe)), body.O["toe" + sd] * np.array([1, 0, 1]))
        ank = b0 + np.stack([0 * t, np.clip(L + dly - t, 0, None) * 2.7, 0 * t], -1) - qr(q, body.O["toe" + sd])
        k.leg(sd, ank, q, np.array([np.sin(toe - sg * 4 * RAD), .12, np.cos(toe - sg * 4 * RAD)]), w=w)

    # ── the arms: back with the braking step, up over his head with the leap, then thrown down and out ──
    rr = np.random.default_rng(seed + 3).random(4)

    def arms(a, w=1.0):
        for sd, sg in (("L", 1), ("R", -1)):
            u = t - late - (0.012 if sd == "L" else 0.0)
            out = keys([(P - .06, -10), (P + .07, -46), (O - .03, 34), (O + .10, 40), (O + .28, 16), (L - .14, 2), (L + .02, -10), (L + .10, -24), (L + .4, -21), (end, -21)], u)
            upa = keys([(P - .06, -62), (P + .07, -52), (O - .03, -6), (O + .10, 44 * top), (O + .28, 66 * top), (L - .17, 54 * top), (L - .01, -24), (L + .07, -50), (L + .20, -42), (L + .42, -45), (end, -45)], u)
            bend = keys([(P - .06, 60), (P + .07, 38), (O - .03, 78), (O + .10, 74), (O + .28, 50), (L - .16, 34), (L - .01, 8), (L + .08, 3), (L + .24, 12), (L + .5, 8), (end, 8)], u)
            out, upa, bend = spring(out, 6.6, .75), spring(upa, 7.2, .7), spring(bend, 8, .8)
            # the shout shakes him to the fingertips
            hold = ramp(t, L + roar[0], L + roar[0] + .12) * (1 - ramp(t, L + roar[1] - .4, L + roar[1]))
            upa = upa + hold * (1.0 * np.sin(2 * np.pi * 8.3 * t + sg + 6 * rr[0]) + 1.8 * np.sin(2 * np.pi * 1.1 * t + 6 * rr[1]))
            out = out + hold * .8 * np.sin(2 * np.pi * 7.1 * t + 2 * sg)
            wr = spring(keys([(P, 0), (O, -6), (O + .28, 20), (L - .06, 8), (L + .05, 4), (L + .22, 34), (end, 30)], u), 6, .6)
            # the palm leads the way: in as they rise, at the sky's edge at the top, down with the throw, then back
            inn = -left * sg
            g1, g2, g3 = ramp(t, O + .06, O + .28)[:, None], ramp(t, L - .20, L - .04)[:, None], ramp(t, L + .04, L + .24)[:, None]
            pf = inn * (1 - g1) + (inn * .5 + fwd * .7) * g1
            pf = pf * (1 - g2) + (fwd * .25 - UP) * g2
            pf = pf * (1 - g3) + (inn * .25 - UP * .7 - fwd * .45) * g3
            a.arm(sd, out, upa, swivel=keys([(O, 0), (O + .28, -26), (L, -12), (L + .3, -8), (end, -8)], u), bend=np.clip(bend, 3, 130), palm=unit(pf), wrist=wr, w=w)
    arms(k)

    # ── the run into it: the captured sprint, its strides shortening into the brake ──
    c = caps.cycle(*run, mirror=side < 0)
    stretch = keys([(P - .55, 1.12), (P, .86)], t)
    step = vel / FPS / (c.dist * stretch)
    ph = np.cumsum((step + np.concatenate([[step[0]], step[:-1]])) / 2)
    g = c.at(.235 - .02 + ph - ph[iP])                  # the push boot meets the grass at this share of the stride
    q = qx([0, 1, 0], ang)
    gy = g.h[:, 1].copy()
    gh = qr(q, np.stack([g.h[:, 0], 0 * gy, g.h[:, 2]], -1))
    g.h = np.stack([gh[:, 0] + XZ[:, 0], gy, gh[:, 2] + XZ[:, 1]], -1)
    g.r["hips"] = qm(q, g.r["hips"])
    g.over(g.plant(only=t < P - .06))
    g.clear()
    for bone, f in (("neck", 0.4), ("head", 0.6)):
        g.r[bone] = qm(g.r[bone], turn(-9 * f, 0, 0))
    arms(g, ramp(t, P - .16, P + .02))

    # the run's height falls into the bottom of the brake without a kink
    a0, a1 = P - .10, Q
    ia = int(round(a0 * FPS))
    y0, vy = gy[ia], (gy[ia] - gy[ia - 1]) * FPS
    m = np.clip((t - a0) / (a1 - a0), 0, 1)
    T = a1 - a0
    bridge = y0 * (1 + 2 * m) * (1 - m) ** 2 + T * vy * m * (1 - m) ** 2 + low0 * m**2 * (3 - 2 * m)
    k.h[:, 1] = np.where(t < a0, gy, np.where(t < a1, bridge, k.h[:, 1]))
    g.h[:, 1] = k.h[:, 1]
    w = ramp(t, P - .13, P - .01)
    out = k.copy()
    for b in CANON:
        out.r[b] = mix(g.r[b], k.r[b], w)
    out.h = g.h * (1 - w[:, None]) + k.h * w[:, None]
    # the brake boot again, now that the two are one: down on its spot from above, not skimming in
    out.over([(push, iP, iO)], high=.09)
    out.leg(push, pank, pq, r3 + UP * .2, w=ramp(t, P - .07, P) * (1 - ramp(t, O - .005, O + .10)))
    out.clear(only=t > P - .2)
    return out


def scorer(body, caps, n):
    return leaper(body, caps, n, SPOT, FACE, LAND)


# ── the team-mates ──
FWD, LEFT = np.array([np.sin(FACE * RAD), np.cos(FACE * RAD)]), np.array([np.cos(FACE * RAD), -np.sin(FACE * RAD)])
CHEER = [4.70, 5.12]                   # two shouts together
SPOT1 = SPOT + LEFT * 1.30 - FWD * .26


def shouts(t):
    """How far each shout throws them up (1 at the shout), less the dip that loads it."""
    return pulse(t, CHEER, .11, .26) - .8 * pulse(t, np.array(CHEER) - .17, .12, .10)


def mate1(body, caps, n):
    """Comes flying in past the camera and lands the same thing beside him, turning the other way."""
    return leaper(body, caps, n, SPOT1, FACE - 5, SECOND, side=-1, run=("127_07", 0.3, 1.2, (0.48, 0.75)), v=4.7, wide=.43,
                  top=.86, sink=1.12, late=.03, curve=14, seed=8, roar=(.18, .75))


def mate2(body, caps, n):
    """Runs in from the other side and leaps at him, an arm round his neck as he comes down."""
    leap, _ = caps.raw("75_02", 0.22, 2.9, face="travel")
    c = caps.cycle("16_45", 0.1, 1.12, (0.55, 0.8))
    at = SPOT - LEFT * .60 - FWD * .06
    # 75_02 is down at 1.54 s of the capture and standing by 2.1
    k, _ = run_to(c, leap, n, int(round((HUG + .60) * FPS)), at, (FACE + 62) * RAD, 4.0, 1.05, curve=26)
    k.plant()
    k.clear()
    return k


def mate3(body, caps, n):
    """The last one: a leap on the run behind them, both arms up at the fans."""
    leap, _ = caps.raw("75_03", 0.55, 3.0, face="travel")
    c = caps.cycle("128_03", 0.2, 1.36, (0.55, 0.8))
    at = SPOT + LEFT * .62 - FWD * 1.05
    k, _ = run_to(c, leap, n, int(round(5.45 * FPS)), at, (FACE + 14) * RAD, 3.6, 1.0, curve=-30)
    k.plant()
    k.clear()
    return k


def make(body, caps):
    n = int(round(END * FPS)) + 1
    men = dict(you=scorer(body, caps, n), mate1=mate1(body, caps, n), mate2=mate2(body, caps, n), mate3=mate3(body, caps, n))
    return {"men": men, "from": dict(mate1=96, mate2=120, mate3=150),
            "moments": dict(plant=OFF - .21, off=OFF, land=LAND, second=SECOND, hug=HUG, cheer=CHEER[0], end=END),
            "source": "CMU 127_08 and 127_07 (the runs), 16_45, 128_03, 75_02, 75_03 (the others' runs and leaps); both landings made by hand on the timing of 75_03 and 75_08"}
