"""python3 ref.py <move file> : our posed move -> angles for the body with weight. /dev/shm/v88/ref_<name>.npz"""
import os, sys, numpy as np, mujoco
H = os.path.dirname(os.path.abspath(__file__)); name = sys.argv[1]; os.environ["MOVES"] = H + "/../moves"; os.environ["MOVES_OUT"] = "v88-claude-skill-moves/moves"; sys.path[:0] = [H, H + "/../../v64-ai-skill-move/move"]
import man, build_move as M
m = man.model(); ik = man.IK(m); n = int(round(M.MV.DUR * 60)) + 1; Q, B, E = [], [], []
for i in range(n):
    A, _ = M.men(i / 60); q = ik(A, 60 if i == 0 else 8); E.append(ik.err); Q.append(q); B.append(man.f2m(M.ballpos(i / 60)))
Q, B, E = np.array(Q), np.array(B), np.array(E); Q[:, -7:-4] = B; d = mujoco.MjData(m); low = []
for q in Q: d.qpos[:] = q; mujoco.mj_kinematics(m, d); low.append(min(d.geom_xpos[g][2] - .026 for g in range(m.ngeom) if (mujoco.mj_id2name(m, mujoco.mjtObj.mjOBJ_GEOM, g) or "").startswith("gft")))
V = np.zeros((n, m.nv))
for i in range(n): a, b = max(0, i - 1), min(n - 1, i + 1); mujoco.mj_differentiatePos(m, V[i], (b - a) / 60, Q[a], Q[b])
TT = [(a, b, "LR".index(s), 0) for a, b, s in M.MV.TOUCHES] + ([(1.30, 1.32, 0, 1)] if name.startswith("kneecap") else []); np.savez(f"/dev/shm/v88/ref_{name}.npz", Q=Q, V=V, T=np.array(sorted(TT), float)); print(name, "mass", round(sum(m.body_mass) - .43, 1), "kg | fit error mean %.1f cm, worst joint" % (E.mean() * 100), man.JN[E.mean(0).argmax()], round(E.mean(0).max() * 100, 1), "cm | lowest sole %.3f, median lowest %.3f" % (min(low), np.median(low)))
