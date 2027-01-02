"""Full-time videos: the parts every game is built from, on top of the Pochettino film's scenes (v86). A game = games/<g>.json (words) + games/<g>.py (SHOTS made of these parts)."""
import os, sys, functools
from PIL import ImageOps
_S = open(os.path.dirname(os.path.abspath(__file__)) + "/../../v86-poch-turnaround/long/scenes86.py").read(); exec(compile(_S, "scenes86.py", "exec"))
_eg = KT.engraving
def _engraving(*a, **k):
    """The sketch behind the chapter cards: our own 3D ground (games/card.jpg, in git). The old photo was lost with the machine, 31 Dec."""
    o = Image.open; me = os.path.dirname(os.path.abspath(__file__)) + "/games/card.jpg"; Image.open = lambda p, *q, **r: o(me if str(p).endswith("bay_cbs.jpg") else p, *q, **r)
    try: return _eg(*a, **k)
    finally: Image.open = o
KT.engraving = _engraving
GAME = os.environ["FT"]; PH = "/dev/shm/ft/"; _PJ = json.load(open(os.path.dirname(os.path.abspath(__file__)) + "/games/photos.json")); CRED = {k: v["credit"] for k, v in _PJ.items()}
@functools.lru_cache(4)
def _ph(n):
    from PIL import ImageFilter
    f = PH + n
    if not os.path.exists(f):
        import subprocess; i = n[1:].split(".")[0]; subprocess.run(["curl", "-sS", "-L", "-m", "25", "-A", "Mozilla/5.0", _PJ[i]["url"], "-o", f], check=True)
    m = Image.open(f).convert("RGB"); w, h = m.size; k = 2208 / w; m = m.resize((2208, int(h * k + 1)), Image.LANCZOS); pad = int(m.height * .085); top = ImageOps.flip(m.crop((0, 0, 2208, pad))).filter(ImageFilter.GaussianBlur(26)); o = Image.new("RGB", (2208, m.height + pad)); o.paste(m, (0, pad)); o.paste(top, (0, 0)); return o
TEXTS = set(); CREAM = KT.CREAM; BLUE = (36, 96, 190); BGP = ["dusk"]
def K(n, shirt, shorts, socks, ink=(255, 255, 255), sleeve=None):
    """Three men of a club: n0 light, n1 medium, n2 dark."""
    for i, sk in enumerate((LT, MD, DK)):
        k = _p(shirt, shorts, socks, sk, str((9, 7, 5)[i]), n.upper(), hair=((90, 64, 40), (34, 26, 20), (24, 18, 14))[i]); k["ink"] = ink
        if sleeve: k["sleeve"] = sleeve
        F.KITS[n + str(i)] = k
WH = (244, 244, 246); NV = (22, 30, 60); BK = (26, 26, 30)
K("brighton", (20, 90, 190), WH, (20, 90, 190)); K("arsenal", (214, 24, 36), WH, WH, sleeve=WH); K("hull", (240, 150, 30), BK, (240, 150, 30), BK); K("newcastle", (196, 176, 222), (60, 40, 110), (60, 40, 110), (50, 30, 90)); K("magpies", (40, 40, 46), BK, BK); K("leeds", WH, WH, WH, (30, 70, 160)); K("leedsy", (244, 196, 40), (40, 60, 120), (244, 196, 40), (30, 50, 110)); K("city", (120, 190, 230), WH, (120, 190, 230)); K("sunderland", (214, 40, 50), BK, BK); K("united", (206, 26, 40), WH, BK); K("chelsea", (24, 60, 180), (24, 60, 180), WH); K("villa", (120, 24, 60), WH, (130, 190, 230)); K("spurs", WH, NV, WH, NV); K("palace", (30, 70, 170), (30, 70, 170), (30, 70, 170)); K("ipswich", (30, 70, 190), WH, (30, 70, 190)); K("bournemouth", (200, 24, 40), BK, BK); K("everton", (20, 60, 170), WH, WH); K("fulham", WH, BK, WH, BK); K("barca", (150, 24, 70), (24, 40, 110), (24, 40, 110), (250, 200, 60)); K("espanyol", (40, 110, 200), WH, (40, 110, 200)); K("sevilla", WH, WH, BK, (200, 24, 40)); K("depor", (50, 110, 200), (50, 110, 200), WH); K("forest", (200, 24, 40), WH, (200, 24, 40)); K("ownleeds", WH, WH, WH, (30, 70, 160))
for i in "012": F.KITS["brightonaway" + i] = dict(F.KITS["brighton" + i], shirt=(20, 90, 84), shorts=(20, 90, 84), socks=(20, 90, 84))
def _t(c, w): return w if isinstance(w, (int, float)) else (c.w(w[0]) + w[1] if isinstance(w, tuple) else c.w(w) - .1)
def labels(im, u, c, L):
    """(text, when, x, y, size, colour): when = seconds, a word, or (word, + seconds)."""
    for i, (t, w, x, y, s, *col) in enumerate(L): TEXTS.add(t); at(im, u, _t(c, w), t, x + (SH[0] if x == 960 else 0), y, s, (col or [CREAM])[0], name="lb%d" % i)
CUR = [""]; SH = [0]
def nm(f, n):
    def g(u, c): CUR[0] = n; SH[0] = 0; r = f(u, c); g.__dict__.update(f.__dict__); return r
    g.__name__ = "s_" + n; return g
_n = [0]
def _id(p): _n[0] += 1; return p + str(_n[0])
def P(i, *L, fx=.5, fy=.3, z=(1.0, 1.08), sc=None):
    """A real photo, full frame. sc = (a, sa, b, sb): the final score on it."""
    def f(u, c):
        im = photo(f"p{i}.jpg", u, c.D, fx, fy, *z, CRED.get(str(i), "")); labels(im, u, c, L)
        if sc: score(im, u, *sc, x=SAFE[0] + 20, y=190, big=1.5)
        return im
    return nm(f, _id("ph"))
def P2(i, j, *L, fx=(.5, .5), fy=.2):
    """Two real photos side by side."""
    def f(u, c):
        im = None
        for q, n in enumerate((i, j)):
            m = photo(f"p{n}.jpg", u, c.D, .5, fy, 1.0, 1.05, CRED.get(str(n), "") if q else "").copy(); w, h = m.size; x = int((w / 2) * fx[q]); m = m.crop((x, 0, x + w // 2, h)); im = im or Image.new(m.mode, (w, h)); im.paste(m, (q * w // 2, 0))
        ImageDraw.Draw(im).rectangle((W // 2 - 5, 0, W // 2 + 5, H), fill=(255, 255, 255)); labels(im, u, c, L); return im
    return nm(f, _id("duo"))
# Where a goal was hit from and where it went in, in the words of the official match report. +z is the striker's right as he faces goal.
ZONE = dict(PEN=(-11., 0.), FK=(-21., -3.), OUT=(-20., 1.5), BOX=(-12., .8), LEFT=(-11., -8.), RIGHT=(-11., 8.), SIXL=(-5., -3.8), SIXR=(-5., 3.8), CLOSE=(-4., .8))
CORNER = dict(BL=(.5, -2.9), BR=(.5, 2.9), TL=(2.0, -2.8), TR=(2.0, 2.8), C=(.8, .4), HC=(2.0, .3))
GOALS = []
def _strike(t, left, px, pz, yaw):
    """His whole body at t, placed so that the foot meets the ball at exactly (px, pz)."""
    J = A.shotup(t, 0, 0, 0); f = np.array([ST[0], .11, ST[2]])
    if left: J = {(k[:-1] + ("R" if k[-1] == "L" else "L") if k[-1] in "LR" else k): v * np.array([1, 1, -1]) for k, v in J.items()}; f = f * np.array([1, 1, -1])
    o = A.put({"p": f}, 0, 0, yaw)["p"]; return A.put(J, px - o[0], pz - o[2], yaw)
def _go(t, px=-12.):
    """After the strike they run on, slowing down (31 Dec: frozen men looked like lag)."""
    q = max(0., t - A.TC - .75); return min(t, A.TC + .75) + (.62 if px < -8 else .22) * min(q, 3.2) * (1 - .1 * min(q, 3.2))
def G(place, man, gk, bug, side, when, how, *L, minute=None, wall=None, foe=None, mate=True, view=None):
    """A goal in 3D. how = "R BOX BR": foot, zone, corner, from the match report. bug = (A, sa, B, sb) before it; side 0/1 = who scores."""
    foot, zone, corner = how.split(); px, zz = ZONE[zone]; gy, gz = CORNER[corner]; pen, fk = zone == "PEN", zone == "FK"; GOALS.append(dict(how=how, bug=bug, side=side, minute=minute, start=(px, zz), end=(gy, gz)))
    view = view or ("behind" if zone in ("FK", "OUT") else "side"); yaw = 0 if pen or fk else -math.degrees(math.atan2(gz - zz, -px)) * .8; foe = foe or None; club = man[:-1]
    def f(u, c):
        T = .5 if pen else .35 + math.hypot(px, zz) / 42; tk = max(.4, min(_t(c, when), c.D - T - 1.0)); t = max(.2 if pen or fk else .45, A.TC + (u - tk)); J = _strike(_go(t, px), foot == "L", px, zz, yaw)
        f.tk = (tk, T); p0 = (px, .11, zz); p1 = (.12, gy, gz)
        if t >= A.TC: (b, sp), tr = ball_kick(t, A.TC, p0, p1, T, (1.3 if fk else .1 if gy < 1 else .35), 1.5 if fk else 0 if pen else .4)
        elif pen or fk: (b, sp), tr = (np.array(p0), None), None
        else: q = A.TC - t; d = 5. * q * .55 + .35 * abs(math.sin(q * 6)) * min(1, q * 2); y = math.radians(yaw); (b, sp), tr = (np.array(p0) - d * np.array([math.cos(y), 0, -math.sin(y)]), (0, 0, -30 * t)), None
        goal = u > tk + T; s = 1 if zz >= 0 else -1; line = lambda x: zz + (gz - zz) * (x - px) / (0 - px); near = zone in ("SIXL", "SIXR", "CLOSE")
        E = dict(side=(((px + 3.0, 1.5, zz + 7.4 * s), (px + .4, 1.0, zz * .8), 1440), ((px + 2.6, 1.7, zz + 10.4 * s), (px * .43, 1.0, zz * .5), 1090) if not near else ((px + 4.8, 1.6, zz + 8.4 * s), (px * .55, 1.0, zz * .5), 1240)), behind=(((px - 7.5, 2.4, zz + 2.6 * s), (px + 8, 1.0, zz * .4), 1160), ((px - 3.6, 2.2, zz + 2.4 * s), (-1, 1.1, 0), 1420)))[view]
        men = [(J, man, "s")]
        if pen: men += [(idle(x, z, 0 if i % 2 else 10, u, i), (club if i % 2 else foe) + str(i % 3), "o%d" % i) for i, (x, z) in enumerate([(-17.6, -11.), (-17.4, -9.2), (-20.9, -4.0), (-21.2, 1.6), (-17.8, 8.8), (-17.5, 10.8)])]
        elif foe:
            k = _go(t, px); men.append((A.run(max(.1, k + .3), px - 11.6, zz - 2.3 * s, 0, v=5.6), foe + "1", "ch"))                                        # the man chasing him
            if not near: men += [(idle(px * .55, line(px * .55) - 2.0 * s, 180, u, 2), foe + "0", "d0"), (idle(px * .32, line(px * .32) + 2.3 * s if abs(line(px * .32)) < 5 else 0., 180, u, 3), foe + "2", "d1")]
            else: men.append((idle(px * .8, zz - 4.2 * s, 150, u, 2), foe + "0", "d0"))
        if mate and not pen and not fk: men.append((A.run(max(.1, _go(t, px)), px - 7.0, zz - 7.0 * s, 0, v=5.2), club + "2", "mt"))
        if wall:
            y = math.atan2(gz * .4 - zz, -px); wx, wz = px + 9.15 * math.cos(y), zz + 9.15 * math.sin(y); men += [(idle(wx, wz + .62 * (i - 1.5), 180, u, i), wall + str(i % 3), "w%d" % i) for i in range(4)]
        C = cm(u, tk + T, *E, cy=570); im = pic(place, C, men, balls=[(b, sp)], trail=tr, t=u, **(dict(ap=0.0) if pen else {}), cheer=sstep(tk + T, tk + T + .5, u), far=[(A.keeper(t, A.TC + (.12 if pen else .16), (gz * .62 if not pen else -gz * .8) if abs(gz) > 1 else 1.2), gk)])
        q = list(bug)
        if goal: q[1 + 2 * side] += 1
        score(im, u + 1, *q, x=SAFE[0] + 20, y=190, big=1.6)
        if minute: at(im, u + 1, .1, minute, SAFE[0] + 60 + 14 * len(minute), 330, 54, YEL, name="mn")
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("goal"))
def _feed(place, n1, n2, t1n, t2n, gk, foe, bug, side, P1, E, end, w1, dt, how, eyes, minute, *L, head=False, T=.42):
    """One man makes it, the other finishes it: n1 plays it from P1 at w1, n2 meets it at E dt later (left foot, right foot or his head), it goes in at end."""
    P1, E, end = (np.array(x, float) for x in (P1, E, end))
    def f(u, c):
        t1 = max(.45, _t(c, w1)); t2 = t1 + dt; y1 = -math.degrees(math.atan2(E[2] - P1[2], E[0] - P1[0])); y2 = -math.degrees(math.atan2(end[2] - E[2], end[0] - E[0])) * .8; a, b_ = A.TC + (u - t1), A.TC + (u - t2)
        J1 = _strike(_go(max(.2, a), P1[0]), False, P1[0], P1[2], y1)
        if head:
            q = min(1, max(0, (u - t1) / dt)); hop = .42 * math.sin(math.pi * min(1, max(0, (u - t2 + .28) / .56))); x = E[0] - .32 - 3.2 * (1 - q); J2 = A.pose_at(A.run_p(u, 1.5, .8), x, E[2] - .05, 0) if u < t2 - .28 else A.pose_at(A.ps(A.STAND, pitch=10 + 22 * min(1, max(0, (u - t2 + .1) / .2)), nod=10, aLf=40, aLab=50, aRf=40, aRab=50, Lk=30, Rk=45), E[0] - .32, E[2] - .05, 0); J2 = {k: v + np.array([0, hop, 0]) for k, v in J2.items()}
        else: J2 = _strike(_go(max(.2, b_), E[0]), how == "L", E[0], E[2], y2)
        if u < t1: d = 5. * (t1 - u) * .55; yr = math.radians(y1); b, tr = P1 - d * np.array([math.cos(yr), 0, -math.sin(yr)]), None
        elif u < t2: b, tr = fly(P1, E, (u - t1) / dt, 1.6 if head else .05), None
        else: (b, _), tr = ball_kick(b_, A.TC, E, end, T, .05, 0)
        goal = u > t2 + T; C = cm(u, t2 + T + .3, *eyes, cy=570); im = pic(place, C, [(J1, n1, "p"), (J2, n2, "s"), (idle(E[0] - .6, E[2] + 1.9, 180, u), foe + "0", "d0"), (idle((P1[0] + E[0]) / 2 + 1.6, (P1[2] + E[2]) / 2 + 1.2, 190, u, 2), foe + "1", "d1"), (A.run(max(.1, min(u, t2 + .5)), P1[0] - 9, P1[2] + 3.2, 0, v=5.0), foe + "2", "d2")], balls=[(b, (0, 0, -20 * u))], trail=tr, t=u, cheer=sstep(t2 + T, t2 + T + .5, u), far=[(A.keeper(u, t2 + .08, -.9 if end[2] < 0 else .9), gk)])
        if u < t2: tag(im, C, "p", t1n)
        if u > t1 - .1: tag(im, C, "s", t2n)
        q = list(bug); q[1 + 2 * side] += int(goal); score(im, u + 1, *q, x=SAFE[0] + 20, y=190, big=1.6); at(im, u + 1, .1, minute, SAFE[0] + 60 + 14 * len(minute), 330, 54, YEL, name="mn"); labels(im, u, c, L); illus16(im); return im
    return f
def feed(place, *a, **k):
    """One man makes it, another finishes it (see _feed): for goals with an assist, and headers."""
    P1, E, end = a[8:11]; GOALS_FED.append(dict(minute=a[14], start=E, end=end)); return nm(_feed(place, *a, **k), _id("feed"))
GOALS_FED = []
def HD(place, club, foe, bug, side, w, crosser, scorer, corner, minute, *L, wing=-1, gk="kgreen", dt=.8):
    """A header from a cross (wing -1 = his left, +1 = his right). w = the moment he heads it."""
    gy, gz = CORNER[corner]; w1 = (w[0], w[1] - dt) if isinstance(w, tuple) else (w, -dt - .1) if isinstance(w, str) else w - dt; m = wing
    return feed(place, club + "2", club + "1", crosser, scorer, gk, foe, bug, side, (-8.5, .11, 17.5 * m), (-8.0, 2.05, -.4 * m), (.5, max(.5, gy), gz), w1, dt, "H", (((-22, 3.0, 27 * m), (-6.5, 1.0, 17.5 * m), 1050), ((-19, 2.7, 11 * m), (-5, 1.3, -.2 * m), 1250)), minute, *L, head=True, T=.35)
def brk(place, a, d, *L, x=-52., v=6.6, n=2, mates=1):
    """A break at speed: a man with the ball, a team-mate outside him, defenders chasing."""
    def f(u, c):
        p = x + v * u; J = A.run(u, x, -1, 0, v=v); men = [(J, a + "1", "s")] + [(A.run(u + .3 * i, x - 1.5 * i, -7.5 - 3 * i, 0, v=v * 1.02), a + str((2 * i) % 3), "m%d" % i) for i in range(mates)] + [(A.run(u + .2 + .3 * i, x - 4.2 - 2.2 * i, 2.4 + 2.0 * i, 0, v=v * .96), d + str(i % 3), "d%d" % i) for i in range(n)] + [(A.run(u, x + 15 + v * .35 * u, 1.5, 180, v=v * .28), d + "2", "fr")]
        b = (p + .75 + .35 * abs(math.sin(u * 4.6)), .11, -.75); D = c.D; e = lambda q: ((q + 7.8, 1.7, 8.6), (q + 1.6, 1.0, -1.6), 1560); C = cm(u, D, e(x + .3), e(x + v * D), cy=580); im = pic(place, C, men, balls=[(b, (0, 0, -v / .11 * u))], t=u, ap=.6); labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("break"))
def block(place, d, a, *L, ball=1):
    """A team sitting in: two lines across the box, the other side passing round it."""
    def f(u, c):
        men = [(idle(-9.5 - .5 * (i % 2), -9 + 4.5 * i + .5 * math.sin(u * .8), 180, u, i), d + str(i % 3), "b%d" % i) for i in range(5)] + [(idle(-18.0 + .4 * (i % 2), -8 + 5.2 * i + .6 * math.sin(u * .8), 180, u, i + 4), d + str((i + 1) % 3), "m%d" % i) for i in range(4)]
        S_ = [(-30., -14.), (-32., -4.), (-32., 6.), (-29., 15.)]; men += [(idle(px, pz, 0, u, i), a + str(i % 3), "a%d" % i) for i, (px, pz) in enumerate(S_)]; q = u / 1.0; i = int(q) % 6; o = [0, 1, 2, 3, 2, 1]; p0, p1 = S_[o[i]], S_[o[(i + 1) % 6]]; k = min(1, (q % 1) / .75); b = (p0[0] + (p1[0] - p0[0]) * k + .6, .11, p0[1] + (p1[1] - p0[1]) * k)
        C = cm(u, c.D, ((-52, 15, 3), (-16, 0, 0), 1180), ((-47, 13, -3), (-14, 0, 0), 1200), cy=500); im = pic(place, C, men, balls=[(b, (0, 0, -20 * u))], t=u, ap=.2, far=[(A.keeper(u, 99, 0), "kgreen")]); labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("block"))
def press(place, a, d, *L, go="after"):
    """Man for man, high up: each of ours runs at one of theirs in front of their own goal."""
    D0 = [(-7., 0.), (-14., -10.), (-14., 10.), (-23., -3.), (-24., 7.)]
    def f(u, c):
        t = _t(c, go); k = sstep(t, t + 1.3, u); men = []; R = []
        for i, (x, z) in enumerate(D0):
            men.append((idle(x, z, 180, u, i), d + str(i % 3), "d%d" % i)); p0 = np.array([x - 9., z * .8]); p1 = np.array([x - 1.7, z + .3]); p = p0 + (p1 - p0) * k; R.append((p0, p1)); men.append((A.pose_at(A.run_p(u + .2 * i, 1.5, .9), p[0], p[1], 0) if .02 < k < .97 else idle(p[0], p[1], 0, u, i + 3), a + str(i % 3), "a%d" % i))
        C = cm(u, c.D, ((-46, 14, 9), (-13, 0, 0), 1190), ((-42, 12, 6), (-13, 0, 0), 1230), cy=500); im = pic(place, C, men, balls=[((-7.6, .11, .3), None)], t=u, ap=.2, far=[(A.keeper(u, 99, 0), "kgreen")])
        if u > t: [ln(im, C, [tuple(p0), tuple((p0 + p1) / 2), tuple(p1)], YEL, 6, (u - t) / .8) for p0, p1 in R]
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("press"))
def switch(place, a, d, *L, off="takes", to="front"):
    """The winger goes from the left to the middle."""
    def f(u, c):
        k = sstep(_t(c, off), _t(c, to) + .2, u); p0, p1 = np.array([-33., -21.]), np.array([-22., 0.]); p = p0 + (p1 - p0) * k; J = A.pose_at(A.run_p(u, 1.3, .8), p[0], p[1], 60) if .02 < k < .98 else idle(p[0], p[1], 0, u); men = [(J, a + "1", "r")] + [(idle(x, z, 0, u, i), a + str(i % 3), "t%d" % i) for i, (x, z) in enumerate([(-38., -8.), (-38., 8.), (-33., 20.), (-46., 0.)])] + [(idle(x, z, 180, u, i + 5), d + str(i % 3), "d%d" % i) for i, (x, z) in enumerate([(-15., -5.), (-15., 5.), (-17., -16.), (-17., 16.)])]
        C = cm(u, c.D, ((-66, 20, 0), (-26, 0, 0), 1230), ((-62, 18, 0), (-25, 0, 0), 1260), cy=500); im = pic(place, C, men, t=u, ap=.1, under=rings([tuple(p)], r=1.6), far=[(A.keeper(u, 99, 0), "kgreen")])
        if k > .02: ln(im, C, [tuple(p0), tuple((p0 + p) / 2), tuple(p)], YEL, 8)
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("switch"))
# The look (Harry, 31 Dec: "the cuts seem a bit flatter ... not as many cutouts relevant, same backgrounds consistently"): games/looks.json gives each game its backgrounds, one after another, and the man each number is about.
sys.path.append(os.path.dirname(os.path.abspath(__file__)) + "/../../v87-rashford-756/long"); import look2 as L2
L2.CUT = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + "/../../../../../.recordings/fulltime-cuts") + "/"; LOOK = json.load(open(os.path.dirname(os.path.abspath(__file__)) + "/games/looks.json"))[GAME]; _seen = {}
def Q(i, who, *L, fx=.5, fy=.1, wx=420, wy=400):
    """A pundit's real words over his photo, read by a stock voice: the screen says so."""
    def f(u, c):
        im = photo(f"p{i}.jpg", u, c.D, fx, fy, 1.0, 1.08, CRED.get(str(i), "")); TEXTS.add(who); at(im, u, .05, who, wx, wy, 50, CREAM, name="who"); labels(im, u, c, L); L2.fine(im, y=1525 if TALL else 1036); return im
    return nm(f, _id("quote"))
def _stad(u, c, place=None): return ground(place or BGP[0], u, c.D, ((-58, 9, 30), (-44, 5, -14), 1050), ((-53, 7.5, 26), (-44, 5, -14), 1090))
def _bg(u, c, place=None, key=None, side=False):
    k = LOOK["bg"][ORDER.index(CUR[0]) % len(LOOK["bg"])] if CUR[0] in ORDER else LOOK["bg"][0]
    if k.startswith("duo|"): _, i, *q = k.split("|"); _ph(f"p{i}.jpg"); k = "|".join(["duo", f"{PH}p{i}.jpg", *q])
    im = _stad(u, c, place) if k == "stad" else L2.ground2(k, u, c.D, 1 if ORDER.index(CUR[0]) % 2 else -1) if CUR[0] in ORDER else L2.ground2(k, u, c.D); m = LOOK["men"].get(key)
    if m:
        i, h = (m, 800) if isinstance(m, int) else m
        if side: SH[0] = -300; L2.man(im, f"p{i}", u, 1500, h, -1)
        else: L2.man(im, f"p{i}", u, W / 2, h - 60, -1, drift=0)
        cr = CRED.get(str(i), ""); cr and L2.cred(im, cr)
    return im
ORDER = []
def bars(head, rows, *L, place=None, split=50, who="THE BALL"):
    """How much of the ball: one bar a game, (name, per cent, result, when)."""
    def f(u, c):
        im = _bg(u, c, place, head); TEXTS.add(head); at(im, u, .05, head, W / 2, 215, 60, CREAM, name="hd"); d = ImageDraw.Draw(im); n = len(rows); gap = min(118, 500 // n)
        for i, (a, pc, res, w) in enumerate(rows):
            t = _t(c, w)
            if u < t: continue
            k = eout(min(1, (u - t) / .5)); y = 310 + i * gap; h = min(64, gap - 22); x0, x1 = 620, 1500; d.rectangle([x0 + 6, y + 6, x1 + 6, y + h + 6], fill=(14, 17, 22)); d.rectangle([x0, y, x1, y + h], fill=(90, 96, 108)); xe = x0 + (x1 - x0) * pc / 100 * k; d.rectangle([x0, y, xe, y + h], fill=BLUE if pc >= split else YEL); d.rectangle([(x0 + x1) / 2 - 2, y - 6, (x0 + x1) / 2 + 2, y + h + 6], fill=WHITE)
            d.text((x0 - 24, y + h / 2), a, font=PX(40), fill=WHITE, anchor="rm", stroke_width=3, stroke_fill=(14, 17, 22)); d.text((x0 + 20, y + h / 2), f"{int(round(pc * k))}%", font=AN(int(h * .8)), fill=WHITE if pc >= split else INK, anchor="lm"); g = res[0]; col = GREEN if g == "W" else RED if g == "L" else (150, 156, 168); d.rectangle([x1 + 24, y, x1 + 190, y + h], fill=col); d.text((x1 + 107, y + h / 2), res[1:].strip(), font=AN(int(h * .72)), fill=WHITE, anchor="mm")
        reg("label:bars", (280, 300, 1700, 310 + n * gap)); labels(im, u, c, L); return im
    return nm(f, _id("bars"))
def bars_g(head, rows, *L, top=12, place=None):
    """Goals as bars: (name, goals, when)."""
    def f(u, c):
        im = _bg(u, c, place); at(im, u, .05, head, W / 2, 215, 56, CREAM, name="hd"); d = ImageDraw.Draw(im)
        for i, (a, n, w) in enumerate(rows):
            t = _t(c, w)
            if u < t: continue
            k = eout(min(1, (u - t) / .6)); y = 320 + i * 140; x0 = 640; d.text((x0 - 24, y + 45), a, font=PX(42), fill=WHITE, anchor="rm", stroke_width=4, stroke_fill=(14, 17, 22)); xe = x0 + 900 * n / top * k; d.rectangle([x0 + 7, y + 7, xe + 7, y + 97], fill=(14, 17, 22)); d.rectangle([x0, y, xe, y + 90], fill=YEL if i == len(rows) - 1 else CREAM); d.text((xe - 24, y + 46), str(int(round(n * k))), font=AN(76), fill=INK, anchor="rm")
        reg("label:bars", (300, 310, 1560, 320 + 140 * len(rows))); labels(im, u, c, L); return im
    return nm(f, _id("gbar"))
def tiles(groups, *L, place=None):
    """Every game as a tile. groups = (heading, "WWDL...", when, y)."""
    def f(u, c):
        im = _bg(u, c, place, groups[0][0] if len(groups) == 1 else None, True); d = ImageDraw.Draw(im)
        for g, (hd, s, w, y) in enumerate(groups):
            t = _t(c, w); TEXTS.add(hd); at(im, u, t, hd, W / 2 + SH[0], y, 50, CREAM, name="g%d" % g); n = len(s); sz = min(110, (1080 if SH[0] else 1450) // n - 12); x = W / 2 + SH[0] - n * (sz + 12) / 2 + 6
            for i, r in enumerate(s):
                q = u - t - .15 - .06 * i
                if q < 0: continue
                k = eout(min(1, q / .2)); X = x + i * (sz + 12); Y = y + 56 + (1 - k) * 40; d.rectangle([X + 5, Y + 5, X + sz + 5, Y + sz + 5], fill=(14, 17, 22)); d.rectangle([X, Y, X + sz, Y + sz], fill=GREEN if r == "W" else RED if r == "L" else (150, 156, 168)); d.text((X + sz / 2, Y + sz / 2), r, font=AN(int(sz * .72)), fill=WHITE, anchor="mm")
            reg("label:tiles%d" % g, (x, y + 50, x + n * (sz + 12), y + 60 + sz))
        labels(im, u, c, L); return im
    return nm(f, _id("tiles"))
def versus(a, an, b, bn, *L, wa=0.1, wb=1.0, place=None, title=None, big_=300):
    """Two numbers against each other."""
    def f(u, c):
        im = _bg(u, c, place, title); wide = LOOK["men"].get(title)
        if title: TEXTS.add(title); at(im, u, .05, title, W / 2, 225, 56, CREAM, name="ti")
        for x, t, n, w, col in ((420 if wide else 560, a, an, wa, YEL), (1500 if wide else 1360, b, bn, wb, WHITE)):
            q = min(_t(c, w), c.D - 1.5)
            if u > q: v = int(round(n * eout(min(1, (u - q) / .7)))); _count(im, u, v); big(im, str(v), x, 470, big_, col, "v%d" % x); TEXTS.add(t); at(im, u, q + .1, t, x, 690, 54, CREAM, name="w%d" % x)
        labels(im, u, c, L); return im
    return nm(f, _id("versus"))
def number(n, *L, w=.1, y=430, size=330, i=None, place=None, x=W / 2, fx=.5, fy=.3):
    def f(u, c):
        im = photo(f"p{i}.jpg", u, c.D, fx, fy, 1, 1.06, CRED.get(str(i), "")) if i is not None else _bg(u, c, place, next((l[0] for l in L if l[0] in LOOK["men"]), None), True); q = min(_t(c, w), c.D - 1.5)
        if u > q: v = int(round(n * eout(min(1, (u - q) / .8)))); _count(im, u, v); big(im, str(v), x + SH[0], y, size, YEL, "nn")
        labels(im, u, c, L); return im
    return nm(f, _id("number"))
def clock(head, us, them, *L, half2=1.2, place=None, y=640, late=None, early=None):
    """Goals on one ninety-minute line: up = scored, down = let in. early / late = the minutes to light up."""
    def f(u, c):
        im = _bg(u, c, place); TEXTS.add(head); at(im, u, .05, head, W / 2, 225, 56, CREAM, name="hd"); d = ImageDraw.Draw(im)
        for z, (a, b) in ((early, (0, 15)), (late, (75, 92))):
            if z is not None and u > _t(c, z): d.rectangle([cx(a), y - 150, cx(b), y + 150], fill=(232, 188, 40) if im.mode == "RGB" else (232, 188, 40, 255)); d.rectangle([cx(a) + 6, y - 144, cx(b) - 6, y + 144], fill=(40, 44, 54) if im.mode == "RGB" else (40, 44, 54, 255))
        goalclock(im, u, us, them, half2, y=y); labels(im, u, c, L); return im
    return nm(f, _id("clock"))
def table(head, rows, *L, place=None, hot=(), y0=300, gap=98):
    """The league table, row by row: (place, club, points, when)."""
    def f(u, c):
        im = _bg(u, c, place); TEXTS.add(head); at(im, u, .05, head, W / 2, 205, 58, YEL, name="hd"); d = ImageDraw.Draw(im)
        for i, (p, n, pts, w) in enumerate(rows):
            q = u - _t(c, w)
            if q < 0: continue
            k = eout(min(1, q / .3)); x = 470 - (1 - k) * 200; y = y0 + i * gap; h = gap - 16; on = n in hot; d.rectangle([x + 7, y + 7, x + 987, y + h + 7], fill=(14, 17, 22)); d.rectangle([x, y, x + 980, y + h], fill=YEL if on else CREAM); d.rectangle([x, y, x + 120, y + h], fill=RED if on else (90, 94, 104)); d.text((x + 60, y + h / 2), str(p), font=AN(58), fill=WHITE, anchor="mm"); d.text((x + 150, y + h / 2), n, font=PX(46), fill=INK, anchor="lm"); d.text((x + 950, y + h / 2), f"{pts} PTS", font=AN(54), fill=INK, anchor="rm")
        reg("label:table", (470, y0, 1450, y0 + gap * len(rows))); labels(im, u, c, L); return im
    return nm(f, _id("table"))
def ground_(place, *L):
    def f(u, c): im = _stad(u, c, place); labels(im, u, c, L); return im
    return nm(f, _id("ground"))
def post_(place, man, gk, bug, when, *L, x=-14., z=3.):
    """A shot against the post: it comes back out."""
    def f(u, c):
        tk = max(.35, min(_t(c, when), c.D - 1.3)); x0 = x - ST[0]; t = max(.45, A.TC + (u - tk)); J = A.shotup(min(t, A.TC + .75), x0, z, 0); st = ST + [x0, 0, z]; T = .55; pg = (-.12, .5, 3.6)
        (b, sp), tr = ball_kick(t, A.TC, st, pg, T, .15, .3, lead=5.); q = u - tk - T
        if q > 0: b = (-.3 - 9 * q, .11 + abs(.5 * math.cos(q * 5)) * math.exp(-q), 3.6 + 5.5 * q); tr = None
        C = cm(u, c.D, ((x + 3.5, 1.6, z + 8.0), (x + 1.5, 1.0, z * .7), 1050), ((x + 5.5, 1.6, z + 8.6), (x * .5, .9, z * .6), 1040), cy=570); im = pic(place, C, [(J, man, "s")], balls=[(b, sp)], trail=tr, t=u, far=[(A.keeper(t, A.TC + .08, 1.5), gk)]); score(im, u + 1, *bug, x=SAFE[0] + 20, y=190, big=1.6); labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("post"))
def wait_(u, c):
    im = _stad(u, c); at(im, u, .05, "THE GAME GOES IN HERE", W / 2, 430, 110, YEL, name="gh"); at(im, u, .3, "ADDED AT FULL TIME", W / 2, 580, 60, CREAM, name="gh2"); return im
FON, FOFF = ("FOLLOWING", "FOLLOW") if os.environ.get("FT_TALL") else ("SUBSCRIBED", "SUBSCRIBE")          # YouTube's own word on the long film
def fbtn(im, u, t, cx, cy, s=1.0, hit=None):
    """The follow button: slides up, gets pressed, turns green."""
    q = u - t
    if q < 0: return
    hit = t + .9 if hit is None else hit; on = u > hit; press_ = .94 if -.1 < u - hit < .08 else 1.0; s *= press_; y = cy + (1 - eout(min(1, q / .3))) * 70; d = ImageDraw.Draw(im); h = 92 * s; a, b = PX(int(44 * s)), PX(int(40 * s)); w1 = d.textlength("KNOWITBALL", font=a) + 56 * s; w2 = d.textlength(FON, font=b) + 56 * s; x = cx - (w1 + w2) / 2
    d.rounded_rectangle([x + 6, y - h / 2 + 7, x + w1 + w2 + 6, y + h / 2 + 7], 18 * s, fill=(14, 17, 22)); d.rounded_rectangle([x, y - h / 2, x + w1 + w2, y + h / 2], 18 * s, fill=CREAM); d.rounded_rectangle([x + w1, y - h / 2 + 8 * s, x + w1 + w2 - 8 * s, y + h / 2 - 8 * s], 14 * s, fill=GREEN if on else RED)
    d.text((x + w1 / 2, y), "KNOWITBALL", font=a, fill=INK, anchor="mm"); d.text((x + w1 + (w2 - 8 * s) / 2, y), FON if on else FOFF, font=b, fill=WHITE, anchor="mm")
def fw(c):
    """When he asks: "follow", or "sub" since 2 Jan 2027 (Harry: "make sure to sub, do it")."""
    x = next((l[2].lower() for l in json.load(open(os.environ["V55_RUN"] + "/lines.json")) if l[0] == c.key), ""); return c.w("follow") if "follow" in x else c.w("sub")
def FO(scene, when=.6, cx=360, cy=230, s=.9):
    """Any scene with the follow button laid over it, nothing said."""
    def f(u, c): im = scene(u, c); fbtn(im, u, _t(c, when), cx, cy, s); return im
    f.__dict__.update(scene.__dict__); f.__name__ = scene.__name__; return f
def swap(a, b, word, dt=-.12):
    """Then and now: the old picture, a white flash, the new one, cut on a word."""
    def f(u, c):
        t = c.w(word) + dt
        if u < t: return a(u, c)
        im = b(u, c); k = max(0., 1 - (u - t) / .22); return Image.blend(im, Image.new(im.mode, im.size, (255,) * len(im.getbands())), .8 * k) if k else im
    return nm(f, "swap")
def goalmap(place, pts, *L, start=.3, gap=.16):
    """Where a man's goals were struck from: a ball and a ring for each, one after another."""
    def f(u, c):
        n = min(len(pts), max(0, int((u - start) / gap) + 1)); show = pts[:n]
        C = cm(u, c.D, ((-27, 15.5, 1.5), (-6.5, 0, 0), 1330), ((-25, 14, -1.5), (-6.5, 0, 0), 1380), cy=560); im = pic(place, C, [], balls=[((x, .11, z), (0, 0, 0)) for x, z in show], t=u, ap=.08, under=rings(show or [(-90., 0.)], r=.75), far=[(A.keeper(u, 99, 0), "kgreen")])
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("goalmap"))
def follow_(place, *L):
    """The spoken ask: the stadium and a big button, pressed on the word."""
    def f(u, c): im = _stad(u, c, place); fbtn(im, u, .5, W / 2, 620, 1.7, fw(c) + .15); labels(im, u, c, L); return im
    return nm(f, _id("follow"))
def end(i, q, *L, fx=.5, fy=.3):
    TEXTS.add(q)
    def f(u, c):
        im = photo(f"p{i}.jpg", u, c.D, fx, fy, 1.0, 1.08, CRED.get(str(i), "")); at(im, u, .1, q, W / 2, 640, 84, YEL, name="q"); at(im, u, fw(c) - .1, "FOLLOW KNOWITBALL", W / 2, 770, 64, CREAM, name="fk") if TALL else fbtn(im, u, fw(c) - .4, W / 2, 790, 1.3); labels(im, u, c, L); return im
    TEXTS.add("FOLLOW KNOWITBALL"); return nm(f, _id("end"))
TALL = bool(os.environ.get("FT_TALL"))
def endroom(i, q, *L, fx=.5, fy=0, dx=430, when=.1):
    """The long film's last 10 seconds: him and the words on the left, the right side left empty for YouTube's two end-screen videos (the subscribe circle goes bottom left). Give the last line a long TAIL (json "tail")."""
    TEXTS.add(q)
    def f(u, c):
        m = photo(f"p{i}.jpg", u, c.D, fx, fy, 1.0, 1.05, CRED.get(str(i), "")); g = np.asarray(m.convert("RGB"), np.float32); o = np.zeros_like(g); o[:] = (11, 13, 18); o[:, :W - dx] = g[:, dx:]
        x = np.arange(W, dtype=np.float32); k = np.clip((1130 - x) / 330, 0, 1); k = (k * k * (3 - 2 * k))[None, :, None]; o = o * k + np.array((11, 13, 18), np.float32) * (1 - k); im = Image.fromarray(o.astype(np.uint8)).convert(m.mode)
        at(im, u, when, q, 530, 640, 62, YEL, name="q"); fbtn(im, u, fw(c) - .4, 530, 760, 1.0); labels(im, u, c, L); return im
    return nm(f, _id("end"))
if TALL:                                                                           # 9:16: the same scenes and goals, framed for a tall picture (words y 470-700, captions y 1240-1430)
    _cm, _score, _at = cm, score, at
    _pic = pic; _SHOT = [None]
    def cm(u, D, a, b=None, hand=0.018, roll=0.0, cy=520, z=1.18): _SHOT[0] = (u, D, a, b, hand, roll, z); return _cm(u, D, a, b, hand, roll, 980, z * 1.15)
    def pic(place, C, men, *a, balls=(), **k):
        """A narrow frame has to follow the ball: the camera stays where it is and turns with it."""
        if balls and _SHOT[0]:
            u, D, A_, B_, hand, roll, z = _SHOT[0]; q = np.array(balls[0][0], float); q[0] = min(q[0], .3); q[1] = 1.0; mix = lambda e: (e[0], tuple(np.array(e[1], float) * .3 + q * .7), e[2])
            C2 = _cm(u, D, mix(A_), mix(B_ or A_), hand, roll, 980, z * 1.15); C.__dict__.update(C2.__dict__)          # the same camera object, so the name tags follow too
        return _pic(place, C, men, *a, balls=balls, **k)
    def score(im, u, a, sa, b, sb, clock=None, x=0, y=0, big=1.0):
        d = ImageDraw.Draw(im); big = 1.6
        while d.textlength(a + b, font=PX(int(34 * big))) + 80 + int(120 * big) > 940: big -= .05
        _score(im, u, a, sa, b, sb, clock, (W - (d.textlength(a, font=PX(int(34 * big))) + d.textlength(b, font=PX(int(34 * big))) + 80 + int(120 * big))) / 2, 290, big)
    def at(im, u, t, txt, cx, cy, size=52, bg=YEL, fg=INK, name=None):
        if name == "mn": cx, cy = W / 2, 455
        elif name in ("q", "gh"): cy = 1040
        elif name in ("fk", "gh2"): cy = 1160
        elif cx != 540: cx, cy = W / 2, 1180          # a scene borrowed from the wide film: its words go under the faces, over the captions
        while AN(int(size)).getlength(txt) > 860: size -= 2
        _at(im, u, t, txt, cx, cy, size, bg, fg, name)
    def photo(n, u, D, fx=.5, fy=.5, z0=1.0, z1=1.1, credit="", low=True):
        if F.shot is not _SHOT0: return Image.new("RGBA", (W, H))
        m = _ph(n); k = z0 + (z1 - z0) * min(1.0, u / max(.1, D)); h = m.height / 1.02 / k; w = h * W / H; x, y = (m.width - w) * fx, (m.height - h) * fy
        im = m.transform((W, H), Image.AFFINE, (w / W, 0, x, 0, h / H, y), Image.BICUBIC); im = Image.fromarray((np.asarray(im, np.float32) * _shade(low)).clip(0, 255).astype(np.uint8)).convert("RGBA")
        if credit: ImageDraw.Draw(im).text((SAFE[2], 1450), "Photo: " + credit, font=PX(20), fill=(235, 235, 235), anchor="ra", stroke_width=2, stroke_fill=(14, 17, 22))
        return im
def TP(i, c, *L):
    """The short's photo: c = where the man stands in it (0 left, 1 right). Its words go under the face: (text, when, [colour]) stacked, the last one lowest."""
    n = len(L); return P(i, *[(w[0], w[1], 540, 1180 - 105 * (n - 1 - k), 68, *w[2:]) for k, w in enumerate(L)], fx=min(1, max(0, (c * 2208 - 371) / 1465)), fy=0)
def TN(i, c, num, when, label, w2):
    """A photo with one big number under the face."""
    return P(i, (num, when, 540, 1035, 190, YEL), (label, w2, 540, 1185, 58), fx=min(1, max(0, (c * 2208 - 371) / 1465)), fy=0)
def TE(i, c, q): return end(i, q, fx=min(1, max(0, (c * 2208 - 371) / 1465)), fy=0)
def OLD(key, *names): return [x for x in SHOTS if x[0] == key and x[1].__name__[2:].rstrip("0123456789") in names]
STATE = json.load(open(f"/dev/shm/ft/{GAME}{'-short' if TALL else ''}/run/state.json")); OPEN = {}; TODAY = []
_G = os.path.dirname(os.path.abspath(__file__)) + f"/games/{GAME}"; exec(open(os.path.dirname(_G) + "/facts.py").read()); exec(open(_G + ".py").read())
if os.path.exists(_G + "_today.py") and not STATE["preview"]: exec(open(_G + "_today.py").read())
if TALL: exec(open(_G + "_short.py").read())
ORDER += [n for n in (x[1].__name__[2:] for x in SHOTS + TODAY) if n.rstrip("0123456789") in ("number", "versus", "tiles", "bars", "gbar", "table", "clock")]
def build_list():
    """SHOTS: (line, scene, word to start on or None, seconds off it). OPEN[result] = the first scene; TODAY = the match, made at full time."""
    out = []; B = S5.B
    for n, s in enumerate([("H1", OPEN[STATE["res"]])] + [("H1", wait_, 99)] * STATE.get("wait", STATE["preview"]) + TODAY + SHOTS):
        key, fn, wd = s[0], s[1], s[2] if len(s) > 2 else None; off = s[3] if len(s) > 3 else -.1
        t = 0.0 if not n else B.E(key) + .1 if wd == 99 else B.S(key) - .12 if wd is None else B.wt(key, wd) + off
        out.append(dict(start=t, fn=fn, name=fn.__name__[2:], key=key, whip=.3 if n else 0))
    return out[:1] + sorted(out[1:], key=lambda s: s['start'])
