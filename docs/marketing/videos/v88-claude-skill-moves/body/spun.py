"""python3 spun.py run.npz ... : ball speed and true backspin (rim speed, minus = backwards) after the first touch."""
import sys, numpy as np, mujoco
for f in sys.argv[1:]:
    O = np.load(f)["O"]; print(f.split("run_")[1])
    for i in range(58, 116, 6): w = np.zeros(3); mujoco.mju_rotVecQuat(w, O[i, -3:].astype(float), O[i, 33:37].astype(float)); v = O[i, -6:-4]; n = max(float(np.hypot(*v)), .05); print("  %.2f s  x %.2f y %.2f  speed %.2f  spin %.2f" % (i * .016, O[i, 30], O[i, 31], n, (w[1] * v[0] - w[0] * v[1]) / n * .11))
