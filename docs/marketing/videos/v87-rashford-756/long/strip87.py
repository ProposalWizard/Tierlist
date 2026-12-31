"""A scene at 6 moments, big enough to check the ball. python3 strip87.py early,low -> /dev/shm/r2/strip.jpg"""
import os, sys
want = sys.argv[1].split(","); sys.argv = ["x", "none"]
exec(open(os.path.dirname(os.path.abspath(__file__)) + "/build87.py").read().split("if sys.argv[1:2] == [\"mix\"]")[0].replace("if sys.argv[1:2] == [\"time\"]:", "if False:"))
sys.path.insert(0, V); import build55 as B; B.caption = lambda *a, **k: None; from PIL import Image; from multiprocessing import Pool
def one(t): return B.frame(t).convert("RGB").resize((800, 450), Image.LANCZOS)
if __name__ == "__main__":
    ts = []
    for n in want: i = next(i for i, s in enumerate(B.SCENES) if s["name"] == n); a, b = B.SCENES[i]["start"], B.scene_end(i); ts += [a + (b - a) * k for k in (.2, .45, .6, .72, .84, .96)]
    with Pool(4) as p: r = p.map(one, ts, chunksize=1)
    S = Image.new("RGB", (3 * 804, 454 * (len(r) // 3)))
    for k, im in enumerate(r): S.paste(im, (k % 3 * 804, k // 3 * 454))
    S.save("/dev/shm/r2/strip.jpg", quality=82)
