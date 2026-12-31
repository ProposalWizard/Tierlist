"""From a move's small file of numbers to a moving man.

A move says where the feet land and when, where the ball goes, and a few accents (an arm thrown out, a dropped
shoulder). Everything that makes it a body and not a puppet is worked out here, the same way for every move:
  - THE HIPS follow from the feet: he is a weight on a leg. He falls away from the foot on the grass and the next foot
    catches him (an upside-down pendulum, solved for the smoothest path). So he shifts his weight before he lifts a
    foot, and slows over a bent knee when he lands wide.
  - THE HEIGHT dips after each landing and never asks a leg to be longer than it is.
  - PELVIS AND CHEST lean into speeding up, slowing down and turning, and twist against the legs (sizes measured on our
    own captured runs, see README).
  - THE ARMS swing against the legs and hang on a chest that turned a moment ago, so hands trail.
  - A BOOT that meets the ball is moved until its real skin touches it (`snap`).
Accents are keys over that running layer; a key of None hands the part back to it.
"""
import importlib, os
import numpy as np
from body import body, BR, D2R, qrot, qmul, qinv, qaxis, euler, to_euler, frame_q, share, HERE
from solve import solve, foot_turn, lean_of, SX

RATE = 120                       # samples a second while working
G = 9.81
COM = 0.92                       # height of his weight over the grass, metres
PAD = 0.30                       # seconds worked out before and after the move, then cut off


# ── the words a move is written in ───────────────────────────────────────
def P(t0, t1, x, z, yaw=None, off=52, offt=0.13, land=-9, landt=0.07, load=1.0, roll=0.0, up=None, ball_first=False, wide=None, turn=0.0):
    """A boot on the grass from t0 to t1 with its middle at (x, z). yaw None = toes a little out. off = how far the heel
    peels before it leaves; land = the toes' lift as it lands (heel first); ball_first lands on the front of the foot. up / wide = how high and how far
    out the swing after it goes, when it has no V of its own. turn = degrees he pivots on the front of the foot meanwhile,
    or (degrees, from when, to when)."""
    return dict(k="P", t0=t0, t1=t1, x=x, z=z, yaw=yaw, off=off, offt=offt, land=land, landt=landt, load=load, roll=roll, up=up, bf=ball_first, wide=wide, turn=turn)


def V(t, x, y, z, yaw=None, pitch=None, roll=None):
    """A place the boot's middle (its sole) passes on the way from one landing to the next."""
    return dict(k="V", t=t, x=x, y=y, z=z, yaw=yaw, pitch=pitch, roll=roll)


def T(t, foot, part="in", tol=2.0):
    """A touch: this boot meets the ball at t (part: in, out, sole, laces, toe, heel; only for the words and the check)."""
    return dict(t=t, foot=foot, part=part, tol=tol)


def run(t, foot, x, z, heading=0.0, speed=4.0, steps=3, back=False, width=0.085, first=None):
    """The landings of a run: `foot` lands at t on (x, z) and he runs on along `heading` (degrees, + to his left) at
    `speed`; back = the steps BEFORE that one. Step times and lengths are a real runner's at that speed.
    `speed` may be (first step, last step) for a man who is still speeding up.
    → {"L": [...], "R": [...]} to add to a move's own landings (the given one included, unless first is False)."""
    v = np.linspace(*speed, steps) if isinstance(speed, tuple) else np.full(steps, float(speed))
    h = heading * D2R
    along, left = np.array([np.sin(h), np.cos(h)]), np.array([np.cos(h), -np.sin(h)])
    out = {"L": [], "R": []}
    mid = np.array([x, z]) - left * (width if foot == "L" else -width)
    at = 0.0
    for k in range(steps):
        f = foot if k % 2 == 0 else ("R" if foot == "L" else "L")
        step = float(np.interp(v[k], [1.5, 2.5, 3.35, 4.5, 6.4], [0.42, 0.36, 0.325, 0.265, 0.20]))
        stand = float(np.interp(v[k], [1.5, 2.5, 3.35, 4.5, 6.4], [0.34, 0.27, 0.21, 0.155, 0.115]))
        c = mid + left * (width if f == "L" else -width)
        if k > 0 or first is not False:
            out[f].append(P(t + at, t + at + stand, float(c[0]), float(c[1]), yaw=heading + (7 if f == "L" else -7), off=56, offt=min(0.13, stand * 0.75), land=-7))
        at += -step if back else step
        mid = mid + along * v[k] * (-step if back else step)
    for f in out:
        out[f].sort(key=lambda q: q["t0"])
    return out


def roll(t, x, z, heading, speed, secs=1.4, tau=1.5):
    """The ball after the last touch: it leaves (x, z) at t along `heading` at `speed` and slows on the grass. → ball keys"""
    h = heading * D2R
    out = []
    for dt in (0.0, 0.10, 0.22, 0.36, 0.54, 0.78, 1.08, secs):
        d = speed * tau * (1 - np.exp(-dt / tau))
        out.append((t + dt, x + np.sin(h) * d, z + np.cos(h) * d))
    return out


def feet(L, R, runs=()):
    """A move's own steps and any runs in or out, joined in time order."""
    out = {"L": list(L), "R": list(R)}
    for r in runs:
        for f in "LR":
            out[f] += r[f]
    for f in "LR":
        out[f].sort(key=lambda q: q.get("t0", q.get("t")))
    return out


# ── curves ───────────────────────────────────────────────────────────────
def spline(ts, vs, t, m0=None, m1=None):
    """A smooth curve through the keys (each key's slope is the parabola's through it and its neighbours); flat outside."""
    ts, vs = np.asarray(ts, float), np.asarray(vs, float)
    one = vs.ndim == 1
    if one:
        vs = vs[:, None]
    n = len(ts)
    t = np.asarray(t, float)
    if n == 1:
        out = np.repeat(vs, len(t), 0)
        return out[:, 0] if one else out
    h = np.diff(ts)
    d = np.diff(vs, axis=0) / h[:, None]
    m = np.zeros_like(vs)
    if n > 2:
        m[1:-1] = (d[:-1] * h[1:, None] + d[1:] * h[:-1, None]) / (h[1:] + h[:-1])[:, None]
        # a key that is the top or bottom of a curve is not run past
        turn = np.sign(d[:-1]) != np.sign(d[1:])
        lim = 1.6 * np.minimum(np.abs(d[:-1]), np.abs(d[1:]))
        m[1:-1] = np.where(turn, np.clip(m[1:-1], -lim, lim), m[1:-1])
    if m0 is not None:
        m[0] = m0
    if m1 is not None:
        m[-1] = m1
    i = np.clip(np.searchsorted(ts, t, "right") - 1, 0, n - 2)
    u = np.clip((t - ts[i]) / h[i], 0, 1)[:, None]
    H = h[i][:, None]
    out = (2 * u ** 3 - 3 * u ** 2 + 1) * vs[i] + (u ** 3 - 2 * u ** 2 + u) * H * m[i] + (-2 * u ** 3 + 3 * u ** 2) * vs[i + 1] + (u ** 3 - u ** 2) * H * m[i + 1]
    return out[:, 0] if one else out


def soft(x, sigma):
    """Blur over time (sigma in seconds), the ends held."""
    s = sigma * RATE
    if s <= 0.05:
        return x
    n = int(np.ceil(3.2 * s))
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / s) ** 2)
    k /= k.sum()
    y = np.asarray(x, float)
    one = y.ndim == 1
    if one:
        y = y[:, None]
    p = np.concatenate([np.repeat(y[:1], n, 0), y, np.repeat(y[-1:], n, 0)])
    o = np.stack([np.convolve(p[:, c], k, "valid") for c in range(y.shape[1])], 1)
    return o[:, 0] if one else o


def later(x, dt):
    """The same curve `dt` seconds later (what a part that trails does)."""
    n = len(x)
    i = np.arange(n) - dt * RATE
    i0 = np.clip(np.floor(i).astype(int), 0, n - 1)
    i1 = np.clip(i0 + 1, 0, n - 1)
    f = np.clip(i - np.floor(i), 0, 1)
    f = f if x.ndim == 1 else f[:, None]
    return x[i0] * (1 - f) + x[i1] * f


def ease(u):
    u = np.clip(u, 0, 1)
    return u * u * (3 - 2 * u)


def over(auto, keys, t):
    """Accents over the running layer: keys (t, values) with None where the running layer takes the part back."""
    if not keys:
        return auto
    ts = np.array([k[0] for k in keys], float)
    has = np.array([0.0 if k[1] is None else 1.0 for k in keys])
    val = [k for k in keys if k[1] is not None]
    if not val:
        return auto
    w = np.clip(spline(ts, has, t), 0, 1)
    vk = [np.array([np.nan if x is None else x for x in np.atleast_1d(np.array(k[1], dtype=object))], float) for k in val]
    out = auto.copy() if auto.ndim > 1 else auto[:, None].copy()
    for c in range(out.shape[1]):
        ks = [(k[0], v[c]) for k, v in zip(val, vk) if len(v) > c and not np.isnan(v[c])]
        if ks:
            a = spline([k[0] for k in ks], [k[1] for k in ks], t)
            out[:, c] = out[:, c] * (1 - w) + a * w
    return out if auto.ndim > 1 else out[:, 0]


# HOW BIG THE ACCENTS ARE (31 Dec 2026, "the animations look all over the place"). A man on the run hardly sinks for a trick: a dip of the
# shoulder, a small knee bend, his arms bent and by his sides. The moves were written for the training ground, larger than life; these
# bring every one of them back to a match. `LOUD = True` in a move file keeps it as written (the men you sell: they are meant to fall for it).
CALM = dict(crouch=0.22, dip=0.62, lean=0.62, roll=0.42, twist=0.72, add=0.7, look=0.7, arm=0.42, out=36.0, bend=74.0)


# our captured run's swinging foot (mocap.glb "run", 3.35 m/s): how far along, how high the boot's middle, its pitch
SWING = [(0.24, 0.08, 0.27, 78), (0.42, 0.25, 0.44, 108), (0.64, 0.52, 0.34, 80), (0.82, 0.78, 0.12, 26)]
STEP = [(0.30, 0.18, 0.62, 34), (0.55, 0.52, 1.0, 22), (0.80, 0.86, 0.55, 4)]


class Clip:
    """One move worked out on one body."""

    def __init__(self, mod, bd=None, snap=True):
        self.m = mod
        self.calm = {k: 1.0 for k in CALM} if getattr(mod, "LOUD", False) else CALM
        self.bd = bd or body()
        self.dur = mod.DUR
        self.t = np.arange(-PAD, mod.DUR + PAD + 1e-6, 1 / RATE)
        self.fix = {}
        self.ball_path()
        self.feet()
        if snap:
            for _ in range(4):
                if self.snap() < 0.0008:
                    break
                self.feet()
        self.hips()
        self.torso()
        if not getattr(mod, "LOUD", False) and getattr(mod, "PEEL", True):
            for _ in range(7):                                       # (light on his feet: a boot leaves before it drags his hips down)
                if not self.peel():
                    break
                self.feet()
                self.hips()
                self.torso()
        self.finish()

    def peel(self, sink=0.075, step=0.02, least=0.11):
        """A boot still down so far from him that his hips would have to sink more than `sink` for it: it comes down later or goes earlier."""
        t, y0, any_ = self.t, self.y0, False
        for sd in "LR":
            for q in self.foot[sd]["plants"]:
                if q["t1"] < 0 or q["t0"] > self.dur or q.get("landt", 0) > 9:
                    continue
                m = np.where((t >= q["t0"]) & (t <= q["t1"]) & (t >= 0) & (y0 - self.top[sd] > sink))[0]
                if not len(m) or q["t1"] - q["t0"] < least + step:
                    continue
                early, late = t[m[0]] - q["t0"], q["t1"] - t[m[-1]]
                if late <= early:
                    q["t1"] -= step
                else:
                    q["t0"] += step
                q["landt"], q["offt"] = min(q["landt"], (q["t1"] - q["t0"]) * 0.45), min(q["offt"], (q["t1"] - q["t0"]) * 0.6)
                any_ = True
        return any_

    # ── the ball ─────────────────────────────────────────────────────────
    def ball_path(self):
        """Keys (t, x, z) or (t, x, z, y): each stretch rolls and slows a little; `hold` stretches are carried by a boot (see feet)."""
        keys = [k if len(k) > 3 else (*k, BR) for k in self.m.BALL]
        t = self.t
        ts = np.array([k[0] for k in keys], float)
        X = np.array([[k[1], k[3], k[2]] for k in keys], float)
        out = np.zeros((len(t), 3))
        i = np.clip(np.searchsorted(ts, t, "right") - 1, 0, len(ts) - 2)
        h = ts[i + 1] - ts[i]
        u = (t - ts[i]) / h
        fr = np.minimum(0.45, 0.55 * h)
        uc = np.clip(u, 0, 1)
        f = (uc - fr * uc * uc / 2) / (1 - fr / 2)
        v0, v1 = 1 / (1 - fr / 2), (1 - fr) / (1 - fr / 2)
        f = np.where(u < 0, u * v0, np.where(u > 1, 1 + (u - 1) * v1, f))
        out = X[i] + (X[i + 1] - X[i]) * f[:, None]
        # a ball in the air: a proper arc between its keys
        a = 0.5 * G * (u * h) * (h - u * h)
        lift = (np.maximum(X[i, 1], X[i + 1, 1]) > BR + 0.03) & (u > 0) & (u < 1)
        out[:, 1] = np.where(lift, X[i, 1] + (X[i + 1, 1] - X[i, 1]) * u + a, X[i, 1] + (X[i + 1, 1] - X[i, 1]) * uc)
        # a kick is a few hundredths long, not an instant
        s = getattr(self.m, "BALL_SOFT", 0.012)
        self.ball = soft(out, s)
        self.ball[:, 1] = np.maximum(self.ball[:, 1], BR)

    def at(self, t):
        return int(round((t + PAD) * RATE))

    # ── the feet ─────────────────────────────────────────────────────────
    def face(self):
        return spline([k[0] for k in self.m.FACE], [k[1] for k in self.m.FACE], self.t) if getattr(self.m, "FACE", None) else np.zeros(len(self.t))

    def feet(self):
        self.foot = {}
        face = self.face()
        for s in "LR":
            self.foot[s] = self._foot(s, self.m.FEET[s], face)
        self.hold()

    def _foot(self, s, plan, face):
        t, bd = self.t, self.bd
        F = len(t)
        c = np.zeros((F, 3))
        r = np.zeros((F, 3))                     # pitch, yaw, roll
        toe, w, on = np.zeros(F), np.zeros(F), np.zeros(F, bool)
        bt = bd.boot[s]
        ctr = bt["centre"]
        flat = -bt["yaw"] * D2R
        unyaw = lambda v: qrot(qaxis([0, 1, 0], flat), v)
        heel, front = unyaw(bt["heel"] - ctr), unyaw(bt["ball"] - ctr)
        sx = SX[s]

        def posed(pt_local, yaw, pitch, roll, pivot_at):
            E = euler(pitch, yaw, roll)
            return pivot_at - qrot(E, pt_local)

        # every plant, exactly: heel down, flat, then the heel peels while the front of the boot stays put
        plants = [q for q in plan if q["k"] == "P"]
        ends = []
        for q in plants:
            yw = q["yaw"] if q["yaw"] is not None else float(np.interp((q["t0"] + q["t1"]) / 2, t, face)) + sx * 8
            q["_yaw"] = yw
            base = np.array([q["x"], 0.0, q["z"]])
            flat_e = euler(0, yw, q["roll"])
            hp, fp = base + qrot(flat_e, heel), base + qrot(flat_e, front)
            hp[1] = fp[1] = 0.0

            def pose(tt, q=q, yw=yw, hp=hp, fp=fp):
                tt = np.atleast_1d(np.asarray(tt, float))
                deg, a0, a1 = q["turn"] if isinstance(q["turn"], tuple) else (q["turn"], q["t0"] + q["landt"] * 0.6, q["t1"])
                spun = deg * ease((tt - a0) / max(0.05, a1 - a0))
                u = np.clip((tt - q["t0"]) / q["landt"], 0, 1)
                dn = q["land"] * (1 - u) ** 2
                if q["bf"]:
                    dn = abs(q["land"]) * (1 - u) ** 2
                v = np.clip((tt - (q["t1"] - q["offt"])) / q["offt"], 0, 1)
                upp = q["off"] * v ** 1.8
                ph = dn + upp
                rr = np.full(len(tt), q["roll"])
                yy = yw + spun
                a = posed(heel, yy, ph, rr, hp)
                b = posed(front, yy, ph, rr, fp)
                k = (ph >= 0)[:, None]
                return np.where(k, b, a), np.stack([ph, yy, rr], -1), np.maximum(ph, 0)
            q["_pose"] = pose
            m = (t >= q["t0"]) & (t <= q["t1"])
            if m.any():
                c[m], r[m], toe[m] = pose(t[m])
            on |= m
            ramp_i, ramp_o = 0.055, 0.075
            lw = ease((t - q["t0"]) / ramp_i) * (1 - ease((t - (q["t1"] - ramp_o)) / ramp_o)) * q["load"]
            w = np.maximum(w, np.where(m, lw, 0))
        # the swings between them
        order = sorted(plan, key=lambda q: q["t0"] if q["k"] == "P" else q["t"])
        eps = 1e-3
        for a, b in zip(plants[:-1], plants[1:]):
            vias = [q for q in order if q["k"] == "V" and a["t1"] < q["t"] < b["t0"]]
            c0, r0, _ = a["_pose"]([a["t1"] - eps, a["t1"]])
            c1, r1, _ = b["_pose"]([b["t0"], b["t0"] + eps])
            v0, w0 = (c0[1] - c0[0]) / eps, (r0[1] - r0[0]) / eps
            v1, w1 = (c1[1] - c1[0]) / eps, (r1[1] - r1[0]) / eps
            t0, t1 = a["t1"], b["t0"]
            D = c1[0] - c0[1]
            L = float(np.hypot(D[0], D[2]))
            tm, pm, am = [t0], [c0[1]], [r0[1]]
            y0, y1 = r0[1][1], r1[0][1]
            if not vias:
                up = a["up"]
                k = float(np.clip(L / 2.1, 0, 1.1)) if up is None else up
                fc = float(np.interp((t0 + t1) / 2, t, face)) * D2R
                wide = SX[s] * np.array([np.cos(fc), 0, -np.sin(fc)]) * (0.045 if a["wide"] is None else a["wide"])
                if k > 0.42:
                    for u, f, h, ph in SWING:
                        g = c0[1] + D * f + wide * np.sin(np.pi * u) ** 1.0
                        g[1] = h * k
                        tm.append(t0 + (t1 - t0) * u)
                        pm.append(g)
                        am.append([ph * (0.35 + 0.65 * k), y0 + (y1 - y0) * ease(f * 1.1), 0])
                else:
                    pk = 0.075 + 0.20 * k
                    for u, f, h, ph in STEP:
                        g = c0[1] + D * f + wide * np.sin(np.pi * u) ** 1.0
                        g[1] = h * pk
                        tm.append(t0 + (t1 - t0) * u)
                        pm.append(g)
                        am.append([ph, y0 + (y1 - y0) * ease(f), 0])
            else:
                yk = [(t0, y0)] + [(q["t"], q["yaw"]) for q in vias if q["yaw"] is not None] + [(t1, y1)]
                pk = [(t0, r0[1][0])] + [(q["t"], q["pitch"]) for q in vias if q["pitch"] is not None] + [(t1, r1[0][0])]
                rk = [(t0, r0[1][2])] + [(q["t"], q["roll"]) for q in vias if q["roll"] is not None] + [(t1, r1[0][2])]
                g = lambda ks, tt: float(np.interp(tt, [x[0] for x in ks], [x[1] for x in ks]))
                for q in vias:
                    off = self.fix.get((s, round(q["t"], 3)), np.zeros(3))
                    tm.append(q["t"])
                    pm.append(np.array([q["x"], q["y"], q["z"]]) + off)
                    am.append([g(pk, q["t"]), g(yk, q["t"]), g(rk, q["t"])])
            tm.append(t1)
            pm.append(c1[0])
            am.append(r1[0])
            m = (t > t0) & (t < t1)
            lim = 3.5
            v0c = v0 * min(1, lim / max(1e-6, np.linalg.norm(v0)))
            c[m] = spline(tm, np.array(pm), t[m], v0c, v1)
            r[m] = spline(tm, np.array(am), t[m], np.clip(w0, -900, 900), np.clip(w1, -900, 900))
            toe[m] = np.interp(t[m], [t0, t0 + 0.12], [r0[1][0] if r0[1][0] > 0 else 0, 0])
        # before the first plant and after the last: carried on from the swing's own ends
        f0, f1 = plants[0], plants[-1]
        for m, q, tt in ((t < f0["t0"], f0, f0["t0"]), (t > f1["t1"], f1, f1["t1"])):
            if m.any():
                a, b2, _ = q["_pose"]([tt])
                c[m], r[m] = a[0], b2[0]
                before = [v for v in order if v["k"] == "V" and (v["t"] < f0["t0"] if q is f0 and tt == f0["t0"] else v["t"] > f1["t1"])]
                if before:
                    ks = [(v["t"], [v["x"], v["y"], v["z"]], [v["pitch"] or 0, v["yaw"] if v["yaw"] is not None else b2[0][1], v["roll"] or 0]) for v in before] + [(tt, a[0], b2[0])]
                    ks.sort(key=lambda x: x[0])
                    ks = [(k0, np.asarray(p0, float) + self.fix.get((s, round(k0, 3)), 0), r0) for k0, p0, r0 in ks]
                    c[m] = spline([x[0] for x in ks], np.array([x[1] for x in ks]), t[m])
                    r[m] = spline([x[0] for x in ks], np.array([x[2] for x in ks]), t[m])
        # nothing under the grass: the lowest of the heel, the front and the (bent) toe is lifted to it
        E = euler(r[:, 0], r[:, 1], r[:, 2])
        tip = unyaw(bt["toe"] - ctr) - front
        tq = euler(-toe, 0, 0)
        low = np.min(np.stack([qrot(E, np.broadcast_to(heel, c.shape))[:, 1], qrot(E, np.broadcast_to(front, c.shape))[:, 1],
                               qrot(E, front + qrot(tq, np.broadcast_to(tip, c.shape)))[:, 1]], 0), 0) + c[:, 1]
        c[:, 1] += np.where(on, 0, np.maximum(0, 0.004 - low))
        return dict(c=c, r=r, toe=toe, w=w, on=on, plants=plants)

    def ankle(self, s):
        """The ankle's place from the boot's middle and turn."""
        bd, f = self.bd, self.foot[s]
        E = foot_turn(bd, s, f["r"])
        return f["c"] - qrot(E, bd.boot[s]["centre"] - bd.boot[s]["ankle"])

    def boot_points(self, s, i):
        """The boot's real skin at sample i (it hardly bends, so it moves as one)."""
        bd, f = self.bd, self.foot[s]
        E = foot_turn(bd, s, f["r"][i:i + 1])[0]
        A = f["c"][i] - qrot(E, bd.boot[s]["centre"] - bd.boot[s]["ankle"])
        return A + qrot(E, bd.g["P"][bd.boot[s]["verts"]] - bd.boot[s]["ankle"])

    def snap(self):
        """Move each touching boot (its key at that moment) until its skin just meets the ball."""
        worst = 0.0
        for q in getattr(self.m, "TOUCHES", []):
            i = self.at(q["t"])
            p = self.boot_points(q["foot"], i)
            d = self.ball[i] - p
            n = np.linalg.norm(d, axis=1)
            k = int(n.argmin())
            gap = n[k] - (BR - (getattr(self.m, "PRESS", 0.010) if q["part"] == "sole" else 0.002))      # a sole presses: a taller man's still reaches
            key = (q["foot"], round(q["t"], 3))
            if not any(v["k"] == "V" and abs(v["t"] - q["t"]) < 1e-6 for v in self.m.FEET[q["foot"]]):
                continue
            move = d[k] / n[k] * gap
            move[1] *= 0.35                                       # mostly along the grass
            self.fix[key] = self.fix.get(key, np.zeros(3)) + move
            worst = max(worst, abs(gap))
        return worst

    def hold(self):
        """HOLD (t0, t1, foot, mode): the ball goes with that boot. "sole": it rolls under it at half the boot's speed;
        "boot": it stays against the boot, and is at its own key's place when the boot lets it go at t1."""
        for t0, t1, s, mode in getattr(self.m, "HOLD", []):
            a, b = self.at(t0), self.at(t1)
            f = self.foot[s]
            start = self.ball[a].copy()
            k = 0.5 if mode == "sole" else 1.0
            mv = (f["c"][a:b + 1] - f["c"][a]) * k
            mv[:, 1] = 0
            if mode == "boot":
                mv = mv + (self.ball[b] - start - mv[-1]) * ease(np.linspace(0, 1, b - a + 1))[:, None]
            self.ball[a:b + 1] = start + mv

    # ── his weight ───────────────────────────────────────────────────────
    def hips(self):
        t = self.t
        N, dt = len(t), 1 / RATE
        ref = np.zeros((N, 2))
        W = np.zeros(N)
        for s in "LR":
            f = self.foot[s]
            for q in f["plants"]:
                m = (t >= q["t0"]) & (t <= q["t1"])
                if not m.any():
                    continue
                u = np.clip((t[m] - q["t0"]) / max(0.05, q["t1"] - q["t0"]), 0, 1)
                y = q["_yaw"] * D2R
                roll = -0.05 + 0.13 * u                             # pressure runs from the heel to the front of the foot
                pt = np.array([q["x"], q["z"]]) + np.stack([np.sin(y) * roll - SX[s] * 0.012, np.cos(y) * roll], -1)
                ref[m] += pt * f["w"][m][:, None]
                W[m] += f["w"][m]
        has = W > 0.02
        ref[has] /= W[has][:, None]
        W = np.minimum(W, 1.0)
        w2 = G / COM
        lead = self.lead = self._lead()
        v0, v1 = np.array(self.m.V_IN, float), np.array(self.m.V_OUT, float)
        keys = getattr(self.m, "HIPS", [])
        D3 = np.zeros((N - 3, N))
        for i in range(N - 3):
            D3[i, i:i + 4] = [-1, 3, -3, 1]
        D2 = np.zeros((N, N))
        for i in range(1, N - 1):
            D2[i, i - 1:i + 2] = [1, -2, 1]
        D2[0], D2[-1] = D2[1], D2[-2]
        D2 /= dt * dt
        I = np.eye(N)
        ws = getattr(self.m, "STIFF", 1.0)
        c = np.zeros((N, 2))
        for ax in range(2):
            A = [D3 / dt ** 3 * 0.0011, (I - D2 / w2) * (W * 1.0 * ws)[:, None], D2 / w2 * ((1 - W) * 0.55)[:, None]]
            B = [np.zeros(N - 3), ref[:, ax] * W * ws, np.zeros(N)]
            e = np.zeros((2, N))
            n = int(0.10 * RATE)
            e[0, 0], e[0, n] = -1 / (n * dt), 1 / (n * dt)
            e[1, -1 - n], e[1, -1] = -1 / (n * dt), 1 / (n * dt)
            A.append(e * 6)
            B.append(np.array([v0[ax], v1[ax]]) * 6)
            for k in keys:
                val = k[1 + ax]
                if val is None:
                    continue
                r = np.zeros((1, N))
                r[0, self.at(k[0])] = 1
                g = (k[3] if len(k) > 3 else 4.0)
                A.append(r * g)
                B.append(np.array([val + lead[self.at(k[0]), ax]]) * g)
            c[:, ax] = np.linalg.lstsq(np.vstack(A), np.concatenate(B), rcond=None)[0]
        self.com, self.press, self.W = c, ref, W
        self.vel = np.gradient(c, dt, axis=0)
        self.acc = soft(np.gradient(self.vel, dt, axis=0), 0.02)
        self.hx = c - lead

    def _lead(self):
        """How far his weight sits ahead of (or beside) the hip bone, from how the chest leans."""
        ch = getattr(self.m, "CHEST", [])
        n = len(self.t)
        p, r = np.full(n, 18.0), np.zeros(n)
        a = over(np.stack([p, np.zeros(n), r], -1), ch, self.t)
        f = self.face() * D2R
        fw, sd = 0.20 * np.sin(a[:, 0] * D2R), -0.20 * np.sin(a[:, 2] * D2R)
        return soft(np.stack([np.sin(f) * fw + np.cos(f) * sd, np.cos(f) * fw - np.sin(f) * sd], -1), 0.03)

    # ── the rest of him ──────────────────────────────────────────────────
    def torso(self):
        t, m = self.t, self.m
        n = len(t)
        face = self.face()
        fr = face * D2R
        hd = np.stack([np.sin(fr), np.cos(fr)], -1)
        left = np.stack([np.cos(fr), -np.sin(fr)], -1)
        FL, FR = self.foot["L"], self.foot["R"]
        s = soft(np.sum((FR["c"] - FL["c"])[:, [0, 2]] * hd, -1), 0.02)     # + = right foot ahead
        s = np.clip(s, -1.0, 1.0)
        wl = soft(FL["w"] - FR["w"], 0.035)
        a = soft(self.acc, 0.085)
        speed = soft(np.linalg.norm(self.vel, axis=1), 0.1)
        lp = np.degrees(np.arctan(np.sum(a * hd, -1) / G)) * getattr(m, "LEAN", 0.75)
        lr = -np.degrees(np.arctan(np.sum(a * left, -1) / G)) * getattr(m, "LEAN", 0.75)
        lp, lr = np.clip(lp, -14, 20), np.clip(lr, -24, 24)
        tw = getattr(m, "TWIST", 1.0)
        base = 12.5 + 1.9 * speed
        pel = np.stack([4.5 + 0.35 * lp + 0.10 * base, face + tw * 7 * later(s, 0.06), 5.5 * later(wl, 0.05) + 0.45 * lr], -1)
        che = np.stack([base + lp, face - tw * 15 * s, -3.5 * wl + lr], -1)
        K, loud = self.calm, getattr(m, "LOUD", False)
        pel = over(pel, getattr(m, "PELVIS", []), t)
        pel = pel + over(np.zeros((n, 3)), getattr(m, "PELVIS_ADD", []), t) * K["add"]
        che = over(che, getattr(m, "CHEST", []), t)
        if not loud:
            lean = np.array([K["lean"], K["twist"], K["roll"]])
            mid = np.stack([np.full(n, 16.0), face, np.zeros(n)], -1)
            che = mid + (che - mid) * lean
        che = che + over(np.zeros((n, 3)), getattr(m, "CHEST_ADD", []), t)
        pel, che = soft(pel, 0.016), soft(che, 0.018)
        ahead = np.concatenate([face[int(0.09 * RATE):], np.repeat(face[-1:], int(0.09 * RATE))])
        look = spline([k[0] for k in m.LOOK], [k[1] for k in m.LOOK], t) if getattr(m, "LOOK", None) else np.full(n, 0.0)
        look = look * K["look"]
        hed = np.stack([look, ahead + 0.12 * (che[:, 1] - face), 0.22 * che[:, 2]], -1)
        hed = soft(over(hed, getattr(m, "HEAD", []), t), 0.022)
        self.pel, self.che, self.hed = pel, che, hed
        # the hips' height: standing height, the move's own crouch, a dip after every landing
        y = np.full(n, self.bd.hipsY + 0.004)
        y = y + (spline([k[0] for k in m.CROUCH], [k[1] for k in m.CROUCH], t) * K["crouch"] if getattr(m, "CROUCH", None) else -0.02)
        dip = getattr(m, "DIP", 0.045) * K["dip"]
        for f in (FL, FR):
            prev = None
            for q in f["plants"]:
                far = 1.0 if prev is None else float(np.clip(np.hypot(q["x"] - prev["x"], q["z"] - prev["z"]) / 1.6, 0.25, 1.15))
                u = np.clip((t - q["t0"]) / 0.075, 0, None)
                y -= dip * far * q["load"] * u * np.exp(1 - u) * (t >= q["t0"])
                y += 0.4 * dip * far * ease((t - (q["t1"] - 0.10)) / 0.16) * (1 - ease((t - q["t1"] - 0.06) / 0.16)) * q["load"]
                prev = q
        y = soft(y, 0.022)
        self.y0 = y.copy()
        # never higher than a planted leg reaches
        reach = getattr(m, "REACH", 0.972)
        self.top = {}
        for it in range(26):
            top = np.full(n, 9.0)
            H = np.stack([self.hx[:, 0], y, self.hx[:, 1]], -1)
            pq = lean_of(pel)
            for sd in "LR":
                j = H + qrot(pq, self.bd.rP["thigh" + sd] - self.bd.rP["hips"])
                A = self.ankle(sd)
                Lm = reach * (self.bd.L["thigh" + sd] + self.bd.L["shin" + sd])
                dd = np.minimum((j[:, 0] - A[:, 0]) ** 2 + (j[:, 2] - A[:, 2]) ** 2, (0.94 * Lm) ** 2)
                lim = A[:, 1] + np.sqrt(Lm * Lm - dd) - (j[:, 1] - y)
                on = self.foot[sd]["on"]
                if not it:
                    self.top[sd] = np.where(on, lim, 9.0)
                top = np.where(on, np.minimum(top, lim), top)
            bad = y > top
            if not bad.any():
                break
            y = np.minimum(y, top - 0.0004)
            y = np.minimum(soft(y, 0.020), soft(y, 0.008)) if it < 22 else y
        self.y = y
        self.arms(s, speed)

    def arms(self, s, speed):
        t, m = self.t, self.m
        n = len(t)
        k = np.clip(speed / 3.0, 0.35, 1.25) * getattr(m, "SWING_ARMS", 1.0)
        s = later(s, 0.02)
        auto = {}
        for sd, sg, amp in (("L", 1, 31), ("R", -1, 28)):
            f = -7 + sg * amp * s * k
            auto[sd] = np.stack([f, 11 + 0.10 * np.maximum(f, 0) + 0.18 * np.maximum(-f, 0) + 3 * k, 12 + 0.25 * np.minimum(f, 0), 101 + 0.20 * np.maximum(f, 0) - 0.05 * np.maximum(-f, 0)], -1)
        self.arm = {}
        for sd in "LR":
            a = over(auto[sd], getattr(m, "ARM_" + sd, []), t)
            if not getattr(m, "LOUD", False):
                a = auto[sd] + (a - auto[sd]) * self.calm["arm"]
                a[:, 1] = np.minimum(a[:, 1], self.calm["out"])       # never out like a wing
                a[:, 3] = np.maximum(a[:, 3], self.calm["bend"])      # elbows bent, hands by the waist
            self.arm[sd] = soft(a, 0.024)

    def finish(self):
        """Put it together, cut the ends off and keep it at 60 a second."""
        t, m = self.t, self.m
        n = len(t)
        H = np.stack([self.hx[:, 0], self.y, self.hx[:, 1]], -1)
        ps = {"hips": H, "pelvis": self.pel, "chest": self.che, "head": self.hed}
        for s in "LR":
            f = self.foot[s]
            pos = self.ankle(s)
            if not getattr(m, "LOUD", False):                       # a boot in the air comes in with him: never further off than the leg is long
                j = H + qrot(lean_of(self.pel), self.bd.rP["thigh" + s] - self.bd.rP["hips"])
                v, Lm = pos - j, 0.996 * (self.bd.L["thigh" + s] + self.bd.L["shin" + s])
                d = np.linalg.norm(v, axis=1, keepdims=True)
                away = np.min([np.abs(t - q["t"]) for q in getattr(m, "TOUCHES", []) if q["foot"] == s] or [np.full(n, 9.0)], 0)[:, None]
                w = np.clip((away - 0.05) / 0.07, 0, 1)                  # (on the ball it is where the ball is)
                pos = np.where(d > Lm, pos + (j + v * Lm / d - pos) * w, pos)
            ps["foot" + s] = {"pos": pos, "rot": f["r"], "toe": f["toe"]}
            ky = 0.62 * f["r"][:, 1] + 0.38 * self.pel[:, 1]
            ko = getattr(m, "KNEE_" + s, None)
            if ko:
                ky = ky + SX[s] * spline([q[0] for q in ko], [q[1] for q in ko], t)
            ky = soft(ky, 0.02) * D2R
            # a leg folded behind him still bends forward: the pole tips up as the thigh lifts
            ps["knee" + s] = np.stack([np.sin(ky), np.zeros(n), np.cos(ky)], -1)
        # arms hang on the chest as it was a moment ago
        drag = getattr(m, "DRAG", 0.045)
        che = lean_of(self.che)
        old = lean_of(np.stack([later(self.che[:, i], drag) for i in range(3)], -1))
        back = qmul(qinv(che), share(qmul(old, qinv(che)), 0.8))
        back = qmul(back, che)
        for s in "LR":
            ps["arm" + s] = self._drag(self.arm[s], back, s)
            o = self.arm[s][:, 1]
            up = 0.22 * np.maximum(0, o - 35)
            ps["sh" + s] = np.stack([np.zeros(n), np.zeros(n), SX[s] * up], -1)
            wr = soft(np.gradient(self.arm[s][:, 0] + 0.6 * self.arm[s][:, 3], 1 / RATE), 0.03)
            ps["hand" + s] = np.stack([np.clip(-later(wr, 0.03) * 0.022, -16, 16), np.zeros(n), np.zeros(n)], -1)
        ps["armL"], ps["armR"] = ps["armL"], ps["armR"]
        self.ps = ps
        self.loc, self.hipsT, self.Q, self.Pw = solve(self.bd, ps)
        if self.hands():
            self.loc, self.hipsT, self.Q, self.Pw = solve(self.bd, ps)
        a, b = self.at(0), self.at(self.dur)
        self.a, self.b = a, b

    def hands(self):
        """HAND_L / HAND_R (t0, t1, x, z): that palm is on the grass at (x, z) from t0 to t1 and stays there, as a boot does;
        the arm reaches for it a moment before and lets go a moment after. A list [(t, x, z) ...] in place of x, z is a palm
        that drags along with him as he slides."""
        bd, t, any_ = self.bd, self.t, False
        base = qmul(self.Q["spine3"], qinv(np.broadcast_to(bd.rQ["spine3"], self.Q["spine3"].shape)))
        from solve import arm_dirs
        for s in "LR":
            for q in getattr(self.m, "HAND_" + s, []):
                any_ = True
                t0, t1 = q[:2]
                way = q[2] if isinstance(q[2], list) else [(t0, *q[2:4]), (t1, *q[2:4])]
                x, z = (spline([k[0] for k in way], [k[i] for k in way], t) for i in (1, 2))
                w = ease((t - (t0 - 0.16)) / 0.16) * (1 - ease((t - t1) / 0.18))
                S = self.Pw["arm" + s]
                L1 = np.linalg.norm(bd.rP["fore" + s] - bd.rP["arm" + s])
                L2 = np.linalg.norm(bd.rP["hand" + s] - bd.rP["fore" + s])
                W = np.stack([x, np.full(len(t), 0.052), z], -1)
                v = W - S
                d = np.linalg.norm(v, axis=-1)
                al = v / d[:, None]
                d = np.minimum(d, 0.985 * (L1 + L2))
                c = np.clip((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)
                yw = self.che[:, 1] * D2R                          # the elbow points out and back
                out = SX[s] * np.stack([np.cos(yw), np.zeros(len(t)), -np.sin(yw)], -1)
                pole = 0.7 * out - np.stack([np.sin(yw), np.zeros(len(t)), np.cos(yw)], -1)
                pp = pole - al * np.sum(pole * al, -1, keepdims=True)
                pp /= np.maximum(1e-6, np.linalg.norm(pp, axis=-1, keepdims=True))
                El = S + al * (L1 * c)[:, None] + pp * (L1 * np.sqrt(1 - c * c))[:, None]
                En = S + al * d[:, None]
                inv = qinv(base)
                unit = lambda a: a / np.maximum(1e-9, np.linalg.norm(a, axis=-1, keepdims=True))
                di, fi = qrot(inv, unit(El - S)), qrot(inv, unit(En - El))
                d0, _, f0, _ = arm_dirs(self.ps["arm" + s], s)
                dm, fm = unit(d0 * (1 - w)[:, None] + di * w[:, None]), unit(f0 * (1 - w)[:, None] + fi * w[:, None])
                self.ps["arm" + s] = self._angles(dm, fm, s)
                # the wrist bends back until the palm is flat, the fingers pointing away from him, the thumb on the inside
                at = lambda n: bd.fk({}, bd.T[bd.b["hips"]][None], all_nodes=True)[1][bd.idx[n]][0]
                side = "Left" if s == "L" else "Right"
                wrist = bd.rP["hand" + s]
                fing = unit(v * [1, 0, 1] / np.maximum(1e-6, d)[:, None] + 0.35 * out)
                thumb = SX[s] * np.stack([-fing[:, 2], np.zeros(len(t)), fing[:, 0]], -1)
                flat = frame_q(at(side + "HandMiddle1") - wrist, at(side + "HandThumb1") - wrist, fing, thumb)
                _, _, fo, fb = arm_dirs(self.ps["arm" + s], s)
                fd = qmul(base, frame_q(wrist - bd.rP["fore" + s], np.array([0, 0, 1.0]), fo, fb))
                q0, hr = euler(*np.moveaxis(self.ps["hand" + s], -1, 0)), qmul(qinv(fd), flat)
                self.ps["hand" + s] = to_euler(qmul(share(qmul(hr, qinv(q0)), w[:, None]), q0))
        return any_

    def _angles(self, d, f, s):
        """The upper arm's and the forearm's directions (in the chest's frame) → fwd, out, twist, bend."""
        o, fw = np.arcsin(np.clip(SX[s] * d[:, 0], -1, 1)), np.arctan2(d[:, 2], -d[:, 1])
        be = np.arccos(np.clip(np.sum(d * f, -1), -1, 1))
        b = f - d * np.sum(d * f, -1, keepdims=True)
        b /= np.maximum(1e-9, np.linalg.norm(b, axis=-1, keepdims=True))
        b0 = np.stack([np.zeros_like(fw), np.sin(fw), np.cos(fw)], -1)
        tw = np.arctan2(np.sum(np.cross(b0, b) * d, -1), np.sum(b0 * b, -1)) * SX[s]
        return np.stack([fw, o, tw, be], -1) / D2R

    def _drag(self, a, back, s):
        """Turn an arm's angles by a small turn of the chest (in the chest's own frame), and read the angles again."""
        from solve import arm_dirs
        d, bf, fore, fb = arm_dirs(a, s)
        d2, f2 = qrot(back, d), qrot(back, fore)
        o, fw = np.arcsin(np.clip(SX[s] * d2[:, 0], -1, 1)), np.arctan2(d2[:, 2], -d2[:, 1])
        b = f2 - d2 * np.sum(d2 * f2, -1, keepdims=True)
        b /= np.maximum(1e-9, np.linalg.norm(b, axis=-1, keepdims=True))
        b0 = np.stack([np.zeros_like(fw), np.sin(fw), np.cos(fw)], -1)
        tw = np.arctan2(np.sum(np.cross(b0, b) * d2, -1), np.sum(b0 * b, -1)) * SX[s]
        return np.stack([fw / D2R, o / D2R, tw / D2R, a[:, 3]], -1)

    # ── what the drawer, the checker and the file writer use ─────────────
    def frames(self, fps=60):
        """(local turns, hips, ball, times) cut to the move, `fps` a second."""
        step = RATE // fps
        ix = np.arange(self.a, self.b + 1, step)
        return {k: v[ix] for k, v in self.loc.items()}, self.hipsT[ix], self.ball[ix], self.t[ix]

    def spin(self, ball):
        """The ball's turn as it rolls along its path."""
        q = np.zeros((len(ball), 4))
        q[0] = [0, 0, 0, 1]
        for i in range(1, len(ball)):
            d = ball[i] - ball[i - 1]
            l = float(np.hypot(d[0], d[2]))
            q[i] = q[i - 1] if l < 1e-7 else qmul(qaxis([d[2] / l, 0, -d[0] / l], l / BR), q[i - 1])
        return q


def load(name):
    import sys
    p = os.path.join(HERE, "moves")
    if p not in sys.path:
        sys.path.insert(0, p)
    mod = importlib.import_module(name)
    return importlib.reload(mod)


def names():
    return sorted(f[:-3] for f in os.listdir(os.path.join(HERE, "moves")) if f.endswith(".py") and not f.startswith("_"))
