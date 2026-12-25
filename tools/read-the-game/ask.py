"""Turns real moments into questions, with every answer marked. One function a kind; nothing returned = not a fair question.
D the defender · K the keeper · P the pass · S lights out · B where's the ball"""
import numpy as np, model as M, passes as P
from model import G0, G1, GX
STEP, RING = .8, 5.6                                             # the marking grid (m), and how far a defender gets in his second
def disc(c, r, lo=(.5, .6), hi=(67.5, 60)):
    g = np.arange(-int(r / STEP) - 1, int(r / STEP) + 2) * STEP; X, Y = np.meshgrid(g, g); q = np.c_[X.ravel(), Y.ravel()] + c; return q, (np.hypot(X, Y).ravel() <= r + STEP * .7) & (q[:, 0] > lo[0]) & (q[:, 0] < hi[0]) & (q[:, 1] > lo[1]) & (q[:, 1] < hi[1]), len(g)
def near(q, p): return int(np.hypot(*(q - p).T).argmin())
def path(a, b, q):                                               # q: how far along a->b its nearest point is, and how far away
    d = b - a; u = np.clip(((q - a) @ d) / max(1e-9, float(d @ d)), 0, 1); return u, np.hypot(*(q - a - u[:, None] * d).T)
def on_target(m): e, z = m.m["end"], m.m.get("endZ"); return G0 < e[0] < G1 and e[1] <= 1.2 and (z is None or z < 2.44)
def defend(m):
    """One second before the last pass. One defender. Where should he be when it is hit?"""
    lp = P.last_pass(m)
    if m.m["what"] != "shot" or not lp or not 5 < lp["d"] < 34 or lp["t"] < 1.55 or lp["got"] - lp["t"] < .3 or m.keeper is None: return []
    men, ball = m.at(lp["t"]); men0, _ = m.at(lp["t"] - 1); a = ball[:2]; got = m.ball[round(lp["got"] / m.dt), :2]; sp = max(8., lp["d"] / (lp["got"] - lp["t"])); high = lp["top"] > 1.9; out = []
    for k, i in enumerate(m.opp):
        c = men0[i]
        if np.hypot(*(c - got)) > 11 or c[1] > a[1] + 12 or not 1 < c[1] < 45: continue
        q, ok, n = disc(c, RING); ch = [x for x in M.choices(m, lp["t"], lp["by"], grid=q, k=k) if not x["off"]]
        if len(ch) < 2: continue
        L = np.stack([x["like"] for x in ch]); V = np.exp(L).sum(0); lo, hi = V[ok].min(), np.quantile(V[ok], .85); left = L.argmax(0)
        if hi < 1.35 * lo: continue
        s = np.clip((hi - V) / (hi - lo), 0, 1) ** 1.15; sv = M.lane(a, got, q, sp, high); cut = np.clip((sv + .3) / .8, 0, 1); s = np.maximum(s, .93 * cut); stop = sv > .3
        sh, e = m.at(4.0)[1][:2], np.array(m.m["end"][:2], float); u, n2 = path(sh, e, q); block = (n2 < .7) & (u > .05) & (u < .95) & ~stop; s = np.where(block, np.maximum(s, .75), s); at = near(q, men[i]); good = float((s[ok] > .8).mean())
        out.append(dict(kind="D", man=i, t=lp["t"] - 1, go=lp["t"], grid=s, ok=ok, n=n, c=c, stop=stop, block=block, left=np.array([x["man"] for x in ch])[left], pro=float(s[at]), stay=float(s[near(q, c)]), good=good, ratio=float(hi / lo), lp=lp, fair=float(min(1.2, np.log(hi / lo)) + min(good, .2) * 2 - max(0, good - .35) * 3 - .5 * s[near(q, c)] + .2 * stop[ok].any())))
    return sorted(out, key=lambda x: -x["fair"])[:2]
def keep(m):
    """The goal is empty and the shot is coming. Where does the keeper stand?"""
    if m.m["what"] != "shot" or m.keeper is None or m.m["body"] == "Head" or m.m.get("type") == "Penalty": return []
    men, ball = m.at(4.0); b = ball[:2]; dist = float(np.hypot(b[0] - GX, b[1]))
    if not 7 < dist < 26 or b[1] < 4: return []
    c = np.array([GX, 4.0]); q, ok, n = disc(c, 7.2, lo=(25.2, .2), hi=(42.8, 11.5)); ok &= np.hypot(*(q - b).T) > 1.8
    tx = np.linspace(G0 + .15, G1 - .15, 15); tz = np.array([.2, .7, 1.2, 1.75, 2.25]); T = np.array([(x, z) for x in tx for z in tz]); w = (.55 + np.abs(T[:, 0] - GX) / 3.6) * np.interp(T[:, 1], [.2, 1.2, 2.25], [1.15, .8, .75])
    a = np.arctan2(T[:, 0] - b[0], b[1]); opp = men[m.opp]; dx, dy = opp[:, 0] - b[0], b[1] - opp[:, 1]; dd = np.hypot(dx, dy); ang = np.arctan2(dx, np.maximum(dy, 1e-6)); half = np.arcsin(np.clip(.45 / np.maximum(dd, .45), 0, 1)); w = w * np.where(((np.abs(a[:, None] - ang) < half) & (dy > .3) & (opp[:, 1] > 0)).any(1), .3, 1)
    v = 23.0; d = np.c_[T[:, 0] - b[0], np.full(len(T), -b[1])]; L = np.hypot(*d.T); rel = q[:, None] - b; u = np.clip((rel * d).sum(-1) / L ** 2, 0, 1); dh = np.hypot(*(rel - u[..., None] * d).transpose(2, 0, 1)); z = T[:, 1] * u
    need = np.hypot(dh, np.maximum(0, z - 1.15) * .9); can = .85 + np.minimum(2.3, 4.2 * np.maximum(0, u * L / v - .2)); sv = ((1 / (1 + np.exp(-(can - need) / .22))) * w).sum(1) / w.sum()
    # marks = right angle x right distance off the line. The distance is what 726 real keepers did at the shot (python tools/read-the-game/keepers.py)
    n0 = b - [GX, 0]; D0 = np.hypot(*n0); n0 = n0 / D0; dep = (q - [GX, 0]) @ n0; typical = np.interp(D0, [5.5, 8, 11, 14, 18, 21, 25], [1.8, 2.4, 3.1, 3.6, 3.6, 3.2, 3.0]); sv[~ok] = 0
    same = np.array([sv[ok & (np.abs(dep - x) < .65)].max() if (ok & (np.abs(dep - x) < .65)).any() else 1 for x in dep]); angle = np.clip((sv / np.maximum(same, .02) - .5) / .47, 0, 1) ** 1.1
    s = angle * np.exp(-(np.maximum(0, np.abs(dep - typical) - .9) / 1.9) ** 1.5); s[~ok] = 0; s = s / s.max(); k = men[m.keeper]; g = near(q, k); lazy = float(s[near(q, [GX, .8])])
    e = np.array(m.m["end"][:2], float); on = on_target(m); ez = m.m.get("endZ"); r = np.array([e[0] - b[0], -b[1]]); Lr = float(np.hypot(*r)); ur = np.clip(((q - b) @ r) / Lr ** 2, 0, 1); far = np.hypot(*((q - b) - ur[:, None] * r).T); stop = on & (np.hypot(far, np.maximum(0, (ez if ez is not None else .8) * ur - 1.15) * .9) < .95 + np.minimum(2.3, 4.2 * np.maximum(0, ur * Lr / v - .2))); s = np.where(stop & ok, np.maximum(s, .6), s)      # a spot that really saves it is never a fail
    return [dict(kind="K", man=m.keeper, t=3.0, go=4.0, grid=s, ok=ok, n=n, c=c, stop=stop, block=np.zeros(len(q), bool), pro=float(s[g]) if np.hypot(*(q[g] - k)) < 1 else 0., stay=lazy, good=float((s[ok] > .8).mean()), dist=dist, on=on, fair=float(1.2 - lazy + abs(b[0] - GX) / 25 + (1.2 if on else 0) + (.25 if m.m["outcome"] == "Goal" else 0) - max(0, dist - 20) * .06))]
def give(m):
    """You have the ball. Who gets it?"""
    lp = P.last_pass(m)
    if m.m["what"] != "shot" or not lp or not 5 < lp["d"] < 36 or lp["t"] < 1.0 or lp["got"] - lp["t"] < .25 or m.keeper is None: return []
    t = lp["t"]; men, ball = m.at(t); ch = {x["man"]: x for x in M.choices(m, t, lp["by"])}; real = lp["to"]
    if real not in ch or ch[real]["off"]: return []
    see = [i for i in ch if abs(men[i][0] - np.clip((ball[0] + men[real][0]) / 2, 16, 52)) < 19 and men[i][1] < ball[1] + 14]; e = {i: float(np.exp(ch[i]["like"][0])) for i in see}; top = max(e.values()); v0 = float(M.shot(ball[None, :2], men[m.opp])[0]); mark = {}
    if len(see) < 3 or real not in see: return []
    for i in see:
        x = ch[i]; pts = 100 if i == real else 0 if x["off"] else int(min(85, round(85 * (e[i] / top) ** 1.25))); why = "off" if x["off"] else "cut" if x["lane"][0] > .35 else "tight" if x["open"][0] < 1.25 else "safe" if x["worth"][0] < .8 * v0 or men[i][1] > ball[1] + 1 else "good"; mark[i] = (pts, why)
    two = sorted((p for i, (p, _) in mark.items() if i != real), reverse=True)
    return [dict(kind="P", man=lp["by"], t=t, go=t, to=real, mark=mark, lp=lp, fair=float(min(1, e[real] / top) + .08 * min(6, len(see)) + .3 * (two[0] < 75) + .2 * (np.mean(two) < 45)))]
def look(m):
    """The lights go out: where were the reds?"""
    out = []
    for f in (7, 10, 13, 16, 19):
        men, ball = m.men[:, f], m.ball[f]; o = men[m.opp]; c = np.array([np.clip(ball[0] * .6 + 34 * .4, 17, 51), max(9., min(ball[1] - 4, 30))]); inn = [i for i, p in zip(m.opp, o) if abs(p[0] - c[0]) < 13 and -11 < p[1] - c[1] < 13 and p[1] > 1]
        if not 4 <= len(inn) <= 6: continue
        p = men[inn]; sep = float((np.hypot(*(p[:, None] - p[None]).transpose(2, 0, 1)) + np.eye(len(p)) * 99).min())
        if sep < 2.8: continue
        out.append(dict(kind="S", man=-1, t=f * m.dt, go=f * m.dt, find=inn, c=c, fair=float(min(sep, 5) / 5 + (len(inn) == 5) * .3 + min(np.std(p[:, 0]), 7) / 12)))
    return sorted(out, key=lambda a: -a["fair"])[:1]
def ball(m):
    """Everybody is looking at it. Where is the ball?"""
    out = []
    if m.m["what"] != "shot": return []                          # before a corner nobody is following the ball
    for f in range(6, 21, 2):
        men, b = m.men[:, f], m.ball[f, :2]; d = np.sort(np.hypot(*(men - b).T)); c = np.array([np.clip(b[0], 15, 53), np.clip(b[1] - 2, 9, 34)]); inn = (np.abs(men[:, 0] - c[0]) < 15) & (np.abs(men[:, 1] - c[1]) < 16)
        if m.ball[f, 2] > 1.2 or inn.sum() < 8 or not 3 < b[1] < 44 or not 3 < b[0] < 65: continue
        mid = np.median(men[inn], axis=0); out.append(dict(kind="B", man=-1, t=f * m.dt, go=f * m.dt, at=b.copy(), c=c, fair=float(min(12, np.hypot(*(b - mid))) / 12 + (1.0 < d[0] < 4) * .4 + min(12, inn.sum()) / 24)))
    return sorted(out, key=lambda a: -a["fair"])[:1]
KINDS = {"D": defend, "K": keep, "P": give, "S": look, "B": ball}
