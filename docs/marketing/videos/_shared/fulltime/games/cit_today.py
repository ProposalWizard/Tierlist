TODAY = [
 ("T0", P(837, ("BOXING DAY", "boxing", 960, 880, 62), fy=.1)),
 ("qN1", Q(615, "GARY NEVILLE", ("“BEYOND", "beyond", 340, 540, 60), ("A JOKE...", "joke", 340, 645, 60), ("ALL OVER", "all", 340, 765, 62, YEL), ("THE PLACE”", "place", 340, 870, 62, YEL), fy=0, wx=340)),
 ("T01", P(848, ("30 OCTOBER", "october", 960, 880, 62), fy=0)),
 ("qV1", Q(849, "ENZO MARESCA", ("“NO PLAYER IS", "undroppable", 420, 540, 50), ("UNDROPPABLE...", "undroppable", 420, 640, 50), ("GIGIO PLUS 10”", "gigio", 420, 760, 62, YEL), fx=.9, fy=0, wx=420, wy=430)),
 ("T1", ground_("grey")),
 ("H2", P(834, ("WAS HE RIGHT?", "right", 960, 880, 76, YEL), fy=0)),
]
if TALL: TODAY = [
 ("T0", TP(837, .5, ("BOXING DAY", "boxing"))),
 ("qN1", Q(615, "GARY NEVILLE", ("“BEYOND A JOKE...", "beyond", 540, 1390, 60), ("ALL OVER THE PLACE”", "all", 540, 1497, 66, YEL), fx=.5, fy=0, wx=540, wy=1290)),
 ("T01", TP(848, .35, ("30 OCTOBER", "october"))),
 ("qV1", Q(849, "ENZO MARESCA", ("“NO PLAYER IS UNDROPPABLE", "undroppable", 540, 1390, 54), ("GIGIO PLUS 10”", "gigio", 540, 1497, 72, YEL), fx=.72, fy=0, wx=540, wy=1290)),
 ("T1", ground_("grey")),
 ("H2", TP(834, .3, ("WAS HE RIGHT?", "right", YEL))),
]
