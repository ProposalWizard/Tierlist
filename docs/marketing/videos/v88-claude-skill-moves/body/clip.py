"""python3 clip.py out.mp4 <run.npz:from:to:LABEL> ... quick moving look, 960x540."""
import sys, subprocess, numpy as np
A = sys.argv[1:]; sys.argv = ["x", "a", "0,1,2"]; exec(open("see.py").read().split('if __name__')[0].replace("A = sys.argv[1:]; ", ""))
from PIL import ImageDraw, ImageFont
from multiprocessing import Pool
JOBS = []
for a in A[1:]:
    p, t0, t1, lb = a.split(":"); O = np.load(p)["O"]; L = None
    for i in range(int((float(t1) - float(t0)) * 30)):
        t = float(t0) + i / 30; q = O[min(len(O) - 1, int(t / .016)), :m.nq]; tgt = np.array([q[1] * .5 + q[-6] * .5, .7, max(q[0], min(q[-7], q[0] + 1.6)) * .6 + q[0] * .4 + .3]); L = tgt if L is None else L * .88 + tgt * .12; JOBS.append((p, t, lb, L.copy()))
_o = {}
def go(j):
    p, t, lb, L = j; O = _o.setdefault(p, np.load(p)["O"]); im = pic(O, t, eye=L + np.array([4.4, .35, 1.0]), look=L, w=960); d = ImageDraw.Draw(im); f = ImageFont.truetype(F.FONT + "Poppins-ExtraBold.ttf", 34); d.text((36, 28), lb, font=f, fill="white", stroke_width=3, stroke_fill="black"); return im.tobytes()
if __name__ == "__main__":
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "960x540", "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", A[0]], stdin=subprocess.PIPE)
    with Pool(4) as P:
        for b in P.imap(go, JOBS, chunksize=4): ff.stdin.write(b)
    ff.stdin.close(); ff.wait(); print(len(JOBS), "frames")
