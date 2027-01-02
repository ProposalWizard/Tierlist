# Luke Shaw at centre-back (Harry, 2 Jan 2027: "one completely different to my pressing idea based on ur own research").
# Facts: 16 league games without a clean sheet, then Forest and Sunderland (ESPN); first of the 92 to go last (ESPN, 27 Dec); Mourinho 4 Apr 2017 (Football365); Keane and Shaw Sept 2025 (ESPN); Palace 13 Dec (ESPN);
# 50 games at centre-back (LiveScore); ground duels 71.9 v 55.2 (Football Insider / FotMob); 103 games missed, 38 of 38 (Yahoo); Pochettino 1 Jan (Mirror).
BGP[0] = "grey"; UTD = "MAN UNITED"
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
K("forestaway", WH, WH, WH, (200, 20, 30)); K("palw", (246, 246, 246), (246, 246, 246), (246, 246, 246), (30, 60, 160)); K("unitedaway", (34, 74, 190), (34, 74, 190), (34, 74, 190))
for _v in F.KITS.values():
    for _q in _v: _v[_q] = {"PALW": "PALACE", "UNITEDAWAY": "MAN UNITED", "FORESTAWAY": "FOREST"}.get(_v[_q], _v[_q]) if isinstance(_v[_q], str) else _v[_q]
def lane(place, a, d, *L, left="straight", right="inside"):
    """Left foot: the pass goes down the line. Right foot: he has to come back inside first, into the striker."""
    S0 = np.array([-14., 4.5])
    def f(u, c):
        t1, t2 = _t(c, left), _t(c, right); w = min(1, max(0, (u - t1) / .8)); w2 = min(1, max(0, (u - t2) / .8)); e1, e2 = np.array([-38., 15.]), np.array([-20., -2.5])
        b = S0 + np.array([-.7, .25]); b = b + (e1 - b) * sstep(t1, t1 + .9, u) if u < t2 - .6 else b
        men = [(idle(*S0, 168, u, 1), a + "0", "s"), (idle(-15., -5., 180, u, 2), a + "0", "m"), (idle(-38.7, 15.5, 200, u, 3), a + "2", "w"), (idle(-21.5, -1., 0, u, 4), d + "0", "x0"), (idle(-22., 8., 0, u, 5), d + "1", "x1")]
        C = cm(u, c.D, ((3, 9.5, 1), (-20, 0, 4), 1260), ((2, 8.8, 1), (-20, 0, 4), 1290), cy=560); im = pic(place, C, men, balls=[((b[0], .11, b[1]), (0, 0, -20 * u))], t=u, ap=.1, under=rings([tuple(S0)], r=1.5), far=[])
        if w > 0: ln(im, C, [tuple(S0), tuple(S0 + (e1 - S0) * .5), tuple(e1)], YEL, 9, w)
        if w2 > 0: ln(im, C, [tuple(S0), tuple(S0 + (e2 - S0) * .5), tuple(e2)], RED, 9, w2)
        tag(im, C, "s", "SHAW"); labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("lane"))
def hole(place, a, d, *L, go="forward", cover="already"):
    """Dorgu goes, a winger runs into the space behind him, and Shaw gets across to it."""
    def f(u, c):
        t1, t2 = _t(c, go), _t(c, cover); k1, k2, k3 = sstep(t1, t1 + 1.8, u), sstep(t2, t2 + 1.5, u), sstep(t2 - .6, t2 + 1.9, u); mv = lambda p0, p1, k: np.array(p0) + (np.array(p1) - np.array(p0)) * k
        D_, S_, X = mv((-18., 11.5), (-37., 14.), k1), mv((-14., 3.6), (-13.5, 9.2), k2), mv((-32., 8.5), (-16.5, 11.), k3); J = lambda p, k, y, i, r: A.pose_at(A.run_p(u + .2 * i, 1.4, .9), p[0], p[1], y) if .02 < k < .98 else idle(p[0], p[1], r, u, i)
        men = [(J(D_, k1, 175, 1, 180), a + "2", "DORGU"), (J(S_, k2, -85, 2, 180), a + "0", "SHAW"), (idle(-15., -4., 180, u, 3), a + "0", "MAGUIRE"), (J(X, k3, -8, 4, 0), d + "1", "x")]
        C = cm(u, c.D, ((3, 10, 2), (-20, 0, 5), 1200), ((2, 9.2, 2), (-19, 0, 5), 1240), cy=560); im = pic(place, C, men, balls=[((X[0] + .8, .11, X[1]), (0, 0, -20 * u))], t=u, ap=.1, under=rings([(-16., 11.)], r=2.6 if k1 > .5 else .01), far=[])
        for n in ("DORGU", "SHAW", "MAGUIRE"): tag(im, C, n, n)
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("hole"))
def online(place, a, d, *L, w="blocks", man="MAZRAOUI", minute="63'"):
    """The keeper is beaten, a defender on the line kicks it away."""
    S1, E1 = np.array((-10., .11, -3.)), np.array((-.75, .45, 1.4))
    def f(u, c):
        te = max(1.3, _t(c, w) + .15); ts = te - .5; y = -math.degrees(math.atan2(E1[2] - S1[2], 9.2)) * .8; tr = None; b = S1
        if u > te: q = min(1.3, u - te); b = E1 + np.array((-9., 2.2, 7.)) * q; b[1] = max(.11, b[1] - 4.5 * q * q)
        elif u > ts: (b, _), tr = ball_kick(A.TC + u - ts, A.TC, S1, E1, .5, .1, 0)
        blk = _strike(_go(max(.2, A.TC + u - te), -5.), False, E1[0], E1[2], 180)
        C = cm(u, te + .6, ((-21, 3.2, 8), (-6, 1, -1), 1080), ((-13, 2.3, 7), (-1.5, .9, .6), 1180), cy=570)
        im = pic(place, C, [(_strike(_go(max(.2, A.TC + u - ts), S1[0]), False, S1[0], S1[2], y), d + "1", "p"), (blk, a + "1", "b"), (idle(-9., -7.5, 180, u, 1), a + "0", "c")], balls=[(b, (0, 0, -20 * u))], trail=tr, t=u, far=[(A.keeper(u, ts + .05, -2.2), "kgreen")])
        tag(im, C, "b", man); at(im, u + 1, .1, minute, SAFE[0] + 90, 240, 60, YEL, name="mn"); labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("online"))
OPEN = dict(go=swap(P(880, ("0 CLEAN SHEETS IN 16", "sixteen", 480, 850, 62, YEL), fy=0), P(872, fy=0), "pochettino"))
SHOTS = [
 ("A1", P(873, fy=0)), ("A1", P(860, ("2017", "twenty", 420, 800, 80, YEL), fy=0), "mourinho", -.5),
 ("qM1", Q(861, "JOSÉ MOURINHO", ("“HIS BODY WITH", "body", 330, 560, 50), ("MY BRAIN”", "brain", 330, 665, 62, YEL), fx=.6, fy=0, wx=330)),
 ("A2", P(871, ("AGED 21 THEN", "twenty-one", 420, 780, 62), fy=0)),
 ("A2", P(863, ("CITY 3-0 UNITED, 2025", "derby", 960, 850, 56), fy=0), "doku", -.5),
 ("qK1", Q(862, "ROY KEANE", ("“GETTING AWAY", "getting", 400, 540, 50), ("WITH MURDER", "murder", 400, 640, 56, YEL), ("ALWAYS", "always", 400, 755, 50), ("INJURED”", "injured", 400, 850, 62, YEL), fx=.4, fy=0, wx=400)),
 ("A3", FO(P(870, fy=0), .2)),
 ("qP1", Q(871, "LUKE SHAW", ("“OF COURSE", "course", 380, 520, 54), ("IT HURTS...", "hurts", 380, 620, 62, YEL), ("HE WAS RIGHT”", "right", 380, 750, 56, YEL), fx=.5, fy=0, wx=380)),
 ("B1", P(878, ("SELHURST PARK, 13 DECEMBER", "palace", 960, 860, 54), fy=0)),
 ("B1", number(7, ("DIFFERENT BACK LINES", .2, 960, 690, 62), ("IN SEVEN GAMES", ("seventh", .8), 960, 795, 60, YEL), w="seventh"), "seventh", -.5),
 ("B2", feed("euro", "palw1", "palw2", "OSORIO", "MATETA", "kgreen", "unitedaway", ("PALACE", 1, UTD, 0), 0, (-24., .11, -4.), (-11.5, .11, 1.), (.5, .5, .2), "robbed", 1.0, "R", (((-42, 4.6, 8), (-17, 1, -.5), 1080), ((-22, 2.8, 9), (-3, 1, .2), 1180)), "59'")),
 ("B2", P(876, ("OUT: YORO, DE LIGT, MARTÍNEZ", "yoro", 960, 850, 54), fy=0), "yoro", -.3),
 ("B2", number(19, ("YEARS OLD, NO GAMES", "nineteen", 960, 690, 60), ("THE ONLY ONE ON THE BENCH", "never", 960, 795, 52, YEL), w="nineteen"), "one", -.2),
 ("B3", back4("euro", "unitedaway", ("LEFT-BACK TO CENTRE-BACK", "moves", 960, 205, 62, YEL), shaw="dorgu", dorgu=("dorgu", .8), rb="DALOT")),
 ("C1", P(830, ("SHAW AT SOUTHAMPTON: 17", "seventeen", 1400, 860, 52, YEL), fx=.9, fy=0)),
 ("C1", P(882, ("ABOUT 50 GAMES THERE", "fifty", 960, 850, 62, YEL), fy=0), "done", -.5),
 ("C2", lane("red", "united", "forestaway", ("LEFT FOOT: DOWN THE LINE", "straight", 560, 205, 50, YEL), ("RIGHT FOOT: BACK INSIDE", "inside", 1380, 205, 50))),
 ("C3", P(883, ("PATRICK DORGU", "dorgu", 420, 850, 60), fy=0)),
 ("C3", hole("red", "united", "forestaway", ("THE HOLE", "hole", 300, 480, 60), ("SHAW COVERS IT", "already", 1400, 205, 64, YEL), go="get", cover="left-back"), "loves", -.2),
 ("C4", P(864, ("MAGUIRE", "maguire", 420, 850, 66), fy=0)),
 ("C4", versus("MAGUIRE", 72, "SHAW", 55, wa="seventy-two", wb="fifty-five", title="GROUND DUELS WON, PER CENT"), "wins", -.3),
 ("F1", follow_("red", ("SPECIAL VIDEO AT 10K", "ten", 960, 400, 80, YEL))),
 ("D1", P(879, ("ARSENAL 3-2 UNITED", "three", 960, 860, 60), fy=0)),
 ("D2", P(811, ("UNITED v FOREST", .2, 960, 860, 60), fy=0)),
 ("D2", online("red", "united", "forestaway"), "delap's", -.2),
 ("D2", number(92, ("CLUBS", .2, 960, 690, 66), ("UNITED WERE LAST", "last", 960, 795, 66, YEL), w="ninety-two"), "ninety-two", -.5),
 ("D3", P(814, ("UNITED 2-0 SUNDERLAND", "sunderland", 960, 860, 58), fy=0)),
 ("D3", number(0, ("SHOTS ON TARGET", .2, 960, 690, 66), ("FROM SIX SHOTS", .5, 960, 795, 58, YEL), w="none"), "none", -.4),
 ("E1", P(818, ("NEW YEAR'S DAY", "yesterday", 960, 860, 58), fy=0)),
 ("qO1", Q(802, "MAURICIO POCHETTINO", ("“IF HE'S FIT...", "fit", 420, 540, 52), ("BEST PLAYERS", "best", 420, 645, 60, YEL), ("IN THE LEAGUE”", "league", 420, 755, 50), fy=0, wy=405)),
 ("E2", P(884, ("103 GAMES MISSED", "hundred", 960, 820, 66, YEL), fy=.1)),
 ("E2", P(872, ("38 OUT OF 38", "thirty-eight", 420, 840, 72, YEL), fy=0), "last", -.1),
 ("E3", P(874, ("CONTRACT UP IN JUNE", "contract", 960, 860, 60, YEL), fx=.3, fy=0)),
 ("L42", endroom(873, "NEW CONTRACT?")),
]
