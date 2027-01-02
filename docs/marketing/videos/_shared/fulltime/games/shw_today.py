# Brighton v United, 2 Jan. Shaw ill (Pochettino to TNT: a virus). 9' De Cuyper, left foot, centre of the box, high centre, off the bar, assist Chema Andres (ESPN, TNT). "Martinez was way too deep and kept De Cuyper onside" (NBC live blog).
def deep(place, a, d, *L, line="three", late="deep", go="through"):
    """The defensive line from behind United's goal: three step up, one stays deep and keeps the runner onside."""
    def f(u, c):
        t1, t2, t3 = _t(c, line), _t(c, late), _t(c, go); k = sstep(t3 - .5, t3 + 1.1, u); dc = np.array((-15.6, -6.6)) + np.array((6.5, 3.2)) * k
        men = [(idle(-17.5, -11.5, 180, u, 1), a + "1", "r"), (idle(-17.5, -3.6, 180, u, 2), a + "0", "MAGUIRE"), (idle(-12.8, 4.2, 180, u, 3), a + "0", "MARTÍNEZ"), (idle(-17.5, 11.5, 180, u, 4), a + "2", "l"),
               (A.pose_at(A.run_p(u, 1.5, 1.), dc[0], dc[1], -26) if .02 < k < .98 else idle(dc[0], dc[1], 0, u, 5), d + "1", "DE CUYPER"), (idle(-27., 2., 0, u, 6), d + "2", "b")]
        C = cm(u, c.D, ((6, 11, 2), (-17, 0, 0), 1180), ((5, 10, 1), (-16.5, 0, -.5), 1230), cy=560); im = pic(place, C, men, balls=[((-26.2, .11, 1.6), (0, 0, 0))], t=u, ap=.1, under=rings([(-12.8, 4.2)], r=1.6 if u > t2 else .01), far=[])
        w1, w2 = min(1, max(0, (u - t1) / .6)), min(1, max(0, (u - t2) / .5))
        if w1: ln(im, C, [(-17.5, -17.), (-17.5, 0.), (-17.5, 17.)], WH, 7, w1)
        if w2: ln(im, C, [(-12.8, -17.), (-12.8, 0.), (-12.8, 17.)], YEL, 9, w2)
        for n in ("MAGUIRE", "MARTÍNEZ", "DE CUYPER"): tag(im, C, n, n)
        labels(im, u, c, L); illus16(im); return im
    return nm(f, _id("deep"))
OPEN["miss"] = swap(P(872, fy=0), P(304, fy=0), "behind")
TODAY = [
 ("T1", P(873, ("2 CLEAN SHEETS IN A ROW", "two", 960, 850, 60, YEL), fy=0)),
 ("T1", ground_("dayaway", ("LISANDRO MARTÍNEZ IN", "martínez", 960, 430, 84, YEL)), "ill", .2),
 ("T2", deep("dayaway", "united", "brighton", ("MARTÍNEZ KEEPS HIM ONSIDE", "deep", 960, 205, 60, YEL))),
 ("T2", feed("dayaway", "brighton2", "brighton1", "CHEMA ANDRÉS", "DE CUYPER", "kgreen", "united", ("BRIGHTON", 0, UTD, 0), 0, (-23., .11, 3.), (-10.5, .11, -2.5), (.5, 2.38, .1), "through", .8, "L", (((-34, 3.6, -11), (-13, 1, .5), 980), ((-21, 2.6, -9), (-3, 1.2, 0), 1120)), "9'"), "through", -.9),
 ("T3", ground_("dayaway")),
 ("T4", back4("grey", "united", ("THREE WEEKS AGO: LEFT-BACK", "left-back", 960, 205, 60, YEL), shaw=99, dorgu=99)),
]
