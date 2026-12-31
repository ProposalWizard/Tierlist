"""python3 hero.py <move> out.mp4 from to slow "ex,ey,ez" "lx,ly,lz" focal [follow] : the CLEAN movement, both men, one steady camera, for turning into realistic footage.
Camera in the attacker's frame (x = his left, y = up, z = the way he runs). follow 0..1 = how much the camera travels with him."""
import os, sys, subprocess, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); os.environ["MOVES"] = H + "/../moves"; os.environ["MOVES_OUT"] = "v88-claude-skill-moves/moves"; sys.path[:0] = [H + "/../../v64-ai-skill-move/move"]
A = sys.argv[1:]; sys.argv = ["x", A[0]]
import build_move as M, film55 as F
from multiprocessing import Pool
a, b, slow = map(float, A[2:5]); E, L = (np.array(list(map(float, x.split(",")))) for x in A[5:7]); f = float(A[7]); fo = float(A[8]) if len(A) > 8 else .5; W, HH = 1280, 720
KA = dict(shirt=(24, 150, 84), shorts=(250, 250, 250), socks=(24, 150, 84), skin=(196, 150, 118), hair=(40, 28, 20), boots=(250, 220, 60)); KD = dict(shirt=(200, 40, 46), shorts=(30, 30, 40), socks=(200, 40, 46), skin=(120, 82, 60), hair=(24, 20, 18), boots=(240, 240, 240))
n = int((b - a) * slow * 30); T = [a + i / 30 / slow for i in range(n)]
def z(t): return (M.men(t)[0]["pelvis"][2])
def go(i):
    t = T[i]; sm = np.mean([z(min(b, max(a, t + d))) for d in np.linspace(-.3, .3, 7)]); o = np.array([0, 0, (sm - Z) * fo]); P, D = M.men(t); C = F.cam(M.W3(E + o), M.W3(L + o), f, 347, w=W, h=HH); B = M.ballpos(t); s = sum(np.asarray(M.MV.OMEGA(x), float) for x in np.arange(0, t, .01)) * .01 if hasattr(M.MV, "OMEGA") and t > .01 else np.array([M.MV.SPIN(t) * 6.283, 0, 0]) if hasattr(M.MV, "SPIN") else np.array([(B[2]) / .11, 0, -B[0] / .11])
    return F.shot("usa", C, [(M.film_world(P), KA), (M.film_world(D), KD)], balls=[(M.W3(B), M.W3(s) - M.W3(np.zeros(3)))], t=t, goals=(0.0,), ink=.667).convert("RGB").resize((W, HH)).tobytes()
Z = z(a)
if __name__ == "__main__":
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{HH}", "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", A[1]], stdin=subprocess.PIPE)
    with Pool(1) as p:
        for x in p.imap(go, range(n), chunksize=3): ff.stdin.write(x)
    ff.stdin.close(); ff.wait(); print(n, "frames", n / 30, "s")
