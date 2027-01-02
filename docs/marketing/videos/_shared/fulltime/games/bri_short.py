# Brighton v Man United, the short: Rickie Lambert asked Pochettino for less running
SHORT = ["B2", "qL1", "B3", "qL2", "C6", "L42"]
OPEN = dict(home=TP(302, .33), away=TP(818, .33), draw=TP(57, .5))
TR = lambda n, go, ev, *L: laps("dusk", "saints", n, *L, go=go, every=ev)
SHOTS = [
 ("B2", TR(1, "horseshoe", 9, ("SOUTHAMPTON", .2, 540, 1230, 64), ("MONDAY, AFTER A GAME", "monday", 540, 1340, 58, YEL))),
 ("qL1", TR(12, "twelve", .16, ("RICKIE LAMBERT:", .1, 540, 1180, 50), ("“MOST CAN DO THAT.", "most", 540, 1280, 58), ("I COULDN'T”", "couldn't", 540, 1390, 72, YEL))),
 ("B3", TP(832, .47, ("ASKS HIM TO CALM IT DOWN", "calm"), ("“I UNDERSTAND”", "understands", YEL))),
 ("qL2", TR(24, "monday", .06, ("RICKIE LAMBERT:", .1, 540, 1230, 50), ("“24 RUNS!”", "runs", 540, 1340, 84, YEL))),
 ("C6", TP(811, .48, ("UNITED 2-0 FOREST", "day"))),
 ("C6", P(802, ("3RD", "third", 540, 1180, 170, YEL), ("DISTANCE, LAST 3 GAMES", "distance", 540, 1330, 58), fx=.55, fy=0), "third", -.5),
 ("L42", TE(818, .33, "IS IT THE RUNNING?"))]
