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
OPEN = dict(home=swap(P(822, fy=0), P(302, z=(1.0, 1.05)), "beaten"), away=swap(P(806, fy=0), P(818, fy=0), "won"), draw=swap(P(806, fy=0), P(802, fy=0), "drawn"))
SHOTS = [
 ("A1", tiles([("UNITED'S FIRST 10 LEAGUE GAMES", "LWDLDDDLLD", "played", 330)], ("1 WIN", "won", 960, 640, 90, YEL))),
 ("A1", FO(P(803, ("ONLY LIVERPOOL RAN LESS", "liverpool", 960, 800, 60, YEL), fy=0), .8), "only", -.3),
 ("A2", P(805, ("112.5 KM A GAME", "twelve", 960, 790, 72, YEL), fy=.2)),
 ("A2", number(8, ("GAMES WHERE THEY WERE OUTRUN", .3, 960, 690, 58), ("OUT OF 10", "ten", 960, 795, 60, YEL), w="eight"), "eight", -.5),
 ("A3", number(3, ("WALKING DISTANCE", .2, 960, 690, 66), ("THIRD IN THE LEAGUE", "league", 960, 795, 52, YEL), w="third")),
 ("A4", P(833, ("COMO 4-1 UNITED", "four-one", 960, 850, 62), fy=.1)),
 ("qC1", Q(822, "MICHAEL CARRICK", ("“IF YOU", "if", 380, 540, 62), ("DON'T RUN,", "run", 380, 650, 66), ("YOU AIN'T GOING", "ain't", 380, 760, 52, YEL), ("TO WIN”", "win", 380, 850, 60, YEL), fy=0, wx=380)),
 ("A5", P(615, ("GARY NEVILLE:", .2, 340, 620, 46), ("“STAIN” ON", "stain", 340, 720, 58), ("THE PLAYERS", "players", 340, 825, 60, YEL), fy=0)),
 ("A5", P(804, ("SACKED, 12 NOVEMBER", "sacked", 960, 850, 62, YEL), fy=0), "but", -.1),
 ("B1", P(818, ("NOVEMBER 2026", "pochettino", 960, 880, 58), fy=0)),
 ("B1", P(831, ("TOTTENHAM", "spurs", 480, 760, 66), fy=0), "played", -.3),
 ("qT1", Q(800, "TOBY ALDERWEIRELD", ("“HE MADE US", "made", 400, 520, 56), ("VERY FIT.", "fit", 400, 625, 66, YEL), ("PRE-SEASON", "pre-season", 400, 735, 52), ("WAS BRUTAL”", "brutal", 400, 835, 60, YEL), fx=.3, fy=.1, wx=400, wy=405)),
 ("B2", laps("dusk", "saints", 1, ("MONDAY, AFTER A GAME", "monday", 960, 870, 56), go="horseshoe", every=9)),
 ("qL1", laps("dusk", "saints", 12, ("RICKIE LAMBERT:", .1, 960, 790, 42), ("“MOST CAN DO THAT. I COULDN'T”", "couldn't", 960, 880, 52, YEL), go="twelve")),
 ("B3", P(830, ("“I UNDERSTAND”", "understands", 1480, 860, 66, YEL), fx=.9, fy=0)),
 ("qL2", laps("dusk", "saints", 24, ("RICKIE LAMBERT:", .1, 960, 790, 42), ("“24 RUNS!”", "runs", 960, 880, 66, YEL), go="monday", every=.06)),
 ("B4", P(832, ("18 NOVEMBER", "asks", 960, 860, 54), fy=0)),
 ("qO1", Q(802, "MAURICIO POCHETTINO", ("“NOT IMPORTANT IF", "important", 420, 500, 50), ("YOU RUN OR NOT...", "not", 420, 595, 50), ("RUN WELL...", "well", 420, 710, 66, YEL), ("RUN TOGETHER”", "together", 420, 830, 66, YEL), fy=0, wy=385)),
 ("F1", follow_("red", ("A VIDEO AFTER THE BIG GAMES", .1, 960, 400, 72, YEL))),
 ("F1", P(824, ("RUN TOGETHER", "together", 960, 830, 70, YEL), fy=0), "now", -.1),
 ("C1", lone("red", "united", "forestaway", ("ONE PASS", "pass", 960, 205, 72, YEL))),
 ("C2", press("red", "united", "forestaway", ("ALL AT THE SAME TIME", "all", 960, 205, 66, YEL), go="all")),
 ("C3", P(809, sc=("LIVERPOOL", 4, UTD, 0), fy=0)),
 ("C3", versus("LIVERPOOL SHOTS", 28, "UNITED SHOTS", 10, wa="twenty-eight", wb=("twenty-eight", .5), title="HIS FIRST GAME"), "twenty-eight", -.3),
 ("C3", P(410, sc=(UTD, 0, "BRENTFORD", 4), fy=0), "then", -.1),
 ("C4", P(801, ("A PRE-SEASON, BETWEEN GAMES", "pre-season", 960, 850, 56, YEL), fy=0)),
 ("qO2", Q(818, "MAURICIO POCHETTINO", ("“ONLY", "only", 300, 540, 60), ("MICRODOSES”", "microdoses", 300, 660, 62, YEL), fy=0, wx=300)),
 ("C5", P(609, ("DOUBLE SESSIONS", "double", 960, 820, 72, YEL), fy=.1)),
 ("qE1", Q(819, "YOURI TIELEMANS", ("“NEARLY THREE WEEKS...", "three", 400, 560, 44), ("A FULL WEEK TO", "full", 400, 660, 50), ("TRAIN ON PATTERNS”", "patterns", 400, 765, 46, YEL), fx=.3, fy=0, wx=400)),
 ("C6", P(811, ("UNITED 2-0 FOREST", "day", 960, 850, 60), fy=0)),
 ("C6", number(3, ("DISTANCE RUN, LAST 3 GAMES", .2, 960, 690, 60), ("THEY WERE 19TH", "league", 960, 795, 56, YEL), w="third"), "third", -.5),
 ("C7", P(814, sc=(UTD, 2, "SUNDERLAND", 0), fy=0)),
 ("C7", number(0, ("SUNDERLAND SHOTS ON TARGET", .2, 960, 690, 60), w="none"), "none", -.35),
 ("C8", versus("FIRST 10 GAMES", 18, "LAST 3 GAMES", 14, wa="fewer", wb=("fewer", .7), title="TACKLES A GAME")),
 ("C8", press("red", "united", "sunaway", ("GETTING THERE AS A TEAM", "team", 960, 205, 62, YEL), go="they're"), "just", -.4),
 ("C9", P(428, ("LAST SEASON: 3RD", "third", 960, 800, 66, YEL), fy=.1)),
 ("E1", P(823, ("6 WEEKS", "six", 420, 700, 72, YEL), fy=0)),
 ("E1", tiles([("UNITED AWAY IN THE LEAGUE", "LDDDLLLLL", "still", 330)], ("0 WINS IN 9", "nine", 960, 640, 84, YEL)), "still", -.3),
 ("L42", endroom(818, "IS IT THE RUNNING?")),
]
