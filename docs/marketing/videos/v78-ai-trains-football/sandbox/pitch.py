"""The pitch: 3 v 3 football in 2D, many matches at once. Rules in plain English: RULES.md.
Only numpy. Nothing in here rewards anybody: it reports what happened, the coach decides what is good."""
import numpy as np

L, W = 40.0, 26.0            # pitch, metres
GOAL = 5.0                   # goal mouth
HX, HY, HG = L / 2, W / 2, GOAL / 2
DT, SUB = 1 / 30, 6          # physics 30 a second; every player decides 5 times a second
GAME_SECONDS = 60
STEPS = round(GAME_SECONDS / (DT * SUB))
VMAX, VBALL, ACC = 6.5, 5.4, 16.0    # run, run with the ball, acceleration
R = 0.42                     # body radius
REACH = 0.8                  # a loose ball this near a player is his
SHOT_V, PASS_MAX = 21.0, 15.5   # speed of a hard kick, and of the longest pass
DRAG, ROLL = 0.6, 2.0        # how the ball slows: share of its speed a second, plus this much
FRESH = 0.2                  # nobody can touch a ball this soon after it was kicked: too quick to react
CONTROL = 0.3                # first touch: this long he can not kick yet, and nobody can tackle him
TRAP = 16.0                  # a ball faster than this bounces off a player
TACKLE, TREACH = 4.0, 1.6    # chances a second to win the ball: 4 when on top of it, falling to 0 at 1.6 m
EMPTY, FULL, SLOW, FLAT = 8.0, 6.0, 2.5, .6    # the battery: flat out empties it in 8 s, slower than 2.5 m/s fills it in 6 s, an empty one means 60% speed
DOWN = 1.0                   # the man who loses it in a tackle falls over: this long he can not move or touch the ball
AIM_PASS, AIM_SHOT = .05, .10   # how far off a kick goes, in radians (3 and 6 degrees)
N_MOVE, N_KICK, N_AIM = 9, 4, 24     # kicks: 0 keep it, 1 pass to the nearer team-mate, 2 pass to the other one, 3 hard kick (only this one is aimed)
MATES = np.array([[1, 2], [0, 2], [0, 1], [4, 5], [3, 5], [3, 4]])
_v = np.linspace(7, PASS_MAX, 60)    # a pass is hit just hard enough to get there at 7 m/s: distance -> speed
_x = ((_v - 7) - ROLL / DRAG * np.log((DRAG * _v + ROLL) / (DRAG * 7 + ROLL))) / DRAG
ANG = np.arange(8) * np.pi / 4
MOVES = np.concatenate([[[0, 0]], np.stack([np.cos(ANG), np.sin(ANG)], 1)]).astype(np.float32)
AA = np.arange(N_AIM) * 2 * np.pi / N_AIM
AIMS = np.stack([np.cos(AA), np.sin(AA)], 1).astype(np.float32)
SIGN = np.array([1, 1, 1, -1, -1, -1], np.float32)     # team 0 attacks right, team 1 left
TEAM = np.array([0, 0, 0, 1, 1, 1])
# where they stand at kick-off (attacking right): the side with the ball, and the side without, who have a man on the edge of the circle
WITH = np.array([[-15, 0], [0, 0], [-4, 6]], np.float32)
WITHOUT = np.array([[-16, 0], [-4, 0], [-8, 6]], np.float32)
OBS = 48


def norm(a):
    return np.sqrt((a * a).sum(-1))


class Pitch:
    def __init__(s, n, seed=0, random_start=0.0, stagger=False):
        s.n, s.rng, s.random_start = n, np.random.default_rng(seed), random_start
        s.I = np.arange(n)
        s.pos = np.zeros((n, 6, 2), np.float32); s.vel = np.zeros_like(s.pos); s.face = np.zeros_like(s.pos)
        s.ball = np.zeros((n, 2), np.float32); s.bv = np.zeros_like(s.ball)
        s.owner = np.full(n, -1); s.cool = np.zeros((n, 6), np.float32); s.down = np.zeros((n, 6), np.float32); s.bat = np.ones((n, 6), np.float32); s.hold = np.zeros(n, np.float32); s.fresh = np.zeros(n, np.float32)   # hold: time left of his first touch
        s.ko = np.zeros(n, bool)                            # still a kick-off: until a second player touches the ball, every kick is a pass
        s.last = np.full(n, -1); s.kicker = np.full(n, -1); s.kpos = np.zeros((n, 2), np.float32)
        s.score = np.zeros((n, 2), int); s.t = np.zeros(n, int)
        s.frames = None; s.golden = False                 # golden: a drawn game goes on until the next goal (match day only)
        s.kickoff(np.ones(n, bool), s.rng.integers(0, 2, n))
        if stagger: s.t = s.rng.integers(0, STEPS, n)

    def kickoff(s, m, team):
        """team = who has the ball. A share of practice restarts can be from random places."""
        i = np.flatnonzero(m); k = len(i)
        if not k: return
        w = team[i]; m = s.rng.choice([-1, 1], (k, 2))                      # the third man stands left or right
        p = np.zeros((k, 6, 2), np.float32)
        for t in (0, 1):
            f = np.where((w == t)[:, None, None], WITH, WITHOUT) * (1 - 2 * t); f[:, 2, 1] *= m[:, t]; p[:, 3 * t:3 * t + 3] = f
        o = w * 3 + 1
        p += s.rng.normal(0, .3, p.shape); p[np.arange(k), o] = 0
        r = s.rng.random(k) < s.random_start
        q = s.rng.uniform([-HX + 1, -HY + 1], [HX - 1, HY - 1], (k, 6, 2)); p[r] = q[r]
        s.pos[i] = p; s.vel[i] = 0; s.face[i] = np.stack([SIGN, 0 * SIGN], 1)
        s.ball[i] = np.where(r[:, None], s.rng.uniform([-HX + 2, -HY + 1], [HX - 2, HY - 1], (k, 2)), 0)
        s.bv[i] = 0; s.cool[i] = 0; s.down[i] = 0; s.bat[i] = 1; s.hold[i] = 0; s.fresh[i] = 0; s.kicker[i] = -1
        s.owner[i] = s.last[i] = np.where(r, -1, o); s.ko[i] = ~r

    def step(s, move, kick, aim):
        """move, kick, aim: (n, 6) whole numbers, each in the player's own attacking direction."""
        n, I = s.n, s.I
        sg = SIGN[None, :, None]
        d = MOVES[move] * sg
        ev = {k: np.zeros((n, 6), np.float32) for k in ('passed', 'received', 'pass_len', 'shot', 'won', 'lost', 'touched')}
        goal = np.zeros((n, 2), np.float32)
        b0 = s.ball.copy(); p0 = s.pos.copy(); own0 = s.owner.copy()
        # kicks: only the player with the ball, once he has it under control
        k = np.flatnonzero((s.owner >= 0) & (s.hold <= 1e-6)); o = s.owner[k]; kk = kick[k, o]
        k, o, kk = k[kk > 0], o[kk > 0], kk[kk > 0]; kk = np.where(s.ko[k] & (kk == 3), 1, kk)
        if len(k):
            a = AIMS[aim[k, o]] * SIGN[o][:, None]; sp = np.full(len(k), SHOT_V)
            j = np.flatnonzero(kk < 3)                           # a pass goes to where that team-mate is running
            if len(j):
                g = k[j]; m = MATES[o[j]]; q = norm(s.pos[g[:, None], m] - s.pos[g, o[j]][:, None]); m = m[np.arange(len(j)), np.where(kk[j] == 1, q.argmin(1), 1 - q.argmin(1))]
                q = s.pos[g, m] - s.ball[g]; q = q + s.vel[g, m] * (norm(q) / 14)[:, None]; r = norm(q); a[j] = q / np.maximum(r, 1e-3)[:, None]; sp[j] = np.interp(r, _x, _v)
            e = s.rng.normal(0, 1, len(k)) * np.where(kk < 3, AIM_PASS, AIM_SHOT)
            c, z = np.cos(e), np.sin(e)
            a = np.stack([a[:, 0] * c - a[:, 1] * z, a[:, 0] * z + a[:, 1] * c], 1)
            s.bv[k] = a * sp[:, None]
            s.face[k, o] = a; s.cool[k, o] = .35; s.fresh[k] = FRESH; s.owner[k] = -1
            s.kicker[k] = o; s.kpos[k] = s.ball[k]
            fx = HX * SIGN[o]                                  # a shot: a hard kick heading for the goal, from 20 m or less
            tt = (fx - s.ball[k, 0]) / np.where(np.abs(a[:, 0]) < 1e-3, 1e-3, a[:, 0])
            y = s.ball[k, 1] + a[:, 1] * tt
            ev['shot'][k, o] = (kk == 3) & (tt > 0) & (tt < 20) & (np.abs(y) < HG + 1)
        live = np.ones(n, bool); s.own_goals = 0; s.scorer = np.full(n, -1); s.how = np.zeros(n, int)   # scorer: the last man who had the ball. how: 0 walked in, 1 kicked in, 2 in off somebody
        for _ in range(SUB):
            cap = np.full((n, 6), VMAX, np.float32)
            h = np.flatnonzero(s.owner >= 0); cap[h, s.owner[h]] = VBALL
            cap *= FLAT + (1 - FLAT) * s.bat
            dv = d * (cap * (s.down <= 0))[..., None] - s.vel; s.down = np.maximum(0, s.down - DT)
            m = norm(dv); s.vel += dv * np.minimum(1, ACC * DT / np.maximum(m, 1e-6))[..., None]
            s.pos += s.vel * DT
            df = s.pos[:, :, None] - s.pos[:, None]            # bodies can not overlap
            q = np.sqrt((df * df).sum(-1)); q += np.eye(6, dtype=np.float32) * 9
            s.pos += (df / np.maximum(q, 1e-3)[..., None] * np.maximum(0, 2 * R - q)[..., None] * .5).sum(2)
            np.clip(s.pos[..., 0], -HX + R, HX - R, out=s.pos[..., 0]); np.clip(s.pos[..., 1], -HY + R, HY - R, out=s.pos[..., 1])
            v = norm(s.vel); s.bat = np.clip(s.bat + DT * np.where(v < SLOW, 1 / FULL, -(v / VMAX) ** 2 / EMPTY), 0, 1); f = s.face + s.vel / np.maximum(v, 1e-3)[..., None] * (.35 * (v > .8))[..., None]
            s.face = f / np.maximum(norm(f), 1e-3)[..., None]
            s.cool = np.maximum(0, s.cool - DT); s.hold = np.maximum(0, s.hold - DT)
            # ball
            bs = norm(s.bv); s.bv *= (np.maximum(0, bs - (DRAG * bs + ROLL) * DT) / np.maximum(bs, 1e-6))[:, None]
            nb = s.ball + s.bv * DT * live[:, None]
            h = np.flatnonzero((s.owner >= 0) & live); o = s.owner[h]
            tg = s.pos[h, o] + s.face[h, o] * .62
            nb[h] = s.ball[h] + (tg - s.ball[h]) * .5; s.bv[h] = s.vel[h, o]
            mouth = np.abs(nb[:, 1]) < HG
            for side in (0, 1):
                g = live & mouth & ((nb[:, 0] > HX) if side == 0 else (nb[:, 0] < -HX))
                goal[g, side] = 1; live &= ~g; s.how[g] = np.where(s.owner[g] >= 0, 0, np.where(s.kicker[g] >= 0, 1, 2)); s.owner[g] = -1
                s.scorer[g] = s.last[g]; s.own_goals += int(((s.last[g] >= 0) & (TEAM[s.last[g]] != side)).sum())
            x = live & (np.abs(nb[:, 0]) > HX); s.bv[x, 0] *= -.6; nb[x, 0] = np.clip(nb[x, 0], -HX, HX)
            y = live & (np.abs(nb[:, 1]) > HY); s.bv[y, 1] *= -.6; nb[y, 1] = np.clip(nb[y, 1], -HY, HY)
            s.ball = nb
            # who gets it
            r = norm(s.pos - s.ball[:, None]); r = np.where((s.cool > 0) | ~live[:, None], 99, r)
            free = (s.owner < 0) & (s.fresh <= 1e-6); s.fresh = np.maximum(0, s.fresh - DT)
            c = r.argmin(1); near = r[I, c] < REACH
            fast = norm(s.bv) > TRAP
            j = np.flatnonzero(free & near & fast)              # bounce off
            if len(j):
                nrm = s.ball[j] - s.pos[j, c[j]]; nrm /= np.maximum(norm(nrm), 1e-3)[:, None]
                s.bv[j] = (nrm + s.rng.normal(0, .3, (len(j), 2))) * norm(s.bv[j])[:, None] * .4
                s.cool[j, c[j]] = .15; s.kicker[j] = -1
            j = np.flatnonzero(free & near & ~fast)
            if len(j): s._take(j, c[j], ev)
            j = np.flatnonzero((s.owner >= 0) & live & (s.hold <= 1e-6))  # tackles
            if len(j):
                o = s.owner[j]; rr = np.where(TEAM[None] == TEAM[o][:, None], 99, r[j])
                c2 = rr.argmin(1)                               # only the nearest opponent, from any side: nearer = better
                rate = TACKLE * np.clip((TREACH - rr[np.arange(len(j)), c2]) / (TREACH - .5), 0, 1)
                w = s.rng.random(len(j)) < rate * DT
                j, o, c2 = j[w], o[w], c2[w]
                ev['won'][j, c2] = 1; ev['lost'][j, o] = 1; s.cool[j, o] = s.down[j, o] = DOWN
                s.kicker[j] = -1; s.owner[j] = c2; s.last[j] = c2; s.hold[j] = CONTROL; s.ko[j] = False
            if s.frames is not None: s._film()
        s.t += 1
        s.score += goal.astype(int)
        over = s.t >= STEPS
        if s.golden: over &= (s.score[:, 0] != s.score[:, 1]) | (s.t >= 4 * STEPS)
        out = s._report(ev, goal, b0, p0, own0)
        final = s.score.copy()
        gd = goal.any(1)
        if gd.any(): s.kickoff(gd, goal.argmax(1) ^ 1)
        if over.any():
            s.t[over] = 0; s.score[over] = 0; s.kickoff(over, s.rng.integers(0, 2, n))
        return out, gd | over, over, final

    def _take(s, j, c, ev):
        kk = s.kicker[j]; same = (kk >= 0) & (TEAM[kk] == TEAM[c]) & (kk != c)
        dist = norm(s.ball[j] - s.kpos[j]); ok = same & (dist > 2.5)
        ev['passed'][j[ok], kk[ok]] = 1; ev['received'][j[ok], c[ok]] = 1
        ev['pass_len'][j[ok], kk[ok]] = dist[ok]
        cut = (kk >= 0) & (TEAM[kk] != TEAM[c])
        ev['won'][j[cut], c[cut]] = 1; ev['lost'][j[cut], kk[cut]] = 1
        ev['touched'][j, c] = 1
        s.ko[j] &= s.last[j] == c; s.owner[j] = c; s.last[j] = c; s.kicker[j] = -1; s.hold[j] = CONTROL

    def _report(s, ev, goal, b0, p0, own0):
        """What happened, seen by each team. Every array: (2 n, 3) players or (2 n,) team. Team A rows first."""
        T = lambda a: np.concatenate([a[:, :3], a[:, 3:]])
        flip = np.concatenate([np.ones(s.n), -np.ones(s.n)]).astype(np.float32)
        r = {k: T(v) for k, v in ev.items()}
        r['goal'] = np.concatenate([goal[:, 0], goal[:, 1]]); r['conceded'] = np.concatenate([goal[:, 1], goal[:, 0]])
        r['ball_before'] = np.tile(b0, (2, 1)) * flip[:, None]; r['ball'] = np.tile(s.ball, (2, 1)) * flip[:, None]
        r['pos_before'] = T(p0) * flip[:, None, None]; r['pos'] = T(s.pos) * flip[:, None, None]
        r['opp'] = np.concatenate([s.pos[:, 3:], s.pos[:, :3]]) * flip[:, None, None]
        own = s.owner[:, None] == np.arange(6)[None]
        r['battery'] = T(s.bat)
        r['has_ball'] = T(own.astype(np.float32)); r['team_has'] = r['has_ball'].sum(1)
        r['opp_has'] = np.concatenate([own[:, 3:].any(1), own[:, :3].any(1)]).astype(np.float32)
        return r

    def observe(s):
        """(n, 6, OBS). Everything is turned so that you always attack to the right."""
        n = s.n; sg = SIGN[None, :, None]
        p, v, f = s.pos * sg, s.vel * sg, s.face * sg
        b, bv = s.ball[:, None] * sg, s.bv[:, None] * sg
        o = np.zeros((n, 6, OBS), np.float32)
        o[..., 0:2] = p / 20; o[..., 2:4] = v / 6; o[..., 4:6] = f
        o[..., 6:8] = (b - p) / 10; o[..., 8:10] = bv / 10; o[..., 10:12] = b / 20
        own = s.owner[:, None] == np.arange(6)[None]
        ta = own[:, :3].any(1); tb = own[:, 3:].any(1)
        mine = np.where(TEAM[None] == 0, ta[:, None], tb[:, None]); theirs = np.where(TEAM[None] == 0, tb[:, None], ta[:, None])
        o[..., 12] = own; o[..., 13] = mine & ~own; o[..., 14] = theirs
        o[..., 15] = np.where(own, s.hold[:, None], s.cool); o[..., 16] = norm(b - p) / 10
        o[..., 17:20] = np.tile(np.eye(3, dtype=np.float32), (2, 1))            # shirt number
        goalv = np.array([HX, 0], np.float32) - p
        o[..., 20:22] = goalv / 20; o[..., 22] = np.maximum(0, 1 - s.t[:, None] / STEPS)
        df = s.score[:, :1] - s.score[:, 1:]; o[..., 23] = np.clip(np.where(TEAM[None] == 0, df, -df), -3, 3) / 3
        rel = (s.pos[:, None] - s.pos[:, :, None]) * SIGN[None, :, None, None]   # me -> other
        rv = (s.vel[:, None]) * SIGN[None, :, None, None]
        dist = (rel * rel).sum(-1)
        same = TEAM[None, :, None] == TEAM[None, None]
        me = np.eye(6, dtype=bool)[None]
        for off, mask, cnt in ((24, ~same | me, 2), (32, np.broadcast_to(same, dist.shape), 3)):
            ix = np.where(mask, 1e9, dist).argsort(-1)[..., :cnt, None]          # nearest first
            a = np.take_along_axis(rel, ix, 2) / 10
            c = np.take_along_axis(np.broadcast_to(rv, rel.shape), ix, 2) / 6
            o[..., off:off + 4 * cnt] = np.concatenate([a, c], -1).reshape(n, 6, 4 * cnt)
        o[..., 44] = (s.hold + s.ko - s.fresh)[:, None]; o[..., 45] = norm(s.bv)[:, None] / 10
        o[..., 46] = s.bat; o[..., 47] = HY / 20 + p[..., 1] / 20
        return o

    def _film(s):
        s.frames.append(np.concatenate([s.pos.reshape(s.n, -1), s.face.reshape(s.n, -1), s.ball, s.owner[:, None], s.score], 1).astype(np.float32))
