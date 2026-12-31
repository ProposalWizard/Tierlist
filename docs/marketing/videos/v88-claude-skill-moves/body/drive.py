"""python3 drive.py run.npz from to out.mp4 : a clean half-speed clip (1280x720) for turning into realistic footage. No words on it."""
import sys, subprocess, numpy as np
A = sys.argv[1:]; sys.argv = ["x", "a", "0,1,2"]; exec(open("see.py").read().split('if __name__')[0].replace("A = sys.argv[1:]; ", ""))
from multiprocessing import Pool
O = np.load(A[0])["O"]; a, b = int(float(A[1]) / .016), int(float(A[2]) / .016); L = []; l = None
for i in range(a, b):
    q = O[i]; g = np.array([q[1] * .6 + q[31] * .4, .78, q[0] + np.clip(q[30] - q[0], -.2, 1.3) * .45]); l = g if l is None else l * .93 + g * .07; L.append((i, l))
def go(j): i, l = j; return pic(O, (i + 1) * .016, eye=l + np.array([4.3, .15, .9]), look=l, w=1280, f=1750).tobytes()
if __name__ == "__main__":
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1280x720", "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", A[3]], stdin=subprocess.PIPE)
    with Pool(3) as P:
        for x in P.imap(go, L, chunksize=3): ff.stdin.write(x)
    ff.stdin.close(); ff.wait(); print(len(L), "frames", len(L) / 30, "s")
