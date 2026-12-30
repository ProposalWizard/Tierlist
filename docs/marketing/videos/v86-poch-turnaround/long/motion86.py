"""Frames 0.25 s apart through a scene, small, to see how it moves. python3 motion86.py c1,c2"""
import os, sys
want = sys.argv[1].split(","); sys.argv = ["x", "none"]
exec(open(os.path.dirname(os.path.abspath(__file__)) + "/build86.py").read().split("if sys.argv[1:2] == [\"mix\"]")[0].replace("if sys.argv[1:2] == [\"time\"]:", "if False:"))
sys.path.insert(0, V); import build55 as B; B.caption = lambda *a, **k: None; from PIL import Image; from multiprocessing import Pool
def one(t): return B.frame(t).resize((480, 270))
if __name__ == "__main__":
    for n in want:
        i = next(i for i, s in enumerate(B.SCENES) if s["name"] == n); a, b = B.SCENES[i]["start"], B.scene_end(i); st = max(.25, (b - a) / 20); ts = [a + st * k for k in range(int((b - a) / st))]
        with Pool(4) as p: r = p.map(one, ts, chunksize=1)
        S = Image.new("RGB", (4 * 482, 272 * ((len(r) + 3) // 4)))
        for k, im in enumerate(r): S.paste(im, ((k % 4) * 482, (k // 4) * 272))
        S.save(f"{B.SCRATCH}/m_{n}.jpg", quality=84)
