"""Render only part of the film, in pieces that join without re-encoding. python3 part86.py <from s | chN> <to s | chN | end> <out.mp4> [procs]"""
import os, subprocess, sys
a = sys.argv[1:]; sys.argv = ["x", "none"]
exec(open(os.path.dirname(os.path.abspath(__file__)) + "/build87.py").read().split("if sys.argv[1:2] == [\"mix\"]")[0].replace("if sys.argv[1:2] == [\"time\"]:", "if False:"))
sys.path.insert(0, V); import build55 as B; B.caption = lambda *a, **k: None; from multiprocessing import Pool
def at(x):
    if x == "end": return B.TOTAL
    if x == "tonight": return B.wt("D3", "carrick", end=True) + .55 if False else next(B.scene_end(i) for i, s in enumerate(B.SCENES) if s["name"] == "conc")
    return float(x)
if __name__ == "__main__":
    f0, f1 = int(round(at(a[0]) * B.FPS)), int(round(at(a[1]) * B.FPS)); print("frames", f0, f1, "of", B.TOTAL * B.FPS, flush=True)
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{B.W}x{B.H}", "-r", str(B.FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-g", "60", a[2] + ".part.mp4"], stdin=subprocess.PIPE)
    with Pool(int(a[3]) if len(a) > 3 else 4) as pool:
        for n, by in enumerate(pool.imap(B.render_frame, range(f0, f1), chunksize=3)):
            p.stdin.write(by)
            if n % 300 == 0: print(n, flush=True)
    p.stdin.close(); p.wait(); os.replace(a[2] + ".part.mp4", a[2]); print("done")
