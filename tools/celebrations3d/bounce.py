"""Bouncing on both feet: what footballers do when they have hold of each other (and how a man springs out of a pose).

`hops` takes over the legs, the hips and the back of a take from the first crouch on: every bounce is a real throw
(9.81 m/s²) between the last touch and the first, the boots leave toe last and land toe first, the balls of the feet
stay where they land, and the back gives with the weight. The arms are left alone.
"""
import numpy as np

from body import FPS, G, RAD, SOLE, keys, mix, qm, qr, qx, ramp, spring, turn


def hermite(t, nodes):
    """Through [(time, value, speed)] exactly, smooth between."""
    x, y, v = (np.array(c, float) for c in zip(*nodes))
    i = np.clip(np.searchsorted(x, t, "right") - 1, 0, len(x) - 2)
    h = x[i + 1] - x[i]
    u = np.clip((t - x[i]) / h, 0, 1)
    return (2 * u**3 - 3 * u**2 + 1) * y[i] + (u**3 - 2 * u**2 + u) * h * v[i] + (3 * u**2 - 2 * u**3) * y[i + 1] + (u**3 - u**2) * h * v[i + 1]


def hops(k, jumps, start=.22, back=0.0, twist=0.0, roll=0.0, look=0.0, turnh=0.0, blend=.2):
    """jumps: [dict(off, on, at=(x, z), face=degrees, gap=half the stance, toe=how far the toes turn out)], the moments
    his boots leave the grass and come back, where he comes down and which way his hips face. start: the crouch
    before the first one. back, twist, roll: how his back is bent through it all, look / turnh the head on top
    (degrees, a number or one a frame). -> a new take."""
    b, n = k.b, k.n
    t = np.arange(n) / FPS
    t0 = jumps[0]["off"] - start
    i0 = int(round(t0 * FPS))
    D, P = k.fk()
    leg = (b.L["shinL"] + b.L["footL"])
    flat, hipx = b.restP["toeL"][1], b.O["thighL"][0]
    xz = np.array([1.0, 0, 1.0])
    yaw_of = lambda q: float(np.arctan2(qr(q, np.array([0, 0, 1.0]))[0], qr(q, np.array([0, 0, 1.0]))[2]))
    near = lambda a, ref: ref + (a - ref + np.pi) % (2 * np.pi) - np.pi

    # ── the places he stands: now, and after each bounce ──
    now = dict(c=k.h[i0, [0, 2]], face=yaw_of(D["hips"][i0]), stand=k.h[i0, 1],
               ball={s: P["toe" + s][i0, [0, 2]] for s in "LR"}, foot={s: yaw_of(D["foot" + s][i0]) for s in "LR"})
    S = [now]
    for j in jumps:
        a = near(j["face"] * RAD, S[-1]["face"])
        f, l = np.array([np.sin(a), np.cos(a)]), np.array([np.cos(a), -np.sin(a)])
        gap, at = j.get("gap", .19), np.asarray(j["at"], float)
        st = dict(c=at, face=a, stand=SOLE + np.sqrt((leg * .978) ** 2 - (gap - hipx) ** 2), ball={}, foot={})
        for s, sg in (("L", 1), ("R", -1)):
            fy = near(a + sg * j.get("toe", 13) * RAD, S[-1]["foot"][s])
            O = b.O["toe" + s] * xz
            st["foot"][s] = fy
            st["ball"][s] = at + l * sg * gap - f * .02 + qr(qx([0, 1, 0], np.array(fy)), O)[[0, 2]]
        S.append(st)

    def ankle_up(s, tip):
        return flat - qr(qx([1, 0, 0], np.array(tip * RAD)), b.O["toe" + s])[1]

    # ── the height: an even push, a plain throw, a give on landing ──
    UPT, DNT = 47.0, 20.0
    nodes, throws = [(t0, now["stand"], 0.0)], []
    for i, j in enumerate(jumps):
        T = j["on"] - j["off"]
        a, c = S[i], S[i + 1]
        side = np.mean([np.linalg.norm(a["ball"][s] - a["c"]) for s in "LR"]) * .8
        yo = ankle_up("L", UPT) + np.sqrt((leg * .985) ** 2 - max(side - hipx, 0) ** 2) - .01
        yo = min(yo, a["stand"] + .075)
        yl = ankle_up("L", DNT) + np.sqrt((leg * .965) ** 2 - (jumps[i].get("gap", .19) - hipx) ** 2)
        yl = min(yl, c["stand"] + .025)
        v0 = (yl - yo) / T + G * T / 2
        last = nodes[-1][0]
        if j["off"] - last > .36 and i:
            nodes += [(last + .10, nodes[-1][1] + nodes[-1][2] * .045, 0.0), (last + .24, a["stand"], 0.0)]
        if j["off"] - nodes[-1][0] > .24 or not i:
            nodes.append((j["off"] - .105, yo - v0 * .055, 0.0))
        nodes.append((j["off"], yo, v0))
        nodes.append((j["on"], yl, v0 - G * T))
        throws.append((j["off"], j["on"], yo, yl, v0))
    last = nodes[-1]
    nodes += [(last[0] + .10, last[1] + last[2] * .045, 0.0), (last[0] + .30, S[-1]["stand"], 0.0), (max(n / FPS, last[0] + .5) + 1, S[-1]["stand"], 0.0)]
    y = hermite(t, nodes)
    rise = np.zeros(n)
    for a, c, yo, yl, v0 in throws:
        m = (t >= a) & (t <= c)
        y[m] = yo + v0 * (t[m] - a) - G / 2 * (t[m] - a) ** 2
        rise[m] = y[m] - (yo + (yl - yo) * (t[m] - a) / (c - a))

    # ── across the grass and round: only while the boots are off it (the hips lead by a hair) ──
    c, face = np.tile(now["c"], (n, 1)), np.full(n, now["face"])
    stand = np.full(n, now["stand"])
    for i, j in enumerate(jumps):
        w = ramp(t, j["off"] - .10, j["on"] + .10)
        c = c + (S[i + 1]["c"] - S[i]["c"]) * w[:, None]
        face = face + (S[i + 1]["face"] - S[i]["face"]) * ramp(t, j["off"] - .12, j["on"] + .06)
        stand = stand + (S[i + 1]["stand"] - S[i]["stand"]) * ramp(t, j["off"], j["on"])
    give = np.clip((stand - y) / .07, -.6, 1.4)             # 1 = at the bottom of a crouch
    give = np.where(rise > 0, -.35, give)
    give = spring(np.where(t < t0, 0, give), 7.5, .75)

    out = k.copy()
    w = ramp(t, t0, t0 + blend)
    A = lambda v: np.broadcast_to(np.asarray(v, float), (n,))
    out.h = k.h * (1 - ramp(t, t0, t0 + .08))[:, None] + np.stack([c[:, 0], y, c[:, 1]], -1) * ramp(t, t0, t0 + .08)[:, None]
    out.r["hips"] = mix(k.r["hips"], qm(qx([0, 1, 0], face), turn(6 * give + .35 * A(back), 0, .5 * A(roll))), w)
    bend = spring(9 * give + .65 * A(back), 6, .7)
    for i, f in zip((1, 2, 3), (.3, .35, .35)):
        out.r[f"spine{i}"] = mix(k.r[f"spine{i}"], turn(bend * f, A(twist) * f, .5 * A(roll) * f), w)
    nod = spring(-9 * give + A(look) - A(back), 5, .55)
    for bone, f in (("neck", .4), ("head", .6)):
        out.r[bone] = mix(k.r[bone], turn(nod * f, (A(turnh) - .5 * A(twist)) * f, -.5 * A(roll) * f), w)

    # ── the boots ──
    for s in "LR":
        fy, tip = np.full(n, now["foot"][s]), np.zeros(n)
        ball = np.stack([np.full(n, now["ball"][s][0]), np.full(n, flat), np.full(n, now["ball"][s][1])], -1)
        for i, j in enumerate(jumps):
            u = ramp(t, j["off"], j["on"])
            d = S[i + 1]["ball"][s] - S[i]["ball"][s]
            ball[:, 0] += d[0] * u
            ball[:, 2] += d[1] * u
            fy += (S[i + 1]["foot"][s] - S[i]["foot"][s]) * u
            tip = np.maximum(tip, keys([(j["off"] - .085, 0), (j["off"], UPT), (j["off"] + (j["on"] - j["off"]) * .5, UPT - 4), (j["on"], DNT), (j["on"] + .05, 0), (j["on"] + .06, 0)], t))
        ball[:, 1] += np.maximum(rise, 0) * .92 + .012 * (rise > 0)
        q = qm(qx([0, 1, 0], fy), qx([1, 0, 0], tip * RAD))
        ank = ball - qr(q, b.O["toe" + s])
        out.leg(s, ank, q, np.stack([np.sin(fy), 0 * fy + .1, np.cos(fy)], -1), w=ramp(t, t0, t0 + .08))
        # the toes stay flat on the grass while the heel goes up over them, and spring straight once they are off it
        up = np.zeros(n)
        for j in jumps:
            up = np.maximum(up, ramp(t, j["off"], j["off"] + .09) * (t < j["on"]) * 1.0)
        out.r["toe" + s] = mix(out.r["toe" + s], turn(-tip * (1 - up) * (1 - (rise > 0) * (tip < UPT - 8)), 0, 0), ramp(t, t0, t0 + .06))
    return out
