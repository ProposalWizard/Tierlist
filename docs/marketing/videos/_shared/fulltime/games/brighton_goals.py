# Brighton v United, 2 Jan 2027, both films. Checked with ESPN (foot, zone, corner, assist) and TNT's live text (who did what).
BHA = "BRIGHTON"
K("utdblk", (205, 22, 34), (18, 18, 20), (18, 18, 20))
for _v in F.KITS.values():
    for _q in _v: _v[_q] = "MAN UNITED" if _v[_q] == "UTDBLK" else _v[_q]
def g1(w="through"): return feed("dayaway", "brighton2", "brighton1", "CHEMA ANDRÉS", "DE CUYPER", "kgreen", "utdblk", (BHA, 0, UTD, 0), 0, (-23., .11, 3.), (-10.5, .11, -2.5), (.5, 2.38, .1), w, .8, "L", (((-34, 3.6, -11), (-13, 1, .5), 980), ((-21, 2.6, -9), (-3, 1.2, 0), 1120)), "9'")
def g2(): return feed("dayaway", "utdblk1", "brighton0", "DALOT", "STRUIJK", "kgreen", "utdblk", (BHA, 1, UTD, 0), 1, (-8.5, .11, 17.), (-4.6, .11, .9), (.5, .4, -1.2), "crosses", .9, "L", (((-26, 4., -5), (-7, 1, 8.5), 900), ((-13, 2.5, -7.5), (-2, 1, .3), 1200)), "47'", ("OWN GOAL", ("own", .1), 960, 860, 64, YEL))
def g3(): return feed("dayaway", "brighton2", "brighton1", "KADIOGLU", "HINSHELWOOD", "kgreen", "utdblk", (BHA, 1, UTD, 1), 0, (-17.5, .11, 4.5), (-5.6, .11, .6), (.5, .5, 0.), ("hinshelwood", -.1), .7, "R", (((-31, 3.6, -5), (-11, 1, 2), 1050), ((-15, 2.5, -7.5), (-2.5, 1, 0), 1220)), "49'")
def g4(): return feed("dayaway", "utdblk2", "utdblk1", "DORGU", "MBEUMO", "kgreen", "brighton", (BHA, 2, UTD, 1), 1, (-6.5, .11, -9.5), (-2.9, 2.0, 2.4), (.5, .3, -2.6), "lifts", .8, "H", (((-20, 3., -15), (-4, 1, -5), 1050), ((-15, 2.5, -8), (-2, 1.2, .5), 1180)), "51'", head=True, T=.3)
def g5(w="loose", *L): return feed("dayaway", "brighton2", "brighton1", "RUTTER", "DIEGO GÓMEZ", "kgreen", "utdblk", (BHA, 2, UTD, 2), 0, (-23., .11, 1.), (-10., .11, 6.), (.5, .4, -2.9), w, .9, "R", (((-36, 3.8, -6), (-13, 1, 3.5), 1020), ((-20, 2.7, -6), (-3, 1, 1.2), 1120)), "69'", *L)
def g6(w="fourth"): return feed("dayaway", "brighton1", "brighton0", "DE CUYPER", "GROß", "kgreen", "utdblk", (BHA, 3, UTD, 2), 0, (-9., .11, -14.), (-12., .11, .5), (.5, .4, -2.8), w, .8, "R", (((-34, 3.8, -4), (-12, 1, -5), 1000), ((-21, 2.8, -7), (-3, 1, -.5), 1120)), "82'")
def deep(place, a, d, *L, line="line", late="deep", go="through"):
    """The defensive line from behind United's goal: three step up, one stays deep and keeps the runner onside."""
    def f(u, c):
        t1, t2, t3 = _t(c, line), _t(c, late), _t(c, go); k = sstep(t3 - .5, t3 + 1.1, u); dc = np.array((-15.6, -5.)) + np.array((6.5, 2.5)) * k
        men = [(idle(-17.5, -15., 180, u, 1), a + "1", "r"), (idle(-17.5, -8.8, 180, u, 7), a + "1", "r2"), (idle(-17.5, -1., 180, u, 2), a + "0", "MAGUIRE"), (idle(-12.8, 5.8, 180, u, 3), a + "0", "MARTÍNEZ"), (idle(-17.5, 13., 180, u, 4), a + "2", "l"),
               (A.pose_at(A.run_p(u, 1.5, 1.), dc[0], dc[1], -26) if .02 < k < .98 else idle(dc[0], dc[1], 0, u, 5), d + "1", "DE CUYPER"), (idle(-27., 2., 0, u, 6), d + "2", "b")]
        C = cm(u, c.D, ((6, 11, 2), (-17, 0, 0), 1180), ((5, 10, 1), (-16.5, 0, -.5), 1230), cy=560); im = pic(place, C, men, balls=[((-26.2, .11, 1.6), (0, 0, 0))], t=u, ap=.1, under=rings([(-12.8, 5.8)], r=1.6) if u > t2 else None, far=[])
        w1, w2 = min(1, max(0, (u - t1) / .6)), min(1, max(0, (u - t2) / .5))
        if w1: ln(im, C, [(-17.5, -17.), (-17.5, 0.), (-17.5, 17.)], WH, 7, w1)
        if w2: ln(im, C, [(-12.8, -17.), (-12.8, 0.), (-12.8, 17.)], YEL, 9, w2)
        for n in ("MAGUIRE", "MARTÍNEZ", "DE CUYPER"): tag(im, C, n, n)
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("deep"))

def three(place, a, *L, back="three", right="dalot's", left="dorgu's", N=("MAZRAOUI", "MAGUIRE", "MARTÍNEZ", "DALOT", "DORGU")):
    """The back three from behind, then the two wing-backs go."""
    def f(u, c):
        t0, t1, t2 = _t(c, back), _t(c, right), _t(c, left); k1, k2 = sstep(t1, t1 + 2.2, u), sstep(t2, t2 + 2.2, u); r, l = (-19. - 17 * k1, -15.5), (-19. - 17 * k2, 15.5)
        J = lambda p, k, i: A.pose_at(A.run_p(u + .2 * i, 1.4, .9), p[0], p[1], 180) if .02 < k < .98 else idle(p[0], p[1], 180, u, i)
        men = [(idle(-15.5, -7.5, 180, u, 1), a + "1", N[0]), (idle(-14.5, 0., 180, u, 2), a + "0", N[1]), (idle(-15.5, 7.5, 180, u, 3), a + "0", N[2]), (J(r, k1, 4), a + "1", N[3]), (J(l, k2, 5), a + "2", N[4])]
        C = cm(u, c.D, ((3, 11, 0), (-18, 0, 0), 1080), ((2, 11.5, 0), (-20, 0, 0), 1040), cy=560); im = pic(place, C, men, t=u, ap=.1, under=rings([(-15.5, -7.5), (-14.5, 0.), (-15.5, 7.5)], r=1.5) if u > t0 - .4 else None, far=[])
        for k, p in ((k1, r), (k2, l)):
            if k > .05: ln(im, C, [(-19., p[1]), ((-19. + p[0]) / 2, p[1]), p], YEL, 9)
        for n in (N[0], N[1], N[2]) + ((N[3],) if u > t1 - .3 else ()) + ((N[4],) if u > t2 - .3 else ()): tag(im, C, n, n)
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("three"))
def shift(place, a, *L, tuck="tucks", out="outside", up="pushes"):
    """A four turns into a three: the left-back tucks in, Dorgu comes on outside him, the right-back goes up."""
    def f(u, c):
        k1, k2, k3 = (sstep(_t(c, w), _t(c, w) + 1.3, u) for w in (tuck, out, up)); mv = lambda p0, p1, k: np.array(p0) + (np.array(p1) - np.array(p0)) * k
        lb, d, rb, r2, l2 = mv((-17.5, 11.), (-15.5, 7.), k1), mv((-36., 15.), (-22., 14.5), k2), mv((-17.5, -11.), (-29., -14.5), k3), mv((-15., -3.6), (-15.5, -7.), k3), mv((-15., 3.6), (-14.5, 0.), k1)
        J = lambda p, k, y, i: A.pose_at(A.run_p(u + .2 * i, 1.4, .9), p[0], p[1], y) if .02 < k < .98 else idle(p[0], p[1], 180, u, i)
        men = [(J(rb, k3, 170, 1), a + "1", "rb"), (J(r2, k3, -90, 2), a + "0", "c1"), (J(l2, k1, -90, 3), a + "0", "c2"), (J(lb, k1, 60, 4), a + "2", "lb")] + ([(J(d, k2, 0, 5), a + "2", "DORGU")] if k2 > 0 else [])
        C = cm(u, c.D, ((3, 11, 0), (-18, 0, 0), 1080), ((2, 11.5, 0), (-19, 0, 0), 1060), cy=560); im = pic(place, C, men, t=u, ap=.1, under=rings([tuple(r2), tuple(l2), tuple(lb)], r=1.5) if k3 > .8 else None, far=[])
        if k3 < .05 and k1 < .05: ln(im, C, [(-17.5, -11.), (-15., -3.6), (-15., 3.6), (-17.5, 11.)], WH, 7, min(1, u / .6))
        if k3 > .8: ln(im, C, [tuple(r2), tuple(l2), tuple(lb)], YEL, 9, min(1, (k3 - .8) * 5.5))
        if k2 > .05: tag(im, C, "DORGU", "DORGU")
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("shift"))
def cover3(place, a, d, *L, go="attack", hole="hole", there="already"):
    """Dorgu goes, and the left one of the three is already standing behind him."""
    def f(u, c):
        t1, t2, t3 = _t(c, go), _t(c, hole), _t(c, there); k1, k3 = sstep(t1, t1 + 1.8, u), sstep(t3 - 2.0, t3 - .3, u); mv = lambda p0, p1, k: np.array(p0) + (np.array(p1) - np.array(p0)) * k
        D_, m = mv((-18., 12.), (-38., 14.), k1), mv((-14.5, 3.6), (-15., 8.5), k3); J = lambda p, k, y, i: A.pose_at(A.run_p(u + .2 * i, 1.4, .9), p[0], p[1], y) if .02 < k < .98 else idle(p[0], p[1], 180, u, i)
        men = [(J(D_, k1, 176, 1), a + "2", "DORGU"), (J(m, k3, -90, 2), a + "0", "MARTÍNEZ"), (idle(-14.5, -3. + 3 * k3, 180, u, 3), a + "0", "MAGUIRE"), (idle(-25., 8., 0, u, 4), d + "1", "x")]
        C = cm(u, c.D, ((3, 10, 2), (-20, 0, 5), 1150), ((2, 9.6, 2), (-20, 0, 5), 1180), cy=560); im = pic(place, C, men, t=u, ap=.1, under=rings([(-17., 11.)], r=2.8) if u > t2 - .2 and k3 < .6 else None, far=[])
        for n in ("DORGU", "MARTÍNEZ", "MAGUIRE"): tag(im, C, n, n)
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("cover"))
