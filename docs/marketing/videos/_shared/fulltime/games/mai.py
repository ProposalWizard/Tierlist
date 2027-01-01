# Mainoo (long 037, not a match film): Amorim wouldn't start him. Line-ups and goals: ESPN. Sunderland numbers: 101 Great Goals / United In Focus. Forest: GOAL.
BGP[0] = "red"; UTD = "MAN UNITED"
K("liverpool", WH, BK, WH, BK); K("utdaway", BK, BK, BK, (244, 210, 40)); K("sunaway", (30, 62, 150), (22, 44, 110), (30, 62, 150)); K("forestaway", WH, WH, WH, (200, 24, 40))
for _v in F.KITS.values():
    for _a, _b in (("UTDAWAY", "UNITED"), ("SUNAWAY", "SUNDERLAND"), ("FORESTAWAY", "FOREST")):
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
OPEN = dict(home=P(400, fy=.1, z=(1.0, 1.1)))
SHOTS = [
 ("H2", P(424, ("2026: 37 LEAGUE GAMES", "thirty-seven", 960, 790, 64), fy=0)),
 ("H2", tiles([("MAINOO STARTED", "WWWWWWWWWWWWWWWDDDDDDDLLLLLL", .1, 225), ("MAINOO DIDN'T START", "WDDDLLLLL", "didn't", 525)], ("15 WINS IN 28", "fifteen", 960, 405, 66, YEL), ("1 WIN IN 9", "one", 960, 775, 66, YEL)), "mainoo", -.15),
 ("A1", P(402, ("20 YEARS OLD", "twenty", 560, 560, 62), ("SCORED IN AN FA CUP FINAL", "scored", 560, 670, 50), ("STARTED A EUROS FINAL", "euros", 560, 770, 54, YEL), fx=.9, fy=0)),
 ("A2", P(408, ("UNITED'S BENCH", "twenty", 960, 230, 60), fy=.4)),
 ("A2", number(0, ("LEAGUE STARTS UNDER AMORIM", "none", 960, 690, 60), ("FROM 20 GAMES", "none", 960, 790, 56, YEL), w="started"), "mainoo", -.15),
 ("A3", P(409, ("11 TIMES A SUB", "eleven", 400, 740, 60), ("NEVER MORE THAN A HALF", "never", 400, 835, 44, YEL), fx=.5, fy=0)),
 ("A4", P(448, ("“FIGHTING FOR THE", "fighting", 420, 560, 56), ("POSITION NOW", "position", 420, 660, 56), ("WITH BRUNO”", "bruno", 420, 770, 62, YEL), fy=.1)),
 ("A4", P(454, ("BRUNO: THE CAPTAIN", "captain", 960, 790, 62, YEL), fy=.1), "now", -.1),
 ("A5", P(401, ("LOAN REQUEST: REFUSED", ("said", .1), 960, 790, 62, YEL), fy=.2)),
 ("A5", P(418, ("DECEMBER 2025", "december", 480, 800, 58), fy=.2), "december", -.3),
 ("B1", P(422, ("CARRICK'S FIRST GAME: CITY", "first", 960, 790, 60), fy=.1)),
 ("B1", P(419, ("HIS FIRST LEAGUE START", ("starts", -.2), 960, 790, 64, YEL), fy=0), "mainoo", -.3),
 ("B2", block("red", "united", "city", ("CITY: 68% OF THE BALL", "sixty-eight", 960, 250, 60))),
 ("B2", G("red", "united2", "kgreen", (UTD, 0, "MAN CITY", 0), 0, "first", "L BOX BR", minute="MBEUMO 65'", foe="city"), "two-nil", -.7),
 ("B3", P(423, ("ARSENAL 2-2 MAN UNITED", "two-all", 960, 790, 62), fy=0)),
 ("B3", feed("euro", "utdaway2", "utdaway1", "MAINOO", "CUNHA", "kgreen", "arsenal", ("ARSENAL", 2, UTD, 2), 1, (-29., .11, 5.), (-20.5, .11, -1.5), (.5, .5, 2.9), ("gives", .2), 1.3, "R", (((-41, 3.0, 9.5), (-14, 1.0, 0), 1080), ((-29, 2.5, 3.5), (-2, 1.0, .6), 1330)), "87'", ("THE WINNER", "corner", 1460, 330, 74, YEL), T=.62), "minutes", .35),
 ("B3", P(490, sc=("ARSENAL", 2, UTD, 3), fy=0), "box", .45),
 ("B4", tiles([("MAINOO STARTED, JANUARY TO MAY", "WWWWDWWLWDWWWDWW", "sixteen", 330)], ("WON 12 OF 16", "twelve", 960, 640, 90, YEL))),
 ("B5", P(427, ("UNITED 2-2 LIVERPOOL", "two-all", 960, 790, 62), fy=.3)),
 ("B5", G("red", "united2", "kgreen", (UTD, 2, "LIVERPOOL", 2), 0, "himself", "R OUT BL", ("KOBBIE MAINOO", "himself", 1460, 330, 70, YEL), minute="77'", foe="liverpool"), "gone", -.55),
 ("B6", P(428, ("SIGNED UNTIL 2031", "contract", 960, 790, 70, YEL), fy=.1)),
 ("C1", P(436, sc=("LIVERPOOL", 4, UTD, 0), fy=0)),
 ("C1", P(410, sc=(UTD, 0, "BRENTFORD", 4), fy=0), "home", -.9),
 ("C2", tiles([("MAINOO'S LEAGUE STARTS THIS SEASON", "WDLDDDLLLLWW", .1, 330)], ("3 WINS IN 12", "three", 960, 640, 84, YEL))),
 ("C3", tiles([("THIS SEASON, NOT STARTING", "LDLLWL", .1, 330)], ("1 WIN, 5 GOALS", "five", 960, 640, 84, YEL))),
 ("D1", P(425, ("THIS WEEK", "week", 960, 800, 66, YEL), fy=0)),
 ("D1", number(59, ("PASSES V FOREST", "passes", 960, 690, 64), ("MOST AT UNITED", "more", 960, 790, 56, YEL), w=.1), "completed", -.1),
 ("D1", G("red", "united2", "kgreen", (UTD, 1, "FOREST", 0), 0, "two-nil", "R OUT BL", minute="RASHFORD 51'", foe="forestaway"), "anybody", .1),
 ("D2", P(438, ("102 TOUCHES", "hundred", 540, 690, 84, YEL), ("MOST ON THE PITCH", "nobody", 540, 800, 54), fx=.5, fy=0)),
 ("D3", versus("TRIED", 84, "GOT THERE", 79, wa="eighty-four", wb="seventy-nine", title="PASSES V SUNDERLAND")),
 ("D4", through("red", "united", "sunaway", ("15 PASSES THROUGH A LINE", "fifteen", 960, 205, 60, YEL), to="through")),
 ("D4", P(492, ("FACING THE GOAL", "facing", 960, 790, 66, YEL), fy=.1), "because", -.1),
 ("D5", G("red", "united2", "kgreen", (UTD, 0, "SUNDERLAND", 0), 0, .1, "L BOX TL", minute="RASHFORD 2'", foe="sunaway")),
 ("D5", G("red", "united1", "kgreen", (UTD, 1, "SUNDERLAND", 0), 0, .5, "R LEFT BR", minute="BRUNO 67'", foe="sunaway"), "haven't", .1),
 ("D6", P(491, ("“ONE OF THE BEST", "one", 520, 610, 58), ("MIDFIELDERS...", "midfielders", 520, 710, 58), ("IN THE WORLD”", "world", 520, 820, 62, YEL), fx=.6, fy=0)),
 ("D6", P(416, ("“CAN HE BE THE BEST?", "can", 960, 700, 62), ("FOR SURE”", "sure", 960, 810, 76, YEL), fy=0), "but", -.1),
 ("L42", end(400, "DID AMORIM GET IT WRONG?", fy=.1)),
]
