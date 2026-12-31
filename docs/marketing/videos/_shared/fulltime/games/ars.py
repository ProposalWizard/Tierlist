# Arsenal v Ipswich: the table at half-time
BGP[0] = "red"; ARS, IPS = "ARSENAL", "IPSWICH"
OPEN = dict(home=P(49), away=P(260), draw=P(235))
SHOTS = [
 ("H2", P(234, ("5TH AT HALF-TIME", "fifth", 960, 770, 76, YEL))),
 ("H2", table("THE TABLE AT HALF-TIME", [(1, "BOURNEMOUTH", 33, .1), (2, "ASTON VILLA", 33, .25), (3, "BRIGHTON", 32, .4), (4, "BRENTFORD", 30, .55), (5, "ARSENAL", 30, .7)], hot=("BOURNEMOUTH", "ARSENAL")), "bournemouth", -.7),
 ("A1", number(180, ("GAMES", "games", 960, 660, 72), w="hundred")),
 ("A2", versus("IF IT STOPPED AT HALF-TIME", 30, "ACTUAL POINTS", 41, wa="thirty", wb="forty-one", title="ARSENAL")),
 ("A2", P(226, ("+11. THE MOST IN THE LEAGUE.", "nobody", 960, 770, 60, YEL)), "nobody", -.2),
 ("B1", tiles([("ARSENAL, LEVEL AT HALF-TIME", "WWWWWWWDD" if _ld == 2 else "WWWWWWWDL", "level", 330)], ("WON 7 OF 9", "seven", 960, 640, 84, YEL))),
 ("B2", G("euro", "arsenal0", "kgreen", ("VILLA", 0, ARS, 0), 1, "saka", "R CLOSE BL", minute="SAKA 59'", foe="villa")),
 ("B2", P(323, ("ODEGAARD 50'", "odegaard", 960, 770, 76, YEL)), "against", -.2),
 ("B2", G("red", "arsenal1", "kgreen", ("SUNDERLAND", 0, ARS, 0), 1, "outside", "R OUT TR", minute="GUIMARAES 58'", foe="sunderland"), "sunderland", -.3),
 ("B3", P(343, ("LEEDS IN FRONT 55'", "front", 430, 330, 60))),
 ("B3", G("red", "arsenal2", "kgreen", (ARS, 1, "LEEDS", 1), 0, "twice", "R OUT BL", minute="GUIMARAES 70'", foe="leeds"), "arsenal", -.3),
 ("B4", G("red", "arsenal0", "kgreen", (ARS, 0, "HULL", 0), 0, "odegaard", "R SIXR BR", minute="ODEGAARD 72'", foe="hull")),
 ("B4", G("grey", "arsenal1", "kgreen", ("FOREST", 0, ARS, 0), 1, "madueke", "R LEFT HC", minute="MADUEKE 80'", foe="forest"), "forest", -.2),
 ("B5", P(227, ("LEVEL AT THE BREAK", "level", 960, 690, 56), ("THEN 3 IN 23 MINUTES", "three", 960, 795, 60, YEL))),
 ("C1", versus("PLACE AT HALF-TIME", 1, "REAL PLACE", 10, wa="top", wb="tenth", title="BOURNEMOUTH")),
 ("C2", versus("IF IT STOPPED AT HALF-TIME", 21, "ACTUAL POINTS", 13, wa="eight", wb="points", title="FULHAM")),
 ("D1", P(243, ("BOTTOM OF THE LEAGUE", "bottom", 1340, 560, 66), fx=.4)),
 ("D1", tiles([("IPSWICH, BEHIND AT HALF-TIME", _ib, "eleven", 330)], ("WON NONE", "any", 960, 640, 90, YEL)), "losing", -.4),
 ("D2", G("grey", "newcastle1", "kgreen", (IPS, 0, "NEWCASTLE", 0), 1, "fifteen", "R BOX BR", minute="1'", foe="ipswich")),
 ("D2", P(245, ("0-3 AFTER 9 MINUTES", "wait", 960, 770, 60, YEL), fx=.6), "arsenal", -.2),
 ("D3", versus("IPSWICH GOALS", 18, "AFTER 75 MINUTES", 6, wa="score", wb="six", title="THEY DO SCORE LATE")),
 ("L42", end(235, "BETTER OFF AT HALF-TIME?")),
]
