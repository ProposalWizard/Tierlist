"""The pitch, from 1 v 1 to 11 v 11, many matches at once. Rules in plain English: RULES.md.
Only numpy. Nothing in here rewards anybody: it reports what happened, the learning file decides what is good.
The same players' brain works in every stage: what a player sees always has the same shape, and an empty place is filled with zeros."""
import numpy as np

DT, SUB = 1 / 30, 6          # physics 30 a second; every player decides 5 times a second
VMAX, VBALL, ACC = 6.5, 5.4, 16.0
R, REACH, HEAD = 0.42, 0.8, 1.9      # body radius; a loose ball this near, and below this height, is his
G, RB = 9.8, 0.11            # gravity, ball radius
BAR = 2.44                   # height of every crossbar
BAR_HIT = 0.20               # the ball's middle this near the middle of the bar or the post: it hits it
SHOT_V, PASS_MAX, PASS_IN = 21.0, 21.0, 7.0   # speed of a hard kick, of the longest pass, and of a pass when it arrives
DRAG, ROLL = 0.6, 2.0        # how the ball slows on the grass
FRESH, CONTROL, TRAP = 0.2, 0.3, 16.0
TACKLE, TREACH, DOWN = 4.0, 1.6, 1.0
EMPTY, FULL, SLOW, FLAT = 8.0, 6.0, 2.5, .6    # the battery
AIM_PASS, AIM_SHOT, AIM_UP = .05, .08, .022    # how far off a kick goes, in radians (3 and 4.5 degrees to the side, 1.3 up or down)
KREACH, KHEAD, KTRAP, KHOLD = 1.5, 2.5, 19.0, 1.5     # a keeper in his own box: reach, height, the fastest ball he can hold, how long he is safe with it
LOFT = np.radians([0, 5, 10, 14, 18, 22, 27, 33]).astype(np.float32)
N_MOVE, N_KICK, N_AIM, N_LOFT = 9, 5, 24, 8   # kicks: 0 keep it, 1 / 2 pass to the nearest / second nearest team-mate, 3 pass to the nearest man well ahead, 4 hard kick (aimed)
AHEAD = 5.0                  # "well ahead" = this much nearer to their goal line
FAR = 1e4
_v = np.linspace(PASS_IN, PASS_MAX, 80)
_x = ((_v - PASS_IN) - ROLL / DRAG * np.log((DRAG * _v + ROLL) / (DRAG * PASS_IN + ROLL))) / DRAG
ANG = np.arange(8) * np.pi / 4
MOVES = np.concatenate([[[0, 0]], np.stack([np.cos(ANG), np.sin(ANG)], 1)]).astype(np.float32)
AA = np.arange(N_AIM) * 2 * np.pi / N_AIM
AIMS = np.stack([np.cos(AA), np.sin(AA)], 1).astype(np.float32)
# places in the team, attacking right: share of the way from the middle to the end and to the side
F5 = [[-.95, 0], [-.45, -.45], [-.45, .45], [.12, -.3], [.3, .3]]
F11 = [[-.96, 0], [-.55, -.72], [-.62, -.25], [-.62, .25], [-.55, .72], [-.12, -.42], [-.22, 0], [-.12, .42], [.32, -.62], [.38, 0], [.32, .62]]      # 4-3-3
B3 = [[-.45, 0], [0, -.35], [0, .35]]
STAGES = {
    '1v1':   dict(k=1, L=24., W=16., goal=4., secs=60, place=[[-.4, 0]], tackle=1.5),
    'bar':   dict(k=1, L=40., W=26., goal=5., secs=4, place=[[0, 0]], drill=True),
    '3v3':   dict(k=3, L=40., W=26., goal=5., secs=60, place=B3),
    'dark':  dict(k=3, L=40., W=26., goal=5., secs=60, place=B3, see=6.),
    '5v5':   dict(k=5, L=52., W=34., goal=6., secs=60, place=F5, keeper=True, zone=13., box=(8., 6.), shift=(.45, .25)),
    '11v11': dict(k=11, L=84., W=54., goal=7.32, secs=120, place=F11, keeper=True, zone=13., box=(12., 11.), shift=(.5, .28)),
}
ORDER = list(STAGES)
LINE = 11.0                  # crossbar challenge: he must kick from at least this far out
BAR_FROM = (13., 19.)        # and he starts between here and here
MATES, OPPS = 4, 4
OBS = 38 + 7 * MATES + 5 * OPPS


def norm(a):
    return np.sqrt((a * a).sum(-1))


class Pitch:
    def __init__(s, stage, n, seed=0, random_start=0.0, stagger=False):
        c = STAGES[stage]; s.stage, s.n, s.k = stage, n, c['k']; s.drill = c.get('drill', False); s.teams = 1 if s.drill else 2; k = s.k; P = s.P = k * s.teams
        s.HX, s.HY, s.HG, s.see = c['L'] / 2, c['W'] / 2, c['goal'] / 2, c.get('see', FAR); s.keeper, s.zone, s.box = c.get('keeper', False), c.get('zone', FAR), c.get('box', (0, 0)); s.shift = c.get('shift', (0, 0))
        s.tackle = c.get('tackle', TACKLE); s.SECS = c['secs']; s.STEPS = round(s.SECS / (DT * SUB)); s.TEAM = np.repeat([0, 1], k)[:P]; s.SIGN = np.where(s.TEAM == 0, 1, -1).astype(np.float32); s.sg = s.SIGN[None, :, None]
        s.base = np.tile(np.array(c['place'], np.float32) * [s.HX, s.HY], (s.teams, 1)).astype(np.float32)       # as seen by the man himself: he always attacks right
        s.isk = np.tile(np.arange(k) == 0, s.teams) & s.keeper; s.EYE = np.eye(P, dtype=np.float32); s.same = s.TEAM[:, None] == s.TEAM[None]
        s.rng, s.random_start, s.I = np.random.default_rng(seed), random_start, np.arange(n)
        z = lambda *q: np.zeros((n, *q), np.float32)
        s.pos, s.vel, s.face = z(P, 2), z(P, 2), z(P, 2); s.ball, s.bv = z(3), z(3); s.owner = np.full(n, -1); s.cool, s.down, s.bat = z(P), z(P), z(P) + 1
        s.hold, s.fresh, s.safe = z(), z(), z(); s.ko = np.zeros(n, bool); s.last = np.full(n, -1); s.kicker = np.full(n, -1); s.kpos = z(2); s.seen, s.age = z(P, 2), z(P)
        s.near_bar = z() + FAR; s.score = np.zeros((n, 2), int); s.t = np.zeros(n, int); s.frames = None; s.golden = False; s.out = np.zeros((n, P), bool)
        s.kickoff(np.ones(n, bool), s.rng.integers(0, 2, n)); s._look()
        if stagger: s.t = s.rng.integers(0, s.STEPS, n)

    def kickoff(s, m, team, spot=None):
        """team = who has the ball. A share of practice restarts can be from random places."""
        i = np.flatnonzero(m); q = len(i)
        if not q: return
        rng, k, P = s.rng, s.k, s.P; own = np.full(q, -1); b = np.zeros((q, 2), np.float32); r = rng.random(q) < s.random_start
        if s.drill:                                             # one man, the ball, the goal
            d = rng.uniform(*BAR_FROM, q) if spot is None else np.broadcast_to(spot[0], q); y = rng.uniform(-3, 3, q) if spot is None else np.broadcast_to(spot[1], q)
            p = np.stack([s.HX - d, y], 1)[:, None].astype(np.float32); own[:] = 0; b = p[:, 0] + [.62, 0]; r[:] = False
        elif k == 1:                                            # 1 v 1: the ball lies in the middle, both start just as far from it
            y = rng.uniform(-3, 3, q); p = np.stack([np.stack([np.full(q, -6.), y], 1), np.stack([np.full(q, 6.), -y], 1)], 1).astype(np.float32)
        else:                                                   # everybody in his own half. The side with the ball has a man on it, the other side stays 5 m away
            p = np.broadcast_to(s.base, (q, P, 2)).copy(); p[..., 0] = np.minimum(p[..., 0] * .55 - s.HX * .22, -1.5); p[..., 0] = np.where(s.isk, s.base[:, 0], p[..., 0]); p += rng.normal(0, .3, p.shape)
            if k == 3: p[:, 2::3, 1] *= 1; p[..., 1] *= rng.choice([-1, 1], (q, 1))
            o = np.where(team[i] == 0, 0, k) + {3: 1, 5: 3, 11: 9}[k]; near = norm(p) < 5; p = np.where(near[..., None], p / np.maximum(norm(p), .1)[..., None] * 5, p); p[..., 0] = np.minimum(p[..., 0], -.5); p *= s.sg
            p[np.arange(q), o] = 0; own = o
        if r.any():
            w = rng.uniform([-s.HX + 1, -s.HY + 1], [s.HX - 1, s.HY - 1], (q, 2)); a = rng.uniform([-s.HX + 1, -s.HY + 1], [s.HX - 1, s.HY - 1], (q, P, 2))
            if s.zone < FAR: a = (s._place(w) + rng.normal(0, 4, (q, P, 2))) * 1.; a = np.clip(a, [-s.HX + 1, -s.HY + 1], [s.HX - 1, s.HY - 1])
            p[r] = a[r]; b[r] = w[r]; own[r] = -1
        s.pos[i] = p; s.vel[i] = 0; s.face[i] = np.stack([s.SIGN, 0 * s.SIGN], 1); s.ball[i, :2] = b; s.ball[i, 2] = 0; s.bv[i] = 0; s.cool[i] = 0; s.down[i] = 0; s.bat[i] = 1
        s.hold[i] = s.fresh[i] = s.safe[i] = 0; s.kicker[i] = -1; s.owner[i] = s.last[i] = own; s.ko[i] = (own >= 0) & (k > 1); s.near_bar[i] = FAR; s.seen[i] = b[:, None]; s.age[i] = 0

    def _place(s, ball):
        """where everybody belongs when the ball is here: the whole team moves up, back and across with it. On the pitch, not turned"""
        b = ball[:, None, :2] * s.sg; sh = np.where(s.isk[None, :, None], 0, b * s.shift); p = s.base + sh; p = np.clip(p, [-s.HX + 1, -s.HY + 1], [s.HX - 1, s.HY - 1]); return (p * s.sg).astype(np.float32)

    def _pick(s):
        """the team-mates a player can pass to: nearest, second nearest, third nearest, nearest man well ahead. -1 if there is none, or if he can not see him"""
        k = s.k; n, P = s.n, s.P; rel = (s.pos[:, None] - s.pos[:, :, None]); d = np.sqrt((rel * rel).sum(-1)); s.D, s.rel = d, rel
        dm = np.where(s.same[None] & (s.EYE < .5), d, FAR); dm = np.where(dm > s.see, FAR, dm); o = np.argsort(dm, -1)[..., :3] if k > 3 else np.argsort(dm, -1)[..., :min(3, P)]
        ahead = np.where(rel[..., 0] * s.SIGN[None, :, None] > AHEAD, dm, FAR); a = ahead.argmin(-1)[..., None]
        if o.shape[-1] < 3: o = np.concatenate([o, np.repeat(o[..., -1:], 3 - o.shape[-1], -1)], -1)
        ix = np.concatenate([o, a], -1); dd = np.concatenate([np.take_along_axis(dm, o, -1), np.take_along_axis(ahead, a, -1)], -1)
        s.mate = np.where(dd >= FAR, -1, ix)
        return ix

    def _look(s):
        """what everybody can see. In the dark a player only sees what is near him, and remembers where he last saw the ball"""
        s.pick = s._pick(); d = norm(s.pos - s.ball[:, None, :2]); s.bd = d; v = d <= s.see; s.vis = v; s.age = np.where(v, 0, s.age + DT * SUB); s.seen = np.where(v[..., None], s.ball[:, None, :2], s.seen)

    def step(s, move, kick, aim, loft):
        """(n, players) whole numbers, each in the player's own attacking direction."""
        n, I, P, k_, HX, HY, HG = s.n, s.I, s.P, s.k, s.HX, s.HY, s.HG; SG = s.SIGN; d = MOVES[move] * s.sg
        ev = {q: np.zeros((n, P), np.float32) for q in ('passed', 'received', 'pass_len', 'shot', 'won', 'lost', 'touched', 'saved', 'bar', 'kicked')}
        goal = np.zeros((n, 2), np.float32); b0 = s.ball.copy(); p0 = s.pos.copy(); own0 = s.owner.copy(); drill_over = np.zeros(n, bool); s.miss = np.full(n, -1., np.float32)
        k = np.flatnonzero((s.owner >= 0) & (s.hold <= 1e-6)); o = s.owner[k]; kk = kick[k, o]; k, o, kk = k[kk > 0], o[kk > 0], kk[kk > 0]; kk = np.where(s.ko[k] & (kk == 4), 1, kk)
        slot = np.where(kk == 3, 3, np.minimum(kk, 2) - 1); m = s.mate[k, o, slot]; ok = (kk == 4) | (m >= 0); k, o, kk, m = k[ok], o[ok], kk[ok], m[ok]
        if k_ == 1 and not s.drill: k = k[:0]; o, kk, m = o[:0], kk[:0], m[:0]                  # 1 v 1: no kicking, only running with it
        if s.drill and len(k): ok = s.pos[k, 0, 0] <= HX - LINE + 1e-3; k, o, kk, m = k[ok], o[ok], kk[ok], m[ok]
        if len(k):
            a = AIMS[aim[k, o]] * SG[o][:, None]; sp = np.full(len(k), SHOT_V); up = LOFT[loft[k, o]] * (kk == 4)
            j = np.flatnonzero(kk < 4)
            if len(j):
                g = k[j]; q = s.pos[g, m[j]] - s.ball[g, :2]; q = q + s.vel[g, m[j]] * (norm(q) / 14)[:, None]; r = norm(q); a[j] = q / np.maximum(r, 1e-3)[:, None]; sp[j] = np.interp(r, _x, _v)
            e = s.rng.normal(0, 1, len(k)) * np.where(kk < 4, AIM_PASS, AIM_SHOT); c, z = np.cos(e), np.sin(e); a = np.stack([a[:, 0] * c - a[:, 1] * z, a[:, 0] * z + a[:, 1] * c], 1)
            up = np.where(up > 0, np.maximum(0, up + s.rng.normal(0, AIM_UP, len(k))), 0)
            s.bv[k, :2] = a * (sp * np.cos(up))[:, None]; s.bv[k, 2] = sp * np.sin(up); s.face[k, o] = a; s.cool[k, o] = .35; s.fresh[k] = FRESH; s.owner[k] = -1; s.kicker[k] = o; s.kpos[k] = s.ball[k, :2]; ev['kicked'][k, o] = 1; s.safe[k] = 0
            fx = HX * SG[o]; tt = (fx - s.ball[k, 0]) / np.where(np.abs(a[:, 0]) < 1e-3, 1e-3, a[:, 0]); y = s.ball[k, 1] + a[:, 1] * tt; T_ = tt / np.maximum(sp * np.cos(up), 1); h = np.where(up > 0, sp * np.sin(up) * T_ - G / 2 * T_ ** 2, 0)
            ev['shot'][k, o] = (kk == 4) & (tt > 0) & (tt < 25) & (np.abs(y) < HG + 1) & (h < BAR + .8)
        live = np.ones(n, bool); s.own_goals = 0; s.scorer = np.full(n, -1); s.how = np.zeros(n, int); keep = s.isk.any()
        place = s._place(s.ball) if s.zone < FAR else None; s.woodwork = np.zeros(n, bool)
        if place is not None:                                   # nobody runs further from his place than his zone allows; the man with the ball may go anywhere
            q = s.pos - place; r = norm(q); q = q / np.maximum(r, 1e-3)[..., None]; w = (d * q).sum(-1); own = s.owner[:, None] == np.arange(P); lim = np.where(s.isk, 7., s.zone); bad = (r > lim) & (w > 0) & ~own; d = d - q * (w * bad)[..., None]
        s.toss = s.rng.uniform(0, .15, (n, P))                  # two men just as near the ball: a coin decides, not the shirt number
        for _ in range(SUB):
            cap = np.full((n, P), VMAX, np.float32); h = np.flatnonzero(s.owner >= 0); cap[h, s.owner[h]] = VBALL; cap *= FLAT + (1 - FLAT) * s.bat
            dv = d * (cap * (s.down <= 0))[..., None] - s.vel; s.down = np.maximum(0, s.down - DT); m = norm(dv); s.vel += dv * np.minimum(1, ACC * DT / np.maximum(m, 1e-6))[..., None]; s.pos += s.vel * DT
            if P > 1:
                df = s.pos[:, :, None] - s.pos[:, None]; q = np.sqrt((df * df).sum(-1)); q += s.EYE * 9; near = q < 2 * R
                if near.any(): s.pos += (df / np.maximum(q, 1e-3)[..., None] * ((2 * R - q) * near)[..., None] * .5).sum(2)
            np.clip(s.pos[..., 0], -HX + R, HX - R, out=s.pos[..., 0]); np.clip(s.pos[..., 1], -HY + R, HY - R, out=s.pos[..., 1])
            v = norm(s.vel); s.bat = np.clip(s.bat + DT * np.where(v < SLOW, 1 / FULL, -(v / VMAX) ** 2 / EMPTY), 0, 1).astype(np.float32); f = s.face + s.vel / np.maximum(v, 1e-3)[..., None] * (.35 * (v > .8))[..., None]; s.face = f / np.maximum(norm(f), 1e-3)[..., None]
            s.cool = np.maximum(0, s.cool - DT); s.hold = np.maximum(0, s.hold - DT); s.safe = np.maximum(0, s.safe - DT)
            # the ball: it flies, bounces and rolls
            air = (s.ball[:, 2] > .02) | (s.bv[:, 2] > .3); bs = norm(s.bv[:, :2]); s.bv[:, :2] *= np.where(air, 1, np.maximum(0, bs - (DRAG * bs + ROLL) * DT) / np.maximum(bs, 1e-6))[:, None]; s.bv[:, 2] = np.where(air, s.bv[:, 2] - G * DT, 0)
            nb = s.ball + s.bv * DT * live[:, None]; g = nb[:, 2] < 0
            if g.any(): nb[g, 2] = 0; s.bv[g, 2] = np.where(s.bv[g, 2] < -1.2, -.55 * s.bv[g, 2], 0); s.bv[g, :2] *= np.where(s.bv[g, 2] > 0, .8, 1)[:, None]
            h = np.flatnonzero((s.owner >= 0) & live); o = s.owner[h]; tg = s.pos[h, o] + s.face[h, o] * .62; nb[h, :2] = s.ball[h, :2] + (tg - s.ball[h, :2]) * .5; nb[h, 2] = s.ball[h, 2] * .6; s.bv[h, :2] = s.vel[h, o]; s.bv[h, 2] = 0
            cr = live & (np.abs(nb[:, 0]) > HX)
            if cr.any():                                        # at the goal line: woodwork, goal, or wall
                j = np.flatnonzero(cr); side = (nb[j, 0] < 0).astype(int); u = np.clip((HX - np.abs(s.ball[j, 0])) / np.maximum(np.abs(nb[j, 0] - s.ball[j, 0]), 1e-4), 0, 1); y = s.ball[j, 1] + (nb[j, 1] - s.ball[j, 1]) * u; z = s.ball[j, 2] + (nb[j, 2] - s.ball[j, 2]) * u + RB; ay = np.abs(y); lo = s.owner[j] < 0
                bar = lo & (np.abs(z - BAR) < BAR_HIT) & (ay < HG + .1); post = lo & ~bar & (np.abs(ay - HG - .05) < .16) & (z < BAR); gl = ~bar & ~post & (ay < HG) & (z < BAR)
                g = j[gl]; goal[g, side[gl]] = 1; live[g] = False; s.how[g] = np.where(s.owner[g] >= 0, 0, np.where(s.kicker[g] >= 0, 1, 2)); s.scorer[g] = s.last[g]; s.own_goals += int(((s.last[g] >= 0) & (s.TEAM[s.last[g]] != side[gl])).sum()); s.owner[g] = -1
                b = j[~gl]; s.bv[b, 0] *= -.5; nb[b, 0] = np.sign(nb[b, 0]) * HX * .9999
                w = j[bar]; s.bv[w, 2] = np.where(z[bar] > BAR, 3., -1.5); lk = s.last[w]; ev['bar'][w[lk >= 0], lk[lk >= 0]] = 1; s.woodwork[j[bar | post]] = True
                if s.drill: s.miss[j] = np.where(bar, 0, np.maximum(0, np.hypot(np.abs(z - BAR), np.maximum(0, ay - HG)))); drill_over[j] = True; live[j] = False
            y = live & (np.abs(nb[:, 1]) > HY); s.bv[y, 1] *= -.6; nb[y, 1] = np.clip(nb[y, 1], -HY, HY); s.ball = nb.astype(np.float32)
            # who gets it
            r = norm(s.pos - s.ball[:, None, :2]); z = s.ball[:, 2]; rr = np.where((s.cool > 0) | (s.down > 0) | ~live[:, None] | (z > HEAD)[:, None], 99, r)
            if keep:                                            # hands: only the keeper, only in his own box
                inb = s.isk & (s.pos[..., 0] * SG < -HX + s.box[0]) & (np.abs(s.pos[..., 1]) < s.box[1]); kr = np.where(inb & (s.cool <= 0) & (s.down <= 0) & live[:, None] & (z < KHEAD)[:, None], r * REACH / KREACH, 99); rr = np.minimum(rr, kr)
            free = (s.owner < 0) & (s.fresh <= 1e-6); s.fresh = np.maximum(0, s.fresh - DT); c = (rr + s.toss).argmin(1); near = rr[I, c] < REACH; hands = inb[I, c] if keep else np.zeros(n, bool)
            v = np.sqrt((s.bv ** 2).sum(-1)); fast = v > np.where(hands, KTRAP, TRAP); j = np.flatnonzero(free & near & fast)
            if len(j):
                nrm = s.ball[j, :2] - s.pos[j, c[j]]; nrm /= np.maximum(norm(nrm), 1e-3)[:, None]; sv = hands[j]; ev['saved'][j[sv], c[j[sv]]] = 1
                s.bv[j, :2] = (nrm + s.rng.normal(0, .3, (len(j), 2))) * v[j][:, None] * .4; s.cool[j, c[j]] = .15; s.kicker[j] = -1
            j = np.flatnonzero(free & near & ~fast)
            if len(j): s._take(j, c[j], ev, hands[j], v[j])
            j = np.flatnonzero((s.owner >= 0) & live & (s.hold <= 1e-6) & (s.safe <= 1e-6)) if s.teams == 2 else []
            if len(j):
                o = s.owner[j]; q = np.where((s.TEAM[None] == s.TEAM[o][:, None]) | (s.down[j] > 0), 99, r[j]); c2 = q.argmin(1); w = s.rng.random(len(j)) < s.tackle * DT * np.clip((TREACH - q[np.arange(len(j)), c2]) / (TREACH - .5), 0, 1); j, o, c2 = j[w], o[w], c2[w]
                ev['won'][j, c2] = 1; ev['lost'][j, o] = 1; s.cool[j, o] = s.down[j, o] = DOWN; s.kicker[j] = -1; s.owner[j] = c2; s.last[j] = c2; s.hold[j] = CONTROL; s.ko[j] = False
            if s.frames is not None: s._film()
        s.t += 1; s.score += goal.astype(int); over = s.t >= s.STEPS
        if s.golden: over &= (s.score[:, 0] != s.score[:, 1]) | (s.t >= 3 * s.STEPS)
        if s.drill: over |= drill_over; s.ended = over.copy()
        out = s._report(ev, goal, b0, p0); final = s.score.copy(); gd = goal.any(1) & ~over
        if s.teams == 2 and gd.any(): s.kickoff(gd, goal.argmax(1) ^ 1)
        if over.any(): s.t[over] = 0; s.score[over] = 0; s.kickoff(over, s.rng.integers(0, 2, n))
        s._look(); return out, goal.any(1) | over, over, final

    def _take(s, j, c, ev, hands, v):
        kk = s.kicker[j]; same = (kk >= 0) & (s.TEAM[kk] == s.TEAM[c]) & (kk != c); dist = norm(s.ball[j, :2] - s.kpos[j]); ok = same & (dist > 2.5)
        ev['passed'][j[ok], kk[ok]] = 1; ev['received'][j[ok], c[ok]] = 1; ev['pass_len'][j[ok], kk[ok]] = dist[ok]; cut = (kk >= 0) & (s.TEAM[kk] != s.TEAM[c]); sv = cut & hands & (v > 9)
        ev['won'][j[cut], c[cut]] = 1; ev['lost'][j[cut], kk[cut]] = 1; ev['saved'][j[sv], c[sv]] = 1; ev['touched'][j, c] = 1
        s.ko[j] &= s.last[j] == c; s.owner[j] = c; s.last[j] = c; s.kicker[j] = -1; s.hold[j] = CONTROL; s.safe[j] = np.where(hands, KHOLD, 0)

    def _report(s, ev, goal, b0, p0):
        """What happened, seen by each team. Every array: (teams, players) or (teams,). Team A rows first."""
        k, two = s.k, s.teams == 2; T = lambda a: np.concatenate([a[:, :k], a[:, k:]]) if two else a; B = lambda a: np.concatenate([a, a]) if two else a
        fl = np.concatenate([np.ones(s.n), -np.ones(s.n)]).astype(np.float32) if two else np.ones(s.n, np.float32); f2, f3 = fl[:, None], fl[:, None, None]
        r = {q: T(v) for q, v in ev.items()}; r['goal'] = np.concatenate([goal[:, 0], goal[:, 1]]) if two else goal[:, 0]; r['conceded'] = np.concatenate([goal[:, 1], goal[:, 0]]) if two else goal[:, 1]
        r['ball_before'], r['ball'] = B(b0[:, :2]) * f2, B(s.ball[:, :2]) * f2; r['height'] = B(s.ball[:, 2]); r['pos_before'], r['pos'] = T(p0) * f3, T(s.pos) * f3
        r['opp'] = (np.concatenate([s.pos[:, k:], s.pos[:, :k]]) if two else np.full((s.n, k, 2), 99., np.float32)) * f3
        own = (s.owner[:, None] == np.arange(s.P)); r['battery'] = T(s.bat); r['has_ball'] = T(own.astype(np.float32)); r['team_has'] = r['has_ball'].sum(1)
        r['opp_has'] = np.concatenate([own[:, k:].any(1), own[:, :k].any(1)]).astype(np.float32) if two else np.zeros(s.n, np.float32)
        r['place'] = T(s._place(s.ball)) * f3; r['bar_miss'] = B(s.miss); r['stage'] = s.stage; r['length'], r['width'], r['goal_width'] = 2 * s.HX, 2 * s.HY, 2 * s.HG
        return r

    def observe(s):
        """(n, players, OBS). Everything is turned so that you always attack to the right."""
        n, P, k = s.n, s.P, s.k; sg = s.sg; p, v, f = s.pos * sg, s.vel * sg, s.face * sg; o = np.zeros((n, P, OBS), np.float32); vis = s.vis; b = s.seen * sg; bv = s.bv[:, None, :2] * sg; own = s.owner[:, None] == np.arange(P); see = vis.astype(np.float32); hx = np.array([s.HX, s.HY], np.float32)
        o[..., 0:2] = p / hx; o[..., 2:4] = v / 6; o[..., 4:6] = f; o[..., 6] = s.bat; o[..., 7] = np.where(own, s.hold[:, None], s.cool); rb = b - p; db = norm(rb)
        o[..., 8:10] = rb / 10; o[..., 10] = np.minimum(db / 10, 4); o[..., 11:13] = rb / np.maximum(db, .3)[..., None] * see[..., None]; o[..., 13:15] = bv / 10 * see[..., None]; o[..., 15] = s.ball[:, 2, None] / 2 * see; o[..., 16] = s.bv[:, 2, None] / 8 * see; o[..., 17:19] = b / hx; o[..., 19] = np.minimum(s.age / 2, 2)
        t0 = own[:, :k].any(1); t1 = own[:, k:].any(1); mine = np.where(s.TEAM == 0, t0[:, None], t1[:, None]); th = np.where(s.TEAM == 0, t1[:, None], t0[:, None]); o[..., 20] = own; o[..., 21] = (mine & ~own) * see; o[..., 22] = th * see; o[..., 23] = s.ko[:, None] * see; o[..., 24] = s.fresh[:, None] * 3 * see
        gx = np.array([s.HX, 0], np.float32) - p; o[..., 25:27] = gx / 20; o[..., 27] = np.arctan2(s.HG, np.maximum(norm(gx), .5)); o[..., 28] = p[..., 1] + s.HY; o[..., 28] /= 10
        pl = s._place(s.seen[:, 0] * 0 + s.ball[:, :2]) * sg if s.see >= FAR else p; o[..., 29:31] = (pl - p) / 10; o[..., 31:33] = s.base / hx; o[..., 33] = s.isk
        o[..., 34] = np.maximum(0, 1 - s.t[:, None] / s.STEPS); df = s.score[:, :1] - s.score[:, 1:]; o[..., 35] = np.clip(np.where(s.TEAM == 0, df, -df), -3, 3) / 3; o[..., 36] = k / 11; o[..., 37] = -1. if s.drill else float(s.see < FAR)
        if P > 1:
            sgn = s.SIGN[None, :, None, None]; rel = s.rel * sgn; D = s.D; dop = np.where(s.same[None], FAR, D); I2 = np.arange(n)[:, None, None]; J2 = np.arange(P)[None, :, None]; vv = s.vel
            if k > 1:
                ix, ok = s.pick, (s.mate >= 0).astype(np.float32); a = o[..., 38:38 + 7 * MATES].reshape(n, P, MATES, 7); a[..., :2] = rel[I2, J2, ix] / 10; a[..., 2:4] = vv[I2, ix] * sgn / 6; a[..., 4] = 0 if s.see < FAR else np.minimum(dop.min(-1)[I2, ix], 10) / 5; a[..., 5] = D[I2, J2, ix] / 20; a[..., 6] = 1; o[..., 38:38 + 7 * MATES] = (a * ok[..., None]).reshape(n, P, -1)
            c = min(OPPS, k); ix = np.argpartition(dop, c - 1, -1)[..., :c] if P > c else np.argsort(dop, -1)[..., :c]; q = np.take_along_axis(dop, ix, -1); w = q.argsort(-1); ix = np.take_along_axis(ix, w, -1); q = np.take_along_axis(q, w, -1)
            a = np.zeros((n, P, OPPS, 5), np.float32); a[:, :, :c, :2] = rel[I2, J2, ix] / 10; a[:, :, :c, 2:4] = vv[I2, ix] * sgn / 6; a[:, :, :c, 4] = 1; a[:, :, :c] *= (q <= s.see)[..., None]; o[..., 38 + 7 * MATES:] = a.reshape(n, P, -1)
        return o

    def _film(s):
        s.frames.append(np.concatenate([s.pos.reshape(s.n, -1), s.face.reshape(s.n, -1), s.ball, s.owner[:, None], s.score, s.down > 0], 1).astype(np.float32))
