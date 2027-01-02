# Man City v Spurs, Sun 3 Jan 2027: Maresca dropped Donnarumma. The week's biggest City story (about ten videos over 80k by 2 Jan, all on his mistakes; none can have the next game).
# Facts: ESPN reports 50886794 (errors, Neville), 50899008 (Rooney), 50857107 (Hart), 50828609 (Hull), 50328774 (Gigio plus 10), 49872694 (Porto), 50911824 and 49588946 (Rulli); minutes, feet, saves and clean sheets from ESPN match pages. Hart 2013: seven league games (NBC, FourFourTwo). The old "slow starts" script: games/old/cit_slow.*
BGP[0] = "grey"; CITY, SPU = "MAN CITY", "SPURS"
def give(place, att, foe, name, bug, side, P1, E, end, w1, dt, foot, minute, *L, throw=False, arc=.1, T=.65, eyes=None, wshot=None):
    """The keeper gives the ball to a striker, who scores past him: a pass along the floor, or a throw (arm over, ball through the air)."""
    P1, E, end = (np.array(x, float) for x in (P1, E, end))
    def f(u, c):
        t1 = max(.45, _t(c, w1)); t2 = max(t1 + dt, _t(c, wshot)) if wshot else t1 + dt; b_ = A.TC + (u - t2); y2 = -math.degrees(math.atan2(end[2] - E[2], end[0] - E[0])) * .8; q = min(1, max(0, (u - t1 + .25) / .4))
        if throw: J1 = A.pose_at(A.ps(A.STAND, pitch=-6 + 22 * q, aRf=165 - 120 * q, aRab=18, aLf=30, Lk=12, Rk=18), P1[0], P1[2], 180); h = np.array([P1[0] - .15 - .35 * q, 2.0 - .1 * q, P1[2]])
        else: J1 = _strike(_go(max(.2, A.TC + (u - t1)), -5.), False, P1[0], P1[2], 180 - math.degrees(math.atan2(E[2] - P1[2], P1[0] - E[0])) * -1); h = P1
        J2 = _strike(_go(max(.2, b_), E[0]), foot == "L", E[0], E[2], y2); tr = None; ta = t1 + dt
        if u < t1: b = h
        elif u < ta: b, tr = fly(h, E, (u - t1) / dt, 1.3 if throw else .04), None
        elif u < t2: b = E
        else: (b, _), tr = ball_kick(b_, A.TC, E, end, T, arc, 0)
        goal = u > t2 + T; C = cm(u, t2 + T + .3, *(eyes or (((E[0] - 9, 3.0, E[2] + 9), (-7, 1.0, 0), 1080), ((E[0] - 6.5, 2.7, E[2] + 7.5), (-4, 1.0, 0), 1180))), cy=570)
        men = [(J1, "kgreen", "k"), (J2, att + "1", "s"), (A.run(max(.1, min(u, t2 + .8)), E[0] - 9, E[2] - 7, 0, v=4.6), att + "2", "m"), (idle(E[0] + 3.5, E[2] - 6.5, 180, u, 1), foe + "0", "d0"), (idle(E[0] + 1.5, E[2] + 7.5, 170, u, 2), foe + "2", "d1")]
        im = pic(place, C, men, balls=[(b, (0, 0, -20 * u))], trail=tr, t=u, cheer=sstep(t2 + T, t2 + T + .5, u), far=[])
        if u > t1 - .2: tag(im, C, "s", name)
        q_ = list(bug); q_[1 + 2 * side] += int(goal); score(im, u + 1, *q_, x=SAFE[0] + 20, y=190, big=1.6); at(im, u + 1, .1, minute, SAFE[0] + 60 + 14 * len(minute), 330, 54, YEL, name="mn"); labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("give"))
def stops(place, a, d, n1, n2, bug, w1, w2, minute, *L):
    """Two shots, two saves (Everton 28'): one from outside the box straight at him, then the loose ball, low to his left."""
    S1, S2, K1, K2 = np.array((-21., .11, 4.)), np.array((-11.5, .11, -2.5)), np.array((-.9, .9, .3)), np.array((-.7, .45, -2.0))
    def f(u, c):
        t1 = max(.5, _t(c, w1)); ts = t1 + .62; t2 = max(ts + 1.0, _t(c, w2)); te = t2 + .42; y1 = -math.degrees(math.atan2(-S1[2], -S1[0])) * .8; y2 = -math.degrees(math.atan2(K2[2] - S2[2], -S2[0])) * .8; tr = None
        J1 = _strike(_go(max(.2, A.TC + u - t1), S1[0]), False, S1[0], S1[2], y1); J2 = _strike(_go(max(.2, A.TC + u - t2), S2[0]), True, S2[0], S2[2], y2)
        if u < t1: b = S1
        elif u < ts: (b, _), tr = ball_kick(A.TC + u - t1, A.TC, S1, K1, .62, .2, 0)
        elif u < t2: b, tr = fly(K1, S2, min(1, (u - ts) / .8), .5), None; b = b[0] if isinstance(b, tuple) else b
        elif u < te: (b, _), tr = ball_kick(A.TC + u - t2, A.TC, S2, K2, .42, .05, 0)
        else: q = min(1.4, u - te); b = K2 + np.array((-.5, 0, -5.)) * q * (1 - .25 * q); b[1] = max(.11, .45 - q)
        kp = A.keeper(u, ts - .1, .25) if u < ts + .35 else A.keeper(u, te - .12, -2.0)
        C = cm(u, te + .4, ((-25, 3.4, 11), (-7, 1, 0), 1120), ((-17, 2.6, 8), (-3, .9, -.6), 1260), cy=570)
        im = pic(place, C, [(J1, a + "1", "p"), (J2, a + "2", "s"), (idle(-14, 5.5, 180, u, 1), d + "0", "d0"), (idle(-8.5, -6.0, 180, u, 2), d + "1", "d1")], balls=[(b, (0, 0, -20 * u))], trail=tr, t=u, far=[(kp, "kgreen")])
        if u < ts: tag(im, C, "p", n1)
        elif u > t2 - .5: tag(im, C, "s", n2)
        score(im, u + 1, *bug, x=SAFE[0] + 20, y=190, big=1.6); at(im, u + 1, .1, minute, SAFE[0] + 60 + 14 * len(minute), 330, 54, YEL, name="mn"); labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("stops"))
HULL = lambda w, *L, **k: give("grey", "hull", "city", "ANSAH", (CITY, 2, "HULL", 0), 1, (-5.5, .11, .4), (-13.5, .11, 1.5), (.5, .5, 2.9), w, .75, "L", "86'", *L, **k)
NEWC = lambda w, *L, **k: give("grey", "magpies", "city", "MURPHY", ("NEWCASTLE", 0, CITY, 1), 0, (-11., .11, .8), (-24., .11, 2.5), (.5, .9, .3), w, .9, "R", "41'", *L, throw=True, arc=3.0, T=1.15, eyes=(((-34, 3.2, 8.5), (-12, 1.4, .5), 1500), ((-33, 3.2, 7.5), (-8, 1.8, .3), 1560)), **k)
OPEN = dict(rulli=swap(P(844, fy=0), P(834, ("BENCHED AGAIN", "bench", 960, 850, 72, YEL), fy=0), "tuesday"), don=swap(P(844, fy=0), P(835, ("BACK IN GOAL", "back", 960, 850, 72, YEL), fy=0), "tuesday"))
SHOTS = [
 ("A1", number(4, ("MISTAKES THAT LED TO GOALS", .2, 960, 690, 60), ("MOST IN THE LEAGUE", "nobody", 960, 795, 60, YEL), w=.1)),
 ("A2", G("euro", "villa1", "kgreen", ("VILLA", 1, CITY, 1), 0, "shoots", "R BOX C", ("NICOLAS JACKSON", "jackson", 1440, 330, 62, YEL), minute="60'", foe="city")),
 ("A3", FO(P(840, ("ARSENAL 2-2 CITY", "two-all", 960, 850, 62), fx=.9, fy=0), .5)),
 ("A3", P(839, ("PANEL: IT WAS A FOUL", "fouled", 960, 790, 58), ("GOAL STILL COUNTED", "counted", 960, 885, 58, YEL), fy=0), "panel", -.2),
 ("A4", HULL("passes")),
 ("A5", NEWC("throws", wshot="puts")),
 ("qW1", Q(852, "WAYNE ROONEY", ("“TOO MANY", "many", 1480, 560, 56), ("MISTAKES...", "mistakes", 1480, 665, 56), ("TAKE HIM OUT", "taking", 1480, 780, 56, YEL), fy=0, wx=1480)),
 ("A6", P(836, ("LAST TWO: WON", "won", 960, 790, 60), ("FIRST TWO: -3 POINTS", "three", 960, 885, 66, YEL), fy=0)),
 ("B1", P(842, ("LIVERPOOL 0-3 CITY", "liverpool", 420, 640, 54), ("6 SAVES", "six", 420, 760, 84, YEL), fx=.4, fy=.1)),
 ("B2", P(845, ("CHAMPIONS LEAGUE 2025", "champions", 960, 790, 58), ("BEST KEEPER IN THE WORLD", "best", 960, 885, 58, YEL), fy=0)),
 ("B3", P(843, ("AUGUST 2025: LEFT OUT", "left", 960, 790, 62), ("THE GAME: PSG V SPURS", "spurs", 960, 890, 66, YEL), fy=0)),
 ("qU1", Q(853, "LUIS ENRIQUE", ("“THE PROFILE OF", "profile", 420, 620, 54), ("THE GOALKEEPER", "goalkeeper", 420, 720, 54), ("MY TEAM NEEDS”", "needs", 420, 825, 54, YEL), fx=.9, fy=0, wx=420, wy=520)),
 ("B4", HULL(.55, ("NOBODY SHOT", "nobody's", 1400, 330, 54, YEL))),
 ("B4", NEWC(.5), "nobody's", .9),
 ("B5", P(841, ("PORTO, SEPTEMBER", "september", 620, 850, 62), fy=0)),
 ("qV2", Q(849, "ENZO MARESCA", ("“WE GO BACK", "back", 420, 560, 60), ("MORE THAN", "more", 420, 670, 60), ("WE NEED”", "need", 420, 785, 66, YEL), fx=.9, fy=0, wx=420, wy=450)),
 ("F1", follow_("grey", ("A VIDEO AFTER THE BIG GAMES", .1, 960, 400, 72, YEL))),
 ("F1", P(834, fy=0), "so", -.15),
 ("C1", P(846, ("GERONIMO RULLI, 34", "rulli", 1480, 620, 50), ("2016: SIGNED", "signed", 1480, 720, 54), ("2017: LEFT", "left", 1480, 820, 54), ("0 GAMES", "without", 1480, 930, 66, YEL), fy=0)),
 ("C2", P(847, ("UNDER £2 MILLION", "less", 960, 860, 70, YEL), fy=0)),
 ("C3", number(10, ("YEARS FROM SIGNING", .2, 960, 690, 60), ("TO HIS LEAGUE DEBUT", "debut", 960, 795, 60, YEL), w=.1)),
 ("C4", stops("grey", "everton", "city", "GEORGE", "ALCARAZ", ("EVERTON", 0, CITY, 0), "shoots", "alcaraz", "28'", ("DOUBLE SAVE", "well", 1440, 330, 70, YEL))),
 ("C5", versus("RULLI, 1 GAME", 1, "DONNARUMMA, 17", 4, wa=.1, wb="four", title="LEAGUE CLEAN SHEETS")),
 ("D1", P(156, ("2013: JOE HART", "hart", 960, 870, 66, YEL), fy=0)),
 ("D2", number(7, ("LEAGUE GAMES LEFT OUT", .2, 960, 690, 60), ("THEN CITY WON THE LEAGUE", "won", 960, 795, 60, YEL), w=.1)),
 ("D3", P(838, ("22 DECEMBER", "before", 960, 870, 60), fx=.3, fy=0)),
 ("qJ1", Q(835, "JOE HART ON HIM", ("“WORLD-CLASS...", "world-class", 1590, 470, 50), ("STRUGGLING FOR", "struggling", 1590, 570, 50), ("CONFIDENCE”", "confidence", 1590, 675, 56, YEL), fy=0, wx=1590, wy=360)),
 ("D4", P(850, ("THE BEST THING HE DID", "best", 960, 870, 62, YEL), fy=0)),
 ("L42", endroom(838, "WHO'S IN GOAL NEXT?", fx=.3)),
]
