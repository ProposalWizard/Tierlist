# The Leeds short: the match, then the long film's own lines, framed tall. Words sit under the faces (y 960-1190), captions below them.
SHORT = ["H2", "A2", "B3", "L42"]
SHOTS = [
 ("H2", P(74, ("LET GO FOR £0", "nothing", 540, 1120, 110, YEL), fx=.55, fy=0)),
 ("H2", P(76, ("10", "ten", 540, 985, 250, YEL), ("HIS LEAGUE GOALS", "ten", 540, 1180, 60), fx=.52, fy=0), "before", -.2),
 ("H2", P(121, ("18", "eighteen", 540, 985, 250, YEL), ("ALL OF EVERTON", "whole", 540, 1180, 60), fx=.62, fy=0), "whole", -.3),
 ("A2", P(105, ("CONTRACT: RAN OUT", "contract", 540, 950, 60), ("NEW ONE: NO DEAL", "agree", 540, 1050, 60), ("LEEDS PAID £0", "free", 540, 1170, 90, YEL), fx=.55, fy=.4)),
] + [x if x[1].__name__[2:4] != "ph" else ("B3", P(83, ("1-1, STOPPAGE TIME", "stoppage", 540, 1180, 66, YEL), fx=.93, fy=0), *x[2:]) for x in SHOTS if x[0] == "B3"] + [("L42", end(74, "SHOULD THEY HAVE KEPT HIM?", fx=.55, fy=0))]
