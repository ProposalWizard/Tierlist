#!/usr/bin/env python3
"""v86 on the v55 film builder. python3 build86.py time | mix | <any build55.py argument: --cuts, --sheet, --still 12, --check, --final mix.wav out.mp4>"""
import os, runpy, sys, importlib.util
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.abspath(H + "/../../v55-slip-part2/long"); R = os.path.abspath(H + "/../../../../../.recordings/v86-poch-turnaround"); os.environ.setdefault("V55_RUN", R + "/run"); os.environ.setdefault("V55_SCRATCH", R + "/stills")
sys.path[:0] = [H, V, V + "/../../v32-raphinha-explainer/long"]
def load(n, f): s = importlib.util.spec_from_file_location(n, f); m = importlib.util.module_from_spec(s); sys.modules[n] = m; s.loader.exec_module(m); return m
if sys.argv[1:2] == ["time"]:
    import timings55 as T; T.build(R + "/run", R + "/run", {"H3": .3, "H2": .3, "A1": .25, "A2": .25, "A3": .25, "A4": .25, "A5": .25, "A6": .25, "A7": .25, "A8": .25, "A9": .3, "P2": .4, "B7": .2, "C3": 1.3, "C4": .7, "E2": .6, "E3": .5, "E4": .9, "E5": .3, "N10": .4}); sys.exit()
load("scenes6_real", V + "/scenes6.py"); load("scenes6", H + "/scenes86.py")
if sys.argv[1:2] == ["mix"]:
    import sfx55; sfx55.STAMPS = set(sfx55.STAMPS) | {"EVERY GAME", "HALF-TIME", "IN THE SAME 7 MINUTES", "FULL TIME", "GOALS, 47 TO 53", "ALL THE REST", "BEHIND IN 6 OF 9", "LOOK AT ARSENAL", "3 AT THE BACK", "MOST OF ANY PAIR", "FIRST TIME SINCE 1936", "BINNED", "BACK TO A 4", "TIELEMANS, 47'", "FIRST UNITED GOAL IN 2 YEARS", "FIRST CLEAN SHEET", "DOUBLE SESSIONS", "THE CATCH", "NOBODY HOME", "FIXED?", "BOTTOM", "PENALTY", "SAVED", "AHEAD AT HALF-TIME", "3 TIMES IN 10", "OVER", "BOTTOM AT CHRISTMAS", "2 WINS", "4 GOALS", "0 LET IN", "NOT YET", "FOLLOW KNOWITBALL"}
    sys.argv[1:] = sys.argv[2:]; runpy.run_path(V + "/mix55.py", run_name="__main__")
else: sys.argv[0] = V + "/build55.py"; runpy.run_path(V + "/build55.py", run_name="__main__")
