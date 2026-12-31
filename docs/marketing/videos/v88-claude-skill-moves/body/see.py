"""python3 see.py out.jpg <t0,t1,n> <run.npz>... : one row of pictures per run, our own 3D kit, the body's real physics."""
import os, sys, numpy as np, mujoco
H = os.path.dirname(os.path.abspath(__file__)); os.environ.setdefault("MOVES", H + "/../moves"); os.environ["MOVES_OUT"] = "v88-claude-skill-moves/moves"; sys.path[:0] = [H, H + "/../../v64-ai-skill-move/move"]
import man
A = sys.argv[1:]; sys.argv = ["x", "coin_win"]
import build_move as M, film55 as F
m = man.model(); D_ = mujoco.MjData(m)
KIT = dict(shirt=(24, 150, 84), shorts=(250, 250, 250), socks=(24, 150, 84), skin=(196, 150, 118), hair=(40, 28, 20), boots=(250, 220, 60), num="10", back="KNOWITBALL")
def rotvec(q): w = np.clip(q[0], -1, 1); a = 2 * np.arccos(w); n = np.linalg.norm(q[1:]); return man.m2f(q[1:] / max(n, 1e-9)) * a
def pic(O, t, eye=None, look=None, f=1500, w=640, extra=(), place="usa"):
    q = O[min(len(O) - 1, max(0, int(round(t / .016)) - 1)), :m.nq].astype(float); J = man.joints(m, q, D_); c = J["pelvis"]; b = man.m2f(q[-7:-4]); look = look if look is not None else np.array([(c[0] + b[0]) / 2, .7, (c[2] + b[2]) / 2 + .2]); eye = eye if eye is not None else look + np.array([4.9, .45, -.5]); k = w / 1920
    v = rotvec(q[-4:]); C = F.cam(M.W3(eye), M.W3(look), f * k, 520 * k, w=w, h=int(w * 9 / 16)); return F.shot(place, C, [(M.film_world(J), KIT), *extra], balls=[(M.W3(b), M.W3(v) - M.W3(np.zeros(3)))], t=t, goals=(0.0,), ink=k).convert("RGB")
if __name__ == "__main__":
    from PIL import Image
    a, b, n = A[1].split(","); ts = np.linspace(float(a), float(b), int(n)); S = Image.new("RGB", (400 * len(ts), 225 * (len(A) - 2)))
    for r, p in enumerate(A[2:]):
        O = np.load(p)["O"]
        for i, t in enumerate(ts): S.paste(pic(O, t, w=400), (i * 400, r * 225))
    S.save(A[0], quality=85)
