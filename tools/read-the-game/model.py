"""Football sense, in numbers. numpy only. Two things are learned from real football, nothing is guessed:
 - how often a shot from a spot goes in: the weights fitted on Wyscout's 45,287 real shots (data/realmoments README)
 - which team-mate a professional gives it to: fitted on 255 real last passes in professional matches (choice.py). On passes it
   had not seen it named the real man first time 44 times in 100, in its first two 66 times; luck gives 13.
Pitch metres: x 0..68 from the attack's left touchline, y from the attacked goal line. The goal mouth is x 30.34..37.66."""
import json, os, numpy as np
REPO = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + "/../.."); G0, G1, GX = 30.34, 37.66, 34.0
W = (3.2513, -2.0252, 0.2372, -0.956)
PICK = np.array([-0.702, -0.024, 0.707, -0.124, 1.101, 0.009, 0.504]); MU = np.array([0.4851, 0.6411, 1.2964, -0.4603, -3.5485, -0.3036, 0.3575]); SD = np.array([0.542, 0.3435, 0.4896, 0.8556, 0.9942, 0.584, 0.4295])

class Moment:
    def __init__(s, m, t):
        s.m, s.id = m, m["id"]; s.ball = np.array(t["ball"], float).reshape(-1, 3); n = len(s.ball); s.t0, s.dt = t["t0"], t["dt"]
        s.side = [r[0] for r in t["men"]]; s.name = [str(r[1]) for r in t["men"]]; s.men = np.array([r[2:2 + 2 * n] for r in t["men"]], float).reshape(-1, n, 2)
        s.keeper = next((i for i, q in enumerate(s.side) if q == "keeper"), None); s.you = next((i for i, q in enumerate(s.side) if q == "you"), None)
        s.att = [i for i, q in enumerate(s.side) if q in ("you", "mate")]; s.opp = [i for i, q in enumerate(s.side) if q == "opp"]; s.n = n
    def at(s, t):                                   # everybody, t seconds from the first frame
        f = min(max(t / s.dt, 0), s.n - 1); i = min(int(f), s.n - 2); f -= i; return s.men[:, i] * (1 - f) + s.men[:, i + 1] * f, s.ball[i] * (1 - f) + s.ball[i + 1] * f
    def speed(s, t, h=.2):
        a, _ = s.at(t - h); b, _ = s.at(t + h); return (b - a) / (min(t + h, (s.n - 1) * s.dt) - max(t - h, 0))
def load():
    R = REPO + "/data/realmoments/"; T = json.load(open(R + "tracks.json"))["tracks"]
    return [Moment(m, T[m["id"]]) for m in json.load(open(R + "tracked.json"))["moments"] if m["id"] in T and len(T[m["id"]]["men"]) >= 20]

def mouth(p):                                       # the angle the goal mouth takes up, and its two edges, seen from p (..., 2)
    p = np.asarray(p, float); y = np.maximum(p[..., 1], .3); a0 = np.arctan2(G0 - p[..., 0], y); a1 = np.arctan2(G1 - p[..., 0], y); return a1 - a0, a0, a1
def spot(p, head=False):                            # real shots from this spot: how often they go in
    p = np.asarray(p, float); d = np.maximum(np.hypot(p[..., 0] - GX, p[..., 1]), 1.5); z = W[0] + W[1] * np.log(d) + W[2] * mouth(p)[0] + (W[3] if head else 0); return 1 / (1 + np.exp(-z))
def hidden(p, men, body=.55):                       # the share of the goal mouth hidden behind men. p (n,2), men (n,k,2) or (k,2)
    p = np.atleast_2d(np.asarray(p, float)); men = np.broadcast_to(men, (len(p),) + men.shape[-2:]) if men.ndim == 2 else men
    w, a0, _ = mouth(p); g = (np.arange(24) + .5) / 24; ray = a0[:, None] + w[:, None] * g; dx = men[..., 0] - p[:, None, 0]; dy = p[:, None, 1] - men[..., 1]; d = np.hypot(dx, dy)
    a = np.arctan2(dx, np.maximum(dy, 1e-6)); half = np.arcsin(np.clip(body / np.maximum(d, body), 0, 1)); front = (dy > .1) & (men[..., 1] > -.5)
    return ((np.abs(ray[:, :, None] - a[:, None, :]) < half[:, None, :]) & front[:, None, :]).any(2).mean(1)
def shot(p, opp, head=False):                       # a shot from p with these defenders about: bodies in the way, a man at his feet
    p = np.atleast_2d(np.asarray(p, float)); o = opp if opp.ndim == 3 else np.broadcast_to(opp, (len(p),) + opp.shape); near = np.sqrt(((o - p[:, None]) ** 2).sum(-1)).min(1)
    return spot(p, head) * (1 - .78 * hidden(p, o)) * (1 - .45 * np.clip((2.2 - near) / 1.7, 0, 1))
def ground(t, react=.4, acc=5., top=6.6):           # metres a man covers in t seconds from a standing start
    u = np.maximum(0, t - react); tv = top / acc; return np.where(u < tv, .5 * acc * u * u, .5 * acc * tv * tv + top * (u - tv))
def lane(a, b, men, speed, high=False, reach=.6):   # each man (..., 2): how many metres to spare he has in getting to the ball (above 0 = he gets there)
    D = float(np.hypot(*(b - a))); u = np.linspace(.08, 1, 24); u = u[-3:] if high else u; q = a + (b - a) * u[:, None]; d = np.sqrt(((men[..., None, :] - q) ** 2).sum(-1)); return (ground(D * u / speed) + reach - d).max(-1)
def choices(m, t, by, opp=None, grid=None, k=None):
    """What the man on the ball can see. Each team-mate: how much a professional would like that pass. With grid (n,2): opponent k tried at n places -> (n,) likings."""
    men, ball = m.at(t); vel = m.speed(t); opp = men[m.opp] if opp is None else opp; gk = men[m.keeper] if m.keeper is not None else np.array([GX, 0.]); a = ball[:2]; line = np.sort(np.r_[opp[:, 1], gk[1]])[1]; out = []
    N = 1 if grid is None else len(grid); O = np.repeat(opp[None], N, 0)
    if grid is not None: O[:, k] = grid
    for j in m.att:
        if j == by: continue
        p = men[j]; D = float(np.hypot(*(p - a)))
        if D < 3 or D > 40: continue
        off = bool(p[1] < line - .3 and p[1] < a[1] - .3 and p[1] < 52); b = np.clip(p + vel[j] * min(.6, D / 14), [.5, .8], [67.5, 104]); sp = min(18, 8 + .4 * D)
        ob = np.sqrt(((O - b) ** 2).sum(-1)).min(1); g = lane(a, b, O, sp).max(1); h = lane(a, b, O, min(sp, 13), True).max(1) + .7 if D > 11 else 9; ln = np.minimum(g, h); v = shot(np.repeat(b[None], N, 0), O)
        F = np.stack([np.full(N, np.log(D / 12)), np.full(N, abs(np.log(D / 12))), np.minimum(ob, 5) / 3, np.clip(ln, -3, 1.5) / 2, np.log(v + .004), np.full(N, (a[1] - b[1]) / D), np.full(N, min(-vel[j][1], 7) / 5)], 1)
        out.append(dict(man=j, at=b, off=off, like=((F - MU) / SD) @ PICK, lane=ln, open=ob, worth=v))
    return out
