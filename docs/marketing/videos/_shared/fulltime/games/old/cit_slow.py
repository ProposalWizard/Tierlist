# Man City v Spurs: City start slowly
BGP[0] = "grey"; CITY, SPU = "CITY", "SPURS"
OPEN = dict(home=P(197), away=P(220), draw=P(149))
SHOTS = [
 ("H2", number(1, ("CITY GOALS, FIRST 15 MINUTES", "first", 960, 680, 60), ("ALL SEASON", "season", 960, 785, 60, YEL), w="one")),
 ("A1", G("grey", "city1", "kgreen", (CITY, 0, "SUNDERLAND", 0), 0, "free-kick", "R FK TR", minute="ENZO 9'", wall="sunderland")),
 ("A1", G("grey", "sunderland2", "kgreen", (CITY, 1, "SUNDERLAND", 0), 1, "later", "R BOX BR", minute="BROBBEY 12'", foe="city"), "three", -.6),
 ("A2", tiles([("HALF-TIME SCORES", "WWWWWWWWDDDDLLLLLL", .1, 330)], ("BEHIND 6 TIMES IN 18", "six", 960, 620, 76, YEL))),
 ("A3", P(156, ("“ALMOST 80% OF THE", "almost", 400, 560, 54), ("GOALS WE CONCEDE", "goals", 400, 650, 54), ("ARE IN THE FIRST", "first", 400, 760, 54, YEL), ("20 MINUTES”", "twenty", 400, 850, 54, YEL), fx=.4)),
 ("A4", clock("GOALS CITY HAVE LET IN", [], _city_against, ("7 OF 22", "seven", 960, 400, 90, YEL), half2=.9)),
 ("B1", P(154, ("BOURNEMOUTH: 0-1 DOWN", "down", 960, 700, 60), ("UNTIL THE 84TH MINUTE", "eighty-fourth", 960, 800, 56, YEL))),
 ("B1", HD("grey", "city", "bournemouth", (CITY, 0, "BOURNEMOUTH", 1), 0, "scores", "CHERKI", "GUEHI", "C", "84'", dt=.7), "guehi", -.55),
 ("B1", G("grey", "city2", "kgreen", (CITY, 1, "BOURNEMOUTH", 1), 0, "wins", "R BOX BL", minute="GVARDIOL 90+1'", foe="bournemouth"), "gvardiol", -.7),
 ("B2", G("euro", "villa1", "kgreen", ("VILLA", 0, CITY, 0), 0, "six", "R LEFT TL", minute="6'", foe="city")),
 ("B2", G("grey", "brightonaway0", "kgreen", (CITY, 0, "BRIGHTON", 0), 1, "eleven", "L BOX BR", minute="11'", foe="city"), "brighton", -.3),
 ("B2", G("red", "forest1", "kgreen", ("FOREST", 1, CITY, 0), 0, "eighteen", "R BOX HC", minute="18'", foe="city"), "forest", -.3),
 ("B2", P(149, ("THEIR ONLY 3 DEFEATS", "only", 960, 770, 66, YEL)), "city", -.3),
 ("B3", P(147, ("FULHAM 1-1", "one-all", 960, 690, 66), ("CHELSEA 3-3", "three-all", 960, 800, 66, YEL))),
 ("C1", G("red", "city1", "kgreen", ("ARSENAL", 0, CITY, 0), 1, "erling", "R BOX BR", ("ERLING HAALAND", "erling", 1440, 330, 70, YEL), minute="34'", foe="arsenal")),
 ("C1", versus("HAALAND", 16, "ALL OF CITY", 34, wa="sixteen", wb="thirty-four", title="LEAGUE GOALS"), "sixteen", -.5),
 ("C2", tiles([("CITY, AHEAD AT HALF-TIME", "WWWWWWWD", "ahead", 330)], ("WON 7 OF 8", "seven", 960, 640, 84, YEL))),
 ("D1", tiles([("SPURS, AHEAD AT HALF-TIME", "WWWWWD", "led", 330)], ("WON 5 OF 6", "five", 960, 640, 84, YEL))),
 ("D2", tiles([("SPURS, AHEAD AT HALF-TIME", "WWWWWD", -9, 250), ("SPURS, BEHIND AT HALF-TIME", _sb, "behind", 510)], ("NO WINS", "any", 960, 770, 76, YEL))),
 ("D3", P(1, ("SPURS: SCORE EARLY", "early", 960, 770, 66, YEL), fx=.6)),
 ("D3", G("grey", "spurs1", "kgreen", (SPU, 0, "BRIGHTON", 0), 0, "four", "L LEFT BR", minute="4'", foe="brighton"), "tuesday", -.2),
 ("D4", versus("CITY SCORED", 1, "CITY LET IN", 4, wb="four", wa="scored", title="THE FIRST 15 MINUTES")),
 ("L42", end(190, "WHY SO SLOW?")),
]
