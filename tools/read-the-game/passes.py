"""Who had the ball when: the last clean pass before each real shot."""
import numpy as np
def owners(M, near=1.9):
    out = []
    for k in range(M.n):
        d = np.hypot(*(M.men[:, k] - M.ball[k, :2]).T); j = int(d.argmin()); out.append((j, float(d[j])) if d[j] < near and M.ball[k, 2] < 2.2 else None)
    return out
def last_pass(M):
    """(when he let go, passer, when the shooter had it, shooter) in seconds from the first frame, or None"""
    if M.you is None: return None
    q = owners(M); last = None
    for f in range(M.n - 1, -1, -1):
        if q[f] and M.side[q[f][0]] == "mate": last = (f, q[f][0]); break
        if q[f] and M.side[q[f][0]] in ("opp", "keeper") and q[f][1] < 1: return None
    if not last: return None
    f, j = last; r = next((g for g in range(f + 1, M.n) if q[g] and q[g][0] == M.you), M.n - 1); a, b = M.ball[f, :2], M.ball[r, :2]
    return dict(t=f * M.dt, by=j, got=r * M.dt, to=M.you, d=float(np.hypot(*(b - a))), top=float(M.ball[f:r + 1, 2].max()))
