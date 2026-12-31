# Chelsea v Newcastle: better away than at home
BGP[0] = "moscow"; NEW, CHE = "NEWCASTLE", "CHELSEA"
OPEN = dict(home=P(136), away=P(171), draw=P(164))
SHOTS = [
 ("H2", tiles([("AWAY", "WWWWWDLL", "five", 260), ("AT HOME", "WWDDDDLLLL", "home", 520)], ("2 WINS IN 10", "ten", 960, 770, 66, YEL))),
 ("A1", versus("AWAY POINTS", 16, "HOME POINTS", 10, wa="sixteen", wb="ten", title="NEWCASTLE IN THE LEAGUE")),
 ("A1", P(162, ("2 POINTS AN AWAY GAME", "points", 960, 700, 66), ("NOBODY HAD MORE", "more", 960, 805, 56, YEL)), "nobody", -.3),
 ("B1", brk("grey", "newcastle", "spurs", ("SPURS HAVE THE BALL", "ball", 960, 262, 56))),
 ("B1", G("grey", "newcastle0", "kgreen", ("SPURS", 0, NEW, 1), 1, "two", "R SIXL C", minute="72'", foe="spurs"), "newcastle", -.4),
 ("B2", brk("paris", "newcastle", "palace", ("LESS OF IT AGAIN", "less", 960, 262, 56, YEL), n=2, mates=2)),
 ("B2", G("paris", "newcastle1", "kgreen", ("PALACE", 0, NEW, 1), 1, "twice", "R BOX C", minute="58'", foe="palace"), "twice", -.8),
 ("B3", versus("NEWCASTLE SHOTS", 6, "BRIGHTON SHOTS", 25, wa="six", wb="twenty-five", title="BRIGHTON AWAY")),
 ("B3", P(43, ("BARNES, 8 MINUTES", "eight", 960, 700, 66), ("1-0. ENOUGH.", "enough", 960, 805, 60, YEL), fy=.6), "barnes", -.5),
 ("B4", P(245, ("0-3 AFTER 9 MINUTES", "three-nil", 960, 770, 66, YEL), fx=.6)),
 ("B5", G("dayaway", "newcastle0", "kgreen", ("BRENTFORD", 1, NEW, 0), 1, "curls", "R FK TR", minute="BARNES 34'", wall="bournemouth")),
 ("B5", P(162, sc=("BRENTFORD", 1, NEW, 4)), "score", -.4),
 ("C1", P(331, ("SHEARER: “PACE TO BURN”", "pace", 960, 700, 64), ("“DEVASTATING ON THE COUNTER”", "devastating", 960, 805, 56, YEL))),
 ("C2", brk("moscow", "newcastle", "chelsea", ("AWAY: GRASS TO RUN INTO", "grass", 960, 262, 56, YEL), n=3)),
 ("C2", block("grey", "sunderland", "magpies", ("AT HOME: THEY SIT IN", "sit", 960, 262, 56, YEL)), "at", -.2),
 ("C3", bars("0-1 AT ST JAMES' PARK", [("VILLA", _hb["Aston Villa"], "L 0-1", "villa"), ("EVERTON", _hb["Everton"], "L 0-1", "everton"), ("SUNDERLAND", 69, "L 0-1", "sunderland")], ("NEWCASTLE'S SHARE OF THE BALL", "one-nil", 960, 730, 46))),
 ("C3", versus("THE BALL (%)", 69, "SHOTS", 20, wa="sixty-nine", wb="twenty", title="AGAINST SUNDERLAND"), "against", -.2),
 ("C4", bars("IT DOESN'T ALWAYS WORK", [("LEEDS", _ab["Leeds United"], "L 1-4", "leeds"), ("COVENTRY", _ab["Coventry City"], "L 1-4", "coventry")], ("NEWCASTLE'S SHARE OF THE BALL", "hammered", 960, 640, 46))),
 ("D1", P(143, ("SPURS 0-2", "spurs", 480, 560, 56), ("LEEDS 1-4", "leeds", 480, 660, 56), ("VILLA 0-2", "villa", 480, 760, 56), fx=.6)),
 ("D2", number(32, ("VILLA'S SHARE OF THE BALL (%)", "ball", 960, 660, 56), ("AND THEY WON 2-0", "won", 960, 770, 64, YEL), w="thirty-two")),
 ("D3", P(135, ("BACK AFTER 2 MONTHS", "first", 480, 640, 54), ("HAT-TRICK", "hat-trick", 480, 760, 90, YEL), fx=.4)),
 ("D3", P(144, ("OFF WITH A KNEE PROBLEM", "knee", 960, 700, 56), ("SCORED 3 DAYS LATER", "scored", 960, 800, 56, YEL)), "then", -.2),
 ("L42", end(171, "HOME OR AWAY?")),
]
