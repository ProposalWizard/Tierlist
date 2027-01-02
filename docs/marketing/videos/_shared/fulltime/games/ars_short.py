# Arsenal v Ipswich, the short: the half-time table
SHORT = ["H2", "A2", "B4", "L42"]
OPEN = dict(home=TP(49, .4), away=TP(260, .45), draw=TP(235, .5))
SHOTS = [
 ("H2", TP(234, .55, ("5TH AT HALF-TIME", "fifth", YEL))),
 ("H2", TP(227, .6, ("BOURNEMOUTH: TOP", "top", YEL)), "bournemouth", -.5),
 ("A2", TN(49, .4, "30", "thirty", "POINTS AT HALF-TIME", "thirty")),
 ("A2", TN(226, .5, "41", "forty-one", "POINTS AT FULL TIME", "forty-one"), "actually", -.2),
] + OLD("B4", "goal") + [
 ("L42", TE(235, .5, "BETTER OFF AT HALF-TIME?"))]
