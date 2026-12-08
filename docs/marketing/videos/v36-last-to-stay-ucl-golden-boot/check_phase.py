import sys, math, numpy as np  # v36: checks the hard sides (no disc ever in the line); python3 check_phase.py SEED
sys.path.insert(0, ".")
import build as B
seed = int(sys.argv[1]); F, E, order, win, te = B.simulate(seed)
bad = 0; worst = 0
for t, P, st, rad, ga, gw in F:
    for i in range(B.N):
        dx, dy = P[i] - (B.CX, B.CY); a = math.atan2(dy, dx); da = (a - ga + math.pi) % (2 * math.pi) - math.pi
        qa = a if abs(da) >= gw / 2 else ga + math.copysign(gw / 2, da)
        d = math.hypot(P[i, 0] - B.CX - B.R * math.cos(qa), P[i, 1] - B.CY - B.R * math.sin(qa))
        ov = rad[i] + B.LINE / 2 - d
        if ov > 3: bad += 1; worst = max(worst, ov)
print("seed", seed, "elimination", te and round(te, 1), "frames with a badge in the line:", bad, "worst overlap px:", round(worst, 1))
