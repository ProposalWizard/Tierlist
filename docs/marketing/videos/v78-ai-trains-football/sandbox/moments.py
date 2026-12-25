"""Finds what really happened in a set of filmed matches, with the numbers a caption needs. Nothing here is invented: no moment found, no caption.
find(films) -> [dict(kind, match, a, b, who, team, score, n...)]; a, b are frames (30 a second), who is 0-5 (0-2 team A), n is the number to say."""
import numpy as np
import pitch
from pitch import SUB

GOALX, FPS = 20.0, 30


def runs(mask, least):
    """stretches where mask is true, at least `least` frames long"""
    m = np.concatenate([[0], mask.astype(int), [0]]); d = np.diff(m); return [(a, b) for a, b in zip(np.flatnonzero(d == 1), np.flatnonzero(d == -1)) if b - a >= least]


def length(B, own, fr):
    """metres the ball rolled in the pass that arrived in the step starting at frame fr"""
    j = min(len(own) - 1, fr + SUB)
    while j > 0 and own[j] >= 0 and j > fr - SUB: j -= 1
    i = j
    while i > 0 and own[i - 1] < 0: i -= 1
    return round(float(np.hypot(*(B[min(len(B) - 1, j + 1)] - B[i])))) if j - i < 150 else 0


def bounced(B, own, fr):
    """did the pass that arrived in the step starting at frame fr bounce off a side wall on its way? Rolling along the wall does not count"""
    j = min(len(own) - 1, fr + SUB)
    while j > 0 and own[j] >= 0 and j > fr - SUB: j -= 1
    i = j
    while i > 0 and own[i - 1] < 0: i -= 1
    y = B[i:min(len(B), j + 2), 1]
    if not 5 < len(y) < 152: return False
    k = int(np.abs(y).argmax()); return bool(abs(y[k]) > 12.2 and 1 < k < len(y) - 2 and abs(y[k]) - abs(y[0]) > .8 and abs(y[k]) - abs(y[-1]) > .8)


def batteries(P, B):
    """how full each battery is in every frame, from how fast he moved: the same sum as in pitch.py. Full at every kick-off"""
    n = len(P); q = np.ones((n, 6)); jump = np.concatenate([[True, True], (np.abs(np.diff(P, axis=0)).max((1, 2)) > 1.2)[1:] | (np.abs(np.diff(B, axis=0)).max(1) > 2.4)[1:]])
    v = np.concatenate([np.zeros((2, 6)), np.sqrt(((P[2:] - P[:-2]) ** 2).sum(-1)) * FPS / 2]); c = np.where(v < pitch.SLOW, 1 / pitch.FULL, -(v / pitch.VMAX) ** 2 / pitch.EMPTY) / FPS
    for i in range(1, n): q[i] = 1 if jump[i] or jump[i - 1] else np.clip(q[i - 1] + c[i], 0, 1)      # the speed is measured over two frames
    return q


def find(films):
    out = []
    for mi, f in enumerate(films):
        F = np.asarray(f['frames'], np.float32); n = len(F); P = F[:, :12].reshape(n, 6, 2); B = F[:, 24:26]; own = F[:, 26].astype(int)
        flip = np.array([1, 1, 1, -1, -1, -1.]) * (-1 if f['swap'] else 1)          # +1: attacks right
        d = np.sqrt(((P - B[:, None]) ** 2).sum(-1)); near = (d < 4).sum(1); step = np.sqrt((np.diff(P, axis=0) ** 2).sum(-1)); step = np.where(step > 1, 0, step)
        goals = [e for e in f['events'] if e[1] == 'goal']; G = [e[0] + SUB for e in goals]                       # the frame the ball is in
        def add(kind, a, b, who, score, **k): out.append(dict(kind=kind, match=mi, a=int(max(0, a)), b=int(min(n - 1, b)), who=who if who == 'ball' or who is None else int(who), score=float(score), **k))
        def seg(fr): prev = max([g for g in G if g < fr] + [-1]) + 1; nxt = min([g for g in G if g >= fr] + [n - 1]); return prev, nxt
        if hasattr(pitch, 'EMPTY'):
            Q = batteries(P, B); fl = Q < .12
            for a, b in runs(np.convolve(fl.sum(1) >= 4, np.ones(9) / 9, 'same') > .5, 45): add('flat', a - 30, min(b + 20, a + 8 * FPS), 'ball', fl[a:b].sum(1).max() * 100 + b - a, n=int(fl[a:b].sum(1).max()))
            for p in range(6):                              # his battery goes flat while he has the ball
                for a, b in runs((own == p) & fl[:, p], FPS):
                    s = seg(a)[0]; fresh = Q[max(s, a - 5 * FPS), p]         # best: we see the light go from green to red. The clip stops while it is red
                    add('flat_him', max(s, a - 5 * FPS), min(b - 2, a + 50), p, 100 * fresh + 40 * (a - s > 5 * FPS) + (own[max(s, a - 4 * FPS):a] == p).mean() * 60, n=round((b - a) / FPS), at=int(a))
            for e in goals:                                 # the scorer kept his battery, the other three did not
                g = e[0] + SUB; by = e[3]['by']
                if by >= 0 and not e[3]['own']:
                    s = max(seg(g)[0], g - 60); o3 = range(3, 6) if by < 3 else range(0, 3); him, them = Q[s, by], float(np.mean([Q[s, o] for o in o3]))
                    if him > .55 and them < .3: add('goal_fresh', max(seg(g)[0], g - 6 * FPS), g, by, 50 + 100 * (him - them), team=e[2], goal=g, n=round(100 * him), them=round(100 * them))
        # nobody touches the ball
        for a, b in runs(own < 0, 5 * FPS): add('untouched', a, b, 'ball', b - a + 60 * float((d[a:b] < 7).sum(1).mean()), n=round((b - a) / FPS), whole=bool(a < 45 and b > n - 5), walk=int((np.diff((d[a:b] < 1.6).astype(int), axis=0) == 1).sum()))      # walk: how often somebody walks right past it
        # everybody round the ball
        k = np.convolve(near >= 5, np.ones(9) / 9, 'same') > .5
        for a, b in runs(k, 2 * FPS): add('mob', a - 20, b + 15, 'ball', (b - a) * near[a:b].mean(), n=int(near[a:b].max()), secs=round((b - a) / FPS, 1))
        # all three of one team chase the ball: what many a coach is afraid of
        for t in (0, 1):
            k = np.convolve((d[:, 3 * t:3 * t + 3] < 4.2).all(1), np.ones(15) / 15, 'same') > .6
            for a, b in runs(k, 3 * FPS): add('all3', a - 15, min(b + 15, a + 8 * FPS), 3 * t + int(d[(a + b) // 2, 3 * t:3 * t + 3].argmax()), b - a, team=t, secs=round((b - a) / FPS, 1))
            # two or three of them stay in front of their own goal while the ball is far away
            x = P[:, 3 * t:3 * t + 3, 0] * flip[3 * t]; back = (x < -9).sum(1); bx = B[:, 0] * flip[3 * t]
            for a, b in runs(np.convolve((back >= 2) & (bx > 0), np.ones(15) / 15, 'same') > .6, 3 * FPS): add('guard', a, min(b, a + 9 * FPS), 3 * t + int(x[(a + b) // 2].argmin()), (b - a) * back[a:b].mean(), team=t, n=int(np.median(back[a:b])), secs=round((b - a) / FPS, 1))
            # they keep the ball for a long time and nothing comes of it
            has = (own // 3 == t) & (own >= 0); ot = (own // 3 == 1 - t) & (own >= 0)
            for a, b in runs(~ot, 12 * FPS):
                sh = [e for e in f['events'] if a <= e[0] < b and e[1] in ('shot', 'goal')]; jumped = [g for g in G if a < g < b]
                if has[a:b].mean() > .55 and not sh and not jumped: add('keep', a, min(b, a + 14 * FPS), int(np.bincount(own[a:b][has[a:b]]).argmax()), b - a, team=t, n=round((b - a) / FPS))
        # one man stays out of it while four or five others fight for the ball
        for p in range(6):
            q = np.convolve((d[:, p] > 9) & ((d < 5).sum(1) >= 4), np.ones(45) / 45, 'same') > .6
            for a, b in runs(q, 4 * FPS): add('alone', a, min(b, a + 9 * FPS), p, (b - a) * (1 + (P[a:b, p, 0].std() < 2)), n=round((b - a) / FPS), front=bool((P[a:b, p, 0] * flip[p]).mean() > 8), home=bool((P[a:b, p, 0] * flip[p]).mean() < -8))
        # one man stays home while his team has the ball far away. Best: the ball then comes back, and he is there
        for t in (0, 1):
            for p in range(3 * t, 3 * t + 3):
                q = np.convolve((P[:, p, 0] * flip[p] < -11) & (B[:, 0] * flip[p] > -2) & (d[:, p] > 9), np.ones(15) / 15, 'same') > .6
                for a, b in runs(q, 3 * FPS):
                    s, nx = seg(a); e_ = min(nx, b + 5 * FPS); got = np.flatnonzero(own[b:e_] == p); st = [g for g in G if a <= g <= e_]
                    if s > a - 1 or st: continue
                    add('home', max(s, a - 10), b + int(got[0]) + 30 if len(got) else b + 10, p, min(8, (b - a) / FPS) * 4 + 50 * float((np.abs(P[a:b, p, 1]) < 2.6).mean()) + 20 * bool(len(got)) + 10 * bool(len(got) and abs(P[b + got[0], p, 0]) > 11), team=t, n=round((b - a) / FPS), got=bool(len(got)))
        # robots on the floor: three or more at the same time
        fl = np.zeros((n, 6), bool); T = int(getattr(pitch, 'DOWN', .6) * FPS)
        for i in np.flatnonzero((own[1:] >= 0) & (own[:-1] >= 0) & (own[1:] // 3 != own[:-1] // 3)): fl[i + 1:i + 1 + T, own[i]] = True
        k = fl.sum(1)
        for a, b in runs(k >= 3, 6): add('pile', a - 45, b + 25, 'ball', k[a:b].max() * 100 + b - a, n=int(k[a:b].max()), at=int(a))
        # a man who has walked into a wall or corner and stays there
        for p in range(6):
            edge = (np.abs(P[:, p, 0]) > 18.8) & (np.abs(P[:, p, 1]) > 11.5)
            for a, b in runs(edge, 8 * FPS): add('corner', a, b, p, b - a, n=round((b - a) / FPS))
        for i, e in enumerate(goals):
            g = e[0] + SUB; prev, _ = seg(g); x = e[3]; by = x['by']
            if x['own']: add('own_goal', max(prev, g - 5 * FPS), g, by, 100 - abs(B[max(prev, g - 60), 0]), team=e[2], goal=g); continue
            if by < 0: continue
            kind = 'goal_pass' if x['assist'] >= 0 else 'goal_far' if x['from_m'] > 14 else 'goal'
            # did he run with it first?
            t = g
            while t > prev and own[t - 1] != by and t > g - 60: t -= 1
            s = t
            while s > prev and own[s - 1] == by: s -= 1
            ran = float(step[s:t, by].sum()) if t > s else 0.
            if ran > 9 and kind != 'goal_pass': kind = 'goal_run'
            pl = length(B, own, [q for q in f['events'] if q[1] == 'pass' and q[2] == x['assist'] and 0 <= g - q[0] < 200][-1][0]) if x['assist'] >= 0 and any(q[1] == 'pass' and q[2] == x['assist'] and 0 <= g - q[0] < 200 for q in f['events']) else 0
            if x['assist'] >= 0:
                q_ = [q for q in f['events'] if q[1] == 'pass' and q[2] == x['assist'] and 0 <= g - q[0] < 200]
                if q_ and bounced(B, own, q_[-1][0]): add('goal_wall', max(prev, g - 6 * FPS), g, by, 60 + pl + x['from_m'], team=e[2], goal=g, frm=round(x['from_m']), assist=x['assist'], how=x['how'], plen=pl)
            add(kind, max(prev, g - 6 * FPS), g, by, {'goal_pass': 60 + pl + (x['how'] == 1) * .5 * x['from_m'], 'goal_run': 40 + ran, 'goal_far': 30 + x['from_m'], 'goal': 20}[kind], team=e[2], goal=g, frm=round(x['from_m']), ran=round(ran), assist=x['assist'], early=g - prev < 75, how=x['how'], plen=pl)
        # passes in a row by one team, the other side never touching it
        ps = [e for e in f['events'] if e[1] in ('pass', 'won', 'goal')]; chain = []
        for e in ps + [[9e9, 'won', 0, 0]]:
            if e[1] == 'pass' and (not chain or (e[2] < 3) == (chain[-1][2] < 3) and e[0] - chain[-1][0] < 6 * FPS): chain.append(e); continue
            if len(chain) >= 3:
                a, b = chain[0][0] - 45, chain[-1][0] + 20; gg = [g for g in G if 0 <= g - chain[-1][0] < 90]
                add('passes', a, gg[0] if gg else b, chain[-1][2], len(chain) * 10 + (25 if gg else 0), n=len(chain), team=int(chain[0][2] > 2), goal=gg[0] if gg else None)
            chain = [e] if e[1] == 'pass' else []
        # saves: a hard shot stopped by a man close to his own goal
        for e in f['events']:
            if e[1] == 'shot':
                fr = e[0]; opp = range(3, 6) if e[2] < 3 else range(0, 3); w = slice(fr + 3, min(n, fr + 45))
                for p in opp:
                    hom = (P[w, p, 0] * flip[p] < -15.5) & (d[w, p] < 1.0)
                    if hom.any() and not any(fr <= g <= fr + 60 for g in G):
                        t = fr + 3 + int(hom.argmax()); add('save', fr - 45, t + 40, p, 20 + e[3], n=round(e[3]), shooter=int(e[2])); break
        # a loose ball lies next to a man and he does nothing with it
        slow = np.concatenate([[9], np.sqrt((np.diff(B, axis=0) ** 2).sum(-1)) * FPS])
        for p in range(6):
            for a, b in runs((own < 0) & (slow < .6) & (d[:, p] < 2.2), 4 * FPS): add('ignored', a - 15, min(b + 15, a + 9 * FPS), p, b - a, n=round((b - a) / FPS), far=round(float(d[a:b, p].mean()), 1))
        # runs the wrong way with it
            for a, b in runs(own == p, FPS):
                back = float((B[a, 0] - B[b - 1, 0]) * flip[p])
                if back > 8: add('wrongway', a - 20, b + 20, p, back, n=round(back))
        # misses from close: a hard shot from under 9 m that hits the wall beside the goal
        for e in f['events']:
            if e[1] == 'shot' and e[3] < 9:
                fr = e[0]; w = B[fr:min(n, fr + 40)]; hit = np.flatnonzero((np.abs(w[:, 0]) > 19.6) & (np.abs(w[:, 1]) > 2.5) & (w[:, 0] * flip[e[2]] > 0))
                if len(hit) and not any(fr <= g <= fr + 50 for g in G) and (own[fr + 3:fr + int(hit[0])] < 0).all(): add('miss', fr - 90, fr + int(hit[0]) + 25, e[2], 30 - e[3], n=round(e[3]))
        # takes it off somebody and scores himself, within four seconds
        for i, e in enumerate(goals):
            if e[3]['by'] >= 0 and not e[3]['own'] and e[3]['assist'] < 0:
                g = e[0] + SUB; v = [q for q in f['events'] if q[1] == 'won' and q[2] == e[3]['by'] and 0 < g - q[0] < 4 * FPS]
                if v: add('steal_goal', max(seg(g)[0], v[-1][0] - 45), g, e[3]['by'], 45 + round(abs(B[v[-1][0], 0] - B[g - 1, 0])), team=e[2], goal=g, frm=round(e[3]['from_m']))
        # somebody stays home: one man in his own goal area most of the match while the ball is elsewhere
        for t in (0, 1):
            x = P[:, 3 * t:3 * t + 3, 0] * flip[3 * t]; home = (x < -13).mean(0); p = int(home.argmax())
            if home[p] > .55: out.append(dict(kind='keeper', match=mi, a=0, b=n - 1, who=3 * t + p, score=float(home[p] * 100), n=round(home[p] * 100)))
    return out


def habits(films):
    """how each team scores and what it does without the ball: for the scouting report. Every goal counts once, in the first line that fits. [team A, team B]"""
    out = []
    for t in (0, 1):
        g = dict(gift=0, steal=0, one_two=0, far=0, run=0, close=0); n = 0; hold = []; back = front = fr = wp = wg = np_ = 0; q = np.zeros(6)
        for f in films:
            F = np.asarray(f['frames'], np.float32); P = F[:, :12].reshape(-1, 6, 2); B = F[:, 24:26]; own = F[:, 26].astype(int); s = (1 if t == 0 else -1) * (-1 if f['swap'] else 1); ps = [e for e in f['events'] if e[1] == 'pass']; mine = P[:, 3 * t:3 * t + 3]
            x = mine[..., 0] * s; b = B[:, 0] * s; fr += len(F); back += int((((x < -9).sum(1) >= 1) & (b > 0)).sum()); front += int((((x - b[:, None]) > 6).sum(1) >= 1).sum())
            ch = np.flatnonzero(np.diff(own) != 0) + 1; hold += [len(z) / FPS for z in np.split(own, ch) if z[0] >= 0 and z[0] // 3 == t]
            hit = {e[0]: bounced(B, own, e[0]) for e in ps if e[2] // 3 == t}; wp += sum(hit.values()); np_ += len(hit)
            for e in f['events']:
                if e[1] != 'goal' or e[2] != t: continue
                n += 1; z = e[3]; wg += z['assist'] >= 0 and any(hit.get(q_[0]) for q_ in [q_ for q_ in ps if q_[2] == z['assist'] and 0 <= e[0] + SUB - q_[0] < 200][-1:]); k = e[0] + SUB; by = z['by']
                if z['own']: g['gift'] += 1; continue
                if z['assist'] >= 0: g['one_two'] += 1; continue                       # straight after a pass
                if any(q_[1] == 'won' and q_[2] == by and 0 < k - q_[0] < 4 * FPS for q_ in f['events']): g['steal'] += 1; continue
                if z['from_m'] > 12: g['far'] += 1; continue
                j = k
                while j > 0 and own[j - 1] != by and k - j < 60: j -= 1
                i = j
                while i > 0 and own[i - 1] == by: i -= 1
                d = np.sqrt((np.diff(P[i:j, by], axis=0) ** 2).sum(-1)); g['run' if d[d < 1].sum() > 9 else 'close'] += 1
        m = len(films); out.append(dict(goals=round(n / m, 2), kinds=g, hold=round(float(np.mean(hold)) if hold else 0, 2), man_back=round(back / max(1, fr), 2), man_ahead=round(front / max(1, fr), 2), wall_passes=[int(wp), np_], wall_goals=[int(wg), n]))
    return out


def tally(films):
    """per match averages that the captions and the table use"""
    M = len(films); g = sum(sum(f['score']) for f in films) / M; ev = [e for f in films for e in f['events']]
    c = lambda k: round(sum(e[1] == k for e in ev) / M, 2)
    own = sum(e[1] == 'goal' and e[3]['own'] for e in ev)
    near = np.mean([(np.sqrt(((np.asarray(f['frames'])[:, :12].reshape(-1, 6, 2) - np.asarray(f['frames'])[:, None, 24:26]) ** 2).sum(-1)) < 4).sum(1).mean() for f in films])
    return dict(matches=M, goals=round(g, 2), shots=c('shot'), passes=c('pass'), won=c('won'), own_goals=own, near_ball=round(float(near), 2))
