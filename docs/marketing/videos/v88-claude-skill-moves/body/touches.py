"""python3 touches.py <run.npz>... : what hit the ball, when, and how fast it left (from the physics itself)."""
import sys, numpy as np, mujoco, man
m = man.model(); d = mujoco.MjData(m); bg = mujoco.mj_name2id(m, 5, "ball"); NM = {"gft": "boot", "gto": "toe", "gsh": "shin", "gth": "thigh"}
def touches(O):
    out = []; ft = np.zeros(6)
    for i, x in enumerate(O.astype(float)):
        d.qpos[:] = x[:m.nq]; mujoco.mj_kinematics(m, d); best = min(((mujoco.mj_geomDistance(m, d, g, bg, .05, ft), mujoco.mj_id2name(m, 5, g)) for g in range(m.ngeom) if g != bg and mujoco.mj_id2name(m, 5, g) != "grass"), key=lambda v: v[0])
        if best[0] < .004:
            n = best[1]; w = ("left " if n[-1] == "L" else "right ") + NM[n[:3]] if n[:3] in NM else n; k = w.split()[0] + (" foot" if "boot" in w or "toe" in w else " " + w.split()[-1])
            if out and out[-1][0] == k and (i - out[-1][2]) * .016 < .12: out[-1][2] = i
            else: out.append([k, i, i])
    v = np.linalg.norm(O[:, -6:-4], axis=1); return [(k, round(a * .016, 2), round(b * .016, 2), "ball %.1f m/s %+.0f deg" % (v[min(len(v) - 1, b + 2)], np.degrees(np.arctan2(O[min(len(v) - 1, b + 2), -5], O[min(len(v) - 1, b + 2), -6])))) for k, a, b in out]
if __name__ == "__main__":
    for p in sys.argv[1:]:
        print(p.split("run_")[1]); [print("   ", *t) for t in touches(np.load(p)["O"])]
