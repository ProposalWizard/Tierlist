# Chelsea v Newcastle, the short: better away than at home
SHORT = ["H2", "A1", "B5", "L42"]
OPEN = dict(home=TP(136, .5), away=TP(171, .22), draw=TP(164, .3))
SHOTS = [
 ("H2", TN(162, .42, "5 OF 8", "five", "WON AWAY", "away")),
 ("H2", TN(331, .42, "2 OF 10", "two", "WON AT HOME", "home"), "home", -.3),
 ("A1", TP(171, .22, ("AWAY: 16 POINTS", "sixteen", YEL), ("HOME: 10 POINTS", "ten"))),
 ("A1", TP(162, .42, ("NOBODY WAS BETTER AWAY", "nobody", YEL)), "nobody", -.3),
] + OLD("B5", "goal") + [
 ("B5", TP(162, .42, ("BRENTFORD 1-4 NEWCASTLE", .1, YEL)), "after", -.5),
 ("L42", TE(171, .22, "HOME OR AWAY?"))]
