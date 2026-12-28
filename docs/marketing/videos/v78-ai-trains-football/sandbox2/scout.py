"""Looks for things that really happened. python3 scout.py teamA_dir teamB_dir 3v3_g2400 [games] -> one line per moment, best first, by kind.
Every moment is (match seed, side swapped, match number, frame): the same line always brings back the same match."""
import sys, numpy as np
from play import play


def scout(A, B, tag, games=32, seed=1, secs=None, **k):
    st = tag.split('_')[0]; out = []; F = []
    for swap in (False, True):
        _, res, f = play(st, f'{A}/{tag}.pt', f'{B}/{tag}.pt', games // 2, seed + swap, film=True, swap=swap, secs=secs, **k); F += [(swap, i, q) for i, q in enumerate(f)]
    for swap, i, f in F:
        fr = f['frames']; K = f['k']; b = 8 * K; ev = f['events']; L = len(fr); own = fr[:, b + 3]; at = dict(m=len(out), swap=swap, i=i); add = lambda kind, t, score, **q: out.append((kind, round(float(score), 1), int(t), swap, i, q))
        goals = [e for e in ev if e[1] == 'goal']; last = 0
        for g in goals:
            t = g[0]; build = [e for e in ev if e[1] == 'pass' and last <= e[0] <= t and (e[2] < K) == (g[2] == 0)]; run = 0
            j = min(t, L - 2); who = own[max(0, j - 1)]; s = j
            while s > last and own[s] == own[j] >= 0: s -= 1
            d = float(np.hypot(*(fr[j, b:b + 2] - fr[s, b:b + 2]))) if own[j] >= 0 else 0
            if g[3]['own']: add('own goal', t, 10 - (t - last) / 200, team=g[2], by=g[3]['by'])
            else:
                add('goal', t, len(build) * 2 + g[3]['from_m'] / 5, team=g[2], by=g[3]['by'], passes=len(build), from_m=g[3]['from_m'], ran=round(d), assist=g[3]['assist'], since=round((t - last) / 30, 1), stole=min([round((t - e[0]) / 30, 1) for e in ev if e[1] == 'won' and last < e[0] <= t and (e[2] < K) == (g[2] == 0)] or [99]), lost=sum(e[1] == 'won' and last < e[0] <= t for e in ev))
                if t > L - 100: add('late goal', t, 10 + (t - L) / 30, team=g[2])
            last = t
        # nobody touches the ball for a long time
        s = 0
        for t in range(1, L):
            if own[t] >= 0 or t == L - 1:
                if t - s > 150: add('nobody', s, (t - s) / 30, until=t)
                s = t
        # somebody runs against a wall and keeps running
        for p in range(2 * K):
            x = np.abs(fr[:, 2 * p]); y = np.abs(fr[:, 2 * p + 1]); w = (x > x.max() - .15) & (x > 8) | (y > y.max() - .15) & (y > 6); c = 0
            for t in range(L):
                c = c + 1 if w[t] else 0
                if c == 90: add('wall', t - 90, 3, p=p)
        # one man keeps the ball very long
        s = 0
        for t in range(1, L):
            if own[t] != own[s] or t == L - 1:
                if own[s] >= 0 and t - s > 210: add('keeps it', s, (t - s) / 30, p=int(own[s]), until=t)
                s = t
        w = [e[0] for e in ev if e[1] == 'won']                 # a scrap: the most tackles inside six seconds
        if w: n, t0 = max((sum(t <= u < t + 180 for u in w), t) for t in w); add('scrap', max(0, t0 - 30), n)
        for e in ev:
            if e[1] == 'bar': add('bar', e[0], 1, p=e[2])
            if e[1] == 'saved': add('save', e[0], 1, p=e[2])
        ps = [e for e in ev if e[1] == 'pass']
        for a in range(len(ps)):                               # passes in a row by one team, the ball never lost
            c = a
            while c + 1 < len(ps) and (ps[c + 1][2] < K) == (ps[a][2] < K) and ps[c + 1][0] - ps[c][0] < 150 and not any(e[1] in ('won', 'goal') and ps[c][0] < e[0] < ps[c + 1][0] for e in ev): c += 1
            if c - a >= 2 and (a == 0 or ps[a][0] - ps[a - 1][0] > 150 or (ps[a - 1][2] < K) != (ps[a][2] < K)): add('passes', ps[a][0], c - a + 1, team=int(ps[a][2] >= K), until=ps[c][0])
    return sorted(out, key=lambda q: (q[0], -q[1])), F


if __name__ == '__main__':
    out, F = scout(sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 32); n = {}
    for q in out:
        n[q[0]] = n.get(q[0], 0) + 1
        if n[q[0]] <= 6: print(q)
    print({k: round(v / len(F), 2) for k, v in n.items()}, 'per match')
