"""Turns real moments into questions, with every answer marked. One function a kind; nothing returned = not a fair question.
K the keeper · P the pass · S lights out · N what happens next"""
import numpy as np, model as M, passes as P
from model import G0, G1, GX
STEP, RING = .8, 5.6                                             # the marking grid (m), and how far a defender gets in his second
def disc(c, r, lo=(.5, .6), hi=(67.5, 60)):
    g = np.arange(-int(r / STEP) - 1, int(r / STEP) + 2) * STEP; X, Y = np.meshgrid(g, g); q = np.c_[X.ravel(), Y.ravel()] + c; return q, (np.hypot(X, Y).ravel() <= r + STEP * .7) & (q[:, 0] > lo[0]) & (q[:, 0] < hi[0]) & (q[:, 1] > lo[1]) & (q[:, 1] < hi[1]), len(g)
def near(q, p): return int(np.hypot(*(q - p).T).argmin())
def path(a, b, q):                                               # q: how far along a->b its nearest point is, and how far away
    d = b - a; u = np.clip(((q - a) @ d) / max(1e-9, float(d @ d)), 0, 1); return u, np.hypot(*(q - a - u[:, None] * d).T)
def on_target(m): e, z = m.m["end"], m.m.get("endZ"); return G0 < e[0] < G1 and e[1] <= 1.2 and (z is None or z < 2.44)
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
        out.append(dict(kind="S", sep=sep, man=-1, t=f * m.dt, go=f * m.dt, find=inn, c=c, fair=float(min(sep, 5) / 5 + (len(inn) == 5) * .3 + min(np.std(p[:, 0]), 7) / 12)))
    return sorted(out, key=lambda a: -a["fair"])[:1]
def shoot(m):
    """The real picture as he hits it. What happens next? The answer is what did."""
    o = m.m.get("outcome")
    if m.m["what"] != "shot" or m.keeper is None or m.m.get("type") == "Penalty" or o not in ("Goal", "Saved", "Off T", "Blocked", "Post"): return []
    b = m.ball[20, :2]; e = m.m["end"]; d = float(np.hypot(b[0] - GX, b[1])); wide = abs(e[0] - GX) - 3.66
    return [dict(kind="N", man=-1, t=4.0, go=4.0, end=o, dist=d, c=b, fair=float((o == "Goal") * .5 + (d < 16) * .5 + (.4 if wide < 1.5 else 0) + min(m.m.get("xg") or 0, .4)))]
def good(q):
    """THE RULE every real moment must pass. Clear best answer, a reason you can see, real danger, easy to read on a phone. If not, why it is out."""
    m, k = q["m"], q["kind"]; e = m.m.get("end") or [0, 99]; danger = m.m.get("outcome") in ("Goal", "Saved", "Post") or (e[1] <= 1.2 and G0 - .3 < e[0] < G1 + .3)
    if k == "N": return "a hopeful one from far out" if q["dist"] > 22 else "nothing in it" if (m.m.get("xg") or 0) < .06 and q["end"] != "Goal" else True
    if k == "P":
        rest = sorted((p for i, (p, _) in q["mark"].items() if i != q["to"]), reverse=True); return "another pass was as good" if rest[0] > 68 else "too few men to choose from" if len(q["mark"]) < 4 else "nothing comes of it" if not (danger or (m.m.get("xg") or 0) > .1) else True
    if k == "K": return "the shot was off target" if not q["on"] else "standing on the line is fine too" if q["stay"] > .5 else "almost anywhere is fine" if q["good"] > .2 else "too far out" if q["dist"] > 23 else "the real keeper stood somewhere else" if q["pro"] < .45 else True
    if k == "S": return "not five of them" if len(q["find"]) != 5 else "no danger" if m.ball[round(q["t"] / m.dt), 1] > 32 else "two stand on each other" if q["sep"] < 3.2 else True
KINDS = {"K": keep, "P": give, "S": look, "N": shoot}
