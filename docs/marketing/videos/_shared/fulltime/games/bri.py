# Brighton v Man United, the United film (Harry, 2 Jan 2027: "a risk to swing towards Brighton", "something to do with Potch's tactics"): Pochettino got them running.
# Numbers: 112.5 km a game and 19th (Premier League / FotMob), outrun in 8 of 10 (Stretty News), walking 3rd (Gradient Sports, FourFourTwo), 3rd over the last three (Sky, 27 Dec), shots and tackles ESPN. The old Brighton script: games/old/.
BGP[0] = "grey"; BRI, UTD = "BRIGHTON", "MAN UNITED"
K("saints", (200, 20, 40), BK, WH, WH); K("forestaway", WH, WH, WH, (200, 20, 30)); K("sunaway", (30, 62, 150), (22, 44, 110), (30, 62, 150))
for _v in F.KITS.values():
    for _a, _b in (("SAINTS", "SOUTHAMPTON"), ("SUNAWAY", "SUNDERLAND"), ("FORESTAWAY", "FOREST")):
        for _q in _v: _v[_q] = _b if isinstance(_v[_q], str) and _v[_q] == _a else _v[_q]
def laps(place, club, n, *L, go=.3, every=.16):
    """Horseshoe runs: five men round the end of the pitch and back, the line drawn, the count going up."""
    q_ = 5.2 if TALL else 13.; T0 = [(-31., -q_)] + [(-14. + 6.5 * math.sin(a), -q_ * math.cos(a)) for a in np.linspace(0, math.pi, 13)] + [(-31., q_)]
    P_ = np.array(T0); S_ = np.r_[0, np.cumsum(np.hypot(*np.diff(P_, axis=0).T))]
    def at_(s): s = s % S_[-1]; x, z = np.interp(s, S_, P_[:, 0]), np.interp(s, S_, P_[:, 1]); s2 = min(S_[-1], s + .4); d = (np.interp(s2, S_, P_[:, 0]) - x, np.interp(s2, S_, P_[:, 1]) - z); return x, z, d
    def f(u, c):
        men = []; yw = lambda d: math.degrees(math.atan2(-d[1], d[0]))
        for i in range(5):
            s = (3 + 5.2 * i if TALL else 9 + 6.2 * i) + 6.4 * u
            if s > S_[-1] - .5: s -= S_[-1] - 1
            x, z, d = at_(s); men.append((A.pose_at(A.run_p(u + .23 * i, 1.5, .9), x, z, yw(d)), club + str(i % 3), "r%d" % i))
        C = cm(u, c.D, ((-50, 13, 4), (-17, 0, 0), 1250), ((-46, 11.5, -3), (-17, 0, 0), 1290), cy=600); im = pic(place, C, men, t=u, ap=.15, far=[(A.keeper(u, 99, 0), "kgreen")])
        ln(im, C, [tuple(p) for p in P_], YEL, 6, min(1, u / 1.2)); t = _t(c, go); k = min(n, max(0, int((u - t) / every) + 1))
        if k: big(im, str(k), (W if not TALL else 1080) / 2, 610 if not TALL else 900, 210, YEL, "lap")
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("laps"))
def lone(place, a, d, *L, go="goes", out="pass"):
    """One man presses, his mates stand still: one pass and he is out of the game."""
    D0 = [(-9., 0.), (-15., -11.), (-15., 11.), (-25., -3.)]
    def f(u, c):
        t = _t(c, go); k = sstep(t, t + 1.2, u); t2 = _t(c, out); w = min(1, max(0, (u - t2) / .6)); p0, p1 = np.array([-22., 2.5]), np.array([-10.9, .3]); p = p0 + (p1 - p0) * k
        men = [(idle(x, z, 180, u, i), d + str(i % 3), "d%d" % i) for i, (x, z) in enumerate(D0)] + [(A.pose_at(A.run_p(u, 1.6, .95), p[0], p[1], 0) if .02 < k < .97 else idle(p[0], p[1], 0, u), a + "1", "one")] + [(idle(x, z, 0, u, i + 5), a + str(i % 3), "s%d" % i) for i, (x, z) in enumerate([(-31., -11.), (-31., 10.), (-35., -2.)])]
        b = np.array([-9.7, .11, .3]) + (np.array([-15.7, .11, -11.]) - np.array([-9.7, .11, .3])) * w
        C = cm(u, c.D, ((-52, 15, 7), (-16, 0, 0), 1190), ((-48, 13, 4), (-16, 0, 0), 1230), cy=520); im = pic(place, C, men, balls=[(b, (0, 0, -25 * w))], t=u, ap=.2, under=rings([tuple(p)], r=1.5), far=[(A.keeper(u, 99, 0), "kgreen")])
        if w > 0: ln(im, C, [(-9.7, .3), (-12.7, -5.3), (-15.7, -11.)], YEL, 8, w)
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("lone"))
K("sky", (120, 190, 240), (120, 190, 240), (120, 190, 240))
def back4(place, a, *L, shaw="inside", dorgu="dorgu", rb="MAZRAOUI"):
    """United's back four from behind their own goal: Shaw goes from left-back to centre-back, Dorgu comes in outside him."""
    def f(u, c):
        k1, k2 = sstep(_t(c, shaw), _t(c, shaw) + 1.2, u), sstep(_t(c, dorgu), _t(c, dorgu) + 1.2, u); mv = lambda p0, p1, k: np.array(p0) + (np.array(p1) - np.array(p0)) * k
        s, d = mv((-17., 11.), (-15., 3.6), k1), mv((-27., 17.), (-17.5, 11.5), k2)
        J = lambda p, k, yaw, i: A.pose_at(A.run_p(u, 1.3, .8), p[0], p[1], yaw) if .02 < k < .98 else idle(p[0], p[1], 180, u, i)
        men = [(idle(-17.5, -11.5, 180, u, 1), a + "1", rb), (idle(-15., -3.6, 180, u, 2), a + "0", "MAGUIRE"), (J(s, k1, 75, 3), a + "0", "SHAW"), (J(d, k2, 30, 4), a + "2", "DORGU")]
        C = cm(u, c.D, ((4, 9, 0), (-17.5, 0, 0), 1280), ((3, 8.2, 0), (-17.5, 0, 0), 1310), cy=560); im = pic(place, C, men, t=u, ap=.1, under=rings([tuple(s)], r=1.6), far=[])
        if k1 > .02: ln(im, C, [(-17., 11.), tuple((np.array((-17., 11.)) + s) / 2), tuple(s)], YEL, 8)
        for n in (rb, "MAGUIRE", "SHAW") + (("DORGU",) if k2 > .05 else ()): tag(im, C, n, n)
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("backfour"))
OPEN = dict(home=swap(P(822, fy=0), P(302, z=(1.0, 1.05)), "beaten"), away=swap(P(822, fy=0), P(818, fy=0), "won"), draw=swap(P(822, fy=0), P(802, fy=0), "drawn"), pre=swap(P(822, ("COULDN'T RUN", "run", 420, 860, 70, YEL), fy=0), P(823, fy=0), "six"))
CU, CV = (UTD, 0, "COVENTRY", 0), (((-45, 5, 9), (-19, 1, 1), 1080), ((-22, 2.8, 12), (-3, 1, 1.5), 1180))
SHOTS = [
 ("A1", P(803, ("IN THE AUTUMN", "autumn", 960, 860, 62), fy=0)),
 ("A1", number(15, ("PASSES BEFORE UNITED STEPPED IN", .2, 960, 690, 56), ("HIGHEST SINCE 2015", "highest", 960, 795, 60, YEL), w="fifteen"), "fifteen", -.5),
 ("A2", lone("red", "united", "forestaway", ("ONE MAN GOES", "one", 560, 205, 60), ("ONE PASS, OUT", "pass", 1340, 205, 64, YEL))),
 ("A3", press("red", "united", "forestaway", ("EVERYBODY GOES", "together", 960, 205, 66, YEL), go="whole")),
 ("A3", FO(P(864, ("MAGUIRE WINS IT", "take", 960, 860, 62, YEL), fy=0), .3), "maguire", -.2),
 ("qO1", Q(802, "MAURICIO POCHETTINO", ("“YOU NEED TO", "need", 420, 520, 54), ("RUN WELL...", "well", 420, 630, 66, YEL), ("RUN TOGETHER”", "together", 420, 760, 66, YEL), fy=0, wy=405)),
 ("B1", P(608, ("UNITED v COVENTRY", "coventry", 960, 800, 62), fy=.1)),
 ("B1", press("red", "united", "sky", ("FROM THE FIRST MINUTE", "start", 960, 205, 62, YEL), go="went"), "went", -.3),
 ("B2", feed("red", "united1", "united2", "BRUNO", "CUNHA", "kgreen", "sky", CU, 0, (-27., .11, -3.), (-11., .11, 5.5), (.5, .35, 2.9), "plays", 1.0, "R", CV, "8'")),
 ("B2", feed("red", "united1", "united2", "BRUNO", "CUNHA", "kgreen", "sky", (UTD, 1, "COVENTRY", 0), 0, (-2.5, .11, 9.5), (-9., .11, .5), (.5, .6, .3), "pulls", .9, "R", (((-22, 3.2, -9), (-4, 1, 3), 1050), ((-19, 2.8, -7), (-3, 1, .5), 1150)), "10'"), "then", -.1),
 ("C1", laps("dusk", "saints", 1, ("SOUTHAMPTON, 2013", "southampton", 960, 870, 56), go="horseshoes", every=9), "southampton", -.3),
 ("C1", P(609, ("PROPERLY FIT", "fit", 960, 840, 70, YEL), fy=.1)),
 ("qL1", laps("dusk", "saints", 12, ("RICKIE LAMBERT:", .1, 960, 790, 42), ("“MOST CAN DO THAT. I COULDN'T”", "couldn't", 960, 880, 52, YEL), go="twelve")),
 ("C2", P(830, ("“I UNDERSTAND”", "understands", 1480, 860, 66, YEL), fx=.9, fy=0)),
 ("qL2", laps("dusk", "saints", 24, ("RICKIE LAMBERT:", .1, 960, 790, 42), ("“24 RUNS!”", "runs", 960, 880, 66, YEL), go="monday", every=.06)),
 ("C3", P(801, ("A GAME EVERY 3 OR 4 DAYS", "every", 960, 850, 56, YEL), fy=0)),
 ("C3", P(809, ("LIVERPOOL 4-0", "four-nil", 560, 800, 60), ("BRENTFORD 4-0", ("four-nil", .9), 1360, 800, 60), fy=0), "first", -.2),
 ("C4", P(884, ("DOUBLE SESSIONS", "double", 960, 820, 72, YEL), fy=.1)),
 ("C4", P(806, ("DISTANCE RUN: 19TH", "liverpool", 960, 840, 66), fy=0), "autumn", -.5),
 ("C4", P(823, ("NOW THIRD", "arsenal", 420, 700, 80, YEL), fy=0), "forest", -.4),
 ("F1", follow_("red", ("SPECIAL VIDEO AT 10K", "ten", 960, 400, 80, YEL))),
 ("D1", P(824, ("7 GAMES", "seven", 560, 830, 66), ("7 BACK FOURS", ("picked", .3), 1340, 830, 66, YEL), fy=0)),
 ("D2", back4("grey", "united", ("SHAW GOES INSIDE", "inside", 960, 205, 66, YEL), shaw="moves", dorgu="dorgu")),
 ("D3", P(811, ("UNITED 2-0 FOREST", .3, 960, 850, 60), fy=0)),
 ("D3", P(873, ("SAME FOUR AGAIN", "same", 480, 840, 62, YEL), fy=0), "picks", -.3),
 ("D3", number(0, ("SUNDERLAND SHOTS ON TARGET", .2, 960, 690, 60), w="don't"), ("sunderland"), -.3),
 ("D4", tiles([("UNITED'S LAST TWO", "WW", .1, 330)], ("2 CLEAN SHEETS", "clean", 960, 640, 84, YEL))),
 ("D4", P(880, ("NONE BEFORE THAT", "hadn't", 480, 840, 62, YEL), fy=0), "and", -.1),
 ("E1", P(57, ("BEFORE THE GAME", "before", 380, 780, 60), fy=0)),
 ("qH1", Q(48, "FABIAN HURZELER", ("“HOW MUCH", "much", 420, 530, 52), ("THEY RUN...", "run", 420, 630, 56), ("THEY ARE", "getting", 420, 745, 52, YEL), ("GETTING BETTER”", "better", 420, 845, 54, YEL), fx=.6, fy=0)),
 ("E2", tiles([("UNITED AWAY IN THE LEAGUE", "LDDDLLLLL", .1, 330)], ("0 WINS IN 9", "away", 960, 640, 84, YEL))),
 ("L42", endroom(818, "HAS HE FIXED THEM?")),
]
