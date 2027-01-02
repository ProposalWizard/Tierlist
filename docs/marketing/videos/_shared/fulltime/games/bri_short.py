# Brighton v Man United, the short: Rickie Lambert asked Pochettino for less running
SHORT = ["C1", "qL1", "C2", "qL2", "L42"]
OPEN = dict(home=TP(302, .33), away=TP(818, .33), draw=TP(57, .5), pre=TP(818, .33))
TR = lambda n, go, ev, *L: laps("dusk", "saints", n, *L, go=go, every=ev)
SHOTS = [
 ("C1", TR(1, "horseshoes", 9, ("SOUTHAMPTON", .2, 540, 1230, 64), ("MONDAY, AFTER A GAME", "monday", 540, 1340, 58, YEL))),
 ("qL1", TR(12, "twelve", .16, ("RICKIE LAMBERT:", .1, 540, 1180, 50), ("“MOST CAN DO THAT.", "most", 540, 1280, 58), ("I COULDN'T”", "couldn't", 540, 1390, 72, YEL))),
 ("C2", TP(832, .47, ("ASKS HIM TO CALM IT DOWN", "calm"), ("“I UNDERSTAND”", "understands", YEL))),
 ("qL2", TR(24, "monday", .06, ("RICKIE LAMBERT:", .1, 540, 1230, 50), ("“24 RUNS!”", "runs", 540, 1340, 84, YEL))),
 ("L42", TE(818, .33, "HAS HE FIXED THEM?"))]
