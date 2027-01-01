# Mainoo (long 037, not a match film): Amorim wouldn't start him. Line-ups and goals: ESPN. Sunderland numbers: 101 Great Goals / United In Focus. Forest: GOAL.
BGP[0] = "red"; UTD = "MAN UNITED"
K("liverpool", WH, BK, WH, BK); K("lfc", (200, 16, 46), (200, 16, 46), (200, 16, 46)); K("utdwhite", (240, 236, 224), (240, 236, 224), (240, 236, 224), (110, 20, 40)); K("utdaway", BK, BK, BK, (244, 210, 40)); K("sunaway", (30, 62, 150), (22, 44, 110), (30, 62, 150)); K("forestaway", WH, WH, WH, (200, 24, 40))
for _v in F.KITS.values():
    for _a, _b in (("UTDAWAY", "UNITED"), ("UTDWHITE", "UNITED"), ("LFC", "LIVERPOOL"), ("SUNAWAY", "SUNDERLAND"), ("FORESTAWAY", "FOREST")):
        for _q in _v: _v[_q] = _b if isinstance(_v[_q], str) and _v[_q] == _a else _v[_q]
def through(place, a, d, *L, go="fifteen", to="through"):
    """Two men close him down and he plays it between them, through the line, to a man facing the goal. Then a second one."""
    LINE = [(-27., -15.), (-27.6, -5.2), (-27.2, 4.6), (-27., 15.)]; M = (-40., 1.); R = [(-18., -.8), (-18.5, -10.)]
    def f(u, c):
        t0 = .5; t1 = max(1.2, _t(c, to)); men = [(idle(M[0], M[1], 0, u), a + "2", "m")]; k = sstep(t0, t1, u)
        for i, (x, z) in enumerate(LINE):
            p = np.array([x, z]); q = p + (np.array([-35.6, 1. + (-2.6 if i == 1 else 2.6)]) - p) * (k if i in (1, 2) else 0); run = i in (1, 2) and .03 < k < .97; men.append((A.pose_at(A.run_p(u + .2 * i, 1.4, .8), q[0], q[1], 180) if run else idle(q[0], q[1], 180, u, i), d + str(i % 3), "l%d" % i))
        men += [(idle(x, z, 180 if i == 2 else 0, u, i + 6), n, "r%d" % i) for i, (x, z, n) in enumerate([(R[0][0] + .7, R[0][1], a + "1"), (R[1][0] + .7, R[1][1], a + "2")])] + [(idle(x, z, 180, u, i + 9), d + str(i % 3), "b%d" % i) for i, (x, z) in enumerate([(-9., -7.), (-8.5, 0.), (-9., 7.)])]
        w = min(1, max(0, (u - t1) / .75)); b = np.array([M[0] + .7, .11, M[1]]) + (np.array([R[0][0], .11, R[0][1]]) - np.array([M[0] + .7, .11, M[1]])) * w
        C = cm(u, c.D, ((-55, 11, 6), (-27, 0, 0), 1330), ((-51, 9.5, 4), (-25, 0, -.5), 1400), cy=560); im = pic(place, C, men, balls=[(b, (0, 0, -30 * w))], t=u, ap=.15, under=rings([M], r=1.5), far=[(A.keeper(u, 99, 0), "kgreen")])
        if u > t1: ln(im, C, [(M[0] + .8, M[1]), ((M[0] + R[0][0]) / 2, (M[1] + R[0][1]) / 2), (R[0][0] - .6, R[0][1])], YEL, 9, (u - t1) / .6)
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("through"))
def hole(place, a, d, *L, up="close", drop="drops", go="pass"):
    """Two in midfield: one goes up to press, the other drops off, and the other side pass it into the gap."""
    def f(u, c):
        k1 = sstep(_t(c, up), _t(c, up) + 1.1, u); k2 = sstep(_t(c, drop), _t(c, drop) + 1.1, u); t3 = _t(c, go); w = min(1, max(0, (u - t3) / .6)); T0, T1 = np.array([-25., -4.5]), np.array([-36.2, -3.]); M0, M1 = np.array([-25., 4.5]), np.array([-16., 3.]); t_ = T0 + (T1 - T0) * k1; m_ = M0 + (M1 - M0) * k2
        rn = lambda p, yaw, k, ph: A.pose_at(A.run_p(u + ph, 1.4, .8), p[0], p[1], yaw) if .03 < k < .97 else idle(p[0], p[1], 180, u, ph * 9)
        r0 = np.array([-31., 6.5]); r1 = np.array([-26., .5]); kr = sstep(t3 - .9, t3 + .4, u); kd = max(0, u - t3 - .6); r = r0 + (r1 - r0) * kr + np.array([min(5.5, 3.6 * kd), 0]); S0 = np.array([-38.2, -3.])
        men = [(rn(t_, 180, k1, .1), d + "1", "ti"), (rn(m_, 0, k2, .5), d + "2", "ma"), (A.pose_at(A.run_p(u, 1.3, .8), r[0], r[1], 0) if kr > .03 and kd < 1.5 else idle(r[0], r[1], 0, u), a + "1", "r"), (idle(S0[0], S0[1], 0, u), a + "2", "s")] + [(idle(-10., z, 180, u, i + 4), d + str(i % 3), "b%d" % i) for i, z in enumerate((-12., -4., 4., 12.))] + [(idle(x, z, 0, u, i + 8), a + str(i % 3), "f%d" % i) for i, (x, z) in enumerate(((-17., -11.), (-15., 11.)))]
        p0 = np.array([S0[0] + .7, .11, S0[1]]); p1 = np.array([r1[0] + .6, .11, r1[1]]); b = p0 + (p1 - p0) * w if kd <= 0 else np.array([r[0] + .7, .11, r[1]]); g_ = min(k1, k2)
        C = cm(u, c.D, ((-58, 16, 9), (-23, 0, 0), 1420), ((-54, 14, 6), (-23, 0, 0), 1480), cy=560); im = pic(place, C, men, balls=[(b, (0, 0, -30 * u))], t=u, ap=.12, under=rings([(-26., .3)], r=.3 + 5.2 * g_) if g_ > .03 else None, far=[(A.keeper(u, 99, 0), "kgreen")])
        if w > 0: ln(im, C, [(p0[0], p0[2]), ((p0[0] + p1[0]) / 2, (p0[2] + p1[2]) / 2), (p1[0], p1[2])], YEL, 8, w)
        if u > _t(c, up) - .4: tag(im, C, "ti", "TIELEMANS")
        if u > _t(c, drop) - .3: tag(im, C, "ma", "MAINOO")
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("hole"))
def shape(place, a, d, *L, inn="comes", up="moves", fill="goes"):
    """The fix: Santos walks in next to Mainoo, Tielemans moves up in front of them."""
    def f(u, c):
        k1 = sstep(_t(c, inn), _t(c, inn) + 1.3, u); k2 = sstep(_t(c, up), _t(c, up) + 1.3, u); k3 = sstep(_t(c, fill), _t(c, fill) + 1.1, u); M = np.array([-36., -4.]) + np.array([7., 0.]) * k3; s_ = np.array([-36., 21.]) + np.array([0., -16.5]) * k1 + np.array([0., -3.5]) * k3; t_ = np.array([-36., 4.5]) + np.array([11.5, -3.5]) * k2
        rn = lambda p, yaw, k, ph: A.pose_at(A.run_p(u + ph, 1.3, .8), p[0], p[1], yaw) if .03 < k < .97 else idle(p[0], p[1], 0, u, ph * 9)
        men = [(rn(M, 0, k3, .2), a + "2", "ma"), (rn(s_, -90, k1 if k1 < .97 else k3, .6), a + "1", "sa"), (rn(t_, 0, k2, .9), a + "0", "ti")] + [(idle(-47., z, 0, u, i), a + str(i % 3), "b%d" % i) for i, z in enumerate((-13., -4.5, 4.5, 13.))] + [(idle(x, z, 180, u, i + 5), d + str(i % 3), "d%d" % i) for i, (x, z) in enumerate(((-22., -6.), (-22.5, 7.5), (-13., -10.), (-12., 0.), (-13., 10.)))]
        C = cm(u, c.D, ((-62, 17, 3), (-31, 0, 0), 1400), ((-59, 15.5, 2), (-31, 0, 0), 1450), cy=560); im = pic(place, C, men, t=u, ap=.1, under=rings([tuple(M), tuple(s_)], r=1.6), far=[(A.keeper(u, 99, 0), "kgreen")]); tag(im, C, "ma", "MAINOO")
        if k1 > .05: tag(im, C, "sa", "SANTOS")
        tag(im, C, "ti", "TIELEMANS"); labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("shape"))
def swap(a, b, word, dt=-.12):
    """Then and now: the old picture, a white flash, the new one, cut on a word."""
    def f(u, c):
        t = c.w(word) + dt
        if u < t: return a(u, c)
        im = b(u, c); k = max(0., 1 - (u - t) / .22); return Image.blend(im, Image.new(im.mode, im.size, (255,) * len(im.getbands())), .8 * k) if k else im
    return nm(f, "swap")
OPEN = dict(home=swap(P(409, ("THE MAINOO PROBLEM", "problem", 420, 760, 62, CREAM), fx=.5, fy=0), P(700, ("PLAYER OF THE MATCH", ("with", .25), 1500, 620, 62, YEL), fx=.5, fy=0, z=(.87, .9)), "with"))
SHOTS = [
 ("H3", P(400, ("DECEMBER 2025", "year", 960, 800, 58), fy=.1)),
 ("qM1", Q(612, "RUBEN AMORIM", ("“THAT DOESN'T MEAN", "doesn't", 350, 540, 50), ("THAT I NEED TO", "need", 350, 640, 50), ("PUT KOBBIE...”", "put", 350, 745, 54, YEL), fy=0, wx=350)),
 ("H4", P(614, ("MAY 2026", "may", 1500, 780, 58), fy=0)),
 ("qK1", Q(614, "ROY KEANE", ("“STILL NOT", "still", 1500, 540, 66), ("CONVINCED”", "convinced", 1500, 660, 66, YEL), fy=0, wx=1500)),
 ("H2", P(438, ("MAN OF THE MATCH", "man", 540, 690, 70, YEL), ("0 LET IN", "let", 540, 805, 62), fx=.5, fy=0)),
 ("H2", P(701, ("WHAT CHANGED?", "change", 960, 850, 70, YEL), fy=0), "so", -.1),
 ("A1", number(0, ("LEAGUE STARTS UNDER AMORIM", .2, 960, 690, 60), ("FROM 20 GAMES", "twenty", 960, 790, 56, YEL), w=.1)),
 ("A1", P(401, ("LOAN REQUEST: REFUSED", ("said", .1), 960, 790, 62, YEL), fy=.2), "asked", -.2),
 ("A1", P(418, ("DECEMBER 2025", "t-shirt", 480, 800, 58), fy=.2), "then", -.1),
 ("A3", P(616, ("PAUL SCHOLES:", .2, 960, 690, 46), ("“THE KID IS BEING RUINED”", "ruined", 960, 800, 58, YEL), fy=.1)),
 ("A3", P(613, ("DECEMBER 2025", "having", 1500, 780, 54), fy=0), "keane", -.1),
 ("qK2", Q(613, "ROY KEANE", ("“HE CAN'T SIT THERE", "sit", 1480, 540, 52), ("FOR ANOTHER", "another", 1480, 640, 52), ("SIX MONTHS?”", "six", 1480, 750, 62, YEL), fy=0, wx=1480)),
 ("B1", P(422, ("MICHAEL CARRICK, JANUARY", "carrick", 960, 790, 60), fy=.1)),
 ("B1", P(419, ("STRAIGHT BACK IN", "straight", 960, 800, 64, YEL), fy=0), "puts", -.1),
 ("qN0", Q(615, "GARY NEVILLE", ("“I NEVER LIKED", "never", 340, 540, 52), ("THE HANDLING...", "handling", 340, 640, 52), ("KILLED HIM PUBLICLY”", "killed", 340, 750, 50, YEL), fy=0, wx=340)),
 ("B2", tiles([("MAINOO STARTED, JANUARY TO MAY", "WWWWDWWLWDWWWDWW", .1, 330)], ("WON 12 OF 16", "twelve", 960, 640, 90, YEL))),
 ("B2", P(427, ("UNITED 2-2 LIVERPOOL", "two-all", 960, 790, 62), fy=.3), "one", -.1),
 ("B2", G("red", "united2", "kgreen", (UTD, 2, "LIVERPOOL", 2), 0, "wins", "R OUT BL", ("KOBBIE MAINOO", "himself", 1460, 330, 70, YEL), minute="77'", foe="liverpool"), "gone", -.75),
 ("B3", FO(P(428, ("SIGNED UNTIL 2031", "signs", 960, 790, 70, YEL), fy=.1), 1.2)),
 ("C1", P(402, ("WORLD CUP: 0 MINUTES", "minute", 560, 690, 62, YEL), fx=.9, fy=0)),
 ("C1", P(607, ("YOURI TIELEMANS", "youri", 960, 800, 64), fy=.2), "comes", -.1),
 ("C1", P(602, ("TIELEMANS + MAINOO", "mainoo", 960, 810, 66, YEL), fy=.1), "now", -.2),
 ("C2", P(424, ("UNITED 5-2 IPSWICH", "five", 960, 790, 64), fy=0)),
 ("C2", feed("dusk", "united2", "united1", "MAINOO", "MBEUMO", "kgreen", "everton", ("EVERTON", 0, UTD, 0), 1, (-31., .11, 5.), (-21.5, .11, -1.), (.5, .5, -2.9), ("sets", -.3), 1.3, "L", (((-41, 3.0, 9.5), (-14, 1.0, 0), 1080), ((-29, 2.5, 3.5), (-2, 1.0, .6), 1330)), "46'", T=.62), "mainoo", -.3),
 ("C2b", tiles([("SEPTEMBER AND OCTOBER", "DLDD", .1, 330)], ("THEN HE'S INJURED", "injured", 960, 640, 76, YEL))),
 ("C2b", P(611, sc=(UTD, 0, "BOURNEMOUTH", 3), fy=.1), "united", -.1),
 ("C3", P(601, ("9 LEAGUE GAMES TOGETHER", "nine", 520, 730, 56), ("1 WIN", "won", 520, 830, 64, YEL), fx=.5, fy=.1)),
 ("C3", number(21, ("GOALS LET IN TOGETHER", .2, 960, 690, 62), w=.1), "twenty-one", -.5),
 ("C4", G("red", "lfc1", "kgreen", ("LIVERPOOL", 2, UTD, 0), 0, .5, "R BOX C", minute="NGUMOHA 66'", foe="utdwhite")),
 ("C4", P(410, sc=(UTD, 0, "BRENTFORD", 4), fy=0), "brentford", -.2),
 ("C5", P(436, ("STEVEN GERRARD:", .1, 400, 620, 46), ("“LACK SO MUCH ABILITY”", "lack", 400, 730, 52, YEL), fx=.5, fy=0)),
 ("C5", P(601, ("CENTRE-HALVES: NO PROTECTION", "protection", 560, 800, 54, YEL), fy=.1), "centre-halves", -.15),
 ("C6", P(605, ("29 NOVEMBER", "day", 420, 760, 58), fy=0)),
 ("qN1", Q(605, "GARY NEVILLE", ("“THE SPACES", "spaces", 420, 560, 66), ("BECOME TOO BIG”", "become", 420, 680, 66, YEL), fy=0)),
 ("C7", hole("red", "forestaway", "united", ("ONE PASS", "pass", 960, 205, 64, YEL))),
 ("C8", follow_("red", ("A VIDEO AFTER THE BIG GAMES", .1, 960, 400, 72, YEL))),
 ("C8", P(611, ("HOW HE FIXED IT", "fixed", 960, 800, 70, YEL), fy=.1), "now", -.1),
 ("D1", P(604, ("ANDREY SANTOS", "andrey", 480, 730, 60), ("UNITED 3-1 COVENTRY", "three-one", 480, 830, 54, YEL), fy=.2)),
 ("D1", P(408, ("LEAVE MAINOO OUT?", "leave", 960, 235, 66, YEL), fy=.4), "so", -.1),
 ("D2", P(610, sc=("PALACE", 2, UTD, 1), fy=.1)),
 ("D3", P(609, ("DOUBLE TRAINING SESSIONS", "double", 960, 800, 62, YEL), fy=.1)),
 ("D3", P(406, ("“THE MIDWEEK SESSIONS ARE TOUGH”", "tough", 960, 800, 54), fy=0), "mainoo", -.15),
 ("D4", P(408 if 0 else 407, ("BACK IN THE TEAM", "back", 960, 800, 62), fy=0)),
 ("D4", number(59, ("PASSES V FOREST", .2, 960, 690, 64), ("MOST AT UNITED", "more", 960, 790, 56, YEL), w=.1), "completes", -.1),
 ("D4", G("red", "united2", "kgreen", (UTD, 1, "FOREST", 0), 0, .4, "R OUT BL", minute="RASHFORD 51'", foe="forestaway"), "anybody", .1),
 ("D4b", P(416, ("2 TACKLES, 2 WON", "tackles", 960, 700, 62), ("WON IT BACK 7 TIMES", "seven", 960, 810, 64, YEL), fy=0)),
 ("D5", shape("red", "united", "sunaway", ("V SUNDERLAND", .2, 960, 205, 56))),
 ("D6", number(8, ("DEFENSIVE CONTRIBUTIONS", .3, 960, 690, 58), ("SANTOS, FIRST HALF", .3, 960, 790, 50), ("37 OF 37 PASSES", "misplace", 960, 880, 50, YEL), w=.1)),
 ("E1", P(438, ("102 TOUCHES", "hundred", 540, 690, 84, YEL), ("MOST ON THE PITCH", "nobody", 540, 800, 54), fx=.5, fy=0)),
 ("E2", versus("TRIED", 84, "GOT THERE", 79, wa="eighty-four", wb="seventy-nine", title="PASSES V SUNDERLAND")),
 ("E3", through("red", "united", "sunaway", ("THROUGH THE MIDFIELD", "through", 960, 205, 60, YEL), to="through")),
 ("E3", G("red", "united2", "kgreen", (UTD, 0, "SUNDERLAND", 0), 0, .1, "L BOX TL", minute="RASHFORD 2'", foe="sunaway"), "rashford", -.1),
 ("E3", G("red", "united1", "kgreen", (UTD, 1, "SUNDERLAND", 0), 0, .1, "R LEFT BR", minute="BRUNO 67'", foe="sunaway"), "scored", .1),
 ("E4", P(423, ("“IT'S CLICKED”", "clicked", 960, 800, 74, YEL), fy=0)),
 ("E4", P(606, ("30 DECEMBER", "month", 420, 760, 58), fy=0), "listen", -.1),
 ("qN2", Q(606, "GARY NEVILLE", ("“MORE CONTROLLED,", "controlled", 340, 540, 50), ("MORE SOLID...", "solid", 340, 640, 50), ("IN MIDFIELD AS WELL”", "midfield", 340, 745, 50, YEL), fy=0)),
 ("E5", P(491, ("“ONE OF THE BEST", "one", 520, 610, 58), ("MIDFIELDERS...", "midfielders", 520, 710, 58), ("IN THE WORLD”", "world", 520, 820, 62, YEL), fx=.6, fy=0)),
 ("E5", P(419, ("“CAN HE BE THE BEST?", "can", 960, 700, 62), ("FOR SURE”", "sure", 960, 810, 76, YEL), fy=0), "but", -.1),
 ("L42", P(608, ("15TH", "fifteenth", 960, 690, 90, YEL), ("2 GOOD GAMES", "two", 960, 810, 60), fy=.1)),
 ("L42", end(702, "HAS POCH SOLVED IT?", fy=0), "solved", -.9),
]
