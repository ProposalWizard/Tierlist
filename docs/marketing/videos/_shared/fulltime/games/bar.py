# Espanyol v Barcelona: Raphinha up front, one goal behind Neymar
BGP[0] = "paris"; BAR, ESP = "BARCELONA", "ESPANYOL"
OPEN = dict(home=P(296), away=P(317), draw=P(288), level=P(282), past=P(282), miss=P(319))
SHOTS = [
 ("H2", versus("RAPHINHA", 104, "NEYMAR", 105, wa="hundred", wb="neymar", title="GOALS FOR BARCELONA")),
 ("A1", P(316, ("GAME 200", "hundredth", 960, 770, 84, YEL))),
 ("A2", tiles([("ESPANYOL'S LAST 30 LEAGUE DERBIES", "D" * 7 + "L" * 23, "thirty", 330)], ("NO WINS", "league", 960, 640, 84, YEL))),
 ("C1", P(288, ("JULIAN ALVAREZ: NO", "couldnt", 480, 640, 56), ("ANOTHER STRIKER: NO MONEY", ("money", 0), 480, 750, 50, YEL), fx=.7)),
 ("C2", switch("paris", "barca", "espanyol", ("BASEL, 16 AUGUST", "basel", 420, 262, 54), ("LEFT WING TO STRIKER", "front", 1330, 262, 56, YEL), off="winger", to="front")),
 ("C2", number(0, ("GOALS THAT NIGHT", "score", 960, 660, 64), w="score"), "doesnt", -.4),
 ("C3", bars_g("HIS GOALS AT BARCELONA", [("FIRST SEASON", 10, "first"), ("SECOND SEASON", 10, "next")])),
 ("B1", number(24, ("LEAGUE GOALS IN 17 GAMES", "seventeen", 960, 670, 60), w="twenty-four")),
 ("B1", bars_g("AFTER 17 LEAGUE GAMES, THIS CENTURY", [("RONALDO 14/15", 28, "cristiano"), ("MESSI 12/13", 26, "lionel"), ("RAPHINHA", 24, .1)], top=30), "century", -.3),
 ("B2", G("red", "barca1", "kgreen", ("SEVILLA", 1, BAR, 0), 1, "right", "R LEFT BR", minute="RIGHT FOOT 22'", foe="sevilla")),
 ("B2", P(318, ("HEADER 52'", "head", 480, 660, 66), ("LEFT FOOT 69'", "left", 480, 770, 66, YEL), fx=.4), "head", -.4),
 ("B3", G("grey", "barca1", "kgreen", ("DEPORTIVO", 1, BAR, 3), 1, "again", "R BOX BL", minute="83'", foe="depor")),
 ("B3", P(319, ("HEADER 50'", "header", 480, 560, 60), ("RIGHT FOOT 83'", "right", 480, 660, 60), ("LEFT FOOT 90+1'", "left", 480, 760, 60, YEL), fx=.4), "header", -.3),
 ("D0", versus("RAPHINHA", 24, "ALL OF ESPANYOL", 19, wa="twenty-four", wb="nineteen", title="LEAGUE GOALS")),
 ("D1", tiles([("BARCELONA AWAY IN THE LEAGUE", "WWWWWWWW", "eight", 330)], ("35 GOALS", "thirty-five", 960, 640, 84, YEL))),
 ("D2", block("euro", "espanyol", "barca", ("LET IN FROM INSIDE THE BOX: 14", "fourteen", 960, 262, 54), ("NOBODY HAD FEWER", "fewer", 960, 790, 54, YEL))),
 ("D3", versus("ESPANYOL LET IN", 17, "AFTER 75 MINUTES", 8, wb="eight", wa=.1, title="THEY STRUGGLE LATE")),
 ("L42", end(292, "RAPHINHA OR NEYMAR?")),
]
