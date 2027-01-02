TODAY = [
 ("T0", P(713, ("AUGUST 2025", "left", 1500, 780, 58), fx=.6, fy=0)),
 ("qY1", Q(714, "DAVID MOYES", ("“THE FINANCIALS", "financials", 420, 540, 52), ("TOO MUCH...", "much", 420, 640, 52), ("WE CHOSE TO MOVE ON”", "chose", 420, 750, 54, YEL), fx=.8, fy=0, wx=420)),
 ("H2", versus("CALVERT-LEWIN", 10, "ALL OF EVERTON", 18, wa=.1, wb="eighteen", title="LEAGUE GOALS BEFORE THE GAME")),
 ("T1", feed("grey", "leeds2", "leeds1", "CALVERT-LEWIN", "OKAFOR", "kgreen", "everton", (LEE, 0, "EVERTON", 0), 0, (-19., .11, -4.), (-13., .11, 1.5), (-.3, .6, -2.6), ("sets", .1), .95, "L", (((-31, 3.0, -9), (-9, 1.0, 0), 1080), ((-23, 2.5, -5), (-2, 1.0, .0), 1250)), "9'", T=.6)),
 ("T1", G("grey", "leeds1", "kgreen", (LEE, 1, "EVERTON", 0), 0, "outside", "L OUT BL", minute="LONGSTAFF 24'", foe="everton"), "then", -.1),
 ("T2", P(715, ("3-0 BEFORE HALF-TIME", "half-time", 620, 790, 64), fx=.7, fy=0)),
 ("T2", G("grey", "leeds1", "kgreen", (LEE, 2, "EVERTON", 0), 0, "puts", "R BOX TL", minute="CALVERT-LEWIN 45'", foe="everton"), "straight", -.1),
 ("T3", P(125, ("BARRY: ON AT HALF-TIME", "half-time", 960, 800, 62), fy=0)),
 ("T3", G("grey", "everton1", "kgreen", (LEE, 3, "EVERTON", 0), 1, "back", "R OUT BL", minute="ALCARAZ 80'", foe="leeds"), "charly", -.2),
 ("T3", P(83, ("LEEDS 3-1 EVERTON", "finishes", 620, 800, 76, YEL), fy=0), "finishes", -.3),
]
if TALL:                                                                            # the short: the same lines, photos framed tall (words y 950-1190)
    _P = {"T0": [("T0", P(713, ("AUGUST 2025", "left", 540, 1150, 70), fx=.55, fy=0))],
          "qY1": [("qY1", Q(714, "DAVID MOYES", ("“THE FINANCIALS TOO MUCH...", "much", 540, 1075, 58), ("WE CHOSE TO MOVE ON”", "chose", 540, 1185, 64, YEL), fx=.66, fy=0, wx=540, wy=975))],
          "H2": [("H2", P(76, ("10", "ten", 540, 985, 250, YEL), ("HIS LEAGUE GOALS", "ten", 540, 1180, 60), fx=.52, fy=0)), ("H2", P(121, ("18", "eighteen", 540, 985, 250, YEL), ("ALL OF EVERTON", "whole", 540, 1180, 60), fx=.62, fy=0), "whole", -.3)]}
    TODAY = [y for x in TODAY for y in (_P.pop(x[0], []) if x[0] in ("T0", "qY1", "H2") else [x])]
    TODAY = [x if x[1].__name__[2:4] != "ph" or x[0] != "T2" else ("T2", P(715, ("3-0 BEFORE HALF-TIME", "half-time", 540, 1160, 68, YEL), fx=.66, fy=0)) for x in TODAY]
    TODAY = [x if x[0] != "T3" or x[1].__name__[2:4] != "ph" else ("T3", P(83, ("LEEDS 3-1 EVERTON", "finishes", 540, 1170, 84, YEL), fx=.93, fy=0), *x[2:]) if len(x) > 2 else ("T3", P(125, ("BARRY: ON AT HALF-TIME", "half-time", 540, 1170, 66), fx=.5, fy=0)) for x in TODAY]
