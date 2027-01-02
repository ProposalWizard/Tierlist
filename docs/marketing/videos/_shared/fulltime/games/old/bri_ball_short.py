# Brighton v Man United, the short: better without the ball
SHORT = ["H2", "B1", "B2", "B4", "L42"]
OPEN = dict(home=TP(10, .5), away=TP(170, .4), draw=TP(57, .5))
SHOTS = [
 ("H2", TP(302, .33, ("STARTED THE DAY 3RD", "third"))),
 ("H2", TP(304, .3, ("BETTER WITHOUT THE BALL", "better", YEL)), "better", -.35),
 ("B1", TP(327, .5, ("ARSENAL: WON EVERY GAME", "every"))),
 ("B1", TN(227, .4, "60%", "sixty", "ARSENAL'S SHARE OF THE BALL", "sixty"), "sixty", -.5),
] + OLD("B2", "press", "goal") + [
 ("B4", TP(50, .4, ("BRIGHTON 3-0 ARSENAL", .2, YEL))),
 ("B4", TN(327, .5, "2", "two", "ARSENAL SHOTS ON TARGET", "shots"), "arsenal", -.15),
 ("L42", TE(304, .3, "BALL, OR NO BALL?"))]
