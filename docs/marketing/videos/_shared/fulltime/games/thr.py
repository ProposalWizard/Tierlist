# Pochettino's back three (Harry, 2 Jan, 62': "Poch again has gone 3 at the back here, let's base the video on that and his tactical prowess, along with individual mistakes").
# Facts: Arsenal 3-2, 20 Dec: Dorgu for Mount at half-time (2-1), Havertz 49', Bruno header 52' from Rashford's cross (ESPN); 2 shots v 9 after the break, no Arsenal pass completed in United's third 61'-85' (Opta via Sky, 22 Dec);
# Neville: "Maybe Pochettino has found a way forward with that 5-2-3 formation" (Sky). Pochettino: "We were punished again today for mistakes" (ESPN). Palace 2-0, 59' (ESPN). Shaw and Heaven ill (Pochettino to TNT). Bench: Armer, 19.
BGP[0] = "grey"; UTD = "MAN UNITED"
K("palw", (246, 246, 246), (246, 246, 246), (246, 246, 246), (30, 60, 160)); K("unitedaway", (34, 74, 190), (34, 74, 190), (34, 74, 190))
for _v in F.KITS.values():
    for _q in _v: _v[_q] = {"PALW": "PALACE", "UNITEDAWAY": "MAN UNITED"}.get(_v[_q], _v[_q]) if isinstance(_v[_q], str) else _v[_q]
exec(open(os.path.dirname(_G) + "/brighton_goals.py").read())
OPEN = dict(win=swap(P(893, fy=0), P(890, fy=0), "won"), draw=swap(P(893, fy=0), P(891, fy=0), "players"), loss=swap(P(893, fy=0), P(891, fy=0), "players"))
SHOTS = [
 ("A1", P(893, ("ARSENAL AWAY, 20 DECEMBER", "arsenal", 960, 860, 56), fy=0)),
 ("A1", P(883, ("DORGU ON FOR MOUNT", "mount", 420, 850, 56, YEL), fy=0), "takes", -.1),
 ("A2", shift("euro", "unitedaway", ("A BACK FOUR", .3, 560, 205, 60), ("A BACK THREE", "three", 1360, 205, 64, YEL))),
 ("A3", feed("euro", "unitedaway1", "unitedaway2", "RASHFORD", "BRUNO", "kgreen", "arsenal", ("ARSENAL", 3, UTD, 1), 1, (-8., .11, -16.), (-3.2, 2.0, .6), (.5, .9, 0.), "crosses", .9, "H", (((-24, 3.2, -25), (-6, 1, -12), 1000), ((-16, 2.6, -9), (-3, 1.2, 0), 1180)), "52'", head=True, T=.3)),
 ("A4", versus("ARSENAL", 2, UTD, 9, wa="two", wb="nine", title="SHOTS, SECOND HALF")),
 ("A4", number(0, ("ARSENAL PASSES IN UNITED'S THIRD", .3, 960, 690, 52), ("61' TO 85'", "single", 960, 795, 66, YEL), w=.1), "twenty-four", -.5),
 ("qN1", Q(605, "GARY NEVILLE", ("“FOUND A WAY", "found", 420, 540, 54), ("FORWARD”", "forward", 420, 650, 70, YEL), fy=0)),
 ("A5", P(809, ("ARSENAL 3-2 UNITED", .3, 960, 850, 60), fy=0)),
 ("qO1", Q(802, "MAURICIO POCHETTINO", ("“PUNISHED AGAIN", "punished", 420, 540, 52), ("FOR MISTAKES”", "mistakes", 420, 650, 60, YEL), fy=0, wy=405)),
 ("M1", P(876, ("PALACE, 13 DECEMBER", "palace", 960, 850, 56), fy=0)),
 ("M1", feed("euro", "palw1", "palw2", "OSORIO", "MATETA", "kgreen", "unitedaway", ("PALACE", 1, UTD, 0), 0, (-24., .11, -4.), (-11.5, .11, 1.), (.5, .5, .2), "robbed", 1.0, "R", (((-42, 4.6, 8), (-17, 1, -.5), 1080), ((-22, 2.8, 9), (-3, 1, .2), 1180)), "59'"), "heaven", -.1),
 ("M2", P(895, ("TOO DEEP", "behind", 420, 800, 76, YEL), fx=.6, fy=0)),
 ("M2", P(891, ("STILL A GOAL", "still", 960, 850, 66, YEL), fy=0), "draw", -.3),
 ("C1", cover3("grey", "united", "brighton", ("THE HOLE", "hole", 330, 480, 60), ("NO HOLE", "already", 1400, 205, 64, YEL))),
 ("C2", three("grey", "united", ("BOTH CAN GO", "both", 960, 205, 66, YEL), back=99, right=.3, left=("both", -.2))),
 ("F1", follow_("red", ("SPECIAL VIDEO AT 10K", "ten", 960, 400, 80, YEL))),
 ("C3", P(824, ("3 FIT CENTRE-BACKS", "three", 960, 850, 60, YEL), fy=0)),
 ("C3", P(872, ("SHAW: ILL", "shaw", 560, 830, 62), ("HEAVEN: ILL", "heaven", 1340, 830, 62), fy=0), "shaw", -.2),
 ("C3", number(19, ("YEARS OLD", "nineteen", 960, 690, 64), ("THE ONLY ONE LEFT", "nineteen", 960, 795, 58, YEL), w="nineteen"), "only", -.2),
 ("L42", endroom(818, "TACTICS OR PLAYERS?")),
]
