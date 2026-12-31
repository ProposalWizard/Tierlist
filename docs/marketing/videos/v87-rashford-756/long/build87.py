#!/usr/bin/env python3
"""v86 on the v55 film builder. python3 build87.py time | mix | <any build55.py argument: --cuts, --sheet, --still 12, --check, --final mix.wav out.mp4>"""
import os, runpy, sys, importlib.util
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.abspath(H + "/../../v55-slip-part2/long"); R = os.path.abspath(H + "/../../../../../.recordings/v87-rashford-756"); os.environ.setdefault("V55_RUN", R + "/run"); os.environ.setdefault("V55_SCRATCH", R + "/stills")
sys.path[:0] = [H, V, V + "/../../v32-raphinha-explainer/long"]
def load(n, f): s = importlib.util.spec_from_file_location(n, f); m = importlib.util.module_from_spec(s); sys.modules[n] = m; s.loader.exec_module(m); return m
if sys.argv[1:2] == ["time"]:
    import timings55 as T; T.build(R + "/run", R + "/run", {"qN1": .3, "H1": .4, "qK1": .45, "H2": .5, "W0": .35, "W1": .35, "W2": .35, "W4": .35, "W5": .3, "R1": .4, "M1": .4, "M2": .3, "qM": .5, "R2": .45, "K1": .3, "qK2": .5, "K2": .35, "qK3": .18, "qR": .22, "qK4": .8, "F0": .35, "F1": .4, "F2": .9, "F3": .5, "F4": .9, "F5": .3, "qN2": .5, "K3": .35, "qK5": .45, "K4": .25, "qK6": .5, "S1": .4, "S2": .4, "S3": .9, "S4": .4, "S5": .9, "Y1": .3, "Y2": .4, "Y3": .6, "V0": .3, "qN3": .5, "V1": .3, "qF": .5, "N10": .5}); sys.exit()
load("scenes6_real", V + "/scenes6.py"); load("scenes6", H + "/scenes87b.py")
if sys.argv[1:2] == ["mix"]:
    import sfx55; import re; sfx55.STAMPS = set(sfx55.STAMPS) | set(re.findall(r'"([^"a-z]{2,60})"', open(H + "/scenes87b.py").read() + open(H + "/scenes87.py").read())) | {"v EVERTON", "FOLLOW KNOWITBALL"}
    sys.argv[1:] = sys.argv[2:]; runpy.run_path(V + "/mix55.py", run_name="__main__")
else: sys.argv[0] = V + "/build55.py"; runpy.run_path(V + "/build55.py", run_name="__main__")
