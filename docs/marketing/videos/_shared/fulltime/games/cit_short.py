# Man City v Spurs, the short: City start slowly
SHORT = ["H2", "A2", "B1", "L42"]
OPEN = dict(home=TP(197, .5), away=TP(220, .5), draw=TP(149, .5))
SHOTS = [
 ("H2", TN(198, .5, "1", "one", "GOAL IN THE FIRST 15 MINUTES", "first")),
 ("H2", TP(149, .5, ("ONE. ALL SEASON.", "season", YEL)), "all", -.6),
 ("A2", TP(190, .5, ("BEHIND AT HALF-TIME", "behind"), ("6 TIMES IN 18", "six", YEL))),
 ("B1", TP(154, .4, ("BOURNEMOUTH: 0-1 DOWN", "down"), ("UNTIL THE 84TH MINUTE", "eighty-fourth", YEL))),
] + [(k, f, *r) for k, f, *r in SHOTS if k == "B1" and f.__name__[2:4] != "ph"] + [
 ("L42", TE(190, .5, "WHY SO SLOW?"))]
