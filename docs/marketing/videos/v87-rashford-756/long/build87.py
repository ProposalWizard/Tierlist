#!/usr/bin/env python3
"""v86 on the v55 film builder. python3 build87.py time | mix | <any build55.py argument: --cuts, --sheet, --still 12, --check, --final mix.wav out.mp4>"""
import os, runpy, sys, importlib.util
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.abspath(H + "/../../v55-slip-part2/long"); R = os.path.abspath(H + "/../../../../../.recordings/v87-rashford-756"); os.environ.setdefault("V55_RUN", R + "/run"); os.environ.setdefault("V55_SCRATCH", R + "/stills")
sys.path[:0] = [H, V, V + "/../../v32-raphinha-explainer/long"]
def load(n, f): s = importlib.util.spec_from_file_location(n, f); m = importlib.util.module_from_spec(s); sys.modules[n] = m; s.loader.exec_module(m); return m
if sys.argv[1:2] == ["time"]:
    import timings55 as T; T.build(R + "/run", R + "/run", {"H2": .3, "W1": .4, "W2": .3, "W3": .3, "W4": .3, "W5": .4, "R2": .4, "R3": .4, "F1": .3, "F2": .9, "F3": .4, "F4": .9, "S2": .3, "S3": .9, "S4": .4, "S5": .9, "Y2": .3, "Y3": .6, "Y4": .3, "N10": .4}); sys.exit()
load("scenes6_real", V + "/scenes6.py"); load("scenes6", H + "/scenes87.py")
if sys.argv[1:2] == ["mix"]:
    import sfx55; sfx55.STAMPS = set(sfx55.STAMPS) | {"DAYS", "5 GOALS AND ASSISTS", "4 GAMES", "DROPPED", "4 GOALS", "NO", "FINALLY", "SAVED", "SESKO INJURED", "CUNHA INJURED", "RASHFORD UP FRONT", "IN BEHIND", "SPACE", "3 ASSISTS", "2 WINS", "5 IN 4 GAMES", "RASHFORD TO MBEUMO", "RASHFORD TO BRUNO", "2 GAMES", "2 GOALS", "1 ASSIST", "NOT BOUGHT", "14 GOALS", "LEAGUE WINNERS", "UP FRONT", "BOTTOM", "OFF THE POST", "2 SHOTS", "2 ON TARGET", "2 MINUTES", "1 IN 4", "IS HE BACK?", "NOW: UP FRONT", "BEFORE: LEFT WING", "HALF-TIME", "IN THE SAME 7 MINUTES", "FULL TIME", "GOALS, 47 TO 53", "ALL THE REST", "BEHIND IN 6 OF 9", "LOOK AT ARSENAL", "3 AT THE BACK", "MOST OF ANY PAIR", "FIRST TIME SINCE 1936", "BINNED", "BACK TO A 4", "TIELEMANS, 47'", "FIRST UNITED GOAL IN 2 YEARS", "FIRST CLEAN SHEET", "DOUBLE SESSIONS", "THE CATCH", "NOBODY HOME", "FIXED?", "BOTTOM", "PENALTY", "SAVED", "AHEAD AT HALF-TIME", "3 TIMES IN 10", "OVER", "BOTTOM AT CHRISTMAS", "2 WINS", "4 GOALS", "0 LET IN", "NOT YET", "FOLLOW KNOWITBALL"}
    sys.argv[1:] = sys.argv[2:]; runpy.run_path(V + "/mix55.py", run_name="__main__")
else: sys.argv[0] = V + "/build55.py"; runpy.run_path(V + "/build55.py", run_name="__main__")
