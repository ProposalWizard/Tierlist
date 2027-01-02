from PIL import Image
# Pochettino ball, with a magnifying glass on Brighton (Harry, 2 Jan, 80': "it's not too much JUST reaction of the game, it's a wider view of poch ball with a magnifying glass on this game").
# The idea before it (Harry, 2 Jan, 62': "Poch again has gone 3 at the back here, let's base the video on that and his tactical prowess, along with individual mistakes").
# Facts: Arsenal 3-2, 20 Dec: Dorgu for Mount at half-time (2-1), Havertz 49', Bruno header 52' from Rashford's cross (ESPN); 2 shots v 9 after the break, no Arsenal pass completed in United's third 61'-85' (Opta via Sky, 22 Dec);
# Neville: "Maybe Pochettino has found a way forward with that 5-2-3 formation" (Sky). Pochettino: "We were punished again today for mistakes" (ESPN). Palace 2-0, 59' (ESPN). Shaw and Heaven ill (Pochettino to TNT). Bench: Armer, 19.
BGP[0] = "grey"; UTD = "MAN UNITED"
K("palw", (246, 246, 246), (246, 246, 246), (246, 246, 246), (30, 60, 160)); K("unitedaway", (34, 74, 190), (34, 74, 190), (34, 74, 190))
for _v in F.KITS.values():
    for _q in _v: _v[_q] = {"PALW": "PALACE", "UNITEDAWAY": "MAN UNITED"}.get(_v[_q], _v[_q]) if isinstance(_v[_q], str) else _v[_q]
exec(open(os.path.dirname(_G) + "/brighton_goals.py").read())
K("lfc", (200, 16, 46), (200, 16, 46), (200, 16, 46)); K("sporting", (0, 128, 76), BK, (0, 128, 76))
K("forestaway", (245, 245, 245), (245, 245, 245), (245, 245, 245), (200, 16, 46)); K("sky", (120, 190, 240), (120, 190, 240), (120, 190, 240))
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
def cuts(first, *rest):
    """Harry on v4: "opening is holding shots for too long, look back on Mainoo". Several pictures in one line: (scene, word, dt), a white flash on the first change."""
    def f(u, c):
        cur, t0, n = first, 0., 0
        for i, (s, w, dt) in enumerate(rest):
            t = c.w(w) + dt
            if u >= t: cur, t0, n = s, t, i + 1
        im = cur(u, c); k = max(0., 1 - (u - t0) / .22) * (.8 if n == 1 else .35) if n else 0
        return Image.blend(im, Image.new(im.mode, im.size, (255,) * len(im.getbands())), k) if k else im
    return nm(f, "cuts")
OPEN = dict(go=cuts(P(822, ("BEFORE", .1, 420, 820, 70), fy=0), (P(893, ("POCH BALL", "changed", 1440, 820, 76, YEL), fy=0), "changed", -.12),
    (press("red", "united", "sky", go="how"), "united", -.1), (P(890, ("WORKING", "working", 420, 820, 76, YEL), fy=0), "brighton", -.12), (P(891, ("COSTING THEM", "costing", 420, 820, 76, YEL), fy=0), "and", -.1)))
SHOTS = [
 ("A1", P(818, fy=0)),
 ("A1", P(803, ("IN THE AUTUMN", "autumn", 960, 860, 62), fy=0), "in", -.15),
 ("A1", number(15, ("PASSES BEFORE UNITED STEPPED IN", .2, 960, 690, 56), w="fifteen"), "fifteen", -.3),
 ("A1", P(805, fy=0), "before", .1),
 ("A1", P(833, ("COMO 4-1 UNITED, OCTOBER", .2, 960, 730, 50), ("HIGHEST SINCE 2015", "highest", 960, 840, 70, YEL), fy=.1), "that's", -.12),
 ("A2", lone("red", "united", "forestaway", ("ONE MAN GOES", "one", 560, 205, 60), ("ONE PASS, OUT", "pass", 1340, 205, 64, YEL))),
 ("A3", press("red", "united", "sky", ("EVERYBODY GOES", "together", 960, 205, 66, YEL), go="whole")),
 ("A3", feed("red", "united1", "united2", "BRUNO", "CUNHA", "kgreen", "sky", (UTD, 1, "COVENTRY", 0), 0, (-2.5, .11, 9.5), (-9., .11, .5), (.5, .6, .3), .5, .9, "R", (((-22, 3.2, -9), (-4, 1, 3), 1050), ((-19, 2.8, -7), (-3, 1, .5), 1150)), "10'"), "coventry", .5),
 ("A4", P(884, ("DOUBLE SESSIONS", "double", 960, 820, 72, YEL), fy=.1)),
 ("A4", P(823, ("DISTANCE RUN: 19TH", "nineteenth", 420, 640, 54), ("NOW 3RD", "third", 420, 760, 84, YEL), fy=0), "they", -.1),
 ("B1", P(893, ("ARSENAL AWAY, 20 DECEMBER", "arsenal", 960, 860, 56), fy=0)),
 ("B1", P(883, ("DORGU ON FOR MOUNT", "mount", 420, 850, 56, YEL), fy=0), "takes", -.1),
 ("B2", shift("euro", "unitedaway", ("A BACK FOUR", .3, 560, 205, 60), ("A BACK THREE", "three", 1360, 205, 64, YEL))),
 ("B3", versus("ARSENAL", 2, UTD, 9, wa="two", wb="nine", title="SHOTS, SECOND HALF")),
 ("B3", number(0, ("ARSENAL PASSES IN UNITED'S THIRD", .3, 960, 690, 52), ("61' TO 85'", "single", 960, 795, 66, YEL), w=.1), "twenty-four", -.5),
 ("qN1", Q(605, "GARY NEVILLE", ("“THE BEST I'VE SEEN UNITED", "best", 420, 440, 1) if 0 else ("“FOUND A WAY", "found", 420, 540, 54), ("FORWARD”", "forward", 420, 650, 70, YEL), fy=0)),
 ("C1", three("dayaway", "utdblk", ("3 AT THE BACK", "three", 960, 205, 70, YEL), back="three", right="dalot", left="dorgu")),
 ("C2", cover3("grey", "united", "brighton", ("THE HOLE", "hole", 330, 480, 60), ("NO HOLE", "already", 1400, 205, 64, YEL))),
 ("C3", g2()), ("C3", g4(), "then", -.1),
 ("F1", follow_("red", ("SPECIAL VIDEO AT 10K", "ten", 960, 400, 80, YEL))),
 ("S1", P(830, ("SPURS, JANUARY 2017", "january", 1440, 850, 56), fx=.9, fy=0)),
 ("S1", versus("CHELSEA", 13, "SPURS", 1, wa="thirteen", wb=99, title="WINS IN A ROW") if 0 else number(13, ("CHELSEA WINS IN A ROW", .2, 960, 690, 60), ("BACK THREE", ("thirteen", 1.0), 960, 795, 64, YEL), w="thirteen"), "chelsea", -.1),
 ("S1", three("grey", "spurs", ("SPURS: THE SAME SHAPE", "same", 960, 205, 62, YEL), back="puts", right="same", left=("same", .4), N=("DIER", "ALDERWEIRELD", "VERTONGHEN", "WALKER", "ROSE")), "so", -.1),
 ("S2", HD("grey", "spurs", "chelsea", ("SPURS", 0, "CHELSEA", 0), 0, "heads", "ERIKSEN", "DELE ALLI", "TR", "45'+1'", wing=1)),
 ("S2", HD("grey", "spurs", "chelsea", ("SPURS", 1, "CHELSEA", 0), 0, ("again", -.1), "ERIKSEN", "DELE ALLI", "BR", "54'", wing=1), "second", -.1),
 ("S2", P(831, ("13-GAME RUN: OVER", "chelsea's", 960, 850, 62, YEL), fy=0), "two-nil", .5),
 ("S3", number(10, ("WINS FROM 12 GAMES", ("ten", .3), 960, 690, 62), ("DEFEATS: 0", "lose", 960, 795, 70, YEL), w="ten")),
 ("S4", P(832, ("7 GAMES, 0 WINS v TOP SIDES", "seven", 960, 850, 56), fy=0)),
 ("S4", versus("USA", 2, "JAPAN", 0, wa="two-nil", wb=("two-nil", .2), title="FIRST START WITH A BACK THREE"), "japan", -.3),
 ("A5", P(809, ("ARSENAL 3-2 UNITED", "arsenal", 960, 850, 60), fy=0)),
 ("qO1", Q(802, "MAURICIO POCHETTINO", ("“PUNISHED AGAIN", "punished", 420, 540, 52), ("FOR MISTAKES”", "mistakes", 420, 650, 60, YEL), fy=0, wy=405)),
 ("M0", P(810, ("1. YORO SENT OFF, 8'", "sent", 960, 850, 60, YEL), fy=0)),
 ("M0", G("euro", "lfc1", "kgreen", ("LIVERPOOL", 0, UTD, 0), 0, "one-nil", "R FK BL", minute="10'", wall="unitedaway", foe="unitedaway"), "two", -.1),
 ("M3", P(880, ("2. LAMMENS", "lammens", 420, 820, 66, YEL), fy=0)),
 ("M3", G("paris", "sporting1", "kgreen", ("SPORTING", 0, UTD, 0), 0, "penalty", "R PEN BL", minute="33'", foe="unitedaway"), "brings", -.1),
 ("M3", feed("paris", "sporting2", "sporting1", "CROSS", "SUÁREZ", "kgreen", "unitedaway", ("SPORTING", 1, UTD, 2), 0, (-8., .11, 15.), (-3.4, .11, .4), (.5, .6, .1), "flaps", .8, "R", (((-25, 3.6, -5), (-6, 1, 7), 950), ((-14, 2.5, -7), (-2, 1, .3), 1200)), "80'"), "second", -.1),
 ("M1", P(876, ("3. HEAVEN ROBBED", "heaven", 960, 850, 60, YEL), fy=0)),
 ("M1", feed("euro", "palw1", "palw2", "OSORIO", "MATETA", "kgreen", "unitedaway", ("PALACE", 1, UTD, 0), 0, (-24., .11, -4.), (-11.5, .11, 1.), (.5, .5, .2), ("mateta", -.6), .9, "R", (((-42, 4.6, 8), (-17, 1, -.5), 1080), ((-22, 2.8, 9), (-3, 1, .2), 1180)), "59'"), "robbed", .1),
 ("M2", deep("dayaway", "utdblk", "brighton", ("4. MARTÍNEZ TOO DEEP", "martínez", 960, 205, 62, YEL), line="steps", late="except", go=("onside", -.2))), ("M2", g1(("goes", -.5)), "onside", .3),
 ("M2", P(436, ("5. MAINOO", "mainoo", 420, 840, 70, YEL), fy=0), "then", -.1), ("M2", g5("gómez"), "loose", .1),
 ("M4", P(891, ("STILL GOALS", "still", 960, 850, 66, YEL), fy=0)),
 ("D1", P(824, ("3 FIT CENTRE-BACKS", "three", 960, 850, 60, YEL), fy=0)),
 ("D1", P(872, ("SHAW: ILL", "shaw", 560, 830, 62), ("HEAVEN: ILL", "heaven", 1340, 830, 62), fy=0), "shaw", -.2),
 ("D1", number(19, ("YEARS OLD", "nineteen", 960, 690, 64), ("THE ONLY ONE LEFT", "nineteen", 960, 795, 58, YEL), w="nineteen"), "only", -.2),
 ("D2", three("grey", "united", ("3 MEN, THE WHOLE WIDTH", "those", 960, 205, 62, YEL), back="those", right="both", left=("both", .3))),
 ("D3", versus("BRIGHTON", 20, UTD, 10, wa="twenty", wb="ten", title="SHOTS TODAY")),
 ("D3", g6(), "pascal", -.2),
 ("L42", endroom(818, "TRUST POCH BALL?")),
]
