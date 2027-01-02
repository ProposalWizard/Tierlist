# Espanyol v Barcelona, the short: Raphinha and Neymar's 105
SHORT = ["H2", "B1", "B2", "L42"]
OPEN = dict(home=TP(296, .5), away=TP(317, .65), draw=TP(288, .5), level=TP(282, .5), past=TP(282, .5), miss=TP(319, .45))
SHOTS = [
 ("H2", TN(316, .55, "104", "hundred", "RAPHINHA'S BARCELONA GOALS", "hundred")),
 ("H2", TP(292, .55, ("NEYMAR FINISHED ON 105", "finished", YEL)), "neymar", -.2),
 ("B1", TN(319, .4, "24", "twenty-four", "GOALS IN 17 LEAGUE GAMES", "seventeen")),
 ("B1", TP(282, .5, ("ONLY TWO HAD MORE", "only"), ("MESSI", "lionel", YEL), ("RONALDO", "cristiano", YEL)), "century", -.3),
] + OLD("B2", "goal") + [
 ("B2", TP(318, .5, ("HEADER 52'", "head"), ("LEFT FOOT 69'", "left", YEL)), "head", -.4),
 ("L42", TE(282, .5, "RAPHINHA OR NEYMAR?"))]
